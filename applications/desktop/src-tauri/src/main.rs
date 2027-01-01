// SEULI OS JARVIS — Backend Tauri 2
// Point d'entrée principal de l'application desktop

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod network;

fn main() {
    tauri::Builder::default()
        // Enregistrer les commandes réseau (scan, ARP, mDNS, SSDP)
        .invoke_handler(network::network_handlers())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
