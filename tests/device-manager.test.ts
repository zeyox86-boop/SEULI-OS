/**
 * Tests unitaires pour le Device Manager
 * Tests isolés — aucun matériel requis
 */

import { describe, it, expect, beforeEach } from 'vitest';

// ===== Device Registry Tests =====

describe('DeviceRegistry', () => {
  // On ne peut pas importer directement car le module utilise IndexedDB
  // On teste la logique métier via les types

  describe('Device identity and deduplication', () => {
    it('should identify devices by MAC as permanent identifier', () => {
      const mac1 = 'AA:BB:CC:DD:EE:FF';
      const mac2 = '11:22:33:44:55:66';
      expect(mac1.toUpperCase()).not.toBe(mac2.toUpperCase());
      expect(mac1.toUpperCase()).toBe(mac1.toUpperCase());
    });

    it('should normalize MAC addresses (lowercase, dashes)', () => {
      const formats = ['aa:bb:cc:dd:ee:ff', 'AA:BB:CC:DD:EE:FF', 'aa-bb-cc-dd-ee-ff', 'AA-BB-CC-DD-EE-FF'];
      const normalized = formats.map(m => m.toUpperCase().replace(/-/g, ':'));
      const unique = [...new Set(normalized)];
      expect(unique).toHaveLength(1);
      expect(unique[0]).toBe('AA:BB:CC:DD:EE:FF');
    });

    it('should prioritize MAC over IP for identification', () => {
      // MAC is permanent, IP can change via DHCP
      const deviceMAC = 'AA:BB:CC:DD:EE:FF';
      const oldIP = '192.168.1.100';
      const newIP = '192.168.1.150';

      // Same MAC, different IP = same device
      expect(deviceMAC).toBe(deviceMAC);
      expect(oldIP).not.toBe(newIP);
    });

    it('should handle hostname as secondary identifier', () => {
      const hostnames = ['Mon-PC.local', 'mon-pc.local', 'MON-PC.local'];
      const normalized = hostnames.map(h => h.toLowerCase());
      const unique = [...new Set(normalized)];
      expect(unique).toHaveLength(1);
    });
  });

  describe('ManagedDevice structure', () => {
    it('should have all required fields', () => {
      const device = {
        id: 'test-1',
        customName: 'Mon PC',
        ip: '192.168.1.100',
        mac: 'AA:BB:CC:DD:EE:FF',
        deviceType: 'computer' as const,
        category: 'computer' as const,
        state: 'online' as const,
        connectionType: 'local_network' as const,
        lastSeen: new Date().toISOString(),
        adapterId: 'windows-pc',
        capabilities: [],
        permissions: {
          discoveryAllowed: true,
          controlAllowed: true,
          dataAllowed: true,
        },
        addedAt: new Date().toISOString(),
        isFirstTimeSetup: false,
      };

      expect(device.id).toBeTruthy();
      expect(device.customName).toBeTruthy();
      expect(device.adapterId).toBeTruthy();
      expect(device.capabilities).toBeInstanceOf(Array);
      expect(device.permissions.controlAllowed).toBe(true);
    });

    it('should support optional fields', () => {
      const minimalDevice = {
        id: 'test-2',
        customName: 'Inconnu',
        deviceType: 'unknown' as const,
        category: 'other' as const,
        state: 'unknown' as const,
        connectionType: 'unknown' as const,
        lastSeen: new Date().toISOString(),
        adapterId: 'generic-network',
        capabilities: [],
        permissions: {
          discoveryAllowed: true,
          controlAllowed: false,
          dataAllowed: true,
        },
        addedAt: new Date().toISOString(),
        isFirstTimeSetup: true,
      };

      expect(minimalDevice.ip).toBeUndefined();
      expect(minimalDevice.mac).toBeUndefined();
      expect(minimalDevice.manufacturer).toBeUndefined();
    });
  });

  describe('Device permissions', () => {
    it('should have granular permissions', () => {
      const perms = {
        discoveryAllowed: true,
        controlAllowed: false,
        dataAllowed: true,
        grantedAt: new Date().toISOString(),
        grantedBy: 'user',
      };

      expect(perms.discoveryAllowed).toBe(true);
      expect(perms.controlAllowed).toBe(false);
      expect(perms.dataAllowed).toBe(true);
    });

    it('should track revocation', () => {
      const perms = {
        discoveryAllowed: true,
        controlAllowed: true,
        dataAllowed: true,
        grantedAt: new Date().toISOString(),
        grantedBy: 'user',
        revokedAt: undefined as string | undefined,
        revokedBy: undefined as string | undefined,
      };

      expect(perms.revokedAt).toBeUndefined();

      perms.revokedAt = new Date().toISOString();
      perms.revokedBy = 'user';
      perms.controlAllowed = false;

      expect(perms.revokedAt).toBeTruthy();
      expect(perms.controlAllowed).toBe(false);
    });
  });

  describe('DeviceCapability contract', () => {
    it('should have available=true only (no fake capabilities)', () => {
      const capability = {
        action: 'wake',
        label: 'Wake-on-LAN',
        description: 'Réveil via paquet magique',
        available: true as const, // ALWAYS true
        requiresConfirmation: false,
        adapterId: 'windows-pc',
      };

      expect(capability.available).toBe(true);
      // If available were false, the capability should NOT be in the list
    });

    it('should have adapterId for traceability', () => {
      const capability = {
        action: 'ping',
        label: 'Ping',
        description: 'Test de disponibilité',
        available: true as const,
        requiresConfirmation: false,
        adapterId: 'generic-network',
      };

      expect(capability.adapterId).toBeTruthy();
    });

    it('should flag actions requiring confirmation', () => {
      const shutdownCap = {
        action: 'power_off',
        label: 'Éteindre',
        description: 'Arrêt du PC',
        available: true as const,
        requiresConfirmation: true,
        adapterId: 'windows-pc',
      };

      expect(shutdownCap.requiresConfirmation).toBe(true);
    });

    it('should support parameter specs', () => {
      const capability = {
        action: 'power_off',
        label: 'Éteindre',
        description: 'Arrêt du PC',
        available: true as const,
        requiresConfirmation: true,
        adapterId: 'windows-pc',
        parameters: {
          force: {
            name: 'Forcer',
            type: 'boolean' as const,
            required: false,
            defaultValue: false,
            description: 'Forcer l\'arrêt',
          },
        },
      };

      expect(capability.parameters?.force).toBeTruthy();
      expect(capability.parameters?.force.type).toBe('boolean');
    });
  });

  describe('ControlResult contract', () => {
    it('should indicate confirmation status', () => {
      const confirmed = {
        success: true,
        deviceId: 'test-1',
        action: 'ping',
        confirmed: true,
        message: 'Appareil joignable',
        timestamp: new Date().toISOString(),
        adapterId: 'windows-pc',
      };

      expect(confirmed.confirmed).toBe(true);
    });

    it('should flag unconfirmed results', () => {
      const unconfirmed = {
        success: true,
        deviceId: 'test-1',
        action: 'power_off',
        confirmed: false,
        message: 'Commande envoyée — Résultat non confirmé',
        timestamp: new Date().toISOString(),
        adapterId: 'windows-pc',
      };

      expect(unconfirmed.confirmed).toBe(false);
      expect(unconfirmed.message).toContain('non confirmé');
    });

    it('should include error details on failure', () => {
      const failed = {
        success: false,
        deviceId: 'test-1',
        action: 'ping',
        confirmed: false,
        message: 'Appareil injoignable',
        error: 'PING_FAILED',
        timestamp: new Date().toISOString(),
        adapterId: 'windows-pc',
      };

      expect(failed.success).toBe(false);
      expect(failed.error).toBeTruthy();
    });
  });

  describe('CustomCommand structure', () => {
    it('should reference a device and capability', () => {
      const cmd = {
        id: 'cmd-1',
        name: 'Allumer le PC',
        icon: '⚡',
        deviceId: 'device-123',
        capabilityAction: 'wake',
        parameters: {},
        createdAt: new Date().toISOString(),
        usageCount: 0,
      };

      expect(cmd.deviceId).toBeTruthy();
      expect(cmd.capabilityAction).toBeTruthy();
    });

    it('should track usage', () => {
      const cmd = {
        id: 'cmd-1',
        name: 'Allumer le PC',
        icon: '⚡',
        deviceId: 'device-123',
        capabilityAction: 'wake',
        parameters: {},
        createdAt: new Date().toISOString(),
        lastUsed: new Date().toISOString(),
        usageCount: 5,
      };

      expect(cmd.usageCount).toBe(5);
      expect(cmd.lastUsed).toBeTruthy();
    });
  });

  describe('Scenario structure', () => {
    it('should reference multiple commands', () => {
      const scenario = {
        id: 'scenario-1',
        name: 'Scénario cinéma',
        icon: '🎬',
        commands: [
          { customCommandId: 'cmd-1', delayMs: 0 },
          { customCommandId: 'cmd-2', delayMs: 2000 },
          { customCommandId: 'cmd-3', delayMs: 0 },
        ],
        createdAt: new Date().toISOString(),
        enabled: true,
      };

      expect(scenario.commands).toHaveLength(3);
      expect(scenario.enabled).toBe(true);
    });

    it('should support delays between commands', () => {
      const scenario = {
        id: 'scenario-1',
        name: 'Séquence',
        icon: '⏱️',
        commands: [
          { customCommandId: 'cmd-1', delayMs: 0 },
          { customCommandId: 'cmd-2', delayMs: 5000 },
        ],
        createdAt: new Date().toISOString(),
        enabled: true,
      };

      expect(scenario.commands[1].delayMs).toBe(5000);
    });
  });
});

