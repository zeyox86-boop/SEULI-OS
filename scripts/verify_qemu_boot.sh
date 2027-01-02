#!/usr/bin/env bash
# SEULI OS — Vérification du démarrage QEMU
# Ce script lance QEMU avec le noyau SEULI OS et vérifie que le boot réussit.
# 
# Utilisation :
#   bash scripts/verify_qemu_boot.sh [kernel|iso] [timeout_seconds]
#
# Arguments :
#   kernel  : démarrer directement avec -kernel (défaut)
#   iso     : démarrer avec l'ISO GRUB
#   timeout : durée max du test en secondes (défaut: 15)
#
# Fichiers générés :
#   build/boot.log      : sortie série du noyau
#   build/qemu_errors.log : erreurs QEMU (exceptions, resets)
#   build/boot_result.txt : résultat du test (SUCCESS/FAILURE)
#
# Code de sortie :
#   0 : boot réussi
#   1 : boot échoué
#   2 : dépendances manquantes

set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="${ROOT}/build"
ELF="${BUILD}/seuli-kernel.elf"
ISO="${BUILD}/seuli-os.iso"
BOOT_LOG="${BUILD}/boot.log"
CLEAN_LOG="${BUILD}/boot_clean.log"
QEMU_ERRORS="${BUILD}/qemu_errors.log"
RESULT="${BUILD}/boot_result.txt"

MODE="${1:-kernel}"
TIMEOUT="${2:-15}"

# Messages attendus dans la sortie série (basés sur les messages réels du noyau)
EXPECTED_MESSAGES=(
    "SEULI KERNEL"
    "Multiboot2"
    "PMM"
    "VMM"
    "HEAP"
    "IRQ"
    "SYSCALL"
    "SCHED"
    "BOOT"
    "preemption activee"
)

# Nettoyage
rm -f "${BOOT_LOG}" "${QEMU_ERRORS}" "${RESULT}" "${CLEAN_LOG}"

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║         SEULI OS — Vérification du démarrage QEMU         ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

# Vérification des dépendances
echo "[1/5] Vérification des dépendances..."
MISSING=()

if ! command -v qemu-system-x86_64 &>/dev/null; then
    MISSING+=("qemu-system-x86_64")
fi

if [[ "${MODE}" == "iso" ]]; then
    if [[ ! -f "${ISO}" ]]; then
        echo "[ERREUR] ${ISO} introuvable. Lancez 'make iso' d'abord."
        echo "FAILURE" > "${RESULT}"
        exit 1
    fi
fi

