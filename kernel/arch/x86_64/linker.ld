/* SEULI KERNEL — x86-64 higher-half linker script
 * Chargé par un bootloader Multiboot2 à l'adresse physique 1 MiB.
 * L'adresse virtuelle 0xFFFFFFFF80000000 permet l'exécution en anneau 0
 * avec une pagination explicite construite par le noyau.
 */
ENTRY(_start)

KERNEL_VMA = 0xFFFFFFFF80000000;
KERNEL_LMA = 0x00100000;

SECTIONS
{
    . = KERNEL_LMA;

    .boot : AT(KERNEL_LMA)
    {
        KEEP(*(.mb2_header))
        *(.boot)
    }

    . += KERNEL_VMA;

    .text : AT(ADDR(.text) - KERNEL_VMA)
    {
        _text_start = .;
        *(.text .text.*)
        _text_end = .;
    }

    .rodata : AT(ADDR(.rodata) - KERNEL_VMA)
    {
        _rodata_start = .;
        *(.rodata .rodata.*)
        _rodata_end = .;
    }

    .data : AT(ADDR(.data) - KERNEL_VMA)
    {
        _data_start = .;
        *(.data .data.*)
        _data_end = .;
    }

    .bss : AT(ADDR(.bss) - KERNEL_VMA)
    {
        _bss_start = .;
        *(.bss .bss.* COMMON)
        _bss_end = .;
    }

    . = ALIGN(4096);
    _kernel_end = .;
    _kernel_end_phys = . - KERNEL_VMA;

    /DISCARD/ : { *(.comment) *(.eh_frame) *(.note.*) }
}
