import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import Downloads from "./pages/Downloads";
import VirtualMachines from "./pages/VirtualMachines";
import Settings from "./pages/Settings";
import About from "./pages/About";

type Page = "dashboard" | "downloads" | "vms" | "settings" | "about";

function App() {
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");

  const handleNavigate = (page: "dashboard" | "downloads" | "vms" | "settings" | "about") => {
    setCurrentPage(page);
  };

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard />;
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
