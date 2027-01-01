import React, { useState, useEffect } from "react";
import "./Header.css";

interface HeaderProps {
  title?: string;
}

const Header: React.FC<HeaderProps> = ({ title }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [networkStatus, setNetworkStatus] = useState<{
    connected: boolean;
    type: string;
  }>({ connected: true, type: "wifi" });

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    // Vérifier l'état du réseau
    const checkNetwork = () => {
      setNetworkStatus({
        connected: navigator.onLine,
        type: navigator.onLine ? "wifi" : "offline",
      });
    };

    checkNetwork();
    window.addEventListener("online", checkNetwork);
    window.addEventListener("offline", checkNetwork);

    return () => {
      clearInterval(timer);
      window.removeEventListener("online", checkNetwork);
      window.removeEventListener("offline", checkNetwork);
    };
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("fr-FR", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <header className="header">
      <div className="header-status">
        <div className="status-item">
          <span className="status-icon">📶</span>
          <span>Réseau :</span>
          <span
            className="status-value"
            style={{
              color: networkStatus.connected ? "var(--accent-green)" : "var(--accent-red)",
            }}
          >
            {networkStatus.connected ? "Connecté" : "Déconnecté"}
          </span>
          <span className="status-dot" style={{ background: networkStatus.connected ? "var(--accent-green)" : "var(--accent-red)" }} />
        </div>

        <div className="status-item">
          <span className="status-icon">🛡️</span>
          <span>Sécurité :</span>
          <span className="status-value" style={{ color: "var(--accent-green)" }}>
            Active
          </span>
          <span className="status-dot" style={{ background: "var(--accent-green)" }} />
        </div>
      </div>

      <div className="header-time">
        <div className="time">{formatTime(currentTime)}</div>
        <div className="date">{formatDate(currentTime)}</div>
      </div>
    </header>
  );
};

export default Header;
