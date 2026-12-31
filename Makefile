# SEULI OS — chaîne de compilation reproductible (x86-64, freestanding)
CC      := gcc
LD      := ld
OBJCOPY := objcopy
PYTHON  := python3

BUILD   := build
INCLUDE := kernel/include

CFLAGS   := -std=gnu11 -ffreestanding -fno-pic -fno-stack-protector -fno-builtin \
            -m64 -mcmodel=kernel -mno-red-zone -O2 -Wall -Wextra -I$(INCLUDE)
ASFLAGS  := -m64 -I$(INCLUDE)
LDFLAGS  := -m elf_x86_64 -T kernel/arch/x86_64/linker.ld -nostdlib -z noexecstack

C_SOURCES := $(shell find kernel -name '*.c' | sort)
S_SOURCES := $(shell find kernel -name '*.S' | sort)
OBJECTS   := $(patsubst %.c,$(BUILD)/%.o,$(C_SOURCES)) \
             $(patsubst %.S,$(BUILD)/%.o,$(S_SOURCES))

.PHONY: all clean test boot-test

all: $(BUILD)/seuli-kernel.elf $(BUILD)/seuli-kernel.bin

$(BUILD)/%.o: %.c
	@mkdir -p $(dir $@)
	$(CC) $(CFLAGS) -c $< -o $@

$(BUILD)/%.o: %.S
	@mkdir -p $(dir $@)
	$(CC) $(ASFLAGS) -c $< -o $@

$(BUILD)/seuli-kernel.elf: $(OBJECTS) kernel/arch/x86_64/linker.ld
	$(LD) $(LDFLAGS) -o $@ $(OBJECTS)
	@$(PYTHON) scripts/check_kernel.py $@

$(BUILD)/seuli-kernel.bin: $(BUILD)/seuli-kernel.elf
	$(OBJCOPY) -O binary $< $@

clean:
	rm -rf $(BUILD)

test: all
	$(PYTHON) scripts/test_boot.py

boot-test: test