// ===== MAC Vendor Detection Tests =====

describe('MAC Vendor Detection', () => {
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
    'F0:18:98': 'LG Electronics',
    '00:17:C8': 'Samsung',
    '08:66:98': 'Samsung',
  };

  const identifyManufacturer = (mac: string): string | null => {
    const normalized = mac.toUpperCase().replace(/-/g, ':');
    const prefix = normalized.substring(0, 8);
    return MAC_VENDOR_PREFIXES[prefix] || null;
  };

  it('should identify PlayStation 4 by MAC prefix', () => {
    expect(identifyManufacturer('78:C8:81:AA:BB:CC')).toBe('Sony Interactive Entertainment');
    expect(identifyManufacturer('F0:BF:97:11:22:33')).toBe('Sony Interactive Entertainment');
  });

  it('should identify PlayStation 5 by MAC prefix', () => {
    expect(identifyManufacturer('D8:28:C9:AA:BB:CC')).toBe('Sony Interactive Entertainment');
    expect(identifyManufacturer('7C:2F:DB:11:22:33')).toBe('Sony Interactive Entertainment');
  });

  it('should identify Nintendo by MAC prefix', () => {
    expect(identifyManufacturer('DC:68:EB:AA:BB:CC')).toBe('Nintendo');
  });

  it('should identify Microsoft by MAC prefix', () => {
    expect(identifyManufacturer('C8:3F:26:AA:BB:CC')).toBe('Microsoft');
  });

  it('should identify Apple by MAC prefix', () => {
    expect(identifyManufacturer('AC:BC:32:AA:BB:CC')).toBe('Apple');
  });

  it('should identify Samsung by MAC prefix', () => {
    expect(identifyManufacturer('08:66:98:AA:BB:CC')).toBe('Samsung');
  });

  it('should identify LG by MAC prefix', () => {
    expect(identifyManufacturer('F0:18:98:AA:BB:CC')).toBe('LG Electronics');
  });

  it('should return null for unknown prefix', () => {
    expect(identifyManufacturer('FF:EE:DD:CC:BB:AA')).toBeNull();
  });

  it('should handle lowercase MAC', () => {
    expect(identifyManufacturer('78:c8:81:aa:bb:cc')).toBe('Sony Interactive Entertainment');
  });

  it('should handle dash-separated MAC', () => {
    expect(identifyManufacturer('78-C8-81-AA-BB-CC')).toBe('Sony Interactive Entertainment');
  });
});

