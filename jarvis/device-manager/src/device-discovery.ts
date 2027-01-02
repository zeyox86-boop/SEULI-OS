/**
 * SEULI OS — Device Discovery
 * Orchestre la découverte réseau et l'identification des appareils
 */

import { DiscoveredNetworkDevice, ManagedDevice, DeviceCategory, ScanResult } from './types';
import { deviceRegistry } from './device-registry';
import { adapterRegistry } from './adapter-interface';

/**
 * Préfixes MAC connus par fabricant
 */
const MAC_VENDOR_PREFIXES: Record<string, string> = {
  '00:1D:D1': 'Sony Interactive Entertainment',
  '78:C8:81': 'Sony Interactive Entertainment',
  '3C:6A:A7': 'Sony Interactive Entertainment',
  'F0:BF:97': 'Sony Interactive Entertainment',
  '00:D9:D1': 'Sony Interactive Entertainment',
  '7C:2F:DB': 'Sony Interactive Entertainment',
  'D8:28:C9': 'Sony Interactive Entertainment',
  '00:1A:2D': 'Nintendo',
  'DC:68:EB': 'Nintendo',
  '84:DD:20': 'Microsoft',
  'C8:3F:26': 'Microsoft',
  'AC:BC:32': 'Apple',
  '3C:06:90': 'Apple',
  '48:51:B7': 'Intel',
  'F0:18:98': 'LG Electronics',
  '00:17:C8': 'Samsung',
  '08:66:98': 'Samsung',
  '00:04:20': 'Samsung',
  'D8:50:E6': 'ASUSTek',
  'B0:6E:BF': 'ASUSTek',
  '00:1E:8C': 'ASUSTek',
  '00:1C:BF': 'TP-Link',
  '50:C7:BF': 'TP-Link',
  '28:D6:1E': 'Xiaomi',
  '64:CC:2E': 'Xiaomi',
  '44:33:4C': 'Google',
  '3C:5A:B4': 'Google',
  '00:1B:63': 'Amazon',
  '44:65:0D': 'Amazon',
  '08:00:27': 'VirtualBox',
  '52:54:00': 'QEMU/KVM',
};

/**
 * Identifie le fabricant à partir d'une adresse MAC
 */
export function identifyManufacturerByMAC(mac: string): string | null {
  const normalized = mac.toUpperCase().replace(/-/g, ':');
  const prefix = normalized.substring(0, 8);
  return MAC_VENDOR_PREFIXES[prefix] || null;
}

/**
 * Estime le type d'appareil à partir du fabricant et des services
 */
export function estimateDeviceType(
  manufacturer?: string,
  services?: string[],
  hostname?: string
): DeviceCategory {
  if (!manufacturer && !services && !hostname) return 'other';

  const searchStr = `${manufacturer || ''} ${services?.join(' ') || ''} ${hostname || ''}`.toLowerCase();

  if (searchStr.includes('playstation') || searchStr.includes('sony interactive')) return 'console';
  if (searchStr.includes('xbox') || searchStr.includes('microsoft')) return 'console';
  if (searchStr.includes('nintendo')) return 'console';
  if (searchStr.includes('samsung') && (searchStr.includes('tv') || searchStr.includes('smart'))) return 'television';
  if (searchStr.includes('lg') && (searchStr.includes('webos') || searchStr.includes('tv'))) return 'television';
  if (searchStr.includes('iphone') || searchStr.includes('android')) return 'smartphone';
  if (searchStr.includes('ipad') || searchStr.includes('tablet')) return 'tablet';
  if (searchStr.includes('printer') || searchStr.includes('imprimante')) return 'printer';
  if (searchStr.includes('router') || searchStr.includes('gateway')) return 'router';
  if (searchStr.includes('speaker') || searchStr.includes('chromecast') || searchStr.includes('airplay')) return 'speaker';
  if (searchStr.includes('windows') || searchStr.includes('pc') || searchStr.includes('desktop')) return 'computer';
  if (searchStr.includes('linux') || searchStr.includes('ubuntu')) return 'computer';
  if (searchStr.includes('mac') || searchStr.includes('apple')) return 'computer';

  return 'other';
}

/**
 * Calcule le niveau de confiance d'une identification
 */
export function calculateConfidence(
  manufacturer: boolean,
  mac: boolean,
  hostname: boolean,
  services: number
): number {
  let confidence = 0;
  if (manufacturer) confidence += 40;
  if (mac) confidence += 30;
  if (hostname) confidence += 15;
  if (services > 0) confidence += Math.min(services * 5, 15);
  return Math.min(confidence, 100);
}

/**
 * Traite un appareil découvert et tente de l'identifier
 */
export function processDiscoveredDevice(
  discovered: DiscoveredNetworkDevice
): { device: ManagedDevice | null; isKnown: boolean; knownDeviceId?: string } {
  // Vérifier si l'appareil est déjà connu
  const known = deviceRegistry.identifyDiscovered({
    mac: discovered.mac,
    ip: discovered.ip,
    hostname: discovered.hostname,
  });

  if (known) {
    // Mettre à jour lastSeen et IP si changé
    deviceRegistry.update(known.id, {
      ip: discovered.ip,
      lastSeen: new Date().toISOString(),
      state: 'online',
    });
    return { device: known, isKnown: true, knownDeviceId: known.id };
  }

  // Nouvel appareil — créer une entrée temporaire
  const manufacturer = discovered.mac
    ? identifyManufacturerByMAC(discovered.mac)
    : (discovered.manufacturer || null);

  const deviceType = estimateDeviceType(
    manufacturer || undefined,
    discovered.services,
    discovered.hostname
  );

  const confidence = calculateConfidence(
    !!manufacturer,
    !!discovered.mac,
    !!discovered.hostname,
    discovered.services?.length || 0
  );

  const tempDevice: ManagedDevice = {
    id: `temp-${discovered.ip}-${Date.now()}`,
    customName: discovered.hostname || discovered.ip,
    ip: discovered.ip,
    mac: discovered.mac,
    hostname: discovered.hostname,
    manufacturer: manufacturer || 'Inconnu',
    deviceType,
    category: deviceType,
    state: 'online',
    connectionType: 'local_network',
    lastSeen: new Date().toISOString(),
    adapterId: 'generic-network',
    capabilities: [],
    permissions: {
      discoveryAllowed: true,
      controlAllowed: false,
      dataAllowed: true,
    },
    services: discovered.services,
    protocols: discovered.protocols,
    addedAt: new Date().toISOString(),
    isFirstTimeSetup: true,
  };

  return { device: tempDevice, isKnown: false };
}

/**
 * Trouve l'adaptateur approprié pour un appareil découvert
 */
export function findAdapterForDevice(device: Partial<ManagedDevice>): string | null {
  const adapter = adapterRegistry.findCompatible(device);
  return adapter?.id || null;
}
