/**
 * SEULI OS — Device Registry
 * Registre central de tous les appareils connus
 * Gère l'ajout, la suppression, la recherche et la détection de doublons
 */

import { ManagedDevice, DeviceCategory, DeviceState } from './types';

export class DeviceRegistry {
  private devices: Map<string, ManagedDevice> = new Map();
  private indexByMAC: Map<string, string> = new Map();
  private indexByIP: Map<string, string> = new Map();
  private indexByHostname: Map<string, string> = new Map();

  /**
   * Enregistre un nouvel appareil
   * Retourne false si un doublon est détecté (même MAC ou même hostname)
   */
  register(device: ManagedDevice): { success: boolean; duplicateOf?: string; reason?: string } {
    // Vérifier doublon par MAC (identifiant permanent)
    if (device.mac) {
      const existingMAC = this.indexByMAC.get(device.mac.toUpperCase());
      if (existingMAC) {
        return {
          success: false,
          duplicateOf: existingMAC,
          reason: `Appareil déjà enregistré avec la MAC ${device.mac}`,
        };
      }
    }

    // Vérifier doublon par hostname
    if (device.hostname) {
      const existingHostname = this.indexByHostname.get(device.hostname.toLowerCase());
      if (existingHostname) {
        return {
          success: false,
          duplicateOf: existingHostname,
          reason: `Appareil déjà enregistré avec le hostname ${device.hostname}`,
        };
      }
    }

    // Enregistrer
    this.devices.set(device.id, device);

    // Mettre à jour les index
    if (device.mac) {
      this.indexByMAC.set(device.mac.toUpperCase(), device.id);
    }
    if (device.ip) {
      this.indexByIP.set(device.ip, device.id);
    }
    if (device.hostname) {
      this.indexByHostname.set(device.hostname.toLowerCase(), device.id);
    }

    return { success: true };
  }

  /**
   * Récupère un appareil par son ID
   */
  get(id: string): ManagedDevice | undefined {
    return this.devices.get(id);
  }

  /**
   * Trouve un appareil par son adresse MAC
   */
  findByMAC(mac: string): ManagedDevice | undefined {
    const id = this.indexByMAC.get(mac.toUpperCase());
    return id ? this.devices.get(id) : undefined;
  }

  /**
   * Trouve un appareil par son adresse IP
   */
  findByIP(ip: string): ManagedDevice | undefined {
    const id = this.indexByIP.get(ip);
    return id ? this.devices.get(id) : undefined;
  }

  /**
   * Trouve un appareil par son hostname
   */
  findByHostname(hostname: string): ManagedDevice | undefined {
    const id = this.indexByHostname.get(hostname.toLowerCase());
    return id ? this.devices.get(id) : undefined;
  }

  /**
   * Trouve un appareil par nom personnalisé (recherche floue)
   */
  findByName(name: string): ManagedDevice | undefined {
    const lower = name.toLowerCase();
    return Array.from(this.devices.values()).find(d =>
      d.customName.toLowerCase().includes(lower)
    );
  }

  /**
   * Met à jour un appareil
   */
  update(id: string, updates: Partial<ManagedDevice>): boolean {
    const device = this.devices.get(id);
    if (!device) return false;

    const updated = { ...device, ...updates, lastSeen: new Date().toISOString() };
    this.devices.set(id, updated);

    // Mettre à jour les index si l'IP ou MAC a changé
    if (updates.mac && updates.mac.toUpperCase() !== device.mac?.toUpperCase()) {
      if (device.mac) this.indexByMAC.delete(device.mac.toUpperCase());
      this.indexByMAC.set(updates.mac.toUpperCase(), id);
    }
    if (updates.ip && updates.ip !== device.ip) {
      if (device.ip) this.indexByIP.delete(device.ip);
      this.indexByIP.set(updates.ip, id);
    }

    return true;
  }

  /**
   * Supprime un appareil
   */
  remove(id: string): boolean {
    const device = this.devices.get(id);
    if (!device) return false;

    // Nettoyer les index
    if (device.mac) this.indexByMAC.delete(device.mac.toUpperCase());
    if (device.ip) this.indexByIP.delete(device.ip);
    if (device.hostname) this.indexByHostname.delete(device.hostname.toLowerCase());

    this.devices.delete(id);
    return true;
  }

  /**
   * Liste tous les appareils
   */
  getAll(): ManagedDevice[] {
    return Array.from(this.devices.values());
  }

  /**
   * Liste les appareils par catégorie
   */
  getByCategory(category: DeviceCategory): ManagedDevice[] {
    return this.getAll().filter(d => d.category === category);
  }

  /**
   * Liste les appareils par état
   */
  getByState(state: DeviceState): ManagedDevice[] {
    return this.getAll().filter(d => d.state === state);
  }

  /**
   * Liste les appareils d'une pièce
   */
  getByRoom(room: string): ManagedDevice[] {
    return this.getAll().filter(d => d.room === room);
  }

  /**
   * Liste les appareils autorisés
   */
  getAuthorized(): ManagedDevice[] {
    return this.getAll().filter(d => d.permissions.controlAllowed);
  }

  /**
   * Identifie un appareil découvert par rapport aux appareils connus
   * Retourne l'appareil existant s'il correspond, null sinon
   */
  identifyDiscovered(discovered: { mac?: string; ip?: string; hostname?: string }): ManagedDevice | null {
    // Priorité 1: MAC (identifiant permanent)
    if (discovered.mac) {
      const device = this.findByMAC(discovered.mac);
      if (device) return device;
    }

    // Priorité 2: Hostname
    if (discovered.hostname) {
      const device = this.findByHostname(discovered.hostname);
      if (device) return device;
    }

    // Priorité 3: IP (moins fiable — peut changer via DHCP)
    if (discovered.ip) {
      const device = this.findByIP(discovered.ip);
      if (device) return device;
    }

    return null;
  }

  /**
   * Compte les appareils
   */
  get count(): number {
    return this.devices.size;
  }

  /**
   * Exporte toutes les données (pour persistance)
   */
  export(): Map<string, ManagedDevice> {
    return new Map(this.devices);
  }

  /**
   * Importe des données (depuis persistance)
   */
  import(devices: Iterable<[string, ManagedDevice]>): void {
    for (const [id, device] of devices) {
      this.devices.set(id, device);
      if (device.mac) this.indexByMAC.set(device.mac.toUpperCase(), id);
      if (device.ip) this.indexByIP.set(device.ip, id);
      if (device.hostname) this.indexByHostname.set(device.hostname.toLowerCase(), id);
    }
  }
}

export const deviceRegistry = new DeviceRegistry();
