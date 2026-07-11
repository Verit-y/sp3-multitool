use crate::utils::command_runner;
use tauri::AppHandle;

/// Run a privileged command through `pkexec` so the user gets a graphical
/// polkit prompt. We never embed sudo or handle passwords ourselves.
///
/// The elevated program and its args are passed positionally to `pkexec`,
/// each via `.arg()`, so nothing is shell-interpreted.
pub async fn stream_privileged(
    app: &AppHandle,
    program: &str,
    args: &[&str],
) -> Result<i32, String> {
    let mut full: Vec<&str> = Vec::with_capacity(args.len() + 1);
    full.push(program);
    full.extend_from_slice(args);
    command_runner::stream(app, "pkexec", &full).await
}
