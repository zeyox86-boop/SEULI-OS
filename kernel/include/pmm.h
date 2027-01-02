#ifndef SEULI_PMM_H
#define SEULI_PMM_H
#include "seuli_types.h"
#include "multiboot2.h"

#define PAGE_SIZE 4096
#define PMM_MAX_RAM (512ULL * 1024 * 1024)   /* Phase 1/2 : 512 MiB max */
#define PMM_MAX_PAGES (PMM_MAX_RAM / PAGE_SIZE)

void pmm_init(struct mb2_tag *mmap_tag);
uint64_t pmm_alloc_page(void);        /* adresse physique, ou 0 si épuisé */
void pmm_free_page(uint64_t paddr);
uint64_t pmm_free_pages(void);
uint64_t pmm_total_pages(void);
int pmm_is_free(uint64_t paddr);

#endif
