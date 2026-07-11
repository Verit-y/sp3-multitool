use crate::models::package::{InstalledPackage, Package, UpdateInfo};
use crate::utils::command_runner::{self, has_program};
use crate::utils::parser;
use crate::utils::privilege;
use tauri::AppHandle;

/// Reject anything that isn't a plausible package name / app id. Even though we
/// always pass args via `.arg()`, this keeps obviously bogus input out.
fn valid_pkg(name: &str) -> Result<(), String> {
    if name.is_empty() || name.len() > 200 {
        return Err("invalid package name".into());
    }
    let ok = name
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_' | '+' | '/' | '@'));
    if ok {
        Ok(())
    } else {
        Err(format!("invalid characters in package name: {name}"))
    }
}

/// Which package sources are available on this system.
#[tauri::command]
pub async fn available_sources() -> Result<Vec<String>, String> {
    let mut sources = vec!["pacman".to_string()];
    if has_program("paru") {
        sources.push("aur".to_string());
    }
    if has_program("flatpak") {
        sources.push("flatpak".to_string());
    }
    Ok(sources)
}

#[tauri::command]
pub async fn search_packages(query: String, source: String) -> Result<Vec<Package>, String> {
    if query.trim().is_empty() {
        return Ok(vec![]);
    }
    valid_pkg(query.trim())?;
    let q = query.trim();

    match source.as_str() {
        "pacman" => {
            let out = command_runner::run("pacman", &["-Ss", q]).await?;
            Ok(parser::parse_search(&out.stdout, "pacman"))
        }
        "aur" => {
            if !has_program("paru") {
                return Err("paru is not installed".into());
            }
            // --aur restricts paru to AUR results only.
            let out = command_runner::run("paru", &["-Ss", "--aur", q]).await?;
            Ok(parser::parse_search(&out.stdout, "aur"))
        }
        "flatpak" => {
            if !has_program("flatpak") {
                return Err("flatpak is not installed".into());
            }
            let out = command_runner::run(
                "flatpak",
                &[
                    "search",
                    "--columns=name,description,application,version",
                    q,
                ],
            )
            .await?;
            Ok(parser::parse_flatpak_search(&out.stdout))
        }
        other => Err(format!("unknown source: {other}")),
    }
}

#[tauri::command]
pub async fn install_package(app: AppHandle, name: String, source: String) -> Result<i32, String> {
    valid_pkg(&name)?;
    match source.as_str() {
        "pacman" => {
            privilege::stream_privileged(&app, "pacman", &["-S", "--noconfirm", &name]).await
        }
        "aur" => {
            // paru handles its own privilege escalation; do not wrap in pkexec.
            command_runner::stream(&app, "paru", &["-S", "--noconfirm", &name]).await
        }
        "flatpak" => {
            command_runner::stream(&app, "flatpak", &["install", "-y", "flathub", &name]).await
        }
        other => Err(format!("unknown source: {other}")),
    }
}

#[tauri::command]
pub async fn remove_package(app: AppHandle, name: String, source: String) -> Result<i32, String> {
    valid_pkg(&name)?;
    match source.as_str() {
        "pacman" | "aur" => {
            privilege::stream_privileged(&app, "pacman", &["-Rns", "--noconfirm", &name]).await
        }
        "flatpak" => command_runner::stream(&app, "flatpak", &["uninstall", "-y", &name]).await,
        other => Err(format!("unknown source: {other}")),
    }
}

#[tauri::command]
pub async fn list_installed_packages() -> Result<Vec<InstalledPackage>, String> {
    let native = command_runner::run("pacman", &["-Qn"]).await?;
    let foreign = command_runner::run("pacman", &["-Qm"]).await?;
    let mut list = parser::parse_installed(&native.stdout, false);
    list.extend(parser::parse_installed(&foreign.stdout, true));
    Ok(list)
}

#[tauri::command]
pub async fn get_updates_available() -> Result<Vec<UpdateInfo>, String> {
    let mut updates = Vec::new();

    // checkupdates (from pacman-contrib) queries a temp DB without touching the system.
    if has_program("checkupdates") {
        if let Ok(out) = command_runner::run("checkupdates", &[]).await {
            updates.extend(parser::parse_updates(&out.stdout, "pacman"));
        }
    }
    if has_program("paru") {
        if let Ok(out) = command_runner::run("paru", &["-Qua"]).await {
            updates.extend(parser::parse_updates(&out.stdout, "aur"));
        }
    }
    Ok(updates)
}

/// Run one of a fixed set of maintenance actions, streaming output. The action
/// name maps to a hard-coded command — no user string ever reaches the shell.
#[tauri::command]
pub async fn run_quick_action(app: AppHandle, action: String) -> Result<i32, String> {
    match action.as_str() {
        "system_update" => {
            if has_program("paru") {
                command_runner::stream(&app, "paru", &["-Syu", "--noconfirm"]).await
            } else {
                privilege::stream_privileged(&app, "pacman", &["-Syu", "--noconfirm"]).await
            }
        }
        "clear_cache" => privilege::stream_privileged(&app, "paccache", &["-r"]).await,
        "remove_orphans" => {
            // pacman -Qtdq lists orphans; feed to -Rns. Done in a tiny sh -c because
            // the command substitution is entirely our own constant string.
            privilege::stream_privileged(
                &app,
                "sh",
                &["-c", "pacman -Qtdq | pacman -Rns --noconfirm - || true"],
            )
            .await
        }
        "clean_temp" => {
            command_runner::stream(
                &app,
                "sh",
                &[
                    "-c",
                    "rm -rf ~/.cache/* 2>/dev/null; echo 'User cache cleared.'",
                ],
            )
            .await
        }
        "vacuum_journal" => {
            privilege::stream_privileged(&app, "journalctl", &["--vacuum-size=100M"]).await
        }
        "flatpak_update" => {
            if has_program("flatpak") {
                command_runner::stream(&app, "flatpak", &["update", "-y"]).await
            } else {
                Err("flatpak is not installed".into())
            }
        }
        other => Err(format!("unknown action: {other}")),
    }
}
