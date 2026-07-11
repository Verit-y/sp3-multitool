// Prevents an additional console window on Windows in release. No-op on Linux.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // WebKitGTK's DMABUF renderer triggers "Wayland protocol error 71" and GBM
    // buffer failures on many Wayland + Mesa setups (e.g. CachyOS). Disabling it
    // forces a stable fallback path. Only set if the user hasn't overridden it.
    if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }

    sp3_multitool_lib::run()
}
