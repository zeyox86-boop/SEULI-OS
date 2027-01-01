# SEULI OS — Publication automatique des applications

## Vue d'ensemble

Le workflow `release-apps.yml` automatise la compilation, la vérification et la publication des applications SEULI OS dans les **GitHub Releases**.

**Workflow** : `.github/workflows/release-apps.yml`

---

## Déclenchement

Le workflow se déclenche automatiquement lorsque :

| Événement | Condition |
|-----------|-----------|
| Push sur `main` | Changements dans `applications/android/**` ou `applications/desktop/**` |
| Push sur `arena/de0601fd-seuli-os` | Changements dans `applications/android/**` ou `applications/desktop/**` |
| Push de tag `v*` | Toute version taguée (ex: `v1.0.0`) |
| Déclenchement manuel | Via `workflow_dispatch` dans l'onglet Actions |

### Règles de construction sélective

- Si seuls les fichiers **Android** changent → seul l'APK est compilé et publié
- Si seuls les fichiers **Desktop** changent → seuls les packages Desktop sont compilés et publiés
- Si un **tag `v*`** est pushé → toutes les applications sont compilées
- Si déclenchement **manuel** → toutes les applications sont compilées

---

## Gestion des versions

### Système de versioning

| Type | Format | Exemple | Source |
|------|--------|---------|--------|
| Stable | `vMAJOR.MINOR.PATCH` | `v1.0.0` | Tag git `v*` |
| Développement | `vMAJOR.MINOR.PATCH-dev.SHORT_SHA` | `v1.0.0-dev.abc1234` | Push sur branche |
| Override | Défini manuellement | `v2.0.0-beta.1` | `workflow_dispatch` |

### Règles

1. **Jamais de tag réutilisé** — Si un tag existe déjà, le workflow échoue avec une erreur
2. **Versions stables** = tags `v*` uniquement (prerelease = false)
3. **Versions de développement** = pushes sur branches (prerelease = true)
4. **Override manuel** — via `workflow_dispatch` avec `version_override`

### Comment créer une release stable

```bash
git tag v1.0.0
git push origin v1.0.0
```

Le workflow détecte le tag, compile toutes les applications, et crée une Release stable.

---

## Composants compilés

### Android

| Élément | Détail |
|---------|--------|
| Source | `applications/android/` |
| Build | `./gradlew assembleRelease` |
| Fichier | `SEULI-OS-Android-vVERSION.apk` |
| Vérifications | Taille > 1KB, SHA-256 |
| Version | `build.gradle.kts` → `versionName` |

### Desktop Linux

| Élément | Détail |
|---------|--------|
| Source | `applications/desktop/` |
| Build | `npx tauri build` (Ubuntu) |
| Formats | `.AppImage`, `.deb` |
| Fichiers | `SEULI-OS-Linux-vVERSION.AppImage`, `SEULI-OS-Linux-vVERSION.deb` |
| Vérifications | Taille > 1KB, SHA-256 |
| Dépendances | webkit2gtk-4.1, GTK3, Rust, Node.js |

### Desktop Windows

| Élément | Détail |
|---------|--------|
| Source | `applications/desktop/` |
| Build | `npx tauri build` (Windows) |
| Formats | `.exe` (NSIS), `.msi` |
| Fichiers | `SEULI-OS-Windows-vVERSION.exe`, `SEULI-OS-Windows-vVERSION.msi` |
| Vérifications | Taille > 1KB, SHA-256 |

---

## Fichiers de la Release

Chaque Release contient les fichiers réellement compilés :

```
SEULI-OS-Android-v1.0.0.apk         (si Android build réussit)
SEULI-OS-Linux-v1.0.0.AppImage       (si Desktop Linux build réussit)
SEULI-OS-Linux-v1.0.0.deb            (si Desktop Linux build réussit)
SEULI-OS-Windows-v1.0.0.exe          (si Desktop Windows build réussit)
SEULI-OS-Windows-v1.0.0.msi          (si Desktop Windows build réussit)
SHA256SUMS                            (checksums de tous les fichiers)
build-info.json                       (métadonnées de build)
```

**Règle** : un fichier n'est jamais publié s'il n'a pas été généré ou s'il est invalide.

---

## Notes de version automatiques

Chaque Release inclut des notes générées automatiquement :

- **Numéro de version** et date
- **Commit source** (SHA complet)
- **Tableau des fichiers** avec SHA-256 tronqué
- **Description des applications** incluses
- **Liste des changements** (commits depuis le dernier tag)
- **Compatibilité** (plateformes et formats)
- **Instructions d'installation** par plateforme
- **Lien vers les logs** GitHub Actions

---

## Protections contre les erreurs

| Protection | Détail |
|------------|--------|
| Fichier vide | Rejeté si taille < 1 Ko |
| Compilation échouée | Release non créée si aucun build ne réussit |
| Tag existant | Erreur et arrêt immédiat |
| Échec de vérification | Fichier supprimé avant publication |
| Double publication | Impossible (tag unique) |
| Écrasement stable | Les releases stables ne sont jamais remplacées |
| Secrets exposés | Aucune clé de signature dans les logs |
| `continue-on-error` | Interdit sur les vérifications critiques |

---

## Permissions

```yaml
permissions:
  contents: write    # Nécessaire pour créer tags et releases
```

Le workflow utilise le `GITHUB_TOKEN` automatique — aucun secret supplémentaire n'est nécessaire.

---

## Déclenchement manuel

1. Aller dans l'onglet **Actions** du dépôt
2. Sélectionner **Release Apps**
3. Cliquer **Run workflow**
4. (Optionnel) Spécifier `version_override` pour forcer une version

---

## Jobs du workflow

```
prepare          → Détection changements + version
    ├─ android        → Build APK (si changements Android)
    ├─ desktop-linux  → Build AppImage + DEB (si changements Desktop)
    ├─ desktop-windows → Build EXE + MSI (si changements Desktop)
    └─ release        → Créer GitHub Release avec fichiers
        └─ summary    → Résumé final
```

---

## Historique des releases

Toutes les releases sont conservées sur :
**https://github.com/zeyox86-boop/SEULI-OS/releases**

Les anciennes versions ne sont jamais supprimées.

---

## Dépannage

### "Tag already exists"
Un tag avec ce numéro existe déjà. Utilisez `workflow_dispatch` avec `version_override` pour spécifier un numéro différent.

### "No APK found"
Le build Android a échoué. Vérifier les logs du job `android` dans GitHub Actions.

### "No desktop packages built"
Le build Tauri a échoué. Vérifier que les dépendances système sont installées (Linux: webkit2gtk, Windows: WebView2).

### Release créée mais fichier manquant
Le fichier a été rejeté lors de la vérification finale (taille < 1 Ko). Vérifier les logs du job `release`.
