//! Glint – własne, szklane powiadomienia dla Windowsa.
//!
//! Glint czyta powiadomienia, które aplikacje (WhatsApp, Discord, Messenger…) wysyłają
//! do Windowsa, i pokazuje je po swojemu: w okienku w stylu Ferrnote, z własnym dźwiękiem,
//! łączeniem w paczki, ciszą nocną i historią.

mod audio;
#[cfg(windows)]
mod listener;
pub mod model;
mod updater;

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::Sender;
use std::sync::Mutex;
use std::time::Duration;

use base64::Engine;
use serde::Serialize;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, State, WebviewUrl, WebviewWindowBuilder, WindowEvent, Wry};
use tauri_plugin_dialog::DialogExt;

use model::*;

const VERSION: &str = env!("CARGO_PKG_VERSION");

const BUILTIN_SOUNDS: &[(&str, &str, &[u8])] = &[
    ("glint", "Glint", include_bytes!("../sounds/glint.wav")),
    ("kropla", "Kropla", include_bytes!("../sounds/kropla.wav")),
    ("pop", "Bąbelek", include_bytes!("../sounds/pop.wav")),
    ("dzwoneczek", "Dzwoneczek", include_bytes!("../sounds/dzwoneczek.wav")),
    ("krysztal", "Kryształ", include_bytes!("../sounds/krysztal.wav")),
    ("iskra", "Iskra", include_bytes!("../sounds/iskra.wav")),
];

pub struct AppState {
    db: Mutex<Db>,
    db_path: PathBuf,
    hist: Mutex<Vec<Notice>>,
    hist_path: PathBuf,
    sounds_dir: PathBuf,
    /// dźwięk wejścia Flint Studio
    intro_sound: PathBuf,
    audio: Mutex<Sender<audio::Play>>,
    /// stan dostępu do powiadomień: allowed / denied / unspecified / error: …
    access: Mutex<String>,
    /// okienko powiadomień już się załadowało i słucha zdarzeń
    toast_ready: AtomicBool,
    /// okno ustawień się załadowało
    main_ready: AtomicBool,
    /// Glint właśnie się zaktualizował
    updated_pending: AtomicBool,
    /// powiadomienia, które przyszły, zanim okienko było gotowe
    pending: Mutex<Vec<Notice>>,
    dnd_item: Mutex<Option<CheckMenuItem<Wry>>>,
    tray_items: Mutex<Vec<MenuItem<Wry>>>,
    upd: Mutex<UpdStatus>,
    upd_manifest: Mutex<Option<updater::Manifest>>,
}

impl AppState {
    fn save(&self, db: &Db) {
        if let Ok(s) = serde_json::to_string_pretty(db) {
            write_atomic(&self.db_path, s.as_bytes());
        }
    }
    fn save_hist(&self, h: &[Notice]) {
        if let Ok(s) = serde_json::to_string(h) {
            write_atomic(&self.hist_path, s.as_bytes());
        }
    }
    fn sound_path(&self, db: &Db, id: &str) -> Option<PathBuf> {
        db.sounds.iter().find(|s| s.id == id).map(|s| self.sounds_dir.join(&s.file))
    }
    fn play(&self, path: PathBuf, volume: f32) {
        let _ = self.audio.lock().unwrap().send(audio::Play { path, volume });
    }
}

fn write_atomic(path: &Path, data: &[u8]) {
    let tmp = path.with_extension("tmp");
    if fs::write(&tmp, data).is_ok() {
        let _ = fs::rename(&tmp, path);
    }
}

fn load_json<T: serde::de::DeserializeOwned + Default>(path: &Path) -> T {
    fs::read_to_string(path).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default()
}

// ───────────────────────── powiadomienia ─────────────────────────

/// Czy teraz ma być cisza.
fn quiet_now(s: &Settings) -> bool {
    s.dnd || s.in_quiet_hours() || (s.dnd_fullscreen && fullscreen_busy())
}

#[cfg(windows)]
fn fullscreen_busy() -> bool {
    use windows::Win32::UI::Shell::{SHQueryUserNotificationState, QUNS_BUSY, QUNS_PRESENTATION_MODE, QUNS_RUNNING_D3D_FULL_SCREEN};
    match unsafe { SHQueryUserNotificationState() } {
        Ok(q) => q == QUNS_BUSY || q == QUNS_RUNNING_D3D_FULL_SCREEN || q == QUNS_PRESENTATION_MODE,
        Err(_) => false,
    }
}
#[cfg(not(windows))]
fn fullscreen_busy() -> bool {
    false
}

