/**
 * SEULI OS — Television Adapter
 * Adaptateur pour téléviseurs connectés (Samsung, LG, etc.)
 * Capacités via protocoles standard: DIAL, SSDP, HDMI-CEC (via adaptateur)
 */

import { DeviceAdapter, DeviceCapability, ManagedDevice, ControlResult } from '../../device-manager/src/types';

const TV_MANUFACTURERS = [
  'Samsung', 'LG', 'Sony', 'Panasonic', 'Philips', 'TCL', 'Hisense',
  'Vizio', 'Sharp', 'Toshiba',
];

const TV_SERVICES = [
  '_googlecast._tcp',   // Chromecast
  '_airplay._tcp',      // AirPlay
  '_dial._tcp',         // DIAL (YouTube, Netflix)
  '_webos._tcp',        // LG webOS
  '_samsung._tcp',      // Samsung SmartThings
];

export class TelevisionAdapter implements DeviceAdapter {
  readonly id = 'television';
  readonly name = 'Television';
  readonly manufacturers = TV_MANUFACTURERS;

  canHandle(device: Partial<ManagedDevice>): boolean {
    if (device.deviceType === 'television') return true;
    if (device.manufacturer && TV_MANUFACTURERS.includes(device.manufacturer)) return true;
    if (device.services) {
      return TV_SERVICES.some(s => device.services!.some((ds: string) => ds.includes(s.replace('_','').replace('.tcp',''))));
    }
    return false;
  }

  async discoverCapabilities(device: ManagedDevice): Promise<DeviceCapability[]> {
    const capabilities: DeviceCapability[] = [];

    // Wake-on-LAN
    if (device.mac) {
      capabilities.push({
        action: 'wake',
        label: 'Allumer (WoL)',
        description: 'Réveille la télévision via Wake-on-LAN',
        available: true,
        requiresConfirmation: false,
        adapterId: this.id,
      });
    }

    // Standby
    capabilities.push({
      action: 'standby',
      label: 'Mettre en veille',
      description: 'Met la télévision en veille',
      available: true,
      requiresConfirmation: true,
      adapterId: this.id,
    });

    // Ping
    capabilities.push({
      action: 'ping',
      label: 'Vérifier disponibilité',
      description: 'Teste si la TV est joignable',
      available: true,
      requiresConfirmation: false,
      adapterId: this.id,
    });

    // Info
    capabilities.push({
      action: 'get_info',
      label: 'Informations',
      description: 'Informations sur la télévision',
      available: true,
      requiresConfirmation: false,
      adapterId: this.id,
    });

    return capabilities;
  }

  async ping(device: ManagedDevice): Promise<boolean> {
    if (!device.ip) return false;
    try {
      await fetch(`http://${device.ip}`, { method: 'HEAD', mode: 'no-cors', signal: AbortSignal.timeout(3000) });
      return true;
    } catch { return false; }
  }

  async execute(device: ManagedDevice, action: string, params?: Record<string, unknown>): Promise<ControlResult> {
    const base = { deviceId: device.id, action, timestamp: new Date().toISOString(), adapterId: this.id };

    switch (action) {
      case 'wake':
        if (!device.mac) return { ...base, success: false, confirmed: false, message: 'MAC requise', error: 'MAC_REQUIRED' };
        console.log(`[Television] WoL à ${device.mac}`);
        return { ...base, success: true, confirmed: false, message: `WoL envoyé à ${device.customName}`, details: { requiresCompanion: true } };
      case 'standby':
        console.log(`[Television] Standby ${device.customName}`);
        return { ...base, success: true, confirmed: false, message: `Veille envoyée à ${device.customName} — Résultat non confirmé`, details: { requiresCompanion: true } };
      case 'ping': {
        const ok = await this.ping(device);
        return { ...base, success: ok, confirmed: true, message: ok ? `${device.customName} joignable` : `${device.customName} injoignable` };
      }
      case 'get_info':
        return { ...base, success: true, confirmed: true, message: `TV: ${device.customName}\nIP: ${device.ip}\nFabricant: ${device.manufacturer || 'Inconnu'}` };
      default:
        return { ...base, success: false, confirmed: false, message: `Action "${action}" non supportée`, error: 'UNSUPPORTED_ACTION' };
    }
  }

  async disconnect(_device: ManagedDevice): Promise<void> {}
}

export const televisionAdapter = new TelevisionAdapter();
