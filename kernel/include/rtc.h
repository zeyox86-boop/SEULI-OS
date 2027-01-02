/* SEULI KERNEL — RTC (Real Time Clock) via CMOS.
 * Ports 0x70 (adresse) et 0x71 (donnée).
 * Lit l'heure/minute/seconde et la date en BCD ou binaire.
 */
#ifndef SEULI_RTC_H
#define SEULI_RTC_H

#include "seuli_types.h"

struct rtc_time {
    uint8_t second;
    uint8_t minute;
    uint8_t hour;       /* 24h format */
    uint8_t day;
    uint8_t month;
    uint16_t year;
    uint8_t weekday;    /* 0=dimanche */
};

void   rtc_init(void);
struct rtc_time rtc_read(void);
uint32_t rtc_unix_timestamp(void);
uint64_t rtc_uptime_seconds(void);

#endif
