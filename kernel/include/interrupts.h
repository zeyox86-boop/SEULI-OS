#ifndef SEULI_INTERRUPTS_H
#define SEULI_INTERRUPTS_H
#include "seuli_types.h"

struct registers {
    uint64_t rax, rbx, rcx, rdx, rbp, rsi, rdi;
    uint64_t r8, r9, r10, r11, r12, r13, r14, r15;
    uint64_t vector, error_code;
    uint64_t rip, cs, rflags, rsp, ss;
};

void idt_flush(void);
void gdt_flush(void);
void tss_flush(void);
void tss_set_rsp0(uint64_t rsp0);
void interrupts_init(void);
void pic_enable_irq(uint8_t irq);
void pic_send_eoi(uint8_t irq);
uint64_t timer_ticks(void);
uint64_t keyboard_scancodes(void);
void timer_sleep(uint64_t ticks);

/* Points d'entrée fournis par scheduler.c / syscalls.c */
uint64_t scheduler_tick(struct registers *regs);
void syscall_dispatch(struct registers *regs);

#endif
