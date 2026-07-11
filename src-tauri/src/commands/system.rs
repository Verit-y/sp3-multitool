use crate::models::system::*;
use std::fs;
use sysinfo::{Disks, System};

/// Read a value out of /etc/os-release (e.g. PRETTY_NAME).
fn os_release_value(key: &str) -> Option<String> {
    let content = fs::read_to_string("/etc/os-release").ok()?;
    for line in content.lines() {
        if let Some(rest) = line.strip_prefix(&format!("{key}=")) {
            return Some(rest.trim_matches('"').to_string());
        }
    }
    None
}

fn detect_desktop_env() -> String {
    std::env::var("XDG_CURRENT_DESKTOP")
        .or_else(|_| std::env::var("DESKTOP_SESSION"))
        .unwrap_or_else(|_| "Unknown".to_string())
}

fn detect_shell() -> String {
    std::env::var("SHELL")
        .ok()
        .and_then(|s| s.rsplit('/').next().map(|s| s.to_string()))
        .unwrap_or_else(|| "unknown".to_string())
}

#[tauri::command]
pub async fn get_system_info() -> Result<SystemInfo, String> {
    Ok(SystemInfo {
        hostname: System::host_name().unwrap_or_else(|| "unknown".into()),
        os_name: os_release_value("PRETTY_NAME")
            .or_else(System::name)
            .unwrap_or_else(|| "Linux".into()),
        kernel: System::kernel_version().unwrap_or_else(|| "unknown".into()),
        desktop_env: detect_desktop_env(),
        shell: detect_shell(),
        username: whoami::username(),
        uptime_secs: System::uptime(),
    })
}

fn read_gpus() -> Vec<GpuInfo> {
    // Best-effort: parse `lspci` for VGA/3D controllers if available.
    let output = std::process::Command::new("lspci").output();
    let mut gpus = Vec::new();
    if let Ok(out) = output {
        let text = String::from_utf8_lossy(&out.stdout);
        for line in text.lines() {
            let lower = line.to_lowercase();
            if lower.contains("vga compatible controller")
                || lower.contains("3d controller")
                || lower.contains("display controller")
            {
                let name = line
                    .split_once(':')
                    .map(|x| x.1)
                    .map(|s| s.split_once(':').map(|(_, n)| n).unwrap_or(s))
                    .unwrap_or(line)
                    .trim()
                    .to_string();
                gpus.push(GpuInfo {
                    name,
                    driver: String::new(),
                });
            }
        }
    }
    if gpus.is_empty() {
        gpus.push(GpuInfo {
            name: "Unknown GPU".into(),
            driver: String::new(),
        });
    }
    gpus
}

#[tauri::command]
pub async fn get_hardware_info() -> Result<HardwareInfo, String> {
    let mut sys = System::new();
    sys.refresh_cpu_all();
    sys.refresh_memory();

    let cpu = sys.cpus().first();
    let cpu_info = CpuInfo {
        brand: cpu
            .map(|c| c.brand().trim().to_string())
            .unwrap_or_default(),
        cores: sys.cpus().len(),
        frequency_mhz: cpu.map(|c| c.frequency()).unwrap_or(0),
    };

    let ram = RamInfo {
        total_bytes: sys.total_memory(),
        used_bytes: sys.used_memory(),
        free_bytes: sys.available_memory(),
    };

    let disks = Disks::new_with_refreshed_list();
    let disk_info: Vec<DiskInfo> = disks
        .list()
        .iter()
        .map(|d| DiskInfo {
            name: d.name().to_string_lossy().to_string(),
            mount_point: d.mount_point().to_string_lossy().to_string(),
            total_bytes: d.total_space(),
            used_bytes: d.total_space().saturating_sub(d.available_space()),
            file_system: d.file_system().to_string_lossy().to_string(),
        })
        .collect();

    Ok(HardwareInfo {
        cpu: cpu_info,
        ram,
        gpus: read_gpus(),
        disks: disk_info,
    })
}

// Live stats are now pushed via the `system-stats` event (see state.rs); the old
// per-request get_live_stats (which slept 200ms inside the handler) is removed.

#[tauri::command]
pub async fn get_bandwidth_stats() -> Result<Vec<BandwidthStats>, String> {
    let base = std::path::Path::new("/sys/class/net");
    let mut stats = Vec::new();
    let entries = fs::read_dir(base).map_err(|e| e.to_string())?;
    for entry in entries.flatten() {
        let iface = entry.file_name().to_string_lossy().to_string();
        if iface == "lo" {
            continue;
        }
        let read_u64 = |file: &str| -> u64 {
            fs::read_to_string(entry.path().join("statistics").join(file))
                .ok()
                .and_then(|s| s.trim().parse().ok())
                .unwrap_or(0)
        };
        stats.push(BandwidthStats {
            interface: iface,
            rx_bytes: read_u64("rx_bytes"),
            tx_bytes: read_u64("tx_bytes"),
        });
    }
    Ok(stats)
}
