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
pub fn get_interfaces() -> Result<Vec<NetworkInterfaceInfo>, InvokeError> {
    let interfaces = network_interface::NetworkInterface::show()
        .map_err(|e| InvokeError::from(e.to_string()))?;

    let result: Vec<NetworkInterfaceInfo> = interfaces
        .into_iter()
        .filter(|iface| {
            // Ne garder que les interfaces IPv4 actives
            !iface.addr.iter().any(|a| a.to_string().starts_with("127."))
                && !iface.name.to_lowercase().contains("loopback")
                && !iface.name.to_lowercase().contains("lo")
        })
        .map(|iface| {
            let first_ipv4 = iface
                .addr
                .iter()
                .find(|a| !a.to_string().starts_with("127.") && !a.to_string().contains(':'))
                .map(|a| a.to_string())
                .unwrap_or_default();

            let subnet = if first_ipv4.is_empty() {
                String::new()
            } else {
                // Convertir IP en CIDR /24
                let parts: Vec<&str> = first_ipv4.split('.').collect();
                if parts.len() == 4 {
                    format!("{}.{}.{}.0/24", parts[0], parts[1], parts[2])
                } else {
                    String::new()
                }
            };

            NetworkInterfaceInfo {
                name: iface.name.clone(),
                address: first_ipv4,
                subnet,
                mac: None, // network-interface ne fournit pas toujours le MAC
                active: true,
            }
        })
        .collect();

    Ok(result)
}

// ═══════════════════════════════════════════════════════════
// Commande Tauri : Scanner un sous-réseau (ping)
// ═══════════════════════════════════════════════════════════

