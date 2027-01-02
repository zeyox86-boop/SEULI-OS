/**
 * Découverte des consoles PlayStation sur le réseau local
 * Utilise les méthodes de découverte réseau standard (SSDP, mDNS, ARP)
 */

import { PlayStationInfo, PlayStationType, PLAYSTATION_MAC_PREFIXES, PLAYSTATION_MANUFACTURERS } from './playstation-types';

export interface DiscoveredPlayStation {
  info: PlayStationInfo;
  discoveryMethod: 'ssdp' | 'mdns' | 'arp' | 'manual';
  confidence: number;
}

/**
 * Détecte les consoles PlayStation via l'adresse MAC
 * Fonctionne avec les données ARP du système
 */
export function detectPlayStationByMAC(mac: string, ip: string): DiscoveredPlayStation | null {
  const normalizedMAC = mac.toUpperCase().replace(/-/g, ':');
  const prefix = normalizedMAC.substring(0, 8);
  
  const isPlayStation = PLAYSTATION_MAC_PREFIXES.some(p => prefix.startsWith(p));
  
  if (!isPlayStation) return null;

  // Déterminer le type (PS4 vs PS5) basé sur le préfixe MAC
  const ps5Prefixes = ['00:D9:D1', '7C:2F:DB', 'D8:28:C9'];
  const type: PlayStationType = ps5Prefixes.some(p => prefix.startsWith(p)) ? 'ps5' : 'ps4';

  return {
    info: {
      type,
      ip,
      hostname: `PlayStation-${type.toUpperCase()}`,
      mac: normalizedMAC,
      lastSeen: new Date().toISOString(),
    },
    discoveryMethod: 'arp',
    confidence: 85,
  };
}

/**
 * Détecte les consoles PlayStation via SSDP/UPnP
 * Les PlayStation répondent aux requêtes SSDP avec des informations d'identification
 */
export function parseSSDPResponse(headers: Record<string, string>, ip: string): DiscoveredPlayStation | null {
  const server = headers['SERVER'] || headers['Server'] || '';
  const usn = headers['USN'] || headers['usn'] || '';
  
  const isPlayStation = server.includes('PlayStation') || 
                       server.includes('Sony') ||
                       usn.includes('playstation') ||
                       usn.includes('sony');

  if (!isPlayStation) return null;

  const type: PlayStationType = server.includes('PS5') || usn.includes('ps5') ? 'ps5' : 'ps4';

  return {
    info: {
      type,
      ip,
      hostname: server || `PlayStation-${type.toUpperCase()}`,
      lastSeen: new Date().toISOString(),
    },
    discoveryMethod: 'ssdp',
    confidence: 70,
  };
}

/**
 * Détecte les consoles PlayStation via mDNS/Bonjour
 * Les PlayStation s'annoncent via _playstation._tcp.local
 */
export function parseMDNSResponse(serviceName: string, hostname: string, ip: string): DiscoveredPlayStation | null {
  const isPlayStation = serviceName.includes('playstation') || 
                       serviceName.includes('_ps4') ||
                       serviceName.includes('_ps5');

  if (!isPlayStation) return null;

  const type: PlayStationType = serviceName.includes('ps5') ? 'ps5' : 'ps4';

  return {
    info: {
      type,
      ip,
      hostname: hostname || `PlayStation-${type.toUpperCase()}`,
      lastSeen: new Date().toISOString(),
    },
    discoveryMethod: 'mdns',
    confidence: 75,
  };
}

/**
 * Identifie le type de console basé sur les informations disponibles
 */
export function identifyPlayStationType(
  mac?: string,
  hostname?: string,
  manufacturer?: string
): PlayStationType | null {
  // Via MAC
  if (mac) {
    const prefix = mac.toUpperCase().substring(0, 8);
    const ps5Prefixes = ['00:D9:D1', '7C:2F:DB', 'D8:28:C9'];
    if (ps5Prefixes.some(p => prefix.startsWith(p))) return 'ps5';
    
    const ps4Prefixes = ['00:1D:D1', '78:C8:81', '3C:6A:A7', 'F0:BF:97'];
    if (ps4Prefixes.some(p => prefix.startsWith(p))) return 'ps4';
  }

  // Via hostname
  if (hostname) {
    const lower = hostname.toLowerCase();
    if (lower.includes('ps5')) return 'ps5';
    if (lower.includes('ps4')) return 'ps4';
  }

  // Via manufacturer
  if (manufacturer) {
    const isPS5 = PLAYSTATION_MANUFACTURERS.some(m => 
      manufacturer.includes(m) && (manufacturer.includes('PS5') || manufacturer.includes('PlayStation 5'))
    );
    if (isPS5) return 'ps5';
    
    const isPS4 = PLAYSTATION_MANUFACTURERS.some(m => 
      manufacturer.includes(m) && (manufacturer.includes('PS4') || manufacturer.includes('PlayStation 4'))
    );
    if (isPS4) return 'ps4';
  }

  return null;
}