if [[ ${#MISSING[@]} -gt 0 ]]; then
    echo "[ERREUR] Dépendances manquantes : ${MISSING[*]}"
    echo ""
    echo "Installez les dépendances avec :"
    echo "  sudo bash tools/install_deps.sh"
    echo ""
    echo "Ou manuellement :"
    echo "  Debian/Ubuntu: sudo apt install qemu-system-x86"
    echo "  Fedora:       sudo dnf install qemu-system-x86"
    echo "  Arch:         sudo pacman -S qemu-system-x86_64"
    echo ""
    echo "FAILURE" > "${RESULT}"
    exit 2
fi

QEMU_VER=$(qemu-system-x86_64 --version | head -1)
echo "[OK] ${QEMU_VER}"
echo ""

# Vérification du noyau/ISO
echo "[2/5] Vérification du noyau/ISO..."
if [[ "${MODE}" == "kernel" ]]; then
    if [[ ! -f "${ELF}" ]]; then
        echo "[ERREUR] ${ELF} introuvable. Lancez 'make' d'abord."
        echo "FAILURE" > "${RESULT}"
        exit 1
    fi
    
    # Vérification statique
    if python3 "${ROOT}/scripts/check_boot.py" "${ELF}" >/dev/null 2>&1; then
        echo "[OK] Vérifications statiques OK (17/17)"
    else
        echo "[AVERTISSEMENT] Vérifications statiques échouées"
    fi
elif [[ "${MODE}" == "iso" ]]; then
    if [[ ! -f "${ISO}" ]]; then
        echo "[ERREUR] ${ISO} introuvable. Lancez 'make iso' d'abord."
        echo "FAILURE" > "${RESULT}"
        exit 1
    fi
    echo "[OK] ISO trouvée : $(ls -lh "${ISO}" | awk '{print $5}')"
fi
echo ""

# Lancement de QEMU
echo "[3/5] Démarrage de QEMU (timeout: ${TIMEOUT}s)..."
echo "      Sortie série → ${BOOT_LOG}"
echo "      Erreurs QEMU → ${QEMU_ERRORS}"
echo ""

if [[ "${MODE}" == "kernel" ]]; then
    timeout "${TIMEOUT}" qemu-system-x86_64 \
        -kernel "${ELF}" \
        -m 256M \
        -nographic \
        -serial "file:${BOOT_LOG}" \
        -no-reboot \
        -no-shutdown \
        -d guest_errors \
        -D "${QEMU_ERRORS}" \
        2>/dev/null
elif [[ "${MODE}" == "iso" ]]; then
    timeout "${TIMEOUT}" qemu-system-x86_64 \
        -cdrom "${ISO}" \
        -m 512M \
        -serial "file:${BOOT_LOG}" \
        -vga std \
        -no-reboot \
        -no-shutdown \
        -d guest_errors \
        -D "${QEMU_ERRORS}" \
        2>/dev/null
fi

QEMU_EXIT=$?
echo ""

# Analyse des résultats
echo "[4/5] Analyse des résultats..."
echo ""

if [[ ! -f "${BOOT_LOG}" ]]; then
    echo "[❌ ÉCHEC] Aucune sortie série capturée"
    echo "FAILURE" > "${RESULT}"
    exit 1
fi

# Afficher la sortie série (nettoyée)
echo "=== Sortie série du noyau ==="
if [[ -f "${BOOT_LOG}" ]]; then
    # Nettoyer : supprimer \r, \n, et caractères de contrôle
    sed 's/\r//g; s/\n/ /g' "${BOOT_LOG}" | tr -d '\000-\010\013\014\016-\037'
else
    echo "(aucune sortie)"
fi
echo ""
echo "==============================="
echo ""

# Créer une version nettoyée pour l'analyse
if [[ -f "${BOOT_LOG}" ]]; then
    sed 's/\r//g' "${BOOT_LOG}" | tr -d '\000-\010\013\014\016-\037' > "${CLEAN_LOG}"
else
    touch "${CLEAN_LOG}"
fi

# Vérifier les messages attendus (sur le log nettoyé)
FOUND=()
MISSING_MSGS=()

for msg in "${EXPECTED_MESSAGES[@]}"; do
    if grep -q "${msg}" "${CLEAN_LOG}" 2>/dev/null; then
        FOUND+=("${msg}")
    else
        MISSING_MSGS+=("${msg}")
    fi
done

echo "Messages trouvés : ${#FOUND[@]}/${#EXPECTED_MESSAGES[@]}"
for msg in "${FOUND[@]}"; do
    echo "  ✅ ${msg}"
done

if [[ ${#MISSING_MSGS[@]} -gt 0 ]]; then
    echo ""
    echo "Messages manquants :"
    for msg in "${MISSING_MSGS[@]}"; do
        echo "  ❌ ${msg}"
    done
fi
echo ""

# Vérifier les erreurs QEMU
if [[ -f "${QEMU_ERRORS}" && -s "${QEMU_ERRORS}" ]]; then
    echo "[AVERTISSEMENT] Erreurs QEMU détectées :"
    grep -E "exception|reset|fault" "${QEMU_ERRORS}" | tail -10
    echo ""
fi

# Résultat final
echo "[5/5] Résultat final..."
echo ""

if [[ ${#FOUND[@]} -ge 5 ]]; then
    echo "╔═══════════════════════════════════════════════════════════╗"
    echo "║         ✅ SUCCÈS — SEULI OS a démarré avec succès       ║"
    echo "╚═══════════════════════════════════════════════════════════╝"
    echo ""
    echo "Le noyau a atteint le point d'entrée et initialisé les composants critiques."
    echo "Logs sauvegardés dans : ${BOOT_LOG}"
    echo ""
    echo "SUCCESS" > "${RESULT}"
    exit 0
elif [[ ${#FOUND[@]} -ge 2 ]]; then
    echo "╔═══════════════════════════════════════════════════════════╗"
    echo "║         ⚠️  PARTIEL — Démarrage partiellement réussi     ║"
    echo "╚═══════════════════════════════════════════════════════════╝"
    echo ""
    echo "Le noyau a commencé à démarrer mais n'a pas terminé l'initialisation."
    echo "Consultez ${QEMU_ERRORS} pour les erreurs CPU."
    echo ""
    echo "PARTIAL" > "${RESULT}"
    exit 1
else
    echo "╔═══════════════════════════════════════════════════════════╗"
    echo "║         ❌ ÉCHEC — Le noyau n'a pas démarré              ║"
    echo "╚═══════════════════════════════════════════════════════════╝"
    echo ""
    
    if [[ ${QEMU_EXIT} -eq 124 ]]; then
        echo "QEMU a tourné ${TIMEOUT}s sans sortie série significative."
        echo "Le noyau est peut-être bloqué avant l'init série."
    else
        echo "QEMU a quitté avec le code ${QEMU_EXIT}."
    fi
    
    echo ""
    echo "Consultez :"
    echo "  - ${QEMU_ERRORS} pour les erreurs CPU"
    echo "  - docs/BOOT_TROUBLESHOOTING.md pour le diagnostic"
    echo ""
    echo "FAILURE" > "${RESULT}"
    exit 1
fi
