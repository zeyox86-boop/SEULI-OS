# Application Desktop SEULI OS

## Vue d'ensemble

Application de bureau multiplateforme (Windows, Linux, macOS) pour gérer SEULI OS.

**Technologies** : Tauri 2.0 + React 18 + TypeScript + Vite

## Prérequis

- Node.js 20+
- Rust (stable)
- Pour Linux : `libwebkit2gtk-4.1-dev`, `libappindicator3-dev`, `librsvg2-dev`

## Compilation

```bash
cd applications/desktop

# Installer les dépendances
npm install

# Développement
npm run tauri dev

# Build de production
npm run tauri build
```

## Fonctionnalités

- Tableau de bord avec informations système
- Téléchargement des ISO depuis GitHub
- Gestion des machines virtuelles (QEMU/VirtualBox)
- Vérification SHA-256
- Configuration de l'application
- Informations détaillées

## Pages

| Page | Description |
|------|-------------|
| Dashboard | Vue d'ensemble du système |
| Downloads | Téléchargement des ISO |
| VirtualMachines | Gestion des VM |
| Settings | Configuration |
| About | Informations |

## CI/CD

Le workflow `desktop-build.yml` vérifie la compilation du frontend.
Le build complet Tauri nécessite un environnement desktop.

## Structure

```
applications/desktop/
├── src/                    # Frontend React + TypeScript
│   ├── components/         # Composants UI
│   ├── pages/             # Pages de l'application
│   ├── services/          # Services (GitHub, downloads)
│   └── styles/            # CSS global
└── src-tauri/             # Backend Rust (Tauri)
    ├── src/
    │   ├── main.rs        # Point d'entrée
    │   └── lib.rs         # Module library
    ├── Cargo.toml         # Dépendances Rust
    └── tauri.conf.json    # Configuration Tauri
```
