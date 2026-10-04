use std::io::Write;
use std::process::{Command, Stdio};
use std::collections::HashSet;
use std::sync::Mutex;
use tauri::{path::BaseDirectory, Manager};
use tauri_plugin_dialog::DialogExt;
mod project_storage;
use project_storage::{EditableProjects, open_autoslicer_project, save_autoslicer_project};

#[derive(Default)]
struct SavedProjects(Mutex<HashSet<std::path::PathBuf>>);

#[tauri::command]
async fn save_3mf(app: tauri::AppHandle, file_name: String, data: Vec<u8>, app_path: String, config_path: String) -> Result<Option<String>, String> {
    if data.len() > 64 * 1024 * 1024 || !data.starts_with(b"PK\x03\x04") {
        return Err("Invalid or oversized 3MF project.".into());
    }
    if file_name.len() > 180 || !file_name.to_lowercase().ends_with(".3mf") || file_name.contains(['/', '\\', ':']) {
        return Err("Invalid export filename.".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let chosen = app.dialog().file().set_title("Save Orca-ready project")
            .add_filter("3MF project", &["3mf"]).set_file_name(file_name).blocking_save_file();
        let Some(chosen) = chosen else { return Ok(None); };
        let path = chosen.into_path().map_err(|_| "Choose a local file destination.".to_string())?;
        if path.extension().is_none_or(|value| !value.eq_ignore_ascii_case("3mf")) {
            return Err("Save the project with a .3mf extension.".into());
        }
        let directory = path.parent().ok_or("Invalid export directory.")?.canonicalize()
            .map_err(|_| "The export directory is unavailable.".to_string())?;
        // Never overwrite a reference sample or an installed app resource.
        if directory.components().any(|part| matches!(part, std::path::Component::Normal(value)
            if value.eq_ignore_ascii_case("references") || value.eq_ignore_ascii_case("OrcaSlicer"))) {
            return Err("Choose an export folder outside OrcaSlicer and the read-only references.".into());
        }
        // Protect portable installations/config folders too, regardless of their names.
        let installation = std::path::Path::new(&app_path).parent().and_then(|path| path.canonicalize().ok());
        let config = std::path::Path::new(&config_path).canonicalize().ok();
        if installation.iter().chain(config.iter()).any(|root| directory.starts_with(root)) {
            return Err("Choose an export folder outside the selected Orca installation and configuration.".into());
        }
        let path = directory.join(path.file_name().ok_or("Invalid export filename.")?);
        let temporary = directory.join(format!(".autoslicer-{}-{}.tmp", std::process::id(),
            std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|_| "Clock error.")?.as_nanos()));
        let result = (|| {
            let mut file = std::fs::OpenOptions::new().write(true).create_new(true).open(&temporary)
                .map_err(|_| "Could not create the project in this folder.".to_string())?;
            file.write_all(&data).and_then(|_| file.sync_all()).map_err(|_| "Could not finish writing the project.".to_string())?;
            drop(file);
            std::fs::rename(&temporary, &path).map_err(|_| "Could not save the project. The destination may be open or read-only.".to_string())?;
            Ok::<(), String>(())
        })();
        if result.is_err() { let _ = std::fs::remove_file(&temporary); }
        result?;
        app.state::<SavedProjects>().0.lock().map_err(|_| "Saved-project tracking failed.")?.insert(path.clone());
        Ok(Some(path.to_string_lossy().into_owned()))
    }).await.map_err(|_| "The project save stopped unexpectedly.".to_string())?
}

#[tauri::command]
async fn restore_history_export(app: tauri::AppHandle, id: String, data: Vec<u8>) -> Result<String, String> {
    if id.len() != 36 || !id.chars().all(|c| c.is_ascii_hexdigit() || c == '-') { return Err("Invalid history id.".into()); }
    tauri::async_runtime::spawn_blocking(move || {
        let directory = app.path().app_local_data_dir().map_err(|_| "Local app storage is unavailable.")?.join("history-open");
        std::fs::create_dir_all(&directory).map_err(|_| "Could not create local history storage.")?;
        let path = directory.join(format!("{}.3mf", id));
        project_storage::write_project(&path, &data)?;
        app.state::<SavedProjects>().0.lock().map_err(|_| "Saved-project tracking failed.")?.insert(path.clone());
        Ok(path.to_string_lossy().into_owned())
    }).await.map_err(|_| "History reopening stopped unexpectedly.".to_string())?
}

#[tauri::command]
async fn delete_history_export(app: tauri::AppHandle, id: String) -> Result<(), String> {
    if id.len() != 36 || !id.chars().all(|c| c.is_ascii_hexdigit() || c == '-') { return Err("Invalid history id.".into()); }
    let path = app.path().app_local_data_dir().map_err(|_| "Local app storage is unavailable.")?.join("history-open").join(format!("{}.3mf", id));
    if path.exists() { std::fs::remove_file(&path).map_err(|_| "Close Orca before deleting this cached history file.")?; }
    app.state::<SavedProjects>().0.lock().map_err(|_| "Saved-project tracking failed.")?.remove(&path);
    Ok(())
}

#[tauri::command]
async fn open_in_orca(app: tauri::AppHandle, app_path: String, project_path: String) -> Result<(), String> {
    let path = std::path::PathBuf::from(project_path);
    if !app.state::<SavedProjects>().0.lock().map_err(|_| "Saved-project tracking failed.")?.contains(&path) || !path.is_file() {
        return Err("Save this project before opening it in OrcaSlicer.".into());
    }
    let executable = std::path::PathBuf::from(app_path);
    if !executable.is_absolute() || !executable.is_file()
        || executable.extension().is_none_or(|value| !value.eq_ignore_ascii_case("exe"))
        || !executable.parent().is_some_and(|parent| parent.join("resources/profiles").is_dir()) {
        return Err("The OrcaSlicer installation is unavailable. Reconnect Orca setup.".into());
    }
    // A single file argument: no shell, slicing flags, printer control, or G-code sending.
    let mut child = Command::new(executable).arg(path).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null())
        .spawn().map_err(|_| "Could not start OrcaSlicer. The saved project remains available.".to_string())?;
    std::thread::spawn(move || { let _ = child.wait(); });
    Ok(())
}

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
        .plugin(tauri_plugin_dialog::init())
        .manage(SavedProjects::default())
        .manage(EditableProjects::default())
        .invoke_handler(tauri::generate_handler![orca_read, save_3mf, open_in_orca, restore_history_export, delete_history_export, open_autoslicer_project, save_autoslicer_project])
        .run(tauri::generate_context!())
        .expect("error while running AutoSlicer");
}
