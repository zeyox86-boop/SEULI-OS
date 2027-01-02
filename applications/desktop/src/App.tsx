import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import Devices from "./pages/Devices";
import Home3D from "./pages/Home3D";
import JarvisAssistant from "./pages/JarvisAssistant";
import Network from "./pages/Network";
import NetworkDiagnostics from "./pages/NetworkDiagnostics";
import Settings from "./pages/Settings";
import Security from "./pages/Security";
import CustomCommandsPage from "./pages/CustomCommands";
import "./App.css";

type Page = "dashboard" | "devices" | "home3d" | "jarvis" | "network" | "diagnostics" | "commands" | "settings" | "security";

function App() {
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");

  const handleNavigate = (page: string) => {
    setCurrentPage(page as Page);
  };

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard onNavigate={handleNavigate} />;
      case "devices":
        return <Devices />;
      case "home3d":
        return <Home3D />;
      case "jarvis":
        return <JarvisAssistant />;
      case "network":
        return <Network />;
      case "diagnostics":
        return <NetworkDiagnostics />;
      case "commands":
        return <CustomCommandsPage />;
      case "settings":
        return <Settings />;
      case "security":
        return <Security />;
      default:
        return <Dashboard onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="app-container">
      <Sidebar currentPage={currentPage} onNavigate={handleNavigate} />
      <div className="main-content">
        <Header />
        <div className="page-content">{renderPage()}</div>
      </div>
    </div>
  );
}

export default App;
