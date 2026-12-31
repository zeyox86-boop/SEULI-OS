"""SEULI DEVICE MANAGER (Partie 5) — registre central des appareils.

Gère identité, catégorie, nom, emplacement, état, connexion, compatibilité,
permissions, connecteur et historique. Ne parle pas aux protocoles (délègue).
"""

from __future__ import annotations

from .audit import AuditLog
from .command_bus import CommandBus, CommandResult
from .models import ConnectionMode, Device, utcnow
from .permissions import PermissionChecker, User


class DeviceManager:
    def __init__(self, audit_log: AuditLog | None = None) -> None:
        self._devices: dict[str, Device] = {}
        self._audit = audit_log or AuditLog()
        self._bus = CommandBus(self._audit)
        self._permissions = PermissionChecker()
        self._connectors: dict[str, object] = {}
        self._history: dict[str, list[CommandResult]] = {}

    # --- Registre -------------------------------------------------------
    def register_device(self, device: Device) -> Device:
        if device.device_id in self._devices:
            raise ValueError(f"Appareil déjà enregistré : '{device.device_id}'")
        if device.discovered_at is None:
            device.discovered_at = utcnow()
        self._devices[device.device_id] = device
        self._history.setdefault(device.device_id, [])
        return device

    def get_device(self, device_id: str) -> Device:
        try:
            return self._devices[device_id]
        except KeyError:
            raise KeyError(f"Appareil inconnu : '{device_id}'") from None

    def list_devices(self) -> list[Device]:
        return list(self._devices.values())

    def register_connector(self, connector) -> None:
        self._connectors[connector.connector_id] = connector

    # --- Commandes ------------------------------------------------------
    def execute_command(
        self,
        device_id: str,
        action: str,
        user: User,
        connection_mode: ConnectionMode = ConnectionMode.LOCAL,
        confirmed: bool = False,
    ) -> CommandResult:
        device = self.get_device(device_id)
        connector = self._connectors.get(device.connector_id or "")
        if connector is None:
            result = CommandResult(
                command_id="cmd-0000",
                device_id=device_id,
                action=action,
                state=CommandState.FAILED,
                error=f"Aucun connecteur enregistré pour '{device.connector_id}'.",
            )
            self._history.setdefault(device_id, []).append(result)
            return result
        result = self._bus.execute(
            device=device,
            action=action,
            requested_by=user.user_id,
            user=user,
            connection_mode=connection_mode,
            connector=connector,
            permission_checker=self._permissions,
            confirmed=confirmed,
        )
        self._history.setdefault(device_id, []).append(result)
        return result

    def get_history(self, device_id: str) -> list[CommandResult]:
        self.get_device(device_id)  # lève si inconnu
        return list(self._history.get(device_id, []))

    @property
    def audit_log(self) -> AuditLog:
        return self._audit
