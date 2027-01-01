use serde::{Deserialize, Serialize};
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkInterfaceInfo {
    pub name: String,
    pub address: String,
    pub subnet: String,
    pub active: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiscoveredDevice {
    pub ip: String,
    pub mac: Option<String>,
    pub hostname: Option<String>,
    pub manufacturer: Option<String>,
    pub device_type: String,
    pub status: String,
    pub discovery_method: String,
    pub confidence: u32,
    pub sources: Vec<String>,
    pub services: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScanResult {
    pub timestamp: String,
    pub duration_ms: u64,
    pub interfaces: Vec<NetworkInterfaceInfo>,
    pub devices: Vec<DiscoveredDevice>,
    pub errors: Vec<String>,
}

#[tauri::command]
pub fn get_interfaces() -> Result<Vec<NetworkInterfaceInfo>, String> {
    let output = if cfg!(target_os = "windows") {
        Command::new("ipconfig").output()
    } else {
        Command::new("ip").args(["addr", "show"]).output()
    };

    let output = output.map_err(|e| format!("Failed: {}", e))?;
    let stdout = String::from_utf8_lossy(&output.stdout);

    let mut interfaces = Vec::new();

    for line in stdout.lines() {
        if line.contains("inet ") && !line.contains("127.0.0.1") {
            if let Some(ip) = line.split_whitespace().nth(1) {
                let ip_only = ip.split('/').next().unwrap_or(ip);
                interfaces.push(NetworkInterfaceInfo {
                    name: "network".to_string(),
                    address: ip_only.to_string(),
                    subnet: format!("{}.0/24", ip_only.rsplit('.').skip(1).collect::<Vec<_>>().iter().rev().collect::<String>()),
                    active: true,
                });
            }
        }
    }

    Ok(interfaces)
}

#[tauri::command]
pub fn ping_host(ip: String, timeout_ms: u64) -> Result<bool, String> {
    let (cmd, args) = if cfg!(target_os = "windows") {
        ("ping", vec!["-n", "1", "-w", &timeout_ms.to_string(), &ip])
    } else {
        ("ping", vec!["-c", "1", "-W", &timeout_ms.to_string(), &ip])
    };

    let result = Command::new(cmd)
        .args(&args)
        .output()
        .map_err(|e| format!("Ping failed: {}", e))?;

    Ok(result.status.success())
}

#[tauri::command]
pub fn get_arp_cache() -> Result<Vec<(String, String)>, String> {
    let output = if cfg!(target_os = "windows") {
        Command::new("arp").arg("-a").output()
    } else {
        Command::new("ip").args(["neigh", "show"]).output()
    };

    let output = output.map_err(|e| format!("ARP failed: {}", e))?;
    let stdout = String::from_utf8_lossy(&output.stdout);

    let mut entries = Vec::new();

    for line in stdout.lines() {
        if cfg!(target_os = "windows") {
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() >= 2 && parts[0].starts_with(|c: char| c.is_ascii_digit()) {
                let mac = parts[1].replace('-', ":");
                entries.push((parts[0].to_string(), mac));
            }
        } else {
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() >= 3 && parts[0].starts_with(|c: char| c.is_ascii_digit()) {
                entries.push((parts[0].to_string(), parts[2].to_string()));
            }
        }
    }

    Ok(entries)
}
