"use strict";
// Glint – wspólny rysownik kart powiadomień (okienko + podgląd w ustawieniach).

(function () {
  const L = (s, v) => (window.GlintI18n ? window.GlintI18n.L(s, v) : s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const X = `<svg viewBox="0 0 10 10"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  const CHEV = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>`;

  function initials(name) {
    const w = String(name || "?").replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).filter(Boolean);
    if (!w.length) return "?";
    return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
  }

  function ago(ms) {
    const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
    if (s < 45) return L("teraz");
    const m = Math.round(s / 60);
    if (m < 60) return L("{m} min temu", { m });
    const d = new Date(ms);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  /** kolor akcentu karty zależnie od ustawień */
  function colorOf(n, settings) {
    if (settings && settings.accent === "theme") return "";
    return n.color || "";
  }
  const style = (n, settings, v = "--c") => { const c = colorOf(n, settings); return c ? `${v}:${esc(c)}` : v === "--ic" ? "--ic:var(--acc)" : ""; };

  function icon(n, cls = "") {
    return `<div class="gn-ico ${cls}">${n.logo ? `<img src="${esc(n.logo)}" alt="">` : esc(initials(n.app))}</div>`;
  }

  function bodyText(n, settings) {
    if (settings && settings.hide_body) return L("Nowe powiadomienie");
    return n.body || "";
  }

  /** pojedyncza karta */
  function card(n, settings, opts = {}) {
    const body = bodyText(n, settings);
    const title = settings && settings.hide_body ? n.app : n.title;
    return `<div class="gn ${opts.cls || ""}" data-key="${esc(n.key)}" style="${style(n, settings)}">
      <div class="grain"></div>
      ${icon(n)}
      <div class="gn-main">
        <div class="gn-hd"><span class="app">${esc(n.app)}</span><i class="dot"></i><span class="tm" data-at="${n.at}">${ago(n.at)}</span></div>
        <div class="gn-ttl">${esc(title)}</div>
        ${body ? `<div class="gn-bd">${esc(body)}</div>` : ""}
      </div>
      ${opts.noClose ? "" : `<button class="gn-x" data-x="${esc(n.key)}" title="${L("Zamknij")}">${X}</button>`}
      ${opts.bar ? `<div class="gn-bar"><i style="animation-delay:${-(opts.elapsed || 0)}ms"></i></div>` : ""}
    </div>`;
  }

  function apps(list) {
    const names = [];
    for (const n of list) if (!names.includes(n.app)) names.push(n.app);
    return names;
  }

  /** paczka kilku powiadomień; list – od najnowszego */
  function bundle(list, settings, opts = {}) {
    const latest = list[0];
    const names = apps(list);
    const who = names.length === 1 ? names[0] : names.length === 2 ? L("{a} i {b}", { a: names[0], b: names[1] }) : L(names.length - 2 === 1 ? "{a}, {b} i {n} inna" : "{a}, {b} i {n} inne", { a: names[0], b: names[1], n: names.length - 2 });
    const icons = [];
    const seen = new Set();
    for (const n of list) {
      if (seen.has(n.app)) continue;
      seen.add(n.app);
      icons.push(`<div class="gn-ico" style="${style(n, settings)}">${n.logo ? `<img src="${esc(n.logo)}" alt="">` : esc(initials(n.app))}</div>`);
      if (icons.length === 3) break;
    }
    const preview = settings && settings.hide_body ? L("Kliknij, żeby zobaczyć") : `${latest.title}${latest.body ? ": " + latest.body : ""}`;
    const items = list.map((n) => `
      <div class="gb-it" data-open="${esc(n.key)}" style="${style(n, settings, "--ic")}">
        ${icon(n, "sm")}
        <div class="gn-main">
          <div class="meta"><span>${esc(n.app)}</span> · <em class="tm" data-at="${n.at}" style="font-style:normal">${ago(n.at)}</em></div>
          <b>${esc(settings && settings.hide_body ? n.app : n.title)}</b>
          ${bodyText(n, settings) ? `<small>${esc(bodyText(n, settings))}</small>` : ""}
        </div>
        <button class="gn-x" data-x="${esc(n.key)}" title="${L("Zamknij")}">${X}</button>
      </div>`).join("");
    return `<div class="gb ${opts.open ? "open" : ""} ${opts.cls || ""}" data-bundle="1">
      <div class="gb-layers"><i></i><i></i></div>
      <div class="gn head-card" style="${style(latest, settings)}">
        <div class="grain"></div>
        <div class="gb-ics ${icons.length === 1 ? "one" : ""}">${icons.join("")}</div>
        <div class="gn-main">
          <div class="gn-hd"><span class="app">${esc(who)}</span></div>
          <div class="gn-ttl" style="display:flex;align-items:center;gap:8px"><span class="gb-count">${list.length}</span> ${L(list.length < 5 ? "nowe powiadomienia" : "nowych powiadomień")}</div>
          <div class="gn-bd gb-prev" style="-webkit-line-clamp:1">${esc(preview)}</div>
        </div>
        <div class="gb-list"><div>
          <div class="gb-items">${items}</div>
          <div class="gb-foot"><button data-clear>${L("Wyczyść wszystko")}</button><button class="pri" data-fold>${L("Zwiń")}</button></div>
        </div></div>
        <span class="gb-chev">${CHEV}</span>
        <button class="gn-x" data-x-all title="${L("Zamknij wszystkie")}">${X}</button>
        ${opts.bar ? `<div class="gn-bar"><i style="animation-delay:${-(opts.elapsed || 0)}ms"></i></div>` : ""}
      </div>
    </div>`;
  }

  /** odświeża napisy „teraz / 3 min temu” */
  function refreshTimes(root) {
    root.querySelectorAll("[data-at]").forEach((el) => { el.textContent = ago(+el.dataset.at); });
  }

  window.GlintUI = { esc, initials, ago, card, bundle, refreshTimes, X };
})();
