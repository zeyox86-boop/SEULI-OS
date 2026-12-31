#ifndef SEULI_SYSCALLS_H
#define SEULI_SYSCALLS_H
#include "seuli_types.h"

/* ABI SEULI KERNEL v0.1 (rax = numéro, retour dans rax) */
#define SYS_WRITE    0   /* rdi=fd (1=console), rsi=buf, rdx=len */
#define SYS_YIELD    1
#define SYS_GETPID   2
#define SYS_UPTIME   3   /* ticks depuis le boot */
#define SYS_EXIT     4   /* rdi=code */
#define SYS_MEMINFO  5   /* rdi=ptr vers struct { free_pages, total_pages } */

void syscalls_init(void);
uint64_t syscalls_count(void);

#endif
