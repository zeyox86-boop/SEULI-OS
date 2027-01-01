import React, { useState } from 'react';
import { Device } from '@jarvis-core/types';
import { useDeviceControl } from '../hooks/useJarvis';
import './DeviceCard.css';

interface DeviceCardProps {
  device: Device;
  onRefresh?: () => void;
}

const DeviceCard: React.FC<DeviceCardProps> = ({ device, onRefresh }) => {
  const { isLoading, turnOn, turnOff, standby, restart, getInfo } = useDeviceControl();
  const [showConfirm, setShowConfirm] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'computer': return '💻';
      case 'television': return '📺';
      case 'console': return '🎮';
      case 'light': return '💡';
      case 'speaker': return '🔊';
      case 'thermostat': return '🌡️';
      case 'camera': return '📷';
      case 'lock': return '🔒';
      case 'router': return '🌐';
      case 'phone': return '📱';
      case 'appliance': return '🏠';
      default: return '📟';
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'on': return 'status-on';
      case 'off': return 'status-off';
      case 'standby': return 'status-standby';
      case 'booting': return 'status-booting';
      case 'sleeping': return 'status-sleeping';
      case 'updating': return 'status-updating';
      case 'error': return 'status-error';
      case 'unreachable': return 'status-unreachable';
      default: return 'status-unknown';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'on': return 'Allumé';
      case 'off': return 'Éteint';
      case 'standby': return 'En veille';
      case 'booting': return 'Démarrage';
      case 'sleeping': return 'En sommeil';
      case 'updating': return 'Mise à jour';
      case 'error': return 'Erreur';
      case 'unreachable': return 'Inaccessible';
      default: return 'Inconnu';
    }
  };

  const handleAction = async (action: () => Promise<any>, actionName: string) => {
    if (!device.authorized) {
      setStatusMessage('Appareil non autorisé');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    // Actions sensibles nécessitant confirmation
    const sensitiveActions = ['turnOff', 'restart'];
    if (sensitiveActions.includes(actionName)) {
      setShowConfirm(actionName);
      return;
    }

    await executeAction(action, actionName);
  };

  const executeAction = async (action: () => Promise<any>, actionName: string) => {
    const response = await action();
    
    if (response.success) {
      setStatusMessage(response.text);
      onRefresh?.();
    } else {
      setStatusMessage(`Erreur: ${response.error || response.text}`);
    }
    
    setTimeout(() => setStatusMessage(null), 3000);
    setShowConfirm(null);
  };

  const confirmAction = () => {
    if (!showConfirm) return;

    const actionMap: Record<string, () => Promise<any>> = {
      turnOff: () => turnOff(device.id),
      restart: () => restart(device.id),
    };

    if (actionMap[showConfirm]) {
      executeAction(actionMap[showConfirm], showConfirm);
    }
  };

  const cancelAction = () => {
    setShowConfirm(null);
  };

  const handleGetInfo = async () => {
    const response = await getInfo(device.id);
    if (response.success) {
      alert(response.text);
    }
  };

  const availableActions = Object.entries(device.capabilities)
    .filter(([_, supported]) => supported)
    .map(([capability, _]) => capability);

  return (
    <div className={`device-card ${getStatusClass(device.status)}`}>
      <div className="device-header">
        <div className="device-icon">{getCategoryIcon(device.category)}</div>
        <div className="device-info">
          <h3 className="device-name">{device.name}</h3>
          <div className="device-meta">
            <span className={`device-status ${getStatusClass(device.status)}`}>
              {getStatusText(device.status)}
            </span>
            <span className="device-category">{device.category}</span>
          </div>
        </div>
        {!device.authorized && (
          <span className="device-unauthorized" title="Non autorisé">⚠️</span>
        )}
      </div>

      <div className="device-details">
        <div className="detail-item">
          <span className="label">Fabricant:</span>
          <span className="value">{device.manufacturer}</span>
        </div>
        <div className="detail-item">
          <span className="label">Modèle:</span>
          <span className="value">{device.model}</span>
        </div>
        <div className="detail-item">
          <span className="label">Connexion:</span>
          <span className="value">{device.connection}</span>
        </div>
      </div>

      <div className="device-capabilities">
        <span className="capabilities-label">Capacités:</span>
        <div className="capabilities-list">
          {availableActions.map(cap => (
            <span key={cap} className="capability-tag">{cap}</span>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div className="device-status-message">{statusMessage}</div>
      )}

      <div className="device-actions">
        {device.capabilities.wake && (
          <button
            className="action-btn action-on"
            onClick={() => handleAction(() => turnOn(device.id), 'turnOn')}
            disabled={isLoading || device.status === 'on'}
          >
            Allumer
          </button>
        )}

        {device.capabilities.shutdown && (
          <button
            className="action-btn action-off"
            onClick={() => handleAction(() => turnOff(device.id), 'turnOff')}
            disabled={isLoading || device.status === 'off'}
          >
            Éteindre
          </button>
        )}

        {device.capabilities.standby && (
          <button
            className="action-btn action-standby"
            onClick={() => handleAction(() => standby(device.id), 'standby')}
            disabled={isLoading}
          >
            Veille
          </button>
        )}

        {device.capabilities.restart && (
          <button
            className="action-btn action-restart"
            onClick={() => handleAction(() => restart(device.id), 'restart')}
            disabled={isLoading}
          >
            Redémarrer
          </button>
        )}

        <button
          className="action-btn action-info"
          onClick={handleGetInfo}
          disabled={isLoading}
        >
          Infos
        </button>
      </div>

      {showConfirm && (
        <div className="device-confirm-overlay">
          <div className="device-confirm-dialog">
            <p>Confirmer {showConfirm === 'turnOff' ? 'l\'extinction' : 'le redémarrage'} de {device.name} ?</p>
            <div className="confirm-actions">
              <button className="btn btn-primary" onClick={confirmAction}>
                Confirmer
              </button>
              <button className="btn btn-secondary" onClick={cancelAction}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeviceCard;
