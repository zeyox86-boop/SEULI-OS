"""Bus de commandes — cycle de vie complet (Partie 5.4).

PREPARED → AUTHORIZED → SENT → RECEIVED → EXECUTED → VERIFIED
                                        ↘ UNKNOWN / FAILED

Ne jamais confondre l'envoi d'une commande avec la réussite de son exécution.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum

from .models import ConnectionMode, utcnow


class CommandState(str, Enum):
    PREPARED = "prepared"
    AUTHORIZED = "authorized"
    SENT = "sent"
    RECEIVED = "received"
    EXECUTED = "executed"
    VERIFIED = "verified"
    UNKNOWN = "unknown"
    FAILED = "failed"
    REJECTED = "rejected"  # capacité absente ou permission refusée


@dataclass
class CommandResult:
    command_id: str
    device_id: str
    action: str
    state: CommandState = CommandState.PREPARED
    timestamp: str = field(default_factory=lambda: utcnow().isoformat())
    message: str = ""
    error: str | None = None
    history: list[CommandState] = field(default_factory=list)

    def transition(self, state: CommandState) -> None:
        self.state = state
        self.history.append(state)


class CommandBus:
    """Exécute une commande via un connecteur, avec validation + permission + audit."""

    def __init__(self, audit_log) -> None:
        self._audit = audit_log
        self._counter = 0

    def _next_id(self) -> str:
        self._counter += 1
        return f"cmd-{self._counter:04d}"

    def execute(
        self,
        *,
        device,
        action: str,
        requested_by: str,
        user,
        connection_mode: ConnectionMode,
        connector,
        permission_checker,
        confirmed: bool = False,
    ) -> CommandResult:
        result = CommandResult(
            command_id=self._next_id(),
            device_id=device.device_id,
            action=action,
        )
        result.transition(CommandState.PREPARED)

        # 1. Validation de la capacité.
        from .capabilities import CapabilityError, validate_command

        try:
            validate_command(device, action)
        except CapabilityError as exc:
            result.transition(CommandState.REJECTED)
            result.error = str(exc)
            self._audit.record(requested_by, device.device_id, action,
                               connection_mode.value, "rejected", str(exc))
            return result

        # 2. Vérification des permissions.
        if not permission_checker.is_allowed(user, device, action, connection_mode):
            result.transition(CommandState.REJECTED)
            result.error = f"Permission refusée pour '{requested_by}' sur '{device.device_id}'."
            self._audit.record(requested_by, device.device_id, action,
                               connection_mode.value, "rejected", result.error)
            return result

        # 3. Confirmation requise (capacité sensible ou appareil critique).
        cap = device.get_capability(action)
        needs_confirm = (cap is not None and cap.requires_confirmation) or device.is_critical
        if needs_confirm and not confirmed:
            result.transition(CommandState.REJECTED)
            result.error = "Confirmation requise (action sensible ou appareil critique)."
            self._audit.record(requested_by, device.device_id, action,
                               connection_mode.value, "rejected", result.error)
            return result

        result.transition(CommandState.AUTHORIZED)

        # 4. Envoi au connecteur.
        result.transition(CommandState.SENT)
        try:
            outcome = connector.execute(device, action)
        except Exception as exc:  # le connecteur ne doit jamais planter le bus
            result.transition(CommandState.FAILED)
            result.error = f"Erreur du connecteur : {exc}"
            self._audit.record(requested_by, device.device_id, action,
                               connection_mode.value, "failed", result.error)
            return result

        # 5. Interprétation du résultat du connecteur.
        # Convention connecteur : dict {"received": bool, "executed": bool, "verified": bool, "message": str}
        if outcome.get("received"):
            result.transition(CommandState.RECEIVED)
        if outcome.get("executed"):
            result.transition(CommandState.EXECUTED)
        if outcome.get("verified"):
            result.transition(CommandState.VERIFIED)
            result.message = outcome.get("message", "Exécutée et vérifiée.")
        elif outcome.get("executed"):
            result.transition(CommandState.UNKNOWN)
            result.message = outcome.get("message", "Exécutée, résultat non vérifiable.")
        else:
            result.transition(CommandState.FAILED)
            result.error = outcome.get("message", "Échec d'exécution.")
        self._audit.record(
            requested_by, device.device_id, action, connection_mode.value,
            result.state.value, result.error,
        )
        return result
