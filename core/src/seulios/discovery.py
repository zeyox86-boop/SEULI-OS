"""Découverte réseau (Partie 4.2).

Phase 0 : service SIMULÉ uniquement — aucune recherche réseau réelle.
Les résultats sont étiquetés is_demo=True et ne correspondent à aucun appareil réel.
Implémentations futures : mDNS/DNS-SD, SSDP/UPnP, Matter, Bluetooth (réseaux autorisés uniquement).
"""

from __future__ import annotations

from abc import ABC, abstractmethod

from .models import ConnectionType, DiscoveredDevice


class DiscoveryService(ABC):
    @abstractmethod
    def scan(self, network_scope: str = "local") -> list[DiscoveredDevice]:
        ...


class SimulatedDiscoveryService(DiscoveryService):
    """Retourne des appareils FICTIFS étiquetés DÉMO. Ne scanne rien."""

    def scan(self, network_scope: str = "local") -> list[DiscoveredDevice]:
        return [
            DiscoveredDevice(
                name="Télévision du salon (DÉMO)",
                connection_type=ConnectionType.WIFI,
                address=None,
                services=["_http._tcp"],
                protocols=["demo-protocol"],
                is_demo=True,
            ),
            DiscoveredDevice(
                name="Enceinte du bureau (DÉMO)",
                connection_type=ConnectionType.BLUETOOTH,
                address=None,
                services=[],
                protocols=["demo-protocol"],
                is_demo=True,
            ),
        ]
