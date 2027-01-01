import React, { useState, useEffect, useCallback } from 'react';
import { NetworkScanner, NetworkPermissions, DiscoveredDevice, ScanResult } from '../../../../jarvis/network/src/index';
import './NetworkScanner.css';

interface NetworkScannerProps {
  onDeviceDiscovered?: (device: DiscoveredDevice) => void;
  onAddDevice?: (device: DiscoveredDevice) => void;
}

const NetworkScannerComponent: React.FC<NetworkScannerProps> = ({ 
  onDeviceDiscovered,
  onAddDevice 
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [lastScanTime, setLastScanTime] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [permissions] = useState(new NetworkPermissions());
  const scanner = useState(new NetworkScanner())[0];

  const handleScan = useCallback(async () => {
    if (!permissions.isScanAllowed()) {
      alert('Le scan réseau est désactivé');
      return;
    }

    setIsScanning(true);
    setProgress(0);

    try {
      const result = await scanner.scan();
      setScanResult(result);
      setLastScanTime(result.timestamp);
      setProgress(100);

      result.devices.forEach(device => {
        onDeviceDiscovered?.(device);
      });
    } catch (error) {
      console.error('Scan failed:', error);
      alert('Erreur lors du scan réseau');
    } finally {
      setIsScanning(false);
      setTimeout(() => setProgress(0), 1000);
    }
  }, [scanner, permissions, onDeviceDiscovered]);

  const handleStopScan = useCallback(() => {
    scanner.stopScan();
    setIsScanning(false);
  }, [scanner]);

  const handleAddDevice = useCallback((device: DiscoveredDevice) => {
    onAddDevice?.(device);
  }, [onAddDevice]);

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getFilteredDevices = () => {
    if (!scanResult) return [];
    
    if (filter === 'all') return scanResult.devices;
    
    return scanResult.devices.filter(device => {
      if (filter === 'computers') return device.deviceType.includes('computer');
      if (filter === 'consoles') return device.deviceType.includes('console');
      if (filter === 'phones') return device.deviceType === 'smartphone' || device.deviceType === 'tablet';
      if (filter === 'televisions') return device.deviceType === 'television';
      if (filter === 'iot') return device.deviceType === 'iot';
      if (filter === 'unknown') return device.deviceType === 'unknown';
      return true;
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return '#00ff96';
      case 'offline': return '#ff3232';
      default: return '#ffc800';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 70) return '#00ff96';
    if (confidence >= 40) return '#ffc800';
    return '#ff3232';
  };

  return (
    <div className="network-scanner">
      <div className="scanner-header">
        <h2>Scanner Réseau</h2>
        <p>Découvrez les appareils connectés à votre réseau local</p>
      </div>

      <div className="scanner-controls">
        {!isScanning ? (
          <button 
            className="scan-btn"
            onClick={handleScan}
            disabled={!permissions.isScanAllowed()}
          >
            {lastScanTime ? '🔄 Relancer le scan' : '📡 SCANNER MON RÉSEAU'}
          </button>
        ) : (
          <button 
            className="stop-btn"
            onClick={handleStopScan}
          >
            ⏹ Arrêter le scan
          </button>
        )}

        {lastScanTime && (
          <div className="last-scan">
            Dernier scan : {formatTime(lastScanTime)}
          </div>
        )}
      </div>

      {isScanning && (
        <div className="scan-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="progress-text">Scan en cours...</div>
        </div>
      )}

      {scanResult && (
        <div className="scan-results">
          <div className="results-header">
            <h3>
              Appareils détectés ({scanResult.devicesFound})
            </h3>
            
            <div className="results-filters">
              <button 
                className={filter === 'all' ? 'active' : ''}
                onClick={() => setFilter('all')}
              >
                Tous ({scanResult.devicesFound})
              </button>
              <button 
                className={filter === 'computers' ? 'active' : ''}
                onClick={() => setFilter('computers')}
              >
                Ordinateurs
              </button>
              <button 
                className={filter === 'consoles' ? 'active' : ''}
                onClick={() => setFilter('consoles')}
              >
                Consoles
              </button>
              <button 
                className={filter === 'phones' ? 'active' : ''}
                onClick={() => setFilter('phones')}
              >
                Téléphones
              </button>
              <button 
                className={filter === 'televisions' ? 'active' : ''}
                onClick={() => setFilter('televisions')}
              >
                Télévisions
              </button>
              <button 
                className={filter === 'unknown' ? 'active' : ''}
                onClick={() => setFilter('unknown')}
              >
                Inconnus
              </button>
            </div>
          </div>

          <div className="devices-grid">
            {getFilteredDevices().map(device => (
              <div key={device.ip} className="device-card">
                <div className="device-header">
                  <span className="device-icon">
                    {device.deviceType.includes('console') ? '🎮' :
                     device.deviceType.includes('computer') ? '💻' :
                     device.deviceType === 'television' ? '📺' :
                     device.deviceType === 'smartphone' || device.deviceType === 'tablet' ? '📱' :
                     device.deviceType === 'printer' ? '🖨️' :
                     device.deviceType === 'router' ? '🌐' : '❓'}
                  </span>
                  <div className="device-info">
                    <h4>{device.hostname || device.ip}</h4>
                    <span className="device-ip">{device.ip}</span>
                  </div>
                  <span 
                    className="device-status"
                    style={{ color: getStatusColor(device.status) }}
                  >
                    {device.status === 'online' ? '●' : device.status === 'offline' ? '○' : '?'}
                  </span>
                </div>

                <div className="device-details">
                  {device.mac && (
                    <div className="detail-row">
                      <span className="label">MAC:</span>
                      <span className="value">{device.mac}</span>
                    </div>
                  )}
                  {device.manufacturer && (
                    <div className="detail-row">
                      <span className="label">Fabricant:</span>
                      <span className="value">{device.manufacturer}</span>
                    </div>
                  )}
                  <div className="detail-row">
                    <span className="label">Type:</span>
                    <span className="value">
                      {device.deviceType.includes('console') ? 'Console' :
                       device.deviceType.includes('computer') ? 'Ordinateur' :
                       device.deviceType === 'television' ? 'Télévision' :
                       device.deviceType === 'smartphone' || device.deviceType === 'tablet' ? 'Mobile' :
                       device.deviceType === 'printer' ? 'Imprimante' :
                       device.deviceType === 'router' ? 'Routeur' :
                       device.deviceType === 'iot' ? 'Objet connecté' :
                       'Inconnu'}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="label">Méthode:</span>
                    <span className="value">{device.discoveryMethod.toUpperCase()}</span>
                  </div>
                </div>

                <div className="confidence-bar">
                  <div className="confidence-label">Confiance:</div>
                  <div className="confidence-track">
                    <div 
                      className="confidence-fill"
                      style={{ 
                        width: `${device.confidence}%`,
                        backgroundColor: getConfidenceColor(device.confidence)
                      }}
                    />
                  </div>
                  <span className="confidence-value">{device.confidence}%</span>
                </div>

                {device.sources.length > 0 && (
                  <div className="sources">
                    <span className="sources-label">Sources:</span>
                    <div className="sources-list">
                      {device.sources.map((source, idx) => (
                        <span key={idx} className="source-tag">{source}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="device-actions">
                  <button 
                    className="action-btn add-btn"
                    onClick={() => handleAddDevice(device)}
                  >
                    ✓ Ajouter à JARVIS
                  </button>
                  <button className="action-btn info-btn">
                    ℹ Infos
                  </button>
                  <button className="action-btn ignore-btn">
                    ✗ Ignorer
                  </button>
                </div>
              </div>
            ))}
          </div>

          {scanResult.errors.length > 0 && (
            <div className="scan-errors">
              <h4>Informations techniques:</h4>
              <ul>
                {scanResult.errors.map((error, idx) => (
                  <li key={idx}>{error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!scanResult && !isScanning && (
        <div className="no-results">
          <div className="no-results-icon">📡</div>
          <h3>Aucun scan effectué</h3>
          <p>Cliquez sur "SCANNER MON RÉSEAU" pour découvrir les appareils</p>
        </div>
      )}
    </div>
  );
};

export default NetworkScannerComponent;
