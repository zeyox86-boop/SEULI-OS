#!/usr/bin/env bash
# SEULI OS — Création d'une VM VirtualBox persistante
# Crée une VM avec un disque virtuel pour installation future.
set -euo pipefail

VM_NAME="${1:-SEULI-OS}"
VM_DIR="${2:-$HOME/VirtualBox VMs}"
MEMORY_MB=256
DISK_SIZE_MB=512

echo "=== Create VirtualBox VM for SEULI OS ==="
echo ""
echo "VM Name:   $VM_NAME"
echo "VM Dir:    $VM_DIR"
echo "Memory:    ${MEMORY_MB} MB"
echo "Disk Size: ${DISK_SIZE_MB} MB"
echo ""

if ! command -v VBoxManage &>/dev/null; then
    echo "[ERROR] VBoxManage not found. Install VirtualBox first."
    exit 1
fi

if VBoxManage list vms 2>/dev/null | grep -q "\"$VM_NAME\""; then
    echo "[ERROR] VM '$VM_NAME' already exists."
    echo "Delete it first: VBoxManage unregistervm '$VM_NAME' --delete"
    exit 1
fi

# Créer la VM
echo "[1/5] Creating VM..."
VBoxManage createvm --name "$VM_NAME" --ostype Other_64 --register

# Configurer mémoire
echo "[2/5] Configuring memory (${MEMORY_MB} MB)..."
VBoxManage modifyvm "$VM_NAME" --memory "$MEMORY_MB"

# Créer et attacher le disque virtuel
echo "[3/5] Creating virtual disk (${DISK_SIZE_MB} MB)..."
DISK_PATH="$VM_DIR/$VM_NAME/${VM_NAME}.vdi"
mkdir -p "$(dirname "$DISK_PATH")"
VBoxManage createmedium disk --filename "$DISK_PATH" --size "$DISK_SIZE_MB"

# Ajouter le contrôleur SATA et le disque
VBoxManage storagectl "$VM_NAME" --name "SATA" --add sata
VBoxManage storageattach "$VM_NAME" --storagectl "SATA" \
    --port 0 --device 0 --type hdd --medium "$DISK_PATH"

# Ajouter le contrôleur IDE pour l'ISO
echo "[4/5] Adding IDE controller for ISO..."
VBoxManage storagectl "$VM_NAME" --name "IDE" --add ide

# Configurer le port série
echo "[5/5] Configuring serial port (COM1)..."
VBoxManage modifyvm "$VM_NAME" --uart1 0x3F8 4
VBoxManage modifyvm "$VM_NAME" --uartmode1 file "$(pwd)/build/vbox-serial.log"

# Configuration réseau
VBoxManage modifyvm "$VM_NAME" --nic1 nat

echo ""
echo "=== VM Created Successfully ==="
echo ""
echo "VM Name: $VM_NAME"
echo "Disk:    $DISK_PATH"
echo ""
echo "To mount an ISO and boot:"
echo "  VBoxManage storageattach '$VM_NAME' --storagectl IDE \\"
echo "    --port 0 --device 0 --type dvddrive --medium /path/to/seuli-os.iso"
echo ""
echo "To start the VM:"
echo "  VBoxManage startvm '$VM_NAME'"
echo ""
echo "NOTE: Installation to virtual disk is not yet implemented."
echo "SEULI OS currently boots from ISO only (live system)."
