# Génération Automatique d'Images ISO - SEULI OS

Ce document décrit le système de génération automatique d'images ISO bootables pour SEULI OS via GitHub Actions.

## 📖 Vue d'ensemble

À chaque modification du code source sur les branches principales (`main` ou `arena/de0601fd-seuli-os`), GitHub Actions compile automatiquement SEULI OS, génère une image ISO bootable et la rend disponible au téléchargement.

## 🚀 Comment ça fonctionne

### Déclenchement automatique

Le workflow se déclenche automatiquement lors de:
- **Push sur `main`**: Build de production
- **Push sur `arena/de0601fd-seuli-os`**: Build de développement
- **Création d'un tag `v*`** (ex: `v1.0.0`): Build de release
- **Déclenchement manuel**: Via l'interface GitHub Actions

### Processus complet

```
1. DÉCLENCHEMENT (push sur branche/tag)
   ↓
2. INSTALLATION des dépendances
   - GCC, Make, NASM
   - GRUB, xorriso
   - Python 3, Unicorn
   - QEMU
   ↓
3. COMPILATION du noyau
   - make clean
   - make (compilation ELF64)
   - Vérification Multiboot2
   ↓
4. TESTS automatiques
   - Tests unitaires (Unicorn)
   - Validation du noyau
   ↓
5. GÉNÉRATION de l'ISO
   - grub-mkrescue
   - Structure ISO 9660
   - Configuration GRUB
   ↓
6. TEST QEMU
   - Démarrage de la VM
   - Capture des logs série
   - Validation des marqueurs
   ↓
7. UPLOAD des artefacts
   - ISO bootable
   - Fichier build-info.json
   - Logs de build
   ↓
8. RELEASE GitHub (tags uniquement)
   - Création de la release
   - Upload de l'ISO
   - Notes de version
```

## 📥 Télécharger la dernière ISO

### Méthode 1: Via l'interface GitHub Actions (recommandé pour les builds de développement)

1. Allez sur l'onglet **Actions** du dépôt
2. Cliquez sur le workflow **"SEULI OS - Automatic ISO Build"**
3. Sélectionnez la dernière exécution réussie (check vert ✓)
4. Dans la section **"Artifacts"**, téléchargez l'ISO correspondant à votre besoin:
   - `seuli-os-ISO-<commit-hash>`: Build de développement
   - `seuli-os-ISO-v1.0.0`: Build de release

### Méthode 2: Via les Releases GitHub (recommandé pour les versions stables)

1. Allez sur l'onglet **Releases** du dépôt
2. Sélectionnez la dernière version (ex: `v1.0.0`)
3. Dans la section **"Assets"**, téléchargez `SEULI-OS-v1.0.0-build-123.iso`

### Méthode 3: Via le fichier LATEST-ISO.json

Le fichier `LATEST-ISO.json` à la racine du dépôt contient les informations sur la dernière ISO validée:

```json
{
  "latest_iso": "SEULI-OS-609023d.iso",
  "version": "dev-609023d",
  "commit": "609023d...",
  "build_number": 123,
  "download_url": "https://github.com/.../actions/runs/...",
  "qemu_test": "SUCCESS"
}
```

## 🔢 Convention de nommage

### Artefacts GitHub Actions
Format: `seuli-os-ISO-<hash-commit>`

Exemple: `seuli-os-ISO-c9e9a97`

- Basé sur les 7 premiers caractères du hash du commit
- Identifie précisément la version du code source
- Rétention: 30 jours
- Contient: `seuli-os.iso`, `build-info.json`, `qemu-boot.log`, `seuli-kernel.elf`

### Fichier ISO
Nom du fichier ISO: `seuli-os.iso`

- Nom constant pour faciliter l'automatisation
- Le hash du commit est dans le nom de l'artefact, pas du fichier
- Format ISO 9660 bootable

## 🧪 Tests automatisés

### Tests unitaires (Unicorn)
- Émulation CPU x86-64
- Test de la transition 32-bit → 64-bit
- Validation de la pagination
- Test des interruptions

### Tests de boot QEMU
- Démarrage de l'ISO dans QEMU
- Capture des logs série
- Validation des marqueurs de boot:
  - `SEULI KERNEL`
  - `Multiboot2`
  - `PMM` (Physical Memory Manager)
  - `VMM` (Virtual Memory Manager)
  - `HEAP`
  - `IRQ`
  - `SYSCALL`
  - `SCHED` (Scheduler)

Seuil de validation: **7 marqueurs sur 8 minimum**

## 📊 Artefacts générés

Chaque build produit les artefacts suivants:

### ISO bootable
- `SEULI-OS-<id>.iso`
- Format ISO 9660
- Bootable via BIOS/UEFI
- Contient GRUB + noyau SEULI OS

### Métadonnées
- `build-info.json`: Informations complètes sur le build
  ```json
  {
    "project": "SEULI OS",
    "commit": "...",
    "branch": "main",
    "version": "dev-609023d",
    "build_number": "123",
    "iso": "SEULI-OS-609023d.iso",
    "qemu_boot_test": "SUCCESS",
    "generated_at": "2026-01-01T12:00:00Z"
  }
  ```

