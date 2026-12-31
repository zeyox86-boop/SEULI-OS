/* Multiboot2 header — doit figurer dans les 32 premiers KiB de l'image ELF.
 * Format conforme à la spécification GNU Multiboot 2.0 (section 3.1).
 */
/* Constantes extraites de la spec Multiboot 2.0 (éviter d'inclure un header C en asm). */
.set MULTIBOOT2_HEADER_MAGIC, 0xe85250d9
.set MULTIBOOT2_TAG_TYPE_END, 0

.section .mb2_header, "a", @progbits
.balign 8
.global _mb2_header_start
_mb2_header_start:
    .long MULTIBOOT2_HEADER_MAGIC
    .long 0                          /* architecture : i386 (x86-64 via ELF64) */
    .long _mb2_header_end - _mb2_header_start
    .long -(MULTIBOOT2_HEADER_MAGIC + 0 + (_mb2_header_end - _mb2_header_start))

.balign 8
mb2_tag_info_req:
    .short 1                         /* MULTIBOOT_HEADER_TAG_INFORMATION_REQUEST */
    .short 0                         /* non optionnel */
    .long  .info_req_end - mb2_tag_info_req
    .long 4                          /* BASIC_MEMINFO */
    .long 6                          /* MEMMAP */
    .long 8                          /* FRAMEBUFFER */
.info_req_end:

.balign 8
mb2_tag_entry:
    .short 3                         /* MULTIBOOT_HEADER_TAG_ENTRY_ADDRESS (ELF: ignoré) */
    .short 0
    .long 12
    .long _start

.balign 8
mb2_tag_end:
    .short MULTIBOOT2_TAG_TYPE_END
    .short 0
    .long 8
_mb2_header_end:
