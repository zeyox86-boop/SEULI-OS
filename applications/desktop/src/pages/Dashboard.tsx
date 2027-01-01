import React, { useEffect, useState } from "react";
import { useJarvis } from "../hooks/useJarvis";
import "./Dashboard.css";

const Dashboard: React.FC = () => {
  const { devices } = useJarvis();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const onlineDevices = devices.filter(d => d.status === 'on');
  const offlineDevices = devices.filter(d => d.status === 'off');
  const standbyDevices = devices.filter(d => d.status === 'standby');
  const authorizedDevices = devices.filter(d => d.authorized);

  return (
    <div className="dashboard-page">
      <div className="dashboard-welcome">
        <div className="welcome-content">
          <h1>Bienvenue sur SEULI OS</h1>
          <p>Assistant JARVIS prêt à vous servir</p>
        </div>
        <div className="welcome-clock">
          <div className="clock-time">{formatTime(currentTime)}</div>
          <div className="clock-date">{formatDate(currentTime)}</div>
        </div>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon">📟</div>
          <div className="stat-content">
            <div className="stat-value">{devices.length}</div>
            <div className="stat-label">Appareils enregistrés</div>
          </div>
        </div>

        <div className="stat-card stat-online">
          <div className="stat-icon">✓</div>
          <div className="stat-content">
            <div className="stat-value">{onlineDevices.length}</div>
            <div className="stat-label">En ligne</div>
          </div>
        </div>

        <div className="stat-card stat-offline">
          <div className="stat-icon">⏻</div>
          <div className="stat-content">
            <div className="stat-value">{offlineDevices.length}</div>
            <div className="stat-label">Éteints</div>
          </div>
        </div>

        <div className="stat-card stat-standby">
          <div className="stat-icon">◉</div>
          <div className="stat-content">
            <div className="stat-value">{standbyDevices.length}</div>
            <div className="stat-label">En veille</div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h3>État du système</h3>
          <div className="system-status">
            <div className="status-item">
              <span className="status-label">Noyau</span>
              <span className="status-value status-ok">Fonctionnel</span>
            </div>
            <div className="status-item">
              <span className="status-label">JARVIS Core</span>
              <span className="status-value status-ok">Opérationnel</span>
            </div>
            <div className="status-item">
              <span className="status-label">Catalogue</span>
              <span className="status-value status-ok">{devices.length} appareils</span>
            </div>
            <div className="status-item">
              <span className="status-label">Appareils autorisés</span>
              <span className="status-value">{authorizedDevices.length}/{devices.length}</span>
            </div>
            <div className="status-item">
              <span className="status-label">Réseau</span>
              <span className="status-value status-ok">Connecté</span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3>Actions rapides</h3>
          <div className="quick-actions">
            <button className="quick-action-btn" onClick={() => window.location.hash = '#devices'}>
              <span className="action-icon">📟</span>
              <span>Voir les appareils</span>
            </button>
            <button className="quick-action-btn" onClick={() => window.location.hash = '#jarvis'}>
              <span className="action-icon">🤖</span>
              <span>Ouvrir JARVIS</span>
            </button>
            <button className="quick-action-btn">
              <span className="action-icon">⚡</span>
              <span>Mode Gaming</span>
            </button>
            <button className="quick-action-btn">
              <span className="action-icon">🌙</span>
              <span>Mode Nuit</span>
            </button>
          </div>
        </div>

        {devices.length > 0 && (
          <div className="card">
            <h3>Appareils récents</h3>
            <div className="recent-devices">
              {devices.slice(0, 5).map(device => (
                <div key={device.id} className="recent-device">
                  <span className="device-icon">
                    {device.category === 'computer' ? '💻' : 
                     device.category === 'television' ? '📺' : 
                     device.category === 'console' ? '🎮' : '📟'}
                  </span>
                  <div className="device-info">
                    <span className="device-name">{device.name}</span>
                    <span className="device-status">
                      {device.status === 'on' ? '🟢' : 
                       device.status === 'off' ? '⚫' : 
                       device.status === 'standby' ? '🟡' : '⚪'}
                      {' '}{device.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card">
          <h3>À propos de SEULI OS</h3>
          <div className="about-info">
            <div className="info-item">
              <span>Version</span>
              <strong>2.0.0 JARVIS</strong>
            </div>
            <div className="info-item">
              <span>Architecture</span>
              <strong>x86-64</strong>
            </div>
            <div className="info-item">
              <span>Assistant</span>
              <strong>JARVIS Core v1.0</strong>
            </div>
            <div className="info-item">
              <span>Build</span>
              <strong>Phase 2 - Interface</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
