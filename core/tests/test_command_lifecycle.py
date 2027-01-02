"""Tests d'intégration — cycle de vie des commandes (DEVICE MANAGER → connecteur DEMO)."""

from seulios.command_bus import CommandState
from seulios.connectors.demo_tv import DemoTVConnector
from seulios.device_manager import DeviceManager
from seulios.models import ConnectionMode, DiscoveredDevice
from seulios.permissions import Role, User


def setup_manager():
    dm = DeviceManager()
    connector = DemoTVConnector()
    dm.register_connector(connector)
    device = connector.identify(DiscoveredDevice(name="Télévision du salon (DÉMO)", is_demo=True))
    dm.register_device(device)
    admin = User(user_id="main_admin", display_name="Admin", role=Role.ADMIN)
    return dm, admin


def test_commande_valide_jusqua_verifiee():
    dm, admin = setup_manager()
    result = dm.execute_command("demo_living_room_tv", "power_on", admin)
    assert result.state == CommandState.VERIFIED
    assert CommandState.PREPARED in result.history
    assert CommandState.AUTHORIZED in result.history
    assert CommandState.SENT in result.history


def test_commande_non_supportee_rejetee():
    dm, admin = setup_manager()
    result = dm.execute_command("demo_living_room_tv", "volume_up", admin)
    assert result.state == CommandState.REJECTED
    assert result.error is not None


def test_invite_ne_peut_pas_commander():
    dm, _ = setup_manager()
    guest = User(user_id="g", display_name="Invité", role=Role.GUEST)
    result = dm.execute_command("demo_living_room_tv", "power_on", guest)
    assert result.state == CommandState.REJECTED


def test_historique_et_audit():
    dm, admin = setup_manager()
    dm.execute_command("demo_living_room_tv", "power_on", admin)
    assert len(dm.get_history("demo_living_room_tv")) == 1
    assert len(dm.audit_log.entries) == 1
    assert dm.audit_log.entries[0].user_id == "main_admin"


def test_mode_remote_refuse_sans_autorisation():
    dm, _ = setup_manager()
    user = User(user_id="u", display_name="U", role=Role.USER, allowed_remote=False)
    result = dm.execute_command(
        "demo_living_room_tv", "power_on", user, connection_mode=ConnectionMode.REMOTE
    )
    assert result.state == CommandState.REJECTED