### Logs
- `qemu-boot.log`: Logs série du test QEMU
- `build.log`: Logs de compilation
- `build-logs-<numero>.zip`: Archive complète des logs

### Noyau
- `seuli-kernel.elf`: Noyau au format ELF64 (pour debug)

## 🏷️ Releases GitHub

Les tags de version (ex: `v1.0.0`) déclenchent automatiquement la création d'une release GitHub.

### Créer une release

1. Créez un tag:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

2. GitHub Actions:
   - Compile SEULI OS
   - Génère l'ISO
   - Teste dans QEMU
   - Crée automatiquement la release
   - Upload l'ISO dans les assets

### Contenu de la release

- **ISO bootable**: `SEULI-OS-v1.0.0-build-123.iso`
- **Métadonnées**: `build-info.json`
- **Notes de version**: Commit, build number, date, test QEMU
- **Lien vers le workflow**: Traçabilité complète

## ⚙️ Configuration du workflow

Le workflow est défini dans `.github/workflows/build-release-iso.yml`.

### Déclencheurs configurés

```yaml
on:
  push:
    branches:
      - main
      - 'arena/de0601fd-seuli-os'
    tags:
      - 'v*'
  workflow_dispatch:
```

### Permissions

```yaml
permissions:
  contents: write  # Nécessaire pour créer des releases
```

### Concurrence

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: false
```

Évite les builds concurrents qui pourraient écraser les artefacts.

### Jobs

1. **build**: Compilation, tests, génération ISO, upload artefacts
2. **release**: Création de la release GitHub (tags uniquement)
3. **update-latest**: Mise à jour de LATEST-ISO.json (main uniquement, tests réussis)

## 🔍 Débogage

### Vérifier un build

1. Allez dans l'onglet **Actions**
2. Cliquez sur le workflow **"SEULI OS - Automatic ISO Build"**
3. Sélectionnez le build à inspecter
4. Consultez les logs de chaque job

### Erreurs courantes

#### "seuli-kernel.elf not found"
- **Cause**: Échec de compilation
- **Solution**: Consultez les logs de l'étape "Compile kernel"

#### "seuli-os.iso not found"
- **Cause**: Échec de génération ISO
- **Solution**: Vérifiez que GRUB et xorriso sont installés

#### "QEMU boot test FAILED"
- **Cause**: Le noyau ne démarre pas correctement
- **Solution**: Consultez `qemu-boot.log` dans les artefacts

#### Artefacts non trouvés
- **Cause**: Rétention expirée (30 jours pour les builds, indéfini pour les releases)
- **Solution**: Relancez le workflow manuellement

### Relancer un build

1. Allez dans l'onglet **Actions**
2. Sélectionnez le workflow **"SEULI OS - Automatic ISO Build"**
3. Cliquez sur **"Run workflow"**
4. Sélectionnez la branche et cliquez sur **"Run workflow"**

## 📝 Exemples d'utilisation

### Build de développement
```bash
# Modifier le code
git add .
git commit -m "feat: nouvelle fonctionnalité"
git push origin arena/de0601fd-seuli-os

# → ISO disponible dans ~2 minutes
# → Nom: SEULI-OS-<hash>.iso
```

### Build de release
```bash
# Créer un tag de version
git tag v1.0.0
git push origin v1.0.0

# → ISO disponible dans ~2 minutes
# → Release créée automatiquement
# → Nom: SEULI-OS-v1.0.0-build-123.iso
```

### Build manuel
1. Allez dans **Actions** → **SEULI OS - Automatic ISO Build**
2. Cliquez sur **"Run workflow"**
3. Sélectionnez la branche
4. Cliquez sur **"Run workflow"**

## 🔐 Sécurité

- Aucun secret n'est exposé dans les logs
- Permissions minimales (contents: write uniquement)
- Pas de token personnel requis
- Vérifications de sécurité GitHub activées

## 📊 Statistiques

- **Durée moyenne d'un build**: ~2-3 minutes
- **Taille de l'ISO**: ~1-2 MB
- **Rétention des artefacts**: 30 jours (builds), indéfini (releases)
- **Limite de concurrence**: 1 build par branche/tag

## 🤝 Contribution

Pour modifier le workflow:

1. Éditez `.github/workflows/build-release-iso.yml`
2. Testez localement avec `act` (optionnel):
   ```bash
   act -j build
   ```
3. Commitez et poussez
4. Vérifiez le résultat dans l'onglet Actions

## 📚 Ressources

- [Documentation GitHub Actions](https://docs.github.com/en/actions)
- [Documentation GRUB](https://www.gnu.org/software/grub/manual/grub/grub.html)
- [Spécification Multiboot2](https://www.gnu.org/software/grub/manual/multiboot2/multiboot.html)
- [Documentation QEMU](https://www.qemu.org/docs/master/)

---

**Dernière mise à jour**: 2026-01-01  
**Version du workflow**: 1.0  
**Auteur**: SEULI OS Team
