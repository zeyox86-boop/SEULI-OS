/* SEULI DRIVERS — pilote ATA/ATAPI (PIO, canaux primaire/secondaire).
 * Accès disque via ports I/O x86. Le canal primaire est sur 0x1F0 (IRQ 14),
 * le secondaire sur 0x170 (IRQ 15).
 *
 * Limites Phase 2 : PIO uniquement (pas DMA), secteurs 512 octets,
 * détection LBA28/LBA48, pas ATAPI.
 */
#ifndef SEULI_ATA_H
#define SEULI_ATA_H

#include "seuli_types.h"

#define ATA_PRIMARY_BASE   0x1F0
#define ATA_SECONDARY_BASE 0x170
#define ATA_PRIMARY_CTRL   0x3F6
#define ATA_SECONDARY_CTRL 0x376

/* Registres ATA (offset depuis base). */
#define ATA_REG_DATA      0
#define ATA_REG_ERROR     1
#define ATA_REG_FEATURES  1
#define ATA_REG_SECCOUNT0 2
#define ATA_REG_LBA0      3
#define ATA_REG_LBA1      4
#define ATA_REG_LBA2      5
#define ATA_REG_DRIVE     6
#define ATA_REG_STATUS    7
#define ATA_REG_COMMAND   7

/* Commandes. */
#define ATA_CMD_IDENTIFY       0xEC
#define ATA_CMD_READ_SECTORS   0x20
#define ATA_CMD_WRITE_SECTORS  0x30
#define ATA_CMD_IDENTIFY_PACKET 0xA1

/* Bits STATUS. */
#define ATA_SR_BSY   0x80
#define ATA_SR_DRDY  0x40
#define ATA_SR_DRQ   0x08
#define ATA_SR_ERR   0x01

#define ATA_SECTOR_SIZE 512

struct ata_device {
    uint16_t base;          /* base I/O (0x1F0 ou 0x170) */
    uint16_t ctrl;          /* contrôle (0x3F6 ou 0x376) */
    uint8_t  irq;           /* IRQ associée (14 ou 15) */
    uint8_t  slave;         /* 0 = maître, 1 = esclave */
    int      present;       /* 1 si le périphérique répond */
    int      lba48;         /* 1 si LBA48 supporté */
    uint64_t sectors;       /* nombre total de secteurs */
    char     model[41];     /* modèle (identify) */
    char     serial[21];    /* numéro de série */
};

void ata_init(void);
int  ata_read_sectors(struct ata_device *dev, uint64_t lba, uint8_t count, void *buf);
int  ata_write_sectors(struct ata_device *dev, uint64_t lba, uint8_t count, const void *buf);
struct ata_device *ata_get_primary_master(void);
struct ata_device *ata_get_primary_slave(void);

#endif
