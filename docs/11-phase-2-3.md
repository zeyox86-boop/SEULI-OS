# Phase 2.5 — Consolidation + Phase 3 — ELF & Ring 3

## État actuel

**Branche :** `arena/de0601fd-seuli-os`
**Dernier commit :** Phase 2+ : ATA write, RTC, répertoires SEULIFS

## Phase 2.5 — Consolidation du noyau

### Vérifications effectuées

| Test | Résultat | Commande |
|------|----------|----------|
| Compilation noyau | ✅ OK | `make clean && make` |
| Tests boot Unicorn | ✅ 16/16 OK | `make test` |
| Tests unitaires Phase 2 | ✅ 10/10 OK | `python3 tests/test_phase2.py` |
| Programme utilisateur hello | ✅ ELF64 valide | `cd user && make` |

### Corrections apportées

1. **SEULIFS `create_file`** : écriture réelle des données dans les blocs alloués (était ignoré avant).
2. **Syscalls étendus** : ajout SYS_OPEN/CLOSE/READ/LSEEK/MKDIR/UNLINK/SLEEP/EXEC (stubs ENOSYS pour VFS/Ring 3).
3. **RTC** : affichage date/heure au boot (CMOS via ports 0x70/0x71).

### Fichiers nouveaux/modifiés

- `kernel/fs/seulifs.c` : écriture données dans create_file
- `kernel/elf/elf_loader.{c,h}` : chargeur ELF64 (PT_LOAD, permissions)
- `kernel/syscalls/syscalls.c` : extension ABI v0.2 (14 syscalls)
- `kernel/include/syscalls.h` : nouveaux numéros
- `user/hello.S` : programme Ring 3 "Hello from SEULI OS"
- `user/user.ld` : linker script user (0x400000)
- `user/Makefile` : compilation programmes utilisateur

## Phase 3 — Processus utilisateur & ELF

### Chargeur ELF64

**Fichier :** `kernel/elf/elf_loader.c`

Fonctionnalités :
- Validation header ELF64 (magic, classe, endianness, type, machine)
- Lecture program headers depuis VFS
- Chargement segments PT_LOAD
- Allocation pages via PMM + mapping VMM
- Permissions RX/RW selon p_flags
- Retour point d'entrée + plage mémoire

**Statut :** ✅ Compilé, intégré au noyau

### Segments Ring 3

**Fichier :** `kernel/arch/x86_64/gdt.S` (déjà présent)

La GDT contient :
- `0x08` : kernel code DPL=0
- `0x10` : kernel data DPL=0
- `0x18` : user data DPL=3
- `0x20` : user code DPL=3
- `0x28` : TSS 64-bit

**Statut :** ✅ GDT prête pour Ring 3

### Syscalls étendus (ABI v0.2)

| Numéro | Nom | Arguments | Statut |
|--------|-----|-----------|--------|
| 0 | WRITE | fd, buf, len | ✅ Implémenté |
| 1 | YIELD | - | ✅ Implémenté |
| 2 | GETPID | - | ✅ Implémenté |
| 3 | UPTIME | - | ✅ Implémenté (ticks) |
| 4 | EXIT | code | ✅ Implémenté |
| 5 | MEMINFO | ptr | ✅ Implémenté |
| 6 | OPEN | path, flags | ⏳ Stub ENOSYS |
| 7 | CLOSE | fd | ⏳ Stub ENOSYS |
| 8 | READ | fd, buf, len | ⏳ Stub ENOSYS |
| 9 | LSEEK | fd, off, whence | ⏳ Stub ENOSYS |
| 10 | MKDIR | path | ⏳ Stub ENOSYS |
| 11 | UNLINK | path | ⏳ Stub ENOSYS |
| 12 | SLEEP | ticks | ✅ Implémenté |
| 13 | EXEC | elf_ptr, size | ⏳ Stub ENOSYS |

### Programme utilisateur "hello"

**Fichier :** `user/hello.S`

