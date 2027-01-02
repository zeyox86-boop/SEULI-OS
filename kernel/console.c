/* Console système : multiplexe sortie série + framebuffer. */
#include "console.h"

static char hex_digit(int n) { return "0123456789ABCDEF"[n & 0xF]; }

void console_init(void) {
    serial_init();
}

void console_putc(char c) {
    serial_putc(c);
    fb_putc(c);
}

void console_write(const char *s) {
    serial_write(s);
    fb_write(s);
}

void console_printf(const char *fmt, ...) {
    __builtin_va_list ap;
    __builtin_va_start(ap, fmt);
    char buf[512];
    int i = 0;
    for (const char *p = fmt; *p && i < (int)sizeof(buf) - 1; p++) {
        if (*p != '%') { buf[i++] = *p; continue; }
        p++;
        if (*p == '\0') break;
        if (*p == 's') {
            const char *s = __builtin_va_arg(ap, const char *);
            if (!s) s = "(null)";
            while (*s && i < (int)sizeof(buf) - 1) buf[i++] = *s++;
        } else if (*p == 'd') {
            long v = __builtin_va_arg(ap, int);
            unsigned long u;
            if (v < 0) { buf[i++] = '-'; u = (unsigned long)(-(v + 1)) + 1; }
            else u = (unsigned long)v;
            char tmp[24]; int k = 0;
            do { tmp[k++] = (char)('0' + (u % 10)); u /= 10; } while (u);
            while (k) buf[i++] = tmp[--k];
        } else if (*p == 'u') {
            unsigned long u = __builtin_va_arg(ap, unsigned int);
            char tmp[24]; int k = 0;
            do { tmp[k++] = (char)('0' + (u % 10)); u /= 10; } while (u);
            while (k) buf[i++] = tmp[--k];
        } else if (*p == 'x' || *p == 'X') {
            unsigned long u = __builtin_va_arg(ap, unsigned int);
            char tmp[20]; int k = 0;
            do { tmp[k++] = hex_digit(u & 0xF); u >>= 4; } while (u);
            while (k) buf[i++] = tmp[--k];
        } else if (*p == 'p' || *p == 'l') {
            if (*p == 'l') p++;
            unsigned long u = __builtin_va_arg(ap, unsigned long);
            char tmp[20]; int k = 0;
            do { tmp[k++] = hex_digit(u & 0xF); u >>= 4; } while (u);
            buf[i++] = '0'; buf[i++] = 'x';
            while (k) buf[i++] = tmp[--k];
        } else if (*p == '%') {
            buf[i++] = '%';
        } else {
            buf[i++] = '%'; buf[i++] = *p;
        }
    }
    buf[i] = '\0';
    __builtin_va_end(ap);
    console_write(buf);
}
