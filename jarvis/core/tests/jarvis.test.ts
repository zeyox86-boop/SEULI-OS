// SEULI OS JARVIS — Tests unitaires

import { createJarvis } from '../src/index';
import { Device } from '../src/types';

// Créer un appareil de test
function createTestDevice(overrides: Partial<Device> = {}): Device {
  return {
    id: 'test-device-001',
    name: 'Mon PC',
    manufacturer: 'Microsoft',
    model: 'Windows 11 PC',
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
    ...overrides,
  };
}

describe('DeviceCatalog', () => {
  let jarvis: ReturnType<typeof createJarvis>;

  beforeEach(() => {
    jarvis = createJarvis();
  });

  test('should add a device', () => {
    const device = createTestDevice();
    const result = jarvis.catalog.addDevice(device);

    expect(result).toBe(true);
    expect(jarvis.catalog.getDeviceCount()).toBe(1);
  });

  test('should not add duplicate device', () => {
    const device = createTestDevice();
    jarvis.catalog.addDevice(device);

    const result = jarvis.catalog.addDevice(device);
    expect(result).toBe(false);
  });

  test('should get device by id', () => {
    const device = createTestDevice();
    jarvis.catalog.addDevice(device);

    const retrieved = jarvis.catalog.getDevice('test-device-001');
    expect(retrieved?.name).toBe('Mon PC');
  });

  test('should update device', () => {
    const device = createTestDevice();
    jarvis.catalog.addDevice(device);

    jarvis.catalog.updateDevice('test-device-001', { status: 'on' });

    const updated = jarvis.catalog.getDevice('test-device-001');
    expect(updated?.status).toBe('on');
  });

  test('should remove device', () => {
    const device = createTestDevice();
    jarvis.catalog.addDevice(device);

    jarvis.catalog.removeDevice('test-device-001');
    expect(jarvis.catalog.getDeviceCount()).toBe(0);
  });

  test('should find device by name', () => {
    const device = createTestDevice();
    jarvis.catalog.addDevice(device);

    const found = jarvis.catalog.findDeviceByName('Mon PC');
    expect(found?.id).toBe('test-device-001');
  });

  test('should get devices by category', () => {
    jarvis.catalog.addDevice(createTestDevice({ id: '1', category: 'computer' }));
    jarvis.catalog.addDevice(createTestDevice({ id: '2', category: 'television' }));
    jarvis.catalog.addDevice(createTestDevice({ id: '3', category: 'computer' }));

    const computers = jarvis.catalog.getDevicesByCategory('computer');
    expect(computers).toHaveLength(2);
  });

  test('should get devices by status', () => {
    jarvis.catalog.addDevice(createTestDevice({ id: '1', status: 'on' }));
    jarvis.catalog.addDevice(createTestDevice({ id: '2', status: 'off' }));
    jarvis.catalog.addDevice(createTestDevice({ id: '3', status: 'on' }));

    const online = jarvis.catalog.getOnlineDevices();
    expect(online).toHaveLength(2);
  });

  test('should assign device to room', () => {
    const device = createTestDevice();
    jarvis.catalog.addDevice(device);

    const result = jarvis.catalog.assignDeviceToRoom('test-device-001', 'living-room');
    expect(result).toBe(true);
  });
});

describe('DeviceControl', () => {
  let jarvis: ReturnType<typeof createJarvis>;

  beforeEach(() => {
    jarvis = createJarvis();
    jarvis.catalog.addDevice(createTestDevice());
  });

  test('should turn on device', async () => {
    const result = await jarvis.control.turnOn('test-device-001');

    expect(result.success).toBe(true);
    expect(result.text).toContain('allumé');
  });

  test('should turn off device', async () => {
    // First turn it on
    await jarvis.control.turnOn('test-device-001');

    // Then turn it off
    const result = await jarvis.control.turnOff('test-device-001');

    expect(result.success).toBe(true);
    expect(result.text).toContain('éteint');
  });

  test('should not turn on unauthorized device', async () => {
    jarvis.catalog.updateDevice('test-device-001', { authorized: false });

    const result = await jarvis.control.turnOn('test-device-001');

    expect(result.success).toBe(false);
    expect(result.error).toBe('NOT_AUTHORIZED');
  });

  test('should get device info', async () => {
    const result = await jarvis.control.getInfo('test-device-001');

    expect(result.success).toBe(true);
    expect(result.text).toContain('Mon PC');
    expect(result.text).toContain('Microsoft');
  });

  test('should not find non-existent device', async () => {
    const result = await jarvis.control.turnOn('non-existent');

    expect(result.success).toBe(false);
    expect(result.error).toBe('DEVICE_NOT_FOUND');
  });
});

describe('VoiceEngine', () => {
  let jarvis: ReturnType<typeof createJarvis>;

  beforeEach(() => {
    jarvis = createJarvis();
    jarvis.catalog.addDevice(createTestDevice());
  });

  test('should recognize turn on command', async () => {
    const result = await jarvis.voice.processCommand('allume mon PC');

    expect(result.success).toBe(true);
    expect(result.text).toContain('allumé');
  });

  test('should recognize turn off command', async () => {
    const result = await jarvis.voice.processCommand('éteins mon PC');

    expect(result.success).toBe(true);
    expect(result.text).toContain('éteint');
  });

  test('should recognize standby command', async () => {
    const result = await jarvis.voice.processCommand('mets mon PC en veille');

    expect(result.success).toBe(true);
    expect(result.text).toContain('veille');
  });

  test('should recognize restart command', async () => {
    const result = await jarvis.voice.processCommand('redémarre mon PC');

    expect(result.success).toBe(true);
    expect(result.text).toContain('redémarrage');
  });

  test('should recognize status command', async () => {
    const result = await jarvis.voice.processCommand('quel est le statut de mon PC');

    expect(result.success).toBe(true);
    expect(result.text).toContain('Mon PC');
  });

  test('should recognize list devices command', async () => {
    const result = await jarvis.voice.processCommand('mes appareils');

    expect(result.success).toBe(true);
    expect(result.text).toContain('appareil');
  });

  test('should recognize turn off all command', async () => {
    const result = await jarvis.voice.processCommand('éteins tout');

    expect(result.success).toBe(true);
  });

  test('should recognize help command', async () => {
    const result = await jarvis.voice.processCommand('aide');

    expect(result.success).toBe(true);
    expect(result.text).toContain('Commandes disponibles');
  });

  test('should handle unknown command', async () => {
    const result = await jarvis.voice.processCommand('commande inconnue');

    expect(result.success).toBe(false);
    expect(result.error).toBe('UNKNOWN_INTENT');
  });

  test('should handle empty command', async () => {
    const result = await jarvis.voice.processCommand('');

    expect(result.success).toBe(false);
    expect(result.error).toBe('EMPTY_COMMAND');
  });

  test('should handle device not found', async () => {
    const result = await jarvis.voice.processCommand('allume la PlayStation');

    expect(result.success).toBe(false);
    expect(result.error).toBe('DEVICE_NOT_FOUND');
  });
});

describe('Integration', () => {
  let jarvis: ReturnType<typeof createJarvis>;

  beforeEach(() => {
    jarvis = createJarvis();

    // Add multiple devices
    jarvis.catalog.addDevice(
      createTestDevice({
        id: 'pc-001',
        name: 'Mon PC',
        category: 'computer',
        status: 'off',
      })
    );

    jarvis.catalog.addDevice(
      createTestDevice({
        id: 'tv-001',
        name: 'Télévision',
        manufacturer: 'Samsung',
        model: 'Smart TV',
        category: 'television',
        status: 'on',
        capabilities: {
          status: true,
          shutdown: true,
          volume: true,
        },
      })
    );

    jarvis.catalog.addDevice(
      createTestDevice({
        id: 'light-001',
        name: 'Lampes Salon',
        manufacturer: 'Philips',
        model: 'Hue',
        category: 'light',
        status: 'on',
        capabilities: {
          status: true,
          shutdown: true,
          brightness: true,
          color: true,
        },
      })
    );
  });

  test('should control multiple devices', async () => {
    // Turn on PC
    const pcResult = await jarvis.voice.processCommand('allume mon PC');
    expect(pcResult.success).toBe(true);

    // Turn off TV
    const tvResult = await jarvis.voice.processCommand('éteins la télévision');
    expect(tvResult.success).toBe(true);

    // Check status
    const statusResult = await jarvis.voice.processCommand('mes appareils');
    expect(statusResult.success).toBe(true);
  });

  test('should handle complex scenarios', async () => {
    // Turn off everything
    const allOffResult = await jarvis.voice.processCommand('éteins tout');
    expect(allOffResult.success).toBe(true);

    // Check that devices are off
    const offlineDevices = jarvis.catalog.getOfflineDevices();
    expect(offlineDevices.length).toBeGreaterThan(0);
  });

  test('should export and import catalog', () => {
    const exported = jarvis.catalog.export();

    // Create new instance
    const newJarvis = createJarvis();
    newJarvis.catalog.import({
      devices: exported.devices,
      rooms: Array.from(exported.rooms.entries()),
    });

    expect(newJarvis.catalog.getDeviceCount()).toBe(3);
  });
});
