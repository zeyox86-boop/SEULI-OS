"""Journalisation (Partie 13.3).

Chaque commande importante : date, utilisateur, appareil, action, mode, résultat, erreur.
Aucune information sensible (mot de passe, token) n'est journalisée.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from .models import utcnow


@dataclass
class AuditEntry:
    timestamp: str
    user_id: str
    device_id: str
    action: str
    connection_mode: str
    result: str
    error: str | None = None


class AuditLog:
    def __init__(self) -> None:
        self._entries: list[AuditEntry] = []

    def record(
        self,
        user_id: str,
        device_id: str,
        action: str,
        connection_mode: str,
        result: str,
        error: str | None = None,
    ) -> AuditEntry:
        entry = AuditEntry(
            timestamp=utcnow().isoformat(),
            user_id=user_id,
            device_id=device_id,
            action=action,
            connection_mode=connection_mode,
            result=result,
            error=error,
        )
        self._entries.append(entry)
        return entry

    @property
    def entries(self) -> list[AuditEntry]:
        return list(self._entries)

    def for_device(self, device_id: str) -> list[AuditEntry]:
        return [e for e in self._entries if e.device_id == device_id]
