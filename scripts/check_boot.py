#!/usr/bin/env python3
"""Vérifications statiques du démarrage SEULI OS (sans QEMU).
Vérifie :
- Header Multiboot2 présent et checksum valide
- Header dans les 32 premiers KiB de l'ELF
- Point d'entrée cohérent avec _start
- Sections .boot, .text positionnées correctement
- Segment LOAD à adresse physique < 4 GiB
- Symboles critiques présents (_start, long_mode_start, kernel_main)
"""
import struct
import subprocess
import sys
from pathlib import Path

ELF = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("build/seuli-kernel.elf")

MB2_MAGIC = 0xE9526BD9
MB2_MAX_OFFSET = 32768  # 32 KiB

def fail(msg):
    print(f"  [FAIL] {msg}")
    return False

def ok(msg):
    print(f"  [OK]   {msg}")
    return True

print(f"[BOOT-CHECK] Analyse de {ELF}\n")

if not ELF.exists():
    print(f"[ERREUR] {ELF} introuvable. Lancez 'make' d'abord.")
    sys.exit(1)

data = ELF.read_bytes()
if data[:4] != b"\x7fELF":
    print("[ERREUR] fichier non-ELF")
    sys.exit(1)

# === 1. Header MB2 ===
magic = struct.pack("<I", MB2_MAGIC)
mb2_off = data.find(magic)
checks = []
checks.append(ok(f"Header MB2 trouvé à offset {mb2_off:#x} ({mb2_off} octets)") if mb2_off >= 0 else fail("Header MB2 introuvable"))
checks.append(ok("Header dans les 32 premiers KiB") if 0 <= mb2_off < MB2_MAX_OFFSET else fail(f"Header hors des 32 KiB ({mb2_off})"))

if 0 <= mb2_off < MB2_MAX_OFFSET:
    hdr = struct.unpack("<IIII", data[mb2_off:mb2_off+16])
    expected_cs = -(hdr[0] + hdr[1] + hdr[2]) & 0xFFFFFFFF
    checks.append(ok(f"Checksum MB2 valide ({hdr[3]:#010x})") if hdr[3] == expected_cs else fail(f"Checksum MB2 invalide ({hdr[3]:#010x} attendu {expected_cs:#010x})"))
    checks.append(ok("Architecture i386 (GRUB boot en 32-bit)") if hdr[1] == 0 else fail(f"Architecture inattendue ({hdr[1]})"))

# === 2. ELF entry point ===
entry = struct.unpack_from("<Q", data, 0x18)[0]
phoff = struct.unpack_from("<Q", data, 0x20)[0]
phentsize, phnum = struct.unpack_from("<HH", data, 0x36)

checks.append(ok(f"ELF64, entry point = {entry:#x}") if entry != 0 else fail("Entry point = 0"))

# === 3. Segments LOAD ===
low_segments = []
for i in range(phnum):
    t, f, p_off, p_vaddr, p_paddr, p_filesz, p_memsz, p_align = \
        struct.unpack_from("<IIQQQQQQ", data, phoff + i * phentsize)
    if t != 1:
        continue
    if p_paddr >= 0x100000000:
        checks.append(fail(f"Segment LOAD paddr={p_paddr:#x} >= 4 GiB"))
    else:
        low_segments.append((p_paddr, p_vaddr, p_filesz))
        checks.append(ok(f"LOAD : vaddr={p_vaddr:#x} paddr={p_paddr:#x} size={p_filesz:#x}"))

# === 4. Symboles critiques ===
try:
    nm_out = subprocess.check_output(["nm", str(ELF)], text=True)
    symbols = {}
    for line in nm_out.splitlines():
        parts = line.split()
        if len(parts) >= 3:
            symbols[parts[2]] = int(parts[0], 16)

    required = ["_start", "long_mode_start", "kernel_main", "gdt_flush", "idt_flush",
                "pml4", "kernel_stack_top"]
    for sym in required:
        if sym in symbols:
            checks.append(ok(f"Symbole {sym} = {symbols[sym]:#x}"))
        else:
            checks.append(fail(f"Symbole {sym} MANQUANT"))
except FileNotFoundError:
    checks.append(fail("nm indisponible"))

# === 5. Cohérence entry/_start ===
if "_start" in symbols:
    if symbols["_start"] == entry:
        checks.append(ok(f"Entry ({entry:#x}) == _start ({symbols['_start']:#x})"))
    else:
        checks.append(fail(f"Entry {entry:#x} != _start {symbols['_start']:#x}"))

# === 6. Segment BOOT à offset 0 du fichier (header MB2) ===
boot_segment = None
for paddr, vaddr, filesz in low_segments:
    if paddr == 0x100000:
        boot_segment = (paddr, vaddr, filesz)
        break

if boot_segment:
    checks.append(ok(f"Segment BOOT à paddr=0x100000 (1 MiB, standard Multiboot)"))
else:
    checks.append(fail("Pas de segment LOAD à paddr=0x100000"))

# === 7. Higher-half kernel segment ===
high_segments = [s for s in low_segments if s[1] >= 0xFFFFFFFF80000000]
if high_segments:
    checks.append(ok(f"Segment higher-half présent (vaddr >= 0xFFFFFFFF80000000)"))
else:
    checks.append(fail("Pas de segment higher-half"))

# === Résultat ===
passed = sum(1 for c in checks if c)
failed = sum(1 for c in checks if not c)
print(f"\n[BOOT-CHECK] {passed} OK, {failed} FAIL sur {len(checks)} vérifications")

if failed > 0:
    print("[BOOT-CHECK] ❌ Des vérifications ont échoué — le boot QEMU risque d'échouer.")
    sys.exit(1)
else:
    print("[BOOT-CHECK] ✅ Toutes les vérifications statiques passent.")
    print("\n[NOTE] Ces vérifications sont nécessaires mais non suffisantes.")
    print("       Le boot réel dans QEMU doit être testé avec 'make run'.")
    sys.exit(0)
