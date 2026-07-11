//! Windows platform implementation (winget, UAC, Windows Services, Registry).
//! Compiled only on Windows targets — verified via CI, not on the Linux host.

pub fn elevation_program() -> &'static str {
    // Elevation on Windows is handled per-call via ShellExecute "runas";
    // this label is informational for the UI.
    "UAC"
}

pub fn package_manager() -> &'static str {
    "winget"
}
