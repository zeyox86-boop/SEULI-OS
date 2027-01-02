use serde::{Deserialize, Serialize};
use std::process::Command;
use std::net::{TcpStream, UdpSocket};
use std::time::Duration;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkInterfaceInfo {
    pub name: String,
    pub address: String,
    pub prefix_len: u8,
    pub subnet: String,
    pub gateway: Option<String>,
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
    pub is_new: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScanProgress {
    pub current: u32,
    pub total: u32,
    pub found: u32,
    pub phase: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScanResult {
    pub timestamp: String,
    pub duration_ms: u64,
    pub interfaces: Vec<NetworkInterfaceInfo>,
    pub devices: Vec<DiscoveredDevice>,
    pub errors: Vec<String>,
    pub summary: ScanSummary,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScanSummary {
    pub total_scanned: u32,
    pub alive: u32,
    pub new_devices: u32,
    pub known_devices: u32,
    pub unreachable: u32,
}

// Préfixes MAC → fabricants
fn identify_manufacturer(mac: &str) -> Option<String> {
    let normalized = mac.to_uppercase().replace('-', ":");
    let prefix = &normalized[..8.min(normalized.len())];
    match prefix {
        "00:1D:D1" | "78:C8:81" | "3C:6A:A7" | "F0:BF:97" => Some("Sony Interactive Entertainment".to_string()),
        "00:D9:D1" | "7C:2F:DB" | "D8:28:C9" => Some("Sony Interactive Entertainment".to_string()),
        "00:1A:2D" | "DC:68:EB" => Some("Nintendo".to_string()),
        "84:DD:20" | "C8:3F:26" => Some("Microsoft".to_string()),
        "AC:BC:32" | "3C:06:90" => Some("Apple".to_string()),
        "F0:18:98" => Some("LG Electronics".to_string()),
        "00:17:C8" | "08:66:98" | "00:04:20" => Some("Samsung".to_string()),
        "D8:50:E6" | "B0:6E:BF" | "00:1E:8C" => Some("ASUSTek".to_string()),
        "00:1C:BF" | "50:C7:BF" => Some("TP-Link".to_string()),
        "28:D6:1E" | "64:CC:2E" => Some("Xiaomi".to_string()),
        "44:33:4C" | "3C:5A:B4" => Some("Google".to_string()),
        "00:1B:63" | "44:65:0D" => Some("Amazon".to_string()),
        "48:51:B7" => Some("Intel".to_string()),
        "08:00:27" => Some("Oracle (VirtualBox)".to_string()),
        "52:54:00" => Some("QEMU/KVM".to_string()),
        _ => None,
    }
}

fn estimate_device_type(manufacturer: Option<&str>, hostname: Option<&str>, services: &[String]) -> String {
    let search = format!(
        "{} {} {}",
        manufacturer.unwrap_or(""),
        hostname.unwrap_or(""),
        services.join(" ")
    ).to_lowercase();

    if search.contains("playstation") || search.contains("sony interactive") { return "console".to_string(); }
    if search.contains("xbox") || (search.contains("microsoft") && search.contains("xbox")) { return "console".to_string(); }
    if search.contains("nintendo") { return "console".to_string(); }
    if search.contains("samsung") && (search.contains("tv") || search.contains("smart")) { return "television".to_string(); }
    if search.contains("lg") && (search.contains("webos") || search.contains("tv")) { return "television".to_string(); }
    if search.contains("iphone") || search.contains("android") { return "smartphone".to_string(); }
    if search.contains("ipad") || search.contains("tablet") { return "tablet".to_string(); }
    if search.contains("printer") || search.contains("imprimante") { return "printer".to_string(); }
    if search.contains("router") || search.contains("gateway") { return "router".to_string(); }
    if search.contains("speaker") || search.contains("chromecast") || search.contains("airplay") { return "speaker".to_string(); }
    if search.contains("windows") || search.contains("pc") || search.contains("desktop") { return "computer".to_string(); }
    if search.contains("linux") || search.contains("ubuntu") { return "computer".to_string(); }

    "unknown".to_string()
}

// Vérifie si un port TCP est ouvert (détection de services)
fn check_tcp_port(ip: &str, port: u16, timeout_ms: u64) -> bool {
    use std::net::SocketAddr;
    let addr: SocketAddr = match format!("{}:{}", ip, port).parse() {
        Ok(a) => a,
        Err(_) => return false,
    };
    TcpStream::connect_timeout(&addr, Duration::from_millis(timeout_ms))
        .map(|_| true)
        .unwrap_or(false)
}

#[tauri::command]
pub fn get_interfaces() -> Result<Vec<NetworkInterfaceInfo>, String> {
    let output = if cfg!(target_os = "windows") {
        Command::new("ipconfig").arg("/all").output()
    } else {
        Command::new("ip").args(["addr", "show"]).output()
    };

    let output = output.map_err(|e| format!("Failed: {}", e))?;
    let stdout = String::from_utf8_lossy(&output.stdout);

    let mut interfaces = Vec::new();
    let mut current_name = String::new();
    let mut current_mac: Option<String> = None;

    for line in stdout.lines() {
        if cfg!(target_os = "windows") {
            if line.contains("adapter") {
                if !current_name.is_empty() && current_mac.is_some() {
                    // Previous interface already processed
                }
                if let Some(name) = line.split(':').next() {
                    current_name = name.trim().to_string();
                    current_mac = None;
                }
            }
            if line.trim().starts_with("Adresse physique") || line.trim().starts_with("Physical Address") {
                if let Some(mac_part) = line.split(':').nth(1) {
                    current_mac = Some(mac_part.trim().replace('-', ":").to_uppercase());
                }
            }
            if (line.contains("IPv4") || line.contains("Adresse IPv4")) && !line.contains("169.254") {
                if let Some(ip_part) = line.split(':').nth(1) {
                    let ip_with_prefix = ip_part.trim().to_string();
                    let (ip, prefix_len) = parse_ip_with_prefix(&ip_with_prefix);
                    if !ip.is_empty() && !ip.starts_with("127.") {
                        interfaces.push(NetworkInterfaceInfo {
                            name: current_name.clone(),
                            address: ip.clone(),
                            prefix_len,
                            subnet: get_subnet(&ip, prefix_len),
                            gateway: None,
                            mac: current_mac.clone(),
                            active: true,
                        });
                    }
                }
            }
        } else {
            if line.ends_with(':') && !line.starts_with(' ') && !line.starts_with('\t') {
                current_name = line.trim_end_matches(':').to_string();
                current_mac = None;
            }
            if line.trim().starts_with("link/ether") {
                if let Some(mac) = line.trim().split_whitespace().nth(1) {
                    current_mac = Some(mac.to_uppercase());
                }
            }
            if line.trim().starts_with("inet ") && !line.contains("127.0.0.1") && !line.contains("169.254") {
                if let Some(ip_cidr) = line.trim().split_whitespace().nth(1) {
                    let (ip, prefix_len) = parse_ip_with_prefix(ip_cidr);
                    interfaces.push(NetworkInterfaceInfo {
                        name: current_name.clone(),
                        address: ip.to_string(),
                        prefix_len,
                        subnet: get_subnet(&ip, prefix_len),
                        gateway: None,
                        mac: current_mac.clone(),
                        active: true,
                    });
                }
            }
        }
    }

    Ok(interfaces)
}

fn parse_ip_with_prefix(ip_with_prefix: &str) -> (String, u8) {
    let parts: Vec<&str> = ip_with_prefix.split('/').collect();
    let ip = parts[0].trim().to_string();
    let prefix_len = if parts.len() > 1 {
        parts[1].trim().parse::<u8>().unwrap_or(24)
    } else {
        // Windows: pas de /prefix dans ipconfig, on essaie de détecter
        // Class A: 8, Class B: 16, Class C: 24
        if ip.starts_with("10.") { 8 }
        else if ip.starts_with("172.16.") || ip.starts_with("172.17.") || 
                ip.starts_with("172.18.") || ip.starts_with("172.19.") ||
                ip.starts_with("172.20.") || ip.starts_with("172.21.") ||
                ip.starts_with("172.22.") || ip.starts_with("172.23.") ||
                ip.starts_with("172.24.") || ip.starts_with("172.25.") ||
                ip.starts_with("172.26.") || ip.starts_with("172.27.") ||
                ip.starts_with("172.28.") || ip.starts_with("172.29.") ||
                ip.starts_with("172.30.") || ip.starts_with("172.31.") { 16 }
        else if ip.starts_with("192.168.") { 24 }
        else { 24 } // fallback
    };
    (ip, prefix_len)
}

fn get_subnet(ip: &str, prefix_len: u8) -> String {
    let parts: Vec<&str> = ip.split('.').collect();
    if parts.len() != 4 {
        return String::new();
    }
    
    // Calculer l'adresse réseau basée sur le préfixe
    let ip_bytes: Vec<u8> = parts.iter()
        .filter_map(|p| p.parse::<u8>().ok())
        .collect();
    
    if ip_bytes.len() != 4 {
        return String::new();
    }
    
    // Masque de sous-réseau
    let mask = if prefix_len == 0 {
        0u32
    } else {
        !0u32 << (32 - prefix_len)
    };
    
    // Adresse IP en u32
    let ip_u32 = ((ip_bytes[0] as u32) << 24) | 
                 ((ip_bytes[1] as u32) << 16) | 
                 ((ip_bytes[2] as u32) << 8) | 
                 (ip_bytes[3] as u32);
    
    // Adresse réseau
    let network_u32 = ip_u32 & mask;
    
    format!("{}.{}.{}.0/{}", 
        (network_u32 >> 24) & 0xFF,
        (network_u32 >> 16) & 0xFF,
        (network_u32 >> 8) & 0xFF,
        prefix_len
    )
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
                let mac = parts[1].replace('-', ":").to_uppercase();
                entries.push((parts[0].to_string(), mac));
            }
        } else {
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() >= 3 && parts[0].starts_with(|c: char| c.is_ascii_digit()) {
                entries.push((parts[0].to_string(), parts[2].to_uppercase()));
            }
        }
    }

    Ok(entries)
}

