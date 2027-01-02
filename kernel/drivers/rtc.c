/* SEULI KERNEL — RTC (Real Time Clock) via CMOS.
 * Lecture de l'horloge matérielle pour timestamps.
 */
#include "rtc.h"
#include "console.h"

static inline uint8_t cmos_read(uint8_t reg) {
    __asm__ volatile("outb %0, %1" :: "a"(reg), "Nd"((uint16_t)0x70));
    uint8_t r;
    __asm__ volatile("inb %1, %0" : "=a"(r) : "Nd"((uint16_t)0x71));
    return r;
}

static uint8_t bcd_to_bin(uint8_t bcd) {
    return ((bcd >> 4) * 10) + (bcd & 0x0F);
}

static int rtc_in_update(void) {
    return cmos_read(0x0A) & 0x80;
}

static void rtc_read_raw(struct rtc_time *t) {
    /* Attendre fin de mise à jour. */
    while (rtc_in_update()) { __asm__ volatile("pause"); }

    t->second = cmos_read(0x00);
    t->minute = cmos_read(0x02);
    t->hour   = cmos_read(0x04);
    t->day    = cmos_read(0x07);
    t->month  = cmos_read(0x08);
    t->year   = cmos_read(0x09);
    t->weekday = cmos_read(0x06);

    /* Conversion BCD si nécessaire. */
    uint8_t status_b = cmos_read(0x0B);
    if (!(status_b & 0x04)) {
        t->second = bcd_to_bin(t->second);
        t->minute = bcd_to_bin(t->minute);
        t->hour   = bcd_to_bin(t->hour);
        t->day    = bcd_to_bin(t->day);
        t->month  = bcd_to_bin(t->month);
        t->year   = bcd_to_bin(t->year);
        t->weekday = bcd_to_bin(t->weekday);
    }

    /* Année sur 2 chiffres -> 4 chiffres. */
    if (t->year < 70) t->year += 2000;
    else t->year += 1900;

    /* Heure 12h -> 24h. */
    if (!(status_b & 0x02) && (t->hour & 0x80)) {
        t->hour = ((t->hour & 0x7F) + 12) % 24;
    }
}

void rtc_init(void) {
    struct rtc_time t = rtc_read();
    console_printf("[RTC] date=%u/%u/%u heure=%u:%u:%u\\n",
                   (unsigned int)t.year, (unsigned int)t.month, (unsigned int)t.day,
                   (unsigned int)t.hour, (unsigned int)t.minute, (unsigned int)t.second);
}

struct rtc_time rtc_read(void) {
    struct rtc_time t;
    /* Lire deux fois pour éviter les incohérences pendant mise à jour. */
    struct rtc_time t1, t2;
    do {
        rtc_read_raw(&t1);
        rtc_read_raw(&t2);
    } while (t1.second != t2.second || t1.minute != t2.minute || t1.hour != t2.hour);
    t = t1;
    return t;
}

uint32_t rtc_unix_timestamp(void) {
    struct rtc_time t = rtc_read();
    /* Calcul simplifié (ignore années bissextiles pour Phase 3). */
    uint32_t days = (t.year - 1970) * 365 + (t.month - 1) * 30 + t.day - 1;
    return days * 86400 + t.hour * 3600 + t.minute * 60 + t.second;
}

uint64_t rtc_uptime_seconds(void) {
    extern uint64_t timer_ticks(void);
    return timer_ticks() / 100; /* PIT 100 Hz */
}
