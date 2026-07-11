use crate::models::package::CommandOutput;
use std::process::Stdio;
use tauri::{AppHandle, Emitter};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

/// Event name that streaming commands emit each output line on.
pub const OUTPUT_EVENT: &str = "command-output";

/// Run a command to completion and capture its output.
///
/// Arguments are always passed via `.arg()` — never string-interpolated — so
/// user input cannot break out into shell metacharacters.
pub async fn run(program: &str, args: &[&str]) -> Result<CommandOutput, String> {
    let output = Command::new(program)
        .args(args)
        .output()
        .await
        .map_err(|e| format!("failed to run {program}: {e}"))?;

    Ok(CommandOutput {
        success: output.status.success(),
        stdout: String::from_utf8_lossy(&output.stdout).to_string(),
        stderr: String::from_utf8_lossy(&output.stderr).to_string(),
        exit_code: output.status.code().unwrap_or(-1),
    })
}

/// Run a command and stream stdout+stderr line by line to the frontend via the
/// `command-output` Tauri event. Resolves once the process exits.
pub async fn stream(app: &AppHandle, program: &str, args: &[&str]) -> Result<i32, String> {
    let mut child = Command::new(program)
        .args(args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("failed to spawn {program}: {e}"))?;

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();

    if let Some(out) = stdout {
        let app = app.clone();
        tokio::spawn(async move {
            let mut lines = BufReader::new(out).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                let _ = app.emit(OUTPUT_EVENT, line);
            }
        });
    }
    if let Some(err) = stderr {
        let app = app.clone();
        tokio::spawn(async move {
            let mut lines = BufReader::new(err).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                let _ = app.emit(OUTPUT_EVENT, line);
            }
        });
    }

    let status = child
        .wait()
        .await
        .map_err(|e| format!("process error: {e}"))?;
    Ok(status.code().unwrap_or(-1))
}

/// Whether an executable exists on PATH.
pub fn has_program(program: &str) -> bool {
    std::process::Command::new("which")
        .arg(program)
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}
