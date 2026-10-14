use std::{collections::HashSet, io::{Read, Write}, path::{Path, PathBuf}, sync::Mutex};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

const LIMIT: usize = 64 * 1024 * 1024;
#[derive(Default)]
pub struct EditableProjects(pub Mutex<HashSet<PathBuf>>);

fn destination(path: &Path, app_path: &str, config_path: &str) -> Result<PathBuf, String> {
    if path.extension().is_none_or(|value| !value.eq_ignore_ascii_case("autoslicer")) { return Err("Use a .autoslicer filename.".into()); }
    let directory = path.parent().ok_or("Invalid project directory.")?.canonicalize().map_err(|_| "Project directory is unavailable.")?;
    if directory.components().any(|part| matches!(part, std::path::Component::Normal(value) if value.eq_ignore_ascii_case("references") || value.eq_ignore_ascii_case("OrcaSlicer"))) {
        return Err("Choose a folder outside OrcaSlicer and read-only references.".into());
    }
    let installation = Path::new(app_path).parent().and_then(|path| path.canonicalize().ok());
    let config = Path::new(config_path).canonicalize().ok();
    if installation.iter().chain(config.iter()).any(|root| directory.starts_with(root)) { return Err("Choose a folder outside the Orca installation and configuration.".into()); }
    Ok(directory.join(path.file_name().ok_or("Invalid project filename.")?))
}

pub(crate) fn write_project(path: &Path, data: &[u8]) -> Result<(), String> {
    if data.len() > LIMIT || !data.starts_with(b"PK\x03\x04") { return Err("Invalid or oversized AutoSlicer project.".into()); }
    let temporary = path.parent().ok_or("Invalid directory.")?.join(format!(".autoslicer-{}-{}.tmp", std::process::id(),
        std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|_| "Clock error.")?.as_nanos()));
    let result = (|| {
        let mut file = std::fs::OpenOptions::new().write(true).create_new(true).open(&temporary).map_err(|_| "Could not create the project file.")?;
        file.write_all(data).and_then(|_| file.sync_all()).map_err(|_| "Could not finish writing the project.")?;
        drop(file);
        std::fs::rename(&temporary, path).map_err(|_| "Could not save the project. The destination may be open or read-only.")?;
        Ok(())
    })();
    if result.is_err() { let _ = std::fs::remove_file(&temporary); }
    result
}

fn read_project(path: &Path) -> Result<Vec<u8>, String> {
    if path.extension().is_none_or(|value| !value.eq_ignore_ascii_case("autoslicer")) { return Err("Choose a .autoslicer project.".into()); }
    let file = std::fs::File::open(path).map_err(|_| "Could not open the project.")?;
    if file.metadata().map_err(|_| "Could not read project size.")?.len() > LIMIT as u64 { return Err("Project exceeds the 64 MB limit.".into()); }
    let mut data = Vec::new();
    file.take((LIMIT + 1) as u64).read_to_end(&mut data).map_err(|_| "Could not read the project.")?;
    if data.len() > LIMIT || !data.starts_with(b"PK\x03\x04") { return Err("Invalid or oversized AutoSlicer project.".into()); }
    Ok(data)
}

#[derive(serde::Serialize)]
pub struct OpenedProject { path: String, data: Vec<u8> }

#[tauri::command]
pub async fn open_launched_project(app: tauri::AppHandle, project_path: String) -> Result<OpenedProject, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let path = PathBuf::from(project_path);
        if !app.state::<crate::launch_requests::LaunchRequests>().allowed.lock().map_err(|_| "Project-open authorization failed.")?.remove(&path) { return Err("This project was not requested through Windows. Use Open Project.".into()); }
        let data = read_project(&path)?;
        app.state::<EditableProjects>().0.lock().map_err(|_| "Project tracking failed.")?.insert(path.clone());
        Ok(OpenedProject { path: path.to_string_lossy().into_owned(), data })
    }).await.map_err(|_| "Project opening stopped unexpectedly.".to_string())?
}

