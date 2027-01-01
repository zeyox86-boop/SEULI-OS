// SEULI OS JARVIS — Backend Tauri 2
// Point d'entrée principal de l'application desktop

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod network;

fn main() {
    let mut app = tauri::Builder::default();
    
    // Enregistrer les commandes réseau (scan, ARP, SSDP)
    network::register_network_commands(&mut app);
    
    app
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
