/* GDT + TSS x86-64 (anneau 0 et anneau 3) */
.section .text
.global gdt_flush
.global tss_flush

gdt_flush:
    lgdt (gdt_pointer)
    leaq 1f(%rip), %rax
    pushq $0x08
    pushq %rax
    lretq                        /* recharger CS=0x08 sans changement de privilège */
1:
    mov $0x10, %ax
    mov %ax, %ds
    mov %ax, %es
    mov %ax, %fs
    mov %ax, %gs
    mov %ax, %ss
    ret

/* Charge le sélecteur TSS (0x28) via l'instruction ltr. */
tss_flush:
    mov $0x28, %ax
    ltr %ax
    ret

.section .rodata
.balign 8
.global gdt_pointer
.global gdt_start
gdt_pointer:
    .short gdt_end - gdt_start - 1
    .quad gdt_start

.balign 8
gdt_start:
    /* 0x00 : null */
    .quad 0x0000000000000000

    /* 0x08 : kernel code 64-bit, DPL=0, L=1, S=1, P=1, R/W */
    .long 0x0000FFFF
    .long 0x00AF9A00

    /* 0x10 : kernel data 64-bit, DPL=0 */
    .long 0x0000FFFF
    .long 0x00CF9200

    /* 0x18 : user data 64-bit, DPL=3 */
    .long 0x0000FFFF
    .long 0x00CFF200

    /* 0x20 : user code 64-bit, DPL=3, L=1 */
    .long 0x0000FFFF
    .long 0x00AFFA00

    /* 0x28 : TSS 64-bit (limit 0x67 = 104 octets) — base mis à jour par tss_set_rsp0() */
    .long 0x00000067
    .long 0x00008900
    .quad 0x00000000
gdt_end:

.section .bss
.balign 16
.global tss_segment
tss_segment:
    .skip 104
