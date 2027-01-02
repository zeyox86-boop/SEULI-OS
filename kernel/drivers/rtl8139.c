/* SEULI NETWORK — pilote Realtek RTL8139 (PCI, PIO). */
#include "rtl8139.h"
#include "driver.h"
#include "console.h"
#include "lib.h"

/* Registres RTL8139 (offsets depuis io_base). */
#define RTL_REG_MAC0      0x00
#define RTL_REG_TXSTATUS0 0x10
#define RTL_REG_TXADDR0   0x20
#define RTL_REG_RXBUF     0x30
#define RTL_REG_CMD       0x37
#define RTL_REG_IMR       0x3C
#define RTL_REG_ISR       0x3E
#define RTL_REG_TXCFG     0x40
#define RTL_REG_RXCFG     0x44

#define RTL_CMD_RESET     0x10
#define RTL_CMD_RXENABLE  0x08
#define RTL_CMD_TXENABLE  0x04

#define RTL_ISR_ROK       0x0001  /* réception OK */
#define RTL_ISR_TOK       0x0004  /* transmission OK */

static struct rtl8139 card;

static inline void outb(uint16_t p, uint8_t v) { __asm__ volatile("outb %0,%1" :: "a"(v), "Nd"(p)); }
static inline uint8_t inb(uint16_t p) { uint8_t r; __asm__ volatile("inb %1,%0" : "=a"(r) : "Nd"(p)); return r; }
static inline void outw(uint16_t p, uint16_t v) { __asm__ volatile("outw %0,%1" :: "a"(v), "Nd"(p)); }
static inline uint16_t inw(uint16_t p) { uint16_t r; __asm__ volatile("inw %1,%0" : "=a"(r) : "Nd"(p)); return r; }
static inline void outl(uint16_t p, uint32_t v) { __asm__ volatile("outl %0,%1" :: "a"(v), "Nd"(p)); }
static inline uint32_t inl(uint16_t p) { uint32_t r; __asm__ volatile("inl %1,%0" : "=a"(r) : "Nd"(p)); return r; }

static void rtl_reset(void) {
    outb(card.io_base + RTL_REG_CMD, RTL_CMD_RESET);
    while (inb(card.io_base + RTL_REG_CMD) & RTL_CMD_RESET) { __asm__ volatile("pause"); }
}

int rtl8139_probe(void) {
    uint8_t bus, slot, func;
    if (pci_find_device(RTL8139_VENDOR, RTL8139_DEVICE, &bus, &slot, &func) != 0)
        return -1;
    card.bus = bus; card.slot = slot; card.func = func;
    card.present = 1;

    /* BAR0 : port I/O. */
    uint32_t bar0 = pci_read32(bus, slot, func, 0x10);
    card.io_base = (uint16_t)(bar0 & 0xFFFC);
    console_printf("[NET] RTL8139 trouvé PCI %02x:%02x.%x io=0x%X\\n", bus, slot, func, card.io_base);
    return 0;
}

int rtl8139_init(void) {
    if (!card.present) return -1;

    /* Activer bus mastering dans PCI command. */
    uint16_t cmd = (uint16_t)(pci_read32(card.bus, card.slot, card.func, 0x04) & 0xFFFF);
    cmd |= 0x0007; /* I/O + Memory + BusMaster */
    pci_write32(card.bus, card.slot, card.func, 0x04, cmd);

    rtl_reset();

    /* Lire l'adresse MAC. */
    for (int i = 0; i < 6; i++) card.mac[i] = inb(card.io_base + RTL_REG_MAC0 + i);
    console_printf("[NET] MAC %02X:%02X:%02X:%02X:%02X:%02X\\n",
                   card.mac[0], card.mac[1], card.mac[2],
                   card.mac[3], card.mac[4], card.mac[5]);

    /* Configurer la réception : accepter tout, buffer 8 KiB. */
    outl(card.io_base + RTL_REG_RXCFG, 0x0000000F); /* wrap, 8K */
    outl(card.io_base + RTL_REG_RXBUF, (uint32_t)(uintptr_t)card.rx_buf);

    /* Masquer les interruptions (on poll en Phase 2). */
    outw(card.io_base + RTL_REG_IMR, 0x0000);

    /* Démarrer. */
    outb(card.io_base + RTL_REG_CMD, RTL_CMD_RXENABLE | RTL_CMD_TXENABLE);

    console_write("[NET] RTL8139 initialisé (polling)\\n");
    return 0;
}

int rtl8139_send(const void *frame, uint32_t len) {
    if (!card.present || len > RTL8139_MTU) return -1;
    /* Utiliser le buffer TX #0. */
    kmemcpy(card.tx_buf[0], frame, len);
    outl(card.io_base + RTL_REG_TXADDR0, (uint32_t)(uintptr_t)card.tx_buf[0]);
    outl(card.io_base + RTL_REG_TXSTATUS0, len | (0x3A << 16));
    card.tx_count++;
    return 0;
}

int rtl8139_recv(void *frame, uint32_t maxlen) {
    if (!card.present) return -1;
    /* Lecture du ring buffer : en-tête 4 octets (status + longueur). */
    uint32_t header = *(uint32_t *)(card.rx_buf + card.rx_pos);
    uint16_t status = (uint16_t)(header & 0xFFFF);
    uint16_t length = (uint16_t)((header >> 16) & 0x1FFF);
    if (!(status & RTL_ISR_ROK) || length == 0) return 0;
    uint32_t take = length < maxlen ? length : maxlen;
    kmemcpy(frame, card.rx_buf + card.rx_pos + 4, take);
    card.rx_pos = (card.rx_pos + 4 + length + 3) & ~3u;
    if (card.rx_pos >= 8192) card.rx_pos -= 8192;
    card.rx_count++;
    return (int)take;
}

struct rtl8139 *rtl8139_get(void) { return card.present ? &card : NULL; }

/* Enregistrement automatique. */
static struct driver rtl_drv = {
    .name = "rtl8139",
    .type = DRV_NETWORK,
    .pci_vendor = RTL8139_VENDOR,
    .pci_device = RTL8139_DEVICE,
    .probe = rtl8139_probe,
    .init = rtl8139_init,
};

static void rtl_auto_register(void) __attribute__((constructor));
static void rtl_auto_register(void) { driver_register(&rtl_drv); }
