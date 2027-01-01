import React from "react";

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: "dashboard" | "downloads" | "vms" | "settings" | "about") => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate }) => {
  const navItems = [
    { id: "dashboard", label: "Tableau de bord", icon: "⊞" },
    { id: "downloads", label: "Téléchargements", icon: "⬇" },
    { id: "vms", label: "Machines virtuelles", icon: "▣" },
    { id: "settings", label: "Paramètres", icon: "⚙" },
    { id: "about", label: "À propos", icon: "ⓘ" },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h1>SEULI OS</h1>
        <p>Companion v1.0.0</p>
      </div>
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${currentPage === item.id ? "active" : ""}`}
            onClick={() => onNavigate(item.id as "dashboard" | "downloads" | "vms" | "settings" | "about")}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