#[tauri::command]
pub fn scan_subnet(subnet: String, timeout_ms: u64) -> Result<Vec<DiscoveredDevice>, InvokeError> {
    // subnet = "192.168.1.0/24"
    let base_ip = subnet
        .split('/')
        .next()
        .unwrap_or("192.168.1.0")
        .trim_end_matches(".0")
        .to_string();

    let parts: Vec<&str> = base_ip.split('.').collect();
    if parts.len() != 4 {
        return Err(InvokeError::from("Invalid subnet format".to_string()));
    }

    let mut devices = Vec::new();
    let timeout = Duration::from_millis(timeout_ms);

    // Scanner les adresses 1-254 du sous-réseau (en parallèle)
    let runtime = tokio::runtime::Runtime::new()
        .map_err(|e| InvokeError::from(e.to_string()))?;

    let handles: Vec<_> = (1..=254)
        .map(|i| {
            let ip = format!("{}.{}.{}.{}", parts[0], parts[1], parts[2], i);
            let timeout = timeout;
            std::thread::spawn(move || {
                let alive = ping_host(&ip, timeout);
                (ip, alive)
            })
        })
        .collect();

    for handle in handles {
        if let Ok((ip, alive)) = handle.join() {
            if alive {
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
    }

    Ok(devices)
}

// Ping d'un hôte (cross-platform)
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
pub fn get_arp_cache() -> Result<HashMap<String, String>, InvokeError> {
    let output = if cfg!(target_os = "windows") {
        Command::new("arp").arg("-a").output()
    } else if cfg!(target_os = "macos") {
        Command::new("arp").arg("-a").output()
    } else {
        // Linux
        Command::new("ip").args(["neigh", "show"]).output()
    };

    let output = output.map_err(|e| InvokeError::from(e.to_string()))?;
    let stdout = String::from_utf8_lossy(&output.stdout);

    let mut cache = HashMap::new();

    for line in stdout.lines() {
        // Format Linux: "192.168.1.1 dev eth0 lladdr aa:bb:cc:dd:ee:ff REACHABLE"
        // Format Windows: "  192.168.1.1          aa-bb-cc-dd-ee-ff     dynamic"
        // Format macOS: "? (192.168.1.1) at aa:bb:cc:dd:ee:ff on en0"
        
        let (ip, mac) = if line.contains("lladdr") {
            // Linux
            let parts: Vec<&str> = line.split_whitespace().collect();
            let ip = parts.first().unwrap_or(&"").to_string();
            let mac = parts.iter().find(|p| p.contains(':')).map(|s| s.to_string());
            (ip, mac)
        } else if line.contains(" at ") {
            // macOS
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
            // Windows (format avec espaces multiples)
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
// Commande Tauri : Découverte mDNS / Bonjour
// ═══════════════════════════════════════════════════════════

#[tauri::command]
pub fn discover_mdns(timeout_secs: u64) -> Result<Vec<DiscoveredDevice>, InvokeError> {
    use mdns_sd::{ServiceDaemon, ServiceEvent};

    let mdns = ServiceDaemon::new()
        .map_err(|e| InvokeError::from(e.to_string()))?;

    // Explorer les services courants
    let service_types = vec![
        "_http._tcp.local.",
        "_printer._tcp.local.",
        "_airplay._tcp.local.",
        "_raop._tcp.local.",
        "_device-info._tcp.local.",
        "_smb._tcp.local.",
        "_nfs._tcp.local.",
        "_spotify-connect._tcp.local.",
        "_googlecast._tcp.local.",
        "_homekit._tcp.local.",
        "_hap._tcp.local.",
    ];

    let mut receivers = Vec::new();
    for service_type in &service_types {
        match mdns.browse(service_type) {
            Ok(rx) => receivers.push((service_type.to_string(), rx)),
            Err(_) => continue,
        }
    }

    let timeout = Duration::from_secs(timeout_secs);
    let mut devices = Vec::new();
    let mut seen_ips = std::collections::HashSet::new();

    let start = std::time::Instant::now();

    for (service_type, rx) in receivers {
        while start.elapsed() < timeout {
            match rx.recv_timeout(Duration::from_millis(100)) {
                Ok(event) => {
                    if let ServiceEvent::ServiceResolved(info) = event {
                        let addrs = info.get_addresses();
                        for addr in addrs {
                            let ip = addr.to_string();
                            if seen_ips.insert(ip.clone()) {
                                let device_type = classify_mdns_service(&service_type);
                                devices.push(DiscoveredDevice {
                                    ip,
                                    mac: None,
                                    hostname: info.get_fullname().split('.').next().map(|s| s.to_string()),
                                    manufacturer: None,
                                    device_type,
                                    status: "online".to_string(),
                                    discovery_method: "mdns".to_string(),
                                    confidence: 75,
                                    sources: vec!["mDNS/Bonjour".to_string()],
                                    services: vec![service_type.clone()],
                                });
                            }
                        }
                    }
                }
                Err(_) => break, // timeout
            }
        }
    }

    let _ = mdns.shutdown();
    Ok(devices)
}

fn classify_mdns_service(service_type: &str) -> String {
    if service_type.contains("printer") {
        "printer".to_string()
    } else if service_type.contains("airplay") || service_type.contains("raop") {
        "television".to_string()
    } else if service_type.contains("googlecast") {
        "television".to_string()
    } else if service_type.contains("homekit") || service_type.contains("hap") {
        "iot".to_string()
    } else if service_type.contains("spotify") {
        "speaker".to_string()
    } else if service_type.contains("smb") || service_type.contains("nfs") {
        "computer".to_string()
    } else {
        "unknown".to_string()
    }
}

// ═══════════════════════════════════════════════════════════
// Commande Tauri : Découverte SSDP / UPnP
// ═══════════════════════════════════════════════════════════

#[tauri::command]
pub fn discover_ssdp(timeout_secs: u64) -> Result<Vec<DiscoveredDevice>, InvokeError> {
    let multicast_addr = "239.255.255.250:1900";
    let ssdp_request = "M-SEARCH * HTTP/1.1\r\n\
                        HOST: 239.255.255.250:1900\r\n\
                        MAN: \"ssdp:discover\"\r\n\
                        MX: 3\r\n\
                        ST: ssdp:all\r\n\r\n";

    let socket = UdpSocket::bind("0.0.0.0:0")
        .map_err(|e| InvokeError::from(e.to_string()))?;
    socket
        .set_read_timeout(Some(Duration::from_secs(timeout_secs)))
        .map_err(|e| InvokeError::from(e.to_string()))?;

    socket
        .send_to(ssdp_request.as_bytes(), multicast_addr)
        .map_err(|e| InvokeError::from(e.to_string()))?;

    let mut devices = Vec::new();
    let mut buf = [0u8; 4096];
    let start = std::time::Instant::now();

    while start.elapsed() < Duration::from_secs(timeout_secs) {
        match socket.recv_from(&mut buf) {
            Ok((size, addr)) => {
                let ip = addr.ip().to_string();
                let response = String::from_utf8_lossy(&buf[..size]);

                // Extraire le serveur/fabricant
                let manufacturer = response
                    .lines()
                    .find(|l| l.to_lowercase().starts_with("server:"))
                    .map(|l| l[7..].trim().to_string());

                let location = response
                    .lines()
                    .find(|l| l.to_lowercase().starts_with("location:"))
                    .map(|l| l[9..].trim().to_string());

                let device_type = classify_ssdp_response(&response);

                devices.push(DiscoveredDevice {
                    ip,
                    mac: None,
                    hostname: None,
                    manufacturer: manufacturer.clone(),
                    device_type,
                    status: "online".to_string(),
                    discovery_method: "ssdp".to_string(),
                    confidence: 70,
                    sources: vec!["SSDP/UPnP".to_string()],
                    services: vec![location.unwrap_or_default()],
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
// Commande Tauri : Scan complet (orchestrateur)
// ═══════════════════════════════════════════════════════════

#[tauri::command]
pub fn full_network_scan(
    ping_timeout_ms: u64,
    mdns_timeout_secs: u64,
    ssdp_timeout_secs: u64,
) -> Result<ScanResult, InvokeError> {
    let start = std::time::Instant::now();
    let mut errors = Vec::new();
    let mut all_devices: HashMap<String, DiscoveredDevice> = HashMap::new();

    // 1. Interfaces réseau
    let interfaces = match get_interfaces() {
        Ok(ifaces) => ifaces,
        Err(e) => {
            errors.push(format!("Interfaces: {}", e));
            Vec::new()
        }
    };

    // 2. Cache ARP
    let arp_cache = match get_arp_cache() {
        Ok(cache) => cache,
        Err(e) => {
            errors.push(format!("ARP: {}", e));
            HashMap::new()
        }
    };

    // 3. Ping subnet pour chaque interface
    for iface in &interfaces {
        if !iface.subnet.is_empty() {
            match scan_subnet(iface.subnet.clone(), ping_timeout_ms) {
                Ok(devices) => {
                    for mut dev in devices {
                        // Enrichir avec le cache ARP
                        if let Some(mac) = arp_cache.get(&dev.ip) {
                            dev.mac = Some(mac.clone());
                            dev.confidence = dev.confidence.max(85);
                            dev.sources.push("ARP cache".to_string());
                        }
                        merge_device(&mut all_devices, dev);
                    }
                }
                Err(e) => errors.push(format!("Ping {}: {}", iface.subnet, e)),
            }
        }
    }

    // 4. mDNS
    match discover_mdns(mdns_timeout_secs) {
        Ok(devices) => {
            for mut dev in devices {
                if let Some(mac) = arp_cache.get(&dev.ip) {
                    dev.mac = Some(mac.clone());
                }
                merge_device(&mut all_devices, dev);
            }
        }
        Err(e) => errors.push(format!("mDNS: {}", e)),
    }

    // 5. SSDP
    match discover_ssdp(ssdp_timeout_secs) {
        Ok(devices) => {
            for mut dev in devices {
                if let Some(mac) = arp_cache.get(&dev.ip) {
                    dev.mac = Some(mac.clone());
                }
                merge_device(&mut all_devices, dev);
            }
        }
        Err(e) => errors.push(format!("SSDP: {}", e)),
    }

    let duration = start.elapsed().as_millis() as u64;

    Ok(ScanResult {
        timestamp: chrono_now(),
        duration_ms: duration,
        interfaces,
        devices: all_devices.into_values().collect(),
        errors,
    })
}

// Fusionner les appareils (éviter les doublons par IP)
fn merge_device(map: &mut HashMap<String, DiscoveredDevice>, device: DiscoveredDevice) {
    if let Some(existing) = map.get_mut(&device.ip) {
        // Fusionner les sources
        for source in device.sources {
            if !existing.sources.contains(&source) {
                existing.sources.push(source);
            }
        }
        // Fusionner les services
        for service in device.services {
            if !existing.services.contains(&service) && !service.is_empty() {
                existing.services.push(service);
            }
        }
        // Prendre la confiance la plus élevée
        if device.confidence > existing.confidence {
            existing.confidence = device.confidence;
        }
        // Prendre le MAC si manquant
        if existing.mac.is_none() && device.mac.is_some() {
            existing.mac = device.mac;
        }
        // Prendre le hostname si manquant
        if existing.hostname.is_none() && device.hostname.is_some() {
            existing.hostname = device.hostname;
        }
        // Prendre le fabricant si manquant
        if existing.manufacturer.is_none() && device.manufacturer.is_some() {
            existing.manufacturer = device.manufacturer;
        }
    } else {
        map.insert(device.ip.clone(), device);
    }
}

// Horodatage simple
fn chrono_now() -> String {
    use std::time::SystemTime;
    match SystemTime::now().duration_since(SystemTime::UNIX_EPOCH) {
        Ok(d) => format!("{}s", d.as_secs()),
        Err(_) => "unknown".to_string(),
    }
}

// ═══════════════════════════════════════════════════════════
// Commande Tauri : Identifier un appareil par son MAC
// ═══════════════════════════════════════════════════════════

#[tauri::command]
pub fn identify_by_mac(mac: String) -> Result<HashMap<String, String>, InvokeError> {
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

/// Retourne la liste des handlers de commandes réseau.
/// À passer à `tauri::Builder::invoke_handler()` dans `main.rs`.
pub fn network_handlers() -> impl Fn(tauri::ipc::Invoke<tauri::Wry>) + Send + Sync + 'static {
    tauri::generate_handler![
        get_interfaces,
        scan_subnet,
        get_arp_cache,
        discover_mdns,
        discover_ssdp,
        full_network_scan,
        identify_by_mac,
    ]
}
