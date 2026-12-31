# SEULI OS — Guide de démarrage QEMU

Ce document explique comment démarrer SEULI OS dans une machine virtuelle QEMU,
soit directement avec le noyau ELF, soit via une image ISO amorçable GRUB.

## 1. Dépendances

### Compilation du noyau
- GCC 12+ (x86-64) avec support `-mcmodel=kernel`
- GNU ld, objcopy
- GNU as (GAS, inclus avec GCC)

### Démarrage (au choix)

**Méthode directe (`-kernel`) — la plus simple :**
- `qemu-system-x86_64` (paquet `qemu-system-x86`)

**Méthode ISO GRUB (pour installation sur matériel) :**
- `qemu-system-x86_64`
- `grub-mkrescue` (paquets `grub-common`, `grub-pc-bin`)
- `xorriso` (paquet `xorriso`)
- `mtools` (paquet `mtools`)

### Installation rapide

```bash
# Debian / Ubuntu
sudo apt install build-essential qemu-system-x86 grub-pc-bin grub-common xorriso mtools

# Fedora
sudo dnf install gcc make qemu-system-x86 grub2-pc-modules grub2-tools-extra xorriso mtools

# Arch Linux
sudo pacman -S base-devel qemu-system-x86_64 grub xorriso mtools
```

## 2. Compilation

```bash
make clean && make
```

Sortie attendue :
```
[CHECK] ELF64 valide, entry=0x101000, Multiboot2@0x1000, 3 segments
[CHECK] LOAD vaddr=0x100000 paddr=0x100000 filesz=0x12000 memsz=0x12000
[CHECK] LOAD vaddr=0xffffffff80112000 paddr=0x112000 filesz=0x6be0 memsz=0x26848
objcopy -O binary build/seuli-kernel.elf build/seuli-kernel.bin
```

## 3. Vérification statique (sans QEMU)

```bash
python3 scripts/check_boot.py build/seuli-kernel.elf
```

Vérifie :
- Header Multiboot2 valide et à offset < 32 KiB
- Checksum du header MB2
- Entry point = `_start`
- Segment BOOT à paddr=0x100000
- Segment higher-half présent
- Symboles critiques (_start, long_mode_start, kernel_main, etc.)

## 4. Démarrage direct (recommandé pour le développement)

La méthode la plus simple : QEMU charge directement le noyau ELF.

```bash
make run
```

Équivalent manuel :
```bash
qemu-system-x86_64 \
    -kernel build/seuli-kernel.elf \
    -m 256M \
    -nographic \
    -serial mon:stdio \
    -no-reboot \
    -no-shutdown
```

**Sortie série attendue :**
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
[PMM] pages libres=XXXXX / 131072, memoire libre: XXX MiB / 512 MiB
[VMM] pagination 4 niveaux active, NX=oui
[HEAP] tas initialise a 0xFFFFFFFFC1000000 (16 KiB)
[IRQ] GDT/IDT/PIC/PIT(100Hz)/PS2 initialises
[SYSCALL] MSR_STAR/LSTAR/SFMASK programmes (ABI v0.2)
[PROCESS] pid=1 'seuli-init' cree
[SCHED] ordonnanceur round-robin 100 Hz initialise
[VFS] table de 256 descripteurs, 3 FD standards
[DRV] 0 pilote(s) charge(s) / 0
[RTC] date=2025/1/15 heure=14:30:00
[ATA] primaire maître : aucun
[ATA] primaire esclave : aucun
[BOOT] SEULI KERNEL initialise avec succes
[BOOT] preemption activee (PIT 100 Hz), anneau 0
```

Pour quitter QEMU : `Ctrl-A` puis `X`.

### Avec framebuffer VGA et réseau RTL8139

```bash
make run-vga
```

Équivalent :
```bash
qemu-system-x86_64 \
    -kernel build/seuli-kernel.elf \
    -m 256M \
    -vga std \
    -net nic,model=rtl8139 -net user \
    -serial mon:stdio \
    -no-reboot \
    -no-shutdown
```

Cette variante :
- Active le framebuffer VGA 1024×768 (le pilote fb_console l'utilise)
- Présente une carte RTL8139 au pilote réseau

## 5. Démarrage via ISO GRUB (pour installation sur matériel)

### 5.1. Générer l'ISO

```bash
make iso
```

Cela appelle `tools/make_iso.sh` qui :
1. Vérifie la présence de `grub-mkrescue` et `xorriso`
2. Copie le noyau dans `iso/boot/seuli-kernel.elf`
3. Vérifie que GRUB reconnaît le noyau comme Multiboot2 (`grub-file --is-x86-multiboot2`)
4. Génère `build/seuli-os.iso` avec `grub-mkrescue`

### 5.2. Lancer l'ISO

```bash
make run-iso
```

Équivalent :
```bash
qemu-system-x86_64 \
    -cdrom build/seuli-os.iso \
    -m 512M \
    -serial stdio \
    -vga std \
    -no-reboot \
    -no-shutdown
