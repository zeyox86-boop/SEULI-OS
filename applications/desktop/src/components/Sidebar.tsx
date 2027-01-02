import React from "react";
import "./Sidebar.css";

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate }) => {
  const navItems = [
    { id: "dashboard", label: "Accueil", icon: "home" },
    { id: "devices", label: "Appareils", icon: "devices" },
    { id: "commands", label: "Commandes", icon: "commands" },
    { id: "home3d", label: "Maison 3D", icon: "home3d" },
    { id: "jarvis", label: "Assistant JARVIS", icon: "assistant" },
    { id: "network", label: "Réseau", icon: "network" },
    { id: "diagnostics", label: "Diagnostic", icon: "diagnostics" },
    { id: "settings", label: "Paramètres", icon: "settings" },
    { id: "security", label: "Sécurité", icon: "security" },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00e5ff" />
                <stop offset="100%" stopColor="#0080ff" />
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path
              d="M 50 10 L 75 30 L 75 70 L 50 90 L 25 70 L 25 30 Z"
              fill="none"
              stroke="url(#logoGrad)"
              strokeWidth="3"
              filter="url(#glow)"
            />
            <path
              d="M 35 40 L 50 30 L 65 40 L 65 65 L 50 75 L 35 65 Z"
              fill="url(#logoGrad)"
              opacity="0.3"
            />
            <path
              d="M 50 20 C 40 25, 35 35, 35 50 C 35 65, 45 75, 55 75 L 55 45 C 50 45, 45 40, 45 35 C 45 30, 48 25, 50 20"
              fill="url(#logoGrad)"
              opacity="0.8"
            />
          </svg>
        </div>
        <div className="sidebar-title">SEULI OS</div>
        <div className="sidebar-subtitle">JARVIS v2.0.0</div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${currentPage === item.id ? "active" : ""}`}
            onClick={() => onNavigate(item.id)}
          >
            <NavIcon name={item.icon} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="mic-button" onClick={() => onNavigate("jarvis")}>
          <span className="mic-icon">🎤</span>
          <span className="mic-label">Parler à JARVIS</span>
        </button>
      </div>
    </aside>
  );
};

function NavIcon({ name }: { name: string }) {
  const icons: Record<string, string> = {
    home: "⌂",
    devices: "▣",
    commands: "⚡",
    home3d: "⌂",
    assistant: "◉",
    network: "◎",
    diagnostics: "🔍",
    settings: "⚙",
    security: "🛡",
  };
  return <span className="nav-icon">{icons[name] || "•"}</span>;
}

export default Sidebar;
