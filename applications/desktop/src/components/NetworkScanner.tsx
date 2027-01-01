import React, { useState, useCallback } from "react";
import { useTauriNetwork, TauriDiscoveredDevice, TauriScanResult } from "../hooks/useTauriNetwork";
import { DiscoveredDevice } from "../../../../jarvis/network/src/index";
import "./NetworkScanner.css";

interface NetworkScannerProps {
  onDeviceDiscovered?: (device: DiscoveredDevice) => void;
  onAddDevice?: (device: DiscoveredDevice) => void;
}

const NetworkScannerComponent: React.FC<NetworkScannerProps> = ({
  onDeviceDiscovered,
  onAddDevice,
}) => {
  const {
    isNative,
    isScanning,
    lastResult,
    error,
    setError,
    fullScan,
    getInterfaces,
  } = useTauriNetwork();

  const [localLastResult, setLocalLastResult] = useState<TauriScanResult | null>(null);
  const displayResult = localLastResult || lastResult;

  const [scanHistory, setScanHistory] = useState<Array<{ time: string; count: number }>>([]);

  const handleScan = useCallback(async () => {
    try {
      // D'abord récupérer les interfaces
      const interfaces = await getInterfaces();
      
      if (interfaces.length === 0) {
        setError("Aucune interface réseau détectée");
        return;
      }

      // Scanner chaque sous-réseau
      const allResults: TauriScanResult[] = [];
      
      for (const iface of interfaces) {
        if (iface.subnet) {
          const result = await fullScan(iface.subnet, 1000);
          allResults.push(result);
        }
      }

      // Fusionner les résultats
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
          time: new Date().toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          count: mergedDevices.length,
        },
        ...prev,
      ]);

      // Convertir vers le type frontend
      mergedDevices.forEach((dev) => {
        onDeviceDiscovered?.({
          id: `tauri-${dev.ip}`,
          ip: dev.ip,
          mac: dev.mac,
          hostname: dev.hostname,
          manufacturer: dev.manufacturer,
          deviceType: dev.device_type as any,
          status: dev.status as any,
          discoveryMethod: dev.discovery_method as any,
          confidence: dev.confidence,
          lastSeen: new Date().toISOString(),
          sources: dev.sources,
          services: dev.services,
        });
      });
    } catch (e: any) {
      if (e?.message?.includes("TAURI_UNAVAILABLE")) {
        setError(
          "Mode navigateur : scan limité. Utilisez l'application desktop Tauri pour un scan complet."
        );
      } else {
        setError(e.message || "Erreur de scan");
      }
    }
  }, [fullScan, getInterfaces, setError, onDeviceDiscovered]);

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

  const handleAdd = (device: TauriDiscoveredDevice) => {
    onAddDevice?.({
      id: `tauri-${device.ip}`,
      ip: device.ip,
      mac: device.mac,
      hostname: device.hostname,
      manufacturer: device.manufacturer,
      deviceType: device.device_type as any,
      status: device.status as any,
      discoveryMethod: device.discovery_method as any,
      confidence: device.confidence,
      lastSeen: new Date().toISOString(),
      sources: device.sources,
      services: device.services,
    });
  };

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
            <h3>
              Appareils détectés ({displayResult.devices.length})
            </h3>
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

                  <div className="device-actions">
                    <button className="action-btn add-btn" onClick={() => handleAdd(device)}>
                      ✓ Ajouter à JARVIS
                    </button>
                    <button className="action-btn ignore-btn">✗ Ignorer</button>
                  </div>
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
              : "Le scan complet nécessite l'application desktop Tauri. En mode navigateur, seul WebRTC est disponible."}
          </p>
        </div>
      )}
    </div>
  );
};

export default NetworkScannerComponent;
