#!/usr/bin/env bash
# SEULI OS — génération de l'ISO bootable avec GRUB
# Dépendances : grub-mkrescue (grub-common + grub-pc-bin), xorriso, mtools
set -euo pipefail

# Le script est dans tools/, mais les chemins doivent être relatifs à la racine du projet
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BUILD="${ROOT}/build"
ISO_DIR="${ROOT}/iso"
ISO_OUT="${BUILD}/seuli-os.iso"

# 1. Vérifier les dépendances
missing=()
for cmd in grub-mkrescue xorriso; do
    if ! command -v "$cmd" &>/dev/null; then
        missing+=("$cmd")
    fi
done

if [[ ${#missing[@]} -gt 0 ]]; then
    echo "[ERROR] Dépendances manquantes : ${missing[*]}"
    echo "Sur Debian/Ubuntu : sudo apt-get install grub-pc-bin grub-common xorriso mtools"
    echo "Sur Fedora       : sudo dnf install grub2-pc-modules grub2-tools xorriso mtools"
    echo "Sur Arch          : sudo pacman -S grub xorriso mtools"
    exit 1
fi

# 2. Vérifier que le noyau est compilé
if [[ ! -f "${BUILD}/seuli-kernel.elf" ]]; then
    echo "[ERROR] ${BUILD}/seuli-kernel.elf introuvable. Lancez 'make' d'abord."
    exit 1
fi

# 3. Copier le noyau dans l'ISO
mkdir -p "${ISO_DIR}/boot"
cp "${BUILD}/seuli-kernel.elf" "${ISO_DIR}/boot/seuli-kernel.elf"

# 4. Vérifier que GRUB reconnaît le noyau comme Multiboot2
if command -v grub-file &>/dev/null; then
    if grub-file --is-x86-multiboot2 "${BUILD}/seuli-kernel.elf"; then
        echo "[OK] ${BUILD}/seuli-kernel.elf est un binaire Multiboot2 valide"
    else
        echo "[ERREUR] ${BUILD}/seuli-kernel.elf n'est PAS reconnu Multiboot2 par GRUB"
        exit 1
    fi
else
    echo "[INFO] grub-file indisponible, skipping la vérification MB2"
fi

# 5. Générer l'ISO
echo "[ISO] Génération de ${ISO_OUT}..."
grub-mkrescue -o "${ISO_OUT}" "${ISO_DIR}"

echo "[OK] ISO générée : ${ISO_OUT}"
ls -lh "${ISO_OUT}"
