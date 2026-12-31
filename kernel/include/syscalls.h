#ifndef SEULI_SYSCALLS_H
#define SEULI_SYSCALLS_H
#include "seuli_types.h"

/* ABI SEULI KERNEL v0.2 (rax = numéro, retour dans rax) */
#define SYS_WRITE    0   /* rdi=fd (1=console), rsi=buf, rdx=len */
#define SYS_YIELD    1
#define SYS_GETPID   2
#define SYS_UPTIME   3   /* ticks depuis le boot */
#define SYS_EXIT     4   /* rdi=code */
#define SYS_MEMINFO  5   /* rdi=ptr vers struct { free_pages, total_pages } */
#define SYS_OPEN     6   /* rdi=path, rsi=flags, retour fd */
#define SYS_CLOSE    7   /* rdi=fd */
#define SYS_READ     8   /* rdi=fd, rsi=buf, rdx=len */
#define SYS_LSEEK    9   /* rdi=fd, rsi=offset, rdx=whence */
#define SYS_MKDIR    10  /* rdi=path */
#define SYS_UNLINK   11  /* rdi=path */
#define SYS_SLEEP    12  /* rdi=ticks */
#define SYS_EXEC     13  /* rdi=elf_data_ptr, rsi=elf_size (noyau only pour test) */

void syscalls_init(void);
uint64_t syscalls_count(void);

#endif
