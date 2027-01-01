# SEULI OS

**Universal Electronic Control Operating System**

> « UN SEUL SYSTÈME. TOUS VOS APPAREILS. »

SEULI OS est un système d'exploitation indépendant, intelligent, graphique, extensible et open source,
destiné à réunir dans un environnement unifié la gestion d'ordinateurs, le contrôle d'appareils électroniques,
la domotique, l'IA, le contrôle vocal, la 3D, les automatisations et le contrôle à distance.

Dépôt officiel : https://github.com/zeyox86-boop/SEULI-OS

## État du projet

| Phase | Composants | État |
|---|---|---|
| 0 — Audit et conception | docs, schemas, core/ | ✅ Livré |
| 1 — Noyau x86-64 | boot, PMM, VMM, heap, console, IRQ, syscalls, process, scheduler | ✅ Livré et vérifié |
| 2 — Storage/FS/Drivers | ATA, SEULIFS, VFS, pilote RTL8139, registre PCI | ✅ Livré et vérifié |
| 3 — Services | File system avancé, réseau TCP/IP | ⏳ À venir |
| 4 — Interface graphique | Bureau, fenêtres, barre des tâches | ⏳ À venir |
| 5 — Appareils | SEULI CONNECT, pilotes périphériques | ⏳ À venir |
| 6 — Intelligence | SEULI IA, commandes vocales | ⏳ À venir |
| 7 — Finalisation | Sécurité, optimisation, compatibilité | ⏳ À venir |

## Compilation et tests

### Dépendances

