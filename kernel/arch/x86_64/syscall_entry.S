/* Point d'entrée SYSCALL x86-64 (MSR_LSTAR).
 * Convention SEULI ABI :
 *   rax = numéro d'appel, rdi/rsi/rdx/r10/r8/r9 = arguments, rax = retour.
 * SYSCALL écrase RCX (RIP retour) et R11 (RFLAGS) : ils sont sauvegardés
 * avant toute autre opération pour être restaurés avant SYSRETQ.
 */
.section .text
.global syscall_entry
.extern syscall_dispatch
.extern kernel_tss_rsp0
.extern syscall_saved_rcx
.extern syscall_saved_r11

syscall_entry:
    cli
    movq %rcx, syscall_saved_rcx(%rip)
    movq %r11, syscall_saved_r11(%rip)
    movq kernel_tss_rsp0(%rip), %rsp

    pushq $0                     /* error_code */
    pushq $0                     /* vector */
    pushq %rax
    pushq %rbx
    pushq %rcx
    pushq %rdx
    pushq %rbp
    pushq %rsi
    pushq %rdi
    pushq %r8
    pushq %r9
    pushq %r10
    pushq %r11
    pushq %r12
    pushq %r13
    pushq %r14
    pushq %r15

    movq %rsp, %rdi
    call syscall_dispatch
    movq %rax, 16(%rsp)          /* regs->rax = valeur de retour */

    popq %r15
    popq %r14
    popq %r13
    popq %r12
    popq %r11
    popq %r10
    popq %r9
    popq %r8
    popq %rdi
    popq %rsi
    popq %rbp
    popq %rdx
    popq %rcx
    popq %rbx
    popq %rax
    addq $16, %rsp

    movq syscall_saved_rcx(%rip), %rcx
    movq syscall_saved_r11(%rip), %r11
    sysretq
