import React from "react";

const About: React.FC = () => {
  return (
    <div>
      <div className="card" style={{ textAlign: "center", padding: 40 }}>
        <h2 style={{ fontSize: "2rem", marginBottom: 8 }}>SEULI OS</h2>
        <p style={{ color: "var(--text-secondary)", marginBottom: 24 }}>
          Un seul système. Tous vos appareils.
        </p>
        <div style={{ fontSize: "0.9rem", lineHeight: 2 }}>
          <p>Version : 1.0.0</p>
          <p>Build : CI/CD automatisé v4</p>
          <p>Publication : GitHub Releases</p>
        </div>
      </div>

      <div className="card">
        <h3>Architecture</h3>
        <div className="terminal">
          SEULI OS x86-64 Kernel{"\n"}
          ├── Multiboot2 (GRUB){"\n"}
          ├── Memory: PMM + VMM + Heap{"\n"}
          ├── Processes + Syscalls{"\n"}
          ├── Filesystem: SEULIFS + VFS{"\n"}
          └── Drivers: ATA, RTC, RTL8139, Serial
        </div>
      </div>

      <div className="card">
        <h3>Caractéristiques</h3>
        <ul style={{ lineHeight: 2, paddingLeft: 20 }}>
          <li>Architecture x86-64 (64-bit long mode)</li>
          <li>Bootloader Multiboot2 via GRUB</li>
          <li>Pagination 4 niveaux</li>
          <li>Gestionnaire de mémoire physique et virtuelle</li>
          <li>Système de fichiers SEULIFS</li>
          <li>Ordonnanceur round-robin préemptif</li>
          <li>Syscalls (int 0x80)</li>
          <li>Console framebuffer + UART COM1</li>
        </ul>
      </div>

      <div className="card">
        <h3>Télécharger les dernières versions</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
          <div className="card" style={{ background: "var(--bg-secondary)", padding: 16 }}>
            <p style={{ fontWeight: 600 }}>🤖 Android</p>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>APK • Min SDK 26</p>
          </div>
          <div className="card" style={{ background: "var(--bg-secondary)", padding: 16 }}>
            <p style={{ fontWeight: 600 }}>🐧 Linux</p>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>AppImage / DEB</p>
          </div>
          <div className="card" style={{ background: "var(--bg-secondary)", padding: 16 }}>
            <p style={{ fontWeight: 600 }}>🪟 Windows</p>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>EXE / MSI</p>
          </div>
          <div className="card" style={{ background: "var(--bg-secondary)", padding: 16 }}>
            <p style={{ fontWeight: 600 }}>💿 ISO Bootable</p>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>x86-64 GRUB</p>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Liens</h3>
        <p>
          <strong>GitHub :</strong>{" "}
          <a
            href="https://github.com/zeyox86-boop/SEULI-OS"
            target="_blank"
            rel="noreferrer"
          >
            github.com/zeyox86-boop/SEULI-OS
          </a>
        </p>
        <p>
          <strong>Releases :</strong>{" "}
          <a
            href="https://github.com/zeyox86-boop/SEULI-OS/releases"
            target="_blank"
            rel="noreferrer"
          >
            github.com/zeyox86-boop/SEULI-OS/releases
          </a>
        </p>
        <p>
          <strong>Documentation :</strong> docs/ dans le dépôt
        </p>
      </div>

      <div className="card" style={{ textAlign: "center" }}>
        <p style={{ color: "var(--text-secondary)" }}>
          © 2026 SEULI OS Team
        </p>
      </div>
    </div>
  );
};

export default About;
