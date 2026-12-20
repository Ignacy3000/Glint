"use strict";
// Glint – okienko powiadomień: karty, paczka, płynne pojawianie się i znikanie.

const T = window.__TAURI__;
const api = (c, a = {}) => T.core.invoke(c, a);
const UI = window.GlintUI;
const wrap = document.getElementById("wrap");
const stack = document.getElementById("stack");

let S = { duration: 6, group_from: 2, size: "m", opacity: 0.78, corner: "br", theme: "ferrnote", accent: "app", reduce_motion: false, hide_body: false };
/** aktywne powiadomienia, od najstarszego: { n, born } */
let items = [];
let mode = "none"; // none | cards | bundle
let open = false; // paczka rozwinięta
let hover = false;
let pauseAt = 0;

function applySettings(s) {
  S = s;
  applyTheme(S.theme || "ferrnote", "dark");
  if (window.GlintI18n) window.GlintI18n.set(S.lang);
  wrap.dataset.size = S.size;
  wrap.style.setProperty("--op", S.opacity);
  wrap.style.setProperty("--dur", `${S.duration}s`);
  wrap.style.setProperty("--peek", S.corner.startsWith("t") ? 1 : -1);
  document.body.classList.toggle("top", S.corner.startsWith("t"));
  wrap.classList.toggle("calm", !!S.reduce_motion);
}

const ms = () => S.duration * 1000;
const grouped = () => items.length >= S.group_from;
const byKey = (k) => items.find((i) => i.n.key === k);

// ───────── rozmiar okna ─────────
let layoutTimer = 0;
function layout() {
  cancelAnimationFrame(layoutTimer);
  layoutTimer = requestAnimationFrame(() => {
    if (!stack.children.length) { api("toast_layout", { w: 0, h: 0 }); return; }
    const r = wrap.getBoundingClientRect();
    api("toast_layout", { w: Math.ceil(r.width), h: Math.ceil(r.height) });
  });
}
// wysokość zmienia się też w trakcie animacji (rozwijanie paczki)
new ResizeObserver(layout).observe(wrap);

// ───────── rysowanie ─────────
function leave(el, then) {
  el.classList.remove("g-enter");
  el.classList.add("g-leave");
  let done = false;
  const fin = () => { if (done) return; done = true; el.remove(); then && then(); layout(); };
  el.addEventListener("animationend", fin, { once: true });
  setTimeout(fin, 450);
}

