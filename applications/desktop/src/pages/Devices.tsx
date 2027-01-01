import React, { useState, useEffect } from 'react';
import { useDeviceManager } from '../hooks/useDeviceManager';
import { useTauriNetwork } from '../hooks/useTauriNetwork';
import ManagedDeviceCard from '../components/ManagedDeviceCard';
import NetworkScannerComponent from '../components/NetworkScanner';
import DeviceNamingDialog from '../components/DeviceNamingDialog';
import { ManagedDevice } from '../../../../jarvis/device-manager/src/types';
import './Devices.css';

const Devices: React.FC = () => {
  const dm = useDeviceManager();
  const { isNative, lastResult } = useTauriNetwork();
  const [filter, setFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [namingQueue, setNamingQueue] = useState<any[]>([]);
  const [currentNaming, setCurrentNaming] = useState<any>(null);

  useEffect(() => {
    // Check for new devices from last scan
    if (lastResult) {
      const newDevices = lastResult.devices.filter(d => d.is_new);
      if (newDevices.length > 0) {
        setNamingQueue(newDevices);
        setCurrentNaming(newDevices[0]);
      }
    }
  }, [lastResult]);

  const filteredDevices = dm.devices.filter(device => {
    const matchesFilter = filter === 'all' || device.state === filter || device.category === filter;
    const matchesSearch = device.customName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (device.manufacturer?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      device.ip?.includes(searchTerm);
    return matchesFilter && matchesSearch;
  });

  const handleConfirmName = async (device: any, name: string, category: string) => {
    try {
      const managed: ManagedDevice = {
        id: `device-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        customName: name,
        ip: device.ip,
        mac: device.mac,
        hostname: device.hostname,
        manufacturer: device.manufacturer || 'Inconnu',
        deviceType: device.device_type || 'unknown',
        category: category as any,
        state: 'online',
        connectionType: 'local_network',
        lastSeen: new Date().toISOString(),
        adapterId: 'generic-network',
        capabilities: [],
        permissions: {
          discoveryAllowed: true,
          controlAllowed: true,
          dataAllowed: true,
          grantedAt: new Date().toISOString(),
          grantedBy: 'user',
        },
        services: device.services,
        protocols: [],
        addedAt: new Date().toISOString(),
        isFirstTimeSetup: false,
      };

      dm.confirmDevice(managed, name, category);
      setNamingQueue(prev => {
        const remaining = prev.slice(1);
        setCurrentNaming(remaining.length > 0 ? remaining[0] : null);
        return remaining;
      });
    } catch (e: any) {
      alert(`Erreur: ${e.message}`);
    }
  };

  const handleIgnore = () => {
    setNamingQueue(prev => {
      const remaining = prev.slice(1);
      setCurrentNaming(remaining.length > 0 ? remaining[0] : null);
      return remaining;
    });
  };

  const stateCounts = {
    all: dm.devices.length,
    online: dm.devices.filter(d => d.state === 'online').length,
    offline: dm.devices.filter(d => d.state === 'offline').length,
    standby: dm.devices.filter(d => d.state === 'standby').length,
  };

  return (
    <div className="devices-page">
      <div className="devices-header">
        <div className="devices-title">
          <h1>Mes Appareils</h1>
          <p>{dm.devices.length} appareil(s) enregistré(s){isNative ? ' — Backend natif actif' : ''}</p>
        </div>
      </div>

      <div className="scanner-section">
        <h2>Scanner Réseau</h2>
        <NetworkScannerComponent />
      </div>

      <div className="devices-controls">
        <div className="devices-filters">
          <button className={`filter-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
            Tous ({stateCounts.all})
          </button>
          <button className={`filter-btn ${filter === 'online' ? 'active' : ''}`} onClick={() => setFilter('online')}>
            En ligne ({stateCounts.online})
          </button>
          <button className={`filter-btn ${filter === 'offline' ? 'active' : ''}`} onClick={() => setFilter('offline')}>
            Hors ligne ({stateCounts.offline})
          </button>
          <button className={`filter-btn ${filter === 'standby' ? 'active' : ''}`} onClick={() => setFilter('standby')}>
            En veille ({stateCounts.standby})
          </button>
        </div>
        <div className="devices-search">
          <input
            type="text"
            placeholder="Rechercher par nom, fabricant ou IP..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {filteredDevices.length === 0 ? (
        <div className="no-devices">
          <div className="no-devices-icon">📟</div>
          <h3>Aucun appareil trouvé</h3>
          <p>
            {dm.devices.length === 0
              ? 'Lancez un scan réseau pour découvrir vos appareils'
              : 'Aucun appareil ne correspond à vos critères'}
          </p>
        </div>
      ) : (
        <div className="devices-grid">
          {filteredDevices.map(device => (
            <ManagedDeviceCard
              key={device.id}
              device={device}
              onUpdate={dm.updateDevice}
              onRemove={dm.removeDevice}
            />
          ))}
        </div>
      )}

      {currentNaming && (
        <DeviceNamingDialog
          device={currentNaming}
          onConfirm={(name, category) => handleConfirmName(currentNaming, name, category)}
          onIgnore={handleIgnore}
          onLater={() => setCurrentNaming(null)}
          queueCount={namingQueue.length}
        />
      )}
    </div>
  );
};

export default Devices;
