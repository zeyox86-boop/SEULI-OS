// SEULI OS JARVIS — Contrôle des appareils

import { Device, DeviceAction, DeviceStatus, JarvisResponse } from './types';
import { DeviceCatalog } from './device-catalog';

export class DeviceControl {
  constructor(private catalog: DeviceCatalog) {}

  // Exécuter une action sur un appareil
  async executeAction(
    deviceId: string,
    action: DeviceAction
  ): Promise<JarvisResponse> {
    const device = this.catalog.getDevice(deviceId);

    if (!device) {
      return {
        text: `Appareil ${deviceId} introuvable`,
        success: false,
        error: 'DEVICE_NOT_FOUND',
      };
    }

    if (!device.authorized) {
      return {
        text: `Appareil ${device.name} non autorisé`,
        success: false,
        error: 'NOT_AUTHORIZED',
      };
    }

    try {
      switch (action.type) {
        case 'power':
          return await this.handlePowerAction(device, action);
        case 'control':
          return await this.handleControlAction(device, action);
        case 'info':
          return this.handleInfoAction(device);
        default:
          return {
            text: `Action ${action.name} non supportée`,
            success: false,
            error: 'UNSUPPORTED_ACTION',
          };
      }
    } catch (error) {
      return {
        text: `Erreur lors de l'exécution: ${error}`,
        success: false,
        error: 'EXECUTION_ERROR',
      };
    }
  }

  // Gestion des actions d'alimentation
  private async handlePowerAction(
    device: Device,
    action: DeviceAction
  ): Promise<JarvisResponse> {
    const actionName = action.name.toLowerCase();

    // Vérifier que l'appareil a la capacité
    if (actionName === 'wake' && !device.capabilities.wake) {
      return {
        text: `${device.name} ne supporte pas le réveil à distance`,
        success: false,
        error: 'CAPABILITY_NOT_SUPPORTED',
      };
    }

    if (actionName === 'shutdown' && !device.capabilities.shutdown) {
      return {
        text: `${device.name} ne supporte pas l'arrêt à distance`,
        success: false,
        error: 'CAPABILITY_NOT_SUPPORTED',
      };
    }

    if (actionName === 'standby' && !device.capabilities.standby) {
      return {
        text: `${device.name} ne supporte pas la mise en veille`,
        success: false,
        error: 'CAPABILITY_NOT_SUPPORTED',
      };
    }

    // TODO: Implémenter les appels réels aux adaptateurs
    // Pour l'instant, simulation avec vérification

    let newStatus: DeviceStatus;
    let responseText: string;

    switch (actionName) {
      case 'wake':
      case 'turn_on':
        newStatus = 'on';
        responseText = `${device.name} allumé`;
        break;
      case 'shutdown':
      case 'turn_off':
        newStatus = 'off';
        responseText = `${device.name} éteint`;
        break;
      case 'standby':
        newStatus = 'standby';
        responseText = `${device.name} en veille`;
        break;
      case 'restart':
        newStatus = 'booting';
        responseText = `${device.name} en cours de redémarrage`;
        break;
      default:
        return {
          text: `Action d'alimentation inconnue: ${actionName}`,
          success: false,
          error: 'UNKNOWN_POWER_ACTION',
        };
    }

    // Mettre à jour le statut
    this.catalog.updateDevice(device.id, {
      status: newStatus,
      lastSeen: new Date().toISOString(),
    });

    return {
      text: responseText,
      action,
      success: true,
    };
  }

