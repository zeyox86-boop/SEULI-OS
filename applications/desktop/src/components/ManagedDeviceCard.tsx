import React, { useState, useEffect } from 'react';
import { useDeviceManager } from '../hooks/useDeviceManager';
import { ManagedDevice } from '../../../../jarvis/device-manager/src/types';
import './ManagedDeviceCard.css';

interface ManagedDeviceCardProps {
  device: ManagedDevice;
  onUpdate: (id: string, updates: Partial<ManagedDevice>) => void;
  onRemove: (id: string) => void;
}

const ManagedDeviceCard: React.FC<ManagedDeviceCardProps> = ({ device, onUpdate, onRemove }) => {
  const [executing, setExecuting] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; success: boolean; confirmed: boolean } | null>(null);
  const [showCapabilities, setShowCapabilities] = useState(false);

  const dm = useDeviceManager();

  const getCategoryIcon = (type: string) => {
    const icons: Record<string, string> = {
      computer: '💻', console: '🎮', television: '📺',
      smartphone: '📱', tablet: '📱', printer: '🖨️',
      router: '🌐', speaker: '🔊', light: '💡',
      sensor: '📡', thermostat: '🌡️', appliance: '🏠',
      iot: '📡', other: '❓',
    };
    return icons[type] || '❓';
  };

  const getStateLabel = (state: string) => {
    switch (state) {
      case 'online': return 'En ligne';
      case 'offline': return 'Hors ligne';
      case 'standby': return 'En veille';
      default: return state;
    }
  };

  const getStateClass = (state: string) => {
    switch (state) {
      case 'online': return 'state-online';
      case 'standby': return 'state-standby';
      case 'offline': return 'state-offline';
      default: return 'state-unknown';
    }
  };

  const handleAction = async (action: string, requiresConfirmation: boolean) => {
    if (requiresConfirmation) {
      const ok = window.confirm(`Confirmer l'action "${action}" sur ${device.customName} ?`);
      if (!ok) return;
    }

    setExecuting(action);
    setMessage(null);

    try {
      const result = await dm.executeAction(device.id, action);
      setMessage({
        text: result.message,
        success: result.success,
        confirmed: result.confirmed,
      });
    } catch (err: any) {
      setMessage({
        text: err.message || 'Erreur inconnue',
        success: false,
        confirmed: false,
      });
    } finally {
      setExecuting(null);
    }
  };

  const handlePing = async () => {
    setExecuting('ping');
    setMessage(null);
    try {
      const reachable = await dm.pingDevice(device.id);
      const newState = reachable ? 'online' : 'offline';
      onUpdate(device.id, { state: newState as any, lastSeen: new Date().toISOString() });
      setMessage({
        text: reachable ? `${device.customName} est joignable` : `${device.customName} ne répond pas`,
        success: reachable,
        confirmed: true,
      });
    } catch {
      setMessage({ text: 'Erreur de ping', success: false, confirmed: false });
    } finally {
      setExecuting(null);
    }
  };

  const availableActions = device.capabilities.filter(c => c.available);

  return (
    <div className={`managed-device-card ${getStateClass(device.state)}`}>
      <div className="device-header">
        <div className="device-icon">{getCategoryIcon(device.deviceType)}</div>
        <div className="device-info">
          <h3 className="device-name">{device.customName}</h3>
          <div className="device-meta">
            <span className={`device-state ${getStateClass(device.state)}`}>
              {getStateLabel(device.state)}
            </span>
            <span className="device-adapter">{device.adapterId}</span>
          </div>
        </div>
        {!device.permissions.controlAllowed && (
          <span className="device-unauthorized" title="Contrôle non autorisé">🔒</span>
        )}
      </div>

      <div className="device-details">
        {device.ip && (
          <div className="detail-item">
            <span className="label">IP</span>
            <span className="value mono">{device.ip}</span>
          </div>
        )}
        {device.mac && (
          <div className="detail-item">
            <span className="label">MAC</span>
            <span className="value mono">{device.mac}</span>
          </div>
        )}
        {device.manufacturer && device.manufacturer !== 'Inconnu' && (
          <div className="detail-item">
            <span className="label">Fabricant</span>
            <span className="value">{device.manufacturer}</span>
          </div>
        )}
        <div className="detail-item">
          <span className="label">Dernière détection</span>
          <span className="value">{new Date(device.lastSeen).toLocaleString('fr-FR')}</span>
        </div>
        {device.room && (
          <div className="detail-item">
            <span className="label">Pièce</span>
            <span className="value">{device.room}</span>
          </div>
        )}
      </div>

      <div className="capabilities-section">
        <button className="toggle-capabilities" onClick={() => setShowCapabilities(!showCapabilities)}>
          Capacités disponibles ({availableActions.length}) {showCapabilities ? '▲' : '▼'}
        </button>
        {showCapabilities && (
          <div className="capabilities-list">
            {availableActions.length === 0 && (
              <span className="no-capabilities">Aucune capacité disponible</span>
            )}
            {availableActions.map(cap => (
              <div key={cap.action} className="capability-item">
                <span className="capability-name">{cap.label}</span>
                {cap.requiresConfirmation && <span className="requires-confirm">⚠️ Confirmation</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      {message && (
        <div className={`device-message ${message.success ? 'success' : 'error'}`}>
          {message.confirmed ? '✅' : '⚠️'} {message.text}
          {!message.confirmed && <span className="not-confirmed"> (résultat non confirmé)</span>}
        </div>
      )}

      <div className="device-actions">
        {availableActions.map(cap => (
          <button
            key={cap.action}
            className={`action-btn action-${cap.action}`}
            onClick={() => handleAction(cap.action, cap.requiresConfirmation)}
            disabled={executing !== null}
          >
            {executing === cap.action ? '⏳' : ''} {cap.label}
          </button>
        ))}
        <button
          className="action-btn action-ping"
          onClick={handlePing}
          disabled={executing !== null}
        >
          {executing === 'ping' ? '⏳' : ''} 📡 Ping
        </button>
        <button
          className="action-btn action-danger"
          onClick={() => {
            if (confirm(`Supprimer ${device.customName} ?`)) onRemove(device.id);
          }}
        >
          🗑️ Supprimer
        </button>
      </div>
    </div>
  );
};

export default ManagedDeviceCard;
