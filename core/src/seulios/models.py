"""Modèles de données SEULI OS (voir docs/05-modele-donnees-appareils.md).

Règle d'honnêteté : les champs inconnus restent None, jamais inventés.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum


class DeviceCategory(str, Enum):
    TV = "tv"
    CONSOLE = "console"
    COMPUTER = "computer"
    PHONE = "phone"
    TABLET = "tablet"
    LIGHT = "light"
    SPEAKER = "speaker"
    APPLIANCE = "appliance"
    SENSOR = "sensor"
    ROBOT = "robot"
    VEHICLE = "vehicle"
    OTHER = "other"


class ConnectionType(str, Enum):
    WIFI = "wifi"
    ETHERNET = "ethernet"
    BLUETOOTH = "bluetooth"
    MATTER = "matter"
    HDMI_CEC = "hdmi_cec"
    API = "api"
    UNKNOWN = "unknown"


class ConnectionMode(str, Enum):
    LOCAL = "local"
    REMOTE = "remote"


class CompatibilityLevel(int, Enum):
    """Niveaux de compatibilité (Partie 4.4)."""

    DETECTED = 1
    IDENTIFIED = 2
    CONNECTED = 3
    PARTIALLY_CONTROLLABLE = 4
    CONTROLLABLE = 5


@dataclass
class Capability:
    """Une capacité réellement disponible, déclarée par le connecteur."""

    action: str
    description: str = ""
    parameters: dict = field(default_factory=dict)
    requires_confirmation: bool = False

    @property
    def available(self) -> bool:
        return True  # une capacité listée est disponible par définition


@dataclass
class Device:
    device_id: str
    name: str
    category: DeviceCategory
    connection_type: ConnectionType = ConnectionType.UNKNOWN
    compatibility_level: CompatibilityLevel = CompatibilityLevel.DETECTED
    is_online: bool = False
    is_critical: bool = False
    is_demo: bool = False
    brand: str | None = None
    model: str | None = None
    manufacturer: str | None = None
    location: str | None = None
    address: str | None = None
    connector_id: str | None = None
    capabilities: list[Capability] = field(default_factory=list)
    services: list[str] = field(default_factory=list)
    protocols: list[str] = field(default_factory=list)
    discovered_at: datetime | None = None

    def __post_init__(self) -> None:
        if not self.device_id:
            raise ValueError("device_id est obligatoire")
        if not self.name:
            raise ValueError("name est obligatoire")

    def get_capability(self, action: str) -> Capability | None:
        for cap in self.capabilities:
            if cap.action == action:
                return cap
        return None

    def has_capability(self, action: str) -> bool:
        return self.get_capability(action) is not None

    def to_dict(self) -> dict:
        return {
            "device_id": self.device_id,
            "name": self.name,
            "category": self.category.value,
            "connection_type": self.connection_type.value,
            "compatibility_level": int(self.compatibility_level),
            "is_online": self.is_online,
            "is_critical": self.is_critical,
            "is_demo": self.is_demo,
            "brand": self.brand,
            "model": self.model,
            "manufacturer": self.manufacturer,
            "location": self.location,
            "connector_id": self.connector_id,
            "capabilities": [
                {
                    "action": c.action,
                    "available": True,
                    "description": c.description,
                    "parameters": c.parameters,
                    "requires_confirmation": c.requires_confirmation,
                }
                for c in self.capabilities
            ],
            "services": list(self.services),
            "protocols": list(self.protocols),
            "discovered_at": self.discovered_at.isoformat() if self.discovered_at else None,
        }


@dataclass
class DiscoveredDevice:
    """Résultat brut d'une découverte (avant inscription au registre)."""

    name: str
    connection_type: ConnectionType = ConnectionType.UNKNOWN
    address: str | None = None
    brand: str | None = None
    model: str | None = None
    services: list[str] = field(default_factory=list)
    protocols: list[str] = field(default_factory=list)
    is_demo: bool = False


def utcnow() -> datetime:
    return datetime.now(timezone.utc)
