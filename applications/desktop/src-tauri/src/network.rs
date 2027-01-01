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
    let mut current_name = String::new();

    for line in stdout.lines() {
        if cfg!(target_os = "windows") {
            if line.contains("adapter") {
                if !current_name.is_empty() {
                    // Already handled below
                }
                if let Some(name) = line.split(':').next() {
                    current_name = name.trim().to_string();
                }
            }
            if line.contains("IPv4") || line.contains("Adresse IPv4") {
                if let Some(ip_part) = line.split(':').nth(1) {
                    let ip = ip_part.trim().to_string();
                    if !ip.is_empty() && !ip.starts_with("127.") {
                        interfaces.push(NetworkInterfaceInfo {
                            name: current_name.clone(),
                            address: ip.clone(),
                            subnet: get_subnet(&ip),
                            active: true,
                        });
                    }
                }
            }
        } else {
            if line.ends_with(':') && !line.starts_with(' ') && !line.starts_with('\t') {
                current_name = line.trim_end_matches(':').to_string();
            }
            if line.trim().starts_with("inet ") && !line.contains("127.0.0.1") {
                if let Some(ip_cidr) = line.trim().split_whitespace().nth(1) {
                    let ip = ip_cidr.split('/').next().unwrap_or(ip_cidr);
                    interfaces.push(NetworkInterfaceInfo {
                        name: current_name.clone(),
                        address: ip.to_string(),
                        subnet: get_subnet(ip),
                        active: true,
                    });
                }
            }
        }
    }

    Ok(interfaces)
}

fn get_subnet(ip: &str) -> String {
    let parts: Vec<&str> = ip.split('.').collect();
    if parts.len() == 4 {
        format!("{}.{}.{}.0/24", parts[0], parts[1], parts[2])
    } else {
        String::new()
    }
}

#[tauri::command]
pub fn ping_host(ip: String, timeout_ms: u64) -> Result<bool, String> {
    let timeout_str = timeout_ms.to_string();
    let result = if cfg!(target_os = "windows") {
        Command::new("ping")
            .args(["-n", "1", "-w", &timeout_str, &ip])
            .output()
    } else {
        Command::new("ping")
            .args(["-c", "1", "-W", &timeout_str, &ip])
            .output()
    };

    let output = result.map_err(|e| format!("Ping failed: {}", e))?;
    Ok(output.status.success())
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
