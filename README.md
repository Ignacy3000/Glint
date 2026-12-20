# Glint ✨

**Część [Flint Studio](https://github.com/Ignacy3000)** – rodziny darmowych aplikacji napisanych w Ruście: [Ferrnote](https://github.com/Ignacy3000/ferrnote), Glint i [SnapCiach](https://github.com/Ignacy3000/SnapCiach).

Własne, szklane powiadomienia dla Windowsa. Glint wyłapuje powiadomienia z WhatsAppa, Discorda, Messengera i innych aplikacji i pokazuje je po swojemu: w szklanych okienkach w stylu [Ferrnote](https://github.com/Ignacy3000/ferrnote), z własnym dźwiękiem, łączeniem w paczki i ciszą nocną. Napisany w Rust (Tauri 2).

## Co potrafi

| | |
|---|---|
| **Szklane okienka** | Półprzezroczyste karty z kolorową poświatą, płynnie pojawiają się i znikają. Najechanie myszką zatrzymuje odliczanie |
| **Paczka** | Kilka powiadomień naraz łączy się w jedną paczkę. Kliknij ją, rozwiń listę i wybierz, które otworzyć |
| **Kliknięcie otwiera aplikację** | WhatsApp, Discord i inne otwierają się jednym kliknięciem, a powiadomienie znika też z Centrum powiadomień |
| **Aplikacje** | Lista wykrytych aplikacji: włącz/wyłącz, osobny dźwięk, kolor akcentu i własna ikona (kliknij ikonę albo upuść na nią obraz) |
| **Wygląd** | 10 motywów z Ferrnote, kolor karty z aplikacji albo motywu, róg ekranu, rozmiar, czas, krycie szkła, od ilu łączyć w paczkę |
| **Dźwięki** | 6 wbudowanych (Glint, Kropla, Bąbelek, Dzwoneczek, Kryształ, Iskra) i Twoje pliki mp3, wav, ogg, flac. Do tego dźwięki interfejsu jak w Ferrnote: ciche „tik” przy najechaniu, kliknięcia i „szuu” przy przełączaniu (z osobną głośnością) |
| **Nie przeszkadzać** | Ręcznie, w stałych godzinach (np. 22:00–7:00) i automatycznie podczas gry albo filmu na pełnym ekranie |
| **Historia** | Ostatnie powiadomienia z wyszukiwaniem i filtrem po aplikacji, także te z czasu ciszy |
| **Prywatność** | Opcja ukrycia treści wiadomości |
| **Wejście Flint Studio** | Przy otwieraniu okna, jak w Ferrnote: klejnot Flint Studio na całe okno z krótkim dźwiękiem; po aktualizacji z numerem nowej wersji. Klik pomija, wyłącznik w Ogólne |
| **Język** | Polski albo angielski (Ogólne → Język · Language), także menu w zasobniku i testowe powiadomienia |

Glint działa w zasobniku obok zegara. Lewy klik otwiera ustawienia, prawy klik pokazuje menu z ciszą i testowym powiadomieniem.

## Instalacja

1. Pobierz instalator: **[Glint-Setup.exe](https://github.com/Ignacy3000/Glint/releases/latest/download/Glint-Setup.exe)** (zawsze najnowsza wersja).
2. SmartScreen może ostrzec, bo plik nie ma płatnego podpisu: **Więcej informacji → Uruchom mimo to**.
3. Instalator nie wymaga administratora (instaluje do `%LOCALAPPDATA%\Programs\Glint`).

## Aktualizacje

Glint sam sprawdza GitHuba (przy starcie i co 6 godzin). Gdy jest nowa wersja, pobiera `Glint.exe` z ostatniego wydania, sprawdza sumę SHA-256, podmienia plik i uruchamia się ponownie w tle. Można to wyłączyć i sprawdzać ręcznie w **Ogólne → Aktualizacje**.

## Pierwsze uruchomienie

1. **Dostęp do powiadomień.** Ustawienia Windowsa → Prywatność i zabezpieczenia → Powiadomienia: włącz *Dostęp do powiadomień* i *Zezwalaj aplikacjom na dostęp do powiadomień*. Przycisk w Glint otwiera to miejsce, a Glint sam zauważy zmianę.
2. **Wyłącz banery Windowsa** dla aplikacji, które ma obsługiwać Glint, żeby nie widzieć powiadomień podwójnie: Ustawienia → System → Powiadomienia → np. WhatsApp → wyłącz *Pokaż banery powiadomień*. Zostaw włączone *Pokaż powiadomienia w centrum powiadomień*, bo stamtąd Glint je czyta.
3. Kliknij **Jedno** albo **Paczka** na ekranie Start, żeby zobaczyć efekt.

Aplikacja musi wysyłać zwykłe powiadomienia Windowsa (WhatsApp, Discord, Messenger, Teams, Telegram, przeglądarki – tak). Jeśli w aplikacji powiadomienia są całkiem wyłączone, Glint ich nie zobaczy.

## Jak to działa

Glint używa systemowego `UserNotificationListener` i co ~0,7 s sprawdza, czy w Centrum powiadomień pojawiło się coś nowego (zwykłe programy nie dostają zdarzeń na żywo, ale takie sprawdzanie praktycznie nie obciąża komputera). Okienko powiadomień to przezroczyste okno, które nie zabiera fokusu – gra albo pisanie nie zostaje przerwane.

Dane: `%APPDATA%\pl.glint.app\` (`glint.json` – ustawienia i aplikacje, `historia.json`, folder `sounds`).

## Budowanie

```
cargo build --release
```

Na GitHubie każdy push buduje instalator (`.github/workflows/release.yml`). Nowe wydanie: podnieś wersję w `tauri.conf.json` i `Cargo.toml` i wypchnij commit z `[release]` w opisie (albo tag `v1.2.3`). Workflow publikuje `Glint-Setup.exe`, `Glint.exe` i `latest.json`, z którego korzysta aktualizator (pierwsza linijka opisu commita to „co nowego”).

| Plik | Co robi |
|---|---|
| `src/listener.rs` | Nasłuch powiadomień Windowsa, odczyt tekstu i ikon |
| `src/lib.rs` | Okna, zasobnik, ustawienia, historia, dźwięk, cisza |
| `src/updater.rs` | Aktualizacje z GitHuba (latest.json, SHA-256, podmiana exe) |
| `src/model.rs` | Ustawienia, reguły aplikacji, kolory znanych aplikacji |
| `ui/toast.*` | Okienko powiadomień (karty, paczka, animacje) |
| `ui/notice.*` | Wspólny wygląd kart (okienko + podgląd) |
| `ui/index.html`, `ui/settings.js`, `ui/glint.css` | Okno ustawień |
| `ui/sfx.js` | Dźwięki interfejsu (z Ferrnote, Web Audio) |
| `ui/i18n.js` | Tłumaczenia PL / EN |
| `ui/flint/` | Ikony Flint Studio, Ferrnote i SnapCiach |
| `ui/base.css`, `ui/theme.js`, czcionki | Styl i motywy z Ferrnote |
