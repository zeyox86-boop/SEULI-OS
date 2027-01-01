import React, { useState } from "react";

const Settings: React.FC = () => {
  const [theme, setTheme] = useState("system");
  const [notifications, setNotifications] = useState(true);
  const [downloadPath, setDownloadPath] = useState("~/Downloads/SEULI-OS");

  return (
    <div>
      <div className="card">
        <h3>Apparence</h3>
        <div className="list-item">
          <span>Thème</span>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            style={{
              padding: "6px 12px",
              borderRadius: 6,
              border: "1px solid var(--border-color)",
              background: "var(--bg-secondary)",
              color: "var(--text-primary)",
            }}
          >
            <option value="system">Système</option>
            <option value="light">Clair</option>
            <option value="dark">Sombre</option>
          </select>
        </div>
      </div>

      <div className="card">
        <h3>Notifications</h3>
        <div className="list-item">
          <span>Notifications de mises à jour</span>
          <label style={{ cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
            />
            <span style={{ marginLeft: 8 }}>Activé</span>
          </label>
        </div>
      </div>

      <div className="card">
        <h3>Téléchargements</h3>
        <div className="list-item">
          <span>Répertoire de téléchargement</span>
          <input
            type="text"
            value={downloadPath}
            onChange={(e) => setDownloadPath(e.target.value)}
            style={{
              padding: "6px 12px",
              borderRadius: 6,
              border: "1px solid var(--border-color)",
              background: "var(--bg-secondary)",
              color: "var(--text-primary)",
              width: 200,
            }}
          />
        </div>
      </div>

      <div className="card">
        <h3>À propos</h3>
        <div className="list-item">
          <span>Application</span>
          <strong>SEULI OS Companion Desktop</strong>
        </div>
        <div className="list-item">
          <span>Version</span>
          <strong>1.0.0</strong>
        </div>
        <div className="list-item">
          <span>Technologie</span>
          <strong>Tauri 2.0 + React + TypeScript</strong>
        </div>
      </div>
    </div>
  );
};

export default Settings;
