import React from "react";
import "./Home3D.css";

const Home3D: React.FC = () => {
  const rooms = [
    { id: "salon", name: "Salon", devices: 4, icon: "🛋️" },
    { id: "cuisine", name: "Cuisine", devices: 2, icon: "🍳" },
    { id: "chambre", name: "Chambre", devices: 3, icon: "🛏️" },
    { id: "bureau", name: "Bureau", devices: 2, icon: "💼" },
    { id: "sdb", name: "Salle de bain", devices: 1, icon: "🚿" },
    { id: "garage", name: "Garage", devices: 1, icon: "🚗" },
  ];

  return (
    <div className="home3d-page">
      <div className="page-header">
        <h1>Maison 3D</h1>
        <p>Visualisez et contrôlez vos appareils par pièce</p>
      </div>

      <div className="home3d-layout">
        <div className="house-3d-view">
          <div className="house-3d-container">
            <div className="house-3d">
              <div className="house-3d-floor">
                <div className="floor-grid">
                  {rooms.map((room) => (
                    <div key={room.id} className="room-cell">
                      <span className="room-icon">{room.icon}</span>
                      <span className="room-name">{room.name}</span>
                      <span className="room-devices">{room.devices} appareils</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rooms-panel">
          <h3>Pièces</h3>
          <div className="rooms-list">
            {rooms.map((room) => (
              <div key={room.id} className="room-card">
                <div className="room-card-header">
                  <span className="room-icon-large">{room.icon}</span>
                  <div className="room-card-info">
                    <h4>{room.name}</h4>
                    <span>{room.devices} appareils</span>
                  </div>
                </div>
                <button className="room-control-btn">Voir</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home3D;
