use crate::utils::command_runner::{self, has_program};
use crate::utils::privilege;
use serde::Serialize;
use tauri::AppHandle;

/* ---- Hosts editor ----------------------------------------------------- */
#[tauri::command]
pub async fn read_hosts() -> Result<String, String> {
    tokio::fs::read_to_string("/etc/hosts")
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn write_hosts(app: AppHandle, content: String) -> Result<i32, String> {
    // Write to a temp file, then move into place with elevation.
    let tmp = std::env::temp_dir().join("sp3-hosts.tmp");
    tokio::fs::write(&tmp, content)
        .await
        .map_err(|e| e.to_string())?;
    privilege::stream_privileged(&app, "cp", &[tmp.to_str().unwrap(), "/etc/hosts"]).await
}

/* ---- USB devices ------------------------------------------------------ */
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UsbDevice {
    pub bus: String,
    pub device: String,
    pub id: String,
    pub name: String,
}

#[tauri::command]
pub async fn list_usb_devices() -> Result<Vec<UsbDevice>, String> {
    if !has_program("lsusb") {
        return Err("lsusb (usbutils) ist nicht installiert".into());
    }
    let out = command_runner::run("lsusb", &[]).await?;
    let devs = out
        .stdout
        .lines()
        .filter_map(|line| {
            // Bus 001 Device 002: ID 1d6b:0002 Linux Foundation 2.0 root hub
            let parts: Vec<&str> = line.splitn(7, ' ').collect();
            if parts.len() < 7 {
                return None;
            }
            Some(UsbDevice {
                bus: parts[1].to_string(),
                device: parts[3].trim_end_matches(':').to_string(),
                id: parts[5].to_string(),
                name: parts[6].to_string(),
            })
        })
        .collect();
    Ok(devs)
}

/* ---- Crontab ---------------------------------------------------------- */
#[tauri::command]
pub async fn read_crontab() -> Result<String, String> {
    let out = command_runner::run("crontab", &["-l"]).await?;
    Ok(out.stdout)
}

#[tauri::command]
pub async fn write_crontab(content: String) -> Result<(), String> {
    let tmp = std::env::temp_dir().join("sp3-crontab.tmp");
    tokio::fs::write(&tmp, content)
        .await
        .map_err(|e| e.to_string())?;
    let out = command_runner::run("crontab", &[tmp.to_str().unwrap()]).await?;
    if out.success {
        Ok(())
    } else {
        Err(out.stderr.trim().to_string())
    }
}

/* ---- Autostart -------------------------------------------------------- */
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AutostartEntry {
    pub name: String,
    pub exec: String,
    pub path: String,
}

#[tauri::command]
pub async fn list_autostart() -> Result<Vec<AutostartEntry>, String> {
    let home = std::env::var("HOME").map_err(|_| "HOME nicht gesetzt".to_string())?;
    let dirs = [
        format!("{home}/.config/autostart"),
        "/etc/xdg/autostart".to_string(),
    ];
    let mut entries = Vec::new();
    for dir in dirs {
        if let Ok(rd) = std::fs::read_dir(&dir) {
            for e in rd.flatten() {
                let path = e.path();
                if path.extension().and_then(|s| s.to_str()) != Some("desktop") {
                    continue;
                }
                let content = std::fs::read_to_string(&path).unwrap_or_default();
                let field = |k: &str| {
                    content
                        .lines()
                        .find_map(|l| l.strip_prefix(k))
                        .unwrap_or("")
                        .to_string()
                };
                entries.push(AutostartEntry {
                    name: field("Name="),
                    exec: field("Exec="),
                    path: path.to_string_lossy().to_string(),
                });
            }
        }
    }
    Ok(entries)
}

/* ---- Disk usage (one level) ------------------------------------------ */
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiskEntry {
    pub path: String,
    pub size_bytes: u64,
}

#[tauri::command]
pub async fn disk_usage(path: String) -> Result<Vec<DiskEntry>, String> {
    if !has_program("du") {
        return Err("du ist nicht verfügbar".into());
    }
    // One level deep, bytes.
    let out = command_runner::run("du", &["-b", "--max-depth=1", &path]).await?;
    let mut entries: Vec<DiskEntry> = out
        .stdout
        .lines()
        .filter_map(|line| {
            let mut it = line.splitn(2, '\t');
            let size = it.next()?.trim().parse().ok()?;
            let p = it.next()?.trim().to_string();
            Some(DiskEntry {
                path: p,
                size_bytes: size,
            })
        })
        .collect();
    entries.sort_by_key(|e| std::cmp::Reverse(e.size_bytes));
    Ok(entries)
}

/* ---- SMART health ----------------------------------------------------- */
#[tauri::command]
pub async fn smart_health(device: String) -> Result<String, String> {
    if !has_program("smartctl") {
        return Err("smartctl (smartmontools) ist nicht installiert".into());
    }
    if !device.starts_with("/dev/") {
        return Err("Ungültiges Gerät".into());
    }
    let out = command_runner::run("smartctl", &["-H", "-i", &device]).await?;
    Ok(out.stdout)
}

/* ---- Log viewer ------------------------------------------------------- */
#[tauri::command]
pub async fn read_log(unit: String, lines: u32) -> Result<String, String> {
    if !has_program("journalctl") {
        return Err("journalctl ist nicht verfügbar".into());
    }
    let n = lines.clamp(10, 2000).to_string();
    let mut args = vec!["--no-pager", "-n", &n];
    if !unit.trim().is_empty() {
        args.push("-u");
        args.push(unit.trim());
    }
    let out = command_runner::run("journalctl", &args).await?;
    Ok(out.stdout)
}

/* ---- Firewall status -------------------------------------------------- */
#[tauri::command]
pub async fn firewall_status() -> Result<String, String> {
    if has_program("ufw") {
        let out = command_runner::run("ufw", &["status", "verbose"]).await?;
        if !out.stdout.trim().is_empty() {
            return Ok(out.stdout);
        }
        return Ok(out.stderr);
    }
    if has_program("firewall-cmd") {
        let out = command_runner::run("firewall-cmd", &["--state"]).await?;
        return Ok(out.stdout);
    }
    Err("Keine unterstützte Firewall (ufw/firewalld) gefunden".into())
}

/* ---- JSON formatter --------------------------------------------------- */
#[tauri::command]
pub async fn format_json(input: String) -> Result<String, String> {
    let value: serde_json::Value = serde_json::from_str(&input).map_err(|e| e.to_string())?;
    serde_json::to_string_pretty(&value).map_err(|e| e.to_string())
}

/* ---- Cron explainer --------------------------------------------------- */
#[tauri::command]
pub async fn explain_cron(expr: String) -> Result<String, String> {
    let f: Vec<&str> = expr.split_whitespace().collect();
    if f.len() != 5 {
        return Err("Cron-Ausdruck braucht 5 Felder (min std tag monat wochentag)".into());
    }
    let part = |v: &str, name: &str| -> String {
        if v == "*" {
            format!("jede/n {name}")
        } else if let Some(step) = v.strip_prefix("*/") {
            format!("alle {step} {name}")
        } else {
            format!("{name} {v}")
        }
    };
    Ok(format!(
        "{}, {}, {}, {}, {}",
        part(f[0], "Minute"),
        part(f[1], "Stunde"),
        part(f[2], "Tag"),
        part(f[3], "Monat"),
        part(f[4], "Wochentag"),
    ))
}

/* ---- Notes (persisted scratchpad) ------------------------------------ */
fn note_path() -> Result<std::path::PathBuf, String> {
    let home = std::env::var("HOME").map_err(|_| "HOME nicht gesetzt".to_string())?;
    let dir = std::path::Path::new(&home).join(".config/sp3-multitool");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("notes.txt"))
}

#[tauri::command]
pub async fn save_note(content: String) -> Result<(), String> {
    tokio::fs::write(note_path()?, content)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn load_note() -> Result<String, String> {
    let path = note_path()?;
    match tokio::fs::read_to_string(&path).await {
        Ok(s) => Ok(s),
        Err(_) => Ok(String::new()),
    }
}
