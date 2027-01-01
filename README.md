<div align="center">
  <img src="assets/seuli-logo.webp"
       alt="Logo SEULI OS"
       width="220">
</div>

# SEULI OS

**Un système d'exploitation indépendant en développement.**

[![Build ISO](https://img.shields.io/badge/Build-ISO-111111?style=for-the-badge)](#)
[![Architecture](https://img.shields.io/badge/Architecture-x86__64-111111?style=for-the-badge)](#)
[![Status](https://img.shields.io/badge/Status-In%20Development-555555?style=for-the-badge)](#)

</div>

---

## Présentation

**SEULI OS** est un projet de système d'exploitation indépendant construit autour d'un noyau x86-64. Le projet vise à développer progressivement une base système, des pilotes, un espace utilisateur et une interface graphique.

Le dépôt contient le code du noyau, les outils de construction, les tests et l'automatisation des compilations.

## Objectifs du projet

- Développer et faire évoluer le noyau x86-64.
- Renforcer la gestion de la mémoire, des processus et des appels système.
- Développer les pilotes et les systèmes de fichiers.
- Construire une interface graphique native.
- Produire une image ISO amorçable.
- Tester le démarrage dans QEMU et VirtualBox.
- Développer des applications complémentaires pour Android et ordinateur.

## Télécharger SEULI OS

Les applications sont compilées et publiées automatiquement dans les [GitHub Releases](https://github.com/zeyox86-boop/SEULI-OS/releases).

| Plateforme | Format | Lien |
|------------|--------|------|
| 🤖 Android 8.0+ | APK | [Dernière version Android](https://github.com/zeyox86-boop/SEULI-OS/releases/latest) |
| 🐧 Linux (x86_64) | AppImage / DEB | [Dernière version Linux](https://github.com/zeyox86-boop/SEULI-OS/releases/latest) |
| 🪟 Windows 10+ | EXE / MSI | [Dernière version Windows](https://github.com/zeyox86-boop/SEULI-OS/releases/latest) |
| 💿 ISO bootable | ISO | [Dernière ISO](https://github.com/zeyox86-boop/SEULI-OS/releases/latest) |

📦 **[Toutes les versions précédentes](https://github.com/zeyox86-boop/SEULI-OS/releases)**

> 📖 Guide complet : [`docs/AUTOMATIC_APP_RELEASES.md`](docs/AUTOMATIC_APP_RELEASES.md)

## État du développement

Le projet évolue par étapes. Les fonctionnalités doivent être considérées comme expérimentales tant qu'elles ne sont pas validées par des tests reproductibles.

Les composants et leur état réel sont suivis dans le code, les workflows GitHub Actions et la documentation du dépôt.

## Construction

Les commandes disponibles dépendent de l'environnement et des cibles actuellement implémentées dans le `Makefile`.

Pour commencer :

```bash
git clone https://github.com/zeyox86-boop/SEULI-OS.git
cd SEULI-OS
make
```

Pour lancer les tests, consulter les cibles disponibles :

```bash
make help
```

Si aucune cible `help` n'existe, examiner le `Makefile` avant d'exécuter les commandes de test.

## Démarrage dans une machine virtuelle

L'objectif est de fournir une ISO amorçable utilisable dans QEMU et Oracle VirtualBox.

1. Construire le projet et générer l'ISO avec les outils documentés dans le dépôt.
2. Créer une machine virtuelle x86-64.
3. Monter l'ISO comme lecteur optique virtuel.
4. Démarrer la machine et consulter les diagnostics de démarrage.

La compatibilité et les résultats de démarrage doivent être confirmés par les tests correspondants. Un test QEMU ne constitue pas, à lui seul, une validation sur VirtualBox ou sur du matériel physique.

## Écosystème SEULI OS

### Application Android

Application companion pour Android (Kotlin + Jetpack Compose) :
- 📖 Documentation : [`docs/ANDROID.md`](docs/ANDROID.md)
- 📁 Source : `applications/android/`
- 🔧 Build : `cd applications/android && ./gradlew assembleDebug`

### Application Desktop

Application de bureau multiplateforme (Tauri 2.0 + React + TypeScript) :
- 📖 Documentation : [`docs/DESKTOP_APP.md`](docs/DESKTOP_APP.md)
- 📁 Source : `applications/desktop/`
- 🔧 Build : `cd applications/desktop && npm install && npx tauri build`

### VirtualBox

Lancement de SEULI OS dans VirtualBox :
- 📖 Documentation : [`docs/VIRTUALBOX.md`](docs/VIRTUALBOX.md)
- 🔧 Lancement : `./tools/run_virtualbox.sh build/seuli-os.iso`

### Interface Graphique Native

GUI native du noyau (en développement) :
- 📖 Documentation : [`docs/GUI.md`](docs/GUI.md)
- 📁 Source : `gui/` (à venir)

## Automatisation

Les workflows GitHub Actions automatisent :

- la compilation du noyau et de l'ISO ;
- les vérifications statiques et les tests ;
- les tests de démarrage QEMU ;
- la compilation des applications Android et Desktop ;
- la publication automatique dans les GitHub Releases.

### Workflows CI/CD

| Workflow | Description |
|----------|-------------|
| `build-all-apps.yml` | **Workflow global** : Build complet (ISO + Desktop + Android) |
| `build-release-iso.yml` | Compilation noyau + ISO + QEMU + Release |
| `release-apps.yml` | Build Android/Desktop + publication Release |
| `qemu-boot.yml` | Validation du démarrage QEMU |
| `android-build.yml` | Compilation APK Android (standalone) |
| `desktop-build.yml` | Vérification frontend Desktop (standalone) |
| `full-ci.yml` | Pipeline complète (noyau + ISO + Android + Desktop) |
| `nightly-build.yml` | Compilation nocturne automatique |

### Compilation globale

Le workflow `build-all-apps.yml` permet de compiler tous les composants du projet en une seule exécution :

```bash
# Compiler tous les composants
gh workflow run build-all-apps.yml --field build_all=true

# Compiler uniquement l'ISO
gh workflow run build-all-apps.yml --field build_iso=true

# Compiler uniquement Windows
gh workflow run build-all-apps.yml --field build_windows=true
```

Le workflow détecte automatiquement les composants modifiés et ne compile que ce qui a changé (sauf en mode manuel). Les fichiers générés sont publiés dans GitHub Releases avec des notes de version détaillées.

📖 Rapport complet : [`BUILD_ALL_REPORT.md`](BUILD_ALL_REPORT.md)

### Publication automatique des applications

Les modifications dans `applications/` déclenchent automatiquement :
- La détection des changements (Android et/ou Desktop)
- La compilation des composants concernés
- La vérification des fichiers (taille, SHA-256)
- La création d'une GitHub Release avec les fichiers attachés
- Les notes de version générées automatiquement

📖 Documentation complète : [`docs/AUTOMATIC_APP_RELEASES.md`](docs/AUTOMATIC_APP_RELEASES.md)

## Feuille de route

📖 **[docs/ROADMAP.md](docs/ROADMAP.md)**

## Limites connues

- **Tests sous émulateur Unicorn** : QEMU non disponible dans le sandbox local. Le démarrage réel sur QEMU est vérifié dans la CI GitHub Actions.
- **SEULIFS** : système de fichiers plat (pas de répertoires imbriqués), écriture non implémentée.
- **RTL8139** : polling uniquement (pas d'interruptions), pas de pile TCP/IP.
- **Framebuffer** : console texte 8×16 uniquement (GUI native en développement).
- **Syscalls** : ABI v0.1 limité à 6 appels (WRITE, YIELD, GETPID, UPTIME, EXIT, MEMINFO).
- **Installation disque** : Non implémentée. Boot depuis ISO uniquement.

Consulter l'onglet [Actions](https://github.com/zeyox86-boop/SEULI-OS/actions) pour voir les exécutions et leurs résultats.

## Structure du dépôt

L'organisation exacte peut évoluer. Les principaux emplacements sont :

| Répertoire | Rôle |
|---|---|
| `kernel/` | Noyau et composants bas niveau |
| `applications/` | Applications Android et Desktop |
| `gui/` | Interface graphique native (à venir) |
| `tools/` | Outils de construction et de test |
| `tests/` | Tests automatisés |
| `docs/` | Documentation technique |
| `.github/workflows/` | Automatisation GitHub Actions |

## Contribuer

Les contributions sont les bienvenues.

1. Lire la documentation existante.
2. Créer une branche dédiée.
3. Faire des changements ciblés.
4. Compiler et exécuter les tests pertinents.
5. Décrire précisément les modifications et les résultats observés dans la pull request.

Ne pas présenter une fonctionnalité comme terminée si elle n'a pas été implémentée et vérifiée.

## Licence

La licence du projet doit être consultée dans le fichier `LICENSE` du dépôt. Si aucun fichier de licence n'est présent, contacter les mainteneurs avant toute réutilisation ou redistribution.

---

<div align="center">

**SEULI OS — construit étape par étape.**

</div>
