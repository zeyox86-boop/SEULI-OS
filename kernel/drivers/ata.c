/* SEULI DRIVERS — pilote ATA/ATAPI PIO.
 * Lit/écrit des secteurs de 512 octets sur les disques IDE.
 */
#include "ata.h"
#include "console.h"
#include "interrupts.h"

static inline void outb(uint16_t port, uint8_t v) {
    __asm__ volatile("outb %0, %1" :: "a"(v), "Nd"(port));
}
static inline uint8_t inb(uint16_t port) {
    uint8_t r;
    __asm__ volatile("inb %1, %0" : "=a"(r) : "Nd"(port));
    return r;
}
static inline void outw(uint16_t port, uint16_t v) {
    __asm__ volatile("outw %0, %1" :: "a"(v), "Nd"(port));
}
static inline uint16_t inw(uint16_t port) {
    uint16_t r;
    __asm__ volatile("inw %1, %0" : "=a"(r) : "Nd"(port));
    return r;
}

static struct ata_device devices[4]; /* [0]=primary master, [1]=primary slave,
                                       [2]=secondary master, [3]=secondary slave */

static void ata_wait_bsy(uint16_t base) {
    while (inb(base + ATA_REG_STATUS) & ATA_SR_BSY) { __asm__ volatile("pause"); }
}

static int ata_wait_drq(uint16_t base) {
    uint8_t s = inb(base + ATA_REG_STATUS);
    if (s & ATA_SR_ERR) return -1;
    if (!(s & ATA_SR_DRQ)) return -1;
    return 0;
}

static void ata_pio_read_sectors(struct ata_device *dev, uint64_t lba, uint8_t count, void *buf) {
    uint8_t *dst = (uint8_t *)buf;
    int use_lba48 = dev->lba48 && lba > 0x0FFFFFFF;

    outb(dev->base + ATA_REG_DRIVE,
         (use_lba48 ? 0x40 : 0xE0) | (dev->slave << 4) | (uint8_t)((lba >> 24) & 0x0F));
    outb(dev->base + ATA_REG_SECCOUNT0, count);
    outb(dev->base + ATA_REG_LBA0, (uint8_t)(lba & 0xFF));
    outb(dev->base + ATA_REG_LBA1, (uint8_t)((lba >> 8) & 0xFF));
    outb(dev->base + ATA_REG_LBA2, (uint8_t)((lba >> 16) & 0xFF));

    if (use_lba48) {
        outb(dev->base + ATA_REG_LBA0, (uint8_t)((lba >> 24) & 0xFF));
        outb(dev->base + ATA_REG_LBA1, (uint8_t)((lba >> 32) & 0xFF));
        outb(dev->base + ATA_REG_LBA2, (uint8_t)((lba >> 40) & 0xFF));
        outb(dev->base + ATA_REG_COMMAND, 0x24); /* READ SECTORS EXT (LBA48) */
    } else {
        outb(dev->base + ATA_REG_COMMAND, ATA_CMD_READ_SECTORS);
    }

    for (uint8_t s = 0; s < count; s++) {
        ata_wait_bsy(dev->base);
        if (ata_wait_drq(dev->base) != 0) return;
        uint16_t *w = (uint16_t *)(dst + s * ATA_SECTOR_SIZE);
        for (int i = 0; i < 256; i++) w[i] = inw(dev->base);
    }
}

static void ata_pio_write_sectors(struct ata_device *dev, uint64_t lba, uint8_t count, const void *buf) {
    const uint8_t *src = (const uint8_t *)buf;
    int use_lba48 = dev->lba48 && lba > 0x0FFFFFFF;

    outb(dev->base + ATA_REG_DRIVE,
         (use_lba48 ? 0x40 : 0xE0) | (dev->slave << 4) | (uint8_t)((lba >> 24) & 0x0F));
    outb(dev->base + ATA_REG_SECCOUNT0, count);
    outb(dev->base + ATA_REG_LBA0, (uint8_t)(lba & 0xFF));
    outb(dev->base + ATA_REG_LBA1, (uint8_t)((lba >> 8) & 0xFF));
    outb(dev->base + ATA_REG_LBA2, (uint8_t)((lba >> 16) & 0xFF));

    if (use_lba48) {
        outb(dev->base + ATA_REG_LBA0, (uint8_t)((lba >> 24) & 0xFF));
        outb(dev->base + ATA_REG_LBA1, (uint8_t)((lba >> 32) & 0xFF));
        outb(dev->base + ATA_REG_LBA2, (uint8_t)((lba >> 40) & 0xFF));
        outb(dev->base + ATA_REG_COMMAND, 0x34); /* WRITE SECTORS EXT (LBA48) */
    } else {
        outb(dev->base + ATA_REG_COMMAND, ATA_CMD_WRITE_SECTORS);
    }

    for (uint8_t s = 0; s < count; s++) {
        ata_wait_bsy(dev->base);
        if (ata_wait_drq(dev->base) != 0) return;
        const uint16_t *w = (const uint16_t *)(src + s * ATA_SECTOR_SIZE);
        for (int i = 0; i < 256; i++) outw(dev->base, w[i]);
        /* Cache flush après chaque secteur en PIO. */
        ata_wait_bsy(dev->base);
    }
}

