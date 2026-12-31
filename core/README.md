# SEULI OS — Prototype CORE (Phase 0)

Prototype userspace du modèle appareils / capacités / commandes / permissions / journalisation.
**Aucun protocole réseau réel, aucun appareil réel.** Les données sont SIMULÉES et étiquetées DÉMO.

## Installation / exécution (aucune dépendance externe)

```bash
cd core
PYTHONPATH=src python3 examples/demo.py
```

## Tests

```bash
cd core
pip install pytest   # ou : python3 -m pytest tests/ -v
PYTHONPATH=src python3 -m pytest tests/ -v
```

Résultats attendus : 4 fichiers de tests, tous verts (capacités, registre, cycle de vie, permissions).

## Contenu

| Fichier | Rôle |
|---|---|
| `src/seulios/models.py` | Device, Capability, DiscoveredDevice, enums (catégorie, connexion, compatibilité 1–5) |
| `src/seulios/capabilities.py` | Validation des commandes contre les capacités déclarées |
| `src/seulios/permissions.py` | RBAC : admin / user / guest, local vs remote, appareils autorisés |
| `src/seulios/audit.py` | Journalisation des commandes importantes |
| `src/seulios/command_bus.py` | Cycle de vie : prepared → authorized → sent → received → executed → verified / unknown / failed / rejected |
| `src/seulios/device_manager.py` | Registre central + exécution + historique |
| `src/seulios/discovery.py` | Découverte SIMULÉE (aucun scan réel) |
| `src/seulios/connectors/base.py` | Interface abstraite d'un connecteur |
| `src/seulios/connectors/demo_tv.py` | Connecteur DÉMO (simulé, aucune compatibilité réelle) |
| `examples/demo.py` | Démonstration exécutable |
| `tests/` | Tests unitaires + intégration |

## Limites (honnêteté)

- Pas de noyau, pas de boot, pas de pilotes (Phase 2+).
- Pas de découverte réseau réelle (Phase 3).
- Pas de connecteur réel (Phase 4, après désignation de l'appareil — ADR-004).
- Pas d'authentification réelle, pas de chiffrement (phases ultérieures).
- Voir `docs/` pour l'architecture complète et la feuille de route.
