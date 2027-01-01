/**
 * Tests pour les adaptateurs PlayStation
 * Tests unitaires isolés (pas de matériel réel requis)
 */

import { describe, it, expect } from 'vitest';
import {
  detectPlayStationByMAC,
  parseSSDPResponse,
  parseMDNSResponse,
  identifyPlayStationType,
} from '../../jarvis/adapters/playstation/playstation-discovery';
import {
  getOfficialCapabilities,
  isCapabilityAvailable,
  getAvailableCapabilitiesList,
  getKnownLimitations,
} from '../../jarvis/adapters/playstation/playstation-capabilities';
import { ps4Adapter } from '../../jarvis/adapters/playstation/ps4-adapter';
import { ps5Adapter } from '../../jarvis/adapters/playstation/ps5-adapter';

describe('PlayStation Discovery', () => {
  describe('detectPlayStationByMAC', () => {
    it('should detect PS4 by MAC prefix', () => {
      const result = detectPlayStationByMAC('78:C8:81:AA:BB:CC', '192.168.1.100');
      expect(result).not.toBeNull();
      expect(result!.info.type).toBe('ps4');
      expect(result!.info.ip).toBe('192.168.1.100');
      expect(result!.discoveryMethod).toBe('arp');
      expect(result!.confidence).toBe(85);
    });

    it('should detect PS5 by MAC prefix', () => {
      const result = detectPlayStationByMAC('D8:28:C9:AA:BB:CC', '192.168.1.101');
      expect(result).not.toBeNull();
      expect(result!.info.type).toBe('ps5');
    });

    it('should return null for non-PlayStation MAC', () => {
      const result = detectPlayStationByMAC('AA:BB:CC:DD:EE:FF', '192.168.1.100');
      expect(result).toBeNull();
    });

    it('should handle lowercase MAC addresses', () => {
      const result = detectPlayStationByMAC('78:c8:81:aa:bb:cc', '192.168.1.100');
      expect(result).not.toBeNull();
      expect(result!.info.mac).toBe('78:C8:81:AA:BB:CC');
    });
  });

  describe('parseSSDPResponse', () => {
    it('should detect PlayStation from SSDP headers', () => {
      const headers = {
        'SERVER': 'PlayStation 4 UPnP/1.0',
      };
      const result = parseSSDPResponse(headers, '192.168.1.100');
      expect(result).not.toBeNull();
      expect(result!.info.type).toBe('ps4');
      expect(result!.discoveryMethod).toBe('ssdp');
    });

    it('should detect PS5 from SSDP headers', () => {
      const headers = {
        'SERVER': 'Sony PS5 UPnP/1.0',
      };
      const result = parseSSDPResponse(headers, '192.168.1.100');
      expect(result).not.toBeNull();
      expect(result!.info.type).toBe('ps5');
    });

    it('should return null for non-PlayStation SSDP', () => {
      const headers = {
        'SERVER': 'Generic UPnP Device',
      };
      const result = parseSSDPResponse(headers, '192.168.1.100');
      expect(result).toBeNull();
    });
  });

  describe('parseMDNSResponse', () => {
    it('should detect PlayStation from mDNS service', () => {
      const result = parseMDNSResponse('_playstation._tcp.local', 'PS4-1234', '192.168.1.100');
      expect(result).not.toBeNull();
      expect(result!.info.type).toBe('ps4');
      expect(result!.discoveryMethod).toBe('mdns');
    });

    it('should return null for non-PlayStation mDNS', () => {
      const result = parseMDNSResponse('_http._tcp.local', 'WebServer', '192.168.1.100');
      expect(result).toBeNull();
    });
  });

  describe('identifyPlayStationType', () => {
    it('should identify PS4 from MAC', () => {
      expect(identifyPlayStationType('78:C8:81:AA:BB:CC')).toBe('ps4');
    });

    it('should identify PS5 from MAC', () => {
      expect(identifyPlayStationType('D8:28:C9:AA:BB:CC')).toBe('ps5');
    });

    it('should identify from hostname', () => {
      expect(identifyPlayStationType(undefined, 'PS4-LivingRoom')).toBe('ps4');
      expect(identifyPlayStationType(undefined, 'PS5-Bedroom')).toBe('ps5');
    });

    it('should return null for unknown', () => {
      expect(identifyPlayStationType(undefined, 'UnknownDevice')).toBeNull();
    });
  });
});

describe('PlayStation Capabilities', () => {
  describe('getOfficialCapabilities', () => {
    it('should return capabilities for PS4', () => {
      const caps = getOfficialCapabilities('ps4');
      expect(caps.powerControl).toBe(true);
      expect(caps.remoteControl).toBe(false);
      expect(caps.gameStreaming).toBe(false);
    });

    it('should return capabilities for PS5', () => {
      const caps = getOfficialCapabilities('ps5');
      expect(caps.powerControl).toBe(true);
      expect(caps.remoteControl).toBe(false);
    });
  });

  describe('isCapabilityAvailable', () => {
    it('should return true for Wake-on-LAN', () => {
      expect(isCapabilityAvailable('ps4', 'powerControl')).toBe(true);
      expect(isCapabilityAvailable('ps5', 'powerControl')).toBe(true);
    });

    it('should return false for unsupported capabilities', () => {
      expect(isCapabilityAvailable('ps4', 'remoteControl')).toBe(false);
      expect(isCapabilityAvailable('ps5', 'gameStreaming')).toBe(false);
    });
  });

  describe('getAvailableCapabilitiesList', () => {
    it('should list Wake-on-LAN as available', () => {
      const list = getAvailableCapabilitiesList('ps4');
      expect(list).toContain('Allumage à distance (Wake-on-LAN)');
    });
  });

  describe('getKnownLimitations', () => {
    it('should list limitations', () => {
      const limitations = getKnownLimitations('ps4');
      expect(limitations.length).toBeGreaterThan(0);
      expect(limitations.some(l => l.includes('Remote Play'))).toBe(true);
    });
  });
});

describe('PS4 Adapter', () => {
  it('should create instance', () => {
    expect(ps4Adapter).toBeDefined();
  });

  it('should return PS4 capabilities', () => {
    const caps = ps4Adapter.getCapabilities();
    expect(caps.powerControl).toBe(true);
  });

  it('should return PS4 limitations', () => {
    const limitations = ps4Adapter.getLimitations();
    expect(limitations.length).toBeGreaterThan(0);
  });
});

describe('PS5 Adapter', () => {
  it('should create instance', () => {
    expect(ps5Adapter).toBeDefined();
  });

  it('should return PS5 capabilities', () => {
    const caps = ps5Adapter.getCapabilities();
    expect(caps.powerControl).toBe(true);
  });
});
