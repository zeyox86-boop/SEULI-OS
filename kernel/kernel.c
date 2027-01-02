/* SEULI KERNEL — point d'entrée C après transition 64-bit (boot.S).
 * Séquence d'initialisation réelle : Multiboot2 → PMM → VMM → heap →
 * console framebuffer → GDT/IDT/PIC/PIT → syscalls → ordonnanceur.
 */
#include "seuli_types.h"
#include "multiboot2.h"
#include "console.h"
#include "pmm.h"
#include "vmm.h"
#include "heap.h"
#include "interrupts.h"
#include "syscalls.h"
#include "process.h"
#include "driver.h"
#include "ata.h"
#include "seulifs.h"
#include "vfs.h"
#include "rtl8139.h"
#include "rtc.h"

extern char _text_start[], _text_end[], _rodata_start[], _rodata_end[];
extern char _data_start[], _data_end[], _bss_start[], _bss_end[];

static struct mb2_tag *find_tag(uint64_t info, uint32_t wanted) {
    uint32_t total = *(uint32_t *)(uintptr_t)info;
    uint64_t off = 8;
    while (off + 8 <= total) {
        struct mb2_tag *t = (struct mb2_tag *)(uintptr_t)(info + off);
        if (t->type == MULTIBOOT2_TAG_TYPE_END) break;
        if (t->type == wanted) return t;
        off += (t->size + 7) & ~7ULL;
    }
    return NULL;
}

static void init_framebuffer(uint64_t info) {
    struct mb2_tag *t = find_tag(info, MULTIBOOT2_TAG_TYPE_FRAMEBUFFER);
    if (!t) { console_write("[FB] aucun framebuffer Multiboot2\n"); return; }
    struct mb2_framebuffer *fb = (struct mb2_framebuffer *)t;
    if (fb->framebuffer_type != 1 || fb->framebuffer_bpp < 24) {
        console_printf("[FB] format non pris en charge (type=%u bpp=%u)\n",
                       (unsigned int)fb->framebuffer_type,
                       (unsigned int)fb->framebuffer_bpp);
        return;
    }
    uint64_t size = (uint64_t)fb->framebuffer_pitch * fb->framebuffer_height;
    uint64_t map_size = size > (16ULL * 1024 * 1024) ? (16ULL * 1024 * 1024) : size;
    if (vmm_map_range(VMM_FB_VIRT, fb->framebuffer_addr, map_size, PAGE_WRITABLE) != 0) {
        console_write("[FB] echec du mapping du framebuffer\n");
        return;
    }
    /* Vérifier l'ordre des canaux (RGB vs BGR) : les cartes QEMU sont BGR. */
    uint8_t red_pos = *(uint8_t *)((uintptr_t)t + 32);
    if (red_pos == 0) {
        console_write("[FB] framebuffer RGB detecte\n");
        fb_init(VMM_FB_VIRT, fb->framebuffer_pitch, fb->framebuffer_width,
                fb->framebuffer_height, fb->framebuffer_bpp);
    } else {
        /* Le pilote fb_console écrit B,G,R ; pour l'instant on n'active que
         * les framebuffers BGR (red_pos == 2), cas standard de QEMU/BOCHS. */
        if (red_pos == 2)
            fb_init(VMM_FB_VIRT, fb->framebuffer_pitch, fb->framebuffer_width,
                    fb->framebuffer_height, fb->framebuffer_bpp);
        else
            console_printf("[FB] ordre canaux non pris en charge (R=%u)\n",
                           (unsigned int)red_pos);
    }
    if (fb_is_ready())
        console_printf("[FB] console graphique %ux%u bpp=%u activee\n",
                       fb->framebuffer_width, fb->framebuffer_height,
                       (unsigned int)fb->framebuffer_bpp);
}

void kernel_main(uint32_t magic, uint64_t mb2_info) {
    /* console_init() n'active que le port série ; la framebuffer vient ensuite. */
    console_init();
    console_write("\n=================================================\n");
    console_write("  SEULI KERNEL 0.1.0  -  x86-64  (veritable noyau)\n");
    console_write("  UN SEUL SYSTEME. TOUS VOS APPAREILS.\n");
    console_write("=================================================\n");

    if (magic != MULTIBOOT2_BOOTLOADER_MAGIC) {
        console_write("[FATAL] magic Multiboot2 invalide\n");
        goto halt;
    }
    console_printf("[BOOT] infos Multiboot2 a 0x%p, taille=%u octets\n",
                   (unsigned long)mb2_info, *(uint32_t *)(uintptr_t)mb2_info);
    console_printf("[BOOT] .text 0x%p-0x%p .rodata 0x%p-0x%p\n",
                   (unsigned long)_text_start, (unsigned long)_text_end,
                   (unsigned long)_rodata_start, (unsigned long)_rodata_end);
    console_printf("[BOOT] .data 0x%p-0x%p .bss 0x%p-0x%p\n",
                   (unsigned long)_data_start, (unsigned long)_data_end,
                   (unsigned long)_bss_start, (unsigned long)_bss_end);

    pmm_init(find_tag(mb2_info, MULTIBOOT2_TAG_TYPE_MMAP));
    vmm_init();
    heap_init();
    init_framebuffer(mb2_info);
    interrupts_init();
    syscalls_init();
    scheduler_init();

    /* Phase 2 : pilotes, stockage, FS, réseau. */
    vfs_init();
    driver_probe_all();
    rtc_init();
    ata_init();
    struct ata_device *disk = ata_get_primary_master();
    if (disk && seulifs_mount(disk) != 0) {
        console_write("[FS] pas de SEULIFS valide — formatage de démonstration\\n");
        seulifs_format(disk, "SEULI-ROOT");
    }

    console_write("[BOOT] SEULI KERNEL initialise avec succes\n");
    console_write("[BOOT] preemption activee (PIT 100 Hz), anneau 0\n");

    /* Boucle idle : l'ordonnanceur préemptif tourne sur IRQ0. */
    for (;;) {
        __asm__ volatile("sti; hlt; cli");
    }

halt:
    for (;;) { __asm__ volatile("cli; hlt"); }
}
