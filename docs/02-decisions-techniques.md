# SEULI OS — Décisions techniques (ADR)

> Chaque décision importante est tracée ici avec options, critères et recommandation argumentée.
> Statut : `Proposée` = recommandation à valider par le porteur ; `Acceptée` = validée et appliquée.

## ADR-001 — Architecture noyau (Partie 3.2) — Statut : Proposée (étude, choix reporté)

### Options comparées

| Critère | Noyau monolithique (ex. Linux) | Micro-noyau (ex. QNX, seL4) | Hybride (ex. XNU, NT) |
|---|---|---|---|
| Performance | Maximale (appels directs) | Surcoût IPC | Intermédiaire |
| Fiabilité / isolation | Faible (un pilote peut tout planter) | Forte (pilotes en userspace) | Intermédiaire |
| Effort de développement | Moyen (réutilise l'existant) | Élevé (tout à construire) | Élevé |
| Pilotes matériels | Abondants (écosystème Linux) | Rares | Rares hors Apple/Microsoft |
| Sécurité | Dépend de la discipline | Meilleure isolation de principe | Intermédiaire |
| Adapté à SEULI OS ? | Oui pour démarrer vite | Oui à terme, coût élevé | Non (dépendances propriétaires) |

### Recommandation

**Phase 2 : démarrer sur une base monolithique existante (Linux) en tant que couche système**, en la présentant honnêtement
comme une base externe adaptée — pas comme un noyau développé par SEULI OS. En parallèle, étudier un micro-noyau
(seL4) pour les services critiques (sécurité, réseau). Le choix définitif du noyau propre est reporté après la Phase 2,
quand le matériel cible (D7) et les besoins pilotes seront connus. Choisir aujourd'hui sans matériel cible serait une décision non fondée.

## ADR-002 — Langage du prototype CORE — Statut : Proposée

- **Recommandation : Python 3.11+** pour le prototype Phase 0/1 (rapidité, tests, lisibilité, aucune dépendance externe).
- Alternative : Rust (performance, sécurité mémoire) pour les services critiques ultérieurs ; TypeScript pour la GUI web.
- Le prototype livré dans `core/` est en Python standard uniquement (zéro dépendance), pour être exécutable partout.

## ADR-003 — Technologie GUI — Statut : Proposée

- **Prototype Phase 1 : web (HTML/CSS/JS) responsive**, pour valider l'UX et le design system rapidement.
- La GUI finale pourra être web ou native ; le design system (`docs/08-prototype-phase1.md`) est indépendant de la technologie.

## ADR-004 — Premier appareil réel (Phase 4) — Statut : Ouverte

Aucun connecteur réel n'est affirmé tant que le porteur n'a pas désigné : marque, modèle exact, firmware, accès réseau et documentation du protocole.
En attendant, seul un connecteur de démonstration étiqueté DEMO existe (`core/src/seulios/connectors/demo_tv.py`).

## ADR-005 — Modèle IA — Statut : Ouverte

Exigences : français d'abord, commandes essentielles utilisables hors-ligne, exécution sécurisée en chaîne (Partie 10.4).
Pistes : reconnaissance vocale locale (ex. Whisper local), NLU par règles + modèle local, modèle distant optionnel.
Aucun fournisseur n'est retenu à ce stade. La chaîne de sécurité IA → DEVICE MANAGER est déjà modélisée dans le prototype.

## ADR-006 — Licence — Statut : Proposée (Apache-2.0)

- **Recommandation : Apache-2.0.** Motifs : open source permissive, brevet explicite, compatible avec les contributions externes et les plugins,
  adaptée à un OS extensible. Alternatives : MIT (plus simple, sans clause brevet), GPL (copyleft fort, à éviter si des connecteurs propriétaires fabricants doivent coexister).
- Action requise : validation par le porteur avant ajout du fichier `LICENSE`. Aucune dépendance n'est intégrée à ce stade, donc aucun conflit de licence actuel.
- Règle permanente : toute dépendance future est vérifiée (licence, obligations, redistribution) avant intégration.

## ADR-007 — Contrôle distant — Statut : Ouverte

Exigences : service authentifié, chiffrement, sessions limitées, révocation, historique, commandes limitées (on/off/veille), jamais d'exposition directe.
Pistes : VPN (WireGuard), relais sécurisé, passerelle authentifiée. Décision reportée à la Phase 8.

## ADR-008 — Modèle de données et interfaces — Statut : Acceptée (implémentée dans `core/`)

- Appareils, capacités, commandes, permissions et journalisation sont modélisés en Python + schémas JSON (`schemas/`).
- Les interfaces entre modules sont définies dans `docs/04-interfaces-modules.md` et implémentées comme classes abstraites.
- Cette décision est la base du prototype et peut évoluer par ADR ultérieur sans réécrire les modules (interfaces stables).
