# SEULI OS — Architecture logicielle détaillée

## 1. Vue d'ensemble

```
┌─────────────────────────────────────────────────────────────┐
│ SEULI GUI (interface graphique — Phase 1+)                  │
├─────────────────────────────────────────────────────────────┤
│ SEULI IA · AUTOMATION · 3D · APP CENTER · SETTINGS          │
├─────────────────────────────────────────────────────────────┤
│ SEULI CORE (services centraux, bus d'événements, config)    │
├─────────────────────────────────────────────────────────────┤
│ DEVICE MANAGER (registre, capacités, permissions, historique)│
├─────────────────────────────────────────────────────────────┤
│ SEULI CONNECT (découverte, identification, connecteurs)     │
├─────────────────────────────────────────────────────────────┤
│ SEULI NETWORK · SECURITY · FILE SYSTEM · SERVICES           │
├─────────────────────────────────────────────────────────────┤
│ SEULI KERNEL / base système (Phase 2+ — voir ADR-001)       │
└─────────────────────────────────────────────────────────────┘
```

Principe : chaque composant a une responsabilité précise ; les composants communiquent par des interfaces documentées,
pas par dépendances directes croisées. Un nouveau connecteur s'ajoute sans réécrire le CORE.

## 2. Responsabilités par composant

| Composant | Responsabilité | Ne fait pas |
|---|---|---|
| SEULI KERNEL | CPU, mémoire, processus, threads, interruptions, pilotes, appels système | Rien de métier (pas d'appareils, pas d'UI) |
| SEULI CORE | Démarrage services, config, utilisateurs, événements, permissions, notifications, communication inter-modules, ressources, infos système, tâches de fond | Ne parle pas directement aux appareils |
| SEULI NETWORK | Wi-Fi, Ethernet, Bluetooth, DNS, DHCP, IPv4/IPv6, TLS, local vs distant, erreurs/timeouts | Ne décide pas des commandes |
| SEULI CONNECT | Découverte, identification, analyse protocoles, proposition d'appareils, association | Ne stocke pas l'état métier (c'est DEVICE MANAGER) |
| DEVICE MANAGER | Identité, catégorie, nom, emplacement, état, connexion, compatibilité, permissions, connecteur, historique | Ne parle pas aux protocoles (délègue aux connecteurs) |
| Connecteurs | Protocole d'un fabricant/famille, capacités réelles, commandes, états, limites | Ne connaissent ni l'UI ni les autres connecteurs |
| SEULI REMOTE | Passerelle distante authentifiée, commandes limitées, sessions, révocation | N'expose jamais les appareils directement |
| SEULI IA | Interprétation FR, chaîne de sécurité, réponses vérifiées | N'envoie jamais de commande directe non contrôlée |
| AUTOMATION | Scénarios, déclencheurs, conditions, ordre, délais, erreurs | Ne contourne jamais DEVICE MANAGER |
| SECURITY | Authentification, autorisation, chiffrement, secrets, journalisation, mises à jour vérifiées | — |
| GUI / 3D / APPS | Présentation, navigation, interactions | Aucune logique métier, aucune valeur fictive |

## 3. Flux de commande (chemin canonique)

```
Utilisateur / IA / Scénario / Remote
  → DEVICE MANAGER : validation capacité + permission + mode
  → Connecteur : envoi protocole réel
  → Retour d'état si disponible → vérification
  → Journalisation (audit) → réponse à l'appelant
```

Détail du cycle de vie : voir `docs/04-interfaces-modules.md` § Commande.

## 4. Arborescence cible (progressive — seuls les dossiers avec contenu réel sont créés)

```
SEULI-OS/
├── README.md
├── docs/                  # conception, ADR, guides (créé Phase 0)
├── schemas/               # schémas JSON des modèles (créé Phase 0)
├── core/                  # prototype userspace : modèles, DEVICE MANAGER, connecteurs (créé Phase 0)
│   ├── src/seulios/
│   ├── tests/
│   └── examples/
├── ui/                    # GUI (Phase 1 — à créer avec contenu réel)
├── kernel/ drivers/ boot/ # (Phase 2+ — ne pas créer vides)
├── services/ network/ connectivity/ device-manager/ connectors/
├── remote/ ai/ voice/ automation/ security/ graphics/ 3d/
├── applications/ package-manager/ filesystem/
├── tests/ assets/ scripts/ tools/
└── LICENSE                # après validation ADR-006
```

Règle (Partie 18) : ne pas créer de dossiers vides pour « donner l'impression » d'avancement.
Chaque dossier est créé avec son premier contenu réel.

## 5. Dépendances entre modules (sens autorisé)

- GUI → CORE (API) ; GUI ne connaît jamais les connecteurs.
- IA / AUTOMATION / REMOTE → DEVICE MANAGER (jamais directement aux connecteurs).
- DEVICE MANAGER → CONNECT (découverte) et → connecteurs (exécution).
- CONNECT → NETWORK (interfaces) ; CONNECT → connecteurs (identification).
- Tous → SECURITY (auth, journalisation) ; tous → CORE (événements).
- Connecteurs → NETWORK uniquement (protocole). Aucune dépendance inverse.
