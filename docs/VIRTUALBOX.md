# VirtualBox — SEULI OS

## Vue d'ensemble

SEULI OS peut être lancé dans VirtualBox via l'ISO bootable GRUB (Multiboot2).

## Prérequis

- VirtualBox 7.0+ installé
- L'ISO SEULI OS (`build/seuli-os.iso`)

## Démarrage rapide

```bash
# Générer l'ISO
make iso

# Lancer dans VirtualBox (script automatique)
./tools/run_virtualbox.sh build/seuli-os.iso
```

## Création manuelle de la VM

```bash
# Créer la VM
VBoxManage createvm --name "SEULI-OS" --ostype Other_64 --register

# Configurer la RAM
VBoxManage modifyvm "SEULI-OS" --memory 256

# Ajouter le contrôleur IDE
VBoxManage storagectl "SEULI-OS" --name "IDE" --add ide

# Monter l'ISO
VBoxManage storageattach "SEULI-OS" --storagectl "IDE" \
    --port 0 --device 0 --type dvddrive \
    --medium /chemin/vers/seuli-os.iso

# Configurer le port série (COM1)
VBoxManage modifyvm "SEULI-OS" --uart1 0x3F8 4
VBoxManage modifyvm "SEULI-OS" --uartmode1 file "serial.log"

# Démarrer
VBoxManage startvm "SEULI-OS"
```

## Script automatisé

```bash
# Créer une VM persistante avec disque virtuel
./tools/create_virtualbox_vm.sh "SEULI-OS"

# Démarrer la VM
./tools/run_virtualbox.sh
```

## Configuration recommandée

| Paramètre | Valeur |
|-----------|--------|
| RAM | 256 MB |
| Type | Other / Other 64-bit |
| Boot | CD-ROM |
| Réseau | NAT |
| Série | COM1 (0x3F8, IRQ 4) |

## Limitations

- Pas de disque persistant (boot depuis ISO uniquement)
- Pas d'installation sur disque virtuel (non implémenté)
- Le framebuffer peut nécessiter des ajustements
- BIOS mode uniquement (EFI non testé)

## Vérification de l'ISO

```bash
# Vérifier l'intégrité
./tools/verify_iso.sh build/seuli-os.iso

# Avec SHA-256 attendu
./tools/verify_iso.sh build/seuli-os.iso "sha256_complet"
```
