use serde::Serialize;
use std::sync::Mutex;
use std::time::Instant;
use sysinfo::System;

/// Shared application state. A single long-lived `System` avoids the cost of
/// rebuilding sysinfo on every request (the old code called `System::new()` per
/// poll and slept 200ms inside the request handler).
pub struct AppState {
    pub sys: Mutex<System>,
    pub net: Mutex<Option<NetSnapshot>>,
}

pub struct NetSnapshot {
    pub rx: u64,
    pub tx: u64,
    pub at: Instant,
}

impl Default for AppState {
    fn default() -> Self {
        let mut sys = System::new();
        sys.refresh_cpu_all();
        sys.refresh_memory();
        Self {
            sys: Mutex::new(sys),
            net: Mutex::new(None),
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemStats {
    pub cpu_percent: f32,
    pub ram_percent: f32,
    pub uptime_secs: u64,
    /// bytes/sec
    pub net_up: f64,
    pub net_down: f64,
}

/// Total rx/tx bytes across all non-loopback interfaces (Linux `/sys`).
#[cfg(target_os = "linux")]
pub fn total_net_bytes() -> (u64, u64) {
    let base = std::path::Path::new("/sys/class/net");
    let (mut rx, mut tx) = (0u64, 0u64);
    if let Ok(entries) = std::fs::read_dir(base) {
        for e in entries.flatten() {
            if e.file_name() == "lo" {
                continue;
            }
            let read = |f: &str| -> u64 {
                std::fs::read_to_string(e.path().join("statistics").join(f))
                    .ok()
                    .and_then(|s| s.trim().parse().ok())
                    .unwrap_or(0)
            };
            rx += read("rx_bytes");
            tx += read("tx_bytes");
        }
    }
    (rx, tx)
}

#[cfg(not(target_os = "linux"))]
pub fn total_net_bytes() -> (u64, u64) {
    (0, 0)
}

/// Compute current stats from shared state, updating the network baseline.
pub fn compute_stats(state: &AppState) -> SystemStats {
    let (cpu_percent, ram_percent) = {
        let mut sys = state.sys.lock().unwrap();
        sys.refresh_cpu_all();
        sys.refresh_memory();
        let total = sys.total_memory();
        let ram = if total > 0 {
            (sys.used_memory() as f32 / total as f32) * 100.0
        } else {
            0.0
        };
        (sys.global_cpu_usage(), ram)
    };

    let (rx, tx) = total_net_bytes();
    let now = Instant::now();
    let (net_down, net_up) = {
        let mut prev = state.net.lock().unwrap();
        let rate = match prev.as_ref() {
            Some(p) => {
                let dt = now.duration_since(p.at).as_secs_f64().max(0.001);
                (
                    (rx.saturating_sub(p.rx)) as f64 / dt,
                    (tx.saturating_sub(p.tx)) as f64 / dt,
                )
            }
            None => (0.0, 0.0),
        };
        *prev = Some(NetSnapshot { rx, tx, at: now });
        rate
    };

    SystemStats {
        cpu_percent,
        ram_percent,
        uptime_secs: System::uptime(),
        net_up,
        net_down,
    }
}
