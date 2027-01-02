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

.PHONY: all clean check test boot-test iso run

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

check: all
	@echo "=== SEULI OS — Tests de validation (CI) ==="
	@echo ""
	@echo "--- Phase 1 : vérifications statiques ---"
	$(PYTHON) scripts/check_kernel.py $(BUILD)/seuli-kernel.elf
	@echo ""
	@echo "--- Phase 2 : tests unitaires ---"
	$(PYTHON) tests/test_phase2.py
	@echo ""
	@echo "=== Tous les tests de validation sont passés ==="

test: all
	$(PYTHON) scripts/test_boot.py

boot-test: test

# Génération de l'ISO bootable GRUB (nécessite grub-mkrescue + xorriso)
iso: all
	@bash tools/make_iso.sh

# Lancement dans QEMU (nécessite qemu-system-x86_64)
run: $(BUILD)/seuli-kernel.elf
	@if ! command -v qemu-system-x86_64 &>/dev/null; then \
		echo "[ERROR] qemu-system-x86_64 introuvable."; \
		echo "  Debian/Ubuntu: sudo apt install qemu-system-x86"; \
		echo "  Fedora:       sudo dnf install qemu-system-x86"; \
		echo "  Arch:         sudo pacman -S qemu-system-x86_64"; \
		exit 1; \
	fi
	@echo "[QEMU] Démarrage de SEULI OS..."
	@echo "[QEMU] Sortie série capturée dans le terminal. Ctrl-A X pour quitter."
	@qemu-system-x86_64 \
		-kernel $(BUILD)/seuli-kernel.elf \
		-m 256M \
		-nographic \
		-serial mon:stdio \
		-no-reboot \
		-no-shutdown

# Lancement avec ISO GRUB (si iso générée)
run-iso: $(BUILD)/seuli-os.iso
	@if ! command -v qemu-system-x86_64 &>/dev/null; then \
		echo "[ERROR] qemu-system-x86_64 introuvable."; \
		exit 1; \
	fi
	@echo "[QEMU] Démarrage depuis ISO GRUB..."
	@qemu-system-x86_64 \
		-cdrom $(BUILD)/seuli-os.iso \
		-m 512M \
		-serial stdio \
		-vga std \
		-no-reboot \
		-no-shutdown

# Lancement avec framebuffer et réseau RTL8139
run-vga: $(BUILD)/seuli-kernel.elf
	@if ! command -v qemu-system-x86_64 &>/dev/null; then \
		echo "[ERROR] qemu-system-x86_64 introuvable."; \
		exit 1; \
	fi
	@qemu-system-x86_64 \
		-kernel $(BUILD)/seuli-kernel.elf \
		-m 256M \
		-vga std \
		-net nic,model=rtl8139 -net user \
		-serial mon:stdio \
		-no-reboot \
		-no-shutdown