#[tauri::command]
pub fn resolve_hostname(ip: String, timeout_ms: u64) -> Result<Option<String>, String> {
    // Tente une résolution DNS inverse
    use std::net::ToSocketAddrs;
    let addr = format!("{}:0", ip);
    
    match addr.to_socket_addrs() {
        Ok(mut addrs) => {
            if let Some(addr) = addrs.next() {
                // Essayons de faire une requête DNS inverse
                let lookup = Command::new("nslookup")
                    .args([&ip])
                    .output();
                
                if let Ok(output) = lookup {
                    let stdout = String::from_utf8_lossy(&output.stdout);
                    // Cherche le hostname dans la sortie nslookup
                    for line in stdout.lines() {
                        let trimmed = line.trim();
                        if trimmed.starts_with("Name:") {
                            if let Some(name) = trimmed.split(':').nth(1) {
                                return Ok(Some(name.trim().to_string()));
                            }
                        }
                    }
                }
            }
        }
        Err(_) => {}
    }
    
    Ok(None)
}

#[tauri::command]
pub fn detect_services(ip: String, timeout_ms: u64) -> Result<Vec<String>, String> {
    let timeout = timeout_ms.min(500); // Max 500ms per port
    let mut services = Vec::new();
    
    let port_checks: Vec<(u16, &str)> = vec![
        (22, "SSH"),
        (80, "HTTP"),
        (443, "HTTPS"),
        (445, "SMB"),
        (514, "Syslog"),
        (515, "Printer"),
        (5353, "mDNS"),
        (5357, "WSD"),
        (8008, "Chromecast"),
        (8080, "HTTP-Alt"),
        (9100, "Printer-JetDirect"),
        (1900, "SSDP"),
        (32400, "Plex"),
        (3689, "DAAP/iTunes"),
        (5000, "UPnP"),
        (5001, "Synology"),
        (5353, "AirPlay"),
        (631, "IPP/CUPS"),
    ];
    
    for (port, name) in &port_checks {
        if check_tcp_port(&ip, *port, timeout) {
            services.push(name.to_string());
        }
    }
    
    Ok(services)
}

