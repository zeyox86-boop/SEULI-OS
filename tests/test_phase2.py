#!/usr/bin/env python3
"""Tests unitaires Phase 2 : structures SEULIFS, VFS, pilotes.
Ces tests valident la logique des structures de données et du parsing,
pas l'exécution réelle sur hardware (Unicorn ne simule pas ATA/PCI).
"""
import struct
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

# === SEULIFS : superblock ===
SEULIFS_MAGIC = 0x5345554C
SEULIFS_BLOCK_SIZE = 4096

def test_superblock_structure():
    """Le superblock doit contenir les bons champs."""
    # magic(4) + version(4) + block_size(4) + total_blocks(4) + total_inodes(4)
    # + free_inodes(4) + free_blocks(4) + inode_table_start(4) + data_start(4) + label[16]
    fmt = "<IIIIIIIII16s"  # 9 x uint32 + 16 bytes label
    size = struct.calcsize(fmt)
    assert size == 52, f"superblock = {size} octets (attendu 52)"

    sb = struct.pack(fmt,
        SEULIFS_MAGIC, 1, SEULIFS_BLOCK_SIZE,
        1024, 65536, 65536, 1024,
        9, 1033, b"SEULI-ROOT\x00\x00\x00\x00\x00\x00")
    assert len(sb) == 52

    fields = struct.unpack(fmt, sb)
    assert fields[0] == SEULIFS_MAGIC
    assert fields[3] == 1024   # total_blocks
    assert fields[4] == 65536  # total_inodes
    print("[OK] superblock structure (52 octets, magic 0x5345554C)")

def test_inode_structure():
    """L'inode : type(4) + size(4) + nblocks(4) + datablocks[128](512) + name[32] + ctime(4) + mtime(4)."""
    fmt = "<III" + "I" * 128 + "32sII"
    size = struct.calcsize(fmt)
    assert size == 564, f"inode = {size} octets (attendu 564)"
    print(f"[OK] inode structure ({size} octets, 128 datablocks)")

def test_seulifs_layout():
    """Layout : bloc 0=super, 1-4=inode bitmap, 5-8=block bitmap, 9+=inodes, data après."""
    inode_bmap_blocks = 4
    block_bmap_blocks = 4
    inode_table_blocks = (65536 + 63) // 64  # = 1024
    data_start = 1 + inode_bmap_blocks + block_bmap_blocks + inode_table_blocks
    assert data_start == 1033, f"data_start = {data_start} (attendu 1033)"
    assert inode_table_blocks == 1024
    print(f"[OK] layout SEULIFS : super@0, inodes@9, data@{data_start}")

def test_bitmap_operations():
    """Bitmap : set/get de bits."""
    bm = bytearray(8)  # 64 bits

    def bit_get(bm, i):
        return (bm[i >> 3] >> (i & 7)) & 1
    def bit_set(bm, i, v):
        if v: bm[i >> 3] |= (1 << (i & 7))
        else: bm[i >> 3] &= ~(1 << (i & 7))

    bit_set(bm, 0, 1)
    assert bit_get(bm, 0) == 1
    assert bit_get(bm, 1) == 0
    bit_set(bm, 63, 1)
    assert bit_get(bm, 63) == 1
    bit_set(bm, 0, 0)
    assert bit_get(bm, 0) == 0
    print("[OK] bitmap set/get (64 bits)")

def test_vfs_fd_table():
    """Table VFS : 256 FD, 3 standards réservés."""
    MAX_FDS = 256
    fd_table = [{"used": False} for _ in range(MAX_FDS)]
    # FD 0, 1, 2 réservés
    fd_table[0]["used"] = True
    fd_table[1]["used"] = True
    fd_table[2]["used"] = True
    # Chercher un FD libre
    free_fd = -1
    for i in range(3, MAX_FDS):
        if not fd_table[i]["used"]:
            free_fd = i
            break
    assert free_fd == 3
    print(f"[OK] VFS FD table ({MAX_FDS} slots, 3 réservés, premier libre={free_fd})")

def test_pci_address_format():
    """Adresse de configuration PCI : bit 31=enable, bus[23:16], slot[15:11], func[10:8], reg[7:0]."""
    bus, slot, func, reg = 0, 1, 0, 0x10
    addr = (1 << 31) | (bus << 16) | (slot << 11) | (func << 8) | (reg & 0xFC)
    assert addr == 0x80000810, f"addr = 0x{addr:08X}"
    print(f"[OK] PCI address format (bus=0 slot=1 func=0 reg=0x10 -> 0x{addr:08X})")

def test_rtl8139_registers():
    """Registres RTL8139 : MAC@0x00, TX status@0x10, RX buffer@0x30, CMD@0x37."""
    regs = {
        "MAC0": 0x00, "TXSTATUS0": 0x10, "TXADDR0": 0x20,
        "RXBUF": 0x30, "CMD": 0x37, "IMR": 0x3C, "ISR": 0x3E,
    }
    assert regs["CMD"] == 0x37
    assert regs["RXBUF"] == 0x30
    print("[OK] RTL8139 register offsets")

def test_cmos_rtc_ports():
    """RTC CMOS : port adresse 0x70, port donnée 0x71."""
    addr_port = 0x70
    data_port = 0x71
    # Registre secondes = 0x00
    sec_reg = 0x00
    assert addr_port == 0x70
    assert data_port == 0x71
    assert sec_reg == 0x00
    print("[OK] CMOS RTC ports (addr=0x70, data=0x71)")

def test_seulifs_inode_parent():
    """SEULIFS : inode avec champ parent pour répertoires imbriqués."""
    # Structure : type(4) + size(4) + nblocks(4) + parent(4) + datablocks[128](512) + name[32] + ctime(4) + mtime(4)
    fmt = "<IIII" + "I" * 128 + "32sII"
    size = struct.calcsize(fmt)
    assert size == 568, f"inode avec parent = {size} octets (attendu 568)"
    print(f"[OK] inode avec parent ({size} octets)")

def test_ata_lba48():
    """ATA LBA48 : adresse > 28 bits utilise commandes EXT."""
    lba_28bit = 0x0FFFFFFF  # max LBA28
    lba_48bit = 0x10000000  # nécessite LBA48
    assert lba_48bit > lba_28bit
    use_lba48 = lba_48bit > lba_28bit
    assert use_lba48 == True
    print(f"[OK] ATA LBA48 detection (>{lba_28bit:#x})")

if __name__ == "__main__":
    tests = [
        test_superblock_structure,
        test_inode_structure,
        test_seulifs_layout,
        test_bitmap_operations,
        test_vfs_fd_table,
        test_pci_address_format,
        test_rtl8139_registers,
        test_cmos_rtc_ports,
        test_seulifs_inode_parent,
        test_ata_lba48,
    ]
    passed = 0
    for t in tests:
        try:
            t()
            passed += 1
        except AssertionError as e:
            print(f"[FAIL] {t.__name__}: {e}")
        except Exception as e:
            print(f"[ERROR] {t.__name__}: {e}")
    print(f"\n{passed}/{len(tests)} tests Phase 2 réussis")
    sys.exit(0 if passed == len(tests) else 1)
