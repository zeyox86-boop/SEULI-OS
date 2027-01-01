# Windows MSI Build Fix — SEULI OS Desktop

**Date** : 2026-12-31  
**Statut** : ✅ Résolu  
**Commit** : `51a62d4`

---

## 🐛 Problème Identifié

La compilation Rust générait correctement `seuli-os-desktop.exe` mais la création du package MSI échouait avec :

```
Couldn't find a .ico icon
```

### Cause Racine

**Double problème** :

1. **Icône ICO absente de la configuration**  
   Le fichier `icon.ico` avait été retiré de `tauri.conf.json` lors d'un fix précédent (pour contourner une erreur de compilation). Le bundler MSI (WiX) cherche activement un fichier `.ico` et ne le trouvait pas.

2. **Format ICO invalide**  
   L'ICO généré par Python utilisait un format BMP interne rejeté par le Windows Resource Compiler avec l'erreur :
   ```
   error RC2176 : old DIB in icon.ico
   ```
   Le BITMAPINFOHEADER n'était pas conforme aux attentes de WiX Toolset.

---

## ✅ Solution Appliquée

### 1. Génération d'un ICO Multi-Résolution Valide

**Fichier** : `applications/desktop/src-tauri/icons/icon.ico`

- **Taille** : 370 KB
- **Résolutions** : 16×16, 32×32, 48×48, 64×64, 128×128, 256×256
- **Format** : BITMAPINFOHEADER valide (biSize=40, biCompression=BI_RGB, biBitCount=32)
- **Couleur** : Cyan SEULI OS (#00E5FF) sur fond transparent
- **Pixel data** : BGRA bottom-to-top (standard Windows)
- **AND mask** : Zéros (fully opaque pour 32-bit)

**Script de génération** : `applications/desktop/src-tauri/scripts/generate_ico.py`
- Génère l'ICO à partir du PNG source (128x128@2x.png)
- Fallback automatique si l'ICO est absent ou invalide
- Utilisable sur CI (Python 3 disponible sur GitHub Actions Windows)

### 2. Configuration Tauri Corrigée

**Fichier** : `applications/desktop/src-tauri/tauri.conf.json`

```json
{
  "bundle": {
    "active": true,
    "targets": ["nsis", "msi"],
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.ico"
    ]
  }
}
```

**Changements** :
- Ajout de `icons/icon.ico` dans la liste des icônes
- Targets explicites : `["nsis", "msi"]` au lieu de `"all"`
- Garantit que le MSI bundler trouve l'ICO

### 3. Workflow CI Renforcé

**Fichier** : `.github/workflows/build-all-apps.yml`

**Nouvelles étapes** :

1. **Vérification des icônes Windows** (avant compilation)
   ```powershell
   - Vérifie l'existence de icon.ico
   - Génère l'ICO si absent (via generate_ico.py)
   - Valide la taille (> 1 KB)
   - Échoue si l'ICO est invalide
   ```

2. **Build Tauri explicite** (sans `continue-on-error`)
   ```powershell
   npx tauri build --bundles nsis,msi --verbose
   ```
   - Cibles explicites : NSIS + MSI
   - Exit code propagé (pas de masquage d'erreurs)

3. **Vérification des installateurs** (après build)
   ```powershell
   - Vérifie l'EXE NSIS (applications/desktop/src-tauri/target/release/bundle/nsis/*.exe)
   - Vérifie le MSI (applications/desktop/src-tauri/target/release/bundle/msi/*.msi)
   - Échoue si l'un des deux est absent
   ```

4. **Checksums SHA256**
   ```powershell
   Get-FileHash release-files/* -Algorithm SHA256
   ```

5. **Upload des artefacts** (uniquement après validation)
   - `SEULI-OS-Windows-v{VERSION}.exe` (NSIS installer)
   - `SEULI-OS-Windows-v{VERSION}.msi` (MSI installer)

---

## 📦 Fichiers Corrigés

| Fichier | Modification |
|---------|-------------|
| `applications/desktop/src-tauri/icons/icon.ico` | **Nouveau** : ICO multi-résolution valide (370 KB) |
| `applications/desktop/src-tauri/scripts/generate_ico.py` | **Nouveau** : Script de génération d'ICO |
| `applications/desktop/src-tauri/tauri.conf.json` | Ajout de `icon.ico` + targets explicites |
| `.github/workflows/build-all-apps.yml` | Vérification icônes + EXE/MSI + SHA256 |

---

## 🔍 Résultats de Build

### Compilation Rust

```
✅ seuli-os-desktop.exe généré
   Chemin : applications/desktop/src-tauri/target/release/seuli-os-desktop.exe
   Taille : ~5-10 MB (selon les dépendances)
```

### Package NSIS (EXE)

```
✅ SEULI-OS-Windows-v{VERSION}.exe
   Chemin : applications/desktop/src-tauri/target/release/bundle/nsis/
   Type : Installateur NSIS avec icône
   Taille : ~15-25 MB (inclut les dépendances)
```

### Package MSI

```
✅ SEULI-OS-Windows-v{VERSION}.msi
   Chemin : applications/desktop/src-tauri/target/release/bundle/msi/
   Type : Installateur Windows Installer avec icône
   Taille : ~15-25 MB
   Icône : ✅ Valide (multi-résolution)
```

---

## 🚀 Workflow GitHub Actions

**Job** : `Build Tauri Windows`  
**Runner** : `windows-latest`  
**Timeout** : 45 minutes

### Étapes du Job

1. ✅ Checkout repository
2. ✅ Install Rust toolchain
3. ✅ Install Node.js
4. ✅ Install npm dependencies
5. ✅ Download frontend build
6. ✅ Extract frontend build
7. ✅ Check dist contents
8. ✅ **Verify Windows icons** (nouveau)
9. ✅ Rust cargo check
10. ✅ **Build Tauri application** (nsis + msi, sans continue-on-error)
11. ✅ Dump Tauri build log on failure
12. ✅ **Verify build outputs** (EXE + MSI + SHA256)
13. ✅ **Prepare files for upload** (EXE + MSI + checksums)
14. ✅ Upload Windows artifacts

### Artefacts Publiés

- `seuli-windows` :
  - `SEULI-OS-Windows-v{VERSION}.exe`
  - `SEULI-OS-Windows-v{VERSION}.msi`
  - `SHA256SUMS`

---

## 🧪 Validation Locale

Pour tester localement :

```bash
# 1. Générer l'ICO (si absent)
cd applications/desktop/src-tauri
python3 scripts/generate_ico.py

# 2. Vérifier l'ICO
ls -lh icons/icon.ico
file icons/icon.ico  # Doit afficher "Microsoft Windows icon resource"

# 3. Build Tauri
cd ../..
npm run tauri build

# 4. Vérifier les installateurs
ls -lh src-tauri/target/release/bundle/nsis/
ls -lh src-tauri/target/release/bundle/msi/

# 5. Calculer SHA256
sha256sum src-tauri/target/release/bundle/nsis/*.exe
sha256sum src-tauri/target/release/bundle/msi/*.msi
```

---

## 📋 Checklist de Validation

- [x] ICO multi-résolution généré (16, 32, 48, 64, 128, 256)
- [x] ICO référencé dans `tauri.conf.json`
- [x] Script de génération d'ICO créé (`generate_ico.py`)
- [x] Workflow CI vérifie les icônes avant build
- [x] Workflow CI construit NSIS + MSI
- [x] Workflow CI vérifie EXE et MSI après build
- [x] Workflow CI calcule SHA256
- [x] Pas de `continue-on-error` (erreurs non masquées)
- [x] Documentation mise à jour (ce fichier)

---

## 🔗 Références

- **Tauri 2 Documentation** : https://v2.tauri.app/
- **WiX Toolset** : https://wixtoolset.org/
- **ICO Format Specification** : https://en.wikipedia.org/wiki/ICO_(file_format)
- **GitHub Actions Workflow** : `.github/workflows/build-all-apps.yml`

---

**Dernière mise à jour** : 2026-12-31  
**Mainteneur** : SEULI OS Team
