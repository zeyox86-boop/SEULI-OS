# SEULI OS — compilation des programmes utilisateur
CC      := gcc
LD      := ld
OBJCOPY := objcopy

BUILD   := ../build/user
INCLUDE := ../kernel/include

CFLAGS  := -std=gnu11 -fno-pic -fno-stack-protector -nostdlib -nostartfiles \
           -m64 -mcmodel=small -O2 -Wall -Wextra -I$(INCLUDE)
ASFLAGS := -m64
LDFLAGS := -m elf_x86_64 -T $(CURDIR)/user.ld -nostdlib

PROGRAMS := hello

.PHONY: all clean

all: $(PROGRAMS)

$(BUILD)/%.o: %.c
	@mkdir -p $(BUILD)
	$(CC) $(CFLAGS) -c $< -o $@

$(BUILD)/%.o: %.S
	@mkdir -p $(BUILD)
	$(CC) $(ASFLAGS) -c $< -o $@

hello: $(BUILD)/hello.o
	$(LD) $(LDFLAGS) -o $(BUILD)/hello $(BUILD)/hello.o
	@echo "[USER] hello compilé : $(BUILD)/hello"

clean:
	rm -rf $(BUILD)
