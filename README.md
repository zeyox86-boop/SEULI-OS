<div align="center">
  <img src="assets/seuli-logo.webp"
       alt="Logo SEULI OS"
       width="220">
</div>

# SEULI OS

**Un système d’exploitation indépendant en développement.**

[![Build ISO](https://img.shields.io/badge/Build-ISO-111111?style=for-the-badge)](#)
[![Architecture](https://img.shields.io/badge/Architecture-x86__64-111111?style=for-the-badge)](#)
[![Status](https://img.shields.io/badge/Status-In%20Development-555555?style=for-the-badge)](#)

</div>

---

## Présentation

**SEULI OS** est un projet de système d’exploitation indépendant construit autour d’un noyau x86-64. Le projet vise à développer progressivement une base système, des pilotes, un espace utilisateur et une interface graphique.

Le dépôt contient le code du noyau, les outils de construction, les tests et l’automatisation des compilations.

## Objectifs du projet

- Développer et faire évoluer le noyau x86-64.
- Renforcer la gestion de la mémoire, des processus et des appels système.
- Développer les pilotes et les systèmes de fichiers.
- Construire une interface graphique native.
- Produire une image ISO amorçable.
- Tester le démarrage dans QEMU et VirtualBox.
- Développer des applications complémentaires pour Android et ordinateur.

## État du développement

Le projet évolue par étapes. Les fonctionnalités doivent être considérées comme expérimentales tant qu’elles ne sont pas validées par des tests reproductibles.

Les composants et leur état réel sont suivis dans le code, les workflows GitHub Actions et la documentation du dépôt.

## Construction

Les commandes disponibles dépendent de l’environnement et des cibles actuellement implémentées dans le `Makefile`.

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

Si aucune cible `help` n’existe, examiner le `Makefile` avant d’exécuter les commandes de test.

## Démarrage dans une machine virtuelle

L’objectif est de fournir une ISO amorçable utilisable dans QEMU et Oracle VirtualBox.

1. Construire le projet et générer l’ISO avec les outils documentés dans le dépôt.
2. Créer une machine virtuelle x86-64.
3. Monter l’ISO comme lecteur optique virtuel.
4. Démarrer la machine et consulter les diagnostics de démarrage.

La compatibilité et les résultats de démarrage doivent être confirmés par les tests correspondants. Un test QEMU ne constitue pas, à lui seul, une validation sur VirtualBox ou sur du matériel physique.

## Applications

Le projet prévoit également un écosystème d’applications :

- **Android** : application SEULI OS au format APK.
- **Desktop** : application de gestion et d’accompagnement pour ordinateur.
- **GUI native** : interface graphique exécutée directement par le système SEULI OS.

Ces applications sont des composants distincts du noyau. Leur disponibilité doit être indiquée selon leur état réel d’implémentation.

## Automatisation

<<<<<<< HEAD
Les workflows GitHub Actions ont vocation à automatiser :

- la compilation ;
- les vérifications statiques ;
- les tests ;
- la génération de l’ISO ;
- les tests de démarrage disponibles ;
- la publication des artefacts de compilation.
=======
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

### Workflows CI/CD

| Workflow | Description |
|----------|-------------|
| `build-release-iso.yml` | Compilation noyau + ISO + QEMU |
| `qemu-boot.yml` | Validation du démarrage QEMU |
| `android-build.yml` | Compilation APK Android |
| `desktop-build.yml` | Vérification frontend Desktop |
| `full-ci.yml` | Pipeline complète (noyau + ISO + Android + Desktop) |
| `nightly-build.yml` | Compilation nocturne automatique |

## Feuille de route

📖 **[docs/ROADMAP.md](docs/ROADMAP.md)**

## Limites connues

- **Tests sous émulateur Unicorn** : QEMU non disponible dans le sandbox. Le démarrage réel
  sur QEMU reste à vérifier manuellement avec les commandes ci-dessus.
- **SEULIFS** : système de fichiers plat (pas de répertoires imbriqués), écriture non implémentée
  (atan_write_sectors retourne ENOSYS).
- **RTL8139** : polling uniquement (pas d'interruptions), pas de pile TCP/IP.
- **Framebuffer** : console texte 8×16 uniquement (GUI native en développement).
- **Syscalls** : ABI v0.1 limité à 6 appels (WRITE, YIELD, GETPID, UPTIME, EXIT, MEMINFO).
- **Installation disque** : Non implémentée. Boot depuis ISO uniquement.
>>>>>>> f28cb04 (feat: complete ecosystem - Android app, Desktop app, VirtualBox tools, full CI)

Consulter l’onglet [Actions](https://github.com/zeyox86-boop/SEULI-OS/actions) pour voir les exécutions et leurs résultats.

## Structure du dépôt

L’organisation exacte peut évoluer. Les principaux emplacements sont :

| Répertoire | Rôle |
|---|---|
| `kernel/` | Noyau et composants bas niveau |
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

Ne pas présenter une fonctionnalité comme terminée si elle n’a pas été implémentée et vérifiée.

## Licence

La licence du projet doit être consultée dans le fichier `LICENSE` du dépôt. Si aucun fichier de licence n’est présent, contacter les mainteneurs avant toute réutilisation ou redistribution.

---

<div align="center">

**SEULI OS — construit étape par étape.**

</div>
