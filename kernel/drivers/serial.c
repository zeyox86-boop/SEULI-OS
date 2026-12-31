/* Pilote UART 16550A (COM1: 0x3F8) — réel, accès ports E/S x86. */
#include "console.h"

#define COM1 0x3F8

static inline void outb(uint16_t port, uint8_t val) {
    __asm__ volatile("outb %0, %1" :: "a"(val), "Nd"(port));
}
static inline uint8_t inb(uint16_t port) {
    uint8_t ret;
    __asm__ volatile("inb %1, %0" : "=a"(ret) : "Nd"(port));
    return ret;
}

void serial_init(void) {
    outb(COM1 + 1, 0x00);  /* désactiver interruptions */
    outb(COM1 + 3, 0x80);  /* DLAB = 1 */
    outb(COM1 + 0, 0x03);  /* diviseur bas : 115200 bauds */
    outb(COM1 + 1, 0x00);  /* diviseur haut */
    outb(COM1 + 3, 0x03);  /* 8N1, DLAB = 0 */
    outb(COM1 + 2, 0xC7);  /* FIFO activé */
    outb(COM1 + 4, 0x0B);  /* DTR + RTS */
}

void serial_putc(char c) {
    while (!(inb(COM1 + 5) & 0x20)) { __asm__ volatile("pause"); }
    outb(COM1, (uint8_t)c);
}

void serial_write(const char *s) {
    if (!s) return;
    while (*s) {
        if (*s == '\n') serial_putc('\r');
        serial_putc(*s++);
    }
}
