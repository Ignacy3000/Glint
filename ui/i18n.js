"use strict";
// Glint – tłumaczenia (polski / English). Kluczem jest polski tekst; brak tłumaczenia = polski.

(function () {
  const EN = {
    // nawigacja i stan
    "Start": "Home",
    "Aplikacje": "Apps",
    "Wygląd": "Appearance",
    "Dźwięki": "Sounds",
    "Nie przeszkadzać": "Do not disturb",
    "Historia": "History",
    "Ogólne": "General",
    "Stan": "Status",
    "Glint działa": "Glint is running",
    "Twoje powiadomienia są szklane ✨": "Your notifications are glassy ✨",
    "Brak dostępu": "No access",
    "Kliknij, żeby to naprawić": "Click to fix it",
    "Wyłączony": "Off",
    "Włączony": "On",
    "Windows pokazuje powiadomienia po swojemu": "Windows shows notifications its own way",
    "Włączone ręcznie": "Turned on manually",
    "Cisza {q}": "Quiet {q}",
    "do {t}": "until {t}",
    "Wyłącz ciszę": "End quiet",
    "Wycisz": "Mute",
    "Minimalizuj": "Minimise",
    "Schowaj do zasobnika": "Hide to tray",
    "część Flint Studio": "part of Flint Studio",

    // start
    "Flint Studio · szklane powiadomienia": "Flint Studio · glassy notifications",
    "Twoje powiadomienia, w Twoim stylu": "Your notifications, your style",
    "WhatsApp, Discord, Messenger i reszta – w szklanych okienkach, z własnym dźwiękiem.": "WhatsApp, Discord, Messenger and the rest – in glass cards, with your own sound.",
    "Zainstaluj": "Install",
    "Pierwsze kroki": "Getting started",
    "Dostęp do powiadomień": "Notification access",
    "Gotowe – Glint widzi nowe powiadomienia.": "Done – Glint can see new notifications.",
    "W Ustawieniach Windowsa włącz <em>Dostęp do powiadomień</em> i <em>Zezwalaj aplikacjom na dostęp do powiadomień</em>. Glint sam zauważy zmianę.": "In Windows Settings turn on <em>Notification access</em> and <em>Let apps access your notifications</em>. Glint will notice the change by itself.",
    "Otwórz ustawienia": "Open settings",
    "Wyłącz banery Windowsa": "Turn off Windows banners",
    "Żeby nie widzieć powiadomień podwójnie: Ustawienia → System → Powiadomienia → wybierz aplikację (np. WhatsApp) → wyłącz <em>Pokaż banery powiadomień</em>. Zostaw włączone <em>Pokaż powiadomienia w centrum powiadomień</em> – stamtąd Glint je czyta.": "So you don't see notifications twice: Settings → System → Notifications → pick an app (e.g. WhatsApp) → turn off <em>Show notification banners</em>. Keep <em>Show notifications in notification center</em> on – that's where Glint reads them from.",
    "Powiadomienia Windowsa": "Windows notifications",
    "Zobacz, jak to wygląda": "See what it looks like",
    "Pojedyncze powiadomienie albo kilka naraz – połączą się w paczkę, którą możesz rozwinąć.": "A single notification or several at once – they merge into a bundle you can expand.",
    "Jedno": "One",
    "Paczka": "Bundle",
    "aplikacji wykrytych": "apps detected",
    "powiadomień dzisiaj": "notifications today",
    "cisza {q}": "quiet {q}",
    "dźwięk włączony": "sound on",
    "dźwięk wyłączony": "sound off",

    // aplikacje
    "Wybierz, które powiadomienia pokazuje Glint, i nadaj każdej aplikacji dźwięk, kolor i ikonę (kliknij ikonę albo upuść na nią obraz).": "Choose which notifications Glint shows, and give each app its own sound, colour and icon (click the icon or drop an image on it).",
    "Szukaj aplikacji": "Search apps",
    "Jeszcze pusto": "Nothing here yet",
    "Gdy przyjdzie pierwsze powiadomienie (np. z WhatsAppa albo Discorda), aplikacja pojawi się tutaj.": "When the first notification arrives (e.g. from WhatsApp or Discord), the app will show up here.",
    "Domyślny dźwięk": "Default sound",
    "Bez dźwięku": "No sound",
    "{n} · ostatnio {t}": "{n} · last {t}",
    "jeszcze nie": "not yet",
    "Zmień ikonę – kliknij albo upuść tu obraz": "Change icon – click or drop an image here",
    "Przywróć oryginalną ikonę": "Restore the original icon",
    "Kolor akcentu": "Accent colour",
    "Pokazuj": "Show",
    "Pomijaj": "Skip",
    "Zapomnij aplikację": "Forget app",
    "Wyłączone aplikacje Glint pomija. Windows pokaże je po swojemu, jeśli ich banery są włączone.": "Glint skips apps that are turned off. Windows will show them its own way if their banners are on.",
    "Nowa ikona: {a}": "New icon: {a}",
    "aplikacja": "app",
    "Przywrócono oryginalną ikonę": "Original icon restored",
    "To nie jest obraz": "That's not an image",
    "Obraz jest za duży (max 15 MB)": "The image is too big (max 15 MB)",
    "Aplikacja zapomniana – wróci przy następnym powiadomieniu": "App forgotten – it will come back with its next notification",

    // wygląd
    "Szkło, kolory i zachowanie okienek.": "Glass, colours and how the cards behave.",
    "Motyw": "Theme",
    "Kolor kart": "Card colour",
    "Akcent w kolorze aplikacji (zielony WhatsApp, fioletowy Discord) albo motywu": "Accent in the app's colour (green WhatsApp, purple Discord) or the theme's",
    "Aplikacji": "App",
    "Motywu": "Theme",
    "Okienko": "Card",
    "Róg ekranu": "Screen corner",
    "Gdzie pojawiają się powiadomienia": "Where notifications appear",
    "Lewy górny": "Top left",
    "Prawy górny": "Top right",
    "Lewy dolny": "Bottom left",
    "Prawy dolny": "Bottom right",
    "Rozmiar": "Size",
    "Mały": "Small",
    "Średni": "Medium",
    "Duży": "Large",
    "Czas wyświetlania": "Display time",
    "Najechanie myszką zatrzymuje odliczanie": "Hovering pauses the countdown",
    "Krycie szkła": "Glass opacity",
    "Mniej – bardziej przezroczyste": "Lower – more see-through",
    "Łącz w paczkę od": "Bundle from",
    "Tyle powiadomień naraz łączy się w jedną paczkę": "This many notifications at once merge into one bundle",
    "Prywatność i ruch": "Privacy and motion",
    "Ukryj treść": "Hide content",
    "Pokazuj tylko nazwę aplikacji, bez treści wiadomości": "Show only the app name, without the message text",
    "Ogranicz animacje": "Reduce motion",
    "Zwykłe zanikanie zamiast płynnego rozmycia": "A simple fade instead of the smooth blur",
    "Pojedyncze": "Single",
    "Pokaż na ekranie": "Show on screen",

    // dźwięki
    "Domyślny dźwięk i Twoje własne pliki. Każda aplikacja może mieć swój (zakładka Aplikacje).": "The default sound and your own files. Each app can have its own (Apps tab).",
    "Dodaj własny": "Add your own",
    "Dźwięk powiadomień": "Notification sound",
    "Głośność": "Volume",
    "wbudowany": "built-in",
    "Twój plik": "your file",
    "domyślny": "default",
    "Ustaw": "Set",
    "Usuń": "Delete",
    "Usunięto dźwięk": "Sound deleted",
    "Dodano „{n}”": "Added “{n}”",
    "Glint": "Glint",
    "Kropla": "Drop",
    "Bąbelek": "Bubble",
    "Dzwoneczek": "Little bell",
    "Kryształ": "Crystal",
    "Iskra": "Spark",

    "Powiadomienia": "Notifications",
    "Dźwięki interfejsu": "Interface sounds",
    "Dźwięki najechania i kliknięć": "Hover and click sounds",
    "Ciche „tik” przy najechaniu, kliknięcia i „szuu” przy przełączaniu – jak w Ferrnote": "A quiet “tick” on hover, clicks and a “whoosh” when switching – just like Ferrnote",

    // nie przeszkadzać
    "Gdy jest cisza, Glint niczego nie pokazuje ani nie gra – powiadomienia trafiają do historii.": "While it's quiet, Glint shows and plays nothing – notifications go to history.",
    "Cisza": "Quiet",
    "Powiadomienia włączone": "Notifications on",
    "Włączona ręcznie – wyłącz, kiedy chcesz": "Turned on manually – switch it off whenever you like",
    "Według harmonogramu, {q}": "By schedule, {q}",
    "Glint pokazuje nowe powiadomienia": "Glint shows new notifications",
    "Harmonogram": "Schedule",
    "Cisza w stałych godzinach": "Quiet at set hours",
    "Np. w nocy albo w czasie lekcji": "E.g. at night or during lessons",
    "Od": "From",
    "Do": "To",
    "Automatycznie": "Automatic",
    "Gry i filmy na pełnym ekranie": "Full-screen games and films",
    "Cisza, gdy grasz albo oglądasz coś na całym ekranie": "Quiet while you play or watch something full screen",

    // historia
    "Dziś": "Today",
    "Wczoraj": "Yesterday",
    "w ciszy": "while quiet",
    "Historia jest wyłączona": "History is off",
    "Włączysz ją w zakładce Ogólne.": "You can turn it on in the General tab.",
    "{n} ostatnich powiadomień. Kliknij, żeby otworzyć aplikację.": "{n} recent notifications. Click one to open the app.",
    "Tu zobaczysz powiadomienia, które przyszły.": "Notifications that arrived will show up here.",
    "Szukaj": "Search",
    "Wyczyść": "Clear",
    "Wszystkie": "All",
    "Nic tu nie ma": "Nothing here",
    "Żadne powiadomienie nie pasuje do wyszukiwania.": "No notification matches your search.",
    "Gdy przyjdzie powiadomienie, zapiszę je tutaj.": "When a notification arrives, I'll save it here.",
    "Historia wyczyszczona": "History cleared",

    // ogólne
    "Język, start z Windowsem, aktualizacje i historia.": "Language, start with Windows, updates and history.",
    "Język": "Language",
    "Language": "Język",
    "Działanie": "Behaviour",
    "Uruchamiaj z Windowsem": "Start with Windows",
    "Glint startuje schowany w zasobniku obok zegara": "Glint starts hidden in the tray next to the clock",
    "Nowe aplikacje od razu włączone": "New apps turned on right away",
    "Gdy wyłączysz, nowe aplikacje trzeba włączyć ręcznie": "When off, new apps have to be turned on by hand",
    "Usuwaj z Centrum powiadomień": "Remove from notification center",
    "Po kliknięciu powiadomienia w Glint znika też z Centrum Windowsa": "Clicking a notification in Glint also removes it from the Windows notification center",
    "Zapisuj historię": "Keep history",
    "Lista ostatnich powiadomień w zakładce Historia": "A list of recent notifications in the History tab",
    "Ile pamiętać": "How many to keep",
    "O Glint": "About Glint",
    "Własne, szklane powiadomienia dla Windowsa.": "Custom, glassy notifications for Windows.",
    "Zakończ Glint": "Quit Glint",
    "Aktualizacje": "Updates",
    "Sprawdzam GitHuba…": "Checking GitHub…",
    "Masz najnowszą wersję ({v})": "You have the latest version ({v})",
    "Dostępna wersja {v}": "Version {v} is available",
    "Pobieram {v}… {p}%": "Downloading {v}… {p}%",
    "Instaluję i uruchamiam ponownie…": "Installing and restarting…",
    "Nie udało się sprawdzić aktualizacji": "Couldn't check for updates",
    "Glint sprawdza aktualizacje co 6 godzin": "Glint checks for updates every 6 hours",
    "Nowe wersje przychodzą prosto z GitHuba (Ignacy3000/Glint).": "New versions come straight from GitHub (Ignacy3000/Glint).",
    "Instaluj automatycznie": "Install automatically",
    "Glint sam się zaktualizuje i uruchomi ponownie w tle": "Glint updates itself and restarts in the background",
    "Zainstaluj {v}": "Install {v}",
    "Sprawdź teraz": "Check now",
    "aktualizacja {v}": "update {v}",

    // Flint Studio
    "Flint Studio": "Flint Studio",
    "Glint jest częścią Flint Studio – rodziny darmowych aplikacji napisanych w Ruście, w jednym szklanym stylu.": "Glint is part of Flint Studio – a family of free apps written in Rust, all in one glassy style.",
    "Notatki, przypomnienia i dzwonki na cały rok.": "Notes, reminders and ringtones for the whole year.",
    "Wycinanie ekranu jednym klawiszem, od razu do schowka.": "Screen snipping with one key, straight to the clipboard.",
    "Pobierz": "Download",
    "Wszystkie aplikacje": "All apps",

    // motywy
    "Las": "Forest",
    "Zachód słońca": "Sunset",
    "Wiśnia": "Cherry",
    "Zorza": "Aurora",
    "Grafit": "Graphite",
    "Księżniczka": "Princess",
    "Złoto": "Gold",

    // wejście Flint Studio
    "Zaktualizowano do {v}": "Updated to {v}",
    "Ekran startowy Flint Studio": "Flint Studio intro",
    "Przy każdym otwarciu okna, z dźwiękiem (po aktualizacji z numerem wersji)": "Every time the window opens, with a sound (with the version number after an update)",
    "Pokaż": "Show",

    // karty powiadomień
    "teraz": "now",
    "{m} min temu": "{m} min ago",
    "Nowe powiadomienie": "New notification",
    "Kliknij, żeby zobaczyć": "Click to see",
    "Wyczyść wszystko": "Clear all",
    "Zwiń": "Collapse",
    "Zamknij": "Close",
    "Zamknij wszystkie": "Close all",
    "{a} i {b}": "{a} and {b}",
    "{a}, {b} i {n} inna": "{a}, {b} and {n} more",
    "{a}, {b} i {n} inne": "{a}, {b} and {n} more",
    "nowe powiadomienia": "new notifications",
    "nowych powiadomień": "new notifications",
  };

  let lang = "pl";
  function detect() {
    return (navigator.language || "pl").toLowerCase().startsWith("pl") ? "pl" : "en";
  }
  function set(l) {
    lang = l === "en" || l === "pl" ? l : detect();
    document.documentElement.lang = lang;
    return lang;
  }
  function L(pl, vars) {
    let s = lang === "en" && EN[pl] !== undefined ? EN[pl] : pl;
    if (vars) for (const k in vars) s = s.split(`{${k}}`).join(vars[k]);
    return s;
  }
  /** liczba z odmianą: P(5, ["powiadomienie","powiadomienia","powiadomień"], ["notification","notifications"]) */
  function P(n, pl, en) {
    if (lang === "en") return `${n} ${n === 1 ? en[0] : en[1]}`;
    const m10 = n % 10, m100 = n % 100;
    const form = n === 1 ? pl[0] : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? pl[1] : pl[2];
    return `${n} ${form}`;
  }
  window.GlintI18n = { L, P, set, detect, get lang() { return lang; }, locale: () => (lang === "en" ? "en-GB" : "pl-PL") };
})();
