//! Build-time platform abstraction. Only the current target's implementation is
//! compiled into the binary, so the Windows `.exe` never contains Linux code and
//! vice-versa.

#[cfg(target_os = "linux")]
mod linux;
#[cfg(target_os = "linux")]
pub use linux::*;

#[cfg(target_os = "windows")]
mod windows;
#[cfg(target_os = "windows")]
pub use windows::*;

/// The OS this binary was built for (exposed to the frontend for labels).
pub fn target_os() -> &'static str {
    #[cfg(target_os = "linux")]
    {
        "linux"
    }
    #[cfg(target_os = "windows")]
    {
        "windows"
    }
    #[cfg(not(any(target_os = "linux", target_os = "windows")))]
    {
        "other"
    }
}
