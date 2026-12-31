# SEULI OS — Feuille de route réaliste

> Les phases peuvent avancer en parallèle lorsque les dépendances le permettent.
> Une phase n'est déclarée terminée que si ses critères d'acceptation sont satisfaits (`docs/09-criteres-reussite.md`).

| Phase | Contenu | Critères de sortie | État |
|---|---|---|---|
| 0 — Audit et conception | Audit, objectifs, décisions, architecture, interfaces, modèle, connecteurs, sécurité, prototype, critères, roadmap | Ce livrable : docs + prototype CORE testé | **Livré (ce dépôt)** |
| 1 — Prototype graphique | Design system, tableau de bord, navigation, thèmes, données DEMO étiquetées | `docs/08-prototype-phase1.md` §8 | À venir |
| 2 — Premier environnement système | Chaîne de compilation, démarrage, services fondamentaux, test en VM | Démarrage VM documenté, services testés | À venir (D1, D7 ouverts) |
| 3 — SEULI CONNECT | Découverte réseau, identification, capacités, association, 1er connecteur réel | Découverte réelle sur réseau autorisé, appareils identifiés | À venir (D4 ouvert) |
| 4 — Premier contrôle réel | TV de test, protocole, connecteur, commandes, vérification | `docs/09-criteres-reussite.md` §5 | À venir |
| 5 — Extension appareils | Consoles, ordinateurs, éclairages, enceintes, autres | Connecteurs documentés et testés par famille | À venir |
| 6 — SEULI IA | Reconnaissance vocale FR, compréhension, permissions, exécution, réponses vérifiées | Chaîne de sécurité complète, hors-ligne partiel | À venir (D5 ouvert) |
| 7 — SEULI 3D | Scène, modèles (glTF/GLB), animations, interactions, état dynamique | Scène interactive, états avec libellés | À venir |
| 8 — SEULI REMOTE | Architecture distante, authentification, chiffrement, contrôle limité | Passerelle sécurisée, commandes limitées, révocation | À venir (ADR-007) |
| 9 — Plateformes | x86-64, ARM64, ordinateurs, tablettes, smartphones | Builds et tests par plateforme | À venir |
| 10 — Stabilisation | Tests complets, corrections, documentation, sécurité, publication | Critères généraux satisfaits, release | À venir |

## Prochaines étapes immédiates (recommandées)

1. Valider les hypothèses H1–H6 et les ADR proposées (`docs/02-decisions-techniques.md`).
2. Désigner le premier appareil réel de test (D4 : marque, modèle, firmware, accès).
3. Lancer la Phase 1 (GUI) en parallèle de la préparation Phase 2 (chaîne de compilation VM).
4. Ajouter le fichier `LICENSE` après validation de l'ADR-006.
