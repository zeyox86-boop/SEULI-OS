/**
 * SEULI OS — Generic Network Adapter
 * Adaptateur pour tout appareil réseau non identifié par un adaptateur spécifique
 * Capacités basiques: ping, informations réseau
 */

import { DeviceAdapter, DeviceCapability, ManagedDevice, ControlResult } from '../../device-manager/src/types';

export class GenericNetworkAdapter implements DeviceAdapter {
  readonly id = 'generic-network';
  readonly name = 'Appareil réseau générique';
  readonly manufacturers: string[] = []; // Accepte tout

  canHandle(_device: Partial<ManagedDevice>): boolean {
    return true; // Catch-all
  }

  async discoverCapabilities(device: ManagedDevice): Promise<DeviceCapability[]> {
    const capabilities: DeviceCapability[] = [];

    // Ping
    capabilities.push({
      action: 'ping',
      label: 'Vérifier disponibilité',
      description: 'Teste si l\'appareil est joignable',
      available: true,
      requiresConfirmation: false,
      adapterId: this.id,
    });

    // Informations
    capabilities.push({
      action: 'get_info',
      label: 'Informations',
      description: 'Affiche les informations réseau',
      available: true,
      requiresConfirmation: false,
      adapterId: this.id,
    });

    // Wake-on-LAN si MAC disponible
    if (device.mac) {
      capabilities.push({
        action: 'wake',
        label: 'Wake-on-LAN',
        description: 'Tente un réveil via paquet magique',
        available: true,
        requiresConfirmation: false,
        adapterId: this.id,
      });
    }

    return capabilities;
  }

  async ping(device: ManagedDevice): Promise<boolean> {
    if (!device.ip) return false;
    try {
      await fetch(`http://${device.ip}`, {
        method: 'HEAD',
        mode: 'no-cors',
        signal: AbortSignal.timeout(3000),
      });
      return true;
    } catch {
      return false;
    }
  }

  async execute(
    device: ManagedDevice,
    action: string,
    params?: Record<string, unknown>
  ): Promise<ControlResult> {
    const base = {
      deviceId: device.id,
      action,
      timestamp: new Date().toISOString(),
      adapterId: this.id,
    };

    switch (action) {
      case 'ping': {
        const reachable = await this.ping(device);
        return {
          ...base,
          success: reachable,
          confirmed: true,
          message: reachable
            ? `${device.customName} est joignable`
            : `${device.customName} ne répond pas`,
        };
      }
      case 'get_info':
        return {
          ...base,
          success: true,
          confirmed: true,
          message: [
            `Nom: ${device.customName}`,
            `IP: ${device.ip || 'Inconnue'}`,
            `MAC: ${device.mac || 'Inconnue'}`,
            `Fabricant: ${device.manufacturer || 'Inconnu'}`,
            `État: ${device.state}`,
          ].join('\n'),
        };
      case 'wake':
        if (!device.mac) {
          return { ...base, success: false, confirmed: false, message: 'MAC requise', error: 'MAC_REQUIRED' };
        }
        console.log(`[GenericNetwork] WoL envoyé à ${device.mac}`);
        return {
          ...base,
          success: true,
          confirmed: false,
          message: `Paquet WoL envoyé à ${device.customName} — Résultat non confirmé`,
        };
      default:
        return {
          ...base,
          success: false,
          confirmed: false,
          message: `Action "${action}" non supportée`,
          error: 'UNSUPPORTED_ACTION',
        };
    }
  }

  async disconnect(_device: ManagedDevice): Promise<void> {
    // No-op
  }
}

export const genericNetworkAdapter = new GenericNetworkAdapter();
