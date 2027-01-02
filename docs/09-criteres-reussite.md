# SEULI OS — Critères de réussite et de validation

## 1. Critères généraux (Partie 19.6)

Chaque fonctionnalité dispose de critères d'acceptation mesurables. Exemple télévision (à appliquer à tout appareil) :

- L'appareil est détecté ou ajouté par un moyen documenté.
- Le système identifie son connecteur.
- Les capacités sont affichées.
- Un utilisateur autorisé peut envoyer une commande.
- Le résultat est vérifié lorsqu'un retour d'état existe.
- Les erreurs sont affichées.
- Les commandes non supportées sont désactivées (absentes de l'UI).

## 2. Tests (Partie 19)

| Type | Couverture | État Phase 0 |
|---|---|---|
| Unitaires | Chaque composant indépendamment (capacités, permissions, cycle de vie, registre) | Livrés dans `core/tests/` (voir `core/README.md`) |
| Intégration | CORE ↔ CONNECT ↔ DEVICE MANAGER ↔ connecteurs ↔ IA ↔ automatisations | Partiels (DEVICE MANAGER → connecteur DEMO) ; reste à étendre |
| Matériels | Appareils réels, protocoles compatibles uniquement | Aucun (aucun appareil désigné — ADR-004) |
| Sécurité | Permissions, authentification, isolation, réseau, sessions, validation | Permissions testées ; reste à étendre |
| Performance | Démarrage, mémoire, CPU, découverte, réponse, fluidité, 3D | Non mesurés (pas d'implémentation concernée) |

## 3. Critères Phase 0 (ce livrable)

- [x] Audit du dépôt documenté (`docs/00-audit-du-depot.md`).
- [x] Objectifs, décisions, architecture, interfaces, modèle de données, connecteurs, sécurité documentés.
- [x] Prototype CORE exécutable sans dépendance externe (`core/examples/demo.py`).
- [x] Tests automatisés verts (`core/tests/`).
- [x] Schémas JSON cohérents avec le code (`schemas/`).
- [x] Aucune fonctionnalité, compatibilité ou résultat inventé.

## 4. Critères Phase 1 (prototype graphique)

Voir `docs/08-prototype-phase1.md` §8.

## 5. Critères Phase 4 (premier contrôle réel — exemple)

- Télévision de test désignée (marque/modèle/firmware documentés).
- Protocole étudié et documenté ; connecteur développé et testé unitairement.
- Commandes `power_on`/`power_off`/`get_status` (ou sous-ensemble réel) fonctionnelles et vérifiées.
- Erreurs affichées ; commandes non supportées désactivées ; journalisation complète.
- Test matériel exécuté et résultats consignés (sans invention).
