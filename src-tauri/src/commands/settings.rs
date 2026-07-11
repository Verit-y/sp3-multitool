use crate::utils::command_runner::{self, has_program};
use crate::utils::privilege;
use serde::Serialize;
use tauri::AppHandle;

#[tauri::command]
pub async fn get_gsettings(schema: String, key: String) -> Result<String, String> {
    let out = command_runner::run("gsettings", &["get", &schema, &key]).await?;
    if !out.success {
        return Err(out.stderr.trim().to_string());
    }
    Ok(out.stdout.trim().trim_matches('\'').to_string())
}

#[tauri::command]
pub async fn set_gsettings(schema: String, key: String, value: String) -> Result<(), String> {
    let out = command_runner::run("gsettings", &["set", &schema, &key, &value]).await?;
    if out.success {
        Ok(())
    } else {
        Err(out.stderr.trim().to_string())
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ThemeInfo {
    pub name: String,
    pub path: String,
}

/// theme_type: "gtk" | "icons" | "cursors"
#[tauri::command]
pub async fn list_themes(theme_type: String) -> Result<Vec<ThemeInfo>, String> {
    let (dirs, marker): (Vec<String>, &str) = match theme_type.as_str() {
        "gtk" => (theme_dirs("themes"), "gtk-3.0"),
        "icons" => (theme_dirs("icons"), "index.theme"),
        "cursors" => (theme_dirs("icons"), "cursors"),
        _ => return Err("Unbekannter Theme-Typ".into()),
    };
    let mut themes = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for dir in dirs {
        if let Ok(entries) = std::fs::read_dir(&dir) {
            for e in entries.flatten() {
                let path = e.path();
                if !path.is_dir() {
                    continue;
                }
                let name = e.file_name().to_string_lossy().to_string();
                let has_marker = path.join(marker).exists()
                    || (marker == "index.theme" && path.join("index.theme").exists());
                if has_marker && seen.insert(name.clone()) {
                    themes.push(ThemeInfo {
                        name,
                        path: path.to_string_lossy().to_string(),
                    });
                }
            }
        }
    }
    themes.sort_by_key(|a| a.name.to_lowercase());
    Ok(themes)
}

fn theme_dirs(kind: &str) -> Vec<String> {
    let mut dirs = vec![
        format!("/usr/share/{kind}"),
        format!("/usr/local/share/{kind}"),
    ];
    if let Some(home) = std::env::var_os("HOME") {
        let home = home.to_string_lossy();
        dirs.push(format!("{home}/.local/share/{kind}"));
        dirs.push(format!("{home}/.{kind}"));
    }
    dirs
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemdUnit {
    pub name: String,
    pub load: String,
    pub active: String,
    pub sub: String,
    pub description: String,
}

#[tauri::command]
pub async fn get_systemd_units() -> Result<Vec<SystemdUnit>, String> {
    let out = command_runner::run(
        "systemctl",
        &[
            "list-units",
            "--type=service",
            "--all",
            "--no-pager",
            "--no-legend",
            "--plain",
        ],
    )
    .await?;
    let units = out
        .stdout
        .lines()
        .filter_map(|line| {
            let cols: Vec<&str> = line.split_whitespace().collect();
            if cols.len() < 4 {
                return None;
            }
            Some(SystemdUnit {
                name: cols[0].to_string(),
                load: cols[1].to_string(),
                active: cols[2].to_string(),
                sub: cols[3].to_string(),
                description: cols[4..].join(" "),
            })
        })
        .collect();
    Ok(units)
}

/// action: start | stop | restart | enable | disable
#[tauri::command]
pub async fn control_systemd(app: AppHandle, unit: String, action: String) -> Result<i32, String> {
    if !["start", "stop", "restart", "enable", "disable"].contains(&action.as_str()) {
        return Err("Ungültige Aktion".into());
    }
    if unit.contains(char::is_whitespace) {
        return Err("Ungültiger Unit-Name".into());
    }
    privilege::stream_privileged(&app, "systemctl", &[&action, &unit]).await
}

#[tauri::command]
pub async fn get_sysctl(key: String) -> Result<String, String> {
    let out = command_runner::run("sysctl", &["-n", &key]).await?;
    if out.success {
        Ok(out.stdout.trim().to_string())
    } else {
        Err(out.stderr.trim().to_string())
    }
}

#[tauri::command]
pub async fn set_sysctl(app: AppHandle, key: String, value: String) -> Result<i32, String> {
    if key.contains(char::is_whitespace) || value.contains(char::is_whitespace) {
        return Err("Ungültiger Wert".into());
    }
    privilege::stream_privileged(&app, "sysctl", &["-w", &format!("{key}={value}")]).await
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct KernelInfo {
    pub current: String,
    pub installed: Vec<String>,
    pub governor: String,
}

#[tauri::command]
pub async fn get_kernel_info() -> Result<KernelInfo, String> {
    let current = command_runner::run("uname", &["-r"])
        .await?
        .stdout
        .trim()
        .to_string();
    let mut installed = Vec::new();
    if has_program("pacman") {
        if let Ok(out) = command_runner::run("pacman", &["-Qq"]).await {
            for l in out.stdout.lines() {
                if (l == "linux"
                    || l.starts_with("linux-")
                    || l.starts_with("linux5")
                    || l.starts_with("linux6"))
                    && !l.contains("headers")
                    && !l.contains("firmware")
                    && !l.contains("api")
                {
                    installed.push(l.to_string());
                }
            }
        }
    }
    let governor = std::fs::read_to_string("/sys/devices/system/cpu/cpu0/cpufreq/scaling_governor")
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|_| "unbekannt".into());
    Ok(KernelInfo {
        current,
        installed,
        governor,
    })
}
