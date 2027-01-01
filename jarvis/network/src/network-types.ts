// SEULI OS JARVIS — Types réseau

export type DiscoveryMethod = 'arp' | 'mdns' | 'ssdp' | 'dhcp' | 'webrtc' | 'manual';

export type DeviceType =
  | 'computer-windows'
  | 'computer-linux'
  | 'computer-macos'
  | 'console-ps4'
  | 'console-ps5'
  | 'console-xbox'
  | 'television'
  | 'smartphone'
  | 'tablet'
  | 'printer'
  | 'router'
  | 'iot'
  | 'unknown';

export type DeviceStatus = 'online' | 'offline' | 'unknown';

export interface NetworkInterface {
  name: string;
  address: string;
  subnet: string;
  mac?: string;
  active: boolean;
}

export interface DiscoveredDevice {
  id: string;
  ip: string;
  mac?: string;
  hostname?: string;
  manufacturer?: string;
  deviceType: DeviceType;
  status: DeviceStatus;
  discoveryMethod: DiscoveryMethod;
  confidence: number; // 0-100
  lastSeen: string;
  sources: string[];
  services: string[];
}

export interface ScanResult {
  timestamp: string;
  duration: number;
  devicesFound: number;
  interfaces: NetworkInterface[];
  devices: DiscoveredDevice[];
  errors: string[];
}

export interface ScanConfig {
  timeout?: number; // ms
  maxRetries?: number;
  enableARP?: boolean;
  enableMDNS?: boolean;
  enableSSDP?: boolean;
  enableWebRTC?: boolean;
}
