# Interface Graphique Native SEULI OS

## Vue d'ensemble

Interface graphique native du noyau SEULI OS, fonctionnant directement sur le framebuffer.

## Architecture

```
gui/
├── core/              # Système de rendu 2D et gestion d'événements
├── compositor/        # Compositeur et framebuffer
├── window_manager/    # Gestion des fenêtres
├── desktop/           # Bureau, barre des tâches, lanceur
├── widgets/           # Boutons, panneaux, labels
└── themes/            # Thèmes graphiques
```

## État actuel

**En développement** — La GUI native n'est pas encore fonctionnelle.

Le noyau dispose d'un pilote framebuffer (`kernel/drivers/fb_console.c`) qui affiche du texte en mode graphique. L'interface graphique complète (fenêtres, souris, etc.) est prévue pour la phase 3.

## Composants existants

- ✅ Pilote framebuffer (texte 80x25)
- ✅ Console série (UART COM1)
- ❌ Compositeur graphique
- ❌ Gestionnaire de fenêtres
- ❌ Gestion souris/clavier
- ❌ Bureau graphique

## Plan de développement

1. **Phase 1** — Rendu 2D de base (lignes, rectangles, texte)
2. **Phase 2** — Gestion des fenêtres (créer, déplacer, redimensionner)
3. **Phase 3** — Événements (clavier, souris)
4. **Phase 4** — Bureau complet (barre des tâches, lanceur)
5. **Phase 5** — Applications graphiques (terminal, fichiers)

## Contraintes techniques

- Rendu non-bloquant (pas de freeze du noyau)
- Double-buffering pour éviter le flickering
- Support du mode texte de secours
- Séparation rendering/fonctions noyau
