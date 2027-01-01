import React from "react";
import "./Security.css";

const Security: React.FC = () => {
  const securityStatus = [
    {
      id: "network",
      name: "Réseau",
      status: "secure",
      icon: "🛡️",
      description: "Scan local uniquement",
    },
    {
      id: "devices",
      name: "Appareils autorisés",
      status: "secure",
      icon: "🔒",
      description: "5 appareils vérifiés",
    },
    {
      id: "data",
      name: "Données",
      status: "secure",
      icon: "🔐",
      description: "Chiffrement actif",
    },
    {
      id: "auth",
      name: "Authentification",
      status: "secure",
      icon: "🔑",
      description: "Protection activée",
    },
  ];

  return (
    <div className="security-page">
      <div className="page-header">
        <h1>Sécurité</h1>
        <p>Gérez la sécurité de votre système JARVIS</p>
      </div>

      <div className="security-overview">
        <div className="security-score-card">
          <div className="score-circle">
            <span className="score-value">100</span>
            <span className="score-label">Score de sécurité</span>
          </div>
          <div className="score-status">
            <span className="status-indicator secure" />
            <span>Tout est sécurisé</span>
          </div>
        </div>
      </div>

      <div className="security-grid">
        {securityStatus.map((item) => (
          <div key={item.id} className="security-card">
            <div className="card-header">
              <span className="card-icon">{item.icon}</span>
              <h3>{item.name}</h3>
            </div>
            <div className="card-status">
              <span className={`status-dot ${item.status}`} />
              <span className="status-text">
                {item.status === "secure" ? "Sécurisé" : item.status === "warning" ? "Attention" : "Risqué"}
              </span>
            </div>
            <p className="card-description">{item.description}</p>
            <button className="card-action">Configurer</button>
          </div>
        ))}
      </div>

      <div className="security-logs">
        <h3>Journal de sécurité</h3>
        <div className="logs-list">
          <div className="log-entry">
            <span className="log-time">14:32</span>
            <span className="log-icon">✓</span>
            <span className="log-message">Scan réseau terminé — 0 menace détectée</span>
          </div>
          <div className="log-entry">
            <span className="log-time">14:30</span>
            <span className="log-icon">✓</span>
            <span className="log-message">Appareil autorisé : Mon PC</span>
          </div>
          <div className="log-entry">
            <span className="log-time">14:28</span>
            <span className="log-icon">✓</span>
            <span className="log-message">Connexion sécurisée établie</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Security;
