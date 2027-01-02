# SEULI OS — Architecture des connecteurs

## 1. Principe

Chaque protocole ou fabricant = un connecteur indépendant. Ajouter un connecteur ne réécrit jamais le CORE.
La liste ci-dessous est une liste **envisagée**, pas une affirmation de compatibilité (Partie 4.5).

```
SEULI CONNECT
├── CONNECTOR MATTER        (envisagé)
├── CONNECTOR SAMSUNG       (envisagé)
├── CONNECTOR LG            (envisagé)
├── CONNECTOR SONY          (envisagé)
├── CONNECTOR PHILIPS       (envisagé)
├── CONNECTOR XBOX          (envisagé)
├── CONNECTOR PLAYSTATION   (envisagé)
├── CONNECTOR WINDOWS       (envisagé)
├── CONNECTOR LINUX         (envisagé)
├── CONNECTOR ROBOTICS      (envisagé)
├── CONNECTOR GENERIC NETWORK (envisagé)
└── CONNECTOR DEMO-TV       (livré Phase 0 — SIMULÉ, étiqueté DÉMO)
```

## 2. Contrat d'un connecteur

Chaque connecteur déclare et implémente :

- Appareils supportés (marques, modèles, firmwares testés).
- Protocoles utilisés (mDNS, SSDP, Matter, API officielle, HDMI-CEC…).
- Méthodes d'authentification (aucune, PIN, OAuth, certificat…).
- Commandes disponibles (sous-ensemble des commandes standard).
- États accessibles (power, volume, source…).
- Limites connues (ex. « éteindre indisponible sur ce modèle », « WoL uniquement en Ethernet »).
- Versions testées (firmware, OS).

Interface abstraite : `core/src/seulios/connectors/base.py` (`Connector`).
Connecteur de démonstration : `core/src/seulios/connectors/demo_tv.py` (`DemoTVConnector`) — **aucun protocole réel, aucune compatibilité réelle**.

## 3. Règles

1. Un connecteur ne déclare que des capacités réellement testées sur l'appareil visé.
2. Une capacité non testée n'est pas déclarée ; l'UI ne l'affiche donc pas.
3. Les erreurs de protocole sont converties en `CommandResult(state=FAILED, error=...)` explicite.
4. Les secrets d'authentification restent dans le connecteur / SECURITY, jamais dans les journaux.
5. Chaque connecteur est testé indépendamment (tests unitaires) puis en intégration (DEVICE MANAGER → connecteur).

## 4. Appareils non compatibles (Partie 16.1)

Si un appareil découvert n'est pas compatible : expliquer la raison, afficher les capacités manquantes,
rechercher une interface officielle, proposer adaptateur / passerelle / connecteur spécifique.
Le niveau de compatibilité reste à 1 (détecté) tant que l'identification n'est pas possible.

## 5. Plugins et API publique (Partie 16.2–16.3, phases ultérieures)

Chaque plugin : identifiant, nom, développeur, version, description, permissions, protocoles, commandes, signature/intégrité.
Accès système limité (moindre privilège). API publique : format commandes/événements, modèle capacités, auth, erreurs standardisées, versions d'API.
