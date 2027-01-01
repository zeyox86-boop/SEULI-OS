// SEULI OS JARVIS — Module de scan réseau natif
// Implémente les méthodes réelles : mDNS, SSDP, ARP, Ping

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::io::{self, BufRead, BufReader};
use std::net::UdpSocket;
use std::process::Command;
use std::time::Duration;
use tauri::ipc::InvokeError;

// ═══════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkInterfaceInfo {
    pub name: String,
    pub address: String,
    pub subnet: String,
    pub mac: Option<String>,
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

// ═══════════════════════════════════════════════════════════
// Commande Tauri : Obtenir les interfaces réseau
// ═══════════════════════════════════════════════════════════

#[tauri::command]
pub fn get_interfaces() -> Result<Vec<NetworkInterfaceInfo>, String> {
    // Utilisation simple de ifconfig/ip command pour obtenir les interfaces
    let output = if cfg!(target_os = "windows") {
        Command::new("ipconfig").output()
    } else if cfg!(target_os = "macos") {
        Command::new("ifconfig").output()
    } else {
        Command::new("ip").args(["addr", "show"]).output()
    };

    let output = output.map_err(|e| format!("Failed to get interfaces: {}", e))?;
    let stdout = String::from_utf8_lossy(&output.stdout);

    let mut interfaces = Vec::new();
    let mut current_iface = String::new();
    let mut current_ip = String::new();

    for line in stdout.lines() {
        if cfg!(target_os = "windows") {
            if line.contains("adapter") {
                if !current_iface.is_empty() && !current_ip.is_empty() && !current_ip.starts_with("127.") {
                    interfaces.push(NetworkInterfaceInfo {
                        name: current_iface.clone(),
                        address: current_ip.clone(),
                        subnet: get_subnet(&current_ip),
                        mac: None,
                        active: true,
                    });
                }
                current_iface = line.split(':').next().unwrap_or("").trim().to_string();
                current_ip = String::new();
            } else if line.contains("IPv4") || line.contains("Adresse IPv4") {
                if let Some(ip) = line.split(':').nth(1) {
                    current_ip = ip.trim().to_string();
                }
            }
        } else {
            // Linux/macOS
            if line.ends_with(':') && !line.starts_with(' ') {
                if !current_iface.is_empty() && !current_ip.is_empty() && !current_ip.starts_with("127.") {
                    interfaces.push(NetworkInterfaceInfo {
                        name: current_iface.clone(),
                        address: current_ip.clone(),
                        subnet: get_subnet(&current_ip),
                        mac: None,
                        active: true,
                    });
                }
                current_iface = line.trim_end_matches(':').to_string();
                current_ip = String::new();
            } else if line.contains("inet ") {
                if let Some(ip) = line.split_whitespace().nth(1) {
                    let ip_only = ip.split('/').next().unwrap_or(ip);
                    if !ip_only.starts_with("127.") {
                        current_ip = ip_only.to_string();
                    }
                }
            }
        }
    }

    // Ajouter le dernier
    if !current_iface.is_empty() && !current_ip.is_empty() && !current_ip.starts_with("127.") {
        interfaces.push(NetworkInterfaceInfo {
            name: current_iface,
            address: current_ip,
            subnet: String::new(),
            mac: None,
            active: true,
        });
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

// ═══════════════════════════════════════════════════════════
// Commande Tauri : Scanner un sous-réseau (ping)
// ═══════════════════════════════════════════════════════════

#[tauri::command]
pub fn scan_subnet(subnet: String, timeout_ms: u64) -> Result<Vec<DiscoveredDevice>, String> {
    let base_ip = subnet
        .split('/')
        .next()
        .unwrap_or("192.168.1.0")
        .trim_end_matches(".0")
        .to_string();

    let parts: Vec<&str> = base_ip.split('.').collect();
    if parts.len() != 4 {
        return Err("Invalid subnet format".to_string());
    }

    let mut devices = Vec::new();
    let timeout = Duration::from_millis(timeout_ms);

    // Scanner les adresses 1-254 du sous-réseau
    for i in 1..=254 {
        let ip = format!("{}.{}.{}.{}", parts[0], parts[1], parts[2], i);
        if ping_host(&ip, timeout) {
            devices.push(DiscoveredDevice {
                ip,
                mac: None,
                hostname: None,
                manufacturer: None,
                device_type: "unknown".to_string(),
                status: "online".to_string(),
                discovery_method: "ping".to_string(),
                confidence: 80,
                sources: vec!["ICMP ping".to_string()],
                services: vec![],
            });
        }
    }

    Ok(devices)
}

fn ping_host(ip: &str, timeout: Duration) -> bool {
    let (cmd, args) = if cfg!(target_os = "windows") {
        (
            "ping",
            vec!["-n", "1", "-w", &timeout.as_millis().to_string(), ip],
        )
    } else {
        (
            "ping",
            vec![
                "-c",
                "1",
                "-W",
                &timeout.as_secs().to_string(),
                ip,
            ],
        )
    };

    Command::new(cmd)
        .args(&args)
        .output()
        .map(|output| output.status.success())
        .unwrap_or(false)
}

// ═══════════════════════════════════════════════════════════
// Commande Tauri : Lecture du cache ARP système
// ═══════════════════════════════════════════════════════════

#[tauri::command]
pub fn get_arp_cache() -> Result<HashMap<String, String>, String> {
    let output = if cfg!(target_os = "windows") {
        Command::new("arp").arg("-a").output()
    } else if cfg!(target_os = "macos") {
        Command::new("arp").arg("-a").output()
    } else {
        Command::new("ip").args(["neigh", "show"]).output()
    };

    let output = output.map_err(|e| format!("ARP command failed: {}", e))?;
    let stdout = String::from_utf8_lossy(&output.stdout);

    let mut cache = HashMap::new();

    for line in stdout.lines() {
        let (ip, mac) = if line.contains("lladdr") {
            // Linux: "192.168.1.1 dev eth0 lladdr aa:bb:cc:dd:ee:ff REACHABLE"
            let parts: Vec<&str> = line.split_whitespace().collect();
            let ip = parts.first().unwrap_or(&"").to_string();
            let mac = parts.iter().find(|p| p.contains(':')).map(|s| s.to_string());
            (ip, mac)
        } else if line.contains(" at ") {
            // macOS: "? (192.168.1.1) at aa:bb:cc:dd:ee:ff on en0"
            if let Some(start) = line.find('(') {
                if let Some(end) = line.find(')') {
                    let ip = line[start + 1..end].to_string();
                    let mac = line.split(" at ").nth(1)
                        .and_then(|s| s.split_whitespace().next())
                        .map(|s| s.to_string());
                    (ip, mac)
                } else {
                    continue;
                }
            } else {
                continue;
            }
        } else {
            // Windows: "  192.168.1.1          aa-bb-cc-dd-ee-ff     dynamic"
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() >= 2 {
                let ip = parts[0].to_string();
                let mac = if parts[1].contains('-') || parts[1].contains(':') {
                    Some(parts[1].replace('-', ":").to_string())
                } else {
                    None
                };
                (ip, mac)
            } else {
                continue;
            }
        };

        if !ip.is_empty() && ip != "Interface" && ip.starts_with(|c: char| c.is_ascii_digit()) {
            if let Some(mac) = mac {
                cache.insert(ip, mac);
            }
        }
    }

    Ok(cache)
}

// ═══════════════════════════════════════════════════════════
// Commande Tauri : Découverte SSDP / UPnP
// ═══════════════════════════════════════════════════════════

#[tauri::command]
pub fn discover_ssdp(timeout_secs: u64) -> Result<Vec<DiscoveredDevice>, String> {
    let multicast_addr = "239.255.255.250:1900";
    let ssdp_request = "M-SEARCH * HTTP/1.1\r\n\
                        HOST: 239.255.255.250:1900\r\n\
                        MAN: \"ssdp:discover\"\r\n\
                        MX: 3\r\n\
                        ST: ssdp:all\r\n\r\n";

    let socket = UdpSocket::bind("0.0.0.0:0")
        .map_err(|e| format!("Failed to bind UDP socket: {}", e))?;
    socket
        .set_read_timeout(Some(Duration::from_secs(timeout_secs)))
        .map_err(|e| format!("Failed to set timeout: {}", e))?;

    socket
        .send_to(ssdp_request.as_bytes(), multicast_addr)
        .map_err(|e| format!("Failed to send SSDP request: {}", e))?;

    let mut devices = Vec::new();
    let mut buf = [0u8; 4096];
    let start = std::time::Instant::now();

    while start.elapsed() < Duration::from_secs(timeout_secs) {
        match socket.recv_from(&mut buf) {
            Ok((size, addr)) => {
                let ip = addr.ip().to_string();
                let response = String::from_utf8_lossy(&buf[..size]);

                let manufacturer = response
                    .lines()
                    .find(|l| l.to_lowercase().starts_with("server:"))
                    .map(|l| l[7..].trim().to_string());

                let device_type = classify_ssdp_response(&response);

                devices.push(DiscoveredDevice {
                    ip,
                    mac: None,
                    hostname: None,
                    manufacturer,
                    device_type,
                    status: "online".to_string(),
                    discovery_method: "ssdp".to_string(),
                    confidence: 70,
                    sources: vec!["SSDP/UPnP".to_string()],
                    services: vec![],
                });
            }
            Err(ref e) if e.kind() == io::ErrorKind::WouldBlock => break,
            Err(_) => break,
            Ok(_) => {}
        }
    }

    Ok(devices)
}

fn classify_ssdp_response(response: &str) -> String {
    let lower = response.to_lowercase();
    if lower.contains("sony") || lower.contains("playstation") {
        "console".to_string()
    } else if lower.contains("samsung") || lower.contains("lg") || lower.contains("tv") {
        "television".to_string()
    } else if lower.contains("router") || lower.contains("gateway") {
        "router".to_string()
    } else if lower.contains("printer") {
        "printer".to_string()
    } else {
        "unknown".to_string()
    }
}

// ═══════════════════════════════════════════════════════════
// Commande Tauri : Identifier un appareil par son MAC
// ═══════════════════════════════════════════════════════════

#[tauri::command]
pub fn identify_by_mac(mac: String) -> Result<HashMap<String, String>, String> {
    let normalized = mac.to_uppercase().replace(|c: char| !c.is_ascii_hexdigit(), "");
    let prefix = &normalized[..6.min(normalized.len())];

    let database = get_mac_prefixes();
    
    let result = database.get(prefix).map(|info| {
        let mut map = HashMap::new();
        map.insert("manufacturer".to_string(), info.0.to_string());
        map.insert("types".to_string(), info.1.join(","));
        map
    }).unwrap_or_else(|| {
        let mut map = HashMap::new();
        map.insert("manufacturer".to_string(), "Unknown".to_string());
        map.insert("types".to_string(), "unknown".to_string());
        map
    });

    Ok(result)
}

fn get_mac_prefixes() -> HashMap<String, (&'static str, Vec<&'static str>)> {
    let mut db = HashMap::new();
    db.insert("00041F".to_string(), ("Sony", vec!["console-ps4", "console-ps5"]));
    db.insert("001D0D".to_string(), ("Microsoft", vec!["console-xbox", "computer-windows"]));
    db.insert("3C0771".to_string(), ("Sony", vec!["console-ps5"]));
    db.insert("001A2B".to_string(), ("Apple", vec!["computer-macos", "smartphone", "tablet"]));
    db.insert("A82066".to_string(), ("Apple", vec!["computer-macos", "smartphone", "tablet"]));
    db.insert("001D25".to_string(), ("Samsung", vec!["television", "smartphone", "tablet"]));
    db.insert("50C7BF".to_string(), ("TP-Link", vec!["router"]));
    db.insert("001B69".to_string(), ("LG", vec!["television"]));
    db.insert("001B78".to_string(), ("HP", vec!["printer"]));
    db.insert("98039B".to_string(), ("Microsoft", vec!["console-xbox"]));
    db
}

// ═══════════════════════════════════════════════════════════
// Enregistrement des commandes Tauri
// ═══════════════════════════════════════════════════════════

/// Macro Tauri pour générer le handler des commandes réseau
pub fn register_network_commands(app: &mut tauri::Builder<tauri::Wry>) {
    app.invoke_handler(tauri::generate_handler![
        get_interfaces,
        scan_subnet,
        get_arp_cache,
        discover_ssdp,
        identify_by_mac,
    ]);
}