  // Gestion des actions de contrôle
  private async handleControlAction(
    device: Device,
    action: DeviceAction
  ): Promise<JarvisResponse> {
    const actionName = action.name.toLowerCase();

    // Vérifier les capacités
    if (actionName === 'volume' && !device.capabilities.volume) {
      return {
        text: `${device.name} ne supporte pas le contrôle du volume`,
        success: false,
        error: 'CAPABILITY_NOT_SUPPORTED',
      };
    }

    if (actionName === 'brightness' && !device.capabilities.brightness) {
      return {
        text: `${device.name} ne supporte pas le contrôle de la luminosité`,
        success: false,
        error: 'CAPABILITY_NOT_SUPPORTED',
      };
    }

    // TODO: Implémenter les appels réels aux adaptateurs

    return {
      text: `Contrôle ${actionName} exécuté sur ${device.name}`,
      action,
      success: true,
    };
  }

  // Gestion des actions d'information
  private handleInfoAction(device: Device): JarvisResponse {
    const info = [
      `Nom: ${device.name}`,
      `Fabricant: ${device.manufacturer}`,
      `Modèle: ${device.model}`,
      `Catégorie: ${device.category}`,
      `Statut: ${device.status}`,
      `Connexion: ${device.connection}`,
      `Capacités: ${Object.keys(device.capabilities)
        .filter((k) => device.capabilities[k as keyof typeof device.capabilities])
        .join(', ')}`,
    ].join('\n');

    return {
      text: info,
      success: true,
    };
  }

  // Allumer un appareil
  async turnOn(deviceId: string): Promise<JarvisResponse> {
    return this.executeAction(deviceId, {
      id: 'turn_on',
      name: 'turn_on',
      type: 'power',
    });
  }

  // Éteindre un appareil
  async turnOff(deviceId: string): Promise<JarvisResponse> {
    return this.executeAction(deviceId, {
      id: 'turn_off',
      name: 'turn_off',
      type: 'power',
    });
  }

  // Mettre en veille
  async standby(deviceId: string): Promise<JarvisResponse> {
    return this.executeAction(deviceId, {
      id: 'standby',
      name: 'standby',
      type: 'power',
    });
  }

  // Réveiller
  async wake(deviceId: string): Promise<JarvisResponse> {
    return this.executeAction(deviceId, {
      id: 'wake',
      name: 'wake',
      type: 'power',
    });
  }

  // Redémarrer
  async restart(deviceId: string): Promise<JarvisResponse> {
    return this.executeAction(deviceId, {
      id: 'restart',
      name: 'restart',
      type: 'power',
    });
  }

  // Obtenir les informations
  async getInfo(deviceId: string): Promise<JarvisResponse> {
    return this.executeAction(deviceId, {
      id: 'info',
      name: 'info',
      type: 'info',
    });
  }

  // Éteindre tous les appareils
  async turnOffAll(): Promise<JarvisResponse> {
    const devices = this.catalog.getAuthorizedDevices();
    const results: string[] = [];

    for (const device of devices) {
      if (device.status === 'on' && device.capabilities.shutdown) {
        const result = await this.turnOff(device.id);
        results.push(result.text);
      }
    }

    return {
      text: results.length > 0 ? results.join('; ') : 'Aucun appareil à éteindre',
      success: true,
    };
  }

  // Allumer tous les appareils d'une pièce
  async turnOnRoom(roomId: string): Promise<JarvisResponse> {
    const devices = this.catalog.getDevicesByRoom(roomId);
    const results: string[] = [];

    for (const device of devices) {
      if (device.status !== 'on' && device.capabilities.wake) {
        const result = await this.turnOn(device.id);
        results.push(result.text);
      }
    }

    return {
      text: results.length > 0 ? results.join('; ') : 'Aucun appareil à allumer',
      success: true,
    };
  }

  // Éteindre tous les appareils d'une pièce
  async turnOffRoom(roomId: string): Promise<JarvisResponse> {
    const devices = this.catalog.getDevicesByRoom(roomId);
    const results: string[] = [];

    for (const device of devices) {
      if (device.status === 'on' && device.capabilities.shutdown) {
        const result = await this.turnOff(device.id);
        results.push(result.text);
      }
    }

    return {
      text: results.length > 0 ? results.join('; ') : 'Aucun appareil à éteindre',
      success: true,
    };
  }
}