- GCC 12+ (x86-64, `-mcmodel=kernel`)
- GNU ld, objcopy
- Python 3.11+ avec `unicorn` (tests d'émulation)

### Commandes

```bash
make              # compile le noyau (ELF64 + binaire)
make test         # vérifie le démarrage réel (émulation Unicorn)
make clean        # nettoie build/
python3 tests/test_phase2.py  # tests unitaires Phase 2 (7/7)
```

### Démarrage QEMU (à vérifier manuellement)

QEMU n'est pas disponible dans l'environnement de test. Les commandes suivantes
démarreront SEULI OS sur une machine disposant de QEMU :

```bash
# Compilation
make

# Démarrage avec sortie série vers le terminal
qemu-system-x86_64 \
    -kernel build/seuli-kernel.elf \
    -nographic \
    -serial mon:stdio \
    -m 256M

# Démarrage avec framebuffer graphique (VGA) et réseau RTL8139
qemu-system-x86_64 \
    -kernel build/seuli-kernel.elf \
    -vga std \
    -net nic,model=rtl8139 -net user \
    -m 256M

# Démarrage avec GRUB (nécessite une image ISO)
# Voir docs/11-phase-1.md pour la procédure ISO
```

## 🚀 Télécharger SEULI OS

### Dernière version stable

Pour obtenir la dernière version stable de SEULI OS :

1. **Via les Releases GitHub** (recommandé) :
   - Allez sur [Releases](https://github.com/zeyox86-boop/SEULI-OS/releases)
   - Téléchargez la dernière version (ex: `SEULI-OS-v1.0.0-build-123.iso`)

2. **Via le fichier LATEST-ISO.json** :
   ```bash
   curl -s https://raw.githubusercontent.com/zeyox86-boop/SEULI-OS/main/LATEST-ISO.json
   ```
   Ce fichier contient les informations sur la dernière ISO validée.

### Builds de développement

Pour tester les dernières modifications :

1. Allez sur [Actions](https://github.com/zeyox86-boop/SEULI-OS/actions)
2. Cliquez sur **"SEULI OS - Automatic ISO Build"**
3. Sélectionnez la dernière exécution réussie
4. Dans **"Artifacts"**, téléchargez l'ISO (ex: `SEULI-OS-609023d.iso`)

### Utilisation de l'ISO

```bash
# Avec QEMU
qemu-system-x86_64 -cdrom SEULI-OS-v1.0.0.iso -m 512M

# Flasher sur USB (Linux)
sudo dd if=SEULI-OS-v1.0.0.iso of=/dev/sdX bs=4M status=progress
sync

# Flasher sur USB (Windows/Mac)
# Utilisez Rufus, Etcher, ou dd
```

📖 **Documentation complète** : [docs/AUTOMATIC_ISO_BUILD.md](docs/AUTOMATIC_ISO_BUILD.md)

## Architecture du noyau

```
kernel/
├── arch/x86_64/       # Boot, GDT, IDT, interruptions, syscalls entry
│   ├── boot.S         # Transition 32→64 bit, pagination initiale
│   ├── gdt.S          # GDT 64-bit + TSS
│   ├── idt.S          # 256 stubs ISR
│   ├── interrupts.c   # PIC, PIT, PS/2, dispatch
│   ├── mb2_header.S   # Header Multiboot2
│   ├── syscall_entry.S # Entry syscall (MSR LSTAR)
│   └── linker.ld      # Higher-half 0xFFFFFFFF80000000
├── drivers/
│   ├── ata.c          # Pilote ATA/ATAPI PIO
│   ├── driver.c       # Registre de pilotes + bus PCI
│   ├── fb_console.c   # Console framebuffer (police 8×16)
│   ├── rtl8139.c      # Pilote réseau Realtek RTL8139
│   └── serial.c       # UART 16550A (COM1)
├── fs/
│   ├── seulifs.c      # Système de fichiers natif SEULIFS
│   └── vfs.c          # Virtual File System (table FD)
├── include/           # Headers (seuli_types, multiboot2, pmm, vmm, heap, etc.)
├── memory/
│   ├── heap.c         # Tas noyau (kmalloc/kfree)
│   ├── pmm.c          # Gestion mémoire physique (bitmap 512 MiB)
│   └── vmm.c          # Pagination 4 niveaux + NX
├── process/
│   └── process.c      # Processus + ordonnanceur round-robin
├── syscalls/
│   └── syscalls.c     # Appels système (ABI v0.1)
├── console.c          # Multiplexage série + framebuffer
├── kernel.c           # Point d'entrée C (kernel_main)
└── lib.c              # Fonctions utilitaires (freestanding)
```

## Résultats de tests

### Phase 1 — Boot noyau (scripts/test_boot.py)

```
[OK] phase A : passage 32->64 + PAE + PG
[OK] long mode + paging actifs
[OK] CR3 charge
[OK] banner noyau
[OK] PMM initialise depuis mmap (254 MiB libres)
[OK] VMM actif
[OK] tas noyau actif
[OK] framebuffer graphique actif
[OK] GDT/IDT/PIC/PIT actifs
[OK] MSR SYSCALL programmes
[OK] ordonnanceur actif
[OK] service init demarre
[OK] boot reussi
[OK] aucune exception CPU
[OK] aucune erreur d'emulation
[OK] tick PIT recus (>= 20)
[OK] PIT programme en mode 3 (0x43=0x36)

SUCCES: tous les tests de demarrage reels sont verifies.
```

### Phase 2 — Tests unitaires (tests/test_phase2.py)

```
[OK] superblock structure (52 octets, magic 0x5345554C)
[OK] inode structure (564 octets, 128 datablocks)
[OK] layout SEULIFS : super@0, inodes@9, data@1033
[OK] bitmap set/get (64 bits)
[OK] VFS FD table (256 slots, 3 réservés, premier libre=3)
[OK] PCI address format
[OK] RTL8139 register offsets

7/7 tests Phase 2 réussis
```

## Limites connues

- **Tests sous émulateur Unicorn** : QEMU non disponible dans le sandbox. Le démarrage réel
  sur QEMU reste à vérifier manuellement avec les commandes ci-dessus.
- **SEULIFS** : système de fichiers plat (pas de répertoires imbriqués), écriture non implémentée
  (atan_write_sectors retourne ENOSYS).
- **RTL8139** : polling uniquement (pas d'interruptions), pas de pile TCP/IP.
- **Framebuffer** : console texte 8×16 uniquement (pas de GUI).
- **Syscalls** : ABI v0.1 limité à 6 appels (WRITE, YIELD, GETPID, UPTIME, EXIT, MEMINFO).

## Documentation

| Document | Contenu |
|---|---|
| [`docs/00-audit-du-depot.md`](docs/00-audit-du-depot.md) | Audit initial du dépôt |
| [`docs/02-decisions-techniques.md`](docs/02-decisions-techniques.md) | Décisions architecturales (ADR) |
| [`docs/03-architecture-logicielle.md`](docs/03-architecture-logicielle.md) | Architecture modulaire |
| [`docs/10-feuille-de-route.md`](docs/10-feuille-de-route.md) | Feuille de route Phases 0–10 |

## Licence

À valider — recommandation : Apache-2.0 (voir ADR-006 dans `docs/02-decisions-techniques.md`).

## Principes

Fonctionnel réel > maquette · Sécurité dès la conception · Protocoles réels uniquement ·
Compatibilité vérifiée, jamais inventée · Données personnelles protégées · Code documenté.
