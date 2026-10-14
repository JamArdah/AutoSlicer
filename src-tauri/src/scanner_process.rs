use std::{io::{Read, Write}, process::Command, sync::mpsc, time::{Duration, Instant}};
const OUTPUT_LIMIT: u64 = 24 * 1024 * 1024;

pub fn run(command: &mut Command, request: String, timeout: Duration) -> Result<String, String> {
    let mut child = command.spawn().map_err(|_| "Could not start Windows PowerShell.".to_string())?;
    let Some(mut input) = child.stdin.take() else { let _ = child.kill(); let _ = child.wait(); return Err("Could not open scanner input.".into()); };
    let Some(output) = child.stdout.take() else { let _ = child.kill(); let _ = child.wait(); return Err("Could not read scanner output.".into()); };
    let (sender, receiver) = mpsc::channel();
    let writer = sender.clone();
    std::thread::spawn(move || { if input.write_all(request.as_bytes()).is_err() { let _ = writer.send(Err("Could not send the scan request.".into())); } });
    std::thread::spawn(move || {
        let mut bytes = Vec::new();
        let result = output.take(OUTPUT_LIMIT + 1).read_to_end(&mut bytes)
            .map_err(|_| "Could not read scanner output.".to_string())
            .and_then(|_| if bytes.len() as u64 > OUTPUT_LIMIT { Err("The profile scan response exceeds 24 MB.".into()) }
                else { String::from_utf8(bytes).map_err(|_| "Invalid scanner response.".into()) });
        let _ = sender.send(result);
    });
    let deadline = Instant::now() + timeout;
    loop {
        if Instant::now() >= deadline { let _ = child.kill(); let _ = child.wait(); return Err("Orca profile scan timed out. Retry or choose a smaller profile folder.".into()); }
        match receiver.try_recv() {
            Ok(Err(error)) => { let _ = child.kill(); let _ = child.wait(); return Err(error); },
            Ok(Ok(result)) => {
                // Closing stdout is not completion: keep the process deadline active.
                while let Ok(None) = child.try_wait() {
                    if Instant::now() >= deadline { let _ = child.kill(); let _ = child.wait(); return Err("Orca profile scan timed out. Retry or choose a smaller profile folder.".into()); }
                    std::thread::sleep(Duration::from_millis(25));
                }
                return Ok(result);
            },
            Err(_) => {},
        }
        if let Err(_) = child.try_wait() { let _ = child.kill(); let _ = child.wait(); return Err("The profile scanner stopped unexpectedly.".into()); }
        std::thread::sleep(Duration::from_millis(25));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::process::Stdio;
    fn powershell(script: &str) -> Command {
        let mut cmd = Command::new("powershell.exe"); cmd.args(["-NoProfile", "-NonInteractive", "-Command", script]).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null());
        #[cfg(windows)] { use std::os::windows::process::CommandExt; cmd.creation_flags(0x08000000); }
        cmd
    }
    #[test]
    fn scanner_roundtrip_and_deadline() {
        assert_eq!(run(&mut powershell("[Console]::Out.Write([Console]::In.ReadToEnd())"), "{\"request\":true}".into(), Duration::from_secs(10)).unwrap(), "{\"request\":true}");
        let start = Instant::now();
        assert!(run(&mut powershell("Start-Sleep -Seconds 20"), "".into(), Duration::from_millis(150)).unwrap_err().contains("timed out"));
        assert!(start.elapsed() < Duration::from_secs(3));
        assert!(run(&mut powershell("[Console]::Out.Write(('x' * 25165825))"), "".into(), Duration::from_secs(15)).unwrap_err().contains("24 MB"));
    }
}