#[tauri::command]
pub fn full_network_scan(subnet: String, timeout_ms: u64, known_macs: Vec<String>, known_ips: Vec<String>) -> Result<ScanResult, String> {
    let start = std::time::Instant::now();
    let base_ip = subnet.split('.').take(3).collect::<Vec<_>>().join(".");
    
    // Étape 1: Récupérer les interfaces
    let interfaces = get_interfaces().unwrap_or_default();
    
    // Étape 2: Récupérer le cache ARP
    let arp_cache = get_arp_cache().unwrap_or_default();
    let arp_map: std::collections::HashMap<String, String> = arp_cache.into_iter().collect();
    
    // Étape 3: Ping du sous-réseau
    let mut alive_ips = Vec::new();
    let total = 254u32;
    
    for i in 1..=254u8 {
        let ip = format!("{}.{}", base_ip, i);
        if ping_host(ip.clone(), timeout_ms).unwrap_or(false) {
            alive_ips.push(ip);
        }
    }
    
    // Étape 4: Enrichir chaque IP alive
    let mut devices = Vec::new();
    let mut new_count = 0u32;
    let mut known_count = 0u32;
    
    for ip in &alive_ips {
        let mac = arp_map.get(ip.as_str()).cloned();
        let manufacturer = mac.as_ref().and_then(|m| identify_manufacturer(m));
        let services = detect_services(ip.clone(), timeout_ms.min(300)).unwrap_or_default();
        let hostname = resolve_hostname(ip.clone(), timeout_ms).unwrap_or(None);
        
        let device_type = estimate_device_type(
            manufacturer.as_deref(),
            hostname.as_deref(),
            &services
        );
        
        let is_known = mac.as_ref().map(|m| known_macs.contains(&m.to_uppercase())).unwrap_or(false)
            || known_ips.contains(ip);
        
        if is_known {
            known_count += 1;
        } else {
            new_count += 1;
        }
        
        let mut sources = vec!["ping".to_string()];
        if mac.is_some() {
            sources.push("arp".to_string());
        }
        if !services.is_empty() {
            sources.push("services".to_string());
        }
        if hostname.is_some() {
            sources.push("dns".to_string());
        }
        
        let confidence = if mac.is_some() && manufacturer.is_some() { 90 }
            else if mac.is_some() { 80 }
            else if !services.is_empty() { 60 }
            else { 50 };
        
        devices.push(DiscoveredDevice {
            ip: ip.clone(),
            mac,
            hostname,
            manufacturer,
            device_type,
            status: "online".to_string(),
            discovery_method: "ping+arp".to_string(),
            confidence,
            sources,
            services,
            is_new: !is_known,
        });
    }
    
    let duration = start.elapsed().as_millis() as u64;
    
    Ok(ScanResult {
        timestamp: iso_timestamp(),
        duration_ms: duration,
        interfaces,
        devices,
        errors: vec![],
        summary: ScanSummary {
            total_scanned: total,
            alive: alive_ips.len() as u32,
            new_devices: new_count,
            known_devices: known_count,
            unreachable: total - alive_ips.len() as u32,
        },
    })
}

