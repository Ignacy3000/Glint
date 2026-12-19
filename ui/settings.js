"use strict";
// Glint – okno ustawień (wygląd i zachowanie jak w Ferrnote).

const T = window.__TAURI__;
const api = (c, a = {}) => T.core.invoke(c, a);
const UI = window.GlintUI;
const esc = UI.esc;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let S = null; // ustawienia
let apps = [];
let sounds = [];
let access = "unspecified";
let hist = [];
let version = "";
let view = "start";
let lookPreview = "one"; // one | bundle
let histFilter = "";
let histQuery = "";
let appQuery = "";
let upd = { stage: "idle" };

// ───────── ikony ─────────
const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICO = {
  start: I('<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><path d="M19 3v3M17.5 4.5h3"/>'),
  apps: I('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
  look: I('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.4-1.1-.3-.4-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.6-9-7.6z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15.5" cy="7.5" r="1.2"/>'),
  sound: I('<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  dnd: I('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  history: I('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>'),
  general: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  play: I('<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>'),
  trash: I('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  warn: I('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.01"/>'),
  ext: I('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  bell: I('<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
  stack: I('<rect x="4" y="9" width="16" height="11" rx="3"/><path d="M6.5 6h11M9 3h6"/>'),
  search: I('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>'),
  moon: I('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  update: I('<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/><path d="M12 8v5l3 2"/>'),
  download: I('<path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/>'),
  image: I('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/>'),
  undo: I('<path d="M4 8h10a6 6 0 0 1 0 12H8"/><path d="M8 4L4 8l4 4"/>'),
  power: I('<path d="M12 3v8"/><path d="M6.3 7a8 8 0 1 0 11.4 0"/>'),
};

const VIEWS = [
  { id: "start", name: "Start" },
  { id: "apps", name: "Aplikacje" },
  { id: "look", name: "Wygląd" },
  { id: "sound", name: "Dźwięki" },
  { id: "dnd", name: "Nie przeszkadzać" },
  { id: "history", name: "Historia" },
  { id: "general", name: "Ogólne" },
];

// ───────── pomocnicze ─────────
function snack(text) {
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<i></i>${esc(text)}`;
  $("#toasts").appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 400); }, 2400);
}

let saveT = 0;
function save(patch, rerender = true) {
  Object.assign(S, patch);
  clearTimeout(saveT);
  saveT = setTimeout(async () => { S = await api("save_settings", { settings: S }); status(); }, 120);
  if (rerender) render();
  status();
}

const sw = (key, on) => `<label class="switch"><input type="checkbox" data-set="${key}" ${on ? "checked" : ""}><span></span></label>`;
const seg = (key, opts, cur) => `<div class="seg" data-seg="${key}"><div class="thumb"></div>${opts.map(([v, l]) => `<button data-v="${esc(v)}" class="${String(v) === String(cur) ? "on" : ""}">${esc(l)}</button>`).join("")}</div>`;
const row = (title, sub, ctrl) => `<div class="row"><div class="lbl"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</div>${ctrl}</div>`;
const range = (key, min, max, step, val, fmt) => `<input class="range" type="range" data-range="${key}" min="${min}" max="${max}" step="${step}" value="${val}" style="--p:${((val - min) / (max - min)) * 100}%"><span class="val" data-val="${key}">${fmt(val)}</span>`;
const FMT = {
  duration: (v) => `${v} s`,
  opacity: (v) => `${Math.round(v * 100)}%`,
  volume: (v) => `${Math.round(v * 100)}%`,
};

function quietNow() {
  if (S.dnd) return "ręcznie";
  if (S.dnd_schedule) {
    const [fh, fm] = S.dnd_from.split(":").map(Number), [th, tm] = S.dnd_to.split(":").map(Number);
    const d = new Date(), n = d.getHours() * 60 + d.getMinutes(), f = fh * 60 + fm, t = th * 60 + tm;
    if (f <= t ? n >= f && n < t : n >= f || n < t) return `do ${S.dnd_to}`;
  }
  return "";
}

function sample(i = 0) {
  const s = [
    { app: "WhatsApp", color: "#25d366", title: "Ania", body: "Idziemy jutro na łyżwy? ⛸️ Weź rękawiczki!" },
    { app: "Discord", color: "#5865f2", title: "Kuba · #ogólny", body: "ktoś gra dzisiaj wieczorem? robię lobby o 20" },
    { app: "Messenger", color: "#0a7cff", title: "Mama", body: "Pamiętaj o kurtce, jest zimno 🧣" },
  ][i % 3];
  return { ...s, key: "p" + i, aumid: "", wid: 0, logo: "", at: Date.now() - i * 60000 };
}

const fmtAgo = (ms) => (ms ? UI.ago(ms) : "jeszcze nie");

// ───────── pasek boczny ─────────
function nav() {
  const n = $("#nav");
  n.querySelectorAll("button").forEach((b) => b.remove());
  for (const v of VIEWS) {
    const b = document.createElement("button");
    b.dataset.view = v.id;
    b.innerHTML = `${ICO[v.id]}<span>${v.name}</span>${v.id === "apps" && apps.length ? `<span class="badge">${apps.length}</span>` : ""}`;
    b.classList.toggle("active", v.id === view);
    b.onclick = () => go(v.id);
    n.appendChild(b);
  }
  requestAnimationFrame(movePill);
}
function movePill() {
  const a = $("#nav button.active");
  if (a) $("#navPill").style.transform = `translateY(${a.offsetTop}px)`;
}

function status() {
  const el = $("#statusCard");
  if (!el || !S) return;
  const q = quietNow();
  let dot = "ok", t = "Glint działa", w = "Twoje powiadomienia są szklane ✨";
  if (access !== "allowed") { dot = "bad"; t = "Brak dostępu"; w = "Kliknij, żeby to naprawić"; }
  else if (!S.enabled) { dot = "off"; t = "Wyłączony"; w = "Windows pokazuje powiadomienia po swojemu"; }
  else if (q) { dot = "moon"; t = "Nie przeszkadzać"; w = q === "ręcznie" ? "Włączone ręcznie" : `Cisza ${q}`; }
  el.innerHTML = `<div class="lbl"><i class="sdot ${dot}"></i>Stan</div><div class="t">${t}</div><div class="w">${w}</div>
    <button class="btn sm ${S.dnd ? "primary" : ""}" id="quickDnd">${ICO.moon}${S.dnd ? "Wyłącz ciszę" : "Wycisz"}</button>`;
  el.onclick = (e) => {
    if (e.target.closest("#quickDnd")) { save({ dnd: !S.dnd }); return; }
    if (access !== "allowed") go("start");
  };
}

function go(v) {
  if (v === view) return;
  view = v;
  $$("#nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
  movePill();
  if (v === "history") loadHist();
  const el = $("#view");
  if (document.startViewTransition && !S.reduce_motion) document.startViewTransition(() => render(true));
  else render(true);
  el.scrollTop = 0;
}

// ───────── widoki ─────────
function vStart() {
  const ok = access === "allowed";
  const today = new Date().toDateString();
  const cntToday = hist.filter((n) => new Date(n.at).toDateString() === today).length;
  const err = access.startsWith("error") ? `<div class="hint err">${esc(access.replace(/^error:\s*/, ""))}</div>` : "";
  return `
  <div class="hero stagger">
    <div style="--i:0">
      <div class="greet">Twoje powiadomienia, w Twoim stylu</div>
      <h1>Glint</h1>
      <div class="sub">WhatsApp, Discord, Messenger i reszta – w szklanych okienkach, z własnym dźwiękiem.</div>
    </div>
    <div class="master" style="--i:1">
      <span>${S.enabled ? "Włączony" : "Wyłączony"}</span>
      ${sw("enabled", S.enabled)}
    </div>
  </div>
  ${upd.stage === "available" || upd.stage === "downloading" ? `<div class="upd-banner"><span>${ICO.download}</span><div><b>${updText()}</b>${upd.notes ? `<small>${esc(upd.notes)}</small>` : ""}</div>${upd.stage === "available" ? `<button class="btn primary sm" id="updInstall">Zainstaluj</button>` : ""}</div>` : ""}
  <div class="start-grid stagger">
    <div class="card span2" style="--i:2">
      <h3><span class="dot"></span>Pierwsze kroki</h3>
      <div class="steps">
        <div class="step ${ok ? "done" : "todo"}">
          <div class="num">${ok ? ICO.check : "1"}</div>
          <div class="txt"><b>Dostęp do powiadomień</b>
            <small>${ok ? "Gotowe – Glint widzi nowe powiadomienia." : "W Ustawieniach Windowsa włącz <em>Dostęp do powiadomień</em> i <em>Zezwalaj aplikacjom na dostęp do powiadomień</em>. Glint sam zauważy zmianę."}</small>${err}</div>
          ${ok ? "" : `<button class="btn primary sm" data-open-win="privacy">${ICO.ext}Otwórz ustawienia</button>`}
        </div>
        <div class="step">
          <div class="num">2</div>
          <div class="txt"><b>Wyłącz banery Windowsa</b>
            <small>Żeby nie widzieć powiadomień podwójnie: Ustawienia → System → Powiadomienia → wybierz aplikację (np. WhatsApp) → wyłącz <em>Pokaż banery powiadomień</em>. Zostaw włączone <em>Pokaż powiadomienia w centrum powiadomień</em> – stamtąd Glint je czyta.</small></div>
          <button class="btn sm" data-open-win="notifications">${ICO.ext}Powiadomienia Windowsa</button>
        </div>
        <div class="step">
          <div class="num">3</div>
          <div class="txt"><b>Zobacz, jak to wygląda</b><small>Pojedyncze powiadomienie albo kilka naraz – połączą się w paczkę, którą możesz rozwinąć.</small></div>
          <div class="btns"><button class="btn sm" data-test="1">${ICO.bell}Jedno</button><button class="btn sm" data-test="3">${ICO.stack}Paczka</button></div>
        </div>
      </div>
    </div>
    <div class="card stat" style="--i:3"><div class="big">${apps.length}</div><div class="lbl">aplikacji wykrytych</div></div>
    <div class="card stat" style="--i:4"><div class="big">${cntToday}</div><div class="lbl">powiadomień dzisiaj</div></div>
    <div class="card stat" style="--i:5"><div class="big">${quietNow() ? ICO.moon : ICO.bell}</div><div class="lbl">${quietNow() ? "cisza " + quietNow() : "dźwięk " + (S.sound ? "włączony" : "wyłączony")}</div></div>
  </div>`;
}

function vApps() {
  const sel = (a) => `<select class="input sel" data-app-sound="${esc(a.aumid)}">
      <option value="" ${a.sound === "" ? "selected" : ""}>Domyślny dźwięk</option>
      <option value="none" ${a.sound === "none" ? "selected" : ""}>Bez dźwięku</option>
      ${sounds.map((s) => `<option value="${esc(s.id)}" ${a.sound === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
    </select>`;
  const q = appQuery.toLowerCase();
  const list = apps.filter((a) => !q || a.name.toLowerCase().includes(q));
  return `
  <div class="view-head">
    <div><h1>Aplikacje</h1><div class="sub">Wybierz, które powiadomienia pokazuje Glint, i nadaj każdej aplikacji dźwięk, kolor i ikonę (kliknij ikonę albo upuść na nią obraz).</div></div>
    <div class="spacer"></div>
    <div class="search">${ICO.search}<input class="input" id="appSearch" type="search" placeholder="Szukaj aplikacji" value="${esc(appQuery)}"></div>
  </div>
  ${apps.length ? "" : `<div class="card empty"><b>Jeszcze pusto</b>Gdy przyjdzie pierwsze powiadomienie (np. z WhatsAppa albo Discorda), aplikacja pojawi się tutaj.</div>`}
  <div class="app-list stagger">
    ${list.map((a, i) => `
      <div class="card app-row ${a.enabled ? "" : "off"}" style="--i:${Math.min(i, 12)};--c:${esc(a.color || "var(--acc)")}">
        <div class="app-ico-wrap">
          <button class="gn-ico app-ico" data-icon="${esc(a.aumid)}" title="Zmień ikonę – kliknij albo upuść tu obraz">${(a.custom_logo || a.logo) ? `<img src="${esc(a.custom_logo || a.logo)}" alt="">` : esc(UI.initials(a.name))}<span class="ico-edit">${ICO.image}</span></button>
          ${a.custom_logo ? `<button class="ico-reset" data-icon-reset="${esc(a.aumid)}" title="Przywróć oryginalną ikonę">${ICO.undo}</button>` : ""}
        </div>
        <div class="nm"><b>${esc(a.name)}</b><small>${a.count} ${a.count === 1 ? "powiadomienie" : "powiadomień"} · ostatnio ${fmtAgo(a.last_seen)}</small></div>
        ${sel(a)}
        <label class="color" title="Kolor akcentu"><input type="color" data-app-color="${esc(a.aumid)}" value="${esc(/^#[0-9a-f]{6}$/i.test(a.color) ? a.color : "#e11d48")}"><span></span></label>
        <label class="switch" title="${a.enabled ? "Pokazuj" : "Pomijaj"}"><input type="checkbox" data-app-on="${esc(a.aumid)}" ${a.enabled ? "checked" : ""}><span></span></label>
        <button class="btn ghost icon-btn" data-app-forget="${esc(a.aumid)}" title="Zapomnij aplikację">${ICO.trash}</button>
      </div>`).join("")}
  </div>
  ${apps.length ? `<div class="hint">Wyłączone aplikacje Glint pomija. Windows pokaże je po swojemu, jeśli ich banery są włączone.</div>` : ""}`;
}

function cornerPicker() {
  const c = (id, t) => `<button class="cp-c ${id} ${S.corner === id ? "on" : ""}" data-corner="${id}" title="${t}"><i></i></button>`;
  return `<div class="cornerpick"><div class="screen">${c("tl", "Lewy górny")}${c("tr", "Prawy górny")}${c("bl", "Lewy dolny")}${c("br", "Prawy dolny")}<div class="bar"></div></div></div>`;
}

function themeChips() {
  return `<div class="themes">${Object.entries(THEMES).map(([id, t]) => `
    <button class="th ${S.theme === id ? "on" : ""}" data-theme="${id}" title="${esc(t.name)}">
      <span class="ball" style="background:linear-gradient(135deg, ${t.acc2}, ${t.mid} 50%, ${t.acc})"></span><span>${esc(t.name)}</span>
    </button>`).join("")}</div>`;
}

function previewHtml() {
  const s = { ...S };
  if (lookPreview === "bundle") return UI.bundle([sample(0), sample(1), sample(2)], s, {});
  return UI.card(sample(0), s, { noClose: false });
}

function vLook() {
  return `
  <div class="view-head"><div><h1>Wygląd</h1><div class="sub">Szkło, kolory i zachowanie okienek.</div></div></div>
  <div class="look">
    <div class="stack-col stagger">
      <div class="card" style="--i:0"><h3><span class="dot"></span>Motyw</h3>${themeChips()}
        ${row("Kolor kart", "Akcent w kolorze aplikacji (zielony WhatsApp, fioletowy Discord) albo motywu", seg("accent", [["app", "Aplikacji"], ["theme", "Motywu"]], S.accent))}
      </div>
      <div class="card" style="--i:1"><h3><span class="dot"></span>Okienko</h3>
        ${row("Róg ekranu", "Gdzie pojawiają się powiadomienia", cornerPicker())}
        ${row("Rozmiar", "", seg("size", [["s", "Mały"], ["m", "Średni"], ["l", "Duży"]], S.size))}
        ${row("Czas wyświetlania", "Najechanie myszką zatrzymuje odliczanie", range("duration", 2, 30, 1, S.duration, FMT.duration))}
        ${row("Krycie szkła", "Mniej – bardziej przezroczyste", range("opacity", 0.45, 1, 0.01, S.opacity, FMT.opacity))}
        ${row("Łącz w paczkę od", "Tyle powiadomień naraz łączy się w jedną paczkę", seg("group_from", [[2, "2"], [3, "3"], [4, "4"], [5, "5"], [6, "6"]], S.group_from))}
      </div>
      <div class="card" style="--i:2"><h3><span class="dot"></span>Prywatność i ruch</h3>
        ${row("Ukryj treść", "Pokazuj tylko nazwę aplikacji, bez treści wiadomości", sw("hide_body", S.hide_body))}
        ${row("Ogranicz animacje", "Zwykłe zanikanie zamiast płynnego rozmycia", sw("reduce_motion", S.reduce_motion))}
      </div>
    </div>
    <div class="preview-col">
      <div class="desk">
        <div class="desk-orb a"></div><div class="desk-orb b"></div><div class="desk-orb c"></div>
        <div class="desk-pv gn-root ${S.reduce_motion ? "calm" : ""} c-${S.corner}" data-size="${S.size}" style="--op:${S.opacity};--peek:${S.corner.startsWith("t") ? 1 : -1};--dur:${S.duration}s">${previewHtml()}</div>
        <div class="desk-task"><i></i><i></i><i></i><i></i></div>
      </div>
      <div class="pv-ctl">${seg("_pv", [["one", "Pojedyncze"], ["bundle", "Paczka"]], lookPreview)}
        <button class="btn primary sm" data-test="${lookPreview === "bundle" ? 3 : 1}">${ICO.bell}Pokaż na ekranie</button></div>
    </div>
  </div>`;
}

function vSound() {
  return `
  <div class="view-head"><div><h1>Dźwięki</h1><div class="sub">Domyślny dźwięk i Twoje własne pliki. Każda aplikacja może mieć swój (zakładka Aplikacje).</div></div>
    <div class="spacer"></div><button class="btn primary" id="importSnd">${ICO.plus}Dodaj własny</button></div>
  <div class="card" style="max-width:980px;margin-bottom:16px">
    ${row("Dźwięk powiadomień", "", sw("sound", S.sound))}
    ${row("Głośność", "", range("volume", 0, 1, 0.01, S.volume, FMT.volume))}
  </div>
  <div class="sounds stagger">
    ${sounds.map((s, i) => `
      <div class="card snd ${S.default_sound === s.id ? "def" : ""}" style="--i:${i}">
        <button class="play" data-play="${esc(s.id)}">${ICO.play}<span class="eq"><i></i><i></i><i></i><i></i></span></button>
        <div class="nm"><b>${esc(s.name)}</b><small>${s.builtin ? "wbudowany" : "Twój plik"}</small></div>
        ${S.default_sound === s.id ? `<span class="pill">domyślny</span>` : `<button class="btn sm" data-def="${esc(s.id)}">Ustaw</button>`}
        ${s.builtin ? "" : `<button class="btn ghost icon-btn" data-del-snd="${esc(s.id)}" title="Usuń">${ICO.trash}</button>`}
      </div>`).join("")}
  </div>`;
}

function vDnd() {
  const q = quietNow();
  return `
  <div class="view-head"><div><h1>Nie przeszkadzać</h1><div class="sub">Gdy jest cisza, Glint niczego nie pokazuje ani nie gra – powiadomienia trafiają do historii.</div></div></div>
  <div class="dnd-hero card ${q ? "quiet" : ""}">
    <div class="moon">${ICO.moon}</div>
    <div><div class="big">${q ? "Cisza" : "Powiadomienia włączone"}</div><div class="sub">${q ? (q === "ręcznie" ? "Włączona ręcznie – wyłącz, kiedy chcesz" : "Według harmonogramu, " + q) : "Glint pokazuje nowe powiadomienia"}</div></div>
    <div class="spacer"></div>${sw("dnd", S.dnd)}
  </div>
  <div class="settings">
    <div class="card"><h3><span class="dot"></span>Harmonogram</h3>
      ${row("Cisza w stałych godzinach", "Np. w nocy albo w czasie lekcji", sw("dnd_schedule", S.dnd_schedule))}
      <div class="row ${S.dnd_schedule ? "" : "dim"}"><div class="lbl"><b>Od</b></div><input class="input time" type="time" data-time="dnd_from" value="${esc(S.dnd_from)}"></div>
      <div class="row ${S.dnd_schedule ? "" : "dim"}"><div class="lbl"><b>Do</b></div><input class="input time" type="time" data-time="dnd_to" value="${esc(S.dnd_to)}"></div>
    </div>
    <div class="card"><h3><span class="dot"></span>Automatycznie</h3>
      ${row("Gry i filmy na pełnym ekranie", "Cisza, gdy grasz albo oglądasz coś na całym ekranie", sw("dnd_fullscreen", S.dnd_fullscreen))}
    </div>
  </div>`;
}

function dayLabel(ms) {
  const d = new Date(ms), t = new Date();
  const y = new Date(); y.setDate(t.getDate() - 1);
  if (d.toDateString() === t.toDateString()) return "Dziś";
  if (d.toDateString() === y.toDateString()) return "Wczoraj";
  return d.toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long" });
}

function vHistory() {
  if (!S.history) return `<div class="view-head"><div><h1>Historia</h1></div></div>
    <div class="card empty"><b>Historia jest wyłączona</b>Włączysz ją w zakładce Ogólne.</div>`;
  const names = [...new Set(hist.map((n) => n.app))];
  const q = histQuery.toLowerCase();
  const list = hist.filter((n) => (!histFilter || n.app === histFilter) && (!q || `${n.app} ${n.title} ${n.body}`.toLowerCase().includes(q)));
  let html = "", last = "";
  list.slice(0, 400).forEach((n, i) => {
    const day = dayLabel(n.at);
    if (day !== last) { html += `<div class="group-h">${esc(day)}</div>`; last = day; }
    const d = new Date(n.at);
    html += `<div class="hist-row ${n.quiet ? "quiet" : ""}" data-hopen="${esc(n.key)}" style="--c:${esc(n.color || "var(--acc)")};--i:${Math.min(i, 14)}">
      <div class="gn-ico sm">${(() => { const ap = apps.find((a) => a.aumid === n.aumid); const lg = (ap && ap.custom_logo) || n.logo; return lg ? `<img src="${esc(lg)}" alt="">` : esc(UI.initials(n.app)); })()}</div>
      <div class="nm"><div class="meta"><span>${esc(n.app)}</span> · ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}${n.quiet ? ` · <em>${ICO.moon} w ciszy</em>` : ""}</div>
        <b>${esc(n.title)}</b>${n.body ? `<small>${esc(n.body)}</small>` : ""}</div>
      <button class="btn ghost icon-btn" data-hdel="${esc(n.key)}" title="Usuń">${ICO.trash}</button>
    </div>`;
  });
  return `
  <div class="view-head">
    <div><h1>Historia</h1><div class="sub">${hist.length ? `${hist.length} ostatnich powiadomień. Kliknij, żeby otworzyć aplikację.` : "Tu zobaczysz powiadomienia, które przyszły."}</div></div>
    <div class="spacer"></div>
    <div class="search">${ICO.search}<input class="input" id="histSearch" type="search" placeholder="Szukaj" value="${esc(histQuery)}"></div>
    ${hist.length ? `<button class="btn danger" id="histClear">${ICO.trash}Wyczyść</button>` : ""}
  </div>
  ${names.length > 1 ? `<div class="chips" style="margin-bottom:14px"><button class="chip ${histFilter ? "" : "on"}" data-hf="">Wszystkie</button>${names.map((a) => `<button class="chip ${histFilter === a ? "on" : ""}" data-hf="${esc(a)}">${esc(a)}</button>`).join("")}</div>` : ""}
  ${list.length ? `<div class="card hist">${html}</div>` : `<div class="card empty"><b>Nic tu nie ma</b>${hist.length ? "Żadne powiadomienie nie pasuje do wyszukiwania." : "Gdy przyjdzie powiadomienie, zapiszę je tutaj."}</div>`}`;
}


function updText() {
  switch (upd.stage) {
    case "checking": return "Sprawdzam GitHuba…";
    case "latest": return `Masz najnowszą wersję (${esc(version)})`;
    case "available": return `Dostępna wersja ${esc(upd.version)}`;
    case "downloading": return `Pobieram ${esc(upd.version)}… ${Math.round((upd.progress || 0) * 100)}%`;
    case "restarting": return "Instaluję i uruchamiam ponownie…";
    case "error": return esc(upd.error || "Nie udało się sprawdzić aktualizacji");
    default: return "Glint sprawdza aktualizacje co 6 godzin";
  }
}

function updCard() {
  const busy = ["checking", "downloading", "restarting"].includes(upd.stage);
  return `<div class="card upd-card ${upd.stage}"><h3><span class="dot"></span>Aktualizacje</h3>
    <div class="upd-in"><div class="upd-ico">${ICO.update}</div>
      <div class="upd-txt"><b>${updText()}</b><small>${upd.notes && upd.stage === "available" ? esc(upd.notes) : "Nowe wersje przychodzą prosto z GitHuba (Ignacy3000/Glint)."}</small>
      ${upd.stage === "downloading" ? `<div class="upd-bar"><i style="width:${Math.round((upd.progress || 0) * 100)}%"></i></div>` : ""}</div></div>
    ${row("Instaluj automatycznie", "Glint sam się zaktualizuje i uruchomi ponownie w tle", sw("auto_update", S.auto_update))}
    <div class="foot-btns">
      ${upd.stage === "available" ? `<button class="btn primary" id="updInstall">${ICO.download}Zainstaluj ${esc(upd.version)}</button>` : ""}
      <button class="btn" id="updCheck" ${busy ? "disabled" : ""}>${ICO.update}Sprawdź teraz</button>
    </div>
  </div>`;
}

function vGeneral() {
  return `
  <div class="view-head"><div><h1>Ogólne</h1><div class="sub">Start z Windowsem, historia i zachowanie po kliknięciu.</div></div></div>
  <div class="settings">
    <div class="card"><h3><span class="dot"></span>Działanie</h3>
      ${row("Uruchamiaj z Windowsem", "Glint startuje schowany w zasobniku obok zegara", sw("autostart", S.autostart))}
      ${row("Nowe aplikacje od razu włączone", "Gdy wyłączysz, nowe aplikacje trzeba włączyć ręcznie", sw("new_apps_on", S.new_apps_on))}
      ${row("Usuwaj z Centrum powiadomień", "Po kliknięciu powiadomienia w Glint znika też z Centrum Windowsa", sw("remove_on_click", S.remove_on_click))}
    </div>
    <div class="card"><h3><span class="dot"></span>Historia</h3>
      ${row("Zapisuj historię", "Lista ostatnich powiadomień w zakładce Historia", sw("history", S.history))}
      ${row("Ile pamiętać", "", `<select class="input sel" data-select="history_limit">${[100, 300, 1000, 2000].map((v) => `<option value="${v}" ${S.history_limit === v ? "selected" : ""}>${v}</option>`).join("")}</select>`)}
    </div>
    ${updCard()}
    <div class="card about"><h3><span class="dot"></span>O Glint</h3>
      <div class="about-in"><img src="logo.png" alt=""><div><b>Glint ${esc(version)}</b><small>Własne, szklane powiadomienia dla Windowsa. Wygląd z rodziny Ferrnote.</small></div></div>
      <div class="foot-btns"><button class="btn" data-open-win="notifications">${ICO.ext}Powiadomienia Windowsa</button><button class="btn danger" id="quit">${ICO.power}Zakończ Glint</button></div>
    </div>
  </div>`;
}

const RENDER = { start: vStart, apps: vApps, look: vLook, sound: vSound, dnd: vDnd, history: vHistory, general: vGeneral };

function render(fresh) {
  if (!S) return;
  const el = $("#view");
  const top = el.scrollTop;
  el.innerHTML = RENDER[view]();
  if (!fresh) el.querySelectorAll(".stagger").forEach((s) => s.classList.add("nostag"));
  el.scrollTop = fresh ? 0 : top;
  segs();
  document.body.classList.toggle("calm", !!S.reduce_motion);
}

function segs() {
  $$(".seg").forEach((s) => {
    const on = s.querySelector("button.on"), th = s.querySelector(".thumb");
    if (on && th) { th.style.width = `${on.offsetWidth}px`; th.style.transform = `translateX(${on.offsetLeft - 4}px)`; th.style.left = "4px"; }
  });
}

function verLabel() {
  const v = $("#ver");
  if (!v) return;
  v.innerHTML = upd.stage === "available" ? `Glint ${esc(version)} · <a href="#" id="verUpd">aktualizacja ${esc(upd.version)}</a>` : `Glint ${esc(version)}`;
  const a = $("#verUpd");
  if (a) a.onclick = (e) => { e.preventDefault(); go("general"); };
}

async function loadHist() {
  hist = await api("history");
  if (view === "history" || view === "start") render();
}

async function loadState() {
  const st = await api("get_state");
  S = st.settings; apps = st.apps; sounds = st.sounds; access = st.access; version = st.version;
  applyTheme(S.theme, "dark");
  verLabel();
}


// ───────── własne ikony ─────────
const iconInput = Object.assign(document.createElement("input"), { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/x-icon,image/bmp" });
let iconTarget = "";
iconInput.onchange = () => { const f = iconInput.files[0]; iconInput.value = ""; if (f && iconTarget) setIcon(iconTarget, f); };

/** obraz → kwadrat 128×128 PNG (wycięty ze środka), jako data URL */
async function toIcon(file) {
  if (!file.type.startsWith("image/")) throw new Error("To nie jest obraz");
  if (file.size > 15 * 1024 * 1024) throw new Error("Obraz jest za duży (max 15 MB)");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth || 128, h = img.naturalHeight || 128, side = Math.min(w, h);
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 128, 128);
    return c.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function setIcon(aumid, file) {
  try {
    const data = await toIcon(file);
    await api("set_app_icon", { aumid, data });
    const a = apps.find((x) => x.aumid === aumid);
    if (a) a.custom_logo = data;
    render();
    snack(`Nowa ikona: ${a ? a.name : "aplikacja"}`);
  } catch (err) {
    snack(err && err.message ? err.message : String(err));
  }
}

document.addEventListener("dragover", (e) => {
  const row = e.target.closest && e.target.closest(".app-row");
  $$(".app-row.drop").forEach((r) => r !== row && r.classList.remove("drop"));
  if (row) { e.preventDefault(); row.classList.add("drop"); }
});
document.addEventListener("dragleave", (e) => { const row = e.target.closest && e.target.closest(".app-row"); if (row && !row.contains(e.relatedTarget)) row.classList.remove("drop"); });
document.addEventListener("drop", (e) => {
  const row = e.target.closest && e.target.closest(".app-row");
  e.preventDefault();
  $$(".app-row.drop").forEach((r) => r.classList.remove("drop"));
  const f = e.dataTransfer && e.dataTransfer.files[0];
  const btn = row && row.querySelector("[data-icon]");
  if (f && btn) setIcon(btn.dataset.icon, f);
});

// ───────── zdarzenia ─────────
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.set) { save({ [t.dataset.set]: t.checked }); return; }
  if (t.dataset.range) { save({ [t.dataset.range]: Number(t.value) }, false); return; }
  if (t.dataset.time) { save({ [t.dataset.time]: t.value || "00:00" }); return; }
  if (t.dataset.select) { save({ [t.dataset.select]: Number(t.value) }); return; }
  if (t.dataset.appOn !== undefined) return appEdit(t.dataset.appOn, { enabled: t.checked });
  if (t.dataset.appSound !== undefined) return appEdit(t.dataset.appSound, { sound: t.value });
  if (t.dataset.appColor !== undefined) return appEdit(t.dataset.appColor, { color: t.value });
});

document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.range) {
    const k = t.dataset.range, v = Number(t.value);
    t.style.setProperty("--p", `${((v - t.min) / (t.max - t.min)) * 100}%`);
    const lab = $(`[data-val="${k}"]`);
    if (lab) lab.textContent = FMT[k](v);
    S[k] = v;
    const pv = $(".desk-pv");
    if (pv) { pv.style.setProperty("--op", S.opacity); pv.style.setProperty("--dur", `${S.duration}s`); }
  }
  if (t.id === "histSearch") { histQuery = t.value; const pos = t.selectionStart; render(); const n = $("#histSearch"); n.focus(); n.setSelectionRange(pos, pos); }
  if (t.id === "appSearch") { appQuery = t.value; const pos = t.selectionStart; render(); const n = $("#appSearch"); n.focus(); n.setSelectionRange(pos, pos); }
});

async function appEdit(aumid, patch) {
  const a = apps.find((x) => x.aumid === aumid);
  if (!a) return;
  Object.assign(a, patch);
  await api("save_app", { aumid, enabled: a.enabled, sound: a.sound, color: a.color });
  if ("enabled" in patch) render();
}

document.addEventListener("click", async (e) => {
  const t = e.target;
  const w = t.closest("[data-win]");
  if (w) { api(w.dataset.win === "min" ? "win_minimize" : "win_close"); return; }
  const sg = t.closest(".seg button");
  if (sg) {
    const key = sg.parentElement.dataset.seg, v = sg.dataset.v;
    if (key === "_pv") { lookPreview = v; render(); return; }
    save({ [key]: key === "group_from" ? Number(v) : v });
    return;
  }
  const th = t.closest("[data-theme]");
  if (th) { applyTheme(th.dataset.theme, "dark"); save({ theme: th.dataset.theme }); return; }
  const cp = t.closest("[data-corner]");
  if (cp) { save({ corner: cp.dataset.corner }); return; }
  const tst = t.closest("[data-test]");
  if (tst) { api("test_notice", { count: Number(tst.dataset.test) }); return; }
  const ow = t.closest("[data-open-win]");
  if (ow) { api("open_windows_settings", { which: ow.dataset.openWin }); return; }
  const pl = t.closest("[data-play]");
  if (pl) {
    api("preview_sound", { id: pl.dataset.play });
    const c = pl.closest(".snd");
    c.classList.add("playing");
    setTimeout(() => c.classList.remove("playing"), 1300);
    return;
  }
  const df = t.closest("[data-def]");
  if (df) { save({ default_sound: df.dataset.def }); api("preview_sound", { id: df.dataset.def }); return; }
  const ds = t.closest("[data-del-snd]");
  if (ds) { await api("delete_sound", { id: ds.dataset.delSnd }); await loadState(); render(); snack("Usunięto dźwięk"); return; }
  if (t.closest("#importSnd")) {
    try {
      const s = await api("import_sound");
      if (s) { sounds.push(s); render(); snack(`Dodano „${s.name}”`); }
    } catch (err) { snack(String(err)); }
    return;
  }
  const ic = t.closest("[data-icon]");
  if (ic) { iconTarget = ic.dataset.icon; iconInput.click(); return; }
  const ir = t.closest("[data-icon-reset]");
  if (ir) {
    await api("set_app_icon", { aumid: ir.dataset.iconReset, data: "" });
    const a = apps.find((x) => x.aumid === ir.dataset.iconReset);
    if (a) a.custom_logo = "";
    render();
    snack("Przywrócono oryginalną ikonę");
    return;
  }
  const fg = t.closest("[data-app-forget]");
  if (fg) { await api("forget_app", { aumid: fg.dataset.appForget }); apps = apps.filter((a) => a.aumid !== fg.dataset.appForget); nav(); render(); snack("Aplikacja zapomniana – wróci przy następnym powiadomieniu"); return; }
  const hf = t.closest("[data-hf]");
  if (hf) { histFilter = hf.dataset.hf; render(); return; }
  const hd = t.closest("[data-hdel]");
  if (hd) { e.stopPropagation(); await api("delete_history", { key: hd.dataset.hdel }); return; }
  const ho = t.closest("[data-hopen]");
  if (ho) { const n = hist.find((x) => x.key === ho.dataset.hopen); if (n) { api("open_notice", { aumid: n.aumid, wid: 0 }); } return; }
  if (t.closest("#histClear")) { await api("clear_history"); snack("Historia wyczyszczona"); return; }
  if (t.closest("#quit")) { api("quit_app"); return; }
  if (t.closest("#updCheck")) { api("update_check"); return; }
  if (t.closest("#updInstall")) { api("update_install"); return; }
  // podgląd w Wyglądzie: paczkę można rozwinąć
  const gb = t.closest(".desk-pv .gb");
  if (gb && !t.closest("[data-x]")) { gb.classList.toggle("open"); }
});

window.addEventListener("resize", () => { segs(); movePill(); });

// ───────── start ─────────
(async () => {
  await loadState();
  hist = await api("history").catch(() => []);
  nav();
  render(true);
  status();
  T.event.listen("access", (e) => { access = e.payload; status(); if (view === "start") render(); });
  T.event.listen("apps-changed", async () => {
    const st = await api("get_state");
    apps = st.apps;
    nav();
    if (view === "apps" && !document.activeElement.closest(".app-row") && !document.activeElement.closest("#appSearch")) render();
    if (view === "start") render();
  });
  T.event.listen("history-changed", loadHist);
  upd = await api("update_status").catch(() => upd);
  verLabel();
  if (upd.stage === "available" && view === "start") render();
  T.event.listen("update", (e) => {
    const prev = upd.stage;
    upd = e.payload;
    verLabel();
    if (view === "general" || (view === "start" && (prev !== upd.stage || upd.stage === "downloading"))) render();
  });
  T.event.listen("settings-changed", (e) => { S = e.payload; status(); if (view !== "look") render(); });
  setInterval(status, 30000);
})();
