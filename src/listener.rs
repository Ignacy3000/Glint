//! Nasłuch powiadomień Windowsa (UserNotificationListener).
//!
//! Glint co chwilę pobiera listę powiadomień z Centrum powiadomień i wyłapuje nowe.
//! Zdarzenie NotificationChanged działa tylko w aplikacjach UWP, więc zwykły program
//! musi pytać sam – raz na ~0,7 s, co praktycznie nie obciąża komputera.

use std::collections::HashSet;
use std::thread;
use std::time::Duration;

use windows::core::{Interface, HSTRING};
use windows::Foundation::Size;
use windows::Storage::Streams::{DataReader, IInputStream};
use windows::UI::Notifications::Management::{UserNotificationListener, UserNotificationListenerAccessStatus};
use windows::UI::Notifications::{KnownNotificationBindings, NotificationKinds, UserNotification};
use windows::Win32::System::WinRT::{RoInitialize, RO_INIT_MULTITHREADED};

/// Surowe powiadomienie odczytane z Windowsa.
pub struct Raw {
    pub wid: u32,
    pub aumid: String,
    pub app: String,
    pub title: String,
    pub body: String,
    pub at: i64,
    pub logo: Option<Vec<u8>>,
}

fn init_winrt() {
    // Wątek może być już zainicjalizowany (np. jako STA) – wtedy błąd jest nieszkodliwy.
    unsafe {
        let _ = RoInitialize(RO_INIT_MULTITHREADED);
    }
}

fn status_name(s: UserNotificationListenerAccessStatus) -> &'static str {
    if s == UserNotificationListenerAccessStatus::Allowed {
        "allowed"
    } else if s == UserNotificationListenerAccessStatus::Denied {
        "denied"
    } else {
        "unspecified"
    }
}

/// Uruchamia wątek nasłuchu.
/// `on_status` dostaje stan dostępu ("allowed", "denied", "unspecified" albo "error: …"),
/// `want_logo` mówi, czy dla danej aplikacji trzeba jeszcze pobrać ikonę,
/// `on_new` dostaje każde nowe powiadomienie.
pub fn spawn<S, L, N>(on_status: S, want_logo: L, on_new: N)
where
    S: Fn(String) + Send + 'static,
    L: Fn(&str) -> bool + Send + 'static,
    N: Fn(Raw) + Send + 'static,
{
    thread::Builder::new()
        .name("glint-listener".into())
        .spawn(move || {
            init_winrt();
            let listener = loop {
                match UserNotificationListener::Current() {
                    Ok(l) => break l,
                    Err(e) => {
                        on_status(format!("error: {}", e.message()));
                        thread::sleep(Duration::from_secs(10));
                    }
                }
            };

            // 1. dostęp
            let mut last = String::new();
            loop {
                let mut st = listener.GetAccessStatus().map(status_name).unwrap_or("unspecified").to_string();
                if st == "unspecified" {
                    st = match listener.RequestAccessAsync().and_then(|op| op.join()) {
                        Ok(s) => status_name(s).to_string(),
                        Err(e) => format!("error: {}", e.message()),
                    };
                }
                if st != last {
                    on_status(st.clone());
                    last = st.clone();
                }
                if st == "allowed" {
                    break;
                }
                // użytkownik może włączyć dostęp w Ustawieniach – sprawdzamy co chwilę
                thread::sleep(Duration::from_secs(3));
            }

            // 2. powiadomienia, które już są w Centrum, nie są nowe
            let mut seen: HashSet<u32> = HashSet::new();
            if let Ok(list) = listener.GetNotificationsAsync(NotificationKinds::Toast).and_then(|op| op.join()) {
                for i in 0..list.Size().unwrap_or(0) {
                    if let Ok(id) = list.GetAt(i).and_then(|n| n.Id()) {
                        seen.insert(id);
                    }
                }
            }

            // 3. pętla
            let mut errors = 0u32;
            loop {
                thread::sleep(Duration::from_millis(700));
                let list = match listener.GetNotificationsAsync(NotificationKinds::Toast).and_then(|op| op.join()) {
                    Ok(l) => {
                        if errors > 0 {
                            errors = 0;
                            on_status("allowed".into());
                        }
                        l
                    }
                    Err(e) => {
                        errors += 1;
                        if errors == 5 {
                            on_status(format!("error: {}", e.message()));
                        }
                        // dostęp mógł zostać cofnięty
                        if let Ok(s) = listener.GetAccessStatus() {
                            if s != UserNotificationListenerAccessStatus::Allowed {
                                on_status(status_name(s).into());
                            }
                        }
                        thread::sleep(Duration::from_secs(2));
                        continue;
                    }
                };
                let mut now_ids = HashSet::new();
                let mut fresh = Vec::new();
                for i in 0..list.Size().unwrap_or(0) {
                    let Ok(n) = list.GetAt(i) else { continue };
                    let Ok(id) = n.Id() else { continue };
                    now_ids.insert(id);
                    if !seen.contains(&id) {
                        fresh.push(n);
                    }
                }
                seen = now_ids;
                // od najstarszego, żeby kolejność w okienku była naturalna
                fresh.sort_by_key(|n| n.CreationTime().map(|t| t.UniversalTime).unwrap_or(0));
                for n in fresh {
                    if let Some(raw) = read(&n, &want_logo) {
                        on_new(raw);
                    }
                }
            }
        })
        .expect("wątek nasłuchu");
}