/// Nowe powiadomienie z Windowsa (albo testowe).
fn incoming(app: &AppHandle, mut n: Notice, logo: Option<Vec<u8>>, test: bool) {
    let st = app.state::<AppState>();
    let (show, sound, settings) = {
        let mut db = st.db.lock().unwrap();
        let s = db.settings.clone();
        let mut changed = false;
        let idx = match db.apps.iter().position(|a| a.aumid == n.aumid) {
            Some(i) => i,
            None => {
                db.apps.push(AppRule {
                    aumid: n.aumid.clone(),
                    name: n.app.clone(),
                    enabled: s.new_apps_on,
                    ..Default::default()
                });
                changed = true;
                db.apps.len() - 1
            }
        };
        {
            let r = &mut db.apps[idx];
            if let Some(bytes) = logo {
                r.logo = format!("data:image/png;base64,{}", base64::engine::general_purpose::STANDARD.encode(bytes));
                changed = true;
            }
            if !n.app.is_empty() && r.name != n.app && !test {
                r.name = n.app.clone();
            }
            if !test {
                r.last_seen = n.at;
                r.count += 1;
            }
            n.logo = if r.custom_logo.is_empty() { r.logo.clone() } else { r.custom_logo.clone() };
            n.color = if r.color.is_empty() { brand_color(&r.name, &r.aumid) } else { r.color.clone() };
        }
        let rule = db.apps[idx].clone();
        if test {
            // aplikacje testowe nie zostają na liście
            if changed && rule.count == 0 && rule.aumid.starts_with("glint.test.") {
                db.apps.remove(idx);
            }
        } else {
            st.save(&db);
        }
        let _ = changed;

        let show = test || (s.enabled && rule.enabled);
        let sound_id = if !s.sound || rule.sound == "none" {
            None
        } else if rule.sound.is_empty() {
            Some(s.default_sound.clone())
        } else {
            Some(rule.sound.clone())
        };
        let sound = sound_id.and_then(|id| st.sound_path(&db, &id)).map(|p| (p, s.volume));
        (show, sound, s)
    };
    let _ = app.emit_to("main", "apps-changed", ());
    if !show {
        return;
    }
    let quiet = !test && quiet_now(&settings);
    n.quiet = quiet;
    if settings.history && !test {
        let mut h = st.hist.lock().unwrap();
        h.insert(0, n.clone());
        h.truncate(settings.history_limit as usize);
        st.save_hist(&h);
        drop(h);
        let _ = app.emit_to("main", "history-changed", ());
    }
    if quiet {
        return;
    }
    if let Some((p, v)) = sound {
        st.play(p, v);
    }
    if st.toast_ready.load(Ordering::SeqCst) {
        let _ = app.emit_to("toast", "notice", n);
    } else {
        st.pending.lock().unwrap().push(n);
    }
}

fn make_toast_window(app: &AppHandle) {
    if app.get_webview_window("toast").is_some() {
        return;
    }
    let _ = WebviewWindowBuilder::new(app, "toast", WebviewUrl::App("toast.html".into()))
        .title("Glint")
        .inner_size(400.0, 120.0)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .resizable(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .focused(false)
        .focusable(false)
        .visible(false)
        .build();
}

/// Pokazuje okno bez zabierania fokusu (gra albo pisanie nie zostaje przerwane).
fn show_no_activate(w: &tauri::WebviewWindow) {
    #[cfg(windows)]
    {
        use windows::Win32::UI::WindowsAndMessaging::{ShowWindow, SW_SHOWNOACTIVATE};
        if let Ok(h) = w.hwnd() {
            unsafe {
                let _ = ShowWindow(h, SW_SHOWNOACTIVATE);
            }
            let _ = w.set_always_on_top(true);
            return;
        }
    }
    let _ = w.show();
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let was_visible = w.is_visible().unwrap_or(false);
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
        // otwarcie schowanego okna zaczyna się od wejścia Flint Studio (jak w Ferrnote)
        if !was_visible && app.state::<AppState>().main_ready.load(Ordering::SeqCst) {
            if let Some(p) = splash_payload(app, false) {
                let _ = app.emit_to("main", "splash", p);
            }
        }
    }
}

