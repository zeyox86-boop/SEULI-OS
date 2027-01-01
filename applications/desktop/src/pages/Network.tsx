import React from "react";
import NetworkScannerComponent from "../components/NetworkScanner";
import { DiscoveredDevice } from "../../../../jarvis/network/src/index";
import "./Network.css";

const Network: React.FC = () => {
  const handleDiscovered = (device: DiscoveredDevice) => {
    console.log("Discovered:", device);
  };

  const handleAdd = (device: DiscoveredDevice) => {
    console.log("Add:", device);
    alert(`Appareil ${device.hostname || device.ip} ajouté`);
  };

  return (
    <div className="network-page">
      <div className="page-header">
        <h1>Réseau Local</h1>
        <p>Découvrez et connectez les appareils de votre réseau</p>
      </div>

      <div className="network-info">
        <div className="info-card">
          <div className="info-icon">📶</div>
          <div className="info-content">
            <h4>Réseau</h4>
            <p>Local — 192.168.x.x</p>
          </div>
        </div>
        <div className="info-card">
          <div className="info-icon">🛡️</div>
          <div className="info-content">
            <h4>Sécurité</h4>
            <p>Active — Scan local uniquement</p>
          </div>
        </div>
        <div className="info-card">
          <div className="info-icon">⚡</div>
          <div className="info-content">
            <h4>Méthodes</h4>
            <p>WebRTC, mDNS, SSDP</p>
          </div>
        </div>
      </div>

      <NetworkScannerComponent
        onDeviceDiscovered={handleDiscovered}
        onAddDevice={handleAdd}
      />
    </div>
  );
};

export default Network;
