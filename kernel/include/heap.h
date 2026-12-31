#ifndef SEULI_HEAP_H
#define SEULI_HEAP_H
#include "seuli_types.h"

void heap_init(void);
void *kmalloc(size_t size);
void kfree(void *ptr);
uint64_t heap_used_bytes(void);

#endif