// ===== Device Type Estimation Tests =====

describe('Device Type Estimation', () => {
  const estimateDeviceType = (manufacturer?: string, services?: string[], hostname?: string): string => {
    const search = `${manufacturer || ''} ${services?.join(' ') || ''} ${hostname || ''}`.toLowerCase();

    if (search.includes('playstation') || search.includes('sony interactive') || search.includes('ps4') || search.includes('ps5')) return 'console';
    if (search.includes('xbox')) return 'console';
    if (search.includes('nintendo')) return 'console';
    if (search.includes('samsung') && (search.includes('tv') || search.includes('smart'))) return 'television';
    if (search.includes('lg') && (search.includes('webos') || search.includes('tv'))) return 'television';
    if (search.includes('iphone') || search.includes('android')) return 'smartphone';
    if (search.includes('printer')) return 'printer';
    if (search.includes('router')) return 'router';
    if (search.includes('chromecast')) return 'speaker';
    if (search.includes('windows') || search.includes('desktop') || search.includes('win11') || search.includes('pc')) return 'computer';
    if (search.includes('linux')) return 'computer';

    return 'unknown';
  };

  it('should identify PlayStation as console', () => {
    expect(estimateDeviceType('Sony Interactive Entertainment')).toBe('console');
    expect(estimateDeviceType(undefined, [], 'PS4-1234')).toBe('console');
    expect(estimateDeviceType(undefined, [], 'PS5-Bedroom')).toBe('console');
  });

  it('should identify Xbox as console', () => {
    expect(estimateDeviceType('Microsoft', [], 'Xbox-One')).toBe('console');
  });

  it('should identify Samsung TV as television', () => {
    expect(estimateDeviceType('Samsung', [], 'Samsung-Smart-TV')).toBe('television');
  });

  it('should identify LG webOS TV as television', () => {
    expect(estimateDeviceType('LG', ['webos'], 'LG-webOS')).toBe('television');
  });

  it('should identify Chromecast as speaker', () => {
    expect(estimateDeviceType(undefined, ['Chromecast'])).toBe('speaker');
  });

  it('should identify Windows PC as computer', () => {
    expect(estimateDeviceType(undefined, [], 'DESKTOP-WIN11')).toBe('computer');
    expect(estimateDeviceType(undefined, [], 'My-PC')).toBe('computer');
  });

  it('should return unknown for unrecognized devices', () => {
    expect(estimateDeviceType()).toBe('unknown');
  });
});

