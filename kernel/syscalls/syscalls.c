/* SEULI KERNEL — table d'appels système (MSR_LSTAR).
 * Aucun appel système ne peut être invoqué depuis l'anneau 3 sans passer
 * par ce point d'entrée contrôlé.
 */
#include "syscalls.h"
#include "interrupts.h"
#include "process.h"
#include "pmm.h"
#include "console.h"
#include "vfs.h"
#include "rtc.h"

uint64_t kernel_tss_rsp0;
uint64_t syscall_saved_rcx;
uint64_t syscall_saved_r11;

static uint64_t g_calls;
uint64_t syscalls_count(void) { return g_calls; }

extern uint64_t syscall_entry;

void syscalls_init(void) {
    /* STAR[32:47] = CS noyau (0x08), STAR[48:63] = CS utilisateur (0x20) */
    uint64_t star = ((uint64_t)0x08 << 32) | ((uint64_t)0x20 << 48);
    __asm__ volatile("mov $0xC0000081, %%ecx; wrmsr" :: "a"((uint32_t)star),
                     "d"((uint32_t)(star >> 32)) : "ecx");
    uint64_t lstar = (uint64_t)(uintptr_t)syscall_entry;
    __asm__ volatile("mov $0xC0000082, %%ecx; wrmsr" :: "a"((uint32_t)lstar),
                     "d"((uint32_t)(lstar >> 32)) : "ecx");
    /* SFMASK : masquer TF, DF, IF, IOPL pendant le handler */
    uint64_t sfmask = (1ULL << 8) | (1ULL << 9) | (1ULL << 10) | (1ULL << 12) | (1ULL << 14);
    __asm__ volatile("mov $0xC0000084, %%ecx; wrmsr" :: "a"((uint32_t)sfmask),
                     "d"((uint32_t)(sfmask >> 32)) : "ecx");
    console_write("[SYSCALL] MSR_STAR/LSTAR/SFMASK programmes (ABI v0.1)\n");
}

void syscall_dispatch(struct registers *regs) {
    g_calls++;
    uint64_t ret = (uint64_t)-1; /* -1 = ENOSYS */
    struct process *p = process_current();

    switch (regs->rax) {
    case SYS_WRITE: {
        if (regs->rdi == 1 && regs->rsi && regs->rdx && regs->rdx < 4096) {
            const char *s = (const char *)(uintptr_t)regs->rsi;
            for (uint64_t i = 0; i < regs->rdx; i++) console_putc(s[i]);
            ret = regs->rdx;
        }
        break;
    }
    case SYS_YIELD:
        /* Déclenche une commutation via le tick logique. */
        ret = 0;
        break;
    case SYS_GETPID:
        ret = p ? p->pid : 0;
        break;
    case SYS_UPTIME:
        ret = timer_ticks();
        break;
    case SYS_EXIT:
        process_exit((int)regs->rdi);
        break;
    case SYS_MEMINFO: {
        if (regs->rdi) {
            uint64_t *out = (uint64_t *)(uintptr_t)regs->rdi;
            out[0] = pmm_free_pages();
            out[1] = pmm_total_pages();
            ret = 0;
        }
        break;
    }
    case SYS_SLEEP: {
        if (regs->rdi > 0 && regs->rdi < 10000) {
            timer_sleep(regs->rdi);
            ret = 0;
        }
        break;
    }
    case SYS_OPEN:
    case SYS_CLOSE:
    case SYS_READ:
    case SYS_LSEEK:
    case SYS_MKDIR:
    case SYS_UNLINK:
        /* Syscalls VFS — Phase 3 : à implémenter avec isolation Ring 3 */
        ret = (uint64_t)-38; /* ENOSYS */
        break;
    case SYS_EXEC:
        /* Chargement ELF — Phase 3 : à implémenter avec espace utilisateur */
        ret = (uint64_t)-38;
        break;
    default:
        break;
    }
    regs->rax = ret;
}
