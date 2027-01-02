import React, { useState } from "react";

interface DownloadCardProps {
  version: string;
  filename: string;
  sha256: string | null;
  onDownload: () => void;
}

const DownloadCard: React.FC<DownloadCardProps> = ({
  version,
  filename,
  sha256,
  onDownload,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleDownload = () => {
    setDownloading(true);
    setProgress(0);

    // Simulated download progress
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setDownloading(false);
          return 100;
        }
        return prev + 10;
      });
    }, 500);

    onDownload();
  };

  return (
    <div className="card">
      <h3>{version}</h3>
      <div className="list-item">
        <span>Fichier</span>
        <strong>{filename}</strong>
      </div>
      {sha256 && (
        <div className="list-item">
          <span>SHA-256</span>
          <code style={{ fontSize: "0.8rem" }}>{sha256.substring(0, 16)}...</code>
        </div>
      )}
      {downloading && (
        <div style={{ margin: "12px 0" }}>
          <div
            style={{
              background: "#e0e0e0",
              borderRadius: 4,
              height: 8,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#1976d2",
                height: "100%",
                width: `${progress}%`,
                transition: "width 0.3s",
              }}
            />
          </div>
          <p style={{ marginTop: 4, fontSize: "0.85rem" }}>{progress}%</p>
        </div>
      )}
      <button
        className="btn btn-primary"
        onClick={handleDownload}
        disabled={downloading}
        style={{ width: "100%", marginTop: 12 }}
      >
        {downloading ? "Téléchargement..." : "Télécharger"}
      </button>
    </div>
  );
};

export default DownloadCard;