fn launch_app(aumid: &str) {
    if aumid.is_empty() || aumid.starts_with("glint.test.") {
        return;
    }
    #[cfg(windows)]
    {
        let _ = std::process::Command::new("explorer.exe").arg(format!("shell:AppsFolder\\{aumid}")).spawn();
    }
}

fn open_uri(uri: &str) {
    #[cfg(windows)]
    {
        let _ = std::process::Command::new("explorer.exe").arg(uri).spawn();
    }
    let _ = uri;
}

fn apply_autostart(on: bool) {
    #[cfg(windows)]
    {
        use winreg::enums::{HKEY_CURRENT_USER, KEY_SET_VALUE};
        use winreg::RegKey;
        let Ok(exe) = std::env::current_exe() else { return };
        if let Ok(k) = RegKey::predef(HKEY_CURRENT_USER).open_subkey_with_flags("Software\\Microsoft\\Windows\\CurrentVersion\\Run", KEY_SET_VALUE) {
            if on {
                let _ = k.set_value("Glint", &format!("\"{}\" --hidden", exe.display()));
            } else {
                let _ = k.delete_value("Glint");
            }
        }
    }
    let _ = on;
}

fn db_en(st: &State<'_, AppState>) -> bool {
    st.db.lock().unwrap().settings.en()
}

/// Tekst po polsku albo angielsku.
fn tr(en: bool, pl: &'static str, eng: &'static str) -> &'static str {
    if en {
        eng
    } else {
        pl
    }
}

fn lang_en(app: &AppHandle) -> bool {
    app.state::<AppState>().db.lock().unwrap().settings.en()
}

const TRAY_TEXT: [(&str, &str); 3] = [("Otwórz Glint", "Open Glint"), ("Pokaż testowe powiadomienie", "Show a test notification"), ("Zakończ", "Quit")];

fn sync_tray(app: &AppHandle, dnd: bool) {
    let en = lang_en(app);
    let st = app.state::<AppState>();
    if let Some(i) = st.dnd_item.lock().unwrap().as_ref() {
        let _ = i.set_checked(dnd);
        let _ = i.set_text(tr(en, "Nie przeszkadzać", "Do not disturb"));
    }
    for (item, (pl, eng)) in st.tray_items.lock().unwrap().iter().zip(TRAY_TEXT) {
        let _ = item.set_text(tr(en, pl, eng));
    }
    if let Some(t) = app.tray_by_id("glint-tray") {
        let tip = if dnd { tr(en, "Glint – nie przeszkadzać", "Glint – do not disturb") } else { "Glint · Flint Studio" };
        let _ = t.set_tooltip(Some(tip));
    }
}

// ───────────────────────── aktualizacje ─────────────────────────

#[derive(Serialize, Clone, Default)]
struct UpdStatus {
    /// idle | checking | latest | available | downloading | restarting | error
    stage: String,
    version: String,
    notes: String,
    progress: f64,
    error: String,
    checked_at: i64,
}

fn set_upd(app: &AppHandle, f: impl FnOnce(&mut UpdStatus)) {
    let st = app.state::<AppState>();
    let snap = {
        let mut u = st.upd.lock().unwrap();
        f(&mut u);
        u.clone()
    };
    let _ = app.emit_to("main", "update", snap);
}

/// Sprawdza GitHuba; przy `auto` sam instaluje, jeśli tak ustawiono.
fn run_update_check(app: &AppHandle, auto: bool) {
    {
        let st = app.state::<AppState>();
        let u = st.upd.lock().unwrap();
        if u.stage == "checking" || u.stage == "downloading" || u.stage == "restarting" {
            return;
        }
    }
    set_upd(app, |u| {
        u.stage = "checking".into();
        u.error.clear();
    });
    match updater::check(VERSION, lang_en(app)) {
        Ok(Some(m)) => {
            let st = app.state::<AppState>();
            *st.upd_manifest.lock().unwrap() = Some(m.clone());
            set_upd(app, |u| {
                u.stage = "available".into();
                u.version = m.version.clone();
                u.notes = m.notes.clone();
                u.checked_at = now_ms();
            });
            let auto_on = st.db.lock().unwrap().settings.auto_update;
            if auto && auto_on {
                run_update_install(app);
            }
        }
        Ok(None) => set_upd(app, |u| {
            u.stage = "latest".into();
            u.checked_at = now_ms();
        }),
        Err(e) => set_upd(app, |u| {
            u.stage = "error".into();
            u.error = e;
            u.checked_at = now_ms();
        }),
    }
}

