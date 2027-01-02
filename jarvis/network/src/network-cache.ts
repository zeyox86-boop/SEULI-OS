// SEULI OS JARVIS — Cache de découverte réseau

import { DiscoveredDevice } from './network-types';

interface CacheEntry {
  device: DiscoveredDevice;
  lastUpdated: number;
  scanCount: number;
}

export class NetworkCache {
  private cache: Map<string, CacheEntry> = new Map();
  private insertionOrder: string[] = []; // Pour suivre l'ordre d'insertion
  private maxAge: number; // en millisecondes
  private maxSize: number;

  constructor(maxAgeMinutes: number = 30, maxSize: number = 1000) {
    this.maxAge = maxAgeMinutes * 60 * 1000;
    this.maxSize = maxSize;
  }

  // Ajouter ou mettre à jour un appareil dans le cache
  add(device: DiscoveredDevice): void {
    const existing = this.cache.get(device.ip);
    
    if (existing) {
      existing.device = this.mergeDevices(existing.device, device);
      existing.lastUpdated = Date.now();
      existing.scanCount++;
    } else {
      // Vérifier la taille du cache
      while (this.cache.size >= this.maxSize) {
        this.evictOldest();
      }
      
      this.cache.set(device.ip, {
        device,
        lastUpdated: Date.now(),
        scanCount: 1,
      });
      this.insertionOrder.push(device.ip);
    }
  }

  // Obtenir un appareil du cache
  get(ip: string): DiscoveredDevice | undefined {
    const entry = this.cache.get(ip);
    
    if (!entry) {
      return undefined;
    }
    
    // Vérifier si l'entrée est expirée
    if (Date.now() - entry.lastUpdated > this.maxAge) {
      this.cache.delete(ip);
      return undefined;
    }
    
    return entry.device;
  }

  // Obtenir tous les appareils du cache
  getAll(): DiscoveredDevice[] {
    this.cleanExpired();
    return Array.from(this.cache.values())
      .map(entry => entry.device)
      .sort((a, b) => a.ip.localeCompare(b.ip));
  }

  // Supprimer un appareil du cache
  remove(ip: string): boolean {
    const idx = this.insertionOrder.indexOf(ip);
    if (idx > -1) {
      this.insertionOrder.splice(idx, 1);
    }
    return this.cache.delete(ip);
  }

  // Vider le cache
  clear(): void {
    this.cache.clear();
    this.insertionOrder = [];
  }

  // Vérifier si un appareil existe déjà
  has(ip: string): boolean {
    const entry = this.cache.get(ip);
    if (!entry) return false;
    
    if (Date.now() - entry.lastUpdated > this.maxAge) {
      this.cache.delete(ip);
      return false;
    }
    
    return true;
  }

  // Obtenir les statistiques du cache
  getStats(): {
    totalDevices: number;
    expiredDevices: number;
    averageScanCount: number;
  } {
    let expiredCount = 0;
    let totalScans = 0;
    
    this.cache.forEach(entry => {
      if (Date.now() - entry.lastUpdated > this.maxAge) {
        expiredCount++;
      }
      totalScans += entry.scanCount;
    });
    
    return {
      totalDevices: this.cache.size,
      expiredDevices: expiredCount,
      averageScanCount: this.cache.size > 0 ? totalScans / this.cache.size : 0,
    };
  }

  // Nettoyer les entrées expirées
  private cleanExpired(): void {
    const now = Date.now();
    this.cache.forEach((entry, ip) => {
      if (now - entry.lastUpdated > this.maxAge) {
        this.cache.delete(ip);
      }
    });
  }

  // Évincer les entrées les plus anciennes (FIFO)
  private evictOldest(): void {
    // Utiliser l'ordre d'insertion pour évicer le plus ancien
    while (this.insertionOrder.length > 0) {
      const oldestIp = this.insertionOrder.shift();
      if (oldestIp && this.cache.has(oldestIp)) {
        this.cache.delete(oldestIp);
        return;
      }
    }
  }

  // Fusionner les informations de deux appareils
  private mergeDevices(existing: DiscoveredDevice, newDevice: DiscoveredDevice): DiscoveredDevice {
    return {
      ...existing,
      // Utiliser les informations les plus récentes
      lastSeen: newDevice.lastSeen,
      status: newDevice.status,
      
      // Fusionner les sources
      sources: [...new Set([...existing.sources, ...newDevice.sources])],
      
      // Fusionner les services
      services: [...new Set([...existing.services, ...newDevice.services])],
      
      // Utiliser la confiance la plus élevée
      confidence: Math.max(existing.confidence, newDevice.confidence),
      
      // Utiliser les informations les plus récentes
      mac: existing.mac || newDevice.mac,
      hostname: newDevice.hostname || existing.hostname,
      manufacturer: newDevice.manufacturer || existing.manufacturer,
      deviceType: existing.deviceType !== 'unknown' ? existing.deviceType : newDevice.deviceType,
    };
  }
}
