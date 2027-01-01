# Application Android SEULI OS

## Vue d'ensemble

L'application Android SEULI OS Companion permet de :
- Consulter les informations sur SEULI OS
- Télécharger les ISO depuis GitHub Actions
- Explorer un bureau virtuel simulé
- Utiliser un terminal avec des commandes simulées
- Gérer un système de fichiers simulé
- Consulter les paramètres et informations

## Prérequis

- Android Studio Hedgehog (2023.1) ou supérieur
- JDK 17
- Android SDK (API 34)
- Kotlin 1.9.20

## Compilation

```bash
cd applications/android

# Compiler le debug APK
./gradlew assembleDebug

# Compiler le release APK
./gradlew assembleRelease

# Exécuter les tests
./gradlew test
```

## Structure

```
applications/android/
├── app/src/main/java/com/seuli/os/
│   ├── MainActivity.kt          # Point d'entrée
│   ├── SeuliApplication.kt      # Application
│   ├── navigation/               # Navigation Compose
│   ├── ui/
│   │   ├── theme/               # Thème Material 3
│   │   ├── screens/             # Écrans (Home, Desktop, Terminal...)
│   │   └── components/          # Composants réutilisables
│   ├── data/                    # Repositories et émulateur terminal
│   ├── model/                   # Modèles de données
│   └── viewmodel/               # ViewModels
└── app/src/main/res/            # Ressources Android
```

## Écrans

| Écran | Description |
|-------|-------------|
| Home | Accueil avec version et actions rapides |
| Desktop | Bureau virtuel simulé |
| Terminal | Émulateur de commandes |
| Files | Gestionnaire de fichiers simulé |
| Apps | Liste des applications SEULI OS |
| Downloads | Téléchargement des ISO |
| Settings | Paramètres de l'application |
| About | Informations sur SEULI OS |

## Terminal

Le terminal intégré simule des commandes propres à l'application :
- `help`, `version`, `info` — Informations système
- `ls`, `cd`, `pwd`, `cat` — Navigation fichiers
- `echo`, `date`, `whoami`, `uname` — Commandes standards
- `clear`, `history`, `exit` — Gestion du terminal

**NOTE** : Ce terminal ne communique PAS avec le vrai noyau SEULI OS.

## CI/CD

L'APK est automatiquement compilé par le workflow `android-build.yml`.

## Limitations

- L'application est une simulation Android
- Le terminal ne s'exécute pas sur le noyau SEULI OS
- Les fichiers affichés sont simulés
