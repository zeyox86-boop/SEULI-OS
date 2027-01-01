import React from "react";

interface HeaderProps {
  title: string;
}

const titleMap: Record<string, string> = {
  dashboard: "Tableau de bord",
  downloads: "Téléchargements",
  vms: "Machines virtuelles",
  settings: "Paramètres",
  about: "À propos",
};

const Header: React.FC<HeaderProps> = ({ title }) => {
  return (
    <header className="header">
      <h2>{titleMap[title] || title}</h2>
    </header>
  );
};

export default Header;
