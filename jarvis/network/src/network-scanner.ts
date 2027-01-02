// SEULI OS JARVIS — Scanner réseau local
// ATTENTION : Ce scanner utilise les APIs disponibles dans le navigateur.
// Certaines méthodes (ARP, multicast UDP) nécessitent un backend système (Tauri/Rust).

import { DiscoveredDevice, ScanResult, ScanConfig, NetworkInterface, DeviceType } from './network-types';

export class NetworkScanner {
  private isScanning = false;
  private scanTimeout: number | null = null;
  private discoveredDevices: Map<string, DiscoveredDevice> = new Map();

  constructor(private config: ScanConfig = {}) {}

  // Détecter les interfaces réseau actives
  async detectInterfaces(): Promise<NetworkInterface[]> {
    const interfaces: NetworkInterface[] = [];

    try {
      // Méthode 1 : Utiliser WebRTC pour obtenir l'adresse IP locale
      const ip = await this.getLocalIPViaWebRTC();
      if (ip) {
        interfaces.push({
          name: 'primary',
          address: ip,
          subnet: this.getSubnet(ip),
          active: true,
        });
      }

      // Méthode 2 : Navigator.connection API (limitée)
      if ('connection' in navigator) {
        const conn = (navigator as any).connection;
        if (conn) {
          console.log('Network type:', conn.effectiveType);
        }
      }
    } catch (error) {
      console.error('Interface detection failed:', error);
    }

    return interfaces;
  }

  // Obtenir l'adresse IP locale via WebRTC
  private getLocalIPViaWebRTC(): Promise<string | null> {
    return new Promise((resolve) => {
      try {
        const pc = new RTCPeerConnection({ iceServers: [] });
        pc.createDataChannel('');
        pc.onicecandidate = (e) => {
          if (!e.candidate) {
            pc.close();
            return;
          }
          const ip = this.extractIPFromCandidate(e.candidate.candidate);
          if (ip && ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
            pc.close();
            resolve(ip);
          }
        };
        pc.createOffer().then((offer) => pc.setLocalDescription(offer));
        
        setTimeout(() => {
          pc.close();
          resolve(null);
        }, 1000);
      } catch (error) {
        resolve(null);
      }
    });
  }

  // Extraire l'adresse IP d'un candidat ICE
  private extractIPFromCandidate(candidate: string): string {
    const match = candidate.match(/([0-9]{1,3}\.){3}[0-9]{1,3}/);
    return match ? match[0] : '';
  }

  // Calculer le sous-réseau
  private getSubnet(ip: string): string {
    const parts = ip.split('.');
    parts[3] = '0/24';
    return parts.join('.');
  }

  // Scanner le réseau local
  async scan(): Promise<ScanResult> {
    if (this.isScanning) {
      throw new Error('Scan already in progress');
    }

    this.isScanning = true;
    this.discoveredDevices.clear();

    const startTime = Date.now();
    const errors: string[] = [];
    const interfaces = await this.detectInterfaces();

    try {
      // Étape 1 : Scanner via WebRTC
      await this.scanWebRTC(errors);

      // Étape 2 : Scanner via mDNS (si disponible)
      if (this.config.enableMDNS !== false) {
        await this.scanMDNS(errors);
      }

      // Étape 3 : Scanner via SSDP (si disponible)
      if (this.config.enableSSDP !== false) {
        await this.scanSSDP(errors);
      }

      // Étape 4 : Ping des adresses courantes du sous-réseau
      if (interfaces.length > 0) {
        await this.scanLocalSubnet(interfaces[0], errors);
      }
    } finally {
      this.isScanning = false;
    }

    const duration = Date.now() - startTime;
    const devices = Array.from(this.discoveredDevices.values());

    return {
      timestamp: new Date().toISOString(),
      duration,
      devicesFound: devices.length,
      interfaces,
      devices,
      errors,
    };
  }

  // Arrêter le scan en cours
  stopScan(): void {
    if (this.scanTimeout) {
      clearTimeout(this.scanTimeout);
      this.scanTimeout = null;
    }
    this.isScanning = false;
  }

  // Scanner via WebRTC
  private async scanWebRTC(errors: string[]): Promise<void> {
    try {
      const ip = await this.getLocalIPViaWebRTC();
      if (ip) {
        this.addDevice({
          id: `webrtc-${ip}`,
          ip,
          hostname: 'localhost',
          deviceType: 'computer-windows',
          status: 'online',
          discoveryMethod: 'webrtc',
          confidence: 70,
          lastSeen: new Date().toISOString(),
          sources: ['WebRTC'],
          services: [],
        });
      }
    } catch (error) {
      errors.push(`WebRTC scan failed: ${error}`);
    }
  }

  // Scanner via mDNS (limité en navigateur)
  private async scanMDNS(errors: string[]): Promise<void> {
    // NOTE : mDNS multicast n'est pas directement accessible depuis le navigateur
    // Cette méthode nécessite un backend Tauri/Rust pour être complète
    errors.push('mDNS scan: Requires Tauri backend for full functionality');
  }

  // Scanner via SSDP (limité en navigateur)
  private async scanSSDP(errors: string[]): Promise<void> {
    // NOTE : SSDP utilise UDP multicast, limité en navigateur
    // Tentative via fetch sur des adresses UPnP courantes
    const upnpAddresses = [
      'http://192.168.1.1:1900',
      'http://192.168.0.1:1900',
      'http://192.168.1.254:1900',
    ];

    for (const address of upnpAddresses) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        
        await fetch(address, { 
          method: 'GET',
          signal: controller.signal,
          mode: 'no-cors'
        });
        
        clearTimeout(timeoutId);
      } catch (error) {
        // Timeout ou erreur attendue
      }
    }
    
    errors.push('SSDP scan: Limited functionality in browser environment');
  }

  // Scanner le sous-réseau local
  private async scanLocalSubnet(
    interface_: NetworkInterface,
    errors: string[]
  ): Promise<void> {
    // NOTE : Le ping réseau n'est pas possible directement depuis le navigateur
    // Cette méthode nécessite un backend Tauri/Rust
    errors.push('Local subnet scan: Requires Tauri backend for ICMP ping');
  }

  // Ajouter un appareil détecté
  private addDevice(device: DiscoveredDevice): void {
    const existing = this.discoveredDevices.get(device.ip);
    
    if (existing) {
      // Fusionner les informations
      existing.sources = [...new Set([...existing.sources, ...device.sources])];
      existing.services = [...new Set([...existing.services, ...device.services])];
      existing.lastSeen = new Date().toISOString();
      
      // Utiliser la confiance la plus élevée
      if (device.confidence > existing.confidence) {
        existing.confidence = device.confidence;
      }
    } else {
      this.discoveredDevices.set(device.ip, device);
    }
  }

  // Obtenir les appareils découverts
  getDiscoveredDevices(): DiscoveredDevice[] {
    return Array.from(this.discoveredDevices.values());
  }

  // Vérifier si un scan est en cours
  getIsScanning(): boolean {
    return this.isScanning;
  }
}
