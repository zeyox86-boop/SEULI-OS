/* SEULI DRIVERS — registre et bus PCI. */
#include "driver.h"
#include "console.h"

static struct driver *drivers[DRIVER_MAX];
static int ndrivers;

void driver_register(struct driver *drv) {
    if (!drv || ndrivers >= DRIVER_MAX) return;
    drivers[ndrivers++] = drv;
    drv->loaded = 0;
}

int driver_probe_all(void) {
    int loaded = 0;
    for (int i = 0; i < ndrivers; i++) {
        struct driver *d = drivers[i];
        if (d->loaded) continue;
        if (d->probe && d->probe() == 0) {
            if (d->init && d->init() == 0) {
                d->loaded = 1;
                loaded++;
                console_printf("[DRV] %s chargé\\n", d->name);
            }
        }
    }
    console_printf("[DRV] %d pilote(s) chargé(s) / %d\\n", loaded, ndrivers);
    return loaded;
}

struct driver *driver_find(const char *name) {
    if (!name) return NULL;
    for (int i = 0; i < ndrivers; i++) {
        int eq = 1;
        for (int j = 0; j < DRIVER_NAME_LEN; j++)
            if (drivers[i]->name[j] != name[j]) { eq = 0; break; }
        if (eq) return drivers[i];
    }
    return NULL;
}

int driver_count(void) { return ndrivers; }

/* === Bus PCI === */
static inline void outl(uint16_t port, uint32_t v) {
    __asm__ volatile("outl %0, %1" :: "a"(v), "Nd"(port));
}
static inline uint32_t inl(uint16_t port) {
    uint32_t r;
    __asm__ volatile("inl %1, %0" : "=a"(r) : "Nd"(port));
    return r;
}

uint32_t pci_read32(uint8_t bus, uint8_t slot, uint8_t func, uint8_t reg) {
    uint32_t addr = (1u << 31) | ((uint32_t)bus << 16) | ((uint32_t)slot << 11) |
                    ((uint32_t)func << 8) | ((uint32_t)(reg & 0xFC));
    outl(0xCF8, addr);
    return inl(0xCFC);
}

void pci_write32(uint8_t bus, uint8_t slot, uint8_t func, uint8_t reg, uint32_t val) {
    uint32_t addr = (1u << 31) | ((uint32_t)bus << 16) | ((uint32_t)slot << 11) |
                    ((uint32_t)func << 8) | ((uint32_t)(reg & 0xFC));
    outl(0xCF8, addr);
    outl(0xCFC, val);
}

int pci_find_device(uint16_t vendor, uint16_t device, uint8_t *bus, uint8_t *slot, uint8_t *func) {
    for (uint8_t b = 0; b < 255; b++)
        for (uint8_t s = 0; s < 32; s++)
            for (uint8_t f = 0; f < 8; f++) {
                uint32_t id = pci_read32(b, s, f, 0);
                uint16_t v = (uint16_t)(id & 0xFFFF);
                uint16_t d = (uint16_t)(id >> 16);
                if (v == vendor && d == device) {
                    *bus = b; *slot = s; *func = f;
                    return 0;
                }
            }
    return -1;
}
