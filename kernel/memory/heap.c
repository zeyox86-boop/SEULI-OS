/* SEULI MEMORY — tas noyau (kmalloc/kfree) avec liste de blocs libres.
 * Chaque bloc porte un en-tête 16 octets aligné ; les pages sont obtenues
 * du PMM et mappées dans la fenêtre VMM_HEAP_VIRT.
 */
#include "heap.h"
#include "pmm.h"
#include "vmm.h"
#include "console.h"

#define HEAP_ALIGN 16
#define BLOCK_MAGIC 0x53454D31U  /* "SEM1" */

struct block_hdr {
    uint32_t magic;
    uint32_t size;      /* taille utile */
    uint32_t used;
    uint32_t _pad;
    struct block_hdr *next;
};

static uint64_t heap_cursor = VMM_HEAP_VIRT;
static uint64_t heap_end_virt = VMM_HEAP_VIRT; /* fin de la zone actuellement allouée */
static struct block_hdr *free_list;
static uint64_t used_bytes;

static int heap_grow(size_t need) {
    uint64_t pages = (need + PAGE_SIZE - 1) / PAGE_SIZE;
    if (pages < 4) pages = 4;
    for (uint64_t i = 0; i < pages; i++) {
        uint64_t phys = pmm_alloc_page();
        if (!phys) return -1;
        if (vmm_map_page(heap_end_virt, phys, PAGE_WRITABLE) != 0) return -1;
        heap_end_virt += PAGE_SIZE;
    }
    size_t chunk = pages * PAGE_SIZE;
    struct block_hdr *h = (struct block_hdr *)(uintptr_t)heap_cursor;
    h->magic = BLOCK_MAGIC;
    h->size = (uint32_t)(chunk - sizeof(struct block_hdr));
    h->used = 0;
    h->next = free_list;
    free_list = h;
    heap_cursor += chunk;
    return 0;
}

void heap_init(void) {
    free_list = (struct block_hdr *)0;
    used_bytes = 0;
    if (heap_grow(16 * 1024) != 0)
        console_write("[HEAP] ERREUR: impossible d'allouer le tas initial\n");
    else
        console_printf("[HEAP] tas initialise a 0x%p (%u KiB)\n",
                       (unsigned long)VMM_HEAP_VIRT, 16u);
}

void *kmalloc(size_t size) {
    if (!size) return NULL;
    size = (size + HEAP_ALIGN - 1) & ~(size_t)(HEAP_ALIGN - 1);

    struct block_hdr **pp = &free_list;
    while (*pp) {
        struct block_hdr *h = *pp;
        if (h->size >= size) {
            if (h->size >= size + sizeof(struct block_hdr) + HEAP_ALIGN) {
                struct block_hdr *split =
                    (struct block_hdr *)((uintptr_t)h + sizeof(struct block_hdr) + size);
                split->magic = BLOCK_MAGIC;
                split->size = h->size - size - sizeof(struct block_hdr);
                split->used = 0;
                split->next = h->next;
                h->size = (uint32_t)size;
                h->next = split;
            }
            *pp = h->next;
            h->used = 1;
            used_bytes += size;
            return (void *)((uintptr_t)h + sizeof(struct block_hdr));
        }
        pp = &h->next;
    }
    if (heap_grow(size + sizeof(struct block_hdr) + PAGE_SIZE) != 0) return NULL;
    return kmalloc(size);
}

void kfree(void *ptr) {
    if (!ptr) return;
    struct block_hdr *h = (struct block_hdr *)((uintptr_t)ptr - sizeof(struct block_hdr));
    if (h->magic != BLOCK_MAGIC || !h->used) return;
    h->used = 0;
    used_bytes -= h->size;
    h->next = free_list;
    free_list = h;
}

uint64_t heap_used_bytes(void) { return used_bytes; }
