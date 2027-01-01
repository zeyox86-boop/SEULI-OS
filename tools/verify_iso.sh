#!/usr/bin/env bash
# SEULI OS — Vérification de l'intégrité de l'ISO
set -euo pipefail

ISO_PATH="${1:-build/seuli-os.iso}"
EXPECTED_SHA="${2:-}"

echo "=== SEULI OS ISO Verification ==="
echo ""

if [ ! -f "$ISO_PATH" ]; then
    echo "[ERROR] ISO not found: $ISO_PATH"
    exit 1
fi

# Taille du fichier
SIZE=$(stat -c %s "$ISO_PATH" 2>/dev/null || stat -f %z "$ISO_PATH")
echo "File:  $ISO_PATH"
echo "Size:  $SIZE bytes ($(echo "scale=2; $SIZE / 1048576" | bc) MB)"
echo ""

# SHA-256
echo "=== SHA-256 ==="
ACTUAL_SHA=$(sha256sum "$ISO_PATH" | awk '{print $1}')
echo "Computed: $ACTUAL_SHA"

if [ -n "$EXPECTED_SHA" ]; then
    echo "Expected: $EXPECTED_SHA"
    if [ "$ACTUAL_SHA" = "$EXPECTED_SHA" ]; then
        echo "[OK] SHA-256 matches!"
    else
        echo "[ERROR] SHA-256 mismatch!"
        exit 1
    fi
fi

echo ""

# Vérification ISO 9660
echo "=== ISO Structure ==="
if command -v xorriso &>/dev/null; then
    xorriso -indev "$ISO_PATH" -ls / 2>/dev/null | head -20 || echo "(xorriso check skipped)"
elif command -v isoinfo &>/dev/null; then
    isoinfo -l -i "$ISO_PATH" 2>/dev/null | head -20 || echo "(isoinfo check skipped)"
else
    echo "[INFO] xorriso/isoinfo not available, skipping structure check"
fi

echo ""
echo "[OK] ISO verification complete."
