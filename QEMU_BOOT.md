# SEULI OS — Premier boot QEMU

Ce document explique comment effectuer le **premier démarrage réel** de SEULI OS dans QEMU.

## ⚠️ Limitation du sandbox de développement

**QEMU n'est PAS installé dans le sandbox de développement Arena.ai.**

Les raisons :
- Pas de droits root (`sudo` échoue)
- Dépôts Debian injoignables (`apt-get update` échoue)
- Le sandbox est isolé du réseau

**Conséquence :** Le boot réel dans QEMU **doit être testé sur une machine hôte** disposant de QEMU.

## 📋 Procédure de test sur machine hôte

### 1. Installer les dépendances

Sur Debian/Ubuntu :
```bash
sudo apt update
sudo apt install build-essential gcc make qemu-system-x86 grub-pc-bin grub-common xorriso mtools
```

Sur Fedora :
```bash
sudo dnf install gcc make qemu-system-x86 grub2-pc-modules grub2-tools-extra xorriso mtools
```

Sur Arch Linux :
```bash
sudo pacman -S base-devel qemu-system-x86_64 grub xorriso mtools
```

### 2. Cloner le dépôt

```bash
git clone https://github.com/zeyox86-boop/SEULI-OS.git
cd SEULI-OS
git checkout arena/de0601fd-seuli-os
```

### 3. Compiler le noyau

```bash
make clean
make
```

Sortie attendue :
```
[CHECK] ELF64 valide, entry=0x101000, Multiboot2@0x1000, 3 segments
[CHECK] LOAD vaddr=0x100000 paddr=0x100000 filesz=0x12000 memsz=0x12000
[CHECK] LOAD vaddr=0xffffffff80112000 paddr=0x112000 filesz=0x6be0 memsz=0x268c8
objcopy -O binary build/seuli-kernel.elf build/seuli-kernel.bin
```

### 4. Vérification statique (sans QEMU)

```bash
python3 scripts/check_boot.py build/seuli-kernel.elf
```

Doit afficher :
```
[BOOT-CHECK] 17 OK, 0 FAIL sur 17 vérifications
[BOOT-CHECK] ✅ Toutes les vérifications statiques passent.
```

### 5. Tests Unicorn (émulation, pas QEMU)

```bash
make test
```

Doit afficher :
```
[OK] phase A : passage 32->64 + PAE + PG
[OK] long mode + paging actifs
...
[OK] PIT programme en mode 3 (0x43=0x36)
SUCCES: tous les tests de demarrage reels sont verifies.
```

### 6. Génération de l'ISO GRUB (optionnel)

```bash
make iso
```

Produit : `build/seuli-os.iso`

### 7. Premier boot QEMU

**Méthode 1 : Démarrage direct (recommandé)**
```bash
make run
```

**Méthode 2 : Depuis l'ISO GRUB**
```bash
make run-iso
```

**Méthode 3 : Avec framebuffer et réseau**
```bash
make run-vga
```

### 8. Script de vérification automatisée

```bash
bash scripts/verify_qemu_boot.sh
```

Ce script :
- Vérifie la présence de QEMU
- Lance le noyau pendant 15 secondes
- Capture la sortie série dans `build/boot.log`
- Recherche les messages de démarrage attendus
- Génère `build/boot_result.txt` (SUCCESS/PARTIAL/FAILURE)

**Sortie attendue en cas de succès :**
```
╔═══════════════════════════════════════════════════════════╗
║         ✅ SUCCÈS — SEULI OS a démarré avec succès       ║
╚═══════════════════════════════════════════════════════════╝
```

## 📊 Sortie série attendue

