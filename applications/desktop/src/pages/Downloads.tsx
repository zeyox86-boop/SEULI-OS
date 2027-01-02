import React from "react";
import DownloadCard from "../components/DownloadCard";

const Downloads: React.FC = () => {
  return (
    <div>
      <div className="card">
        <h3>Télécharger SEULI OS</h3>
        <p>
          Téléchargez la dernière version de SEULI OS. Après téléchargement,
          vérifiez l'empreinte SHA-256 pour garantir l'intégrité du fichier.
        </p>
      </div>

      <div className="grid grid-2">
        <DownloadCard
          version="Build de développement"
          filename="seuli-os.iso"
          sha256="a1b2c3d4e5f6..."
          onDownload={() => {
            console.log("Downloading latest ISO...");
            // In a real app, this would use Tauri's download API
            window.open(
              "https://github.com/zeyox86-boop/SEULI-OS/actions",
              "_blank"
            );
          }}
        />
      </div>

      <div className="card">
        <h3>Instructions</h3>
        <ol style={{ lineHeight: 2, paddingLeft: 20 }}>
          <li>Téléchargez l'ISO depuis GitHub Actions</li>
          <li>
            Vérifiez le SHA-256 :{" "}
            <code>sha256sum seuli-os.iso</code>
          </li>
          <li>
            Flashez sur clé USB avec{" "}
            <code>dd if=seuli-os.iso of=/dev/sdX bs=4M</code>
          </li>
          <li>Ou montez dans une VM (QEMU ou VirtualBox)</li>
          <li>Démarrez la machine/VM</li>
        </ol>
      </div>

      <div className="card">
        <h3>Vérification SHA-256</h3>
        <p>Après téléchargement, vérifiez l'intégrité :</p>
        <div className="terminal" style={{ marginTop: 12 }}>
          $ sha256sum seuli-os.iso{"\n"}
          a1b2c3d4... seuli-os.iso{"\n\n"}
          Comparez avec l'empreinte affichée dans les informations de build.
        </div>
      </div>
    </div>
  );
};

export default Downloads;
