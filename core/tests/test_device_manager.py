"""Tests unitaires — registre DEVICE MANAGER."""

import pytest

from seulios.device_manager import DeviceManager
from seulios.models import Device, DeviceCategory


def test_inscription_et_lecture():
    dm = DeviceManager()
    dm.register_device(Device(device_id="a", name="A", category=DeviceCategory.TV))
    assert dm.get_device("a").name == "A"
    assert len(dm.list_devices()) == 1


def test_doublon_rejete():
    dm = DeviceManager()
    dm.register_device(Device(device_id="a", name="A", category=DeviceCategory.TV))
    with pytest.raises(ValueError):
        dm.register_device(Device(device_id="a", name="B", category=DeviceCategory.TV))


def test_appareil_inconnu_leve():
    dm = DeviceManager()
    with pytest.raises(KeyError):
        dm.get_device("inconnu")


def test_champs_inconnus_restent_none():
    dm = DeviceManager()
    d = dm.register_device(Device(device_id="a", name="A", category=DeviceCategory.TV))
    assert d.brand is None and d.model is None  # jamais inventés
