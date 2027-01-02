/* SEULI NETWORK — pilote Realtek RTL8139 (PCI).
 * Le RTL8139 est la carte réseau standard de QEMU (-net nic,model=rtl8139).
 * Phase 2 : détection PCI, initialisation, envoi/réception de trames brutes.
 * Pas de pile TCP/IP (Phase 5).
 */
#ifndef SEULI_RTL8139_H
#define SEULI_RTL8139_H

#include "seuli_types.h"

#define RTL8139_VENDOR  0x10EC
#define RTL8139_DEVICE  0x8139

#define RTL8139_MAC_LEN 6
#define RTL8139_MTU     1514

struct rtl8139 {
    int      present;
    uint8_t  bus, slot, func;
    uint16_t io_base;             /* port I/O bar0 */
    uint8_t  mac[RTL8139_MAC_LEN];
    uint8_t  tx_buf[4][RTL8139_MTU];
    uint8_t  rx_buf[8192 + 16];   /* ring buffer 8 KiB + guard */
    uint32_t rx_pos;
    uint64_t tx_count;
    uint64_t rx_count;
};

int  rtl8139_probe(void);
int  rtl8139_init(void);
int  rtl8139_send(const void *frame, uint32_t len);
int  rtl8139_recv(void *frame, uint32_t maxlen);
struct rtl8139 *rtl8139_get(void);

#endif