fn run_update_install(app: &AppHandle) {
    let m = app.state::<AppState>().upd_manifest.lock().unwrap().clone();
    let Some(m) = m else { return };
    set_upd(app, |u| {
        u.stage = "downloading".into();
        u.progress = 0.0;
    });
    let a = app.clone();
    match updater::install(&m, lang_en(app), move |p| set_upd(&a, |u| u.progress = p)) {
        Ok(()) => {
            set_upd(app, |u| u.stage = "restarting".into());
            let visible = app.get_webview_window("main").and_then(|w| w.is_visible().ok()).unwrap_or(false);
            std::thread::sleep(Duration::from_millis(700));
            updater::relaunch(visible);
            app.exit(0);
        }
        Err(e) => set_upd(app, |u| {
            u.stage = "error".into();
            u.error = e;
        }),
    }
}

/// Co 6 godzin (pierwszy raz chwilę po starcie).
fn update_worker(app: AppHandle) {
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(20));
        loop {
            run_update_check(&app, true);
            std::thread::sleep(Duration::from_secs(6 * 3600));
        }
    });
}

#[tauri::command]
fn update_status(st: State<'_, AppState>) -> UpdStatus {
    st.upd.lock().unwrap().clone()
}

#[tauri::command]
fn update_check(app: AppHandle) {
    std::thread::spawn(move || run_update_check(&app, false));
}

#[tauri::command]
fn update_install(app: AppHandle) {
    std::thread::spawn(move || run_update_install(&app));
}

// ───────────────────────── wejście Flint Studio ─────────────────────────

#[derive(Serialize, Clone)]
struct Splash {
    version: &'static str,
    updated: bool,
}

/// Dane wejścia Flint Studio przy otwieraniu okna (z dźwiękiem). `force` – podgląd z ustawień.
fn splash_payload(app: &AppHandle, force: bool) -> Option<Splash> {
    let st = app.state::<AppState>();
    let s = st.db.lock().unwrap().settings.clone();
    if !force && !s.splash {
        return None;
    }
    let updated = !force && st.updated_pending.swap(false, Ordering::SeqCst);
    if s.sound {
        st.play(st.intro_sound.clone(), s.volume);
    }
    Some(Splash { version: VERSION, updated })
}

/// Okno ustawień się załadowało – jeśli jest widoczne, zaczyna od wejścia.
#[tauri::command]
fn splash_on_load(app: AppHandle, window: tauri::WebviewWindow) -> Option<Splash> {
    app.state::<AppState>().main_ready.store(true, Ordering::SeqCst);
    if window.is_visible().unwrap_or(false) {
        splash_payload(&app, false)
    } else {
        None
    }
}

#[tauri::command]
fn preview_splash(app: AppHandle) -> Option<Splash> {
    splash_payload(&app, true)
}

// ───────────────────────── przykładowe powiadomienia ─────────────────────────

const SAMPLES: &[(&str, &str, &str, &str)] = &[
    ("glint.test.whatsapp", "WhatsApp", "Ania", "Idziemy jutro na łyżwy? ⛸️ Weź rękawiczki!"),
    ("glint.test.discord", "Discord", "Kuba · #ogólny", "ktoś gra dzisiaj wieczorem? robię lobby o 20"),
    ("glint.test.messenger", "Messenger", "Mama", "Pamiętaj o kurtce, jest zimno 🧣"),
    ("glint.test.spotify", "Spotify", "Teraz odtwarzane", "Nowa playlista na zimowy wieczór"),
    ("glint.test.teams", "Teams", "Pani Kowalska", "Przypominam o projekcie na piątek"),
];

const SAMPLES_EN: &[(&str, &str, &str, &str)] = &[
    ("glint.test.whatsapp", "WhatsApp", "Ania", "Ice skating tomorrow? ⛸️ Bring gloves!"),
    ("glint.test.discord", "Discord", "Kuba · #general", "anyone playing tonight? lobby at 8"),
    ("glint.test.messenger", "Messenger", "Mum", "Don't forget your jacket, it's cold 🧣"),
    ("glint.test.spotify", "Spotify", "Now playing", "A new playlist for a winter evening"),
    ("glint.test.teams", "Teams", "Mrs Kowalska", "A reminder about Friday's project"),
];

