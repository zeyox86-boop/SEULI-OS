"""Validation des capacités (Partie 5.2–5.3).

Une commande n'est valide que si la capacité est déclarée par le connecteur.
"""

from __future__ import annotations

from .models import Device


class CapabilityError(ValueError):
    """Levée quand une commande n'est pas supportée par l'appareil."""


def validate_command(device: Device, action: str) -> None:
    """Lève CapabilityError si l'action n'est pas dans les capacités de l'appareil."""
    if not device.has_capability(action):
        supported = ", ".join(c.action for c in device.capabilities) or "aucune"
        raise CapabilityError(
            f"Commande '{action}' non supportée par '{device.device_id}'. "
            f"Capacités disponibles : {supported}."
        )
