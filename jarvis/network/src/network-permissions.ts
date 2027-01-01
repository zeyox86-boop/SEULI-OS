// SEULI OS JARVIS — Gestion des permissions réseau

export interface NetworkPermission {
  enabled: boolean;
  allowedNetworks: string[]; // CIDR notation
  allowedProtocols: string[];
  maxScanRate: number; // scans par minute
  lastGranted: string | null;
}

export class NetworkPermissions {
  private permissions: NetworkPermission;

  constructor() {
    this.permissions = {
      enabled: true,
      allowedNetworks: [
        '192.168.0.0/16',
        '10.0.0.0/8',
        '172.16.0.0/12',
      ],
      allowedProtocols: ['arp', 'mdns', 'ssdp', 'webrtc'],
      maxScanRate: 10, // 10 scans par minute maximum
      lastGranted: new Date().toISOString(),
    };
  }

  // Vérifier si le scan réseau est autorisé
  isScanAllowed(): boolean {
    return this.permissions.enabled;
  }

  // Vérifier si une adresse IP est dans un réseau autorisé
  isNetworkAllowed(ip: string): boolean {
    if (!this.permissions.enabled) {
      return false;
    }

    return this.permissions.allowedNetworks.some(network => {
      return this.ipInNetwork(ip, network);
    });
  }

  // Vérifier si un protocole est autorisé
  isProtocolAllowed(protocol: string): boolean {
    return this.permissions.allowedProtocols.includes(protocol);
  }

  // Activer/désactiver le scan
  setEnabled(enabled: boolean): void {
    this.permissions.enabled = enabled;
    this.permissions.lastGranted = new Date().toISOString();
  }

  // Ajouter un réseau autorisé
  addAllowedNetwork(network: string): void {
    if (!this.permissions.allowedNetworks.includes(network)) {
      this.permissions.allowedNetworks.push(network);
    }
  }

  // Retirer un réseau autorisé
  removeAllowedNetwork(network: string): void {
    this.permissions.allowedNetworks = this.permissions.allowedNetworks.filter(
      n => n !== network
    );
  }

  // Obtenir les permissions actuelles
  getPermissions(): NetworkPermission {
    return { ...this.permissions };
  }

  // Vérifier si une IP est dans un réseau CIDR
  private ipInNetwork(ip: string, network: string): boolean {
    const [networkIp, prefixLength] = network.split('/');
    const prefix = parseInt(prefixLength, 10);
    
    const ipNum = this.ipToNumber(ip);
    const networkNum = this.ipToNumber(networkIp);
    const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
    
    return (ipNum & mask) === (networkNum & mask);
  }

  // Convertir une adresse IP en nombre
  private ipToNumber(ip: string): number {
    return ip.split('.').reduce((acc, octet) => {
      return (acc << 8) + parseInt(octet, 10);
    }, 0) >>> 0;
  }

  // Vérifier si le taux de scan est acceptable
  canScan(): { allowed: boolean; reason?: string } {
    if (!this.permissions.enabled) {
      return { allowed: false, reason: 'Network scanning is disabled' };
    }

    return { allowed: true };
  }
}
