/**
 * Hook pour la gestion des appareils réseau
 * Gère la détection, le nommage, l'enregistrement et la persistance
 */

import { useState, useCallback, useEffect } from 'react';
import { deviceDB, DeviceRecord } from '../db/deviceDatabase';
import { useTauriNetwork, TauriDiscoveredDevice } from './useTauriNetwork';

export interface DeviceNamingRequest {
  device: TauriDiscoveredDevice;
  onConfirm: (name: string, category: string) => void;
  onIgnore: () => void;
  onLater: () => void;
}

export function useDeviceManagement() {
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [pendingDevices, setPendingDevices] = useState<TauriDiscoveredDevice[]>([]);
  const [namingRequest, setNamingRequest] = useState<DeviceNamingRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { getInterfaces, fullScan } = useTauriNetwork();

  // Charger les appareils au montage
  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = useCallback(async () => {
    try {
      setLoading(true);
      const allDevices = await deviceDB.getAllDevices();
      setDevices(allDevices);
    } catch (err) {
      setError('Impossible de charger les appareils');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Traite les appareils détectés et demande un nom pour les nouveaux
   */
  const handleDiscoveredDevices = useCallback(async (discovered: TauriDiscoveredDevice[]) => {
    try {
      const knownDevices = await deviceDB.getAllDevices();
      const knownMACs = new Set(knownDevices.map(d => d.mac).filter(Boolean));
      const knownIPs = new Set(knownDevices.map(d => d.ip));

      const newDevices: TauriDiscoveredDevice[] = [];

      for (const device of discovered) {
        const isKnown = (device.mac && knownMACs.has(device.mac)) || knownIPs.has(device.ip);
        
        if (!isKnown) {
          newDevices.push(device);
        } else {
          // Mettre à jour lastSeen
          const existing = knownDevices.find(d => 
            (device.mac && d.mac === device.mac) || d.ip === device.ip
          );
          if (existing) {
            await deviceDB.updateLastSeen(existing.id);
          }
        }
      }

      if (newDevices.length > 0) {
        setPendingDevices(prev => [...prev, ...newDevices]);
        // Demander un nom pour le premier nouvel appareil
        setNamingRequest({
          device: newDevices[0],
          onConfirm: (name, category) => handleConfirmName(newDevices[0], name, category),
          onIgnore: () => handleIgnore(newDevices[0]),
          onLater: () => setNamingRequest(null),
        });
      }
    } catch (err) {
      setError('Erreur lors du traitement des appareils');
    }
  }, []);

  /**
   * Confirme le nom d'un appareil et l'enregistre
   */
  const handleConfirmName = useCallback(async (
    device: TauriDiscoveredDevice,
    name: string,
    category: string
  ) => {
    try {
      const record: DeviceRecord = {
        id: `device-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        customName: name,
        ip: device.ip,
        mac: device.mac,
        manufacturer: device.manufacturer,
        deviceType: device.device_type,
        category,
        services: device.services,
        sources: device.sources,
        confidence: device.confidence,
        addedAt: new Date().toISOString(),
        lastSeen: new Date().toISOString(),
        permissions: {
          allowed: true,
          controlAllowed: false,
          dataAllowed: true,
          grantedAt: new Date().toISOString(),
          grantedBy: 'user',
        },
      };

      await deviceDB.addDevice(record);
      setDevices(prev => [...prev, record]);
      setPendingDevices(prev => prev.filter(d => d.ip !== device.ip));
      setNamingRequest(null);
    } catch (err) {
      setError('Impossible d\'enregistrer l\'appareil');
    }
  }, []);

  /**
   * Ignore un appareil (ne le stocke pas)
   */
  const handleIgnore = useCallback((device: TauriDiscoveredDevice) => {
    setPendingDevices(prev => prev.filter(d => d.ip !== device.ip));
    setNamingRequest(null);
  }, []);

  /**
   * Modifie le nom d'un appareil
   */
  const updateDeviceName = useCallback(async (deviceId: string, newName: string) => {
    try {
      const device = await deviceDB.getDevice(deviceId);
      if (device) {
        device.customName = newName;
        await deviceDB.updateDevice(device);
        setDevices(prev => prev.map(d => d.id === deviceId ? device : d));
      }
    } catch (err) {
      setError('Impossible de mettre à jour le nom');
    }
  }, []);

  /**
   * Modifie la catégorie d'un appareil
   */
  const updateDeviceCategory = useCallback(async (deviceId: string, newCategory: string) => {
    try {
      const device = await deviceDB.getDevice(deviceId);
      if (device) {
        device.category = newCategory;
        await deviceDB.updateDevice(device);
        setDevices(prev => prev.map(d => d.id === deviceId ? device : d));
      }
    } catch (err) {
      setError('Impossible de mettre à jour la catégorie');
    }
  }, []);

  /**
   * Supprime un appareil
   */
  const deleteDevice = useCallback(async (deviceId: string) => {
    try {
      await deviceDB.deleteDevice(deviceId);
      setDevices(prev => prev.filter(d => d.id !== deviceId));
    } catch (err) {
      setError('Impossible de supprimer l\'appareil');
    }
  }, []);

  /**
   * Révoque les autorisations d'un appareil
   */
  const revokePermissions = useCallback(async (deviceId: string) => {
    try {
      const device = await deviceDB.getDevice(deviceId);
      if (device) {
        device.permissions.allowed = false;
        device.permissions.controlAllowed = false;
        await deviceDB.updateDevice(device);
        setDevices(prev => prev.map(d => d.id === deviceId ? device : d));
      }
    } catch (err) {
      setError('Impossible de révoquer les autorisations');
    }
  }, []);

  return {
    devices,
    pendingDevices,
    namingRequest,
    loading,
    error,
    setError,
    loadDevices,
    handleDiscoveredDevices,
    handleConfirmName,
    handleIgnore,
    updateDeviceName,
    updateDeviceCategory,
    deleteDevice,
    revokePermissions,
  };
}
