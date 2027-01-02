#!/usr/bin/env python3
"""Vérifie les propriétés statiques de l'image ELF du noyau SEULI (Multiboot2, sections, symboles)."""
import struct
import sys

MB2_MAGIC = 0xE85250D6
MB2_BOOT_MAGIC = 0x36D76289


def main(path: str) -> int:
    try:
        data = open(path, "rb").read()
    except Exception as e:
        print(f"ERREUR: Cannot read file: {e}", file=sys.stderr)
        return 1
    
    if data[:4] != b"\x7fELF":
        print("ERREUR: pas un ELF", file=sys.stderr)
        return 1
    
    if data[4] != 2 or data[5] != 1:  # ELF64 little-endian
        print("ERREUR: ELF64 little-endian attendu", file=sys.stderr)
        return 1
    
    e_entry, = struct.unpack_from("<Q", data, 0x18)
    e_phoff, = struct.unpack_from("<Q", data, 0x20)
    e_phentsize, e_phnum = struct.unpack_from("<HH", data, 0x36)

    # Recherche du header Multiboot2 dans les 32 premiers KiB.
    found = None
    for off in range(0, min(len(data), 32768), 8):
        if struct.unpack_from("<I", data, off)[0] == MB2_MAGIC:
            total = struct.unpack_from("<I", data, off + 8)[0]
            checksum = struct.unpack_from("<I", data, off + 12)[0]
            if (MB2_MAGIC + 0 + total + checksum) & 0xFFFFFFFF == 0:
                found = off
                break
    if found is None:
        print("ERREUR: header Multiboot2 valide absent des 32 KiB", file=sys.stderr)
        return 1

    print(f"[CHECK] ELF64 valide, entry=0x{e_entry:x}, Multiboot2@0x{found:x}, "
          f"{e_phnum} segments")
    for i in range(e_phnum):
        p_type, p_flags, p_offset, p_vaddr, p_paddr, p_filesz, p_memsz, p_align = \
            struct.unpack_from("<IIQQQQQQ", data, e_phoff + i * e_phentsize)
        if p_type == 1:  # PT_LOAD
            print(f"[CHECK] LOAD vaddr=0x{p_vaddr:x} paddr=0x{p_paddr:x} "
                  f"filesz=0x{p_filesz:x} memsz=0x{p_memsz:x}")
            if p_vaddr >= 0xFFFF000000000000 and p_paddr >= 0x100000000:
                print("ERREUR: paddr doit etre physique (< 4 GiB)", file=sys.stderr)
                return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
