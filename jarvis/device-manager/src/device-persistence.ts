/**
 * SEULI OS — Device Persistence
 * Sauvegarde et restauration des appareils via IndexedDB
 */

import { ManagedDevice, CustomCommand, Scenario } from './types';

const DB_NAME = 'seuli-os-device-manager';
const DB_VERSION = 2;
const STORE_DEVICES = 'devices';
const STORE_COMMANDS = 'custom_commands';
const STORE_SCENARIOS = 'scenarios';

export class DevicePersistence {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(new Error('Impossible d\'ouvrir la base de données'));
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Store appareils
        if (!db.objectStoreNames.contains(STORE_DEVICES)) {
          const store = db.createObjectStore(STORE_DEVICES, { keyPath: 'id' });
          store.createIndex('mac', 'mac', { unique: true });
          store.createIndex('ip', 'ip', { unique: false });
          store.createIndex('category', 'category', { unique: false });
          store.createIndex('room', 'room', { unique: false });
        }

        // Store commandes personnalisées
        if (!db.objectStoreNames.contains(STORE_COMMANDS)) {
          const store = db.createObjectStore(STORE_COMMANDS, { keyPath: 'id' });
          store.createIndex('deviceId', 'deviceId', { unique: false });
        }

        // Store scénarios
        if (!db.objectStoreNames.contains(STORE_SCENARIOS)) {
          const store = db.createObjectStore(STORE_SCENARIOS, { keyPath: 'id' });
          store.createIndex('enabled', 'enabled', { unique: false });
        }
      };
    });

    return this.initPromise;
  }

  private async getStore(name: string, mode: IDBTransactionMode): Promise<IDBObjectStore> {
    await this.init();
    if (!this.db) throw new Error('Base de données non initialisée');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(name, mode);
      const store = transaction.objectStore(name);
      transaction.oncomplete = () => resolve(store);
      transaction.onerror = () => reject(new Error('Erreur de transaction'));
    });
  }

  // === APPAREILS ===

  async saveDevice(device: ManagedDevice): Promise<void> {
    const store = await this.getStore(STORE_DEVICES, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(device);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Impossible de sauvegarder l\'appareil'));
    });
  }

  async loadDevice(id: string): Promise<ManagedDevice | undefined> {
    const store = await this.getStore(STORE_DEVICES, 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Impossible de charger l\'appareil'));
    });
  }

  async loadAllDevices(): Promise<ManagedDevice[]> {
    const store = await this.getStore(STORE_DEVICES, 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Impossible de charger les appareils'));
    });
  }

  async deleteDevice(id: string): Promise<void> {
    const store = await this.getStore(STORE_DEVICES, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Impossible de supprimer l\'appareil'));
    });
  }

  async clearDevices(): Promise<void> {
    const store = await this.getStore(STORE_DEVICES, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Impossible de vider les appareils'));
    });
  }

  // === COMMANDES PERSONNALISÉES ===

  async saveCommand(command: CustomCommand): Promise<void> {
    const store = await this.getStore(STORE_COMMANDS, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(command);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Impossible de sauvegarder la commande'));
    });
  }

  async loadAllCommands(): Promise<CustomCommand[]> {
    const store = await this.getStore(STORE_COMMANDS, 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Impossible de charger les commandes'));
    });
  }

  async deleteCommand(id: string): Promise<void> {
    const store = await this.getStore(STORE_COMMANDS, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Impossible de supprimer la commande'));
    });
  }

  // === SCÉNARIOS ===

  async saveScenario(scenario: Scenario): Promise<void> {
    const store = await this.getStore(STORE_SCENARIOS, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(scenario);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Impossible de sauvegarder le scénario'));
    });
  }

  async loadAllScenarios(): Promise<Scenario[]> {
    const store = await this.getStore(STORE_SCENARIOS, 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Impossible de charger les scénarios'));
    });
  }

  async deleteScenario(id: string): Promise<void> {
    const store = await this.getStore(STORE_SCENARIOS, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Impossible de supprimer le scénario'));
    });
  }
}

export const devicePersistence = new DevicePersistence();
