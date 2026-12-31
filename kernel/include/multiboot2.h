#ifndef SEULI_MULTIBOOT2_H
#define SEULI_MULTIBOOT2_H

#include "seuli_types.h"

#define MULTIBOOT2_HEADER_MAGIC 0xe9526bd9U
#define MULTIBOOT2_BOOTLOADER_MAGIC 0x36d76289U
#define MULTIBOOT2_TAG_ALIGN 8
#define MULTIBOOT2_TAG_TYPE_END 0
#define MULTIBOOT2_TAG_TYPE_BASIC_MEMINFO 4
#define MULTIBOOT2_TAG_TYPE_FRAMEBUFFER 8
#define MULTIBOOT2_TAG_TYPE_MMAP 6

struct mb2_header_tag {
    uint16_t type;
    uint16_t flags;
    uint32_t size;
};

struct mb2_tag {
    uint32_t type;
    uint32_t size;
} __attribute__((packed));

struct mb2_basic_meminfo {
    uint32_t type;
    uint32_t size;
    uint32_t mem_lower;
    uint32_t mem_upper;
} __attribute__((packed));

struct mb2_framebuffer {
    uint32_t type;
    uint32_t size;
    uint64_t framebuffer_addr;
    uint32_t framebuffer_pitch;
    uint32_t framebuffer_width;
    uint32_t framebuffer_height;
    uint8_t  framebuffer_bpp;
    uint8_t  framebuffer_type;
    uint16_t reserved;
    /* framebuffer_color_info suit si framebuffer_type == 1 (RGB) */
} __attribute__((packed));

struct mb2_mmap_entry {
    uint64_t addr;
    uint64_t len;
    uint32_t type;
    uint32_t reserved;
} __attribute__((packed));

#define MB2_MEMORY_AVAILABLE 1
#define MB2_MEMORY_RESERVED  2
#define MB2_MEMORY_ACPI      3
#define MB2_MEMORY_NVS       4
#define MB2_MEMORY_BADRAM    5

#endif
