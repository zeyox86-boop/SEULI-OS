// SEULI OS JARVIS — Catalogue d'appareils

import { Device, DeviceCategory, DeviceStatus } from './types';

export class DeviceCatalog {
  private devices: Map<string, Device> = new Map();
  private rooms: Map<string, string[]> = new Map();

  // Ajouter un appareil
  addDevice(device: Device): boolean {
    if (this.devices.has(device.id)) {
      console.warn(`Device ${device.id} already exists`);
      return false;
    }

    this.devices.set(device.id, device);
    console.log(`Device added: ${device.name} (${device.id})`);
    return true;
  }

  // Mettre à jour un appareil
  updateDevice(id: string, updates: Partial<Device>): boolean {
    const device = this.devices.get(id);
    if (!device) {
      console.warn(`Device ${id} not found`);
      return false;
    }

    this.devices.set(id, { ...device, ...updates });
    return true;
  }

  // Supprimer un appareil
  removeDevice(id: string): boolean {
    if (!this.devices.has(id)) {
      return false;
    }

    this.devices.delete(id);
    return true;
  }

  // Obtenir un appareil
  getDevice(id: string): Device | undefined {
    return this.devices.get(id);
  }

  // Obtenir tous les appareils
  getAllDevices(): Device[] {
    return Array.from(this.devices.values());
  }

  // Obtenir les appareils par catégorie
  getDevicesByCategory(category: DeviceCategory): Device[] {
    return this.getAllDevices().filter((d) => d.category === category);
  }

  // Obtenir les appareils par statut
  getDevicesByStatus(status: DeviceStatus): Device[] {
    return this.getAllDevices().filter((d) => d.status === status);
  }

  // Obtenir les appareils d'une pièce
  getDevicesByRoom(roomId: string): Device[] {
    const deviceIds = this.rooms.get(roomId) || [];
    return deviceIds
      .map((id) => this.devices.get(id))
      .filter((d): d is Device => d !== undefined);
  }

  // Ajouter un appareil à une pièce
  assignDeviceToRoom(deviceId: string, roomId: string): boolean {
    const device = this.devices.get(deviceId);
    if (!device) {
      return false;
    }

    const currentRoom = Array.from(this.rooms.entries()).find(([_, ids]) =>
      ids.includes(deviceId)
    );

    if (currentRoom) {
      this.removeFromRoom(deviceId, currentRoom[0]);
    }

    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, []);
    }

    this.rooms.get(roomId)!.push(deviceId);
    return true;
  }

  // Retirer un appareil d'une pièce
  private removeFromRoom(deviceId: string, roomId: string): void {
    const deviceIds = this.rooms.get(roomId);
    if (deviceIds) {
      const index = deviceIds.indexOf(deviceId);
      if (index > -1) {
        deviceIds.splice(index, 1);
      }
    }
  }

  // Rechercher un appareil par nom
  findDeviceByName(name: string): Device | undefined {
    const lowerName = name.toLowerCase();
    return this.getAllDevices().find((d) =>
      d.name.toLowerCase().includes(lowerName)
    );
  }

  // Exporter le catalogue
  export(): { devices: Device[]; rooms: Map<string, string[]> } {
    return {
      devices: this.getAllDevices(),
      rooms: this.rooms,
    };
  }

  // Importer un catalogue
  import(data: { devices: Device[]; rooms: Array<[string, string[]]> }): void {
    data.devices.forEach((device) => {
      this.devices.set(device.id, device);
    });

    data.rooms.forEach(([roomId, deviceIds]) => {
      this.rooms.set(roomId, deviceIds);
    });
  }

  // Obtenir le nombre d'appareils
  getDeviceCount(): number {
    return this.devices.size;
  }

  // Obtenir les appareils allumés
  getOnlineDevices(): Device[] {
    return this.getDevicesByStatus('on');
  }

  // Obtenir les appareils hors ligne
  getOfflineDevices(): Device[] {
    return this.getDevicesByStatus('off');
  }

  // Obtenir les appareils autorisés
  getAuthorizedDevices(): Device[] {
    return this.getAllDevices().filter((d) => d.authorized);
  }
}
