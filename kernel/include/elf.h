/* SEULI KERNEL — chargeur ELF64.
 * Charge un exécutable ELF64 depuis le VFS dans l'espace utilisateur.
 * Supporte les segments PT_LOAD avec permissions RX/RW.
 */
#ifndef SEULI_ELF_H
#define SEULI_ELF_H

#include "seuli_types.h"

/* En-têtes ELF64 standard. */
#define ELF_MAGIC 0x464C457F  /* "\x7FELF" */
#define ELF_CLASS_64 2
#define ELF_DATA_LE 1
#define ELF_TYPE_EXEC 2
#define ELF_MACHINE_X86_64 0x3E

#define PT_NULL   0
#define PT_LOAD   1
#define PT_DYNAMIC 2
#define PT_INTERP  3

#define PF_X 1
#define PF_W 2
#define PF_R 4

#define ELF64_PHDR_SIZE 56

struct elf64_hdr {
    uint8_t  e_ident[16];
    uint16_t e_type;
    uint16_t e_machine;
    uint32_t e_version;
    uint64_t e_entry;
    uint64_t e_phoff;
    uint64_t e_shoff;
    uint32_t e_flags;
    uint16_t e_ehsize;
    uint16_t e_phentsize;
    uint16_t e_phnum;
    uint16_t e_shentsize;
    uint16_t e_shnum;
    uint16_t e_shstrndx;
} __attribute__((packed));

struct elf64_phdr {
    uint32_t p_type;
    uint32_t p_flags;
    uint64_t p_offset;
    uint64_t p_vaddr;
    uint64_t p_paddr;
    uint64_t p_filesz;
    uint64_t p_memsz;
    uint64_t p_align;
} __attribute__((packed));

struct elf_load_info {
    uint64_t entry;
    uint64_t base_vaddr;
    uint64_t end_vaddr;
    uint32_t num_segments;
};

int elf_validate_header(const struct elf64_hdr *hdr);
int elf_load(int fd, struct elf_load_info *info);

#endif
