"""Démonstration Phase 0 — SIMULÉE, étiquetée DÉMO.

Exécution : PYTHONPATH=src python3 examples/demo.py
Aucun appareil réel, aucun réseau. Sert uniquement à valider le cycle de vie.
"""

from seulios.connectors.demo_tv import DemoTVConnector
from seulios.device_manager import DeviceManager
from seulios.discovery import SimulatedDiscoveryService
from seulios.models import DiscoveredDevice
from seulios.permissions import Role, User

print("=== SEULI OS — Prototype CORE Phase 0 (DÉMO / SIMULÉ) ===")

# 1. Découverte simulée.
discovery = SimulatedDiscoveryService()
found = discovery.scan()
print(f"\n[Découverte simulée] {len(found)} appareil(s) fictif(s) détecté(s) :")
for d in found:
    print(f"  - {d.name} (is_demo={d.is_demo})")

# 2. Identification + inscription.
dm = DeviceManager()
connector = DemoTVConnector()
dm.register_connector(connector)
admin = User(user_id="main_admin", display_name="Administrateur", role=Role.ADMIN)

for d in found:
    device = connector.identify(d)
    if device is not None:
        dm.register_device(device)
        print(f"\n[Registre] '{device.device_id}' inscrit — compatibilité niveau {int(device.compatibility_level)}")
        print(f"  Capacités : {', '.join(c.action for c in device.capabilities)}")

# 3. Commandes.
for action in ["power_on", "get_status", "volume_up"]:
    result = dm.execute_command("demo_living_room_tv", action, admin)
    print(f"\n[Commande] {action} → état={result.state.value} | {result.message or result.error}")

# 4. Historique + audit.
print(f"\n[Historique] {len(dm.get_history('demo_living_room_tv'))} commande(s)")
print(f"[Audit] {len(dm.audit_log.entries)} entrée(s) journalisée(s)")

print("\n=== Fin de la démonstration (aucun appareil réel concerné) ===")
