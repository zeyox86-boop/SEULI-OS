/* SEULI KERNEL — chargeur ELF64.
 * Charge un exécutable ELF64 depuis le VFS.
 */
#include "elf.h"
#include "vfs.h"
#include "vmm.h"
#include "pmm.h"
#include "heap.h"
#include "console.h"
#include "lib.h"

int elf_validate_header(const struct elf64_hdr *hdr) {
    if (hdr->e_ident[0] != 0x7F || hdr->e_ident[1] != 'E' ||
        hdr->e_ident[2] != 'L' || hdr->e_ident[3] != 'F') {
        console_write("[ELF] magic invalide\n");
        return -1;
    }
    if (hdr->e_ident[4] != ELF_CLASS_64) {
        console_write("[ELF] classe non 64-bit\n");
        return -1;
    }
    if (hdr->e_ident[5] != ELF_DATA_LE) {
        console_write("[ELF] endianness non LE\n");
        return -1;
    }
    if (hdr->e_type != ELF_TYPE_EXEC) {
        console_write("[ELF] type non exécutable\n");
        return -1;
    }
    if (hdr->e_machine != ELF_MACHINE_X86_64) {
        console_write("[ELF] machine non x86-64\n");
        return -1;
    }
    return 0;
}

int elf_load(int fd, struct elf_load_info *info) {
    if (fd < 0 || !info) return -1;

    /* Lire le header ELF. */
    struct elf64_hdr hdr;
    if (vfs_read(fd, &hdr, sizeof(hdr)) != sizeof(hdr)) {
        console_write("[ELF] lecture header échouée\n");
        return -1;
    }

    if (elf_validate_header(&hdr) != 0) return -1;

    info->entry = hdr.e_entry;
    info->num_segments = 0;
    info->base_vaddr = 0xFFFFFFFFFFFFFFFFULL;
    info->end_vaddr = 0;

    /* Lire les program headers. */
    uint32_t ph_size = hdr.e_phnum * hdr.e_phentsize;
    struct elf64_phdr *phdrs = (struct elf64_phdr *)kmalloc(ph_size);
    if (!phdrs) {
        console_write("[ELF] kmalloc phdrs échoué\n");
        return -1;
    }

    vfs_seek(fd, hdr.e_phoff);
    if (vfs_read(fd, phdrs, ph_size) != (int)ph_size) {
        console_write("[ELF] lecture phdrs échouée\n");
        kfree(phdrs);
        return -1;
    }

    /* Charger chaque segment PT_LOAD. */
    for (uint16_t i = 0; i < hdr.e_phnum; i++) {
        struct elf64_phdr *ph = &phdrs[i];
        if (ph->p_type != PT_LOAD) continue;
        if (ph->p_memsz == 0) continue;

        uint64_t vaddr = ph->p_vaddr & ~0xFFFULL;
        uint64_t vend = (ph->p_vaddr + ph->p_memsz + 0xFFF) & ~0xFFFULL;
        uint64_t npages = (vend - vaddr) / 4096;

        console_printf("[ELF] segment %u : vaddr=0x%p memsz=%u flags=%u\n",
                       i, vaddr, (uint32_t)ph->p_memsz, ph->p_flags);

        /* Allouer et mapper les pages. */
        for (uint64_t p = 0; p < npages; p++) {
            uint64_t page_vaddr = vaddr + p * 4096;
            uint64_t phys = pmm_alloc_page();
            if (!phys) {
                console_write("[ELF] pmm_alloc_page échoué\n");
                kfree(phdrs);
                return -1;
            }

            uint64_t flags = PAGE_PRESENT | PAGE_WRITABLE;
            if (!(ph->p_flags & PF_W)) flags &= ~PAGE_WRITABLE;
            if (ph->p_flags & PF_X) flags |= PAGE_NX ? 0 : 0; /* NX bit géré par vmm */

            if (vmm_map_page(page_vaddr, phys, flags) != 0) {
                console_write("[ELF] vmm_map_page échoué\n");
                kfree(phdrs);
                return -1;
            }

            /* Lire les données du segment. */
            uint64_t file_offset = ph->p_offset + p * 4096 - (ph->p_vaddr - vaddr);
            uint8_t page_buf[4096];
            for (uint32_t j = 0; j < 4096; j++) page_buf[j] = 0;

            if (file_offset < ph->p_offset + ph->p_filesz) {
                vfs_seek(fd, file_offset);
                uint32_t take = ph->p_offset + ph->p_filesz - file_offset;
                if (take > 4096) take = 4096;
                vfs_read(fd, page_buf, take);
            }

            /* Écrire dans la page physique (via mapping identité). */
            uint8_t *page_ptr = (uint8_t *)(uintptr_t)phys;
            kmemcpy(page_ptr, page_buf, 4096);
        }

        if (vaddr < info->base_vaddr) info->base_vaddr = vaddr;
        if (vend > info->end_vaddr) info->end_vaddr = vend;
        info->num_segments++;
    }

    kfree(phdrs);
    console_printf("[ELF] chargé : entry=0x%p segments=%u\n",
                   info->entry, info->num_segments);
    return 0;
}
