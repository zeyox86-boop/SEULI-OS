/* SEULI MEMORY — pagination 4 niveaux x86-64 (4 KiB pages).
 * Hypothèse Phase 1/2 : les pages de tables sont allouées sous 1 GiB physique,
 * donc accessibles via le mapping identité établi au boot. À lever en Phase 3
 * avec une fenêtre de mapping récursif ou un direct-map complet.
 */
#include "vmm.h"
#include "pmm.h"
#include "console.h"

extern uint64_t pml4[];
extern uint64_t pdpt_kernel[];
extern uint64_t pd_kernel[];
extern uint64_t pt_kernel[];

#define PML4_IDX(v) (((v) >> 39) & 0x1FF)
#define PDPT_IDX(v) (((v) >> 30) & 0x1FF)
#define PD_IDX(v)   (((v) >> 21) & 0x1FF)
#define PT_IDX(v)   (((v) >> 12) & 0x1FF)
#define ADDR_MASK   0x000FFFFFFFFFF000ULL

static uint64_t *entry_ptr(uint64_t table_phys, int index) {
    return (uint64_t *)(uintptr_t)(table_phys + index * 8);
}

static uint64_t get_or_create_table(uint64_t *entry, uint64_t flags) {
    if (*entry & PAGE_PRESENT) return *entry & ADDR_MASK;
    uint64_t phys = pmm_alloc_page();
    if (!phys) return 0;
    *entry = phys | PAGE_PRESENT | PAGE_WRITABLE | flags;
    return phys;
}

static int nx_supported;

void vmm_init(void) {
    uint32_t eax, ebx, ecx, edx;
    __asm__ volatile("cpuid" : "=a"(eax), "=b"(ebx), "=c"(ecx), "=d"(edx)
                     : "a"(0x80000001), "c"(0));
    nx_supported = (edx & (1u << 20)) != 0;
    if (nx_supported) {
        uint64_t efer;
        __asm__ volatile("mov $0xC0000080, %%ecx; rdmsr" : "=a"(efer) :: "ecx");
        efer |= (1ULL << 11); /* NXE */
        __asm__ volatile("mov $0xC0000080, %%ecx; wrmsr" :: "a"(efer) : "ecx");
    }
    console_printf("[VMM] pagination 4 niveaux active, NX=%s\n",
                   nx_supported ? "oui" : "non");
}

int vmm_map_page(uint64_t vaddr, uint64_t paddr, uint64_t flags) {
    vaddr &= ~0xFFFULL;
    paddr &= ~0xFFFULL;
    uint64_t f = flags | PAGE_PRESENT | (nx_supported ? PAGE_NX : 0);

    uint64_t pdpt = get_or_create_table(&pml4[PML4_IDX(vaddr)], 0);
    if (!pdpt) return -1;
    uint64_t pd = get_or_create_table(entry_ptr(pdpt, PDPT_IDX(vaddr)), 0);
    if (!pd) return -1;
    uint64_t pt = get_or_create_table(entry_ptr(pd, PD_IDX(vaddr)), 0);
    if (!pt) return -1;

    uint64_t *pte = entry_ptr(pt, PT_IDX(vaddr));
    *pte = paddr | f;
    __asm__ volatile("invlpg (%0)" :: "r"(vaddr) : "memory");
    return 0;
}

int vmm_unmap_page(uint64_t vaddr) {
    vaddr &= ~0xFFFULL;
    if (!(pml4[PML4_IDX(vaddr)] & PAGE_PRESENT)) return -1;
    uint64_t pdpt = pml4[PML4_IDX(vaddr)] & ADDR_MASK;
    if (!(entry_ptr(pdpt, PDPT_IDX(vaddr))[0] & PAGE_PRESENT)) return -1;
    uint64_t pd = entry_ptr(pdpt, PDPT_IDX(vaddr))[0] & ADDR_MASK;
    if (!(entry_ptr(pd, PD_IDX(vaddr))[0] & PAGE_PRESENT)) return -1;
    uint64_t pt = entry_ptr(pd, PD_IDX(vaddr))[0] & ADDR_MASK;
    uint64_t *pte = entry_ptr(pt, PT_IDX(vaddr));
    if (!(*pte & PAGE_PRESENT)) return -1;
    *pte = 0;
    __asm__ volatile("invlpg (%0)" :: "r"(vaddr) : "memory");
    return 0;
}

uint64_t vmm_get_phys(uint64_t vaddr) {
    if (!(pml4[PML4_IDX(vaddr)] & PAGE_PRESENT)) return 0;
    uint64_t pdpt = pml4[PML4_IDX(vaddr)] & ADDR_MASK;
    uint64_t e1 = entry_ptr(pdpt, PDPT_IDX(vaddr))[0];
    if (!(e1 & PAGE_PRESENT)) return 0;
    if (e1 & (1ULL << 7)) return (e1 & 0x000FFFFFFFE00000ULL) | (vaddr & 0x1FFFFFULL);
    uint64_t pd = e1 & ADDR_MASK;
    uint64_t e2 = entry_ptr(pd, PD_IDX(vaddr))[0];
    if (!(e2 & PAGE_PRESENT)) return 0;
    if (e2 & (1ULL << 7)) return (e2 & 0x000FFFFFFFFE00000ULL) | (vaddr & 0x3FFFFFULL);
    uint64_t pt = e2 & ADDR_MASK;
    uint64_t e3 = entry_ptr(pt, PT_IDX(vaddr))[0];
    if (!(e3 & PAGE_PRESENT)) return 0;
    return (e3 & ADDR_MASK) | (vaddr & 0xFFFULL);
}

int vmm_map_range(uint64_t vaddr, uint64_t paddr, uint64_t size, uint64_t flags) {
    uint64_t n = (size + PAGE_SIZE - 1) / PAGE_SIZE;
    for (uint64_t i = 0; i < n; i++) {
        if (vmm_map_page(vaddr + i * PAGE_SIZE, paddr + i * PAGE_SIZE, flags) != 0)
            return -1;
    }
    return 0;
}

uint64_t vmm_clone_kernel_pml4(void) {
    uint64_t new_pml4 = pmm_alloc_page();
    if (!new_pml4) return 0;
    uint64_t *dst = (uint64_t *)(uintptr_t)new_pml4;
    for (int i = 0; i < 512; i++) dst[i] = 0;
    /* Entrées kernel (index >= 256) partagées en lecture/écriture :
     * le noyau est dans le même espace virtuel higher-half pour tous les processus.
     * Seule la moitié utilisateur (0..255) est propre au processus. */
    for (int i = 256; i < 512; i++) dst[i] = pml4[i];
    return new_pml4;
}
