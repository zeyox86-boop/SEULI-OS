/* Linker script pour programmes utilisateur SEULI OS (ELF64).
 * Chargés en espace utilisateur (adresse 0x400000).
 */
ENTRY(_start)

SECTIONS
{
    . = 0x400000;

    .text : {
        *(.text .text.*)
    }

    .rodata : {
        *(.rodata .rodata.*)
    }

    .data : {
        *(.data .data.*)
    }

    .bss : {
        *(.bss .bss.* COMMON)
    }
}
