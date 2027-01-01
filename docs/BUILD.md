# Compilation de SEULI OS

## Prérequis

### Système hôte (Linux)

```bash
# Ubuntu/Debian
sudo apt install build-essential gcc make nasm python3 \
    grub-pc-bin grub-common xorriso mtools qemu-system-x86

# Fedora
sudo dnf install gcc make nasm python3 \
    grub2-pc-modules grub2-tools xorriso mtools qemu-system-x86
```

### Pour l'application Android

- Android Studio Hedgehog+
- JDK 17
- Android SDK (API 34)

### Pour l'application Desktop

- Node.js 20+
- Rust stable
- Dépendances système Tauri (voir docs/DESKTOP_APP.md)

## Compilation du noyau

```bash
# Compiler le noyau
make

# Nettoyer et recompiler
make clean && make

# Vérifications statiques
make check
```

## Génération de l'ISO

```bash
# Générer l'ISO bootable
make iso

# L'ISO est dans build/seuli-os.iso
ls -lh build/seuli-os.iso
```

## Tests

```bash
# Tests de validation CI (check_kernel.py + test_phase2.py)
make check

# Test Unicorn (émulation CPU, développement uniquement)
make test

# Lancer dans QEMU
make run        # Direct kernel
make run-iso    # Via ISO GRUB
```

## Lancement

```bash
# QEMU (direct kernel, protocole Linux)
make run

# QEMU (ISO via GRUB, Multiboot2)
make run-iso

# VirtualBox
./tools/run_virtualbox.sh

# Vérifier l'ISO
./tools/verify_iso.sh build/seuli-os.iso
```

## Compilation complète

```bash
# Build complet (noyau + ISO)
make clean
make
make iso

# Vérification
sha256sum build/seuli-os.iso
./tools/verify_iso.sh build/seuli-os.iso
```

## Structure des sorties

```
build/
├── seuli-kernel.elf     # Noyau ELF64
├── seuli-kernel.bin     # Noyau binaire
├── seuli-os.iso         # ISO bootable
├── build-info.json      # Métadonnées de build
└── qemu-boot.log        # Logs série QEMU
```

## Reproductibilité

Deux compilations identiques du même commit produisent :
- Le même noyau ELF64 (sauf timestamps)
- La même structure ISO
- Des SHA-256 potentiellement différents (timestamps GRUB)

Pour une reproductibilité binaire exacte, des ajustements supplémentaires seraient nécessaires au niveau du linker et de GRUB.
