import { describe, it, expect, beforeEach } from 'vitest';
import { createJarvis } from '@jarvis-core/index';
import { Device } from '@jarvis-core/types';

describe('JARVIS Integration', () => {
  let jarvis: ReturnType<typeof createJarvis>;

  beforeEach(() => {
    jarvis = createJarvis();
  });

  describe('Device Catalog Integration', () => {
    it('should add devices to catalog', () => {
      const device: Device = {
        id: 'test-001',
        name: 'Test PC',
        manufacturer: 'Test',
        model: 'PC',
        category: 'computer',
        status: 'off',
        connection: 'local_network',
        capabilities: { status: true, wake: true, shutdown: true },
        authorized: true,
        lastSeen: new Date().toISOString(),
      };

      const result = jarvis.catalog.addDevice(device);
      expect(result).toBe(true);
      expect(jarvis.catalog.getDeviceCount()).toBe(1);
    });

    it('should retrieve devices from catalog', () => {
      const device: Device = {
        id: 'test-001',
        name: 'Test PC',
        manufacturer: 'Test',
        model: 'PC',
        category: 'computer',
        status: 'off',
        connection: 'local_network',
        capabilities: { status: true },
        authorized: true,
        lastSeen: new Date().toISOString(),
      };

      jarvis.catalog.addDevice(device);
      const retrieved = jarvis.catalog.getDevice('test-001');
      
      expect(retrieved).toBeDefined();
      expect(retrieved?.name).toBe('Test PC');
    });

    it('should update device status', () => {
      const device: Device = {
        id: 'test-001',
        name: 'Test PC',
        manufacturer: 'Test',
        model: 'PC',
        category: 'computer',
        status: 'off',
        connection: 'local_network',
        capabilities: { status: true },
        authorized: true,
        lastSeen: new Date().toISOString(),
      };

      jarvis.catalog.addDevice(device);
      jarvis.catalog.updateDevice('test-001', { status: 'on' });
      
      const updated = jarvis.catalog.getDevice('test-001');
      expect(updated?.status).toBe('on');
    });

    it('should remove devices from catalog', () => {
      const device: Device = {
        id: 'test-001',
        name: 'Test PC',
        manufacturer: 'Test',
        model: 'PC',
        category: 'computer',
        status: 'off',
        connection: 'local_network',
        capabilities: { status: true },
        authorized: true,
        lastSeen: new Date().toISOString(),
      };

      jarvis.catalog.addDevice(device);
      expect(jarvis.catalog.getDeviceCount()).toBe(1);
      
      jarvis.catalog.removeDevice('test-001');
      expect(jarvis.catalog.getDeviceCount()).toBe(0);
    });

    it('should filter devices by status', () => {
      const onlineDevice: Device = {
        id: 'online-001',
        name: 'Online PC',
        manufacturer: 'Test',
        model: 'PC',
        category: 'computer',
        status: 'on',
        connection: 'local_network',
        capabilities: { status: true },
        authorized: true,
        lastSeen: new Date().toISOString(),
      };

      const offlineDevice: Device = {
        id: 'offline-001',
        name: 'Offline PC',
        manufacturer: 'Test',
        model: 'PC',
        category: 'computer',
        status: 'off',
        connection: 'local_network',
        capabilities: { status: true },
        authorized: true,
        lastSeen: new Date().toISOString(),
      };

      jarvis.catalog.addDevice(onlineDevice);
      jarvis.catalog.addDevice(offlineDevice);

      const onlineDevices = jarvis.catalog.getOnlineDevices();
      expect(onlineDevices).toHaveLength(1);
      expect(onlineDevices[0].name).toBe('Online PC');

      const offlineDevices = jarvis.catalog.getOfflineDevices();
      expect(offlineDevices).toHaveLength(1);
      expect(offlineDevices[0].name).toBe('Offline PC');
    });
  });

  describe('Device Control Integration', () => {
    let deviceId: string;

    beforeEach(() => {
      deviceId = 'control-test-001';
      const device: Device = {
        id: deviceId,
        name: 'Control Test PC',
        manufacturer: 'Test',
        model: 'PC',
        category: 'computer',
        status: 'off',
        connection: 'local_network',
        capabilities: {
          status: true,
          wake: true,
          shutdown: true,
          restart: true,
          standby: true,
        },
        authorized: true,
        lastSeen: new Date().toISOString(),
      };
      jarvis.catalog.addDevice(device);
    });

    it('should turn on device', async () => {
      const result = await jarvis.control.turnOn(deviceId);
      
      expect(result.success).toBe(true);
      expect(result.text).toContain('allumé');
      
      const device = jarvis.catalog.getDevice(deviceId);
      expect(device?.status).toBe('on');
    });

    it('should turn off device', async () => {
      await jarvis.control.turnOn(deviceId);
      const result = await jarvis.control.turnOff(deviceId);
      
      expect(result.success).toBe(true);
      expect(result.text).toContain('éteint');
      
      const device = jarvis.catalog.getDevice(deviceId);
      expect(device?.status).toBe('off');
    });

    it('should put device in standby', async () => {
      await jarvis.control.turnOn(deviceId);
      const result = await jarvis.control.standby(deviceId);
      
      expect(result.success).toBe(true);
      expect(result.text).toContain('veille');
      
      const device = jarvis.catalog.getDevice(deviceId);
      expect(device?.status).toBe('standby');
    });

    it('should restart device', async () => {
      await jarvis.control.turnOn(deviceId);
      const result = await jarvis.control.restart(deviceId);
      
      expect(result.success).toBe(true);
      expect(result.text).toContain('redémarrage');
      
      const device = jarvis.catalog.getDevice(deviceId);
      expect(device?.status).toBe('booting');
    });

    it('should not control unauthorized device', async () => {
      jarvis.catalog.updateDevice(deviceId, { authorized: false });
      
      const result = await jarvis.control.turnOn(deviceId);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('NOT_AUTHORIZED');
    });

    it('should not control device without capability', async () => {
      const limitedDevice: Device = {
        id: 'limited-001',
        name: 'Limited Device',
        manufacturer: 'Test',
        model: 'Device',
        category: 'computer',
        status: 'off',
        connection: 'local_network',
        capabilities: {
          status: true,
          wake: false,
          shutdown: false,
          restart: false,
          standby: false,
        },
        authorized: true,
        lastSeen: new Date().toISOString(),
      };
      
      jarvis.catalog.addDevice(limitedDevice);
      
      // Test standby capability check
      const result = await jarvis.control.standby('limited-001');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('CAPABILITY_NOT_SUPPORTED');
    });

    it('should get device info', async () => {
      const result = await jarvis.control.getInfo(deviceId);
      
      expect(result.success).toBe(true);
      expect(result.text).toContain('Control Test PC');
      expect(result.text).toContain('Test');
    });
  });

  describe('Voice Command Integration', () => {
    let deviceId: string;

    beforeEach(() => {
      deviceId = 'voice-test-001';
      const device: Device = {
        id: deviceId,
        name: 'Mon PC',
        manufacturer: 'Test',
        model: 'PC',
        category: 'computer',
        status: 'off',
        connection: 'local_network',
        capabilities: {
          status: true,
          wake: true,
          shutdown: true,
          restart: true,
          standby: true,
        },
        authorized: true,
        lastSeen: new Date().toISOString(),
      };
      jarvis.catalog.addDevice(device);
    });

    it('should process "allume mon PC" command', async () => {
      const result = await jarvis.voice.processCommand('allume mon PC');
      
      expect(result.success).toBe(true);
      expect(result.text).toContain('allumé');
      
      const device = jarvis.catalog.getDevice(deviceId);
      expect(device?.status).toBe('on');
    });

    it('should process "éteins mon PC" command', async () => {
      await jarvis.control.turnOn(deviceId);
      const result = await jarvis.voice.processCommand('éteins mon PC');
      
      expect(result.success).toBe(true);
      expect(result.text).toContain('éteint');
      
      const device = jarvis.catalog.getDevice(deviceId);
      expect(device?.status).toBe('off');
    });

    it('should process "mes appareils" command', async () => {
      const result = await jarvis.voice.processCommand('mes appareils');
      
      expect(result.success).toBe(true);
      expect(result.text).toContain('appareil');
      expect(result.text).toContain('Mon PC');
    });

    it('should process "aide" command', async () => {
      const result = await jarvis.voice.processCommand('aide');
      
      expect(result.success).toBe(true);
      expect(result.text).toContain('Commandes disponibles');
    });

    it('should handle unknown command', async () => {
      const result = await jarvis.voice.processCommand('commande inconnue');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('UNKNOWN_INTENT');
    });

    it('should handle device not found', async () => {
      const result = await jarvis.voice.processCommand('allume la PlayStation');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('DEVICE_NOT_FOUND');
    });

    it('should process "éteins tout" command', async () => {
      await jarvis.control.turnOn(deviceId);
      
      const result = await jarvis.voice.processCommand('éteins tout');
      
      expect(result.success).toBe(true);
      
      const device = jarvis.catalog.getDevice(deviceId);
      expect(device?.status).toBe('off');
    });
  });
});
