use std::io::Write;
use std::process::{Command, Stdio};
use tauri::{path::BaseDirectory, Manager};

#[tauri::command]
async fn orca_read(app: tauri::AppHandle, request: String) -> Result<String, String> {
    if request.len() > 16384 {
        return Err("Orca request is too large.".into());
    }
    let script = app.path().resolve("backend/orca.ps1", BaseDirectory::Resource)
        .map_err(|_| "Could not locate the Windows Orca scanner.".to_string())?;
    tauri::async_runtime::spawn_blocking(move || {
        let mut command = Command::new("powershell.exe");
        command.args(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File"])
            .arg(script).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            command.creation_flags(0x08000000);
        }
        let mut child = command.spawn().map_err(|_| "Could not start Windows PowerShell.".to_string())?;
        child.stdin.take().ok_or("Could not open scanner input.")?
            .write_all(request.as_bytes()).map_err(|_| "Could not send the scan request.".to_string())?;
        let output = child.wait_with_output().map_err(|_| "Could not read scanner output.".to_string())?;
        // Scanner errors are JSON too; the frontend displays their explicit message.
        String::from_utf8(output.stdout).map_err(|_| "Invalid scanner response.".to_string())
    }).await.map_err(|_| "The Orca scanner stopped unexpectedly.".to_string())?
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![orca_read])
        .run(tauri::generate_context!())
        .expect("error while running AutoSlicer");
}