```
=================================================
  SEULI KERNEL 0.1.0  -  x86-64  (veritable noyau)
  UN SEUL SYSTEME. TOUS VOS APPAREILS.
=================================================
[BOOT] infos Multiboot2 a 0x9000, taille=200 octets
[BOOT] .text 0xFFFFFFFF80112000-0xFFFFFFFF80116B00
[BOOT] .rodata 0xFFFFFFFF80116B00-0xFFFFFFFF80118000
[BOOT] .data 0xFFFFFFFF80118000-0xFFFFFFFF80118100
[BOOT] .bss 0xFFFFFFFF80118100-0xFFFFFFFF80120000
[PMM] pages libres=65223 / 131072, memoire libre: 254 MiB / 512 MiB
[VMM] pagination 4 niveaux active, NX=oui
[HEAP] tas initialise a 0xFFFFFFFFC1000000 (16 KiB)
[FB] aucun framebuffer Multiboot2
[IRQ] GDT/IDT/PIC/PIT(100Hz)/PS2 initialises
[SYSCALL] MSR_STAR/LSTAR/SFMASK programmes (ABI v0.2)
[PROCESS] pid=1 'seuli-init' cree (kstack=0xFFFFFFFFC1004018)
[SCHED] ordonnanceur round-robin 100 Hz initialise
[VFS] table de 256 descripteurs, 3 FD standards, backend SEULIFS
[DRV] 0 pilote(s) charge(s) / 0
[RTC] date=2025/1/15 heure=14:30:00
[ATA] primaire maître : aucun
[ATA] primaire esclave : aucun
[BOOT] SEULI KERNEL initialise avec succes
[BOOT] preemption activee (PIT 100 Hz), anneau 0
```

## 🔍 Diagnostic en cas d'échec

### Le noyau ne démarre pas

1. Vérifier les logs d'erreurs QEMU :
   ```bash
   cat build/qemu_errors.log
   ```

2. Lancer avec logs détaillés :
   ```bash
   qemu-system-x86_64 -kernel build/seuli-kernel.elf \
       -d int,cpu_reset,guest_errors \
       -D /tmp/qemu-debug.log \
       -nographic -serial mon:stdio
   cat /tmp/qemu-debug.log
   ```

3. Consulter `docs/BOOT_TROUBLESHOOTING.md`

### Le noyau démarre mais pas de sortie série

- Vérifier que `-serial mon:stdio` ou `-nographic` est passé
- Tester avec `-serial file:build/boot.log` pour capturer la sortie

### Triple fault ou reboot en boucle

- Capturer les exceptions : `-d int,cpu_reset -D /tmp/qemu.log`
- Vérifier CR2, RIP au moment du crash
- Consulter `docs/BOOT_TROUBLESHOOTING.md`

## 📁 Fichiers générés

Après `bash scripts/verify_qemu_boot.sh` :

| Fichier | Contenu |
|---------|---------|
| `build/boot.log` | Sortie série brute du noyau |
| `build/boot_clean.log` | Sortie série nettoyée (sans \r, \n) |
| `build/qemu_errors.log` | Erreurs QEMU (exceptions, resets) |
| `build/boot_result.txt` | Résultat : SUCCESS / PARTIAL / FAILURE |

## ✅ Critères de réussite

Le boot QEMU est considéré comme **réussi** si :

- [ ] `python3 scripts/check_boot.py` → 17/17 OK
- [ ] `make test` → 16/16 OK
- [ ] `qemu-system-x86_64 -kernel ...` affiche le banner SEULI KERNEL
- [ ] Les messages `[BOOT] SEULI KERNEL initialise avec succes` apparaissent
- [ ] Le noyau reste actif (pas de reboot après 30 secondes)
- [ ] `build/boot_result.txt` contient `SUCCESS`

## 🚀 Commandes rapides

```bash
# Compilation et test complet
make clean && make && make test

# Boot QEMU direct
make run

# Boot QEMU avec vérification automatisée
bash scripts/verify_qemu_boot.sh

# Boot depuis ISO GRUB
make iso && make run-iso

# Boot avec framebuffer + réseau
make run-vga
```

## 📚 Documentation complémentaire

- `docs/BOOT_QEMU.md` : Guide complet de démarrage
- `docs/BOOT_TROUBLESHOOTING.md` : Diagnostic des problèmes
- `scripts/check_boot.py` : Vérification statique (17 tests)
- `scripts/test_boot.py` : Tests Unicorn (émulation)

## 🤝 Contribution

Si vous rencontrez des problèmes de boot :

1. Capturez les logs :
   ```bash
   qemu-system-x86_64 -kernel build/seuli-kernel.elf \
       -d int,cpu_reset -D /tmp/qemu.log \
       -nographic -serial file:build/boot.log
   ```

2. Ouvrez une issue sur GitHub avec :
   - `build/boot.log`
   - `/tmp/qemu.log`
   - Version de QEMU : `qemu-system-x86_64 --version`
   - Système d'exploitation hôte

---

**Note importante :** Les tests Unicorn (`make test`) prouvent que le noyau fonctionne dans un émulateur, mais ne garantissent pas le boot réel dans QEMU. Seul un test avec `qemu-system-x86_64` constitue une preuve de boot réussi.
