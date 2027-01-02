"""Interface abstraite d'un connecteur (Partie 4.5).

Un connecteur déclare ses capacités réelles et exécute les commandes.
Il ne connaît ni l'UI, ni DEVICE MANAGER, ni les autres connecteurs.
"""

from __future__ import annotations

from abc import ABC, abstractmethod

from ..models import Capability, Device, DiscoveredDevice


class Connector(ABC):
    connector_id: str = "base"

    @abstractmethod
    def get_capabilities(self) -> list[Capability]:
        """Capacités réellement supportées par ce connecteur."""

    @abstractmethod
    def execute(self, device: Device, action: str) -> dict:
        """Exécute une commande.

        Retour attendu : {"received": bool, "executed": bool, "verified": bool, "message": str}
        """

    @abstractmethod
    def identify(self, discovery: DiscoveredDevice) -> Device | None:
        """Identifie un appareil découvert, ou None si non pris en charge."""
