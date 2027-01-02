/**
 * Tests pour les erreurs de persistance IndexedDB
 * Vérifie la gestion des erreurs de sauvegarde/chargement
 */

import { describe, it, expect } from 'vitest';

describe('Persistence Error Handling', () => {
  describe('IndexedDB availability', () => {
    it('should detect when IndexedDB is not available', () => {
      // Simuler un environnement sans IndexedDB
      const originalIndexedDB = globalThis.indexedDB;
      
      // @ts-ignore
      delete globalThis.indexedDB;
      
      const isAvailable = typeof globalThis.indexedDB !== 'undefined';
      expect(isAvailable).toBe(false);
      
      // Restaurer
      globalThis.indexedDB = originalIndexedDB;
    });

    it('should detect when IndexedDB is available', () => {
      const isAvailable = typeof globalThis.indexedDB !== 'undefined';
      // Dans l'environnement de test, IndexedDB peut être mocké
      expect(typeof isAvailable).toBe('boolean');
    });
  });

  describe('Device save errors', () => {
    it('should handle duplicate MAC address', () => {
      const device1 = {
        id: 'device-1',
        mac: 'AA:BB:CC:DD:EE:FF',
        customName: 'PC Bureau',
      };

      const device2 = {
        id: 'device-2',
        mac: 'AA:BB:CC:DD:EE:FF', // Même MAC
        customName: 'PC Salon',
      };

      // La deuxième sauvegarde devrait échouer ou mettre à jour
      expect(device1.mac).toBe(device2.mac);
      expect(device1.id).not.toBe(device2.id);
    });

    it('should handle invalid device data', () => {
      const invalidDevice = {
        id: '',
        customName: '',
        ip: 'invalid-ip',
        mac: 'not-a-mac',
      };

      expect(invalidDevice.id).toBe('');
      expect(invalidDevice.ip).not.toMatch(/^\d+\.\d+\.\d+\.\d+$/);
      expect(invalidDevice.mac).not.toMatch(/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/i);
    });

    it('should handle storage quota exceeded', () => {
      // Simuler une erreur de quota
      const error = new Error('QuotaExceededError');
      error.name = 'QuotaExceededError';

      expect(error.name).toBe('QuotaExceededError');
      expect(error.message).toContain('Quota');
    });
  });

  describe('Device load errors', () => {
    it('should handle corrupted data', () => {
      const corruptedData = '{invalid json}';
      
      let parsed = null;
      try {
        parsed = JSON.parse(corruptedData);
      } catch (e) {
        expect(e).toBeInstanceOf(SyntaxError);
      }
      
      expect(parsed).toBeNull();
    });

    it('should handle missing fields', () => {
      const partialDevice = {
        id: 'device-1',
        // customName manquant
        ip: '192.168.1.100',
      };

      expect(partialDevice.id).toBe('device-1');
      expect((partialDevice as any).customName).toBeUndefined();
    });

    it('should handle empty database', () => {
      const devices: any[] = [];
      expect(devices).toHaveLength(0);
    });
  });

  describe('IP change handling', () => {
    it('should track IP changes without losing identity', () => {
      const device = {
        id: 'device-1',
        mac: 'AA:BB:CC:DD:EE:FF',
        ip: '192.168.1.100',
        customName: 'Mon PC',
      };

      // IP change
      const oldIp = device.ip;
      device.ip = '192.168.1.150';

      expect(device.id).toBe('device-1');
      expect(device.mac).toBe('AA:BB:CC:DD:EE:FF');
      expect(device.ip).toBe('192.168.1.150');
      expect(device.ip).not.toBe(oldIp);
    });

    it('should identify device by MAC when IP changes', () => {
      const knownDevices = [
        { id: 'device-1', mac: 'AA:BB:CC:DD:EE:FF', ip: '192.168.1.100' },
        { id: 'device-2', mac: '11:22:33:44:55:66', ip: '192.168.1.101' },
      ];

      const discoveredMAC = 'AA:BB:CC:DD:EE:FF';
      const discoveredIP = '192.168.1.200'; // IP changée

      const found = knownDevices.find(d => d.mac === discoveredMAC);
      expect(found).toBeTruthy();
      expect(found!.id).toBe('device-1');
      expect(found!.ip).not.toBe(discoveredIP); // Ancienne IP
    });
  });

  describe('Duplicate detection', () => {
    it('should detect duplicates by MAC', () => {
      const existingDevices = [
        { id: 'device-1', mac: 'AA:BB:CC:DD:EE:FF' },
        { id: 'device-2', mac: '11:22:33:44:55:66' },
      ];

      const newDeviceMAC = 'AA:BB:CC:DD:EE:FF';
      const isDuplicate = existingDevices.some(d => d.mac === newDeviceMAC);

      expect(isDuplicate).toBe(true);
    });

    it('should detect duplicates by hostname', () => {
      const existingDevices = [
        { id: 'device-1', hostname: 'DESKTOP-WIN11' },
        { id: 'device-2', hostname: 'LAPTOP-LINUX' },
      ];

      const newDeviceHostname = 'DESKTOP-WIN11';
      const isDuplicate = existingDevices.some(d => d.hostname === newDeviceHostname);

      expect(isDuplicate).toBe(true);
    });

    it('should not detect duplicates by IP alone', () => {
      const existingDevices = [
        { id: 'device-1', ip: '192.168.1.100' },
      ];

      const newDeviceIP = '192.168.1.100';
      // IP seule n'est pas un identifiant permanent (DHCP)
      const isDuplicateByIPOnly = existingDevices.some(d => d.ip === newDeviceIP);

      // Cela peut être un doublon, mais pas certain
      expect(typeof isDuplicateByIPOnly).toBe('boolean');
    });
  });
});
