import React from "react";
import VersionCard from "../components/VersionCard";

const Dashboard: React.FC = () => {
  return (
    <div>
      <div className="grid grid-3" style={{ marginBottom: 24 }}>
        <div className="card stat-card">
          <div className="stat-value">1.0.0</div>
          <div className="stat-label">Version SEULI OS</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">✅</div>
          <div className="stat-label">Test QEMU</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">x86-64</div>
          <div className="stat-label">Architecture</div>
        </div>
      </div>

      <VersionCard
        version="dev-latest"
        commitSha="f773224"
        buildDate="2026-12-31"
        qemuStatus="SUCCESS"
      />

      <div className="card">
        <h3>État du système</h3>
        <div className="list-item">
          <span>Noyau</span>
          <strong style={{ color: "#4caf50" }}>Fonctionnel</strong>
        </div>
        <div className="list-item">
          <span>Bootloader</span>
          <strong>Multiboot2 (GRUB)</strong>
        </div>
        <div className="list-item">
          <span>Système de fichiers</span>
          <strong>SEULIFS</strong>
        </div>
        <div className="list-item">
          <span>Console</span>
          <strong>Framebuffer + UART COM1</strong>
        </div>
        <div className="list-item">
          <span>Pilotes</span>
          <strong>ATA, RTC, RTL8139, Serial</strong>
        </div>
      </div>

      <div className="card">
        <h3>Actions rapides</h3>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button className="btn btn-primary">Télécharger ISO</button>
          <button className="btn btn-secondary">Lancer QEMU</button>
          <button className="btn btn-secondary">Ouvrir terminal</button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
