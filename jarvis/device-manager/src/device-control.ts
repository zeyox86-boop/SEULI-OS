/**
 * SEULI OS — Device Control (RÉEL)
 * Dispatcher de contrôle qui utilise les VRAIS adaptateurs
 * Aucune simulation — chaque action appelle un adaptateur réel
 */

import { ManagedDevice, ControlResult, DeviceCapability } from './types';
import { adapterRegistry } from './adapter-interface';
import { deviceRegistry } from './device-registry';

export class DeviceControl {
  /**
   * Vérifie si une action est disponible sur un appareil
   */
  isActionAvailable(deviceId: string, action: string): boolean {
    const device = deviceRegistry.get(deviceId);
    if (!device) return false;
    if (!device.permissions.controlAllowed) return false;
    
    return device.capabilities.some(cap => cap.action === action && cap.available);
  }

  /**
   * Obtient les capacités disponibles d'un appareil
   */
  getAvailableCapabilities(deviceId: string): DeviceCapability[] {
    const device = deviceRegistry.get(deviceId);
    if (!device) return [];
    
    return device.capabilities.filter(cap => cap.available);
  }

  /**
   * Exécute une action sur un appareil via son adaptateur
   * Vérifications:
   * 1. L'appareil existe
   * 2. L'appareil est autorisé
   * 3. L'adaptateur existe
   * 4. La capacité est disponible
   * 5. L'appareil est joignable (si requis)
   */
  async execute(
    deviceId: string,
    action: string,
    params?: Record<string, unknown>
  ): Promise<ControlResult> {
    const resultBase = {
      deviceId,
      action,
      timestamp: new Date().toISOString(),
    };

    // 1. Vérifier l'appareil
    const device = deviceRegistry.get(deviceId);
    if (!device) {
      return {
        ...resultBase,
        success: false,
        confirmed: false,
        message: `Appareil "${deviceId}" introuvable`,
        error: 'DEVICE_NOT_FOUND',
        adapterId: 'unknown',
      };
    }

    // 2. Vérifier les permissions
    if (!device.permissions.controlAllowed) {
      return {
        ...resultBase,
        success: false,
        confirmed: false,
        message: `Contrôle non autorisé pour "${device.customName}"`,
        error: 'NOT_AUTHORIZED',
        adapterId: device.adapterId,
      };
    }

    // 3. Vérifier la capacité
    const capability = device.capabilities.find(
      cap => cap.action === action && cap.available
    );
    if (!capability) {
      return {
        ...resultBase,
        success: false,
        confirmed: false,
        message: `Fonction "${action}" non prise en charge par ${device.customName}`,
        error: 'CAPABILITY_NOT_AVAILABLE',
        adapterId: device.adapterId,
      };
    }

    // 4. Trouver l'adaptateur
    const adapter = adapterRegistry.get(device.adapterId);
    if (!adapter) {
      return {
        ...resultBase,
        success: false,
        confirmed: false,
        message: `Adaptateur "${device.adapterId}" indisponible`,
        error: 'ADAPTER_UNAVAILABLE',
        adapterId: device.adapterId,
      };
    }

    // 5. Exécuter via l'adaptateur
    try {
      const result = await adapter.execute(device, action, params);
      
      // Mettre à jour lastSeen
      deviceRegistry.update(deviceId, { lastSeen: new Date().toISOString() });
      
      return result;
    } catch (error) {
      return {
        ...resultBase,
        success: false,
        confirmed: false,
        message: `Erreur lors de "${action}" sur ${device.customName}: ${error}`,
        error: 'EXECUTION_FAILED',
        adapterId: device.adapterId,
      };
    }
  }

  /**
   * Actions de contrôle standards
   */
  async powerOn(deviceId: string): Promise<ControlResult> {
    return this.execute(deviceId, 'power_on');
  }

  async powerOff(deviceId: string): Promise<ControlResult> {
    return this.execute(deviceId, 'power_off');
  }

  async standby(deviceId: string): Promise<ControlResult> {
    return this.execute(deviceId, 'standby');
  }

  async wake(deviceId: string): Promise<ControlResult> {
    return this.execute(deviceId, 'wake');
  }

  async restart(deviceId: string): Promise<ControlResult> {
    return this.execute(deviceId, 'restart');
  }

  async getStatus(deviceId: string): Promise<ControlResult> {
    return this.execute(deviceId, 'get_status');
  }

  async getInfo(deviceId: string): Promise<ControlResult> {
    return this.execute(deviceId, 'get_info');
  }

  /**
   * Vérifie si un appareil est joignable
   */
  async ping(deviceId: string): Promise<boolean> {
    const device = deviceRegistry.get(deviceId);
    if (!device) return false;
    
    const adapter = adapterRegistry.get(device.adapterId);
    if (!adapter) return false;
    
    return adapter.ping(device);
  }

  /**
   * Re-découvre les capacités d'un appareil
   */
  async rediscoverCapabilities(deviceId: string): Promise<DeviceCapability[]> {
    const device = deviceRegistry.get(deviceId);
    if (!device) return [];
    
    const adapter = adapterRegistry.get(device.adapterId);
    if (!adapter) return [];
    
    const capabilities = await adapter.discoverCapabilities(device);
    deviceRegistry.update(deviceId, { capabilities });
    return capabilities;
  }
}

export const deviceControl = new DeviceControl();
