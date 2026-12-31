/* Programme utilisateur SEULI OS — "Hello from Ring 3"
 * Assembleur x86-64, utilise les syscalls SEULI (ABI v0.2).
 * Syscall numbers : WRITE=0, EXIT=4
 * ABI : rax=syscall_number, rdi=arg1, rsi=arg2, rdx=arg3
 */
.section .text
.global _start

_start:
    /* syscall WRITE(1, msg, len) */
    mov $0, %rax              /* SYS_WRITE */
    mov $1, %rdi              /* fd = stdout */
    lea msg(%rip), %rsi       /* buf */
    mov $msg_len, %rdx        /* len */
    syscall

    /* syscall EXIT(0) */
    mov $4, %rax              /* SYS_EXIT */
    xor %rdi, %rdi            /* code = 0 */
    syscall

.section .rodata
msg:
    .ascii "Hello from SEULI OS Ring 3 !\n"
msg_len = . - msg

.section .data
/* Pas de données modifiables pour ce test. */