fn iso_timestamp() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    // Approximate date calculation
    let days = secs / 86400;
    let time_of_day = secs % 86400;
    let hours = time_of_day / 3600;
    let minutes = (time_of_day % 3600) / 60;
    let seconds = time_of_day % 60;
    // Rough year/month/day from days since epoch
    let mut y = 1970i64;
    let mut d = days as i64;
    loop {
        let days_in_year = if y % 4 == 0 && (y % 100 != 0 || y % 400 == 0) { 366 } else { 365 };
        if d < days_in_year { break; }
        d -= days_in_year;
        y += 1;
    }
    let month_days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let mut m = 0usize;
    for (i, &md) in month_days.iter().enumerate() {
        let md = if i == 1 && y % 4 == 0 && (y % 100 != 0 || y % 400 == 0) { 29 } else { md };
        if d < md as i64 { m = i + 1; break; }
        d -= md as i64;
    }
    format!("{:04}-{:02}-{:02}T{:02}:{:02}:{:02}Z", y, m, d + 1, hours, minutes, seconds)
}

#[tauri::command]
pub fn send_wol(mac: String) -> Result<bool, String> {
    // Construit le paquet magique WoL
    let mac_bytes: Result<Vec<u8>, String> = mac.split(':')
        .map(|b| u8::from_str_radix(b, 16).map_err(|_| format!("Invalid MAC byte: {}", b)))
        .collect();
    
    let mac_bytes = mac_bytes?;
    if mac_bytes.len() != 6 {
        return Err("MAC address must be 6 bytes".to_string());
    }
    
    // Paquet magique: 6 x 0xFF + 16 x MAC
    let mut magic_packet = vec![0xFF; 6];
    for _ in 0..16 {
        magic_packet.extend_from_slice(&mac_bytes);
    }
    
    // Envoi via UDP sur le port 9 (broadcast)
    use std::net::UdpSocket;
    let socket = UdpSocket::bind("0.0.0.0:0").map_err(|e| format!("Socket bind failed: {}", e))?;
    socket.set_broadcast(true).map_err(|e| format!("Broadcast failed: {}", e))?;
    
    match socket.send_to(&magic_packet, "255.255.255.255:9") {
        Ok(_) => Ok(true),
        Err(e) => Err(format!("WoL send failed: {}", e)),
    }
}