fn sample(i: usize, en: bool) -> Notice {
    let list = if en { SAMPLES_EN } else { SAMPLES };
    let (aumid, app, title, body) = list[i % list.len()];
    let at = now_ms();
    Notice {
        key: format!("test-{at}-{i}"),
        wid: 0,
        aumid: aumid.into(),
        app: app.into(),
        title: title.into(),
        body: body.into(),
        at,
        ..Default::default()
    }
}

// ───────────────────────── komendy ─────────────────────────

#[derive(Serialize)]
struct StateOut {
    settings: Settings,
    apps: Vec<AppRule>,
    sounds: Vec<Sound>,
    access: String,
    version: &'static str,
}

#[tauri::command]
fn get_state(st: State<'_, AppState>) -> StateOut {
    let db = st.db.lock().unwrap();
    let mut apps: Vec<AppRule> = db.apps.iter().filter(|a| !a.aumid.starts_with("glint.test.")).cloned().collect();
    for a in apps.iter_mut() {
        if a.color.is_empty() {
            a.color = brand_color(&a.name, &a.aumid);
        }
    }
    apps.sort_by(|a, b| b.last_seen.cmp(&a.last_seen));
    StateOut {
        settings: db.settings.clone(),
        apps,
        sounds: db.sounds.clone(),
        access: st.access.lock().unwrap().clone(),
        version: VERSION,
    }
}

#[tauri::command]
fn save_settings(app: AppHandle, st: State<'_, AppState>, mut settings: Settings) -> Settings {
    settings.clamp();
    let mut db = st.db.lock().unwrap();
    let autostart_changed = db.settings.autostart != settings.autostart;
    db.settings = settings.clone();
    st.save(&db);
    drop(db);
    if autostart_changed {
        apply_autostart(settings.autostart);
    }
    sync_tray(&app, settings.dnd);
    let _ = app.emit("settings-changed", settings.clone());
    settings
}

#[tauri::command]
fn save_app(app: AppHandle, st: State<'_, AppState>, aumid: String, enabled: bool, sound: String, color: String) {
    let mut db = st.db.lock().unwrap();
    if let Some(r) = db.apps.iter_mut().find(|a| a.aumid == aumid) {
        r.enabled = enabled;
        r.sound = sound;
        // kolor równy domyślnemu nie jest zapisywany – zostaje „automatyczny”
        r.color = if color == brand_color(&r.name, &r.aumid) { String::new() } else { color };
    }
    st.save(&db);
    drop(db);
    let _ = app.emit_to("main", "apps-changed", ());
}

/// Własna ikona aplikacji (data:image/png;base64,… przygotowana w oknie ustawień); pusta = przywróć oryginalną.
#[tauri::command]
fn set_app_icon(app: AppHandle, st: State<'_, AppState>, aumid: String, data: String) -> Result<(), String> {
    if !data.is_empty() && (!data.starts_with("data:image/") || data.len() > 400_000) {
        return Err(tr(db_en(&st), "Ten obraz się nie nadaje – wybierz PNG, JPG, WEBP, GIF albo SVG", "This image won't work – pick a PNG, JPG, WEBP, GIF or SVG").into());
    }
    let mut db = st.db.lock().unwrap();
    let r_en = db.settings.en();
    let Some(r) = db.apps.iter_mut().find(|a| a.aumid == aumid) else {
        return Err(tr(r_en, "Nie znaleziono aplikacji", "App not found").into());
    };
    r.custom_logo = data;
    st.save(&db);
    drop(db);
    let _ = app.emit_to("main", "apps-changed", ());
    Ok(())
}

#[tauri::command]
fn forget_app(app: AppHandle, st: State<'_, AppState>, aumid: String) {
    let mut db = st.db.lock().unwrap();
    db.apps.retain(|a| a.aumid != aumid);
    st.save(&db);
    drop(db);
    let _ = app.emit_to("main", "apps-changed", ());
}

#[tauri::command]
fn history(st: State<'_, AppState>) -> Vec<Notice> {
    st.hist.lock().unwrap().clone()
}

