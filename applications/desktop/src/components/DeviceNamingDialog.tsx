/**
 * Dialogue de nommage d'un nouvel appareil détecté
 */

import React, { useState } from 'react';
import { TauriDiscoveredDevice } from '../hooks/useTauriNetwork';
import './DeviceNamingDialog.css';

interface DeviceNamingDialogProps {
  device: TauriDiscoveredDevice;
  onConfirm: (name: string, category: string) => void;
  onIgnore: () => void;
  onLater: () => void;
  queueCount?: number;
}

const CATEGORIES = [
  { id: 'computer', label: 'Ordinateur', icon: '💻' },
  { id: 'console', label: 'Console de jeu', icon: '🎮' },
  { id: 'television', label: 'Télévision', icon: '📺' },
  { id: 'smartphone', label: 'Smartphone', icon: '📱' },
  { id: 'tablet', label: 'Tablette', icon: '📱' },
  { id: 'printer', label: 'Imprimante', icon: '🖨️' },
  { id: 'router', label: 'Routeur', icon: '🌐' },
  { id: 'iot', label: 'Objet connecté', icon: '🏠' },
  { id: 'speaker', label: 'Enceinte', icon: '🔊' },
  { id: 'other', label: 'Autre', icon: '❓' },
];

const DeviceNamingDialog: React.FC<DeviceNamingDialogProps> = ({
  device,
  onConfirm,
  onIgnore,
  onLater,
  queueCount = 0,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('other');

  const getDeviceIcon = (type: string) => {
    const icons: Record<string, string> = {
      computer: '💻',
      'computer-windows': '🖥️',
      'computer-linux': '🐧',
      'computer-macos': '🍎',
      console: '🎮',
      'console-ps4': '🎮',
      'console-ps5': '🎮',
      television: '📺',
      smartphone: '📱',
      printer: '🖨️',
      router: '🌐',
      iot: '🏠',
      speaker: '🔊',
      unknown: '❓',
    };
    return icons[type] || '❓';
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 75) return 'var(--accent-green)';
    if (confidence >= 50) return 'var(--accent-yellow)';
    return 'var(--accent-red)';
  };

  const handleConfirm = () => {
    if (name.trim()) {
      onConfirm(name.trim(), category);
    }
  };

  return (
    <div className="device-naming-overlay">
      <div className="device-naming-dialog">
        <div className="dialog-header">
          <div>
            <h2>NOUVEL APPAREIL DÉTECTÉ</h2>
            {queueCount > 1 && (
              <span className="queue-count">{queueCount} appareil(s) en attente</span>
            )}
          </div>
          <span className="device-icon-large">{getDeviceIcon(device.device_type)}</span>
        </div>

        <div className="device-info-grid">
          <div className="info-row">
            <span className="info-label">Adresse IP</span>
            <span className="info-value">{device.ip}</span>
          </div>
          {device.mac && (
            <div className="info-row">
              <span className="info-label">Adresse MAC</span>
              <span className="info-value">{device.mac}</span>
            </div>
          )}
          {device.manufacturer && (
            <div className="info-row">
              <span className="info-label">Fabricant</span>
              <span className="info-value">{device.manufacturer}</span>
            </div>
          )}
          <div className="info-row">
            <span className="info-label">Type probable</span>
            <span className="info-value">{device.device_type}</span>
          </div>
          {device.hostname && (
            <div className="info-row">
              <span className="info-label">Nom d'hôte</span>
              <span className="info-value">{device.hostname}</span>
            </div>
          )}
          <div className="info-row">
            <span className="info-label">Niveau de confiance</span>
            <div className="confidence-indicator">
              <div 
                className="confidence-bar-fill"
                style={{ 
                  width: `${device.confidence}%`,
                  backgroundColor: getConfidenceColor(device.confidence),
                }}
              />
              <span>{device.confidence}%</span>
            </div>
          </div>
          <div className="info-row">
            <span className="info-label">Méthode de détection</span>
            <span className="info-value">{device.discovery_method.toUpperCase()}</span>
          </div>
        </div>

        <div className="naming-section">
          <h3>Quel nom souhaitez-vous donner à cet appareil ?</h3>
          <input
            type="text"
            className="name-input"
            placeholder="Ex: Mon PC, Ma PS4, Télévision du salon..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </div>

        <div className="category-section">
          <h3>Catégorie</h3>
          <div className="category-grid">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                className={`category-btn ${category === cat.id ? 'selected' : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                <span className="category-icon">{cat.icon}</span>
                <span className="category-label">{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="dialog-actions">
          <button 
            className="btn-confirm"
            onClick={handleConfirm}
            disabled={!name.trim()}
          >
            ✓ CONFIRMER
          </button>
          <button className="btn-ignore" onClick={onIgnore}>
            ✗ IGNORER
          </button>
          <button className="btn-later" onClick={onLater}>
            ⏰ IDENTIFIER PLUS TARD
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeviceNamingDialog;