#[tauri::command]
pub async fn open_autoslicer_project(app: tauri::AppHandle) -> Result<Option<OpenedProject>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let Some(chosen) = app.dialog().file().set_title("Open AutoSlicer project").add_filter("AutoSlicer project", &["autoslicer"]).blocking_pick_file() else { return Ok(None); };
        let path = chosen.into_path().map_err(|_| "Choose a local file.")?.canonicalize().map_err(|_| "Project is unavailable.")?;
        let data = read_project(&path)?;
        app.state::<EditableProjects>().0.lock().map_err(|_| "Project tracking failed.")?.insert(path.clone());
        Ok(Some(OpenedProject { path: path.to_string_lossy().into_owned(), data }))
    }).await.map_err(|_| "Project opening stopped unexpectedly.".to_string())?
}

#[tauri::command]
pub async fn save_autoslicer_project(app: tauri::AppHandle, file_name: String, data: Vec<u8>, project_path: Option<String>, app_path: String, config_path: String) -> Result<Option<String>, String> {
    if data.len() > LIMIT || !data.starts_with(b"PK\x03\x04") || file_name.len() > 180 || file_name.contains(['/', '\\', ':']) { return Err("Invalid project data or filename.".into()); }
    tauri::async_runtime::spawn_blocking(move || {
        let chosen = if let Some(path) = project_path {
            let path = PathBuf::from(path);
            if !app.state::<EditableProjects>().0.lock().map_err(|_| "Project tracking failed.")?.contains(&path) { return Err("Use Save As to choose the project destination.".into()); }
            path
        } else {
            let Some(chosen) = app.dialog().file().set_title("Save AutoSlicer project").add_filter("AutoSlicer project", &["autoslicer"]).set_file_name(file_name).blocking_save_file() else { return Ok(None); };
            chosen.into_path().map_err(|_| "Choose a local destination.")?
        };
        let path = destination(&chosen, &app_path, &config_path)?;
        write_project(&path, &data)?;
        app.state::<EditableProjects>().0.lock().map_err(|_| "Project tracking failed.")?.insert(path.clone());
        Ok(Some(path.to_string_lossy().into_owned()))
    }).await.map_err(|_| "Project saving stopped unexpectedly.".to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn overwrite_read_and_protection() {
        let folder = std::env::temp_dir().join(format!("autoslicer-storage-test-{}", std::process::id()));
        std::fs::create_dir_all(&folder).unwrap();
        let path = destination(&folder.join("roundtrip.autoslicer"), "", "").unwrap();
        write_project(&path, b"PK\x03\x04first").unwrap();
        write_project(&path, b"PK\x03\x04second").unwrap();
        assert_eq!(read_project(&path).unwrap(), b"PK\x03\x04second");
        assert!(write_project(&path, b"broken").is_err());
        assert_eq!(read_project(&path).unwrap(), b"PK\x03\x04second");
        assert!(destination(&path, "", folder.to_str().unwrap()).is_err());
        assert!(destination(&folder.join("wrong.3mf"), "", "").is_err());
        std::fs::remove_file(&path).unwrap();
        std::fs::remove_dir(&folder).unwrap();
    }
    #[test]
    fn failed_save_retains_original_and_removes_temporary_file() {
        let folder = std::env::temp_dir().join(format!("autoslicer-failed-save-test-{}", std::process::id()));
        std::fs::create_dir_all(&folder).unwrap();
        let path = folder.join("locked.3mf");
        write_project(&path, b"PK\x03\x04original").unwrap();
        #[cfg(windows)]
        {
            use std::os::windows::fs::OpenOptionsExt;
            let locked = std::fs::OpenOptions::new().read(true).share_mode(0).open(&path).unwrap();
            assert!(write_project(&path, b"PK\x03\x04replacement").is_err());
            drop(locked);
        }
        assert_eq!(std::fs::read(&path).unwrap(), b"PK\x03\x04original");
        assert_eq!(std::fs::read_dir(&folder).unwrap().count(), 1);
        let protected = folder.join("references");
        std::fs::create_dir(&protected).unwrap();
        assert!(destination(&protected.join("protected.autoslicer"), "", "").is_err());
        std::fs::remove_dir(&protected).unwrap();
        std::fs::remove_file(&path).unwrap();
        std::fs::remove_dir(&folder).unwrap();
    }
}
