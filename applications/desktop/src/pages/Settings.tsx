import React, { useState } from "react";
import "./Settings.css";

const Settings: React.FC = () => {
  const [settings, setSettings] = useState({
    theme: "dark",
    language: "fr",
    notifications: true,
    autoStart: true,
    microphone: false,
    autoScan: false,
    scanInterval: 30,
    encryption: true,
  });

  const handleChange = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    // Sauvegarder les paramètres
    localStorage.setItem("seuli-settings", JSON.stringify({ ...settings, [key]: value }));
  };

  return (
    <div className="settings-page">
      <div className="page-header">
        <h1>Paramètres</h1>
        <p>Configurez votre expérience SEULI OS JARVIS</p>
      </div>

      <div className="settings-grid">
        <div className="settings-section">
          <h3>Apparence</h3>
          <div className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Thème</span>
              <span className="setting-desc">Interface sombre futuriste</span>
            </div>
            <select
              value={settings.theme}
              onChange={(e) => handleChange("theme", e.target.value)}
              className="setting-select"
            >
              <option value="dark">Sombre</option>
              <option value="darker">Très sombre</option>
            </select>
          </div>
        </div>

        <div className="settings-section">
          <h3>Général</h3>
          <div className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Langue</span>
              <span className="setting-desc">Langue de l'interface</span>
            </div>
            <select
              value={settings.language}
              onChange={(e) => handleChange("language", e.target.value)}
              className="setting-select"
            >
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Démarrage automatique</span>
              <span className="setting-desc">Lancer JARVIS au démarrage</span>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.autoStart}
                onChange={(e) => handleChange("autoStart", e.target.checked)}
              />
              <span className="toggle-slider" />
            </label>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Notifications</span>
              <span className="setting-desc">Alertes et mises à jour</span>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.notifications}
                onChange={(e) => handleChange("notifications", e.target.checked)}
              />
              <span className="toggle-slider" />
            </label>
          </div>
        </div>

        <div className="settings-section">
          <h3>Assistant Vocal</h3>
          <div className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Microphone</span>
              <span className="setting-desc">Reconnaissance vocale</span>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.microphone}
                onChange={(e) => handleChange("microphone", e.target.checked)}
              />
              <span className="toggle-slider" />
            </label>
          </div>
        </div>

        <div className="settings-section">
          <h3>Réseau</h3>
          <div className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Scan automatique</span>
              <span className="setting-desc">Détecter les nouveaux appareils</span>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.autoScan}
                onChange={(e) => handleChange("autoScan", e.target.checked)}
              />
              <span className="toggle-slider" />
            </label>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Intervalle de scan</span>
              <span className="setting-desc">Fréquence en minutes</span>
            </div>
            <input
              type="number"
              value={settings.scanInterval}
              onChange={(e) => handleChange("scanInterval", parseInt(e.target.value))}
              className="setting-input"
              min={5}
              max={120}
            />
          </div>
        </div>

        <div className="settings-section">
          <h3>Sécurité</h3>
          <div className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Chiffrement</span>
              <span className="setting-desc">Communications sécurisées</span>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.encryption}
                onChange={(e) => handleChange("encryption", e.target.checked)}
              />
              <span className="toggle-slider" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
