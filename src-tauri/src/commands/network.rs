use crate::utils::command_runner::{self, has_program};
use serde::Serialize;
use std::net::{IpAddr, Ipv4Addr};
use std::time::Duration;
use tokio::net::TcpStream;

fn valid_host(h: &str) -> Result<(), String> {
    if h.is_empty() || h.len() > 255 {
        return Err("Ungültiger Host".into());
    }
    let ok = h
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | ':' | '_'));
    if ok {
        Ok(())
    } else {
        Err("Ungültige Zeichen im Host".into())
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NetworkInterface {
    pub name: String,
    pub ipv4: Vec<String>,
    pub ipv6: Vec<String>,
    pub mac: String,
    pub up: bool,
}

#[tauri::command]
pub async fn get_network_interfaces() -> Result<Vec<NetworkInterface>, String> {
    let base = std::path::Path::new("/sys/class/net");
    let mut result = Vec::new();
    for entry in std::fs::read_dir(base)
        .map_err(|e| e.to_string())?
        .flatten()
    {
        let name = entry.file_name().to_string_lossy().to_string();
        let mac = std::fs::read_to_string(entry.path().join("address"))
            .map(|s| s.trim().to_string())
            .unwrap_or_default();
        let up = std::fs::read_to_string(entry.path().join("operstate"))
            .map(|s| s.trim() == "up")
            .unwrap_or(false);
        result.push(NetworkInterface {
            name,
            ipv4: vec![],
            ipv6: vec![],
            mac,
            up,
        });
    }

    // Fill in addresses from `ip -o addr`.
    if let Ok(out) = command_runner::run("ip", &["-o", "addr"]).await {
        for line in out.stdout.lines() {
            let cols: Vec<&str> = line.split_whitespace().collect();
            if cols.len() < 4 {
                continue;
            }
            let iface = cols[1];
            let family = cols[2];
            let addr = cols[3].split('/').next().unwrap_or("").to_string();
            if let Some(ni) = result.iter_mut().find(|n| n.name == iface) {
                match family {
                    "inet" => ni.ipv4.push(addr),
                    "inet6" => ni.ipv6.push(addr),
                    _ => {}
                }
            }
        }
    }
    Ok(result)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PingResult {
    pub seq: u32,
    pub time_ms: f64,
}

#[tauri::command]
pub async fn ping_host(target: String, count: u32) -> Result<Vec<PingResult>, String> {
    valid_host(&target)?;
    let n = count.clamp(1, 20).to_string();
    let out = command_runner::run("ping", &["-c", &n, "-W", "2", &target]).await?;
    let mut results = Vec::new();
    let mut seq = 0;
    for line in out.stdout.lines() {
        if let Some(idx) = line.find("time=") {
            let rest = &line[idx + 5..];
            let val: String = rest
                .chars()
                .take_while(|c| c.is_ascii_digit() || *c == '.')
                .collect();
            if let Ok(ms) = val.parse::<f64>() {
                seq += 1;
                results.push(PingResult { seq, time_ms: ms });
            }
        }
    }
    if results.is_empty() {
        return Err(format!("Keine Antwort von {target}"));
    }
    Ok(results)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TracerouteHop {
    pub hop: u32,
    pub host: String,
    pub time_ms: String,
}

#[tauri::command]
pub async fn traceroute(target: String) -> Result<Vec<TracerouteHop>, String> {
    valid_host(&target)?;
    if !has_program("traceroute") {
        return Err("traceroute ist nicht installiert".into());
    }
    let out = command_runner::run(
        "traceroute",
        &["-n", "-w", "2", "-q", "1", "-m", "20", &target],
    )
    .await?;
    let mut hops = Vec::new();
    for line in out.stdout.lines().skip(1) {
        let cols: Vec<&str> = line.split_whitespace().collect();
        if cols.is_empty() {
            continue;
        }
        if let Ok(hop) = cols[0].parse::<u32>() {
            hops.push(TracerouteHop {
                hop,
                host: cols.get(1).unwrap_or(&"*").to_string(),
                time_ms: cols.get(2).unwrap_or(&"*").to_string(),
            });
        }
    }
    Ok(hops)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DnsRecord {
    pub record_type: String,
    pub value: String,
}

#[tauri::command]
pub async fn dns_lookup(domain: String, record_type: String) -> Result<Vec<DnsRecord>, String> {
    valid_host(&domain)?;
    let rt = record_type.to_uppercase();
    if !["A", "AAAA", "MX", "NS", "TXT", "CNAME", "SOA"].contains(&rt.as_str()) {
        return Err("Nicht unterstützter Record-Typ".into());
    }
    if !has_program("dig") {
        return Err("dig (bind-tools) ist nicht installiert".into());
    }
    let out = command_runner::run("dig", &["+short", &domain, &rt]).await?;
    let records: Vec<DnsRecord> = out
        .stdout
        .lines()
        .filter(|l| !l.trim().is_empty())
        .map(|l| DnsRecord {
            record_type: rt.clone(),
            value: l.trim().to_string(),
        })
        .collect();
    if records.is_empty() {
        return Err(format!("Keine {rt}-Records für {domain}"));
    }
    Ok(records)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PortResult {
    pub port: u16,
    pub open: bool,
    pub service: String,
}

fn service_name(port: u16) -> &'static str {
    match port {
        21 => "ftp",
        22 => "ssh",
        23 => "telnet",
        25 => "smtp",
        53 => "dns",
        80 => "http",
        110 => "pop3",
        143 => "imap",
        443 => "https",
        445 => "smb",
        3306 => "mysql",
        3389 => "rdp",
        5432 => "postgres",
        6379 => "redis",
        8080 => "http-alt",
        _ => "unknown",
    }
}

#[tauri::command]
pub async fn port_scan(target: String, ports: Vec<u16>) -> Result<Vec<PortResult>, String> {
    valid_host(&target)?;
    if ports.len() > 1024 {
        return Err("Zu viele Ports (max 1024)".into());
    }
    let mut handles = Vec::new();
    for port in ports {
        let t = target.clone();
        handles.push(tokio::spawn(async move {
            let addr = format!("{t}:{port}");
            let open = tokio::time::timeout(Duration::from_millis(600), TcpStream::connect(&addr))
                .await
                .map(|r| r.is_ok())
                .unwrap_or(false);
            PortResult {
                port,
                open,
                service: service_name(port).to_string(),
            }
        }));
    }
    let mut results = Vec::new();
    for h in handles {
        if let Ok(r) = h.await {
            results.push(r);
        }
    }
    results.sort_by_key(|r| r.port);
    Ok(results)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WifiNetwork {
    pub ssid: String,
    pub signal: String,
    pub security: String,
    pub channel: String,
}

#[tauri::command]
pub async fn wifi_scan() -> Result<Vec<WifiNetwork>, String> {
    if !has_program("nmcli") {
        return Err("nmcli ist nicht installiert".into());
    }
    let out = command_runner::run(
        "nmcli",
        &[
            "-t",
            "-f",
            "SSID,SIGNAL,SECURITY,CHAN",
            "dev",
            "wifi",
            "list",
        ],
    )
    .await?;
    let mut nets = Vec::new();
    for line in out.stdout.lines() {
        let cols: Vec<&str> = line.split(':').collect();
        if cols.len() < 4 || cols[0].trim().is_empty() {
            continue;
        }
        nets.push(WifiNetwork {
            ssid: cols[0].to_string(),
            signal: cols[1].to_string(),
            security: cols[2].to_string(),
            channel: cols[3].to_string(),
        });
    }
    Ok(nets)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SubnetInfo {
    pub network: String,
    pub broadcast: String,
    pub first_host: String,
    pub last_host: String,
    pub num_hosts: u32,
    pub cidr: u8,
    pub netmask: String,
}

/// Subnet calculation for IPv4. `mask` may be CIDR ("24") or dotted ("255.255.255.0").
#[tauri::command]
pub async fn subnet_calc(ip: String, mask: String) -> Result<SubnetInfo, String> {
    let ip_addr: Ipv4Addr = ip
        .trim()
        .parse()
        .map_err(|_| "Ungültige IPv4-Adresse".to_string())?;
    let cidr: u8 = if mask.contains('.') {
        let m: Ipv4Addr = mask
            .trim()
            .parse()
            .map_err(|_| "Ungültige Maske".to_string())?;
        u32::from(m).count_ones() as u8
    } else {
        mask.trim()
            .parse()
            .map_err(|_| "Ungültige CIDR".to_string())?
    };
    if cidr > 32 {
        return Err("CIDR muss 0-32 sein".into());
    }
    let ip_u = u32::from(ip_addr);
    let mask_u: u32 = if cidr == 0 {
        0
    } else {
        u32::MAX << (32 - cidr)
    };
    let network = ip_u & mask_u;
    let broadcast = network | !mask_u;
    let num_hosts = if cidr >= 31 {
        0
    } else {
        broadcast - network - 1
    };
    let first = if cidr >= 31 { network } else { network + 1 };
    let last = if cidr >= 31 { broadcast } else { broadcast - 1 };

    let fmt = |n: u32| IpAddr::V4(Ipv4Addr::from(n)).to_string();
    Ok(SubnetInfo {
        network: fmt(network),
        broadcast: fmt(broadcast),
        first_host: fmt(first),
        last_host: fmt(last),
        num_hosts,
        cidr,
        netmask: fmt(mask_u),
    })
}

/// Send a Wake-on-LAN magic packet to the given MAC address.
#[tauri::command]
pub async fn wake_on_lan(mac: String) -> Result<(), String> {
    let hex: Vec<u8> = mac
        .split([':', '-'])
        .map(|p| u8::from_str_radix(p, 16))
        .collect::<Result<_, _>>()
        .map_err(|_| "Ungültige MAC-Adresse".to_string())?;
    if hex.len() != 6 {
        return Err("MAC muss 6 Bytes haben".into());
    }
    let mut packet = vec![0xFFu8; 6];
    for _ in 0..16 {
        packet.extend_from_slice(&hex);
    }
    let socket = std::net::UdpSocket::bind("0.0.0.0:0").map_err(|e| e.to_string())?;
    socket.set_broadcast(true).map_err(|e| e.to_string())?;
    socket
        .send_to(&packet, "255.255.255.255:9")
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn subnet_24() {
        let s = subnet_calc("192.168.1.50".into(), "24".into())
            .await
            .unwrap();
        assert_eq!(s.network, "192.168.1.0");
        assert_eq!(s.broadcast, "192.168.1.255");
        assert_eq!(s.num_hosts, 254);
        assert_eq!(s.netmask, "255.255.255.0");
    }

    #[tokio::test]
    async fn subnet_dotted_mask() {
        let s = subnet_calc("10.0.0.1".into(), "255.0.0.0".into())
            .await
            .unwrap();
        assert_eq!(s.cidr, 8);
        assert_eq!(s.network, "10.0.0.0");
    }
}
