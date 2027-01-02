/**
 * SEULI OS — Device Adapter Interface
 * Contrat que chaque adaptateur d'appareil DOIT implémenter
 */

import {
  DeviceAdapter,
  DeviceCapability,
  ManagedDevice,
  ControlResult,
} from './types';

/**
 * Registry central des adaptateurs disponibles
 * Chaque adaptateur s'enregistre ici au démarrage
 */
export class AdapterRegistry {
  private adapters: Map<string, DeviceAdapter> = new Map();

  /**
   * Enregistre un adaptateur
   */
  register(adapter: DeviceAdapter): void {
    if (this.adapters.has(adapter.id)) {
      throw new Error(`Adaptateur déjà enregistré: ${adapter.id}`);
    }
    this.adapters.set(adapter.id, adapter);
    console.log(`[AdapterRegistry] Adaptateur enregistré: ${adapter.name} (${adapter.id})`);
  }

  /**
   * Désenregistre un adaptateur
   */
  unregister(adapterId: string): void {
    this.adapters.delete(adapterId);
  }

  /**
   * Récupère un adaptateur par ID
   */
  get(adapterId: string): DeviceAdapter | undefined {
    return this.adapters.get(adapterId);
  }

  /**
   * Liste tous les adaptateurs disponibles
   */
  getAll(): DeviceAdapter[] {
    return Array.from(this.adapters.values());
  }

  /**
   * Trouve l'adaptateur compatible avec un appareil
   * Retourne null si aucun adaptateur ne peut gérer cet appareil
   */
  findCompatible(device: Partial<ManagedDevice>): DeviceAdapter | null {
    for (const adapter of this.adapters.values()) {
      if (adapter.canHandle(device)) {
        return adapter;
      }
    }
    return null;
  }

  /**
   * Liste les adaptateurs compatibles avec un appareil
   */
  findAllCompatible(device: Partial<ManagedDevice>): DeviceAdapter[] {
    return Array.from(this.adapters.values()).filter(adapter => adapter.canHandle(device));
  }

  /**
   * Vérifie si un adaptateur existe
   */
  has(adapterId: string): boolean {
    return this.adapters.has(adapterId);
  }

  /**
   * Compte les adaptateurs enregistrés
   */
  get count(): number {
    return this.adapters.size;
  }
}

/**
 * Instance globale du registry
 */
export const adapterRegistry = new AdapterRegistry();
