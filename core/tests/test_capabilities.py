"""Tests unitaires — validation des capacités."""

import pytest

from seulios.capabilities import CapabilityError, validate_command
from seulios.models import Capability, Device, DeviceCategory


def make_tv() -> Device:
    return Device(
        device_id="tv1",
        name="TV test",
        category=DeviceCategory.TV,
        capabilities=[Capability(action="power_on"), Capability(action="get_status")],
    )


def test_capability_presente_est_valide():
    validate_command(make_tv(), "power_on")  # ne lève pas


def test_capability_absente_est_rejetee():
    with pytest.raises(CapabilityError):
        validate_command(make_tv(), "volume_up")


def test_appareil_sans_capacite_rejette_tout():
    tv = Device(device_id="tv2", name="TV vide", category=DeviceCategory.TV)
    with pytest.raises(CapabilityError):
        validate_command(tv, "power_on")
