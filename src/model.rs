//! Dane Glint: ustawienia, reguły dla aplikacji, dźwięki i historia.

use chrono::{Local, NaiveTime, Timelike};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(default)]
pub struct Settings {
    /// główny włącznik – gdy wyłączony, Glint niczego nie pokazuje
    pub enabled: bool,
    /// motyw kolorów (nazwy jak w Ferrnote: ferrnote, ocean, las…)
    pub theme: String,
    /// "theme" – kolor motywu, "app" – akcent w kolorze aplikacji
    pub accent: String,
    /// róg ekranu: br, tr, bl, tl
    pub corner: String,
    /// ile sekund widać powiadomienie
    pub duration: u32,
    /// rozmiar: s, m, l
    pub size: String,
    /// krycie szkła 0.55–1
    pub opacity: f32,
    /// od ilu powiadomień łączyć je w paczkę
    pub group_from: u32,
    /// nowo wykryte aplikacje są od razu włączone
    pub new_apps_on: bool,
    /// po kliknięciu usuń powiadomienie z Centrum powiadomień Windowsa
    pub remove_on_click: bool,
    /// ukryj treść (pokazuj tylko nazwę aplikacji i nadawcę)
    pub hide_body: bool,
    pub sound: bool,
    pub volume: f32,
    pub default_sound: String,
    /// ręczne „Nie przeszkadzać”
    pub dnd: bool,
    pub dnd_schedule: bool,
    pub dnd_from: String,
    pub dnd_to: String,
    /// cisza, gdy gra albo film jest na pełnym ekranie
    pub dnd_fullscreen: bool,
    pub history: bool,
    pub history_limit: u32,
    pub autostart: bool,
    pub reduce_motion: bool,
    /// same instaluj aktualizacje z GitHuba
    pub auto_update: bool,
    /// język: "pl" albo "en" (pusty – wybierze okno ustawień według systemu)
    pub lang: String,
    /// wejście Flint Studio przy starcie i po aktualizacji
    pub splash: bool,
    /// dźwięki interfejsu (najechanie, kliknięcie, przełączniki) – jak w Ferrnote
    pub ui_sounds: bool,
    pub ui_volume: f32,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            enabled: true,
            theme: "ferrnote".into(),
            accent: "app".into(),
            corner: "br".into(),
            duration: 6,
            size: "m".into(),
            opacity: 0.78,
            group_from: 2,
            new_apps_on: true,
            remove_on_click: true,
            hide_body: false,
            sound: true,
            volume: 0.6,
            default_sound: "glint".into(),
            dnd: false,
            dnd_schedule: false,
            dnd_from: "22:00".into(),
            dnd_to: "07:00".into(),
            dnd_fullscreen: true,
            history: true,
            history_limit: 300,
            autostart: true,
            reduce_motion: false,
            auto_update: true,
            lang: String::new(),
            splash: true,
            ui_sounds: true,
            ui_volume: 0.4,
        }
    }
}

impl Settings {
    pub fn clamp(&mut self) {
        self.duration = self.duration.clamp(2, 60);
        self.opacity = self.opacity.clamp(0.45, 1.0);
        self.volume = self.volume.clamp(0.0, 1.0);
        self.ui_volume = self.ui_volume.clamp(0.0, 1.0);
        self.group_from = self.group_from.clamp(2, 6);
        self.history_limit = self.history_limit.clamp(20, 2000);
        if !["br", "tr", "bl", "tl"].contains(&self.corner.as_str()) {
            self.corner = "br".into();
        }
        if !["pl", "en", ""].contains(&self.lang.as_str()) {
            self.lang = String::new();
        }
        if !["s", "m", "l"].contains(&self.size.as_str()) {
            self.size = "m".into();
        }
    }

    pub fn en(&self) -> bool {
        self.lang == "en"
    }

    /// Czy teraz obowiązuje cisza z harmonogramu.
    pub fn in_quiet_hours(&self) -> bool {
        if !self.dnd_schedule {
            return false;
        }
        let (Ok(from), Ok(to)) = (NaiveTime::parse_from_str(&self.dnd_from, "%H:%M"), NaiveTime::parse_from_str(&self.dnd_to, "%H:%M")) else {
            return false;
        };
        let now = Local::now().time();
        let now = NaiveTime::from_hms_opt(now.hour(), now.minute(), 0).unwrap_or(now);
        if from <= to {
            now >= from && now < to
        } else {
            // przez północ, np. 22:00–07:00
            now >= from || now < to
        }
    }
}

