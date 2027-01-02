/* SEULI OS — x86-64 higher-half linker script
 * Chargé par un bootloader Multiboot2 à l'adresse physique 1 MiB.
 * L'adresse virtuelle 0xFFFFFFFF80000000 permet l'exécution en anneau 0
 * avec une pagination explicite construite par le noyau.
 *
 * Segments :
 *   boot  : code de démarrage (physique, < 1 MiB) — RX
 *   text  : code principal (virtuel higher-half) — RX
 *   data  : données + BSS (virtuel higher-half) — RW
 */
ENTRY(_start)

KERNEL_VMA = 0xFFFFFFFF80000000;
KERNEL_LMA = 0x00100000;

PHDRS
{
    boot  PT_LOAD FLAGS(5);   /* PF_R | PF_X = 5 */
    text  PT_LOAD FLAGS(5);   /* PF_R | PF_X = 5 */
    data  PT_LOAD FLAGS(6);   /* PF_R | PF_W = 6 */
}

SECTIONS
{
    . = KERNEL_LMA;

    .boot : AT(KERNEL_LMA)
    {
        KEEP(*(.mb2_header))
        *(.boot)
    } :boot

    . += KERNEL_VMA;

    .text : AT(ADDR(.text) - KERNEL_VMA)
    {
        _text_start = .;
        *(.text .text.*)
        _text_end = .;
    } :text

    .rodata : AT(ADDR(.rodata) - KERNEL_VMA)
    {
        _rodata_start = .;
        *(.rodata .rodata.*)
        _rodata_end = .;
    } :text

    .data : AT(ADDR(.data) - KERNEL_VMA)
    {
        _data_start = .;
        *(.data .data.*)
        _data_end = .;
    } :data

    .bss : AT(ADDR(.bss) - KERNEL_VMA)
    {
        _bss_start = .;
        *(.bss .bss.* COMMON)
        _bss_end = .;
    } :data

    . = ALIGN(4096);
    _kernel_end = .;
    _kernel_end_phys = . - KERNEL_VMA;

    /DISCARD/ : { *(.comment) *(.eh_frame) *(.note.*) }
}
