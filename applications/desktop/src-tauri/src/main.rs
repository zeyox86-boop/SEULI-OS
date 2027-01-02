#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod network;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            network::get_interfaces,
            network::ping_host,
            network::get_arp_cache,
            network::resolve_hostname,
            network::detect_services,
            network::full_network_scan,
            network::send_wol,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
