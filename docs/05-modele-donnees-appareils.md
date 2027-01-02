# SEULI OS — Modèle de données des appareils

> Implémentation : `core/src/seulios/models.py` · Schémas JSON : `schemas/device.schema.json`, `schemas/command.schema.json`, `schemas/capability.schema.json`

## 1. Device (appareil connu)

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `device_id` | string | oui | Identifiant stable unique (ex. `living_room_tv`) |
| `name` | string | oui | Nom personnalisé par l'utilisateur |
| `category` | enum | oui | `tv`, `console`, `computer`, `phone`, `tablet`, `light`, `speaker`, `appliance`, `sensor`, `robot`, `vehicle`, `other` |
| `brand` | string \| null | non | Marque — `null` si inconnue (jamais inventée) |
| `model` | string \| null | non | Modèle — `null` si inconnu |
| `manufacturer` | string \| null | non | Fabricant |
| `location` | string \| null | non | Emplacement (pièce) |
| `connection_type` | enum | oui | `wifi`, `ethernet`, `bluetooth`, `matter`, `hdmi_cec`, `api`, `unknown` |
| `address` | string \| null | non | Adresse réseau nécessaire (IP, MAC…) — sensible, jamais journalisée en clair |
| `connector_id` | string \| null | non | Connecteur responsable (`null` = détecté non identifié) |
| `compatibility_level` | int 1–5 | oui | Voir `docs/04-interfaces-modules.md` §5 |
| `is_online` | bool | oui | État de connexion connu |
| `is_critical` | bool | oui | Appareil critique (restrictions renforcées) |
| `capabilities` | list | oui | Capacités réellement disponibles |
| `services` | list[string] | non | Services annoncés (ex. `_http._tcp`) |
| `protocols` | list[string] | non | Protocoles compatibles |
| `discovered_at` | datetime \| null | non | Date de découverte |

## 2. Capability (capacité)

| Champ | Type | Description |
|---|---|---|
| `action` | string | Commande standard (`power_on`, `volume_up`, …) |
| `available` | bool | Toujours `true` si listée (une capacité listée = disponible) |
| `description` | string | Description lisible |
| `parameters` | object | Paramètres requis/optionnels (ex. `input_select: {input: string}`) |
| `requires_confirmation` | bool | Confirmation utilisateur requise (actions sensibles) |

## 3. Command / CommandResult

Commande : `device_id`, `action`, `connection_mode` (`local`/`remote`), `requested_by`, `parameters`.
Résultat : `command_id`, `state` (cycle de vie), `timestamp`, `message`, `error` (si échec).

## 4. Règles d'intégrité

1. `device_id` unique dans le registre ; toute inscription en double est rejetée.
2. Une commande sur une capacité non déclarée est rejetée avant envoi (`validate_command`).
3. `brand`/`model` inconnus restent `null` — jamais de valeur inventée.
4. Les données de démonstration portent `is_demo=True` et ne sont jamais mélangées aux appareils réels sans étiquette.
5. Toute mutation d'appareil est journalisée (audit).

## 5. Exemple (démonstration — SIMULÉ)

```json
{
  "device_id": "demo_living_room_tv",
  "name": "Télévision du salon (DÉMO)",
  "category": "tv",
  "brand": null,
  "model": null,
  "location": "Salon",
  "connection_type": "wifi",
  "connector_id": "demo-tv",
  "compatibility_level": 5,
  "is_online": true,
  "is_critical": false,
  "capabilities": [
    {"action": "power_on", "available": true, "description": "Allumer"},
    {"action": "power_off", "available": true, "description": "Éteindre"},
    {"action": "get_status", "available": true, "description": "État"}
  ]
}
```

> Cet exemple est fictif et étiqueté DÉMO. Il ne correspond à aucun appareil réel.