static void ata_identify(struct ata_device *dev) {
    outb(dev->base + ATA_REG_DRIVE, (dev->slave ? 0xB0 : 0xA0));
    outb(dev->base + ATA_REG_SECCOUNT0, 0);
    outb(dev->base + ATA_REG_LBA0, 0);
    outb(dev->base + ATA_REG_LBA1, 0);
    outb(dev->base + ATA_REG_LBA2, 0);
    outb(dev->base + ATA_REG_COMMAND, ATA_CMD_IDENTIFY);

    uint8_t st = inb(dev->base + ATA_REG_STATUS);
    if (st == 0) { dev->present = 0; return; }
    ata_wait_bsy(dev->base);

    uint16_t buf[256];
    for (int i = 0; i < 256; i++) buf[i] = inw(dev->base);

    dev->present = 1;
    dev->lba48 = (buf[83] & (1 << 10)) != 0;
    dev->sectors = dev->lba48
        ? ((uint64_t)buf[103] << 48) | ((uint64_t)buf[102] << 32) |
          ((uint64_t)buf[101] << 16) | (uint64_t)buf[100]
        : ((uint64_t)buf[61] << 16) | (uint64_t)buf[60];

    /* Modèle (mots 27..46) et série (mots 10..19). */
    char *m = (char *)(buf + 27);
    for (int i = 0; i < 40; i += 2) { char t = m[i]; m[i] = m[i+1]; m[i+1] = t; }
    m[40] = '\0';
    for (int i = 0; i < 40 && m[i]; i++) dev->model[i] = m[i];
    dev->model[40] = '\0';

    char *s = (char *)(buf + 10);
    for (int i = 0; i < 20; i += 2) { char t = s[i]; s[i] = s[i+1]; s[i+1] = t; }
    s[20] = '\0';
    for (int i = 0; i < 20 && s[i]; i++) dev->serial[i] = s[i];
    dev->serial[20] = '\0';
}

void ata_init(void) {
    devices[0].base = ATA_PRIMARY_BASE;
    devices[0].ctrl = ATA_PRIMARY_CTRL;
    devices[0].irq  = 14;
    devices[0].slave = 0;
    devices[1].base = ATA_PRIMARY_BASE;
    devices[1].ctrl = ATA_PRIMARY_CTRL;
    devices[1].irq  = 14;
    devices[1].slave = 1;

    ata_identify(&devices[0]);
    ata_identify(&devices[1]);

    if (devices[0].present)
        console_printf("[ATA] primaire maître : %s (%u MiB, LBA48=%s)\\n",
                       devices[0].model,
                       (uint32_t)(devices[0].sectors / 2048),
                       devices[0].lba48 ? "oui" : "non");
    else
        console_write("[ATA] primaire maître : aucun\\n");

    if (devices[1].present)
        console_printf("[ATA] primaire esclave : %s (%u MiB, LBA48=%s)\\n",
                       devices[1].model,
                       (uint32_t)(devices[1].sectors / 2048),
                       devices[1].lba48 ? "oui" : "non");
    else
        console_write("[ATA] primaire esclave : aucun\\n");
}

int ata_read_sectors(struct ata_device *dev, uint64_t lba, uint8_t count, void *buf) {
    if (!dev || !dev->present) return -1;
    if (lba + count > dev->sectors) return -1;
    ata_pio_read_sectors(dev, lba, count, buf);
    return 0;
}

int ata_write_sectors(struct ata_device *dev, uint64_t lba, uint8_t count, const void *buf) {
    if (!dev || !dev->present) return -1;
    if (lba + count > dev->sectors) return -1;
    ata_pio_write_sectors(dev, lba, count, buf);
    return 0;
}

struct ata_device *ata_get_primary_master(void) { return devices[0].present ? &devices[0] : NULL; }
struct ata_device *ata_get_primary_slave(void)  { return devices[1].present ? &devices[1] : NULL; }
