# SEULI OS

**Universal Electronic Control Operating System**

> « UN SEUL SYSTÈME. TOUS VOS APPAREILS. »

SEULI OS est un système d'exploitation indépendant, intelligent, graphique, extensible et open source,
destiné à réunir dans un environnement unifié la gestion d'ordinateurs, le contrôle d'appareils électroniques,
la domotique, l'IA, le contrôle vocal, la 3D, les automatisations et le contrôle à distance.

Dépôt officiel : https://github.com/zeyox86-boop/SEULI-OS

## État du projet (honnêteté)

Le projet démarre à la **Phase 0 — Audit et conception**. Aucune fonctionnalité n'est affirmée sans preuve.
Voir [`docs/00-audit-du-depot.md`](docs/00-audit-du-depot.md) pour l'audit complet du dépôt.

| Phase | État |
|---|---|
| 0 — Audit et conception | ✅ Livré : documentation complète + prototype CORE testé (`core/`) |
| 1 — Prototype graphique | ⏳ À venir |
| 2 — Environnement système | ⏳ À venir |
| 3 — SEULI CONNECT | ⏳ À venir |
| 4 — Premier contrôle réel | ⏳ À venir (appareil à désigner) |
| 5–10 | ⏳ À venir |

## Démarrage rapide (prototype CORE Phase 0)

Aucune dépendance externe requise (Python 3.11+).

```bash
cd core
PYTHONPATH=src python3 examples/demo.py
PYTHONPATH=src python3 -m pytest tests/ -v   # 16 tests, tous verts
```

Les données de démonstration sont **SIMULÉES** et étiquetées DÉMO. Aucun appareil réel n'est concerné.

## Documentation

| Document | Contenu |
|---|---|
| [`docs/00-audit-du-depot.md`](docs/00-audit-du-depot.md) | Audit du dépôt, exigences confirmées vs hypothèses, décisions ouvertes |
| [`docs/01-objectifs.md`](docs/01-objectifs.md) | Objectifs reformulés, principes, hors périmètre |
| [`docs/02-decisions-techniques.md`](docs/02-decisions-techniques.md) | ADR : noyau, langages, GUI, licence, IA, Remote |
| [`docs/03-architecture-logicielle.md`](docs/03-architecture-logicielle.md) | Architecture modulaire, responsabilités, arborescence |
| [`docs/04-interfaces-modules.md`](docs/04-interfaces-modules.md) | Interfaces : capacités, cycle de vie des commandes, connecteurs, permissions |
| [`docs/05-modele-donnees-appareils.md`](docs/05-modele-donnees-appareils.md) | Modèle de données des appareils |
| [`docs/06-architecture-connecteurs.md`](docs/06-architecture-connecteurs.md) | Architecture des connecteurs |
| [`docs/07-architecture-securite.md`](docs/07-architecture-securite.md) | Sécurité, permissions, journalisation, Remote |
| [`docs/08-prototype-phase1.md`](docs/08-prototype-phase1.md) | Spécification du prototype graphique |
| [`docs/09-criteres-reussite.md`](docs/09-criteres-reussite.md) | Critères de réussite et de validation |
| [`docs/10-feuille-de-route.md`](docs/10-feuille-de-route.md) | Feuille de route Phases 0–10 |

## Structure

```
SEULI-OS/
├── README.md
├── docs/          # conception (Phase 0)
├── schemas/       # schémas JSON (device, capability, command)
├── core/          # prototype CORE testé (Phase 0)
└── (kernel/, ui/, etc. créés avec leur premier contenu réel, phases ultérieures)
```

## Principes

Fonctionnel réel > maquette · Sécurité dès la conception · Protocoles réels uniquement ·
Compatibilité vérifiée, jamais inventée · Données personnelles protégées · Code documenté.

## Licence

À valider — recommandation : Apache-2.0 (voir ADR-006 dans `docs/02-decisions-techniques.md`).
