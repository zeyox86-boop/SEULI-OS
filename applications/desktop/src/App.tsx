import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import Devices from "./pages/Devices";
import JarvisAssistant from "./pages/JarvisAssistant";
import Downloads from "./pages/Downloads";
import VirtualMachines from "./pages/VirtualMachines";
import Settings from "./pages/Settings";
import About from "./pages/About";

type Page = "dashboard" | "devices" | "jarvis" | "downloads" | "vms" | "settings" | "about";

function App() {
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");

  const handleNavigate = (page: string) => {
    setCurrentPage(page as Page);
  };

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard />;
      case "devices":
        return <Devices />;
      case "jarvis":
        return <JarvisAssistant />;
      case "downloads":
        return <Downloads />;
      case "vms":
        return <VirtualMachines />;
      case "settings":
        return <Settings />;
      case "about":
        return <About />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="app-container">
      <Sidebar currentPage={currentPage} onNavigate={handleNavigate} />
      <div className="main-content">
        <Header title={currentPage} />
        <div className="page-content">{renderPage()}</div>
      </div>
    </div>
  );
}

export default App;
