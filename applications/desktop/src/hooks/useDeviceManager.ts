/**
 * SEULI OS — useDeviceManager Hook
 * Connecte l'UI React au Device Manager
 */

import { useState, useEffect, useCallback } from 'react';
import { deviceRegistry } from '../../../../jarvis/device-manager/src/device-registry';
import { deviceControl } from '../../../../jarvis/device-manager/src/device-control';
import { devicePersistence } from '../../../../jarvis/device-manager/src/device-persistence';
import { customCommandManager } from '../../../../jarvis/device-manager/src/custom-commands';
import { adapterRegistry } from '../../../../jarvis/device-manager/src/adapter-interface';
import { processDiscoveredDevice } from '../../../../jarvis/device-manager/src/device-discovery';
import { windowsPCAdapter } from '../../../../jarvis/adapters/windows/windows-adapter';
import { genericNetworkAdapter } from '../../../../jarvis/adapters/generic-network/generic-network-adapter';
import { televisionAdapter } from '../../../../jarvis/adapters/television/television-adapter';
import { ps4Adapter } from '../../../../jarvis/adapters/playstation/ps4-adapter';
import { ps5Adapter } from '../../../../jarvis/adapters/playstation/ps5-adapter';
import { ManagedDevice, ControlResult, CustomCommand, Scenario, DiscoveredNetworkDevice, DeviceCapability } from '../../../../jarvis/device-manager/src/types';

let initialized = false;

async function ensureInitialized() {
  if (initialized) return;
  
  // Enregistrer les adaptateurs
  adapterRegistry.register(windowsPCAdapter);
  adapterRegistry.register(genericNetworkAdapter);
  adapterRegistry.register(televisionAdapter);
  adapterRegistry.register(ps4Adapter as any);
  adapterRegistry.register(ps5Adapter as any);
  
  // Charger la persistance
  await devicePersistence.init();
  const savedDevices = await devicePersistence.loadAllDevices();
  deviceRegistry.import(savedDevices.map(d => [d.id, d] as [string, ManagedDevice]));
  
  // Initialiser les commandes personnalisées
  await customCommandManager.init();
  
  initialized = true;
  console.log('[DeviceManager] Initialisé:', adapterRegistry.count, 'adaptateurs,', deviceRegistry.count, 'appareils');
}

export function useDeviceManager() {
  const [devices, setDevices] = useState<ManagedDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialisation
  useEffect(() => {
    (async () => {
      try {
        await ensureInitialized();
        refreshDevices();
      } catch (err: any) {
        setError(err.message || 'Erreur d\'initialisation');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const refreshDevices = useCallback(() => {
    setDevices(deviceRegistry.getAll());
  }, []);

  // Sauvegarde d'un appareil
  const saveDevice = useCallback(async (device: ManagedDevice) => {
    await devicePersistence.saveDevice(device);
    refreshDevices();
  }, [refreshDevices]);

  // Supprimer un appareil
  const removeDevice = useCallback(async (id: string) => {
    await devicePersistence.deleteDevice(id);
    deviceRegistry.remove(id);
    refreshDevices();
  }, [refreshDevices]);

  // Mettre à jour un appareil
  const updateDevice = useCallback(async (id: string, updates: Partial<ManagedDevice>) => {
    deviceRegistry.update(id, updates);
    const device = deviceRegistry.get(id);
    if (device) await devicePersistence.saveDevice(device);
    refreshDevices();
  }, [refreshDevices]);

  // Traiter les appareils découverts
  const handleDiscovered = useCallback(async (discovered: DiscoveredNetworkDevice[]) => {
    await ensureInitialized();
    const newDevices: ManagedDevice[] = [];

    for (const d of discovered) {
      const result = processDiscoveredDevice(d);
      
      if (result.isKnown && result.knownDeviceId) {
        // Appareil connu — refresh
        continue;
      }

      if (result.device) {
        // Trouver l'adaptateur compatible
        const adapterId = result.device.adapterId;
        result.device.adapterId = adapterId || 'generic-network';

        // Découvrir les capacités via l'adaptateur
        const adapter = adapterRegistry.get(result.device.adapterId);
        if (adapter) {
          const capabilities = await adapter.discoverCapabilities(result.device);
          result.device.capabilities = capabilities;
        }

        newDevices.push(result.device);
      }
    }

    return newDevices;
  }, []);

  // Confirmer l'ajout d'un appareil
  const confirmDevice = useCallback(async (device: ManagedDevice, customName: string, category: string, room?: string) => {
    device.customName = customName;
    device.category = category as any;
    device.room = room;
    device.permissions.controlAllowed = true;
    device.isFirstTimeSetup = false;

    deviceRegistry.register(device);
    await devicePersistence.saveDevice(device);
    refreshDevices();
    return device;
  }, [refreshDevices]);

  // Exécuter une action
  const executeAction = useCallback(async (deviceId: string, action: string, params?: Record<string, unknown>): Promise<ControlResult> => {
    return deviceControl.execute(deviceId, action, params);
  }, []);

  // Ping
  const pingDevice = useCallback(async (deviceId: string): Promise<boolean> => {
    return deviceControl.ping(deviceId);
  }, []);

  // Commandes personnalisées
  const createCustomCommand = useCallback(async (params: {
    name: string; icon: string; deviceId: string;
    capabilityAction: string; description?: string; parameters?: Record<string, unknown>;
  }) => customCommandManager.createCommand(params), []);

  const executeCustomCommand = useCallback(async (commandId: string) => {
    return customCommandManager.executeCommand(commandId);
  }, []);

  const getCustomCommands = useCallback(() => customCommandManager.getAllCommands(), []);

  const deleteCustomCommand = useCallback(async (id: string) => customCommandManager.deleteCommand(id), []);

  // Scénarios
  const createScenario = useCallback(async (params: {
    name: string; icon: string; description?: string;
    commands: Array<{ customCommandId: string; delayMs?: number }>;
  }) => customCommandManager.createScenario(params), []);

  const executeScenario = useCallback(async (id: string) => customCommandManager.executeScenario(id), []);

  const getScenarios = useCallback(() => customCommandManager.getAllScenarios(), []);

  // Adaptateurs
  const getAdapters = useCallback(() => adapterRegistry.getAll(), []);

  return {
    devices,
    loading,
    error,
    refreshDevices,
    saveDevice,
    removeDevice,
    updateDevice,
    handleDiscovered,
    confirmDevice,
    executeAction,
    pingDevice,
    createCustomCommand,
    executeCustomCommand,
    getCustomCommands,
    deleteCustomCommand,
    createScenario,
    executeScenario,
    getScenarios,
    getAdapters,
  };
}
