#!/usr/bin/env bash
# SEULI OS — script de test de boot QEMU
# Lance QEMU avec le noyau, capture la sortie série, et vérifie le boot.
# Si QEMU n'est pas disponible, affiche les instructions d'installation.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="${ROOT}/build"
ELF="${BUILD}/seuli-kernel.elf"
LOG="/tmp/seuli-boot.log"
TIMEOUT=${1:-10}  # secondes

echo "=== SEULI OS — Test de boot QEMU ==="
echo ""

# Vérifier le noyau
if [[ ! -f "${ELF}" ]]; then
    echo "[ERREUR] ${ELF} introuvable. Lancez 'make' d'abord."
    exit 1
fi

# Vérification statique
echo "[1/3] Vérification statique..."
if python3 "${ROOT}/scripts/check_boot.py" "${ELF}"; then
    echo "[OK] Vérifications statiques OK"
else
    echo "[ERREUR] Vérifications statiques échouées"
    exit 1
fi
echo ""

# Vérifier QEMU
echo "[2/3] Vérification de QEMU..."
if ! command -v qemu-system-x86_64 &>/dev/null; then
    echo "[ERREUR] qemu-system-x86_64 introuvable."
    echo ""
    echo "Installez QEMU avec :"
    echo "  sudo bash tools/install_deps.sh"
    echo ""
    echo "Ou manuellement :"
    echo "  Debian/Ubuntu: sudo apt install qemu-system-x86"
    echo "  Fedora:       sudo dnf install qemu-system-x86"
    echo "  Arch:         sudo pacman -S qemu-system-x86_64"
    exit 1
fi

QEMU_VER=$(qemu-system-x86_64 --version | head -1)
echo "[OK] ${QEMU_VER}"
echo ""

# Lancer QEMU
echo "[3/3] Démarrage de SEULI OS dans QEMU (${TIMEOUT}s)..."
echo "      Sortie capturée dans ${LOG}"
echo ""

timeout "${TIMEOUT}" qemu-system-x86_64 \
    -kernel "${ELF}" \
    -m 256M \
    -nographic \
    -serial "file:${LOG}" \
    -no-reboot \
    -no-shutdown \
    -d guest_errors \
    -D /tmp/seuli-qemu-errors.log \
    2>/dev/null

QEMU_EXIT=$?

echo ""
echo "=== Sortie série du noyau ==="
if [[ -f "${LOG}" ]]; then
    cat "${LOG}"
else
    echo "(aucune sortie capturée)"
fi

echo ""
echo "=== Analyse ==="

if grep -q "SEULI KERNEL initialise avec succes" "${LOG}" 2>/dev/null; then
    echo "[✅ SUCCÈS] Le noyau SEULI OS a démarré avec succès dans QEMU."
elif grep -q "SEULI KERNEL" "${LOG}" 2>/dev/null; then
    echo "[⚠️  PARTIEL] Le noyau a commencé à démarrer mais n'a pas terminé."
    echo "    Consultez /tmp/seuli-qemu-errors.log pour les erreurs CPU."
elif [[ ${QEMU_EXIT} -eq 124 ]]; then
    echo "[⏱️  TIMEOUT] QEMU a tourné ${TIMEOUT}s sans sortie série."
    echo "    Le noyau est peut-être bloqué avant l'init série."
else
    echo "[❌ ÉCHEC] QEMU a quitté avec le code ${QEMU_EXIT}."
    echo "    Consultez /tmp/seuli-qemu-errors.log pour les détails."
fi

echo ""
echo "=== Logs d'erreurs QEMU ==="
if [[ -f /tmp/seuli-qemu-errors.log && -s /tmp/seuli-qemu-errors.log ]]; then
    tail -20 /tmp/seuli-qemu-errors.log
else
    echo "(aucune erreur QEMU)"
fi

echo ""
echo "=== Commandes pour déboguer ==="
echo "  # Voir les exceptions CPU en temps réel"
echo "  qemu-system-x86_64 -kernel ${ELF} -d int,cpu_reset -D /tmp/debug.log -nographic -serial mon:stdio"
echo ""
echo "  # Démarrer avec framebuffer et réseau"
echo "  qemu-system-x86_64 -kernel ${ELF} -m 256M -vga std -net nic,model=rtl8139 -net user -serial mon:stdio"
echo ""
echo "  # Démarrer avec disque virtuel"
echo "  qemu-img create -f qcow2 /tmp/seuli-disk.qcow2 1G"
echo "  qemu-system-x86_64 -kernel ${ELF} -drive file=/tmp/seuli-disk.qcow2,format=qcow2 -nographic -serial mon:stdio"