function frag(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

function render(fresh) {
  const want = items.length === 0 ? "none" : grouped() ? "bundle" : "cards";
  const now = Date.now();

  if (want !== mode) {
    // zmiana trybu: stare znika, nowe płynnie się pojawia
    [...stack.children].forEach((el) => { if (!el.classList.contains("g-leave") && !el.classList.contains("fs-card")) leave(el); });
    mode = want;
    if (want === "none") { open = false; return; }
    if (want === "cards") open = false;
  }

  if (mode === "cards") {
    const keys = new Set(items.map((i) => i.n.key));
    [...stack.children].forEach((el) => { if (el.dataset.key && !keys.has(el.dataset.key) && !el.classList.contains("g-leave")) leave(el); });
    for (const it of items) {
      if (stack.querySelector(`.gn[data-key="${CSS.escape(it.n.key)}"]`)) continue;
      const el = frag(UI.card(it.n, S, { bar: true, cls: "g-enter", elapsed: now - it.born }));
      bind(el);
      stack.appendChild(el);
    }
  } else if (mode === "bundle") {
    const list = items.map((i) => i.n).reverse();
    const newest = items[items.length - 1];
    const html = UI.bundle(list, S, { open, bar: !open, elapsed: now - newest.born });
    let el = stack.querySelector(".gb:not(.g-leave)");
    if (!el) {
      el = frag(html);
      el.classList.add("g-enter");
      bind(el);
      stack.appendChild(el);
    } else {
      // podmiana zawartości bez ponownej animacji wejścia
      const nu = frag(html);
      el.innerHTML = nu.innerHTML;
      el.className = nu.className;
      if (fresh) { void el.offsetWidth; el.classList.add("bump"); }
    }
    if (hover) el.classList.add("paused");
  }
  stack.classList.toggle("paused", hover);
  layout();
}

function bind(el) {
  el.addEventListener("click", onClick);
}

function onClick(e) {
  const x = e.target.closest("[data-x]");
  if (x) { e.stopPropagation(); dismiss(x.dataset.x); return; }
  if (e.target.closest("[data-x-all]") || e.target.closest("[data-clear]")) { e.stopPropagation(); clearAll(); return; }
  if (e.target.closest("[data-fold]")) { e.stopPropagation(); open = false; restart(); render(); return; }
  const it = e.target.closest("[data-open]");
  if (it) { activate(it.dataset.open); return; }
  if (e.target.closest(".gb")) {
    // klik w paczkę: rozwiń listę i wybierz
    open = !open;
    if (!open) restart();
    render();
    return;
  }
  const card = e.target.closest(".gn[data-key]");
  if (card) activate(card.dataset.key);
}

function activate(key) {
  const it = byKey(key);
  if (!it) return;
  api("open_notice", { aumid: it.n.aumid, wid: it.n.wid });
  dismiss(key);
}

function dismiss(key) {
  items = items.filter((i) => i.n.key !== key);
  render();
}

function clearAll() {
  items = [];
  render();
}

/** po zwinięciu paczki odliczanie zaczyna się od nowa */
function restart() {
  const now = Date.now();
  items.forEach((i) => { i.born = now; });
}

function add(n) {
  items.push({ n, born: Date.now() });
  // w paczce liczy się najnowsze – starsze nie znikają osobno
  if (items.length > 60) items.shift();
  render(true);
}

// ───────── odliczanie ─────────
setInterval(() => {
  if (hover || open || !items.length) return;
  const now = Date.now();
  if (mode === "bundle") {
    const newest = items[items.length - 1];
    if (now - newest.born >= ms()) clearAll();
  } else {
    const before = items.length;
    items = items.filter((i) => now - i.born < ms());
    if (items.length !== before) render();
  }
}, 200);
setInterval(() => UI.refreshTimes(stack), 15000);

stack.addEventListener("mouseenter", () => {
  hover = true;
  pauseAt = Date.now();
  stack.classList.add("paused");
  stack.querySelectorAll(".gb").forEach((el) => el.classList.add("paused"));
});
stack.addEventListener("mouseleave", () => {
  hover = false;
  // czas spędzony z myszką nad kartą się nie liczy
  const d = Date.now() - pauseAt;
  items.forEach((i) => { i.born += d; });
  stack.classList.remove("paused");
  stack.querySelectorAll(".gb").forEach((el) => el.classList.remove("paused"));
});

// ───────── wejście Flint Studio ─────────
function splash(p) {
  const L = window.GlintI18n ? window.GlintI18n.L : (x) => x;
  stack.querySelectorAll(".fs-card").forEach((el) => el.remove());
  const el = document.createElement("div");
  el.className = "fs-card";
  el.innerHTML = `<div class="fs-glow"></div><div class="fs-in"><img src="flint/flint.svg" alt=""><b>Flint Studio</b><small>Glint</small>${p.updated ? `<em class="fs-upd">✨ ${L("Zaktualizowano do {v}", { v: p.version })}</em>` : ""}</div>`;
  let gone = false;
  const close = () => {
    if (gone) return;
    gone = true;
    el.classList.add("out");
    setTimeout(() => { el.remove(); layout(); }, 650);
  };
  el.addEventListener("click", close);
  stack.appendChild(el);
  layout();
  setTimeout(close, p.updated ? 2600 : 1300);
}

// ───────── start ─────────
(async () => {
  T.event.listen("settings-changed", (e) => { applySettings(e.payload); if (items.length) { stack.innerHTML = ""; mode = "none"; render(); } });
  T.event.listen("notice", (e) => add(e.payload));
  T.event.listen("splash", (e) => splash(e.payload));
  try {
    const h = await api("toast_hello");
    applySettings(h.settings);
    h.pending.forEach(add);
  } catch (e) {
    applySettings(S);
  }
})();
