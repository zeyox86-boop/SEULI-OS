/* SEULI DRIVERS — registre de pilotes et bus PCI.
 * Chaque pilote s'enregistre avec un nom, un type et des callbacks d'init/détection.
 */
#ifndef SEULI_DRIVER_H
#define SEULI_DRIVER_H

#include "seuli_types.h"

#define DRIVER_MAX       16
#define DRIVER_NAME_LEN  32

enum driver_type {
    DRV_STORAGE = 1,
    DRV_NETWORK = 2,
    DRV_DISPLAY = 3,
    DRV_INPUT   = 4,
    DRV_USB     = 5,
    DRV_MISC    = 99,
};

struct driver {
    char         name[DRIVER_NAME_LEN];
    enum driver_type type;
    uint16_t     pci_vendor;
    uint16_t     pci_device;
    int          loaded;
    int          (*probe)(void);
    int          (*init)(void);
};

void   driver_register(struct driver *drv);
int    driver_probe_all(void);
struct driver *driver_find(const char *name);
int    driver_count(void);

/* Accès PCI (configuration space via ports 0xCF8/0xCFC). */
uint32_t pci_read32(uint8_t bus, uint8_t slot, uint8_t func, uint8_t reg);
void     pci_write32(uint8_t bus, uint8_t slot, uint8_t func, uint8_t reg, uint32_t val);
int      pci_find_device(uint16_t vendor, uint16_t device, uint8_t *bus, uint8_t *slot, uint8_t *func);

#endif
