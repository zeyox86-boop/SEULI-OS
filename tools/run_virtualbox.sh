#!/usr/bin/env bash
# SEULI OS — Lancement dans VirtualBox
# Vérifie que VirtualBox est installé et démarre SEULI OS.
set -euo pipefail

ISO_PATH="${1:-build/seuli-os.iso}"
VM_NAME="SEULI-OS"

# Vérifier que VirtualBox est installé
if ! command -v VBoxManage &>/dev/null; then
    echo "[ERROR] VirtualBox (VBoxManage) not found."
    echo ""
    echo "Install VirtualBox:"
    echo "  Ubuntu/Debian: sudo apt install virtualbox"
    echo "  Fedora:        sudo dnf install VirtualBox"
    echo "  Arch:          sudo pacman -S virtualbox"
    echo "  macOS:         brew install --cask virtualbox"
    echo "  Windows:       Download from https://www.virtualbox.org"
    exit 1
fi

# Vérifier que l'ISO existe
if [ ! -f "$ISO_PATH" ]; then
    echo "[ERROR] ISO not found: $ISO_PATH"
    echo "Build it first with: make iso"
    exit 1
fi

echo "=== VirtualBox SEULI OS Launcher ==="
echo ""
echo "ISO: $ISO_PATH"
echo "VM:  $VM_NAME"
echo ""

# Vérifier si la VM existe déjà
if VBoxManage list vms 2>/dev/null | grep -q "\"$VM_NAME\""; then
    echo "[INFO] VM '$VM_NAME' already exists."
    echo "[INFO] Starting existing VM..."
    VBoxManage startvm "$VM_NAME" --type gui
else
    echo "[INFO] Creating new VM '$VM_NAME'..."
    
    # Créer la VM
    VBoxManage createvm --name "$VM_NAME" --ostype Other_64 --register
    
    # Configurer la RAM (256 MB)
    VBoxManage modifyvm "$VM_NAME" --memory 256
    
    # Configurer le réseau
    VBoxManage modifyvm "$VM_NAME" --nic1 nat
    
    # Configurer le stockage (IDE controller + ISO)
    VBoxManage storagectl "$VM_NAME" --name "IDE" --add ide
    VBoxManage storageattach "$VM_NAME" --storagectl "IDE" \
        --port 0 --device 0 --type dvddrive \
        --medium "$(realpath "$ISO_PATH")"
    
    # Configurer le boot sur CD-ROM
    VBoxManage modifyvm "$VM_NAME" --boot1 dvd --boot2 none --boot3 none --boot4 none
    
    # Configurer le port série
    VBoxManage modifyvm "$VM_NAME" --uart1 0x3F8 4
    VBoxManage modifyvm "$VM_NAME" --uartmode1 file "$(pwd)/build/vbox-serial.log"
    
    echo "[OK] VM created successfully."
    echo ""
    echo "Starting VM..."
    VBoxManage startvm "$VM_NAME" --type gui
fi

echo ""
echo "[INFO] VM is running."
echo "[INFO] Serial output: build/vbox-serial.log"
echo "[INFO] To stop: VBoxManage controlvm '$VM_NAME' poweroff"