/// Ustawienia jednej aplikacji (WhatsApp, Discord…), rozpoznawanej po AUMID.
#[derive(Serialize, Deserialize, Clone, Debug, Default)]
#[serde(default)]
pub struct AppRule {
    pub aumid: String,
    pub name: String,
    pub enabled: bool,
    /// "" – dźwięk domyślny, "none" – bez dźwięku, albo id dźwięku
    pub sound: String,
    /// kolor akcentu (#rrggbb); pusty – dobrany automatycznie
    pub color: String,
    /// ikona aplikacji jako data:image/png;base64,…
    pub logo: String,
    /// własna ikona przesłana przez użytkownika (ma pierwszeństwo przed `logo`)
    pub custom_logo: String,
    /// ostatnie powiadomienie (ms od 1970)
    pub last_seen: i64,
    pub count: u64,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Sound {
    pub id: String,
    pub name: String,
    pub file: String,
    pub builtin: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
#[serde(default)]
pub struct Db {
    pub settings: Settings,
    pub apps: Vec<AppRule>,
    pub sounds: Vec<Sound>,
}

/// Powiadomienie tak, jak trafia do okienka i do historii.
#[derive(Serialize, Deserialize, Clone, Debug, Default)]
#[serde(default)]
pub struct Notice {
    /// unikalny klucz (id z Windowsa + czas)
    pub key: String,
    /// id powiadomienia w Windowsie (0 dla testowych)
    pub wid: u32,
    pub aumid: String,
    pub app: String,
    pub title: String,
    pub body: String,
    pub logo: String,
    pub color: String,
    pub at: i64,
    /// przyszło podczas „Nie przeszkadzać”
    pub quiet: bool,
}

/// Domyślny kolor akcentu dla znanych aplikacji.
pub fn brand_color(name: &str, aumid: &str) -> String {
    let s = format!("{} {}", name, aumid).to_lowercase();
    let table: &[(&str, &str)] = &[
        ("whatsapp", "#25d366"),
        ("discord", "#5865f2"),
        ("messenger", "#0a7cff"),
        ("facebook", "#1877f2"),
        ("instagram", "#e1306c"),
        ("telegram", "#2aabee"),
        ("signal", "#3a76f0"),
        ("teams", "#6264a7"),
        ("slack", "#e01e5a"),
        ("outlook", "#0f6cbd"),
        ("mail", "#0f6cbd"),
        ("spotify", "#1db954"),
        ("steam", "#66c0f4"),
        ("twitch", "#9146ff"),
        ("youtube", "#ff0033"),
        ("chrome", "#4285f4"),
        ("edge", "#0c8ce9"),
        ("firefox", "#ff7139"),
        ("opera", "#ff1b2d"),
        ("brave", "#fb542b"),
        ("claude", "#d97757"),
        ("librus", "#e5352b"),
        ("ferrnote", "#e11d48"),
        ("xbox", "#107c10"),
        ("epic", "#a0a0a0"),
        ("calendar", "#0f6cbd"),
        ("kalendarz", "#0f6cbd"),
        ("phone link", "#4f6bed"),
        ("łącze z telefonem", "#4f6bed"),
    ];
    for (k, c) in table {
        if s.contains(k) {
            return (*c).to_string();
        }
    }
    String::new()
}

pub fn now_ms() -> i64 {
    chrono::Utc::now().timestamp_millis()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn brand() {
        assert_eq!(brand_color("WhatsApp", "5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App"), "#25d366");
        assert_eq!(brand_color("Discord", "com.squirrel.Discord.Discord"), "#5865f2");
        assert_eq!(brand_color("Coś", "x"), "");
    }

    #[test]
    fn quiet_over_midnight() {
        let mut s = Settings { dnd_schedule: true, ..Default::default() };
        s.dnd_from = "00:00".into();
        s.dnd_to = "23:59".into();
        // prawie cała doba – prawie na pewno teraz cisza (poza 23:59)
        let now = Local::now();
        if !(now.hour() == 23 && now.minute() == 59) {
            assert!(s.in_quiet_hours());
        }
        s.dnd_schedule = false;
        assert!(!s.in_quiet_hours());
    }

    #[test]
    fn settings_defaults_fill_missing() {
        let s: Settings = serde_json::from_str(r#"{"duration": 99}"#).unwrap();
        let mut s2 = s.clone();
        s2.clamp();
        assert_eq!(s2.duration, 60);
        assert_eq!(s.theme, "ferrnote");
    }
}
