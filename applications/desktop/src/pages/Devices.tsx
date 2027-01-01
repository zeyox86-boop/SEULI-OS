import React, { useState } from 'react';
import { useJarvis } from '../hooks/useJarvis';
import DeviceCard from '../components/DeviceCard';
import NetworkScannerComponent from '../components/NetworkScanner';
import { Device } from '@jarvis-core/types';
import { DiscoveredDevice } from '../../../../jarvis/network/src/index';
import { DeviceIdentifier } from '../../../../jarvis/network/src/device-identification';
import './Devices.css';

const Devices: React.FC = () => {
  const { devices, addDevice, removeDevice, refreshDevices } = useJarvis();
  const [filter, setFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDevice, setNewDevice] = useState<Partial<Device>>({
    name: '',
    manufacturer: '',
    model: '',
    category: 'computer',
    connection: 'local_network',
    authorized: true,
    capabilities: {
      status: true,
      wake: true,
      shutdown: true,
      restart: true,
    },
  });

  const handleDiscoveredDevice = (device: DiscoveredDevice) => {
    console.log('Discovered device:', device);
  };

  const handleAddDiscoveredDevice = (device: DiscoveredDevice) => {
    const identification = DeviceIdentifier.identify(device);
    
    const newJarvisDevice: Device = {
      id: `device-${device.ip}-${Date.now()}`,
      name: device.hostname || device.ip,
      manufacturer: identification.manufacturer || 'Inconnu',
      model: 'Détecté sur le réseau',
      category: identification.deviceType.includes('console') ? 'console' as any :
                identification.deviceType.includes('computer') ? 'computer' as any :
                identification.deviceType === 'television' ? 'television' as any :
                'appliance' as any,
      status: 'off',
      connection: 'local_network',
      capabilities: {
        status: true,
        wake: false,
        shutdown: false,
        restart: false,
      },
      authorized: false,
      lastSeen: new Date().toISOString(),
      metadata: {
        ip: device.ip,
        mac: device.mac,
        discoveryMethod: device.discoveryMethod,
        confidence: device.confidence,
      },
    };

    const success = addDevice(newJarvisDevice);
    if (success) {
      alert(`✅ ${device.hostname || device.ip} ajouté au catalogue JARVIS`);
    } else {
      alert('❌ Erreur lors de l\'ajout de l\'appareil');
    }
  };

  const filteredDevices = devices.filter(device => {
    const matchesFilter = filter === 'all' || device.status === filter || device.category === filter;
    const matchesSearch = device.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         device.manufacturer.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         device.model.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleAddDevice = () => {
    if (!newDevice.name) {
      alert('Le nom de l\'appareil est requis');
      return;
    }

    const device: Device = {
      id: `device-${Date.now()}`,
      name: newDevice.name!,
      manufacturer: newDevice.manufacturer || 'Inconnu',
      model: newDevice.model || 'Inconnu',
      category: newDevice.category as any || 'computer',
      status: 'off',
      connection: newDevice.connection as any || 'local_network',
      capabilities: newDevice.capabilities as any || {},
      authorized: newDevice.authorized ?? true,
      lastSeen: new Date().toISOString(),
    };

    const success = addDevice(device);
    if (success) {
      setShowAddForm(false);
      setNewDevice({
        name: '',
        manufacturer: '',
        model: '',
        category: 'computer',
        connection: 'local_network',
        authorized: true,
        capabilities: {
          status: true,
          wake: true,
          shutdown: true,
          restart: true,
        },
      });
    }
  };

  const handleRemoveDevice = (deviceId: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet appareil ?')) {
      removeDevice(deviceId);
    }
  };

  return (
    <div className="devices-page">
      <div className="devices-header">
        <div className="devices-title">
          <h1>Mes Appareils</h1>
          <p>Gérez et contrôlez vos appareils connectés</p>
        </div>
        
        <button 
          className="add-device-btn"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? '✕ Annuler' : '+ Ajouter un appareil'}
        </button>
      </div>

      {/* Scanner Réseau */}
      <NetworkScannerComponent 
        onDeviceDiscovered={handleDiscoveredDevice}
        onAddDevice={handleAddDiscoveredDevice}
      />

      {showAddForm && (
        <div className="add-device-form card">
          <h3>Nouvel appareil</h3>
          
          <div className="form-grid">
            <div className="form-group">
              <label>Nom *</label>
              <input
                type="text"
                value={newDevice.name}
                onChange={(e) => setNewDevice({...newDevice, name: e.target.value})}
                placeholder="Mon PC"
              />
            </div>

            <div className="form-group">
              <label>Fabricant</label>
              <input
                type="text"
                value={newDevice.manufacturer}
                onChange={(e) => setNewDevice({...newDevice, manufacturer: e.target.value})}
                placeholder="Microsoft"
              />
            </div>

            <div className="form-group">
              <label>Modèle</label>
              <input
                type="text"
                value={newDevice.model}
                onChange={(e) => setNewDevice({...newDevice, model: e.target.value})}
                placeholder="Windows 11 PC"
              />
            </div>

            <div className="form-group">
              <label>Catégorie</label>
              <select
                value={newDevice.category}
                onChange={(e) => setNewDevice({...newDevice, category: e.target.value as any})}
              >
                <option value="computer">Ordinateur</option>
                <option value="television">Télévision</option>
                <option value="console">Console</option>
                <option value="light">Lumière</option>
                <option value="speaker">Enceinte</option>
                <option value="thermostat">Thermostat</option>
                <option value="camera">Caméra</option>
                <option value="lock">Serrure</option>
                <option value="router">Routeur</option>
                <option value="phone">Téléphone</option>
                <option value="appliance">Électroménager</option>
              </select>
            </div>

            <div className="form-group">
              <label>Connexion</label>
              <select
                value={newDevice.connection}
                onChange={(e) => setNewDevice({...newDevice, connection: e.target.value as any})}
              >
                <option value="local_network">Réseau local</option>
                <option value="wifi">WiFi</option>
                <option value="bluetooth">Bluetooth</option>
                <option value="usb">USB</option>
                <option value="hdmi">HDMI</option>
                <option value="other">Autre</option>
              </select>
            </div>

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={newDevice.authorized}
                  onChange={(e) => setNewDevice({...newDevice, authorized: e.target.checked})}
                />
                Autorisé
              </label>
            </div>
          </div>

          <div className="capabilities-section">
            <h4>Capacités</h4>
            <div className="capabilities-grid">
              <label>
                <input
                  type="checkbox"
                  checked={newDevice.capabilities?.status}
                  onChange={(e) => setNewDevice({
                    ...newDevice,
                    capabilities: {...newDevice.capabilities, status: e.target.checked}
                  })}
                />
                Statut
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={newDevice.capabilities?.wake}
                  onChange={(e) => setNewDevice({
                    ...newDevice,
                    capabilities: {...newDevice.capabilities, wake: e.target.checked}
                  })}
                />
                Réveil
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={newDevice.capabilities?.shutdown}
                  onChange={(e) => setNewDevice({
                    ...newDevice,
                    capabilities: {...newDevice.capabilities, shutdown: e.target.checked}
                  })}
                />
                Arrêt
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={newDevice.capabilities?.restart}
                  onChange={(e) => setNewDevice({
                    ...newDevice,
                    capabilities: {...newDevice.capabilities, restart: e.target.checked}
                  })}
                />
                Redémarrage
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={newDevice.capabilities?.standby}
                  onChange={(e) => setNewDevice({
                    ...newDevice,
                    capabilities: {...newDevice.capabilities, standby: e.target.checked}
                  })}
                />
                Veille
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={newDevice.capabilities?.volume}
                  onChange={(e) => setNewDevice({
                    ...newDevice,
                    capabilities: {...newDevice.capabilities, volume: e.target.checked}
                  })}
                />
                Volume
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={newDevice.capabilities?.brightness}
                  onChange={(e) => setNewDevice({
                    ...newDevice,
                    capabilities: {...newDevice.capabilities, brightness: e.target.checked}
                  })}
                />
                Luminosité
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={newDevice.capabilities?.color}
                  onChange={(e) => setNewDevice({
                    ...newDevice,
                    capabilities: {...newDevice.capabilities, color: e.target.checked}
                  })}
                />
                Couleur
              </label>
            </div>
          </div>

          <div className="form-actions">
            <button className="btn btn-secondary" onClick={() => setShowAddForm(false)}>
              Annuler
            </button>
            <button className="btn btn-primary" onClick={handleAddDevice}>
              Ajouter l'appareil
            </button>
          </div>
        </div>
      )}

      <div className="devices-controls">
        <div className="devices-filters">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Tous ({devices.length})
          </button>
          <button
            className={`filter-btn ${filter === 'on' ? 'active' : ''}`}
            onClick={() => setFilter('on')}
          >
            Allumés ({devices.filter(d => d.status === 'on').length})
          </button>
          <button
            className={`filter-btn ${filter === 'off' ? 'active' : ''}`}
            onClick={() => setFilter('off')}
          >
            Éteints ({devices.filter(d => d.status === 'off').length})
          </button>
          <button
            className={`filter-btn ${filter === 'standby' ? 'active' : ''}`}
            onClick={() => setFilter('standby')}
          >
            En veille ({devices.filter(d => d.status === 'standby').length})
          </button>
        </div>

        <div className="devices-search">
          <input
            type="text"
            placeholder="Rechercher un appareil..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {filteredDevices.length === 0 ? (
        <div className="no-devices">
          <div className="no-devices-icon">📟</div>
          <h3>Aucun appareil trouvé</h3>
          <p>
            {devices.length === 0 
              ? 'Ajoutez votre premier appareil pour commencer'
              : 'Aucun appareil ne correspond à vos critères'}
          </p>
        </div>
      ) : (
        <div className="devices-grid">
          {filteredDevices.map(device => (
            <DeviceCard
              key={device.id}
              device={device}
              onRefresh={refreshDevices}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Devices;