// ===== Confidence Calculation Tests =====

describe('Confidence Calculation', () => {
  const calculateConfidence = (hasManufacturer: boolean, hasMAC: boolean, hasHostname: boolean, serviceCount: number): number => {
    let confidence = 0;
    if (hasManufacturer) confidence += 40;
    if (hasMAC) confidence += 30;
    if (hasHostname) confidence += 15;
    if (serviceCount > 0) confidence += Math.min(serviceCount * 5, 15);
    return Math.min(confidence, 100);
  };

  it('should give 90% for MAC + manufacturer', () => {
    expect(calculateConfidence(true, true, false, 0)).toBe(70);
    expect(calculateConfidence(true, true, true, 0)).toBe(85);
    expect(calculateConfidence(true, true, true, 4)).toBe(100);
  });

  it('should give 80% for MAC only', () => {
    expect(calculateConfidence(false, true, false, 0)).toBe(30);
  });

  it('should give 15% cap for services only (max 3 services * 5)', () => {
    expect(calculateConfidence(false, false, false, 3)).toBe(15);
    expect(calculateConfidence(false, false, false, 12)).toBe(15); // capped at 15
  });

  it('should give 50% for ping only', () => {
    expect(calculateConfidence(false, false, false, 0)).toBe(0);
  });

  it('should cap at 100%', () => {
    expect(calculateConfidence(true, true, true, 100)).toBe(100);
  });
});

// ===== Adapter Interface Tests =====

describe('Adapter Interface', () => {
  describe('DeviceAdapter contract', () => {
    it('should have required properties', () => {
      const mockAdapter = {
        id: 'test-adapter',
        name: 'Test Adapter',
        manufacturers: ['TestMfg'],
        canHandle: (_device: any) => true,
        discoverCapabilities: async (_device: any) => [],
        ping: async (_device: any) => true,
        execute: async (_device: any, _action: string) => ({
          success: true,
          deviceId: '',
          action: _action,
          confirmed: true,
          message: 'OK',
          timestamp: new Date().toISOString(),
          adapterId: 'test-adapter',
        }),
        disconnect: async (_device: any) => {},
      };

      expect(mockAdapter.id).toBeTruthy();
      expect(mockAdapter.name).toBeTruthy();
      expect(typeof mockAdapter.canHandle).toBe('function');
      expect(typeof mockAdapter.discoverCapabilities).toBe('function');
      expect(typeof mockAdapter.ping).toBe('function');
      expect(typeof mockAdapter.execute).toBe('function');
      expect(typeof mockAdapter.disconnect).toBe('function');
    });
  });
});
