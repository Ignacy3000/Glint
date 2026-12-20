//! Aktualizacje z GitHuba (jak w Ferrnote): Glint sprawdza `latest.json` z ostatniego wydania,
//! pobiera nowy Glint.exe, sprawdza sumę SHA-256, podmienia plik i uruchamia się ponownie.
//!
//! Manifest `latest.json` (tworzy go workflow na GitHubie):
//! { "version": "1.0.1", "url": "https://…/Glint.exe", "sha256": "<hex>", "notes": "co nowego" }

use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

pub const UPDATE_URL: &str = "https://github.com/Ignacy3000/Glint/releases/latest/download/latest.json";

#[derive(Deserialize, Serialize, Clone, Debug, Default)]
pub struct Manifest {
    pub version: String,
    pub url: String,
    #[serde(default)]
    pub sha256: String,
    #[serde(default)]
    pub notes: String,
}

fn parse_ver(v: &str) -> Vec<u64> {
    v.trim().trim_start_matches('v').split(['.', '-']).map(|p| p.parse().unwrap_or(0)).collect()
}

pub fn newer(remote: &str, local: &str) -> bool {
    let (mut a, mut b) = (parse_ver(remote), parse_ver(local));
    let n = a.len().max(b.len());
    a.resize(n, 0);
    b.resize(n, 0);
    a > b
}

fn agent() -> Result<ureq::Agent, String> {
    let tls = native_tls::TlsConnector::new().map_err(|e| e.to_string())?;
    Ok(ureq::AgentBuilder::new()
        .tls_connector(Arc::new(tls))
        .timeout_connect(Duration::from_secs(8))
        .timeout_read(Duration::from_secs(30))
        .user_agent(concat!("Glint/", env!("CARGO_PKG_VERSION")))
        .build())
}

/// Zwraca manifest, jeśli na GitHubie jest nowsza wersja niż `local`.
pub fn check(local: &str, en: bool) -> Result<Option<Manifest>, String> {
    let resp = agent()?.get(UPDATE_URL).call().map_err(|e| match e {
        ureq::Error::Status(404, _) => tr(en, "Na GitHubie nie ma jeszcze żadnego wydania", "There are no releases on GitHub yet").to_string(),
        e => format!("{} ({e})", tr(en, "Brak połączenia z GitHubem", "Can't reach GitHub")),
    })?;
    let body = resp.into_string().map_err(|e| e.to_string())?;
    let m: Manifest = serde_json::from_str(body.trim_start_matches('\u{feff}')).map_err(|e| format!("{}: {e}", tr(en, "Zły plik latest.json", "Bad latest.json file")))?;
    Ok(if newer(&m.version, local) { Some(m) } else { None })
}

fn tr(en: bool, pl: &'static str, eng: &'static str) -> &'static str {
    if en {
        eng
    } else {
        pl
    }
}

pub fn exe_path() -> Result<PathBuf, String> {
    std::env::current_exe().map_err(|e| e.to_string())
}

fn old_path(exe: &Path) -> PathBuf {
    exe.with_file_name("Glint.old.exe")
}

/// Usuwa plik po poprzedniej aktualizacji.
pub fn cleanup() {
    if let Ok(exe) = exe_path() {
        let _ = fs::remove_file(old_path(&exe));
        let _ = fs::remove_file(exe.with_file_name("Glint.download"));
    }
}

/// Pobiera i podmienia Glint.exe. `progress` dostaje 0.0–1.0.
pub fn install<F: Fn(f64)>(m: &Manifest, en: bool, progress: F) -> Result<(), String> {
    let exe = exe_path()?;
    let tmp = exe.with_file_name("Glint.download");
    let resp = agent()?.get(&m.url).call().map_err(|e| format!("{}: {e}", tr(en, "Nie udało się pobrać", "Download failed")))?;
    let total: Option<u64> = resp.header("Content-Length").and_then(|v| v.parse().ok());
    let mut reader = resp.into_reader();
    let mut out = Vec::with_capacity(total.unwrap_or(12 << 20) as usize);
    let mut buf = vec![0u8; 64 * 1024];
    let mut hasher = Sha256::new();
    let mut last = Instant::now();
    loop {
        let n = reader.read(&mut buf).map_err(|e| e.to_string())?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
        out.extend_from_slice(&buf[..n]);
        if last.elapsed() > Duration::from_millis(120) {
            last = Instant::now();
            if let Some(t) = total.filter(|t| *t > 0) {
                progress(out.len() as f64 / t as f64);
            }
        }
    }
    progress(1.0);
    let digest: String = hasher.finalize().iter().map(|b| format!("{b:02x}")).collect();
    if !m.sha256.is_empty() && !m.sha256.eq_ignore_ascii_case(&digest) {
        return Err(tr(en, "Suma kontrolna się nie zgadza – aktualizacja pominięta", "Checksum mismatch – update skipped").into());
    }
    if out.len() < 100_000 {
        return Err(tr(en, "Pobrany plik jest za mały – aktualizacja pominięta", "The downloaded file is too small – update skipped").into());
    }
    fs::write(&tmp, &out).map_err(|e| e.to_string())?;
    let old = old_path(&exe);
    let _ = fs::remove_file(&old);
    // Windows pozwala zmienić nazwę działającego pliku .exe
    let swap_err = tr(en, "Nie mogę podmienić pliku", "Can't replace the file");
    fs::rename(&exe, &old).map_err(|e| format!("{swap_err}: {e}"))?;
    if let Err(e) = fs::rename(&tmp, &exe) {
        let _ = fs::rename(&old, &exe);
        return Err(format!("{swap_err}: {e}"));
    }
    Ok(())
}

/// Uruchamia nową wersję po chwili (gdy obecna zdąży się zamknąć).
pub fn relaunch(show_window: bool) {
    #[cfg(windows)]
    if let Ok(exe) = exe_path() {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        let args = if show_window { "--updated" } else { "--hidden --updated" };
        // raw_arg: cmd.exe ma własne zasady cudzysłowów
        let cmd = format!("/C ping -n 3 127.0.0.1 >nul & start \"\" \"{}\" {}", exe.display(), args);
        let _ = std::process::Command::new("cmd").raw_arg(cmd).creation_flags(CREATE_NO_WINDOW).spawn();
    }
    let _ = show_window;
}

#[cfg(test)]
mod tests {
    #[test]
    fn versions() {
        assert!(super::newer("1.0.1", "1.0.0"));
        assert!(super::newer("1.1", "1.0.9"));
        assert!(!super::newer("1.0.0", "1.0.0"));
        assert!(super::newer("v2.0.0", "1.9.9"));
        assert!(!super::newer("0.9", "1.0.0"));
    }
}
