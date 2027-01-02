#ifndef SEULI_PROCESS_H
#define SEULI_PROCESS_H
#include "seuli_types.h"
#include "interrupts.h"

#define MAX_PROCESSES   32
#define KERNEL_STACK_SIZE 16384
#define USER_STACK_SIZE  16384

enum proc_state {
    PROC_FREE = 0,
    PROC_READY,
    PROC_RUNNING,
    PROC_ZOMBIE
};

struct process {
    uint32_t pid;
    char     name[32];
    int      state;
    uint8_t  privilege;        /* 0 = anneau 0 (noyau), 3 = anneau 3 */
    uint64_t cr3;              /* PML4 physique du processus */
    uint64_t kstack;           /* adresse virtuelle basse de la pile noyau */
    uint64_t kstack_top;
    uint64_t ustack;
    uint64_t ustack_top;
    uint64_t entry;
    uint64_t saved_rsp;        /* pointeur vers struct registers sur kstack */
    uint64_t ticks_used;
    int      exit_code;
};

void scheduler_init(void);
uint32_t process_create_kernel(const char *name, void (*entry)(void));
struct process *process_current(void);
struct process *process_by_pid(uint32_t pid);
uint32_t process_count(void);
uint32_t scheduler_switches(void);
void process_exit(int code);
uint64_t scheduler_tick(struct registers *regs); /* appelée sur IRQ0 */

#endif
