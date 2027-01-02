/* SEULI PROCESS — processus noyau et ordonnanceur préemptif round-robin.
 * La commutation s'effectue sur le tick PIT (100 Hz) en réutilisant le cadre
 * d'interruption : chaque processus possède sa propre pile noyau, contenant
 * un struct registers prêt pour iretq.
 */
#include "process.h"
#include "heap.h"
#include "vmm.h"
#include "console.h"

static struct process procs[MAX_PROCESSES];
static uint32_t next_pid = 1;
static int current_index = -1;
static uint32_t switches;
static int started;

static struct registers *initial_frame(struct process *p) {
    uint64_t frame_top = p->kstack_top;
    struct registers *r =
        (struct registers *)(frame_top - sizeof(struct registers) - 16);
    for (size_t i = 0; i < sizeof(struct registers); i++)
        ((uint8_t *)r)[i] = 0;
    r->cs     = p->privilege == 0 ? 0x08 : 0x23;
    r->ss     = p->privilege == 0 ? 0x10 : 0x1B;
    r->rflags = 0x202;          /* IF = 1 */
    r->rip    = p->entry;
    r->rsp    = p->privilege == 0 ? p->kstack_top : p->ustack_top;
    p->saved_rsp = (uint64_t)(uintptr_t)r;
    return r;
}

static void copy_name(char *dst, const char *src) {
    int i = 0;
    for (; i < 31 && src[i]; i++) dst[i] = src[i];
    dst[i] = '\0';
}

uint32_t process_create_kernel(const char *name, void (*entry)(void)) {
    for (int i = 0; i < MAX_PROCESSES; i++) {
        if (procs[i].state != PROC_FREE) continue;
        struct process *p = &procs[i];
        p->pid = next_pid++;
        copy_name(p->name, name ? name : "unnamed");
        p->state = PROC_READY;
        p->privilege = 0;
        p->cr3 = 0;             /* espace noyau partagé */
        p->kstack = (uint64_t)(uintptr_t)kmalloc(KERNEL_STACK_SIZE);
        if (!p->kstack) { p->state = PROC_FREE; return 0; }
        p->kstack_top = p->kstack + KERNEL_STACK_SIZE;
        p->entry = (uint64_t)(uintptr_t)entry;
        initial_frame(p);
        console_printf("[PROCESS] pid=%u '%s' cree (kstack=0x%p)\n",
                       p->pid, p->name, (unsigned long)p->kstack);
        return p->pid;
    }
    return 0;
}

struct process *process_current(void) {
    return current_index >= 0 ? &procs[current_index] : NULL;
}

struct process *process_by_pid(uint32_t pid) {
    for (int i = 0; i < MAX_PROCESSES; i++)
        if (procs[i].state != PROC_FREE && procs[i].pid == pid) return &procs[i];
    return NULL;
}

uint32_t process_count(void) {
    uint32_t n = 0;
    for (int i = 0; i < MAX_PROCESSES; i++)
        if (procs[i].state != PROC_FREE && procs[i].state != PROC_ZOMBIE) n++;
    return n;
}

uint32_t scheduler_switches(void) { return switches; }

void process_exit(int code) {
    struct process *p = process_current();
    if (!p) return;
    console_printf("[PROCESS] pid=%u '%s' termine (code=%d)\n", p->pid, p->name, code);
    p->state = PROC_ZOMBIE;
    p->exit_code = code;
    /* Forcer une commutation : ne jamais revenir dans une tâche zombie. */
    __asm__ volatile("sti; int $32; cli");
    for (;;) { __asm__ volatile("cli; hlt"); }
}

static int next_ready(int from) {
    for (int step = 1; step <= MAX_PROCESSES; step++) {
        int i = (from + step) % MAX_PROCESSES;
        if (procs[i].state == PROC_READY || procs[i].state == PROC_RUNNING)
            return i;
    }
    return -1;
}

/* Appelée depuis isr_dispatch sur IRQ0. Retourne le RSP de la tâche élue. */
uint64_t scheduler_tick(struct registers *regs) {
    struct process *cur = process_current();
    if (cur && cur->state == PROC_RUNNING) {
        cur->saved_rsp = (uint64_t)(uintptr_t)regs;
        cur->ticks_used++;
    }

    if (!started) {
        /* Premier tick : le contexte de boot devient le processus idle (pid 0). */
        procs[0].pid = 0;
        copy_name(procs[0].name, "seuli-idle");
        procs[0].state = PROC_RUNNING;
        procs[0].privilege = 0;
        procs[0].saved_rsp = (uint64_t)(uintptr_t)regs;
        current_index = 0;
        started = 1;
        /* cur est NULL au premier tick (current_index était -1) : on reste
         * sur le cadre d'interruption capturé par le CPU. */
        return (uint64_t)(uintptr_t)regs;
    }

    int next_i = next_ready(current_index);
    if (next_i < 0 || (next_i == current_index && process_count() <= 1))
        return (uint64_t)(uintptr_t)regs;

    if (cur && cur->state == PROC_RUNNING) cur->state = PROC_READY;
    procs[next_i].state = PROC_RUNNING;
    current_index = next_i;
    switches++;

    extern void tss_set_rsp0(uint64_t rsp0);
    if (procs[next_i].kstack_top) tss_set_rsp0(procs[next_i].kstack_top);
    return procs[next_i].saved_rsp;
}

static void init_thread_entry(void) {
    console_write("[INIT] service seuli-init demarre en anneau 0\n");
    for (;;) {
        __asm__ volatile("sti; hlt; cli");
    }
}

void scheduler_init(void) {
    for (int i = 0; i < MAX_PROCESSES; i++) procs[i].state = PROC_FREE;
    next_pid = 1;
    current_index = -1;
    switches = 0;
    started = 0;
    /* pid 0 = idle (contexte capturé au premier tick), pid 1 = seuli-init. */
    process_create_kernel("seuli-init", init_thread_entry);
    console_write("[SCHED] ordonnanceur round-robin 100 Hz initialise\n");
}
