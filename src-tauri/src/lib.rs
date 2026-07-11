pub mod commands;
pub mod models;
pub mod platform;
pub mod state;
pub mod utils;

use commands::{files, network, osint, packages, processes, productivity, settings, system};
use state::AppState;
use tauri::{Emitter, Manager};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_os::init())
        .manage(AppState::default())
        .setup(|app| {
            // Single push-based stats stream: one task emits `system-stats` every 2s.
            // Replaces the previous per-component polling + 200ms in-request sleeps.
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                let mut ticker = tokio::time::interval(std::time::Duration::from_secs(2));
                loop {
                    ticker.tick().await;
                    let stats = {
                        let state = handle.state::<AppState>();
                        state::compute_stats(&state)
                    };
                    let _ = handle.emit("system-stats", stats);
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            system::get_system_info,
            system::get_hardware_info,
            system::get_bandwidth_stats,
            packages::available_sources,
            packages::search_packages,
            packages::install_package,
            packages::remove_package,
            packages::list_installed_packages,
            packages::get_updates_available,
            packages::run_quick_action,
            network::get_network_interfaces,
            network::ping_host,
            network::traceroute,
            network::dns_lookup,
            network::port_scan,
            network::wifi_scan,
            network::subnet_calc,
            network::wake_on_lan,
            osint::generate_hashes,
            osint::identify_hash,
            osint::base64_transform,
            osint::url_transform,
            osint::decode_jwt,
            osint::ip_lookup,
            osint::get_public_ip,
            osint::check_security_headers,
            osint::mac_lookup,
            osint::whois_lookup,
            osint::ssl_cert_check,
            osint::generate_password,
            osint::generate_uuid,
            osint::generate_qr,
            osint::encoder_transform,
            osint::analyze_user_agent,
            settings::get_gsettings,
            settings::set_gsettings,
            settings::list_themes,
            settings::get_systemd_units,
            settings::control_systemd,
            settings::get_sysctl,
            settings::set_sysctl,
            settings::get_kernel_info,
            processes::list_processes,
            processes::kill_process,
            processes::list_env_vars,
            files::hash_file,
            files::get_permissions,
            files::set_permissions,
            files::detect_installer,
            files::install_file,
            productivity::read_hosts,
            productivity::write_hosts,
            productivity::list_usb_devices,
            productivity::read_crontab,
            productivity::write_crontab,
            productivity::list_autostart,
            productivity::disk_usage,
            productivity::smart_health,
            productivity::read_log,
            productivity::firewall_status,
            productivity::format_json,
            productivity::explain_cron,
            productivity::save_note,
            productivity::load_note,
        ])
        .run(tauri::generate_context!())
        .expect("error while running SP3 Multitool");
}
