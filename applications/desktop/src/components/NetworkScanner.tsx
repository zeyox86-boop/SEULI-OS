/**
 * Scanner réseau complet avec gestion des appareils
 * Intègre le scan Tauri, le nommage, la persistance et les connexions PlayStation
 */

import React, { useState, useCallback } from "react";
import { useTauriNetwork, TauriDiscoveredDevice, TauriScanResult } from "../hooks/useTauriNetwork";
import { useDeviceManagement } from "../hooks/useDeviceManagement";
import DeviceNamingDialog from "./DeviceNamingDialog";
import PlayStationConnectionComponent from "./PlayStationConnection";
import { DiscoveredDevice } from "../../../../jarvis/network/src/index";
import { PlayStationConnection, PlayStationType } from "../../../../jarvis/adapters/playstation/playstation-types";
import "./NetworkScanner.css";

const NetworkScannerComponent: React.FC = () => {
  const {
    isNative,
    isScanning,
    lastResult,
    error,
    setError,
    fullScan,
    getInterfaces,
  } = useTauriNetwork();

  const {
    devices,
    namingRequest,
    loading,
    handleDiscoveredDevices,
    handleConfirmName,
    handleIgnore,
    updateDeviceName,
    updateDeviceCategory,
    deleteDevice,
    revokePermissions,
  } = useDeviceManagement();

  const [localLastResult, setLocalLastResult] = useState<TauriScanResult | null>(null);
  const [scanHistory, setScanHistory] = useState<Array<{ time: string; count: number }>>([]);
  const [activeTab, setActiveTab] = useState<'scan' | 'devices' | 'playstation'>('scan');

  const handleScan = useCallback(async () => {
    try {
      setError(null);
      const interfaces = await getInterfaces();
      
      if (interfaces.length === 0) {
        setError("Aucune interface réseau détectée");
        return;
      }

      const allResults: TauriScanResult[] = [];
      
      for (const iface of interfaces) {
        if (iface.subnet) {
          const result = await fullScan(iface.subnet, 1000);
          allResults.push(result);
        }
      }

      const mergedDevices = allResults.flatMap(r => r.devices);
      const totalDuration = allResults.reduce((sum, r) => sum + r.duration_ms, 0);

      const mergedResult: TauriScanResult = {
        timestamp: new Date().toISOString(),
        duration_ms: totalDuration,
        interfaces,
        devices: mergedDevices,
        errors: [],
      };

      setLocalLastResult(mergedResult);
      setScanHistory((prev) => [
        {
          time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
          count: mergedDevices.length,
        },
        ...prev,
      ]);

      // Traiter les appareils détectés (demande de nom pour les nouveaux)
      await handleDiscoveredDevices(mergedDevices);

    } catch (e: any) {
      if (e?.message?.includes("TAURI_UNAVAILABLE")) {
        setError("Mode navigateur : scan limité. Utilisez l'application desktop Tauri pour un scan complet.");
      } else {
        setError(e.message || "Erreur de scan");
      }
    }
  }, [fullScan, getInterfaces, setError, handleDiscoveredDevices]);

  const handlePlayStationConnected = useCallback((connection: PlayStationConnection) => {
    console.log(`[PlayStation] Connecté:`, connection);
    // Ajouter la PlayStation aux appareils enregistrés
  }, []);

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const getDeviceIcon = (type: string) => {
    const icons: Record<string, string> = {
      computer: "💻",
      "computer-windows": "🖥️",
      "computer-linux": "🐧",
      "computer-macos": "🍎",
      console: "🎮",
      "console-ps4": "🎮",
      "console-ps5": "🎮",
      "console-xbox": "🎮",
      television: "📺",
      smartphone: "📱",
      tablet: "📱",
      printer: "🖨️",
      router: "🌐",
      iot: "🏠",
      speaker: "🔊",
      unknown: "❓",
    };
    return icons[type] || "❓";
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 75) return "var(--accent-green)";
    if (confidence >= 50) return "var(--accent-yellow)";
    return "var(--accent-red)";
  };

  const getDeviceStatus = (lastSeen: string) => {
    const lastSeenTime = new Date(lastSeen).getTime();
    const now = Date.now();
    const threshold = 5 * 60 * 1000; // 5 minutes
    return now - lastSeenTime < threshold ? 'online' : 'offline';
  };

  const displayResult = localLastResult || lastResult;

  return (
    <div className="network-scanner">
      <div className="scanner-header">
        <div className="header-content">
          <h2>Scanner Réseau</h2>
          <p>
            {isNative
              ? "Scan complet : Ping + ARP + mDNS + SSDP"
              : "Mode navigateur — fonctionnalités limitées"}
          </p>
        </div>
        {isNative && (
          <div className="native-badge">
            <span className="badge-dot" />
            <span>Backend natif actif</span>
          </div>
        )}
      </div>

      <div className="scanner-tabs">
        <button
          className={`tab-btn ${activeTab === 'scan' ? 'active' : ''}`}
          onClick={() => setActiveTab('scan')}
        >
          📡 Scan Réseau
        </button>
        <button
          className={`tab-btn ${activeTab === 'devices' ? 'active' : ''}`}
          onClick={() => setActiveTab('devices')}
        >
          📱 Appareils ({devices.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'playstation' ? 'active' : ''}`}
          onClick={() => setActiveTab('playstation')}
        >
          🎮 PlayStation
        </button>
      </div>

      {activeTab === 'scan' && (
        <div className="scan-tab">
          <div className="scanner-controls">
            <button
              className={`scan-btn ${isScanning ? "scanning" : ""}`}
              onClick={handleScan}
              disabled={isScanning}
            >
              {isScanning ? (
                <>
                  <span className="spinner" />
                  <span>Scan en cours...</span>
                </>
              ) : displayResult ? (
                <>🔄 Relancer le scan</>
              ) : (
                <>📡 SCANNER MON RÉSEAU</>
              )}
            </button>

            {displayResult && (
              <div className="scan-stats">
                <div className="stat">
                  <span className="stat-label">Durée</span>
                  <span className="stat-value">{formatDuration(displayResult.duration_ms)}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Appareils</span>
                  <span className="stat-value">{displayResult.devices.length}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Interfaces</span>
                  <span className="stat-value">{displayResult.interfaces.length}</span>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="scan-error">
              <span className="error-icon">⚠️</span>
              <span>{error}</span>
              <button className="error-dismiss" onClick={() => setError(null)}>
                ✕
              </button>
            </div>
          )}

          {displayResult && displayResult.interfaces.length > 0 && (
            <div className="network-interfaces">
              <h3>Interfaces réseau détectées</h3>
              <div className="interfaces-grid">
                {displayResult.interfaces.map((iface, idx) => (
                  <div key={idx} className="interface-card">
                    <div className="interface-name">{iface.name}</div>
                    <div className="interface-ip">{iface.address}</div>
                    <div className="interface-subnet">{iface.subnet}</div>
                    <span className="interface-status active">Active</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {displayResult && (
            <div className="scan-results">
              <div className="results-header">
                <h3>Appareils détectés ({displayResult.devices.length})</h3>
              </div>

              {displayResult.devices.length === 0 ? (
                <div className="no-devices-found">
                  <div className="empty-icon">📡</div>
                  <p>Aucun appareil détecté sur le réseau local</p>
                  <p className="hint">
                    Vérifiez que vos appareils sont allumés et connectés au même réseau.
                  </p>
                </div>
              ) : (
                <div className="devices-grid">
                  {displayResult.devices.map((device) => (
                    <div key={device.ip} className="device-card">
                      <div className="device-header">
                        <span className="device-icon">
                          {getDeviceIcon(device.device_type)}
                        </span>
                        <div className="device-info">
                          <h4>{device.hostname || device.ip}</h4>
                          <span className="device-ip">{device.ip}</span>
                        </div>
                        <span className="device-status-dot online" />
                      </div>

                      <div className="device-details">
                        {device.mac && (
                          <div className="detail-row">
                            <span className="label">MAC</span>
                            <span className="value">{device.mac}</span>
                          </div>
                        )}
                        {device.manufacturer && (
                          <div className="detail-row">
                            <span className="label">Fabricant</span>
                            <span className="value">{device.manufacturer}</span>
                          </div>
                        )}
                        <div className="detail-row">
                          <span className="label">Type</span>
                          <span className="value">{device.device_type}</span>
                        </div>
                        <div className="detail-row">
                          <span className="label">Méthode</span>
                          <span className="value">{device.discovery_method.toUpperCase()}</span>
                        </div>
                      </div>

                      <div className="confidence-bar">
                        <span className="confidence-label">Confiance</span>
                        <div className="confidence-track">
                          <div
                            className="confidence-fill"
                            style={{
                              width: `${device.confidence}%`,
                              backgroundColor: getConfidenceColor(device.confidence),
                            }}
                          />
                        </div>
                        <span className="confidence-value">{device.confidence}%</span>
                      </div>

                      {device.sources.length > 0 && (
                        <div className="sources">
                          {device.sources.map((s, i) => (
                            <span key={i} className="source-tag">
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {displayResult.errors.length > 0 && (
                <div className="scan-errors">
                  <h4>Informations techniques</h4>
                  <ul>
                    {displayResult.errors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {!displayResult && !isScanning && (
            <div className="no-results">
              <div className="no-results-icon">📡</div>
              <h3>Aucun scan effectué</h3>
              <p>
                {isNative
                  ? "Cliquez sur « SCANNER MON RÉSEAU » pour découvrir tous les appareils de votre réseau local"
                  : "Le scan complet nécessite l'application desktop Tauri."}
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'devices' && (
        <div className="devices-tab">
          <div className="devices-header">
            <h3>Appareils enregistrés ({devices.length})</h3>
          </div>

          {loading ? (
            <div className="loading">Chargement...</div>
          ) : devices.length === 0 ? (
            <div className="no-devices">
              <p>Aucun appareil enregistré</p>
              <p className="hint">Lancez un scan pour détecter et nommer vos appareils</p>
            </div>
          ) : (
            <div className="registered-devices-grid">
              {devices.map((device) => (
                <div key={device.id} className="registered-device-card">
                  <div className="device-header">
                    <span className="device-icon">{getDeviceIcon(device.deviceType)}</span>
                    <div className="device-info">
                      <h4>{device.customName}</h4>
                      <span className="device-ip">{device.ip}</span>
                    </div>
                    <span className={`device-status-dot ${getDeviceStatus(device.lastSeen)}`} />
                  </div>

                  <div className="device-details">
                    {device.mac && (
                      <div className="detail-row">
                        <span className="label">MAC</span>
                        <span className="value">{device.mac}</span>
                      </div>
                    )}
                    {device.manufacturer && (
                      <div className="detail-row">
                        <span className="label">Fabricant</span>
                        <span className="value">{device.manufacturer}</span>
                      </div>
                    )}
                    <div className="detail-row">
                      <span className="label">Catégorie</span>
                      <span className="value">{device.category}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Dernière détection</span>
                      <span className="value">{new Date(device.lastSeen).toLocaleString('fr-FR')}</span>
                    </div>
                  </div>

                  <div className="device-actions">
                    <button className="action-btn" onClick={() => {
                      const newName = prompt('Nouveau nom :', device.customName);
                      if (newName) updateDeviceName(device.id, newName);
                    }}>
                      ✏️ Renommer
                    </button>
                    <button className="action-btn" onClick={() => {
                      const categories = ['computer', 'console', 'television', 'smartphone', 'printer', 'router', 'iot', 'speaker', 'other'];
                      const newCat = prompt(`Catégorie (${categories.join(', ')}):`, device.category);
                      if (newCat && categories.includes(newCat)) updateDeviceCategory(device.id, newCat);
                    }}>
                      🏷️ Catégorie
                    </button>
                    <button className="action-btn danger" onClick={() => {
                      if (confirm('Révoquer les autorisations ?')) revokePermissions(device.id);
                    }}>
                      🔒 Révoquer
                    </button>
                    <button className="action-btn danger" onClick={() => {
                      if (confirm('Supprimer cet appareil ?')) deleteDevice(device.id);
                    }}>
                      🗑️ Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'playstation' && (
        <div className="playstation-tab">
          <div className="playstation-header">
            <h3>Connexion PlayStation</h3>
            <p>Connectez vos consoles PS4 et PS5 à JARVIS</p>
          </div>

          <div className="playstation-grid">
            <PlayStationConnectionComponent
              type="ps4"
              onConnected={handlePlayStationConnected}
            />
            <PlayStationConnectionComponent
              type="ps5"
              onConnected={handlePlayStationConnected}
            />
          </div>

          <div className="playstation-info">
            <h4>Informations importantes</h4>
            <ul>
              <li>Les consoles doivent être sur le même réseau local</li>
              <li>Le Wake-on-LAN nécessite que la console soit en mode veille</li>
              <li>Le contrôle à distance complet nécessite l'application Remote Play officielle de Sony</li>
              <li>Certaines fonctionnalités sont limitées par les APIs officielles Sony</li>
            </ul>
          </div>
        </div>
      )}

      {namingRequest && (
        <DeviceNamingDialog
          device={namingRequest.device}
          onConfirm={namingRequest.onConfirm}
          onIgnore={namingRequest.onIgnore}
          onLater={namingRequest.onLater}
        />
      )}
    </div>
  );
};

export default NetworkScannerComponent;
