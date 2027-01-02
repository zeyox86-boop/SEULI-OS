// SEULI OS JARVIS — Identification intelligente des appareils

import { DeviceType, DiscoveredDevice } from './network-types';

// Base de données de préfixes MAC (OUI - Organizationally Unique Identifier)
const MAC_PREFIXES: Record<string, { manufacturer: string; types: DeviceType[] }> = {
  // Apple
  '00:1A:2B': { manufacturer: 'Apple', types: ['computer-macos', 'smartphone', 'tablet'] },
  '00:1C:B3': { manufacturer: 'Apple', types: ['computer-macos', 'smartphone', 'tablet'] },
  '3C:06:90': { manufacturer: 'Apple', types: ['computer-macos', 'smartphone', 'tablet'] },
  'A8:20:66': { manufacturer: 'Apple', types: ['computer-macos', 'smartphone', 'tablet'] },
  
  // Samsung
  '00:1D:25': { manufacturer: 'Samsung', types: ['television', 'smartphone', 'tablet'] },
  'A4:57:4E': { manufacturer: 'Samsung', types: ['television', 'smartphone', 'tablet'] },
  
  // Sony (PlayStation)
  '00:04:1F': { manufacturer: 'Sony', types: ['console-ps4', 'console-ps5'] },
  '00:1D:0E': { manufacturer: 'Sony', types: ['console-ps4', 'console-ps5'] },
  '00:24:8B': { manufacturer: 'Sony', types: ['console-ps4', 'console-ps5'] },
  '3C:07:71': { manufacturer: 'Sony', types: ['console-ps5'] },
  
  // Microsoft (Xbox)
  '00:1D:0D': { manufacturer: 'Microsoft', types: ['console-xbox', 'computer-windows'] },
  '98:03:9B': { manufacturer: 'Microsoft', types: ['console-xbox'] },
  
  // LG
  '00:1B:69': { manufacturer: 'LG', types: ['television'] },
  '04:4F:8B': { manufacturer: 'LG', types: ['television'] },
  
  // TP-Link (routeurs)
  '50:C7:BF': { manufacturer: 'TP-Link', types: ['router'] },
  'A0:F3:C1': { manufacturer: 'TP-Link', types: ['router'] },
  
  // Netgear (routeurs)
  '00:09:5B': { manufacturer: 'Netgear', types: ['router'] },
  'C4:3D:C7': { manufacturer: 'Netgear', types: ['router'] },
  
  // HP (imprimantes)
  '00:1B:78': { manufacturer: 'HP', types: ['printer'] },
  '3C:D9:2B': { manufacturer: 'HP', types: ['printer'] },
};

// Patterns de noms d'hôte courants
const HOSTNAME_PATTERNS: { pattern: RegExp; type: DeviceType; manufacturer?: string }[] = [
  { pattern: /^PS4/i, type: 'console-ps4', manufacturer: 'Sony' },
  { pattern: /^PS5/i, type: 'console-ps5', manufacturer: 'Sony' },
  { pattern: /^PlayStation/i, type: 'console-ps4', manufacturer: 'Sony' },
  { pattern: /^Xbox/i, type: 'console-xbox', manufacturer: 'Microsoft' },
  { pattern: /^DESKTOP/i, type: 'computer-windows', manufacturer: 'Microsoft' },
  { pattern: /^LAPTOP/i, type: 'computer-windows', manufacturer: 'Microsoft' },
  { pattern: /^MAC/i, type: 'computer-macos', manufacturer: 'Apple' },
  { pattern: /^iPhone/i, type: 'smartphone', manufacturer: 'Apple' },
  { pattern: /^iPad/i, type: 'tablet', manufacturer: 'Apple' },
  { pattern: /^Samsung/i, type: 'television', manufacturer: 'Samsung' },
  { pattern: /^LG/i, type: 'television', manufacturer: 'LG' },
  { pattern: /^HP/i, type: 'printer', manufacturer: 'HP' },
  { pattern: /^router/i, type: 'router' },
  { pattern: /^gateway/i, type: 'router' },
  { pattern: /printer/i, type: 'printer' },
];

