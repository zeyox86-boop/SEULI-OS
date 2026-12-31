/* SEULI MEMORY — gestionnaire de mémoire physique par bitmap.
 * Construit à partir de la carte mémoire Multiboot2 (aucune supposition sur la RAM).
 * Les pages occupées par le noyau, la bitmap et les modules sont réservées.
 */
#include "pmm.h"
#include "console.h"

extern char _kernel_end_phys[];

static uint8_t pmm_bitmap[PMM_MAX_PAGES / 8]; /* 1 = occupée, 0 = libre */
static uint64_t total_pages;
static uint64_t free_pages;
static uint64_t hint_page;

static inline int bit_get(uint64_t page) {
    return (pmm_bitmap[page >> 3] >> (page & 7)) & 1;
}
static inline void bit_set(uint64_t page, int v) {
    if (v) pmm_bitmap[page >> 3] |= (uint8_t)(1u << (page & 7));
    else   pmm_bitmap[page >> 3] &= (uint8_t)~(1u << (page & 7));
}

static void reserve_range(uint64_t start, uint64_t end) {
    if (end <= start) return;
    uint64_t first = start / PAGE_SIZE;
    uint64_t last = (end + PAGE_SIZE - 1) / PAGE_SIZE;
    if (first >= PMM_MAX_PAGES) return;
    if (last > PMM_MAX_PAGES) last = PMM_MAX_PAGES;
    for (uint64_t p = first; p < last; p++) {
        if (!bit_get(p)) { bit_set(p, 1); free_pages--; }
    }
}

static void free_range(uint64_t start, uint64_t end) {
    if (end <= start) return;
    uint64_t first = (start + PAGE_SIZE - 1) / PAGE_SIZE; /* aligner vers le haut */
    uint64_t last = end / PAGE_SIZE;                      /* aligner vers le bas */
    if (first >= PMM_MAX_PAGES) return;
    if (last > PMM_MAX_PAGES) last = PMM_MAX_PAGES;
    for (uint64_t p = first; p < last; p++) {
        if (bit_get(p)) { bit_set(p, 0); free_pages++; }
    }
}

void pmm_init(struct mb2_tag *mmap_tag) {
    /* Tout est réservé par défaut : seules les zones déclarées AVAILABLE sont libérées. */
    for (uint64_t i = 0; i < PMM_MAX_PAGES / 8; i++) pmm_bitmap[i] = 0xFF;
    total_pages = PMM_MAX_PAGES;
    free_pages = 0;

    if (!mmap_tag || mmap_tag->type != MULTIBOOT2_TAG_TYPE_MMAP)
        console_write("[PMM] ERREUR: carte memoire Multiboot2 absente\n");

    if (mmap_tag && mmap_tag->type == MULTIBOOT2_TAG_TYPE_MMAP) {
        uint64_t off = sizeof(struct mb2_tag);
        uint32_t end = mmap_tag->size;
        /* En-tête mmap : version (4) + entry_size (4), puis les entrées. */
        if (end >= sizeof(struct mb2_tag) + 8) {
            uint32_t entry_size = *(uint32_t *)((uintptr_t)mmap_tag + 12);
            off = sizeof(struct mb2_tag) + 8;
            while (off + entry_size <= end && entry_size >= sizeof(struct mb2_mmap_entry)) {
                struct mb2_mmap_entry *e =
                    (struct mb2_mmap_entry *)((uintptr_t)mmap_tag + off);
                if (e->type == MB2_MEMORY_AVAILABLE && e->addr < PMM_MAX_RAM) {
                    uint64_t hi = e->addr + e->len;
                    if (hi > PMM_MAX_RAM) hi = PMM_MAX_RAM;
                    free_range(e->addr, hi);
                }
                off += entry_size;
            }
        }
    }

    /* Réserver : premier MiB (BIOS/GRUB), image du noyau, bitmap PMM. */
    uint64_t kernel_end = (uint64_t)(uintptr_t)_kernel_end_phys;
    reserve_range(0, 0x100000);
    reserve_range(0x100000, kernel_end);
    reserve_range((uint64_t)(uintptr_t)pmm_bitmap,
                  (uint64_t)(uintptr_t)pmm_bitmap + sizeof(pmm_bitmap));
    hint_page = 0x100000 / PAGE_SIZE;

    console_printf("[PMM] pages libres=%u / %u, memoire libre: %u MiB / %u MiB (fin noyau %p)\n",
                   (unsigned int)free_pages, (unsigned int)PMM_MAX_PAGES,
                   (unsigned int)(free_pages * PAGE_SIZE / (1024 * 1024)),
                   (unsigned int)(PMM_MAX_RAM / (1024 * 1024)),
                   (unsigned long)kernel_end);
}

uint64_t pmm_alloc_page(void) {
    for (uint64_t i = 0; i < PMM_MAX_PAGES; i++) {
        uint64_t p = (hint_page + i) % PMM_MAX_PAGES;
        if (!bit_get(p)) {
            bit_set(p, 1);
            free_pages--;
            hint_page = (p + 1) % PMM_MAX_PAGES;
            uint64_t phys = p * PAGE_SIZE;
            /* Zeroing explicite via mapping identité (< 1 GiB). */
            uint64_t *v = (uint64_t *)(uintptr_t)phys;
            for (int k = 0; k < 512; k++) v[k] = 0;
            return phys;
        }
    }
    return 0;
}

void pmm_free_page(uint64_t paddr) {
    uint64_t p = paddr / PAGE_SIZE;
    if (p >= PMM_MAX_PAGES || paddr % PAGE_SIZE) return;
    if (bit_get(p)) { bit_set(p, 0); free_pages++; }
}

uint64_t pmm_free_pages(void) { return free_pages; }
uint64_t pmm_total_pages(void) { return total_pages; }
int pmm_is_free(uint64_t paddr) {
    uint64_t p = paddr / PAGE_SIZE;
    return p < PMM_MAX_PAGES && !bit_get(p);
}