#[tauri::command]
fn clear_history(app: AppHandle, st: State<'_, AppState>) {
    let mut h = st.hist.lock().unwrap();
    h.clear();
    st.save_hist(&h);
    drop(h);
    let _ = app.emit_to("main", "history-changed", ());
}

#[tauri::command]
fn delete_history(app: AppHandle, st: State<'_, AppState>, key: String) {
    let mut h = st.hist.lock().unwrap();
    h.retain(|n| n.key != key);
    st.save_hist(&h);
    drop(h);
    let _ = app.emit_to("main", "history-changed", ());
}

/// Testowe powiadomienia: jedno albo kilka naraz (żeby zobaczyć paczkę).
#[tauri::command]
fn test_notice(app: AppHandle, count: Option<u32>) {
    let count = count.unwrap_or(1).clamp(1, 5) as usize;
    let start = (now_ms() / 1000) as usize;
    std::thread::spawn(move || {
        let en = lang_en(&app);
        for i in 0..count {
            incoming(&app, sample(start + i, en), None, true);
            std::thread::sleep(Duration::from_millis(if count > 1 { 450 } else { 0 }));
        }
    });
}

#[tauri::command]
fn preview_sound(st: State<'_, AppState>, id: String) {
    let db = st.db.lock().unwrap();
    let vol = db.settings.volume.max(0.2);
    if let Some(p) = st.sound_path(&db, &id) {
        drop(db);
        st.play(p, vol);
    }
}

#[tauri::command]
async fn import_sound(app: AppHandle) -> Result<Option<Sound>, String> {
    let en = lang_en(&app);
    let picked = app
        .dialog()
        .file()
        .set_title(tr(en, "Wybierz dźwięk powiadomienia", "Choose a notification sound"))
        .add_filter(tr(en, "Dźwięk", "Sound"), &["wav", "mp3", "ogg", "flac"])
        .blocking_pick_file();
    let Some(fp) = picked else { return Ok(None) };
    let src = fp.into_path().map_err(|e| e.to_string())?;
    let st = app.state::<AppState>();
    let ext = src.extension().and_then(|e| e.to_str()).unwrap_or("wav").to_lowercase();
    let name = src.file_stem().and_then(|s| s.to_str()).unwrap_or("Mój dźwięk").to_string();
    let id = format!("u{}", now_ms());
    let file = format!("{id}.{ext}");
    fs::copy(&src, st.sounds_dir.join(&file)).map_err(|e| format!("{}: {e}", tr(en, "Nie udało się skopiować pliku", "Couldn't copy the file")))?;
    let snd = Sound { id, name, file, builtin: false };
    let mut db = st.db.lock().unwrap();
    db.sounds.push(snd.clone());
    st.save(&db);
    Ok(Some(snd))
}

#[tauri::command]
fn delete_sound(st: State<'_, AppState>, id: String) {
    let mut db = st.db.lock().unwrap();
    if let Some(pos) = db.sounds.iter().position(|s| s.id == id && !s.builtin) {
        let s = db.sounds.remove(pos);
        let _ = fs::remove_file(st.sounds_dir.join(&s.file));
        for a in db.apps.iter_mut() {
            if a.sound == id {
                a.sound.clear();
            }
        }
        if db.settings.default_sound == id {
            db.settings.default_sound = "glint".into();
        }
        st.save(&db);
    }
}

/// Kliknięcie powiadomienia: otwórz aplikację i (opcjonalnie) usuń je z Centrum powiadomień.
#[tauri::command]
fn open_notice(st: State<'_, AppState>, aumid: String, wid: u32) {
    launch_app(&aumid);
    let remove = st.db.lock().unwrap().settings.remove_on_click;
    if remove && wid != 0 {
        #[cfg(windows)]
        std::thread::spawn(move || listener::remove(wid));
    }
}

#[derive(Serialize)]
struct Hello {
    settings: Settings,
    pending: Vec<Notice>,
}

#[tauri::command]
fn toast_hello(st: State<'_, AppState>) -> Hello {
    st.toast_ready.store(true, Ordering::SeqCst);
    Hello {
        settings: st.db.lock().unwrap().settings.clone(),
        pending: std::mem::take(&mut *st.pending.lock().unwrap()),
    }
}

