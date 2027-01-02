"""Connecteur DÉMONSTRATION — SIMULÉ, aucune compatibilité réelle.

Ce connecteur ne parle à aucun appareil réel. Il sert uniquement à tester
le cycle de vie des commandes (DEVICE MANAGER → connecteur → audit).
Ne jamais le présenter comme un connecteur fonctionnel.
"""

from __future__ import annotations

from ..models import Capability, CompatibilityLevel, Device, DeviceCategory, DiscoveredDevice
from .base import Connector


class DemoTVConnector(Connector):
    connector_id = "demo-tv"

    def get_capabilities(self) -> list[Capability]:
        return [
            Capability(action="power_on", description="Allumer (DÉMO)"),
            Capability(action="power_off", description="Éteindre (DÉMO)"),
            Capability(action="standby", description="Mettre en veille (DÉMO)"),
            Capability(action="get_status", description="État (DÉMO)"),
        ]

    def execute(self, device: Device, action: str) -> dict:
        # Simulation : accusé, exécution et vérification toujours réussis.
        return {
            "received": True,
            "executed": True,
            "verified": True,
            "message": f"[DÉMO] '{action}' simulée sur '{device.device_id}'.",
        }

    def identify(self, discovery: DiscoveredDevice) -> Device | None:
        if not discovery.is_demo:
            return None  # ne prétend jamais identifier un appareil réel
        if "télévision" not in discovery.name.lower():
            return None  # ce connecteur DÉMO ne connaît que la TV fictive
        return Device(
            device_id="demo_living_room_tv",
            name=discovery.name,
            category=__import__("seulios.models", fromlist=["DeviceCategory"]).DeviceCategory.TV,
            connection_type=discovery.connection_type,
            compatibility_level=CompatibilityLevel.CONTROLLABLE,
            is_online=True,
            is_demo=True,
            connector_id=self.connector_id,
            capabilities=self.get_capabilities(),
            services=discovery.services,
            protocols=discovery.protocols,
        )