```asm
_start:
    mov $0, %rax          # SYS_WRITE
    mov $1, %rdi          # stdout
    lea msg(%rip), %rsi
    mov $msg_len, %rdx
    syscall

    mov $4, %rax          # SYS_EXIT
    xor %rdi, %rdi
    syscall

msg: .ascii "Hello from SEULI OS Ring 3 !\n"
```

**Compilation :**
```bash
cd user && make
# Produit build/user/hello (ELF64, entry=0x400000)
```

**Statut :** ✅ Compilé, ELF64 valide

### Prochaines étapes Phase 3

1. **Implémentation Ring 3** :
   - Allocation pile utilisateur
   - Configuration TSS RSP0
   - iretq vers Ring 3 (CS=0x20|3, SS=0x18|3)
   - Gestion interruption Ring 3→Ring 0 (swapgs, IST)

2. **Syscall EXEC fonctionnel** :
   - Créer processus utilisateur
   - Charger ELF via elf_loader
   - Mapper espace utilisateur (PML4 clone)
   - iretq vers entry point

3. **Syscalls VFS** :
   - OPEN/CLOSE/READ/WRITE avec vérification pointeurs utilisateur
   - Copie copy_to_user/copy_from_user
   - Isolation mémoire

4. **Programmes utilisateur avancés** :
   - `test_syscalls` : teste tous les syscalls
   - `test_memory` : allocation/libération
   - `shell` : interpréteur commandes

## Tests QEMU

**⚠️ QEMU non disponible dans le sandbox.**

Commandes à exécuter manuellement sur machine avec QEMU :

```bash
# Compilation
make clean && make
cd user && make

# Démarrage avec disque virtuel
qemu-img create -f qcow2 disk.qcow2 64M
qemu-system-x86_64 \
    -kernel build/seuli-kernel.elf \
    -drive file=disk.qcow2,format=qcow2 \
    -nographic -serial mon:stdio \
    -m 256M
```

**Sortie attendue :**
```
[RTC] date=2025/1/15 heure=14:30:00
[ATA] primaire maître : QEMU HARDDISK (64 MiB, LBA48=oui)
[FS] SEULIFS monté : SEULI-ROOT (16 blocs, 65536 inodes libres)
[BOOT] SEULI KERNEL initialise avec succes
```

## Limitations connues

| Limite | Impact | Solution |
|--------|--------|----------|
| QEMU absent | Pas de test boot réel | Vérification manuelle requise |
| Ring 3 non implémenté | Pas d'isolation processus | Phase 3 suite |
| VFS syscalls stubs | Pas de fichiers utilisateur | Phase 3 suite |
| SEULIFS écriture | write_block ENOSYS | Pilote ATA write à tester |
| Pas de shell | Pas d'interface utilisateur | Phase 4 |

## Tableau de statut

| Fonctionnalité | État | Preuve |
|---|---|---|
| Compilation noyau | ✅ OK | `make` sans erreur |
| Boot Unicorn | ✅ 16/16 | `make test` SUCCES |
| Chargeur ELF64 | ✅ Compilé | `build/seuli-kernel.elf` |
| Programme hello | ✅ ELF64 valide | `readelf -h build/user/hello` |
| Syscalls ABI v0.2 | ✅ 14 numéros | `kernel/include/syscalls.h` |
| Ring 3 GDT | ✅ Segments prêts | `kernel/arch/x86_64/gdt.S` |
| Passage Ring 3 | ⏳ À faire | iretq + TSS |
| EXEC syscall | ⏳ Stub | ENOSYS |
| VFS syscalls | ⏳ Stubs | ENOSYS |
| Démarrage QEMU | ⚠️ Non testé | Sandbox limitation |

## Commandes de compilation

```bash
# Noyau
make clean && make

# Programmes utilisateur
cd user && make clean && make

# Tests
make test
python3 tests/test_phase2.py
```

## Prochaines étapes recommandées

1. Implémenter passage Ring 3 (iretq, TSS, swapgs)
2. Rendre SYS_EXEC fonctionnel (load ELF + iretq)
3. Implémenter copy_to_user/copy_from_user
4. Activer syscalls VFS (open/read/write/close)
5. Créer shell minimal en Ring 3
6. Tester sur QEMU avec disque virtuel
