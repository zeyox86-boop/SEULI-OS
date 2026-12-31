#!/usr/bin/env bash
# SEULI OS — installation des dépendances de démarrage
# À exécuter avec sudo sur la machine hôte (pas dans le sandbox de dev).
set -euo pipefail

echo "=== Installation des dépendances SEULI OS ==="
echo ""

if [[ "$(id -u)" -ne 0 ]]; then
    echo "[ERREUR] Ce script doit être exécuté avec sudo."
    echo "  sudo bash $0"
    exit 1
fi

# Détection de la distribution
if command -v apt-get &>/dev/null; then
    echo "[APT] Installation via apt-get (Debian/Ubuntu)..."
    apt-get update -qq
    apt-get install -y \
        build-essential gcc make \
        qemu-system-x86 \
        grub-pc-bin grub-common xorriso mtools \
        nasm
elif command -v dnf &>/dev/null; then
    echo "[DNF] Installation via dnf (Fedora)..."
    dnf install -y \
        gcc make \
        qemu-system-x86 \
        grub2-pc-modules grub2-tools-extra xorriso mtools \
        nasm
elif command -v pacman &>/dev/null; then
    echo "[PACMAN] Installation via pacman (Arch)..."
    pacman -Sy --noconfirm \
        base-devel \
        qemu-system-x86_64 \
        grub xorriso mtools \
        nasm
else
    echo "[ERREUR] Gestionnaire de paquets non reconnu."
    echo "Installez manuellement : gcc make qemu-system-x86 grub xorriso mtools"
    exit 1
fi

echo ""
echo "=== Vérification ==="
for cmd in gcc make qemu-system-x86_64 grub-mkrescue xorriso; do
    if command -v "$cmd" &>/dev/null; then
        echo "  ✅ $cmd : $(command -v $cmd)"
    else
        echo "  ❌ $cmd : manquant"
    fi
done

echo ""
echo "=== Installation terminée ==="
echo "Vous pouvez maintenant :"
echo "  make           # compiler le noyau"
echo "  make test      # lancer les tests Unicorn"
echo "  make iso       # générer l'ISO GRUB"
echo "  make run       # démarrer dans QEMU (noyau direct)"
echo "  make run-iso   # démarrer dans QEMU (ISO GRUB)"
