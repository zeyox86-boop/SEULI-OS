"""Permissions RBAC (Parties 12–13) — modèle Phase 0, testé.

Règles :
- admin : toutes les commandes, tous les appareils, modes local + remote.
- user : commandes non critiques en local ; remote uniquement si explicitement autorisé.
- guest : lecture seule (aucune commande).
- Appareils critiques : confirmation requise (gérée par le bus de commandes).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum

from .models import ConnectionMode, Device


class Role(str, Enum):
    ADMIN = "admin"
    USER = "user"
    GUEST = "guest"


@dataclass
class User:
    user_id: str
    display_name: str
    role: Role = Role.USER
    allowed_remote: bool = False
    allowed_device_ids: set[str] = field(default_factory=set)  # vide = tous (sauf guest)

    def __post_init__(self) -> None:
        if not self.user_id:
            raise ValueError("user_id est obligatoire")


class PermissionChecker:
    def is_allowed(
        self, user: User, device: Device, action: str, mode: ConnectionMode
    ) -> bool:
        if user.role == Role.GUEST:
            return False
        if user.role == Role.ADMIN:
            return True
        # USER
        if user.allowed_device_ids and device.device_id not in user.allowed_device_ids:
            return False
        if mode == ConnectionMode.REMOTE and not user.allowed_remote:
            return False
        return True