export class DeviceIdentifier {
  // Identifier un appareil à partir de ses informations
  static identify(device: Partial<DiscoveredDevice>): {
    deviceType: DeviceType;
    manufacturer?: string;
    confidence: number;
    sources: string[];
  } {
    let deviceType: DeviceType = 'unknown';
    let manufacturer: string | undefined;
    let confidence = 0;
    const sources: string[] = [];

    // Étape 1 : Identifier par adresse MAC
    if (device.mac) {
      const macInfo = this.identifyByMAC(device.mac);
      if (macInfo) {
        deviceType = macInfo.types[0];
        manufacturer = macInfo.manufacturer;
        confidence = 60;
        sources.push('MAC prefix');
      }
    }

    // Étape 2 : Identifier par hostname
    if (device.hostname) {
      const hostnameInfo = this.identifyByHostname(device.hostname);
      if (hostnameInfo) {
        if (!deviceType || deviceType === 'unknown') {
          deviceType = hostnameInfo.type;
        }
        if (!manufacturer && hostnameInfo.manufacturer) {
          manufacturer = hostnameInfo.manufacturer;
        }
        confidence = Math.max(confidence, 70);
        sources.push('hostname pattern');
      }
    }

    // Étape 3 : Identifier par services
    if (device.services && device.services.length > 0) {
      const serviceInfo = this.identifyByServices(device.services);
      if (serviceInfo) {
        if (!deviceType || deviceType === 'unknown') {
          deviceType = serviceInfo.type;
        }
        confidence = Math.max(confidence, 50);
        sources.push('service detection');
      }
    }

    return {
      deviceType: deviceType || 'unknown',
      manufacturer,
      confidence,
      sources,
    };
  }

  // Identifier par préfixe MAC
  private static identifyByMAC(mac: string): { manufacturer: string; types: DeviceType[] } | null {
    const normalizedMac = mac.toUpperCase().replace(/[^0-9A-F]/g, '');
    const prefix = normalizedMac.substring(0, 6);
    
    for (const [knownPrefix, info] of Object.entries(MAC_PREFIXES)) {
      if (prefix === knownPrefix.replace(/[^0-9A-F]/g, '').substring(0, 6)) {
        return info;
      }
    }
    
    return null;
  }

  // Identifier par hostname
  private static identifyByHostname(hostname: string): { type: DeviceType; manufacturer?: string } | null {
    for (const pattern of HOSTNAME_PATTERNS) {
      if (pattern.pattern.test(hostname)) {
        return {
          type: pattern.type,
          manufacturer: pattern.manufacturer,
        };
      }
    }
    
    return null;
  }

  // Identifier par services
  private static identifyByServices(services: string[]): { type: DeviceType } | null {
    if (services.some(s => s.includes('smb') || s.includes('cifs'))) {
      return { type: 'computer-windows' };
    }
    if (services.some(s => s.includes('airplay'))) {
      return { type: 'television' };
    }
    if (services.some(s => s.includes('printer'))) {
      return { type: 'printer' };
    }
    return null;
  }

  // Formater le type d'appareil pour affichage
  static formatDeviceType(type: DeviceType): string {
    const typeLabels: Record<DeviceType, string> = {
      'computer-windows': 'Ordinateur Windows',
      'computer-linux': 'Ordinateur Linux',
      'computer-macos': 'Ordinateur macOS',
      'console-ps4': 'PlayStation 4',
      'console-ps5': 'PlayStation 5',
      'console-xbox': 'Xbox',
      'television': 'Télévision',
      'smartphone': 'Smartphone',
      'tablet': 'Tablette',
      'printer': 'Imprimante',
      'router': 'Routeur',
      'iot': 'Objet connecté',
      'unknown': 'Appareil inconnu',
    };
    
    return typeLabels[type] || 'Inconnu';
  }

  // Obtenir l'icône du type d'appareil
  static getDeviceIcon(type: DeviceType): string {
    const icons: Record<DeviceType, string> = {
      'computer-windows': '💻',
      'computer-linux': '🐧',
      'computer-macos': '🍎',
      'console-ps4': '🎮',
      'console-ps5': '🎮',
      'console-xbox': '🎮',
      'television': '📺',
      'smartphone': '📱',
      'tablet': '📱',
      'printer': '🖨️',
      'router': '🌐',
      'iot': '🏠',
      'unknown': '❓',
    };
    
    return icons[type] || '❓';
  }
}