/// Okienko mówi, ile miejsca potrzebuje; Glint ustawia je w wybranym rogu ekranu.
#[tauri::command]
fn toast_layout(app: AppHandle, st: State<'_, AppState>, w: f64, h: f64) {
    let Some(win) = app.get_webview_window("toast") else { return };
    if h < 1.0 || w < 1.0 {
        let _ = win.hide();
        return;
    }
    let corner = st.db.lock().unwrap().settings.corner.clone();
    let mon = app.primary_monitor().ok().flatten().or_else(|| win.current_monitor().ok().flatten());
    let Some(mon) = mon else { return };
    let sf = mon.scale_factor();
    let wa = mon.work_area();
    let (pw, ph) = ((w * sf).round() as i32, (h * sf).round() as i32);
    let gap = (6.0 * sf).round() as i32;
    let (ax, ay) = (wa.position.x, wa.position.y);
    let (aw, ah) = (wa.size.width as i32, wa.size.height as i32);
    let x = if corner.ends_with('r') { ax + aw - pw - gap } else { ax + gap };
    let y = if corner.starts_with('b') { ay + ah - ph - gap } else { ay + gap };
    let _ = win.set_size(PhysicalSize::new(pw.max(1) as u32, ph.max(1) as u32));
    let _ = win.set_position(PhysicalPosition::new(x, y));
    if !win.is_visible().unwrap_or(false) {
        show_no_activate(&win);
    }
}

#[tauri::command]
fn open_windows_settings(which: String) {
    let uri = match which.as_str() {
        "privacy" => "ms-settings:privacy-notifications",
        _ => "ms-settings:notifications",
    };
    open_uri(uri);
}

/// Otwiera stronę w przeglądarce – tylko strony Flint Studio na GitHubie.
#[tauri::command]
fn open_url(url: String) {
    if url.starts_with("https://github.com/Ignacy3000") {
        open_uri(&url);
    }
}

#[tauri::command]
fn win_minimize(window: tauri::WebviewWindow) {
    let _ = window.minimize();
}

#[tauri::command]
fn win_close(window: tauri::WebviewWindow) {
    let _ = window.hide();
}

#[tauri::command]
fn quit_app(app: AppHandle) {
    app.exit(0);
}

