/**
 * Base de données persistante des appareils réseau
 * Utilise IndexedDB pour stocker les appareils détectés et leur configuration
 */

export interface DeviceRecord {
  id: string;
  customName: string;
  ip: string;
  mac?: string;
  manufacturer?: string;
  model?: string;
  deviceType: string;
  category: string;
  services: string[];
  sources: string[];
  confidence: number;
  addedAt: string;
  lastSeen: string;
  permissions: DevicePermission;
  adapterId?: string;
  room?: string;
  notes?: string;
}

export interface DevicePermission {
  allowed: boolean;
  controlAllowed: boolean;
  dataAllowed: boolean;
  grantedAt?: string;
  grantedBy?: string;
}

export interface DatabaseStats {
  totalDevices: number;
  onlineDevices: number;
  offlineDevices: number;
  unknownDevices: number;
  categories: Record<string, number>;
}

const DB_NAME = 'seuli-os-devices';
const DB_VERSION = 1;
const STORE_NAME = 'devices';

class DeviceDatabase {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    
    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      
      request.onerror = () => {
        reject(new Error('Impossible d\'ouvrir la base de données'));
      };
      
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('ip', 'ip', { unique: false });
          store.createIndex('mac', 'mac', { unique: true });
          store.createIndex('category', 'category', { unique: false });
          store.createIndex('lastSeen', 'lastSeen', { unique: false });
        }
      };
    });
    
    return this.initPromise;
  }

  private async getStore(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    await this.init();
    if (!this.db) throw new Error('Base de données non initialisée');
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORE_NAME, mode);
      const store = transaction.objectStore(STORE_NAME);
      transaction.oncomplete = () => resolve(store);
      transaction.onerror = () => reject(new Error('Erreur de transaction'));
    });
  }

  async addDevice(device: DeviceRecord): Promise<DeviceRecord> {
    const store = await this.getStore('readwrite');
    return new Promise((resolve, reject) => {
      const request = store.add(device);
      request.onsuccess = () => resolve(device);
      request.onerror = () => reject(new Error('Impossible d\'ajouter l\'appareil'));
    });
  }

  async updateDevice(device: DeviceRecord): Promise<DeviceRecord> {
    const store = await this.getStore('readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(device);
      request.onsuccess = () => resolve(device);
      request.onerror = () => reject(new Error('Impossible de mettre à jour l\'appareil'));
    });
  }

  async getDevice(id: string): Promise<DeviceRecord | undefined> {
    const store = await this.getStore('readonly');
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Impossible de récupérer l\'appareil'));
    });
  }

  async getDeviceByIP(ip: string): Promise<DeviceRecord | undefined> {
    const store = await this.getStore('readonly');
    const index = store.index('ip');
    return new Promise((resolve, reject) => {
      const request = index.get(ip);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Impossible de récupérer l\'appareil par IP'));
    });
  }

  async getDeviceByMAC(mac: string): Promise<DeviceRecord | undefined> {
    const store = await this.getStore('readonly');
    const index = store.index('mac');
    return new Promise((resolve, reject) => {
      const request = index.get(mac);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Impossible de récupérer l\'appareil par MAC'));
    });
  }

  async getAllDevices(): Promise<DeviceRecord[]> {
    const store = await this.getStore('readonly');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Impossible de récupérer les appareils'));
    });
  }

  async deleteDevice(id: string): Promise<void> {
    const store = await this.getStore('readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Impossible de supprimer l\'appareil'));
    });
  }

  async getStats(): Promise<DatabaseStats> {
    const devices = await this.getAllDevices();
    const now = Date.now();
    const ONLINE_THRESHOLD = 5 * 60 * 1000; // 5 minutes

    const categories: Record<string, number> = {};
    let online = 0;
    let offline = 0;
    let unknown = 0;

    devices.forEach(device => {
      categories[device.category] = (categories[device.category] || 0) + 1;
      
      const lastSeenTime = new Date(device.lastSeen).getTime();
      if (now - lastSeenTime < ONLINE_THRESHOLD) {
        online++;
      } else {
        offline++;
      }

      if (device.deviceType === 'unknown') {
        unknown++;
      }
    });

    return {
      totalDevices: devices.length,
      onlineDevices: online,
      offlineDevices: offline,
      unknownDevices: unknown,
      categories,
    };
  }

  async updateLastSeen(id: string): Promise<void> {
    const device = await this.getDevice(id);
    if (device) {
      device.lastSeen = new Date().toISOString();
      await this.updateDevice(device);
    }
  }
}

export const deviceDB = new DeviceDatabase();
