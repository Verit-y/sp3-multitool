use serde::Serialize;
use sysinfo::{Pid, ProcessesToUpdate, Signal, System};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessInfo {
    pub pid: u32,
    pub name: String,
    pub cpu: f32,
    pub memory_bytes: u64,
    pub status: String,
    pub command: String,
}

#[tauri::command]
pub async fn list_processes() -> Result<Vec<ProcessInfo>, String> {
    let mut sys = System::new();
    sys.refresh_processes(ProcessesToUpdate::All, true);
    // CPU usage needs two samples.
    tokio::time::sleep(sysinfo::MINIMUM_CPU_UPDATE_INTERVAL).await;
    sys.refresh_processes(ProcessesToUpdate::All, true);

    let mut procs: Vec<ProcessInfo> = sys
        .processes()
        .iter()
        .map(|(pid, p)| ProcessInfo {
            pid: pid.as_u32(),
            name: p.name().to_string_lossy().to_string(),
            cpu: p.cpu_usage(),
            memory_bytes: p.memory(),
            status: p.status().to_string(),
            command: p
                .cmd()
                .iter()
                .map(|s| s.to_string_lossy())
                .collect::<Vec<_>>()
                .join(" "),
        })
        .collect();
    procs.sort_by(|a, b| {
        b.cpu
            .partial_cmp(&a.cpu)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    Ok(procs)
}

/// force = true sends SIGKILL, otherwise SIGTERM.
#[tauri::command]
pub async fn kill_process(pid: u32, force: bool) -> Result<(), String> {
    let sys = System::new_all();
    let process = sys
        .process(Pid::from_u32(pid))
        .ok_or("Prozess nicht gefunden")?;
    let signal = if force { Signal::Kill } else { Signal::Term };
    if process.kill_with(signal).unwrap_or(false) {
        Ok(())
    } else {
        Err("Signal konnte nicht gesendet werden (evtl. Root nötig)".into())
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EnvVar {
    pub key: String,
    pub value: String,
}

#[tauri::command]
pub async fn list_env_vars() -> Result<Vec<EnvVar>, String> {
    let mut vars: Vec<EnvVar> = std::env::vars()
        .map(|(key, value)| EnvVar { key, value })
        .collect();
    vars.sort_by(|a, b| a.key.cmp(&b.key));
    Ok(vars)
}
