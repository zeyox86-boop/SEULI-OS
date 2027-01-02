import React, { useState } from "react";

interface VM {
  name: string;
  status: "running" | "stopped" | "error";
  type: string;
  memory: string;
}

const VirtualMachines: React.FC = () => {
  const [vms] = useState<VM[]>([
    {
      name: "SEULI OS (QEMU)",
      status: "stopped",
      type: "QEMU",
      memory: "256 MB",
    },
  ]);

  const [virtualboxInstalled] = useState(() => {
    // In a real app, we'd check for VirtualBox
    return false;
  });

  const startVM = (vm: VM) => {
    if (vm.type === "QEMU") {
      console.log("Starting QEMU VM...");
      // In a real app, this would invoke QEMU via Tauri
    }
  };

  return (
    <div>
      {!virtualboxInstalled && (
        <div className="card" style={{ borderLeft: "4px solid #ff9800" }}>
          <h3>VirtualBox non détecté</h3>
          <p>
            VirtualBox n'est pas installé. Installez-le depuis{" "}
            <a href="https://www.virtualbox.org" target="_blank" rel="noreferrer">
              virtualbox.org
            </a>{" "}
            pour créer des machines virtuelles persistantes.
          </p>
        </div>
      )}

      <div className="card">
        <h3>Machines virtuelles</h3>
        {vms.length === 0 ? (
          <p>Aucune machine virtuelle configurée.</p>
        ) : (
          vms.map((vm) => (
            <div key={vm.name} className="list-item">
              <div>
                <strong>{vm.name}</strong>
                <br />
                <small style={{ color: "var(--text-secondary)" }}>
                  {vm.type} • {vm.memory}
                </small>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span
                  style={{
                    color:
                      vm.status === "running"
                        ? "#4caf50"
                        : vm.status === "error"
                        ? "#f44336"
                        : "var(--text-secondary)",
                  }}
                >
                  {vm.status === "running" ? "● En cours" : "○ Arrêtée"}
                </span>
                <button
                  className="btn btn-primary"
                  onClick={() => startVM(vm)}
                  disabled={vm.status === "running"}
                >
                  Démarrer
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card">
        <h3>Configuration QEMU recommandée</h3>
        <div className="terminal">
          qemu-system-x86_64 \{"\n"}
          {"  "}-cdrom seuli-os.iso \{"\n"}
          {"  "}-m 256M \{"\n"}
          {"  "}-serial file:boot.log \{"\n"}
          {"  "}-display none \{"\n"}
          {"  "}-no-reboot \{"\n"}
          {"  "}-no-shutdown
        </div>
      </div>
    </div>
  );
};

export default VirtualMachines;
