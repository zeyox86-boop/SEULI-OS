# SEULI OS — Interfaces entre modules

> Ces interfaces sont implémentées dans `core/src/seulios/` (classes abstraites + implémentations).
> Toute évolution passe par un ADR. Les schémas JSON correspondants sont dans `schemas/`.

## 1. Modèle de capacités (Partie 5.2)

Chaque appareil expose une liste de capacités **réellement disponibles**, déclarée par son connecteur.
Les boutons de l'UI sont construits dynamiquement depuis cette liste. Une commande non annoncée n'est jamais affichée comme disponible.

Commandes standard prévues : `power_on`, `power_off`, `standby`, `wake`, `get_status`, `volume_up`, `volume_down`, `mute`, `input_select`.
Chaque appareil ne propose que le sous-ensemble supporté.

## 2. Cycle de vie d'une commande (Partie 5.4)

```
PREPARED → AUTHORIZED → SENT → RECEIVED → EXECUTED → VERIFIED
                                          ↘ UNKNOWN (retour indisponible)
                                          ↘ FAILED (erreur)
```

- `PREPARED` : commande créée et validée (capacité existe, paramètres conformes).
- `AUTHORIZED` : permission vérifiée (utilisateur × appareil × commande × mode).
- `SENT` : transmise au connecteur.
- `RECEIVED` : accusé de réception du protocole (si le protocole en fournit un).
- `EXECUTED` : action effectuée selon le connecteur.
- `VERIFIED` : état relu et conforme à l'effet attendu.
- `UNKNOWN` : exécution incertaine (pas de retour d'état) — ne jamais confondre envoi et réussite.
- `FAILED` : erreur explicite (avec cause).

Implémentation : `core/src/seulios/command_bus.py` (`CommandBus`, `CommandState`).

## 3. Interfaces abstraites

### 3.1 Connecteur (`core/src/seulios/connectors/base.py`)

```python
class Connector(ABC):
    connector_id: str            # ex. "demo-tv", futur : "samsung", "lg", ...
    def get_capabilities(self) -> list[Capability]: ...
    def execute(self, device, command) -> CommandResult: ...
    def get_status(self, device) -> DeviceStatus: ...
    def identify(self, discovery) -> DiscoveredDevice | None: ...
```

Chaque connecteur déclare (Partie 4.5) : appareils supportés, protocoles, authentification, commandes, états, limites, versions testées.
Un connecteur ne connaît ni l'UI, ni les autres connecteurs, ni DEVICE MANAGER.

### 3.2 Device Manager (`core/src/seulios/device_manager.py`)

- `register_device(device)` / `get_device(id)` / `list_devices()` / `update_device(id, ...)`
- `validate_command(device_id, action)` → vérifie la capacité (délègue à `capabilities.py`)
- `execute_command(device_id, action, requested_by, connection_mode)` → cycle de vie complet + journalisation
- `get_history(device_id)` → historique des commandes

### 3.3 Découverte (`core/src/seulios/discovery.py`)

```python
class DiscoveryService(ABC):
    def scan(self, network_scope) -> list[DiscoveredDevice]: ...
```

Implémentation Phase 0 : `SimulatedDiscoveryService` — **données SIMULÉES étiquetées**, aucun scan réseau réel.
Implémentations futures : mDNS/DNS-SD, SSDP/UPnP, Matter, Bluetooth — limitées aux réseaux autorisés.

### 3.4 Permissions (`core/src/seulios/permissions.py`)

`PermissionChecker.is_allowed(user, device, action, connection_mode)` — RBAC par utilisateur, appareil, catégorie, commande, mode.
Règles : admin = tout ; utilisateur standard = lecture + commandes autorisées ; invité = lecture seule (par défaut).
Appareils critiques (`is_critical=True`) : confirmation requise, IA restreinte (voir `docs/07-architecture-securite.md`).

### 3.5 Journalisation (`core/src/seulios/audit.py`)

Chaque commande importante est enregistrée : date, utilisateur, appareil, action, mode, résultat, erreur éventuelle.
Aucune information sensible (mot de passe, token) n'est journalisée.

## 4. Format de commande (Partie 5.3)

```json
{
  "device_id": "living_room_tv",
  "action": "power_on",
  "connection_mode": "local",
  "requested_by": "main_admin"
}
```

Schéma : `schemas/command.schema.json`. Réponse : `CommandResult` avec état du cycle de vie, horodatage et message.

## 5. Niveaux de compatibilité (Partie 4.4)

| Niveau | Libellé | Signification |
|---|---|---|
| 1 | Détecté | Repéré sur le réseau |
| 2 | Identifié | Informations suffisantes obtenues |
| 3 | Connecté | Associé / authentifié si nécessaire |
| 4 | Partiellement contrôlable | Certaines commandes disponibles |
| 5 | Contrôlable | Commandes supportées accessibles |

L'UI affiche clairement ce niveau. Implémentation : `core/src/seulios/models.py` (`CompatibilityLevel`).
