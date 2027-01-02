# SEULI OS — Diagnostic des problèmes de démarrage

Ce document recense les problèmes de boot connus, leurs symptômes, et les solutions.

## 1. Le noyau ne démarre pas (QEMU redémarre en boucle)

### Symptômes
- Écran noir
- QEMU reboot immédiatement
- Message "Boot failed" de GRUB

### Causes probables

| Cause | Vérification | Solution |
|-------|-------------|----------|
| Header MB2 absent ou invalide | `python3 scripts/check_boot.py` | Vérifier `mb2_header.S` et `linker.ld` |
| Header hors des 32 KiB | `readelf -S` → section .mb2_header | `KEEP(*(.mb2_header))` dans linker.ld |
| Entry point incorrect | `readelf -h` → Entry, `nm` → _start | ENTRY(_start) dans linker.ld |
| Segment LOAD à paddr ≥ 4 GiB | `readelf -l` | Utiliser des adresses physiques < 4 GiB |
| Checksum MB2 invalide | `scripts/check_kernel.py` | Recalculer `-(magic + arch + size)` |

### Commande de diagnostic

```bash
# Vérification statique complète
python3 scripts/check_boot.py build/seuli-kernel.elf

# Logs détaillés QEMU (exceptions CPU, resets)
qemu-system-x86_64 -kernel build/seuli-kernel.elf \
    -d int,cpu_reset,guest_errors \
    -D /tmp/qemu-debug.log \
    -nographic -serial mon:stdio
cat /tmp/qemu-debug.log
```

## 2. Triple fault au démarrage

### Symptômes
- QEMU affiche "Triple fault" ou reboot
- Log QEMU : `check_exception old: 0xffffffff new 0x8`

### Causes probables

| Cause | Symptôme | Solution |
|-------|----------|----------|
| Pile 32-bit non initialisée | Crash avant `cli` dans _start | Vérifier `boot32_stack_top` dans boot.S |
| Pile 64-bit non initialisée | Crash après `long_mode_start` | Vérifier `kernel_stack_top` et `mov $kernel_stack_top, %rsp` |
| GDT invalide | Crash après `lgdt` ou `ljmp` | Vérifier `gdt_pointer` et sélecteurs |
| Page table invalide | #PF après activation paging | Vérifier PML4 à `0x102000`, mappings identité |
| IDT non initialisée | #GP sur interruption | Vérifier `idt_flush` et `lidt` |

### Diagnostic

```bash
# Voir les exceptions dans le log QEMU
grep -i "exception\|trip\|reset" /tmp/qemu-debug.log

# Voir les registres au moment du crash
grep "EIP=\|RIP=\|CR2=" /tmp/qemu-debug.log | tail -20
```

## 3. Pas de sortie série

### Symptômes
- QEMU tourne mais le terminal est vide
- Le noyau semble bloqué

### Causes probables

| Cause | Solution |
|-------|----------|
| `-serial` oublié | Ajouter `-serial mon:stdio` ou `-nographic` |
| COM1 mal initialisé | Vérifier `serial_init()` : ports 0x3F8-0x3FF, 115200 8N1 |
| Console_write avant init série | Déplacer l'init série en premier dans kernel_main |
| stdout redirigé | Vérifier que `-nographic` ou `-serial mon:stdio` est présent |

### Test minimal

```bash
# Démarrer avec sortie série forcée
qemu-system-x86_64 -kernel build/seuli-kernel.elf -nographic -serial mon:stdio
```

## 4. Page fault après le boot

### Symptômes
- Le noyau démarre, affiche quelques messages, puis crash
- Log : `#PF at RIP=0x... CR2=0x...`

### Causes probables

| CR2 value | Cause | Solution |
|-----------|-------|----------|
| 0x0 | Déréférencement de NULL | Vérifier les pointeurs dans le code |
| 0xFFFFFFFF80xxxxxx | Accès noyau hors mapping | Vérifier que le segment LOAD couvre l'adresse |
| 0xXXXXXXXXXXXXXXXX (valeur haute) | Adresse non mappée | Vérifier les allocations VMM |
| Adresse du framebuffer | FB non mappé | Vérifier `init_framebuffer` |

### Diagnostic

```bash
# Lancer avec logs d'exceptions
qemu-system-x86_64 -kernel build/seuli-kernel.elf \
    -d int -D /tmp/pf.log -nographic -serial mon:stdio
grep "CR2=" /tmp/pf.log | tail
```

## 5. Framebuffer non détecté

### Symptômes
- Message `[FB] aucun framebuffer Multiboot2`
- Console série fonctionne, pas d'affichage graphique

### Causes

GRUB ne fournit pas toujours un framebuffer :
- Avec `-nographic`, pas de FB (mode texte seulement)
- Avec `-vga std`, GRUB peut fournir un FB 1024×768 BGR 32bpp

### Solutions

1. **Forcer le framebuffer dans grub.cfg** :
   ```
   set gfxmode=1024x768x32
   set gfxpayload=keep
   ```

2. **Accepter le mode texte** : le noyau fonctionne sans FB, la console série est toujours disponible.

3. **Utiliser `-vga std`** dans QEMU pour que GRUB détecte le FB.

## 6. ATA ne détecte pas de disque

### Symptômes
- Message `[ATA] primaire maître : aucun`

### Causes

Avec `-kernel`, QEMU ne présente pas de disque par défaut.

### Solutions

```bash
# Créer un disque vide
qemu-img create -f qcow2 disk.qcow2 1G

# Démarrer avec le disque
qemu-system-x86_64 \
    -kernel build/seuli-kernel.elf \
    -drive file=disk.qcow2,format=qcow2 \
    -nographic -serial mon:stdio
```

## 7. RTC retourne une date invalide

### Symptômes
- Message `[RTC] date=2000/0/0 heure=0:0:0`

### Causes
- Sandbox sans CMOS virtuel (Unicorn)
- QEMU avec RTC non configuré

### Solutions
- Avec QEMU, le CMOS est virtuel et fournit une date correcte
- Le noyau gère l'absence de RTC (date=0 n'est pas bloquant)

## 8. Redémarrage spontané après un temps variable

### Symptômes
- Le noyau tourne 10 secondes, puis reboot

### Causes probables
- Double fault non géré (exception 8)
- NMI non masqué
- Stack overflow dans un handler d'interruption

### Diagnostic
```bash
qemu-system-x86_64 -kernel build/seuli-kernel.elf \
    -d int,cpu_reset -D /tmp/reboot.log \
    -nographic -serial mon:stdio
tail -50 /tmp/reboot.log
```

## Checklist de boot réussi

- [ ] `python3 scripts/check_boot.py` → 17/17 OK
- [ ] `make test` → 16/16 OK
- [ ] `qemu-system-x86_64 -kernel ... -nographic` affiche le banner
- [ ] Le noyau affiche `[BOOT] SEULI KERNEL initialise avec succes`
- [ ] Le noyau reste actif (pas de reboot après 30 secondes)
- [ ] Les ticks PIT augmentent (si on peut les lire)

## Contact et contribution

Si vous rencontrez un problème de boot non documenté ici :
1. Capturez le log QEMU avec `-d int,cpu_reset -D log.txt`
2. Capturez la sortie série
3. Indiquez la version de QEMU (`qemu-system-x86_64 --version`)
4. Ouvrez une issue sur https://github.com/zeyox86-boop/SEULI-OS
