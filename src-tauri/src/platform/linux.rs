//! Linux platform implementation (pacman/paru/flatpak, pkexec, systemd).

use crate::utils::command_runner::has_program;

/// Elevate a command graphically. On Linux this is `pkexec` (polkit).
pub fn elevation_program() -> &'static str {
    "pkexec"
}

/// Preferred package manager label for the UI.
pub fn package_manager() -> &'static str {
    if has_program("paru") {
        "paru"
    } else {
        "pacman"
    }
}
