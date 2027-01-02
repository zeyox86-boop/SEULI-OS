#ifndef SEULI_CONSOLE_H
#define SEULI_CONSOLE_H
#include "seuli_types.h"

/* Sortie série COM1 (0x3F8) : toujours fonctionnelle, utilisée pour les preuves de boot. */
void serial_init(void);
void serial_putc(char c);
void serial_write(const char *s);

/* Console framebuffer (Multiboot2) : texte 80x25 sur le framebuffer graphique. */
void fb_init(uint64_t addr, uint32_t pitch, uint32_t width, uint32_t height, uint8_t bpp);
void fb_putc(char c);
void fb_write(const char *s);
int  fb_is_ready(void);

/* Console système : diffuse vers toutes les sorties actives. */
void console_init(void);
void console_putc(char c);
void console_write(const char *s);
void console_printf(const char *fmt, ...);

#endif
