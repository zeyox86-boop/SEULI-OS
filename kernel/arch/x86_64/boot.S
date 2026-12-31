/* SEULI KERNEL — entrée Multiboot2 x86-64 (GAS/AT&T).
 * GRUB charge l'ELF64 à 1 MiB et saute ici en 32-bit protégé :
 *   eax = MULTIBOOT2_BOOTLOADER_MAGIC, ebx = adresse physique de mb2_info.
 *
 * Pagination : identité 0..1 GiB + mapping higher-half du noyau à 0xFFFFFFFF80000000.
 */
#define KERNEL_VMA 0xFFFFFFFF80000000
#define MB (1024 * 1024)

.section .boot, "ax", @progbits
.code32
.global _start
.extern kernel_main

_start:
    cli
    cld
    mov %eax, %esi              /* esi = magic */
    mov %ebx, %edi              /* edi = adresse physique mb2_info */
    mov %ebx, mb2_info_phys     /* sauvegarder pour la reprise 64-bit */

    /* Stack 32-bit temporaire dans .boot (physique, < 1 MiB). */
    mov $boot32_stack_top, %esp

    /* Effacer PML4 + 3 PDPT/PD + 1 PT + 1 PD noyau = 6 pages. */
    mov $pml4, %edi
    xor %eax, %eax
    mov $6 * 4096, %ecx
    rep stosl

    /* PML4[0] -> pdpt_identity ; PML4[511] -> pdpt_kernel */
    mov $pml4, %edi
    mov $(pdpt_identity + 0x3), %eax
    mov %eax, (%edi)
    mov $(pml4 + 511 * 8), %edi
    mov $(pdpt_kernel + 0x3), %eax
    mov %eax, (%edi)

    /* PDPT[0] -> pd_identity ; PDPT[510] -> pd_kernel */
    mov $pdpt_identity, %edi
    mov $(pd_identity + 0x3), %eax
    mov %eax, (%edi)
    mov $(pdpt_kernel + 510 * 8), %edi
    mov $(pd_kernel + 0x3), %eax
    mov %eax, (%edi)

    /* pd_identity : 512 * 2 MiB = 1 GiB d'identité (bit PS=7) */
    mov $pd_identity, %edi
    mov $512, %ecx
    xor %ebx, %ebx
1:
    mov %ebx, %eax
    or $0x83, %eax
    mov %eax, (%edi)
    add $8, %edi
    add $2 * MB, %ebx
    loop 1b

    /* pd_kernel : une PT de 4 MiB (le noyau à 0x100000) */
    mov $pd_kernel, %edi
    mov $(pt_kernel + 0x3), %eax
    mov %eax, (%edi)
    mov $pt_kernel, %edi
    mov $1024, %ecx
    xor %ebx, %ebx
2:
    mov %ebx, %eax
    or $0x3, %eax
    mov %eax, (%edi)
    add $8, %edi
    add $4096, %ebx
    loop 2b

    /* Charger notre propre GDT 64-bit avant le far jump (la GDT du bootloader
     * est en 32-bit et ne permet pas le passage en long mode). */
    lgdt boot_gdt_pointer

    mov $pml4, %eax
    mov %eax, %cr3

    mov %cr4, %eax
    or $(1 << 5), %eax             /* PAE */
    mov %eax, %cr4

    mov $0xC0000080, %ecx          /* EFER */
    rdmsr
    or $(1 << 8), %eax             /* LME */
    wrmsr

    mov %cr0, %eax
    or $(1 << 31) | (1 << 16), %eax /* PG | WP */
    mov %eax, %cr0

    ljmp $0x08, $long_mode_start

.code64
long_mode_start:
    mov $0x10, %ax
    mov %ax, %ds
    mov %ax, %es
    mov %ax, %fs
    mov %ax, %gs
    mov %ax, %ss

    mov $kernel_stack_top, %rsp
    xor %rbp, %rbp

    /* mb2_info est dans la zone identité (< 1 GiB) : physique == virtuel. */
    mov %esi, %edi                 /* arg1 = magic */
    mov mb2_info_phys(%rip), %esi  /* arg2 = mb2_info (adresse physique = virtuelle) */
    call kernel_main

.halt:
    cli
    hlt
    jmp .halt

/* GDT minimale 64-bit utilisée pour la transition 32 -> 64 bits. */
.balign 8
mb2_info_phys:
    .long 0

boot_gdt_pointer:
    .short boot_gdt_end - boot_gdt_start - 1
    .long boot_gdt_start
.balign 8
boot_gdt_start:
    .quad 0x0000000000000000
    .quad 0x00AF9A000000FFFF   /* 0x08 : code 64-bit DPL0 (L=1) */
    .quad 0x00CF92000000FFFF   /* 0x10 : data 64-bit DPL0 */
boot_gdt_end:

.balign 4096
.global pml4, pdpt_identity, pd_identity, pdpt_kernel, pd_kernel, pt_kernel
pml4:           .skip 4096
pdpt_identity:  .skip 4096
pd_identity:    .skip 4096
pdpt_kernel:    .skip 4096
pd_kernel:      .skip 4096
pt_kernel:      .skip 4096

.balign 16
boot32_stack_bottom:
    .skip 8192
boot32_stack_top:

.section .boot
.balign 16
kernel_stack_bottom:
    .skip 32768
kernel_stack_top:
