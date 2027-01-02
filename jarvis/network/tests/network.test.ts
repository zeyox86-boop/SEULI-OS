// SEULI OS JARVIS — Tests du module réseau

import { describe, it, expect, beforeEach } from 'vitest';
import { NetworkScanner } from '../src/network-scanner';
import { DeviceIdentifier } from '../src/device-identification';
import { NetworkCache } from '../src/network-cache';
import { NetworkPermissions } from '../src/network-permissions';
import { DiscoveredDevice, DeviceType } from '../src/network-types';

describe('NetworkScanner', () => {
  let scanner: NetworkScanner;

  beforeEach(() => {
    scanner = new NetworkScanner({
      timeout: 1000,
      enableMDNS: false,
      enableSSDP: false,
    });
  });

  it('should detect network interfaces', async () => {
    const interfaces = await scanner.detectInterfaces();
    // WebRTC peut ne pas fonctionner en environnement de test
    expect(interfaces).toBeInstanceOf(Array);
  });

  it('should not allow concurrent scans', async () => {
    const scanPromise = scanner.scan();
    
    await expect(scanner.scan()).rejects.toThrow('Scan already in progress');
    
    await scanPromise;
  });

  it('should return scan results', async () => {
    const result = await scanner.scan();
    
    expect(result).toHaveProperty('timestamp');
    expect(result).toHaveProperty('duration');
    expect(result).toHaveProperty('devicesFound');
    expect(result).toHaveProperty('interfaces');
    expect(result).toHaveProperty('devices');
    expect(result).toHaveProperty('errors');
  });

  it('should track scanning state', () => {
    expect(scanner.getIsScanning()).toBe(false);
  });

  it('should stop scan when requested', async () => {
    const scanPromise = scanner.scan();
    scanner.stopScan();
    
    const result = await scanPromise;
    expect(result).toBeDefined();
  });

  it('should return discovered devices', async () => {
    await scanner.scan();
    const devices = scanner.getDiscoveredDevices();
    expect(devices).toBeInstanceOf(Array);
  });
});

describe('DeviceIdentifier', () => {
  it('should identify PlayStation by hostname', () => {
    const result = DeviceIdentifier.identify({
      hostname: 'PS5-12345',
    });

    expect(result.deviceType).toBe('console-ps5');
    expect(result.manufacturer).toBe('Sony');
    expect(result.confidence).toBeGreaterThan(0);
    expect(result.sources).toContain('hostname pattern');
  });

  it('should identify PlayStation 4 by hostname', () => {
    const result = DeviceIdentifier.identify({
      hostname: 'PS4-67890',
    });

    expect(result.deviceType).toBe('console-ps4');
    expect(result.manufacturer).toBe('Sony');
  });

  it('should identify Xbox by hostname', () => {
    const result = DeviceIdentifier.identify({
      hostname: 'Xbox-One-X',
    });

    expect(result.deviceType).toBe('console-xbox');
    expect(result.manufacturer).toBe('Microsoft');
  });

  it('should identify Windows computer by hostname', () => {
    const result = DeviceIdentifier.identify({
      hostname: 'DESKTOP-ABC123',
    });

    expect(result.deviceType).toBe('computer-windows');
  });

  it('should identify Mac by hostname', () => {
    const result = DeviceIdentifier.identify({
      hostname: 'MacBook-Pro.local',
    });

    expect(result.deviceType).toBe('computer-macos');
    expect(result.manufacturer).toBe('Apple');
  });

  it('should identify Samsung TV by hostname', () => {
    const result = DeviceIdentifier.identify({
      hostname: 'Samsung-TV-2024',
    });

    expect(result.deviceType).toBe('television');
    expect(result.manufacturer).toBe('Samsung');
  });

  it('should identify router by hostname', () => {
    const result = DeviceIdentifier.identify({
      hostname: 'router',
    });

    expect(result.deviceType).toBe('router');
  });

  it('should identify printer by hostname', () => {
    const result = DeviceIdentifier.identify({
      hostname: 'HP-Printer-Office',
    });

    expect(result.deviceType).toBe('printer');
    expect(result.manufacturer).toBe('HP');
  });

  it('should return unknown for unrecognized hostname', () => {
    const result = DeviceIdentifier.identify({
      hostname: 'unknown-device',
    });

    expect(result.deviceType).toBe('unknown');
  });

  it('should identify by MAC prefix', () => {
    const result = DeviceIdentifier.identify({
      mac: '00:04:1F:AA:BB:CC',
    });

    expect(result.manufacturer).toBe('Sony');
    expect(result.sources).toContain('MAC prefix');
  });

  it('should identify by SMB service', () => {
    const result = DeviceIdentifier.identify({
      services: ['smb', 'http'],
    });

    expect(result.deviceType).toBe('computer-windows');
    expect(result.sources).toContain('service detection');
  });

  it('should format device type correctly', () => {
    expect(DeviceIdentifier.formatDeviceType('console-ps5')).toBe('PlayStation 5');
    expect(DeviceIdentifier.formatDeviceType('television')).toBe('Télévision');
    expect(DeviceIdentifier.formatDeviceType('unknown')).toBe('Appareil inconnu');
  });

  it('should return correct device icons', () => {
    expect(DeviceIdentifier.getDeviceIcon('console-ps5')).toBe('🎮');
    expect(DeviceIdentifier.getDeviceIcon('television')).toBe('📺');
    expect(DeviceIdentifier.getDeviceIcon('unknown')).toBe('❓');
  });

  it('should combine multiple identification sources', () => {
    const result = DeviceIdentifier.identify({
      hostname: 'PS5-12345',
      mac: '3C:07:71:AA:BB:CC',
    });

    expect(result.sources.length).toBeGreaterThanOrEqual(2);
    expect(result.confidence).toBeGreaterThan(60);
  });
});

describe('NetworkCache', () => {
  let cache: NetworkCache;

  beforeEach(() => {
    cache = new NetworkCache(30, 100);
  });

  const createTestDevice = (ip: string): DiscoveredDevice => ({
    id: `device-${ip}`,
    ip,
    deviceType: 'unknown',
    status: 'online',
    discoveryMethod: 'webrtc',
    confidence: 50,
    lastSeen: new Date().toISOString(),
    sources: ['test'],
    services: [],
  });

  it('should add devices to cache', () => {
    const device = createTestDevice('192.168.1.100');
    cache.add(device);
    
    expect(cache.has('192.168.1.100')).toBe(true);
  });

  it('should retrieve devices from cache', () => {
    const device = createTestDevice('192.168.1.100');
    cache.add(device);
    
    const retrieved = cache.get('192.168.1.100');
    expect(retrieved).toBeDefined();
    expect(retrieved?.ip).toBe('192.168.1.100');
  });

  it('should return undefined for missing devices', () => {
    const retrieved = cache.get('192.168.1.999');
    expect(retrieved).toBeUndefined();
  });

  it('should update existing devices', () => {
    const device1 = createTestDevice('192.168.1.100');
    device1.hostname = 'old-name';
    cache.add(device1);
    
    const device2 = createTestDevice('192.168.1.100');
    device2.hostname = 'new-name';
    cache.add(device2);
    
    const retrieved = cache.get('192.168.1.100');
    expect(retrieved?.hostname).toBe('new-name');
  });

  it('should merge device sources', () => {
    const device1 = createTestDevice('192.168.1.100');
    device1.sources = ['webrtc'];
    cache.add(device1);
    
    const device2 = createTestDevice('192.168.1.100');
    device2.sources = ['mdns'];
    cache.add(device2);
    
    const retrieved = cache.get('192.168.1.100');
    expect(retrieved?.sources).toContain('webrtc');
    expect(retrieved?.sources).toContain('mdns');
  });

  it('should remove devices from cache', () => {
    const device = createTestDevice('192.168.1.100');
    cache.add(device);
    
    cache.remove('192.168.1.100');
    expect(cache.has('192.168.1.100')).toBe(false);
  });

  it('should clear all devices', () => {
    cache.add(createTestDevice('192.168.1.100'));
    cache.add(createTestDevice('192.168.1.101'));
    
    cache.clear();
    expect(cache.getAll()).toHaveLength(0);
  });

  it('should return all devices', () => {
    cache.add(createTestDevice('192.168.1.100'));
    cache.add(createTestDevice('192.168.1.101'));
    
    const all = cache.getAll();
    expect(all).toHaveLength(2);
  });

  it('should return cache stats', () => {
    cache.add(createTestDevice('192.168.1.100'));
    cache.add(createTestDevice('192.168.1.101'));
    
    const stats = cache.getStats();
    expect(stats.totalDevices).toBe(2);
    expect(stats.expiredDevices).toBe(0);
  });

  it('should evict oldest devices when cache is full', () => {
    const smallCache = new NetworkCache(30, 2);
    
    smallCache.add(createTestDevice('192.168.1.1'));
    smallCache.add(createTestDevice('192.168.1.2'));
    smallCache.add(createTestDevice('192.168.1.3'));
    
    expect(smallCache.getAll().length).toBeLessThanOrEqual(2);
  });

  it('should use highest confidence when merging', () => {
    const device1 = createTestDevice('192.168.1.100');
    device1.confidence = 50;
    cache.add(device1);
    
    const device2 = createTestDevice('192.168.1.100');
    device2.confidence = 80;
    cache.add(device2);
    
    const retrieved = cache.get('192.168.1.100');
    expect(retrieved?.confidence).toBe(80);
  });
});

describe('NetworkPermissions', () => {
  let permissions: NetworkPermissions;

  beforeEach(() => {
    permissions = new NetworkPermissions();
  });

  it('should allow scan by default', () => {
    expect(permissions.isScanAllowed()).toBe(true);
  });

  it('should allow local network IPs', () => {
    expect(permissions.isNetworkAllowed('192.168.1.100')).toBe(true);
    expect(permissions.isNetworkAllowed('10.0.0.100')).toBe(true);
    expect(permissions.isNetworkAllowed('172.16.0.100')).toBe(true);
  });

  it('should block non-local IPs', () => {
    expect(permissions.isNetworkAllowed('8.8.8.8')).toBe(false);
    expect(permissions.isNetworkAllowed('1.1.1.1')).toBe(false);
  });

  it('should allow default protocols', () => {
    expect(permissions.isProtocolAllowed('arp')).toBe(true);
    expect(permissions.isProtocolAllowed('mdns')).toBe(true);
    expect(permissions.isProtocolAllowed('ssdp')).toBe(true);
  });

  it('should disable scan when requested', () => {
    permissions.setEnabled(false);
    expect(permissions.isScanAllowed()).toBe(false);
  });

  it('should re-enable scan', () => {
    permissions.setEnabled(false);
    permissions.setEnabled(true);
    expect(permissions.isScanAllowed()).toBe(true);
  });

  it('should add allowed networks', () => {
    permissions.addAllowedNetwork('192.168.100.0/24');
    expect(permissions.isNetworkAllowed('192.168.100.50')).toBe(true);
  });

  it('should remove allowed networks', () => {
    permissions.removeAllowedNetwork('192.168.0.0/16');
    expect(permissions.isNetworkAllowed('192.168.1.100')).toBe(false);
  });

  it('should return permissions object', () => {
    const perms = permissions.getPermissions();
    expect(perms).toHaveProperty('enabled');
    expect(perms).toHaveProperty('allowedNetworks');
    expect(perms).toHaveProperty('allowedProtocols');
  });

  it('should check scan rate limits', () => {
    const result = permissions.canScan();
    expect(result.allowed).toBe(true);
  });

  it('should block scan when disabled', () => {
    permissions.setEnabled(false);
    const result = permissions.canScan();
    expect(result.allowed).toBe(false);
    expect(result.reason).toBeDefined();
  });
});
