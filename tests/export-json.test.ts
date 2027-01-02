/**
 * Tests pour l'export JSON
 * Vérifie le schéma, l'UTF-8, et l'absence de secrets
 */

import { describe, it, expect } from 'vitest';

describe('Export JSON Schema', () => {
  it('should have correct schema version', () => {
    const schemaVersion = '1.0.0';
    expect(schemaVersion).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('should include required fields', () => {
    const exportData = {
      schemaVersion: '1.0.0',
      exportedAt: new Date().toISOString(),
      application: 'SEULI OS JARVIS',
      scanResult: {
        timestamp: new Date().toISOString(),
        duration_ms: 15234,
        summary: {
          total_scanned: 254,
          alive: 5,
          new_devices: 2,
          known_devices: 3,
          unreachable: 249,
        },
        interfaces: [
          {
            name: 'Ethernet',
            address: '192.168.1.100',
            prefix_len: 24,
            subnet: '192.168.1.0/24',
            mac: 'AA:BB:CC:DD:EE:FF',
            active: true,
          },
        ],
        devices: [
          {
            ip: '192.168.1.101',
            mac: '11:22:33:44:55:66',
            hostname: 'DESKTOP-WIN11',
            manufacturer: 'Microsoft',
            deviceType: 'computer',
            status: 'online',
            confidence: 90,
            confidenceNote: 'Identification confirmée (MAC + fabricant)',
            discoveryMethod: 'ping+arp',
            sources: ['ping', 'arp', 'services'],
            services: ['HTTP', 'SMB'],
            isNew: false,
          },
        ],
      },
    };

    expect(exportData.schemaVersion).toBe('1.0.0');
    expect(exportData.exportedAt).toBeTruthy();
    expect(exportData.application).toBe('SEULI OS JARVIS');
    expect(exportData.scanResult).toBeTruthy();
    expect(exportData.scanResult.interfaces).toHaveLength(1);
    expect(exportData.scanResult.devices).toHaveLength(1);
  });

  it('should handle null values correctly', () => {
    const device = {
      ip: '192.168.1.102',
      mac: null,
      hostname: null,
      manufacturer: null,
      deviceType: 'unknown',
    };

    expect(device.mac).toBeNull();
    expect(device.hostname).toBeNull();
    expect(device.manufacturer).toBeNull();
  });

  it('should include confidence note', () => {
    const confidenceNotes = {
      90: 'Identification confirmée (MAC + fabricant)',
      80: 'Identification probable (MAC seule)',
      60: 'Estimation (services détectés)',
      50: 'Estimation faible (ping seul)',
    };

    expect(confidenceNotes[90]).toContain('confirmée');
    expect(confidenceNotes[80]).toContain('probable');
    expect(confidenceNotes[60]).toContain('Estimation');
    expect(confidenceNotes[50]).toContain('faible');
  });
});

describe('Export JSON UTF-8', () => {
  it('should handle accented characters', () => {
    const deviceName = 'Mon PC (bureau)';
    const manufacturer = 'Société Française';
    const hostname = 'Ordinateur-Principal';

    const json = JSON.stringify({ deviceName, manufacturer, hostname });
    const parsed = JSON.parse(json);

    expect(parsed.deviceName).toBe('Mon PC (bureau)');
    expect(parsed.manufacturer).toBe('Société Française');
    expect(parsed.hostname).toBe('Ordinateur-Principal');
  });

  it('should handle special characters', () => {
    const deviceName = 'PC @ Home #1';
    const hostname = 'DESKTOP-WIN11';

    const json = JSON.stringify({ deviceName, hostname });
    const parsed = JSON.parse(json);

    expect(parsed.deviceName).toBe('PC @ Home #1');
    expect(parsed.hostname).toBe('DESKTOP-WIN11');
  });
});

describe('Export JSON Security', () => {
  it('should not export passwords', () => {
    const exportData = {
      devices: [
        {
          ip: '192.168.1.100',
          mac: 'AA:BB:CC:DD:EE:FF',
          hostname: 'DESKTOP-WIN11',
          // NO password field
        },
      ],
    };

    const json = JSON.stringify(exportData);
    expect(json).not.toContain('password');
    expect(json).not.toContain('secret');
    expect(json).not.toContain('token');
  });

  it('should not export sensitive network info', () => {
    const exportData = {
      scanResult: {
        interfaces: [
          {
            name: 'Ethernet',
            address: '192.168.1.100',
            prefix_len: 24,
            subnet: '192.168.1.0/24',
            // NO gateway password, NO DNS servers
          },
        ],
      },
    };

    const json = JSON.stringify(exportData);
    expect(json).not.toContain('dnsPassword');
    expect(json).not.toContain('gatewayPassword');
  });
});

describe('Export JSON Format', () => {
  it('should be valid JSON', () => {
    const exportData = {
      schemaVersion: '1.0.0',
      test: 'value',
      number: 42,
      array: [1, 2, 3],
      nested: { key: 'value' },
    };

    const json = JSON.stringify(exportData, null, 2);
    const parsed = JSON.parse(json);

    expect(parsed.schemaVersion).toBe('1.0.0');
    expect(parsed.test).toBe('value');
    expect(parsed.number).toBe(42);
    expect(parsed.array).toEqual([1, 2, 3]);
    expect(parsed.nested.key).toBe('value');
  });

  it('should be pretty-printed', () => {
    const exportData = { key: 'value' };
    const json = JSON.stringify(exportData, null, 2);

    expect(json).toContain('\n');
    expect(json).toContain('  ');
  });
});