fn read<L: Fn(&str) -> bool>(n: &UserNotification, want_logo: &L) -> Option<Raw> {
    let wid = n.Id().ok()?;
    let info = n.AppInfo().ok();
    let aumid = info.as_ref().and_then(|i| i.AppUserModelId().ok()).map(|s| s.to_string()).unwrap_or_default();
    let app = info
        .as_ref()
        .and_then(|i| i.DisplayInfo().ok())
        .and_then(|d| d.DisplayName().ok())
        .map(|s| s.to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| fallback_name(&aumid));

    let mut texts: Vec<String> = Vec::new();
    if let Ok(binding) = n
        .Notification()
        .and_then(|x| x.Visual())
        .and_then(|v| v.GetBinding(&KnownNotificationBindings::ToastGeneric().unwrap_or_else(|_| HSTRING::from("ToastGeneric"))))
    {
        if let Ok(els) = binding.GetTextElements() {
            for i in 0..els.Size().unwrap_or(0) {
                if let Ok(t) = els.GetAt(i).and_then(|e| e.Text()) {
                    let t = t.to_string();
                    if !t.trim().is_empty() {
                        texts.push(t);
                    }
                }
            }
        }
    }
    let title = if texts.is_empty() { app.clone() } else { texts.remove(0) };
    let body = texts.join("\n");

    // DateTime: setki nanosekund od 1601 → ms od 1970
    let at = n
        .CreationTime()
        .map(|t| (t.UniversalTime - 116_444_736_000_000_000) / 10_000)
        .unwrap_or_else(|_| crate::model::now_ms());

    let logo = if want_logo(&aumid) { info.as_ref().and_then(|i| read_logo(i).ok()) } else { None };

    Some(Raw { wid, aumid, app, title, body, at, logo })
}

fn read_logo(info: &windows::ApplicationModel::AppInfo) -> windows::core::Result<Vec<u8>> {
    let stream = info.DisplayInfo()?.GetLogo(Size { Width: 64.0, Height: 64.0 })?.OpenReadAsync()?.join()?;
    let size = stream.Size()? as u32;
    if size == 0 || size > 2_000_000 {
        return Err(windows::core::Error::from_hresult(windows::core::HRESULT(-1)));
    }
    let input: IInputStream = stream.cast()?;
    let reader = DataReader::CreateDataReader(&input)?;
    let got = reader.LoadAsync(size)?.join()?;
    let mut buf = vec![0u8; got as usize];
    reader.ReadBytes(&mut buf)?;
    Ok(buf)
}

/// Nazwa z AUMID, gdy Windows nie poda ładnej (np. "com.squirrel.Discord.Discord" → "Discord").
fn fallback_name(aumid: &str) -> String {
    let base = aumid.split('!').next().unwrap_or(aumid);
    let base = base.split('_').next().unwrap_or(base);
    let last = base.rsplit(['.', '\\']).find(|p| !p.is_empty() && !p.eq_ignore_ascii_case("exe")).unwrap_or(base);
    if last.is_empty() {
        "Aplikacja".into()
    } else {
        last.to_string()
    }
}

/// Usuwa powiadomienie z Centrum powiadomień.
pub fn remove(wid: u32) {
    if wid == 0 {
        return;
    }
    init_winrt();
    if let Ok(l) = UserNotificationListener::Current() {
        let _ = l.RemoveNotification(wid);
    }
}
