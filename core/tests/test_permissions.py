"""Tests unitaires — permissions RBAC."""

from seulios.models import ConnectionMode, Device, DeviceCategory
from seulios.permissions import PermissionChecker, Role, User


def tv() -> Device:
    return Device(device_id="tv1", name="TV", category=DeviceCategory.TV)


def test_admin_tout_pouvoir():
    pc = PermissionChecker()
    admin = User(user_id="a", display_name="A", role=Role.ADMIN)
    assert pc.is_allowed(admin, tv(), "power_on", ConnectionMode.LOCAL)
    assert pc.is_allowed(admin, tv(), "power_on", ConnectionMode.REMOTE)


def test_invite_lecture_seule():
    pc = PermissionChecker()
    guest = User(user_id="g", display_name="G", role=Role.GUEST)
    assert not pc.is_allowed(guest, tv(), "power_on", ConnectionMode.LOCAL)


def test_user_remote_sans_autorisation_refuse():
    pc = PermissionChecker()
    user = User(user_id="u", display_name="U", role=Role.USER, allowed_remote=False)
    assert pc.is_allowed(user, tv(), "power_on", ConnectionMode.LOCAL)
    assert not pc.is_allowed(user, tv(), "power_on", ConnectionMode.REMOTE)


def test_user_limite_a_certains_appareils():
    pc = PermissionChecker()
    user = User(user_id="u", display_name="U", role=Role.USER, allowed_device_ids={"tv1"})
    assert pc.is_allowed(user, tv(), "power_on", ConnectionMode.LOCAL)
    other = Device(device_id="tv2", name="TV2", category=DeviceCategory.TV)
    assert not pc.is_allowed(user, other, "power_on", ConnectionMode.LOCAL)
