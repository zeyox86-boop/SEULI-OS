import React, { useState, useCallback, useEffect } from "react";
import { useTauriNetwork, TauriDiscoveredDevice, TauriScanResult } from "../hooks/useTauriNetwork";
import { deviceDB } from "../db/deviceDatabase";
import DeviceNamingDialog from "./DeviceNamingDialog";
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
    sendWoL,
  } = useTauriNetwork();

  const [displayResult, setDisplayResult] = useState<TauriScanResult | null>(null);
  const [knownDeviceIds, setKnownDeviceIds] = useState<{ macs: string[]; ips: string[] }>({ macs: [], ips: [] });
  const [namingQueue, setNamingQueue] = useState<TauriDiscoveredDevice[]>([]);
  const [currentNaming, setCurrentNaming] = useState<TauriDiscoveredDevice | null>(null);

  // Charger les appareils connus au montage
  useEffect(() => {
    loadKnownDevices();
  }, []);

  const loadKnownDevices = useCallback(async () => {
    try {
      const devices = await deviceDB.getAllDevices();
      const macs = devices.map(d => d.mac?.toUpperCase()).filter(Boolean) as string[];
      const ips = devices.map(d => d.ip).filter(Boolean);
      setKnownDeviceIds({ macs, ips });
    } catch {
      // IndexedDB non disponible
    }
  }, []);

  const handleScan = useCallback(async () => {
    try {
      setError(null);
      const interfaces = await getInterfaces();

      if (interfaces.length === 0) {
        setError("Aucune interface réseau détectée. Vérifiez votre connexion.");
        return;
      }

      // Scanner chaque sous-réseau
      const allDevices: TauriDiscoveredDevice[] = [];
      let totalDuration = 0;

      for (const iface of interfaces) {
        if (iface.subnet) {
          // Utiliser le subnet réel (avec le bon prefix) plutôt que de supposer /24
          const result = await fullScan(iface.subnet, 800, knownDeviceIds.macs, knownDeviceIds.ips);
          if (result) {
            allDevices.push(...result.devices);
            totalDuration += result.duration_ms;
          }
        }
      }

      const mergedResult: TauriScanResult = {
        timestamp: new Date().toISOString(),
        duration_ms: totalDuration,
        interfaces,
        devices: allDevices,
        errors: [],
        summary: {
          total_scanned: interfaces.length * 254,
          alive: allDevices.length,
          new_devices: allDevices.filter(d => d.is_new).length,
          known_devices: allDevices.filter(d => !d.is_new).length,
          unreachable: interfaces.length * 254 - allDevices.length,
        },
      };

      setDisplayResult(mergedResult);

      // Mettre en file les nouveaux appareils pour nommage
      const newDevices = allDevices.filter(d => d.is_new);
      if (newDevices.length > 0) {
        setNamingQueue(newDevices);
        setCurrentNaming(newDevices[0]);
      }
    } catch (e: any) {
      if (e?.message?.includes("TAURI_UNAVAILABLE")) {
        setError("Mode navigateur : le scan complet nécessite l'application desktop Tauri.");
      } else {
        setError(e.message || "Erreur de scan");
      }
    }
  }, [fullScan, getInterfaces, setError, knownDeviceIds]);

  const handleConfirmName = useCallback(async (device: TauriDiscoveredDevice, name: string, category: string) => {
    try {
      await deviceDB.addDevice({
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
          grantedBy: "user",
        },
      });

      // Passer au suivant
      setNamingQueue(prev => {
        const remaining = prev.slice(1);
        setCurrentNaming(remaining.length > 0 ? remaining[0] : null);
        return remaining;
      });

      // Recharger les appareils connus
      await loadKnownDevices();
    } catch {
      setError("Impossible d'enregistrer l'appareil");
    }
  }, [loadKnownDevices, setError]);

  const handleIgnore = useCallback(() => {
    setNamingQueue(prev => {
      const remaining = prev.slice(1);
      setCurrentNaming(remaining.length > 0 ? remaining[0] : null);
      return remaining;
    });
  }, []);

  const handleLater = useCallback(() => {
    setCurrentNaming(null);
  }, []);

  const handleWoL = useCallback(async (mac: string) => {
    const ok = await sendWoL(mac);
    if (ok) {
      alert(`Paquet Wake-on-LAN envoyé à ${mac}\n\nNote: Ceci envoie le paquet magique. Le réveil de l'appareil dépend de sa configuration WoL.`);
    } else {
      setError("Échec de l'envoi Wake-on-LAN");
    }
  }, [sendWoL, setError]);

  const handleExportJSON = useCallback(() => {
    if (!displayResult) return;
    
    const exportData = {
      schemaVersion: "1.0.0",
      exportedAt: new Date().toISOString(),
      application: "SEULI OS JARVIS",
      scanResult: {
        timestamp: displayResult.timestamp,
        duration_ms: displayResult.duration_ms,
        summary: displayResult.summary,
        interfaces: displayResult.interfaces.map(iface => ({
          name: iface.name,
          address: iface.address,
          prefix_len: iface.prefix_len,
          subnet: iface.subnet,
          mac: iface.mac || null,
          active: iface.active,
        })),
        devices: displayResult.devices.map(d => ({
          ip: d.ip,
          mac: d.mac || null,
          hostname: d.hostname || null,
          manufacturer: d.manufacturer || null,
          deviceType: d.device_type,
          status: d.status,
          confidence: d.confidence,
          confidenceNote: d.confidence >= 90 ? "Identification confirmée (MAC + fabricant)" :
                         d.confidence >= 80 ? "Identification probable (MAC seule)" :
                         d.confidence >= 60 ? "Estimation (services détectés)" :
                         "Estimation faible (ping seul)",
          discoveryMethod: d.discovery_method,
          sources: d.sources,
          services: d.services,
          isNew: d.is_new,
        })),
      },
    };
    
    const jsonString = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seuli-scan-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [displayResult]);

  const formatDuration = (ms: number) => ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;

  const getDeviceIcon = (type: string) => {
    const icons: Record<string, string> = {
      computer: "💻", "computer-windows": "🖥️", "computer-linux": "🐧", "computer-macos": "🍎",
      console: "🎮", "console-ps4": "🎮", "console-ps5": "🎮", "console-xbox": "🎮",
      television: "📺", smartphone: "📱", tablet: "📱", printer: "🖨️",
      router: "🌐", iot: "🏠", speaker: "🔊", unknown: "❓",
    };
    return icons[type] || "❓";
  };

  const getConfidenceColor = (c: number) => c >= 75 ? "var(--accent-green)" : c >= 50 ? "var(--accent-yellow)" : "var(--accent-red)";

  const getServiceIcon = (service: string) => {
    const icons: Record<string, string> = {
      SSH: "🔐", HTTP: "🌐", HTTPS: "🔒", SMB: "📁", mDNS: "🔍",
      SSDP: "📡", Chromecast: "📺", Plex: "🎬", "HTTP-Alt": "🌐",
      "Printer-JetDirect": "🖨️", Printer: "🖨️", WSD: "📡",
      AirPlay: "🎵", "DAAP/iTunes": "🎵", Syslog: "📋",
      UPnP: "🔌", Synology: "💾", "IPP/CUPS": "🖨️",
    };
    return icons[service] || "🔌";
  };

  return (
    <div className="network-scanner">
      <div className="scanner-header">
        <div className="header-content">
          <h2>Scanner Réseau</h2>
          <p>
            {isNative
              ? "Scan complet : Ping + ARP + Services + Résolution DNS"
              : "Mode navigateur — scan limité"}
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
          <button className="export-btn" onClick={handleExportJSON} title="Exporter les résultats en JSON">
            📥 Export JSON
          </button>
        )}

        {displayResult?.summary && (
          <div className="scan-stats">
            <div className="stat">
              <span className="stat-label">Durée</span>
              <span className="stat-value">{formatDuration(displayResult.duration_ms)}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Détectés</span>
              <span className="stat-value">{displayResult.summary.alive}</span>
            </div>
            <div className="stat new">
              <span className="stat-label">Nouveaux</span>
              <span className="stat-value">{displayResult.summary.new_devices}</span>
            </div>
            <div className="stat known">
              <span className="stat-label">Connus</span>
              <span className="stat-value">{displayResult.summary.known_devices}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Injoignables</span>
              <span className="stat-value">{displayResult.summary.unreachable}</span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="scan-error">
          <span>⚠️</span>
          <span>{error}</span>
          <button className="error-dismiss" onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {displayResult && displayResult.interfaces.length > 0 && (
        <div className="network-interfaces">
          <h3>Interfaces réseau ({displayResult.interfaces.length})</h3>
          <div className="interfaces-grid">
            {displayResult.interfaces.map((iface, idx) => (
              <div key={idx} className="interface-card">
                <div className="interface-name">{iface.name}</div>
                <div className="interface-ip">{iface.address}</div>
                <div className="interface-subnet">
                  Sous-réseau : {iface.subnet} (/{iface.prefix_len})
                  {iface.prefix_len !== 24 && (
                    <span className="prefix-warning"> ⚠️ Non /24</span>
                  )}
                </div>
                {iface.mac && <div className="interface-mac">MAC : {iface.mac}</div>}
                <span className="interface-status active">Active</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {displayResult && (
        <div className="scan-results">
          <h3>Appareils détectés ({displayResult.devices.length})</h3>

          {displayResult.devices.length === 0 ? (
            <div className="no-devices-found">
              <div className="empty-icon">📡</div>
              <p>Aucun appareil détecté</p>
              <p className="hint">Vérifiez que vos appareils sont allumés et sur le même réseau.</p>
            </div>
          ) : (
            <div className="devices-grid">
              {displayResult.devices.map((device) => (
                <div key={device.ip} className={`device-card ${device.is_new ? 'new-device' : 'known-device'}`}>
                  <div className="device-header">
                    <span className="device-icon">{getDeviceIcon(device.device_type)}</span>
                    <div className="device-info">
                      <h4>{device.hostname || device.ip}</h4>
                      <span className="device-ip">{device.ip}</span>
                    </div>
                    {device.is_new && <span className="new-badge">NOUVEAU</span>}
                  </div>

                  <div className="device-details">
                    {device.mac && (
                      <div className="detail-row">
                        <span className="label">MAC</span>
                        <span className="value mono">{device.mac}</span>
                      </div>
                    )}
                    {device.manufacturer && (
                      <div className="detail-row">
                        <span className="label">Fabricant</span>
                        <span className="value">{device.manufacturer}</span>
                      </div>
                    )}
                    {device.hostname && (
                      <div className="detail-row">
                        <span className="label">Hostname</span>
                        <span className="value">{device.hostname}</span>
                      </div>
                    )}
                    <div className="detail-row">
                      <span className="label">Type</span>
                      <span className="value">{device.device_type === 'unknown' ? 'Inconnu' : device.device_type}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Détection</span>
                      <span className="value">{device.sources.map(s => s.toUpperCase()).join(', ')}</span>
                    </div>
                  </div>

                  {device.services.length > 0 && (
                    <div className="services-section">
                      <span className="services-label">Services détectés :</span>
                      <div className="services-tags">
                        {device.services.map((s, i) => (
                          <span key={i} className="service-tag" title={s}>
                            {getServiceIcon(s)} {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="confidence-bar">
                    <span className="confidence-label">Confiance</span>
                    <div className="confidence-track">
                      <div className="confidence-fill" style={{ width: `${device.confidence}%`, backgroundColor: getConfidenceColor(device.confidence) }} />
                    </div>
                    <span className="confidence-value">{device.confidence}%</span>
                  </div>

                  <div className="device-actions">
                    {device.is_new && (
                      <button className="action-btn add-btn" onClick={() => setCurrentNaming(device)}>
                        ✓ Nommer et ajouter
                      </button>
                    )}
                    {device.mac && (
                      <button className="action-btn wol-btn" onClick={() => handleWoL(device.mac!)} title="Wake-on-LAN">
                        ⚡ WoL
                      </button>
                    )}
                    {!device.is_new && (
                      <span className="known-label">✓ Déjà enregistré</span>
                    )}
                  </div>
                </div>
              ))}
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

      {currentNaming && (
        <DeviceNamingDialog
          device={currentNaming}
          onConfirm={(name, category) => handleConfirmName(currentNaming, name, category)}
          onIgnore={handleIgnore}
          onLater={handleLater}
          queueCount={namingQueue.length}
        />
      )}
    </div>
  );
};

export default NetworkScannerComponent;
