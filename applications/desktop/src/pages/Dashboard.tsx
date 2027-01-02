import React, { useEffect, useState } from "react";
import { useJarvis } from "../hooks/useJarvis";
import { Device } from "@jarvis-core/types";
import "./Dashboard.css";

interface DashboardProps {
  onNavigate?: (page: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { devices } = useJarvis();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [jarvisState, setJarvisState] = useState<"idle" | "listening" | "processing" | "executing" | "error">("idle");
  const [command, setCommand] = useState("");
  const [commandHistory, setCommandHistory] = useState<Array<{ text: string; response: string; time: Date }>>([]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  };

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return "Bonjour";
    if (hour < 18) return "Bon après-midi";
    return "Bonsoir";
  };

  const onlineDevices = devices.filter((d) => d.status === "on");
  const standbyDevices = devices.filter((d) => d.status === "standby");
  const offlineDevices = devices.filter((d) => d.status === "off");

  const getDeviceIcon = (device: Device) => {
    const icons: Record<string, string> = {
      computer: "💻",
      television: "📺",
      console: "🎮",
      light: "💡",
      speaker: "🔊",
      thermostat: "🌡️",
      camera: "📷",
      lock: "🔒",
      router: "🌐",
      phone: "📱",
      appliance: "🏠",
    };
    return icons[device.category] || "📟";
  };

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;

    setJarvisState("processing");

    // Simuler le traitement
    setTimeout(() => {
      setJarvisState("executing");
      setCommandHistory((prev) => [
        {
          text: command,
          response: `Commande reçue : "${command}"`,
          time: new Date(),
        },
        ...prev,
      ]);
      setCommand("");
      setTimeout(() => setJarvisState("idle"), 1500);
    }, 1000);
  };

  const handleDeviceControl = (device: Device) => {
    onNavigate?.("devices");
  };

  return (
    <div className="dashboard-page">
      {/* Section centrale avec avatar JARVIS */}
      <div className="dashboard-hero">
        <div className="hero-content">
          <div className="jarvis-avatar-container">
            <div className={`avatar-ring ${jarvisState}`}>
              <div className="avatar-core">
                <svg viewBox="0 0 100 100" className="jarvis-icon">
                  <defs>
                    <linearGradient id="avatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#00e5ff" />
                      <stop offset="100%" stopColor="#0080ff" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 25 30 L 50 15 L 75 30 L 75 60 L 50 75 L 25 60 Z"
                    fill="none"
                    stroke="url(#avatarGrad)"
                    strokeWidth="2"
                  />
                  <circle cx="40" cy="40" r="4" fill="url(#avatarGrad)" />
                  <circle cx="60" cy="40" r="4" fill="url(#avatarGrad)" />
                  <path
                    d="M 40 55 Q 50 60 60 55"
                    fill="none"
                    stroke="url(#avatarGrad)"
                    strokeWidth="2"
                  />
                </svg>
              </div>
            </div>
            {jarvisState !== "idle" && (
              <div className="avatar-status-indicator">
                {jarvisState === "listening" && "🎤"}
                {jarvisState === "processing" && "⚙️"}
                {jarvisState === "executing" && "✓"}
                {jarvisState === "error" && "⚠️"}
              </div>
            )}
          </div>

          <div className="hero-text">
            <h1 className="hero-greeting">{getGreeting()} !</h1>
            <p className="hero-subtitle">Que souhaitez-vous faire ?</p>
          </div>
        </div>

        {/* Carte système */}
        <div className="system-health-card">
          <div className="health-header">
            <span className="health-icon">💓</span>
            <span className="health-title">Système</span>
          </div>
          <div className="health-status">
            <span className="status-dot-green" />
            <span>Tout fonctionne bien</span>
          </div>
        </div>
      </div>

      {/* Grille d'appareils favoris */}
      <div className="devices-section">
        <div className="devices-grid">
          {devices.slice(0, 6).map((device) => (
            <div key={device.id} className="device-card">
              <div className="device-icon">{getDeviceIcon(device)}</div>
              <div className="device-info">
                <h3 className="device-name">{device.name}</h3>
                <div className="device-status">
                  <span
                    className="status-dot"
                    style={{
                      background:
                        device.status === "on"
                          ? "var(--accent-green)"
                          : device.status === "standby"
                          ? "var(--accent-yellow)"
                          : "var(--text-dim)",
                    }}
                  />
                  <span>
                    {device.status === "on"
                      ? "En ligne"
                      : device.status === "standby"
                      ? "En veille"
                      : "Hors ligne"}
                  </span>
                </div>
              </div>
              <button
                className="device-control-btn"
                onClick={() => handleDeviceControl(device)}
              >
                <span>⏻</span>
                <span>Contrôler</span>
              </button>
            </div>
          ))}

          {devices.length === 0 && (
            <div className="empty-state">
              <p>Aucun appareil enregistré</p>
              <button className="btn-primary" onClick={() => onNavigate?.("devices")}>
                Ajouter un appareil
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Panneau droit : Maison et Appareils */}
      <div className="side-panel">
        <div className="house-3d-card">
          <div className="card-header">
            <span className="card-icon">🏠</span>
            <h3>Maison</h3>
          </div>
          <div className="house-status">
            <span className="mode-label">Mode :</span>
            <span className="mode-value">Normal</span>
          </div>
          <div className="house-visual">
            <div className="house-illustration">
              <div className="house-body">
                <div className="house-roof" />
                <div className="house-windows">
                  <div className="window" />
                  <div className="window" />
                  <div className="window" />
                  <div className="window" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="devices-summary-card">
          <h3>Appareils</h3>
          <div className="devices-stats">
            <div className="stat-item">
              <span className="stat-dot" style={{ background: "var(--accent-green)" }} />
              <span>{onlineDevices.length} en ligne</span>
            </div>
            {standbyDevices.length > 0 && (
              <div className="stat-item">
                <span className="stat-dot" style={{ background: "var(--accent-yellow)" }} />
                <span>{standbyDevices.length} en veille</span>
              </div>
            )}
            {offlineDevices.length > 0 && (
              <div className="stat-item">
                <span className="stat-dot" style={{ background: "var(--text-dim)" }} />
                <span>{offlineDevices.length} hors ligne</span>
              </div>
            )}
          </div>
          <div className="devices-progress">
            <div
              className="progress-bar"
              style={{
                width: `${devices.length > 0 ? (onlineDevices.length / devices.length) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Barre de commande vocale */}
      <div className="command-bar">
        <form onSubmit={handleCommandSubmit} className="command-form">
          <span className="command-icon">⌨️</span>
          <input
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Tapez une commande..."
            className="command-input"
          />
          <button type="submit" className="command-submit">
            <span>➤</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default Dashboard;
