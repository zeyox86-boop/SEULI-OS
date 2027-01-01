import React from "react";

interface VersionCardProps {
  version: string;
  commitSha: string;
  buildDate: string;
  qemuStatus: string;
}

const VersionCard: React.FC<VersionCardProps> = ({
  version,
  commitSha,
  buildDate,
  qemuStatus,
}) => {
  return (
    <div className="card">
      <h3>Version actuelle</h3>
      <div className="list-item">
        <span>Version</span>
        <strong>{version}</strong>
      </div>
      <div className="list-item">
        <span>Commit</span>
        <strong>{commitSha}</strong>
      </div>
      <div className="list-item">
        <span>Date de build</span>
        <strong>{buildDate}</strong>
      </div>
      <div className="list-item">
        <span>Test QEMU</span>
        <strong style={{ color: qemuStatus === "SUCCESS" ? "#4caf50" : "#f44336" }}>
          {qemuStatus}
        </strong>
      </div>
    </div>
  );
};

export default VersionCard;
