use crate::utils::command_runner::{self, has_program};
use crate::utils::privilege;
use serde::Serialize;
use sha2::Digest;
#[cfg(unix)]
use std::os::unix::fs::PermissionsExt;
use tauri::AppHandle;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileHashes {
    pub md5: String,
    pub sha1: String,
    pub sha256: String,
    pub blake3: String,
    pub size_bytes: u64,
}

#[tauri::command]
pub async fn hash_file(path: String) -> Result<FileHashes, String> {
    let bytes = tokio::fs::read(&path).await.map_err(|e| e.to_string())?;
    Ok(FileHashes {
        md5: hex::encode(md5::Md5::digest(&bytes)),
        sha1: hex::encode(sha1::Sha1::digest(&bytes)),
        sha256: hex::encode(sha2::Sha256::digest(&bytes)),
        blake3: blake3::hash(&bytes).to_hex().to_string(),
        size_bytes: bytes.len() as u64,
    })
}

#[cfg(unix)]
#[tauri::command]
pub async fn get_permissions(path: String) -> Result<u32, String> {
    let meta = tokio::fs::metadata(&path)
        .await
        .map_err(|e| e.to_string())?;
    Ok(meta.permissions().mode() & 0o777)
}

/// mode is the octal permission bits, e.g. 0o755 passed as 493.
#[cfg(unix)]
#[tauri::command]
pub async fn set_permissions(path: String, mode: u32) -> Result<(), String> {
    let perms = std::fs::Permissions::from_mode(mode & 0o777);
    tokio::fs::set_permissions(&path, perms)
        .await
        .map_err(|e| e.to_string())
}

// Unix permission bits do not apply on Windows; expose stubs so the command set
// stays identical across platforms (the chmod tab is Unix-only in practice).
#[cfg(not(unix))]
#[tauri::command]
pub async fn get_permissions(_path: String) -> Result<u32, String> {
    Err("Datei-Rechte (chmod) werden unter Windows nicht unterstützt".into())
}

#[cfg(not(unix))]
#[tauri::command]
pub async fn set_permissions(_path: String, _mode: u32) -> Result<(), String> {
    Err("Datei-Rechte (chmod) werden unter Windows nicht unterstützt".into())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallerInfo {
    /// pacman | flatpakref | appimage | deb | rpm | script | unknown
    pub kind: String,
    pub filename: String,
    pub description: String,
    pub installable: bool,
}

fn classify(path: &str) -> InstallerInfo {
    let lower = path.to_lowercase();
    let filename = std::path::Path::new(path)
        .file_name()
        .map(|f| f.to_string_lossy().to_string())
        .unwrap_or_else(|| path.to_string());

    // Windows installers (only meaningful on Windows builds).
    #[cfg(target_os = "windows")]
    let (kind, description, installable) = if lower.ends_with(".msi") {
        (
            "msi",
            "Windows-Installer (.msi) — stille Installation via msiexec.",
            true,
        )
    } else if lower.ends_with(".exe") {
        (
            "exe",
            "Windows-Setup (.exe) — stille Installation (/S).",
            true,
        )
    } else {
        ("unknown", "Unbekannter Dateityp für Windows.", false)
    };

    #[cfg(not(target_os = "windows"))]
    let (kind, description, installable) =
        if lower.ends_with(".pkg.tar.zst") || lower.ends_with(".pkg.tar.xz") {
            ("pacman", "Arch-Paket — Installation via pacman -U.", true)
        } else if lower.ends_with(".flatpakref") {
            (
                "flatpakref",
                "Flatpak-Referenz — Installation via flatpak install.",
                true,
            )
        } else if lower.ends_with(".appimage") {
            (
                "appimage",
                "AppImage — wird ausführbar gemacht und nach ~/Applications verschoben.",
                true,
            )
        } else if lower.ends_with(".deb") {
            if has_program("debtap") {
                (
                    "deb",
                    "Debian-Paket — wird per debtap konvertiert und installiert.",
                    true,
                )
            } else {
                (
                    "deb",
                    "Debian-Paket — 'debtap' zum Konvertieren nicht installiert.",
                    false,
                )
            }
        } else if lower.ends_with(".rpm") {
            (
                "rpm",
                "RPM-Paket — nicht nativ unter Arch installierbar.",
                false,
            )
        } else if lower.ends_with(".sh") || lower.ends_with(".run") {
            (
                "script",
                "Skript — wird ausführbar gemacht und ausgeführt (Vorsicht!).",
                true,
            )
        } else {
            ("unknown", "Unbekannter Dateityp.", false)
        };

    InstallerInfo {
        kind: kind.to_string(),
        filename,
        description: description.to_string(),
        installable,
    }
}

#[tauri::command]
pub async fn detect_installer(path: String) -> Result<InstallerInfo, String> {
    if !tokio::fs::try_exists(&path).await.unwrap_or(false) {
        return Err("Datei existiert nicht".into());
    }
    Ok(classify(&path))
}

#[tauri::command]
pub async fn install_file(app: AppHandle, path: String) -> Result<i32, String> {
    let info = classify(&path);
    match info.kind.as_str() {
        "pacman" => {
            privilege::stream_privileged(&app, "pacman", &["-U", "--noconfirm", &path]).await
        }
        "flatpakref" => command_runner::stream(&app, "flatpak", &["install", "-y", &path]).await,
        "appimage" => {
            let home = std::env::var("HOME").map_err(|_| "HOME nicht gesetzt".to_string())?;
            let target_dir = format!("{home}/Applications");
            let filename = std::path::Path::new(&path)
                .file_name()
                .map(|f| f.to_string_lossy().to_string())
                .ok_or("Ungültiger Pfad")?;
            let target = format!("{target_dir}/{filename}");
            tokio::fs::create_dir_all(&target_dir)
                .await
                .map_err(|e| e.to_string())?;
            tokio::fs::copy(&path, &target)
                .await
                .map_err(|e| e.to_string())?;
            set_permissions(target.clone(), 0o755).await?;
            command_runner::stream(
                &app,
                "sh",
                &["-c", &format!("echo 'AppImage installiert nach {target}'")],
            )
            .await
        }
        "script" => command_runner::stream(&app, "sh", &[&path]).await,
        #[cfg(not(target_os = "windows"))]
        "deb" => {
            // debtap converts .deb → .pkg.tar.zst; then pacman -U installs it.
            command_runner::stream(&app, "debtap", &["-Q", &path]).await
        }
        #[cfg(target_os = "windows")]
        "msi" => command_runner::stream(&app, "msiexec", &["/i", &path, "/qn"]).await,
        #[cfg(target_os = "windows")]
        "exe" => command_runner::stream(&app, &path, &["/S"]).await,
        other => Err(format!(
            "Dateityp '{other}' kann nicht automatisch installiert werden."
        )),
    }
}
