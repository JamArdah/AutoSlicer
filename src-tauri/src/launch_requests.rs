use std::{collections::{HashSet, VecDeque}, path::{Path, PathBuf}, sync::Mutex};
use tauri::Manager;

#[derive(serde::Serialize)]
pub struct LaunchRequest { pub path: Option<String>, pub error: Option<String> }
#[derive(Default)]
pub struct LaunchRequests { pub queue: Mutex<VecDeque<LaunchRequest>>, pub allowed: Mutex<HashSet<PathBuf>> }

fn local_project(argument: &str, cwd: &Path) -> Result<PathBuf, String> {
    if argument.len() > 4096 || argument.starts_with("\\\\") || argument.contains("://") { return Err("Open a local .autoslicer file on this computer.".into()); }
    let path = Path::new(argument);
    if path.extension().is_none_or(|ext| !ext.eq_ignore_ascii_case("autoslicer")) { return Err("Open a .autoslicer project. Import STL/3MF from inside the app.".into()); }
    let full = if path.is_absolute() { path.to_path_buf() } else { cwd.join(path) };
    let full = full.canonicalize().map_err(|_| "The requested project file is unavailable.".to_string())?;
    #[cfg(windows)]
    if !matches!(full.components().next(), Some(std::path::Component::Prefix(prefix)) if matches!(prefix.kind(), std::path::Prefix::Disk(_) | std::path::Prefix::VerbatimDisk(_))) { return Err("Open a project from a local Windows drive.".into()); }
    if !full.is_file() { return Err("Choose a project file, not a directory.".into()); }
    Ok(full)
}
impl LaunchRequests {
    pub fn enqueue(&self, args: Vec<String>, cwd: &Path) {
        let mut queue = match self.queue.lock() { Ok(queue) => queue, Err(_) => return };
        for argument in args.into_iter().skip(1).take(16) {
            if queue.len() >= 16 { break; }
            let request = match local_project(&argument, cwd) {
                Ok(path) => LaunchRequest { path: Some(path.to_string_lossy().into_owned()), error: None },
                Err(error) => LaunchRequest { path: None, error: Some(error) },
            };
            if !queue.iter().any(|queued| queued.path.is_some() && queued.path == request.path) { queue.push_back(request); }
        }
    }
}
#[tauri::command]
pub fn take_launch_request(app: tauri::AppHandle) -> Result<Option<LaunchRequest>, String> {
    let state = app.state::<LaunchRequests>();
    let request = state.queue.lock().map_err(|_| "Project-open queue failed.")?.pop_front();
    if let Some(path) = request.as_ref().and_then(|r| r.path.as_ref()) {
        let mut allowed = state.allowed.lock().map_err(|_| "Project-open authorization failed.")?; allowed.clear(); allowed.insert(PathBuf::from(path));
    }
    Ok(request)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn launch_validation_and_queue() {
        let folder = std::env::temp_dir().join(format!("autoslicer-launch-test-{}",std::process::id())); std::fs::create_dir_all(&folder).unwrap();
        let path = folder.join("spaces in project.autoslicer"); std::fs::write(&path,b"PK\x03\x04owned").unwrap();
        let requests=LaunchRequests::default(); requests.enqueue(vec!["app.exe".into(),"spaces in project.autoslicer".into()],&folder);
        requests.enqueue(vec!["app.exe".into(),path.to_string_lossy().into_owned()],&folder);
        assert_eq!(requests.queue.lock().unwrap().len(),1);
        assert!(local_project("https://example.invalid/model.autoslicer",&folder).is_err());
        assert!(local_project("\\\\server\\file.autoslicer",&folder).is_err()); assert!(local_project("model.3mf",&folder).is_err());
        assert!(local_project("missing.autoslicer",&folder).is_err());
        std::fs::remove_file(path).unwrap(); std::fs::remove_dir(folder).unwrap();
    }
}