```

GRUB affiche un menu avec 2 entrées :
- **SEULI OS** : démarrage standard
- **SEULI OS (serial only)** : force la console texte (si le framebuffer pose problème)

Après 5 secondes, la première entrée démarre automatiquement.

## 6. Diagnostic de problèmes de boot

### 6.1. Le noyau ne démarre pas du tout

Symptôme : QEMU affiche "Boot failed" ou redémarre en boucle.

1. Vérifier le header MB2 :
   ```bash
   python3 scripts/check_boot.py build/seuli-kernel.elf
   ```
2. Vérifier que `_start` est bien à l'entry point :
   ```bash
   nm build/seuli-kernel.elf | grep _start
   readelf -h build/seuli-kernel.elf | grep Entry
   ```
3. Vérifier la section `.mb2_header` :
   ```bash
   readelf -S build/seuli-kernel.elf | grep mb2
   ```

### 6.2. Le noyau démarre mais plante immédiatement

Symptôme : QEMU affiche "Triple fault" ou "Guest rebooted".

Causes probables :
- Pile 32-bit mal initialisée dans boot.S → vérifier `boot32_stack_top`
- Pile 64-bit mal initialisée → vérifier `kernel_stack_top`
- GDT invalide → vérifier `gdt_flush` et les sélecteurs
- Page tables invalides → vérifier PML4 à `0x102000`

Solution : démarrer avec `-d int,cpu_reset` pour voir les exceptions :
```bash
qemu-system-x86_64 -kernel build/seuli-kernel.elf -d int,cpu_reset -D /tmp/qemu.log
cat /tmp/qemu.log
```

### 6.3. Le noyau démarre mais pas de sortie série

Symptôme : QEMU tourne mais rien sur le terminal.

1. Vérifier que `-serial mon:stdio` est bien passé
2. Tester avec `-nographic` au lieu de `-serial`
3. Le noyau initialise COM1 à 0x3F8 (standard). QEMU mappe COM1 par défaut.

### 6.4. Page fault au démarrage

Symptôme : `#PF` dans les logs QEMU, CR2 donne l'adresse fautive.

Causes :
- Accès à une adresse non mappée
- Code exécuté hors des segments chargés
- Pile qui déborde

Solution : examiner CR2, RIP, et les page tables à ce moment.

## 7. Tests de stabilité

Une fois le noyau démarré, laisser tourner au moins 30 secondes pour vérifier :
- Pas de triple fault
- Pas de reboot spontané
- Le timer PIT 100 Hz tourne (compteur de ticks croissant)
- L'ordonnanceur commute les tâches

Commande de test longue durée :
```bash
timeout 60 qemu-system-x86_64 \
    -kernel build/seuli-kernel.elf \
    -m 256M -nographic -serial mon:stdio \
    -no-reboot -no-shutdown
echo "Code de sortie : $?"  # 0 = stabilité, 124 = timeout (OK), autre = crash
```

## 8. Structure de l'ISO

```
iso/
├── boot/
│   ├── grub/
│   │   └── grub.cfg        # Menu GRUB
│   └── seuli-kernel.elf    # Noyau ELF64 Multiboot2
```

L'ISO générée contient aussi les modules GRUB (i386-pc/) ajoutés par grub-mkrescue.

## 9. Architecture de démarrage

```
┌─────────────────────────────────────────────────────┐
│  GRUB (chargeur Multiboot2)                          │
│  - Lit l'ELF64                                      │
│  - Charge segments à paddr=0x100000 et 0x112000     │
│  - Saute à _start (0x101000) en mode 32-bit         │
│    eax = 0x36d76289 (magic MB2)                     │
│    ebx = adresse physique de mb2_info               │
└─────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│  boot.S (.boot, 32-bit → 64-bit)                    │
│  - Sauvegarde magic + mb2_info                      │
│  - Initialise pile 32-bit temporaire                │
│  - Efface et construit les page tables (PML4+)      │
│  - Active PAE, LME, paging                          │
│  - Charge GDT 64-bit                                │
│  - ljmp $0x08, $long_mode_start                     │
└─────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│  long_mode_start (64-bit, adresse physique)         │
│  - Charge segments (DS/ES/FS/GS/SS = 0x10)          │
│  - Initialise pile 64-bit (0x112000)                │
│  - RDI = magic, RSI = mb2_info                      │
│  - call kernel_main                                 │
└─────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│  kernel_main (higher-half 0xFFFFFFFF80114xxx)       │
│  - console_init (COM1 115200 8N1)                   │
│  - pmm_init (bitmap 512 MiB depuis mmap MB2)        │
│  - vmm_init (NX via CPUID, EFER.NXE)                │
│  - heap_init (kmalloc/kfree)                        │
│  - init_framebuffer (si tag MB2 FB présent)         │
│  - interrupts_init (GDT/IDT/PIC/PIT/PS2)            │
│  - syscalls_init (MSR STAR/LSTAR/SFMASK)            │
│  - scheduler_init (pid 0 idle, pid 1 seuli-init)    │
│  - vfs_init, driver_probe_all, rtc_init, ata_init   │
│  - boucle idle : sti; hlt; cli                      │
└─────────────────────────────────────────────────────┘
```

## 10. Limites actuelles

| Limite | Impact | Solution |
|--------|--------|----------|
| Tests sous Unicorn (sandbox) | Boot QEMU non vérifié automatiquement | `make run` à exécuter manuellement |
| Pas de disque dans `-kernel` | ATA ne détecte rien, SEULIFS format démo | Utiliser `-drive` pour disque persistant |
| Framebuffer optionnel | QEMU `-nographic` n'en fournit pas | Le noyau gère l'absence de FB |
| RTC en sandbox | Date fixe (pas de CMOS réel) | QEMU fournit un CMOS virtuel |
