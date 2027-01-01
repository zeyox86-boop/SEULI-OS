/**
 * Interface de connexion PlayStation
 */

import React, { useState } from 'react';
import { ps4Adapter, ps5Adapter } from '../../../../jarvis/adapters/playstation';
import { PlayStationConnection, PlayStationType } from '../../../../jarvis/adapters/playstation/playstation-types';
import './PlayStationConnection.css';

interface PlayStationConnectionProps {
  type: PlayStationType;
  onConnected: (connection: PlayStationConnection) => void;
}

const PlayStationConnectionComponent: React.FC<PlayStationConnectionProps> = ({
  type,
  onConnected,
}) => {
  const [discovering, setDiscovering] = useState(false);
  const [pairing, setPairing] = useState(false);
  const [connection, setConnection] = useState<PlayStationConnection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ipInput, setIpInput] = useState('');
  const [macInput, setMacInput] = useState('');

  const adapter = type === 'ps4' ? ps4Adapter : ps5Adapter;

  const handleDetect = async () => {
    setDiscovering(true);
    setError(null);

    try {
      // Dans une vraie implémentation, on scannerait le réseau
      // Pour l'instant, on utilise les entrées manuelles
      if (ipInput && macInput) {
        const info = await adapter.discover(macInput, ipInput);
        if (info) {
          console.log(`[PlayStation] Console détectée:`, info);
        } else {
          setError('Console non détectée avec ces informations');
        }
      } else {
        setError('Veuillez entrer l\'adresse IP et l\'adresse MAC');
      }
    } catch (err) {
      setError('Erreur lors de la détection');
    } finally {
      setDiscovering(false);
    }
  };

  const handleConnect = async () => {
    if (!ipInput) {
      setError('Veuillez entrer l\'adresse IP');
      return;
    }

    setPairing(true);
    setError(null);

    try {
      const { pairingCode, connection } = await adapter.pair(ipInput);
      setConnection(connection);
      onConnected(connection);
      console.log(`[PlayStation] Appairage réussi. Code: ${pairingCode}`);
    } catch (err) {
      setError('Erreur lors de l\'appairage');
    } finally {
      setPairing(false);
    }
  };

  const handleWakeOnLan = () => {
    if (!macInput) {
      setError('Adresse MAC requise pour Wake-on-LAN');
      return;
    }

    try {
      adapter.wakeOnLan(macInput);
      console.log('[PlayStation] Wake-on-LAN envoyé');
    } catch (err) {
      setError('Erreur lors de l\'envoi du Wake-on-LAN');
    }
  };

  const handleDisconnect = () => {
    adapter.disconnect();
    setConnection(null);
  };

  const capabilities = adapter.getCapabilities();
  const limitations = adapter.getLimitations();

  return (
    <div className="playstation-connection">
      <div className="connection-header">
        <h3>
          {type === 'ps4' ? '🎮 PlayStation 4' : '🎮 PlayStation 5'}
        </h3>
        {connection && (
          <span className={`status-badge ${connection.state}`}>
            {connection.state.toUpperCase()}
          </span>
        )}
      </div>

      <div className="connection-form">
        <div className="input-group">
          <label>Adresse IP</label>
          <input
            type="text"
            placeholder="192.168.1.100"
            value={ipInput}
            onChange={(e) => setIpInput(e.target.value)}
          />
        </div>
        <div className="input-group">
          <label>Adresse MAC (pour Wake-on-LAN)</label>
          <input
            type="text"
            placeholder="AA:BB:CC:DD:EE:FF"
            value={macInput}
            onChange={(e) => setMacInput(e.target.value)}
          />
        </div>
      </div>

      <div className="connection-actions">
        <button
          className="btn-detect"
          onClick={handleDetect}
          disabled={discovering}
        >
          {discovering ? 'Détection...' : '🔍 Détecter'}
        </button>
        <button
          className="btn-connect"
          onClick={handleConnect}
          disabled={pairing}
        >
          {pairing ? 'Connexion...' : '🔗 Connecter'}
        </button>
        <button
          className="btn-wake"
          onClick={handleWakeOnLan}
        >
          ⚡ Wake-on-LAN
        </button>
        {connection && (
          <button
            className="btn-disconnect"
            onClick={handleDisconnect}
          >
            ✗ Déconnecter
          </button>
        )}
      </div>

      {error && (
        <div className="connection-error">
          ⚠️ {error}
        </div>
      )}

      <div className="capabilities-section">
        <h4>Capacités disponibles</h4>
        <div className="capabilities-list">
          <div className={`capability ${capabilities.powerControl ? 'available' : 'unavailable'}`}>
            <span>⚡ Allumage à distance (Wake-on-LAN)</span>
            {capabilities.powerControl ? '✓' : '✗'}
          </div>
          <div className="capability unavailable">
            <span>🎮 Contrôle à distance</span>
            ✗ (Remote Play officiel requis)
          </div>
          <div className="capability unavailable">
            <span>📺 Streaming de jeux</span>
            ✗ (Remote Play officiel requis)
          </div>
          <div className="capability unavailable">
            <span>🎵 Contrôle média</span>
            ✗ (API limitée)
          </div>
        </div>
      </div>

      <div className="limitations-section">
        <h4>Limitations connues</h4>
        <ul>
          {limitations.map((limitation: string, idx: number) => (
            <li key={idx}>{limitation}</li>
          ))}
        </ul>
      </div>

      {connection && (
        <div className="connection-info">
          <h4>Informations de connexion</h4>
          <div className="info-grid">
            <div className="info-item">
              <span className="label">État</span>
              <span className="value">{connection.state}</span>
            </div>
            <div className="info-item">
              <span className="label">IP</span>
              <span className="value">{connection.ip}</span>
            </div>
            {connection.pairedAt && (
              <div className="info-item">
                <span className="label">Appairé le</span>
                <span className="value">{new Date(connection.pairedAt).toLocaleString('fr-FR')}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PlayStationConnectionComponent;