// ───────────────────────── start ─────────────────────────

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main(app)))
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let handle = app.handle().clone();
            let dir = app.path().app_data_dir()?;
            let sounds_dir = dir.join("sounds");
            fs::create_dir_all(&sounds_dir)?;
            let db_path = dir.join("glint.json");
            let hist_path = dir.join("historia.json");
            let first_run = !db_path.exists();
            let mut db: Db = load_json(&db_path);
            db.settings.clamp();
            for (id, name, bytes) in BUILTIN_SOUNDS {
                let file = format!("{id}.wav");
                let p = sounds_dir.join(&file);
                if !p.exists() {
                    fs::write(&p, bytes)?;
                }
                if !db.sounds.iter().any(|s| s.id == *id) {
                    db.sounds.push(Sound { id: id.to_string(), name: name.to_string(), file, builtin: true });
                }
            }
            db.sounds.sort_by_key(|s| !s.builtin);
            let intro_sound = sounds_dir.join("_flint-studio.wav");
            fs::write(&intro_sound, include_bytes!("../sounds/flint.wav"))?;
            db.apps.retain(|a| !a.aumid.starts_with("glint.test."));
            let hist: Vec<Notice> = load_json(&hist_path);
            let dnd = db.settings.dnd;
            let autostart = db.settings.autostart;

            let state = AppState {
                db: Mutex::new(db),
                db_path,
                hist: Mutex::new(hist),
                hist_path,
                sounds_dir,
                intro_sound,
                audio: Mutex::new(audio::spawn()),
                access: Mutex::new(if cfg!(windows) { "unspecified".into() } else { "error: Glint działa tylko na Windowsie".into() }),
                toast_ready: AtomicBool::new(false),
                main_ready: AtomicBool::new(false),
                updated_pending: AtomicBool::new(false),
                pending: Mutex::new(Vec::new()),
                dnd_item: Mutex::new(None),
                tray_items: Mutex::new(Vec::new()),
                upd: Mutex::new(UpdStatus { stage: "idle".into(), ..Default::default() }),
                upd_manifest: Mutex::new(None),
            };
            {
                let db = state.db.lock().unwrap();
                state.save(&db);
            }
            app.manage(state);
            if first_run || autostart {
                apply_autostart(autostart);
            }

            // zasobnik
            let en = app.state::<AppState>().db.lock().unwrap().settings.en();
            let open_i = MenuItem::with_id(app, "open", tr(en, TRAY_TEXT[0].0, TRAY_TEXT[0].1), true, None::<&str>)?;
            let test_i = MenuItem::with_id(app, "test", tr(en, TRAY_TEXT[1].0, TRAY_TEXT[1].1), true, None::<&str>)?;
            let dnd_i = CheckMenuItem::with_id(app, "dnd", tr(en, "Nie przeszkadzać", "Do not disturb"), true, dnd, None::<&str>)?;
            let sep = PredefinedMenuItem::separator(app)?;
            let quit_i = MenuItem::with_id(app, "quit", tr(en, TRAY_TEXT[2].0, TRAY_TEXT[2].1), true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_i, &test_i, &dnd_i, &sep, &quit_i])?;
            *app.state::<AppState>().dnd_item.lock().unwrap() = Some(dnd_i);
            *app.state::<AppState>().tray_items.lock().unwrap() = vec![open_i.clone(), test_i.clone(), quit_i.clone()];
            TrayIconBuilder::with_id("glint-tray")
                .icon(tauri::image::Image::from_bytes(include_bytes!("../icons/tray.png"))?)
                .tooltip(if dnd { tr(en, "Glint – nie przeszkadzać", "Glint – do not disturb") } else { "Glint · Flint Studio" })
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, ev| match ev.id().as_ref() {
                    "open" => show_main(app),
                    "test" => test_notice(app.clone(), Some(1)),
                    "dnd" => {
                        let st = app.state::<AppState>();
                        let s = {
                            let mut db = st.db.lock().unwrap();
                            db.settings.dnd = !db.settings.dnd;
                            st.save(&db);
                            db.settings.clone()
                        };
                        sync_tray(app, s.dnd);
                        let _ = app.emit("settings-changed", s);
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, ev| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = ev {
                        show_main(tray.app_handle());
                    }
                })
                .build(app)?;

            make_toast_window(&handle);

            #[cfg(windows)]
            {
                let h_status = handle.clone();
                let h_logo = handle.clone();
                let h_new = handle.clone();
                listener::spawn(
                    move |s| {
                        *h_status.state::<AppState>().access.lock().unwrap() = s.clone();
                        let _ = h_status.emit_to("main", "access", s);
                    },
                    move |aumid| {
                        let st = h_logo.state::<AppState>();
                        let db = st.db.lock().unwrap();
                        db.apps.iter().find(|a| a.aumid == aumid).map_or(true, |a| a.logo.is_empty())
                    },
                    move |raw| {
                        let n = Notice {
                            key: format!("{}-{}", raw.wid, raw.at),
                            wid: raw.wid,
                            aumid: raw.aumid,
                            app: raw.app,
                            title: raw.title,
                            body: raw.body,
                            at: raw.at,
                            ..Default::default()
                        };
                        incoming(&h_new, n, raw.logo, false);
                    },
                );
            }

            updater::cleanup();
            update_worker(handle.clone());

            if std::env::args().any(|a| a == "--updated") {
                // „Zaktualizowano do …” pokaże się przy najbliższym otwarciu okna
                app.state::<AppState>().updated_pending.store(true, Ordering::SeqCst);
            }

            let start_hidden = std::env::args().any(|a| a == "--hidden");
            if !start_hidden || first_run {
                show_main(&handle);
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                // zamknięcie okna = schowanie do zasobnika; Glint działa dalej
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_state,
            save_settings,
            save_app,
            forget_app,
            set_app_icon,
            history,
            clear_history,
            delete_history,
            test_notice,
            preview_sound,
            import_sound,
            delete_sound,
            open_notice,
            toast_hello,
            toast_layout,
            open_windows_settings,
            open_url,
            preview_splash,
            splash_on_load,
            update_status,
            update_check,
            update_install,
            win_minimize,
            win_close,
            quit_app,
        ])
        .build(tauri::generate_context!())
        .expect("błąd uruchamiania Glint")
        .run(|_app, event| {
            if let tauri::RunEvent::ExitRequested { code: None, api, .. } = event {
                api.prevent_exit();
            }
        });
}
