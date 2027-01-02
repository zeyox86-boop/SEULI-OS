#ifndef SEULI_VMM_H
#define SEULI_VMM_H
#include "seuli_types.h"

#define VMM_KERNEL_VIRT 0xFFFFFFFF80000000ULL
#define VMM_FB_VIRT     0xFFFFFFFFC0000000ULL    /* fenêtre framebuffer 16 MiB */
#define VMM_HEAP_VIRT   0xFFFFFFFFC1000000ULL    /* tas noyau */
#define VMM_USER_VIRT   0x0000000000400000ULL    /* première adresse utilisateur */

#define PAGE_PRESENT  (1ULL << 0)
#define PAGE_WRITABLE (1ULL << 1)
#define PAGE_USER     (1ULL << 2)
#define PAGE_NX       (1ULL << 63)

/* Construit sur les tables de pagination établies par boot.S. */
int  vmm_map_page(uint64_t vaddr, uint64_t paddr, uint64_t flags);
int  vmm_unmap_page(uint64_t vaddr);
uint64_t vmm_get_phys(uint64_t vaddr);   /* 0 si non présent */
int  vmm_map_range(uint64_t vaddr, uint64_t paddr, uint64_t size, uint64_t flags);
void vmm_init(void);                     /* active NX si disponible */

/* Crée une copie de la table PML4 pour un nouveau processus (espace virtuel isolé). */
uint64_t vmm_clone_kernel_pml4(void);

#endif
