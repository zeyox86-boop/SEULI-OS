/* SEULI KERNEL — GDT/TSS, IDT, PIC 8259, PIT 8253, clavier PS/2.
 * Tout est programmé directement sur le matériel x86 (pas d'émulation).
 */
#include "interrupts.h"
#include "console.h"

extern char gdt_start[];
uint64_t idt_start[512] __attribute__((aligned(16)));

static uint64_t g_ticks;
static uint64_t g_scancodes;

static inline void outb(uint16_t port, uint8_t val) {
    __asm__ volatile("outb %0, %1" :: "a"(val), "Nd"(port));
}
static inline uint8_t inb(uint16_t port) {
    uint8_t r;
    __asm__ volatile("inb %1, %0" : "=a"(r) : "Nd"(port));
    return r;
}

void tss_set_rsp0(uint64_t rsp0) {
    extern char tss_segment[];
    /* Base de la TSS dans le descripteur GDT (index 0x28). */
    uint8_t *desc = (uint8_t *)(gdt_start + 0x28);
    uint64_t base = (uint64_t)(uintptr_t)tss_segment;
    desc[2] = (uint8_t)(base & 0xFF);
    desc[3] = (uint8_t)((base >> 8) & 0xFF);
    desc[4] = (uint8_t)((base >> 16) & 0xFF);
    desc[7] = (uint8_t)((base >> 24) & 0xFF);
    *(uint64_t *)(desc + 8) = base >> 32;
    /* RSP0 : pile noyau utilisée lors d'un passage anneau 3 -> anneau 0. */
    *(uint64_t *)(tss_segment + 36) = rsp0;
    extern uint64_t kernel_tss_rsp0;
    kernel_tss_rsp0 = rsp0;
}

static void idt_set_gate(int vector, uint64_t handler) {
    uint64_t *gate = &idt_start[vector * 2];
    gate[0] = (handler & 0xFFFFULL)
            | (0x08ULL << 16)
            | (0x8EULL << 40)                       /* interrupt gate, DPL0, P=1 */
            | (((handler >> 16) & 0xFFFFFFFFULL) << 48);
    (void)gate; /* les stubs sont dans le lower half (bits 0..63) */
}

/* Tableau des 256 stubs ISR généré dans idt.S. */
extern uint64_t isr_stub_table[];

static void pic_remap(void) {
    uint8_t a1 = inb(0x21), a2 = inb(0xA1);
    outb(0x20, 0x11); outb(0xA0, 0x11);             /* ICW1 : init + ICW4 */
    outb(0x21, 0x20); outb(0xA1, 0x28);             /* ICW2 : IRQ0->32, IRQ8->40 */
    outb(0x21, 0x04); outb(0xA1, 0x02);             /* ICW3 : maître/esclave */
    outb(0x21, 0x01); outb(0xA1, 0x01);             /* ICW4 : 8086 mode */
    outb(0x21, a1);   outb(0xA1, a2);               /* restaurer les masques */
}

void pic_enable_irq(uint8_t irq) {
    if (irq < 8) {
        uint8_t mask = inb(0x21) & ~(1u << irq);
        outb(0x21, mask);
    } else if (irq < 16) {
        uint8_t mask = inb(0xA1) & ~(1u << (irq - 8));
        outb(0xA1, mask);
        outb(0x21, inb(0x21) & ~(1u << 2));         /* démasquer cascade IRQ2 */
    }
}

void pic_send_eoi(uint8_t irq) {
    if (irq >= 8) outb(0xA0, 0x20);
    outb(0x20, 0x20);
}

static void pit_init(uint16_t hz) {
    uint32_t divisor = 1193182u / hz;
    outb(0x43, 0x36);                               /* mode 3, LSB/MSB */
    outb(0x40, (uint8_t)(divisor & 0xFF));
    outb(0x40, (uint8_t)((divisor >> 8) & 0xFF));
}

uint64_t timer_ticks(void) { return g_ticks; }
uint64_t keyboard_scancodes(void) { return g_scancodes; }
void timer_sleep(uint64_t ticks) {
    uint64_t target = g_ticks + ticks;
    while (g_ticks < target) __asm__ volatile("sti; hlt; cli");
}

uint64_t isr_dispatch(struct registers *regs) {
    uint64_t next_rsp = (uint64_t)(uintptr_t)regs;

    if (regs->vector < 32) {
        console_printf("[EXCEPTION] vecteur %u (err=0x%p) RIP=0x%p\n",
                       (unsigned int)regs->vector,
                       (unsigned long)regs->error_code, (unsigned long)regs->rip);
        for (;;) { __asm__ volatile("cli; hlt"); }
    }

    if (regs->vector == 32) {                       /* IRQ0 : PIT */
        g_ticks++;
        next_rsp = scheduler_tick(regs);
        pic_send_eoi(0);
        return next_rsp;
    }
    if (regs->vector == 33) {                       /* IRQ1 : clavier PS/2 */
        uint8_t sc = inb(0x60);
        g_scancodes++;
        (void)sc;
        pic_send_eoi(1);
        return next_rsp;
    }
    if (regs->vector >= 32 && regs->vector < 48)
        pic_send_eoi((uint8_t)(regs->vector - 32));
    return next_rsp;
}

void interrupts_init(void) {
    gdt_flush();
    /* Remplir les 256 entrées IDT depuis isr_stub_table (définie dans idt.S). */
    for (int i = 0; i < 256; i++) idt_set_gate(i, isr_stub_table[i]);
    idt_flush();
    pic_remap();
    pit_init(100);                                  /* 100 Hz = 10 ms */
    pic_enable_irq(0);                              /* timer */
    pic_enable_irq(1);                              /* clavier */
    tss_flush();
    __asm__ volatile("sti");
    console_write("[IRQ] GDT/IDT/PIC/PIT(100Hz)/PS2 initialises\n");
}
