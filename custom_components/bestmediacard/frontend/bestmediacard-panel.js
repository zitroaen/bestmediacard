/* Best Media Card – parent panel (admin). Plain web component, no build step. */

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SVG = {
  back: "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
  chevron: "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",
  grip: "M7,19V17H9V19H7M11,19V17H13V19H11M15,19V17H17V19H15M7,15V13H9V15H7M11,15V13H13V15H11M15,15V13H17V15H15M7,11V9H9V11H7M11,11V9H13V11H11M15,11V9H17V11H15M7,7V5H9V7H7M11,7V5H13V7H11M15,7V5H17V7H15Z",
  folder: "M20,6H12L10,4H4A2,2 0 0,0 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V8A2,2 0 0,0 20,6Z",
  music: "M21,3V15.5A3.5,3.5 0 0,1 17.5,19A3.5,3.5 0 0,1 14,15.5A3.5,3.5 0 0,1 17.5,12C18.04,12 18.55,12.12 19,12.34V6.47L9,8.6V17.5A3.5,3.5 0 0,1 5.5,21A3.5,3.5 0 0,1 2,17.5A3.5,3.5 0 0,1 5.5,14C6.04,14 6.55,14.12 7,14.34V6L21,3Z",
  close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
};
const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SVG[name]}"/></svg>`;
const KIND = {
  track: "Titel", album: "Album", playlist: "Playlist", artist: "Künstler / Serie", audiobook: "Hörbuch",
  podcast: "Podcast", show: "Podcast", episode: "Folge", radio: "Radio", chapter: "Kapitel",
};
/** "album" for spotify://album/x, spotify:album:x, library://album/12, https://open.spotify.com/intl-de/album/x */
const kindOf = (uri) => {
  const m = String(uri || "").match(/[:/](track|album|playlist|artist|audiobook|podcast|show|episode|radio|chapter)[:/]/i);
  return m ? m[1].toLowerCase() : "";
};
const isLink = (text) => /^(https?:\/\/|[a-z][\w-]*:\/\/|spotify:)\S+$/i.test(String(text).trim());
// Same palette and order as the card.
const CAT_COLORS = ["#7c4dff", "#fb8c00", "#00a08a", "#e91e63", "#1e88e5", "#7cb342", "#f4b400", "#8d6e63"];
const NARROW = 800;
// Unsaved changes survive leaving the page inside Home Assistant (back gesture, other menu item).
let draft = null;

const uid = () =>
  (window.crypto && crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).slice(0, 12);

const SORT_LABEL = { natural: "Name (Folge 2 vor Folge 10)", year: "Jahr aufsteigend", year_desc: "Jahr absteigend", source: "Wie in der Quelle" };
const ORDER_LABEL = {
  auto: "Standard: Lieder darf das Kind mischen, Hörbücher nicht",
  child: "Kind entscheidet (Zufalls-Knopf)",
  fixed: "Immer der Reihe nach",
  random: "Immer zufällig",
};
const RESUME_LABEL = { inherit: "Wie übergeordneter Ordner", on: "Ja, an letzter Stelle fortsetzen", off: "Nein, immer von vorne" };
const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const SYMBOL_LABEL = { moon: "🌙 Mond (schläft gerade)", lock: "🔒 Schloss", hourglass: "⏳ Sanduhr (später wieder)" };
const MODE_LABEL = {
  lock: "Sichtbar, aber deutlich gesperrt (ausgegraut mit Symbol)",
  hide: "Ganz ausblenden",
};
const defaultSchedule = () => ({ enabled: true, mode: "lock", symbol: "moon", stop: false, windows: [{ days: [], from: "19:00", to: "07:00" }] });

/** Same rule as the backend: locked if now lies in one of the windows (over midnight allowed). */
function scheduleLocked(sched, now = new Date()) {
  if (!sched || !sched.enabled || !(sched.windows || []).length) return false;
  const mins = (t) => {
    const [h, m] = String(t || "0:0").split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const wd = (d) => (d.getDay() + 6) % 7; // Monday = 0
  const cur = now.getHours() * 60 + now.getMinutes();
  for (const w of sched.windows) {
    const days = w.days && w.days.length ? w.days : [0, 1, 2, 3, 4, 5, 6];
    const a = mins(w.from), b = mins(w.to);
    const today = wd(now), yesterday = (today + 6) % 7;
    if (b > a) {
      if (days.includes(today) && cur >= a && cur < b) return true;
    } else {
      if (days.includes(today) && cur >= a) return true;
      if (days.includes(yesterday) && cur < b) return true;
    }
  }
  return false;
}


/** Identifies a control across renders, so the keyboard focus can be restored. */
const fieldKey = (el) => (el.dataset && Object.keys(el.dataset).length ? JSON.stringify(el.dataset) : "");

class BestMediaCardPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = "content";
    this._sel = null;
    this._cfg = null;
    this._dirty = false;
    this._results = [];
    this._preview = this._previewKey = null;
    this._msg = "";
    this._groupBy = "folder"; // tree: "folder" | "category"
    this._ask = null; // open confirmation {title, text, yes}
    this._add = null; // open "add" dialog {parent, query, state}
    this._covers = {}; // node id -> {image, name, subtitle, missing}
    this._open = new Set(); // unfolded settings rows
    this._closed = new Set(); // folded folders
    this._scroll = {};
    this._picked = null; // Set of ids while selecting several entries
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._init();
  }

  set narrow(v) {
    this._narrow = v;
    const menu = this.shadowRoot.querySelector("ha-menu-button");
    if (menu) menu.narrow = v;
  }

  connectedCallback() {
    this._sizeObs = new ResizeObserver(([e]) => {
      const small = e.contentRect.width > 0 && e.contentRect.width < NARROW;
      if (small === this._small) return;
      this._small = small;
      if (this._cfg) this._render();
    });
    this._sizeObs.observe(this);
    this._onUnload = (e) => this._dirty && e.preventDefault();
    window.addEventListener("beforeunload", this._onUnload);
  }

  disconnectedCallback() {
    this._sizeObs?.disconnect();
    window.removeEventListener("beforeunload", this._onUnload);
    clearTimeout(this._toastTimer);
    draft = this._dirty ? this._cfg : null;
  }

  async _init() {
    this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
    this.shadowRoot.addEventListener("change", (e) => this._onChange(e));
    this.shadowRoot.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.id === "q") this._search();
      if (e.key === "Escape" && (this._ask || this._add)) {
        if (this._ask) this._ask = null;
        else this._add = null;
        this._render();
      }
      // rows are divs: make them usable with the keyboard
      if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("tnode")) {
        e.preventDefault();
        e.target.click();
      }
    });
    // typing enables "Speichern" right away, not only after leaving the field
    this.shadowRoot.addEventListener("input", (e) => {
      if (e.target.id === "q" && this._add) {
        // a pasted link needs no search: the button turns into "Übernehmen"
        const was = isLink(this._add.query);
        this._add.query = e.target.value;
        if (was !== isLink(e.target.value)) this._render();
      }
      const d = e.target.dataset;
      if (d.field || d.set || d.of || d.wf || d.cf) this._touch();
    });
    // Leaving a text field fires "change" between press and release of the next tap. Rendering
    // there would replace the tapped button and swallow the click, so wait until it is through.
    const press = () => {
      clearTimeout(this._pressTimer);
      this._pressing = true;
      this._pressTimer = setTimeout(release, 3000); // never get stuck
    };
    const release = () => {
      clearTimeout(this._pressTimer);
      this._pressTimer = setTimeout(() => {
        this._pressing = false;
        if (this._renderPending) this._render();
      }, 60);
    };
    this.shadowRoot.addEventListener("pointerdown", press);
    this.shadowRoot.addEventListener("pointerdown", (e) => this._dragStart(e));
    this.shadowRoot.addEventListener("toggle", (e) => {
      const key = e.target.dataset?.sec;
      if (key) this._open[e.target.open ? "add" : "delete"](key);
    }, true);
    this.shadowRoot.addEventListener("mousedown", press);
    for (const type of ["mouseup", "pointercancel", "pointerup"]) this.shadowRoot.addEventListener(type, release);
    await this._reload();
  }

  async _reload() {
    try {
      const res = await this._hass.callWS({ type: "bestmediacard/config/get" });
      this._cfg = res.config;
      this._usage = res.usage || {};
      this._locked = res.locked || [];
      this._dirty = false;
      if (draft) {
        this._cfg = draft;
        draft = null;
        this._dirty = true;
        this._msg = "Nicht gespeicherte Änderungen wiederhergestellt";
      }
      this._loadCovers();
    } catch (err) {
      this._msg = `Fehler beim Laden: ${err.message || err}`;
    }
    this._render();
  }

  /* ----------------------------------------------------------- helpers */

  _node(id) {
    return this._cfg.nodes.find((n) => n.id === id);
  }

  _children(parent) {
    return this._cfg.nodes.filter((n) => (n.parent ?? null) === parent).sort((a, b) => a.order - b.order);
  }

  _setPath(obj, path, value) {
    const keys = path.split(".");
    let o = obj;
    while (keys.length > 1) {
      const k = keys.shift();
      o[k] = o[k] || {};
      o = o[k];
    }
    o[keys[0]] = value;
  }

  async _loadCovers() {
    try {
      this._covers = { ...this._covers, ...(await this._hass.callWS({ type: "bestmediacard/covers" })) };
      this._renderSoon();
    } catch (err) {
      console.warn("bestmediacard: no covers", err);
    }
  }

  /** Can hold entries (automatic folders fill themselves). */
  _isManual(n) {
    return n.type === "folder" && (!n.source || n.source.type === "manual");
  }

  /** Folder in which something new should land: the selected one or the one around the selection. */
  _targetFolder() {
    const sel = this._sel ? this._node(this._sel) : null;
    if (!sel) return null;
    return this._isManual(sel) ? sel.id : sel.parent ?? null;
  }

  /** Move a node into a folder (null = start page) at a position (default: last). */
  _moveTo(id, parent, index = Infinity) {
    const node = this._node(id);
    if (!node || (parent && (this._withChildren(id).has(parent) || !this._isManual(this._node(parent))))) return false;
    const siblings = this._children(parent).filter((n) => n !== node);
    siblings.splice(Math.min(index, siblings.length), 0, node);
    node.parent = parent;
    siblings.forEach((n, i) => (n.order = i));
    this._touch();
    return true;
  }

  _addNode(type, parent, fields) {
    const node = {
      id: uid(), type, parent, name: "", image: "", order: 0, hidden: false, resume: "inherit", uri: "", category: "",
      limit: 0, source: { type: "manual", uri: "", sort: "natural" }, excluded: [], overrides: {}, ...fields,
    };
    this._cfg.nodes.push(node);
    this._moveTo(node.id, parent);
    this._closed.delete(parent);
    this._sel = node.id;
    this._add = null;
    this._results = [];
    this._touch();
    return node;
  }

  /** Create the right thing for a search hit or pasted link: series and playlists become self-filling folders. */
  _addMedia(uri, name, kind, image, parent) {
    const auto = kind === "artist" || kind === "playlist";
    const node = this._addNode(auto ? "folder" : "media", parent, {
      name: name || "",
      ...(auto ? { source: { type: kind, uri, sort: kind === "playlist" ? "source" : "natural" } } : { uri }),
    });
    if (image) this._covers[node.id] = { image };
    else this._pendingCovers = true; // known to the server after saving
  }

  _touch() {
    this._dirty = true;
    this._msg = "";
    const save = this.shadowRoot.querySelector('[data-act="save"]');
    if (save) save.disabled = false;
  }

  /* ------------------------------------------------------------ render */

  /** Render after a field changed: not in the middle of a tap (see _init). */
  _renderSoon() {
    if (this._pressing) this._renderPending = true;
    else this._render();
  }

  _render() {
    this._renderPending = false;
    const root = this.shadowRoot;
    if (!this._cfg) {
      root.innerHTML = `<div style="padding:24px">${esc(this._msg || "Lade …")}</div>`;
      return;
    }
    // everything is drawn anew: remember scroll positions and the focused field
    root.querySelectorAll("[data-scroll]").forEach((el) => (this._scroll[el.dataset.scroll] = el.scrollTop));
    const focus = root.activeElement;
    const focusKey = focus && (focus.id === "q" ? "#q" : fieldKey(focus));
    const caret = focus && focus.type === "text" ? focus.selectionStart : null;

    const sel = this._tab === "content" && this._sel ? this._node(this._sel) : null;
    const detail = !!(this._small && sel); // phone: list OR details, never both below each other
    const tabs = [
      ["content", "Inhalte"],
      ["categories", "Kategorien"],
      ["settings", "Einstellungen"],
    ]
      .map(([k, l]) => `<button class="tab ${this._tab === k ? "on" : ""}" data-act="tab" data-tab="${k}">${l}</button>`)
      .join("");
    let body = "";
    if (this._tab === "content") body = this._renderContent(sel, detail);
    if (this._tab === "categories") body = `<div class="scroll" data-scroll="categories">${this._renderCategories()}</div>`;
    if (this._tab === "settings") body = `<div class="scroll" data-scroll="settings">${this._renderSettings()}</div>`;

    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="page ${this._small ? "small" : ""}">
        <div class="head">
          ${
            detail
              ? `<button class="icon" data-act="back" aria-label="Zurück zur Liste">${svg("back")}</button>`
              : "<ha-menu-button></ha-menu-button>"
          }
          <h1>${esc(detail ? sel.name || "Ohne Namen" : "Kinder-Player")}</h1>
          ${detail ? "" : `<div class="tabs">${tabs}</div>`}
          <button class="primary" data-act="save" ${this._dirty ? "" : "disabled"}>Speichern</button>
        </div>
        <div class="body">${body}</div>
      </div>
      ${this._msg ? `<div class="toast" role="status">${esc(this._msg)}</div>` : ""}
      ${this._add ? this._renderAdd() : ""}
      ${
        this._ask
          ? `<div class="ask" data-act="ask-no"><div class="askbox" role="alertdialog" aria-modal="true" data-act="noop">
              <h2>${esc(this._ask.title)}</h2><p>${esc(this._ask.text)}</p>
              <div class="row"><button data-act="ask-no">Abbrechen</button>
              <button class="danger solid" data-act="ask-yes">Löschen</button></div></div></div>`
          : ""
      }`;
    const menu = root.querySelector("ha-menu-button");
    if (menu) {
      menu.hass = this._hass;
      menu.narrow = this._narrow;
    }
    root.querySelectorAll("[data-scroll]").forEach((el) => (el.scrollTop = this._scroll[el.dataset.scroll] || 0));
    if (focusKey) {
      const el =
        focusKey === "#q" ? root.getElementById("q") : [...root.querySelectorAll("input,select,button")].find((x) => fieldKey(x) === focusKey);
      if (el) {
        el.focus({ preventScroll: true });
        if (caret !== null && el.type === "text") el.setSelectionRange(caret, caret);
      }
    }
    // messages about success disappear by themselves, errors stay until the next action
    clearTimeout(this._toastTimer);
    if (this._msg && !/fehlgeschlagen|Fehler|…$/.test(this._msg))
      this._toastTimer = setTimeout(() => {
        this._msg = "";
        root.querySelector(".toast")?.remove();
      }, 3500);
  }

  _renderTree(parent, depth) {
    return this._children(parent)
      .map((n) => {
        const manual = this._isManual(n);
        const kids = manual && !this._closed.has(n.id) ? this._renderTree(n.id, depth + 1) : "";
        const empty = manual && !this._closed.has(n.id) && !kids ? `<div class="hint none" style="margin-left:${depth * 24 + 60}px">leer</div>` : "";
        return this._renderRow(n, depth) + kids + empty;
      })
      .join("");
  }

  _cover(n, cls = "cov") {
    const url = n.image || this._covers[n.id]?.image;
    const ico = this._isManual(n) ? "folder" : "music";
    return `<span class="${cls} ${url ? "" : "none"}">${url ? `<img src="${esc(url)}" alt="" loading="lazy" draggable="false">` : svg(ico)}</span>`;
  }

  /** What it is, in words: "Ordner · 5", "Playlist, füllt sich automatisch", "Album". */
  _kindText(n) {
    if (this._isManual(n)) return `Ordner · ${this._children(n.id).length}`;
    if (n.type === "folder") return `${KIND[n.source.type] || "Quelle"} · automatisch`;
    return n.uri ? KIND[kindOf(n.uri)] || "Eintrag" : "Noch kein Inhalt gewählt";
  }

  /** Selected nodes without those whose folder is selected as well (they come along anyway). */
  _pickedRoots() {
    const inside = new Set();
    for (const id of this._picked) for (const x of this._withChildren(id)) if (x !== id) inside.add(x);
    return [...this._picked].map((id) => this._node(id)).filter((n) => n && !inside.has(n.id));
  }

  _renderBulk() {
    const n = this._picked.size;
    const off = n ? "" : "disabled";
    const cats = this._cfg.categories || [];
    const all = [...this._picked].map((id) => this._node(id)).filter(Boolean);
    const hidden = n && all.every((x) => x.hidden);
    return `<div class="bulk" role="toolbar" aria-label="Aktionen für die Auswahl">
      <div class="row"><b>${n} ausgewählt</b>
        <button data-act="pick-all">${n === this._cfg.nodes.length ? "Keine" : "Alle"}</button>
        <button class="cta" data-act="pick-end">Fertig</button></div>
      <div class="row">
        ${
          cats.length
            ? `<select data-bulk="category" ${off} aria-label="Kategorie zuweisen"><option value="-">Kategorie …</option>
                <option value="">Keine / wie Ordner</option>${cats.map((c) => `<option value="${esc(c.id)}">${esc(this._catLabel(c))}</option>`).join("")}</select>`
            : ""
        }
        ${this._renderFolderSelect("-", null, `data-bulk="place" ${off} aria-label="Verschieben"`).replace('<option value="">', '<option value="-" selected>Verschieben …</option><option value="">')}
        <button data-act="bulk-hide" data-hide="${hidden ? "" : "1"}" ${off}>${hidden ? "Einblenden" : "Ausblenden"}</button>
        <button class="danger" data-act="bulk-delete" ${off}>Löschen</button></div></div>`;
  }

  _renderRow(n, depth, extra = "") {
    const cat = this._groupBy === "folder" && this._cat(n.category);
    const timed = n.schedule && n.schedule.enabled;
    const info = [
      extra || this._kindText(n),
      cat && this._catLabel(cat),
      n.limit && `⏳ ${n.limit} Min.`,
      timed && (scheduleLocked(n.schedule) ? "🌙 gesperrt" : "⏰ Zeiten"),
      n.hidden && "ausgeblendet",
      this._covers[n.id]?.missing && "⚠️ nicht gefunden",
    ].filter(Boolean);
    const folder = this._isManual(n) && this._groupBy === "folder";
    const shut = this._closed.has(n.id);
    const picked = this._picked?.has(n.id);
    return `<div class="tnode ${(this._picked ? picked : n.id === this._sel) ? "sel" : ""} ${n.hidden ? "hid" : ""}" style="--d:${depth}" tabindex="0"
      ${this._picked ? `role="checkbox" aria-checked="${!!picked}" data-act="pick-row"` : 'role="button" data-act="select"'} data-id="${esc(n.id)}">
      ${
        this._picked
          ? `<span class="tick ${picked ? "on" : ""}">${picked ? "✓" : ""}</span>`
          : this._groupBy === "folder"
          ? `<span class="grip" data-act="noop" data-grip="${esc(n.id)}" title="Ziehen zum Verschieben">${svg("grip")}</span>`
          : ""
      }
      ${this._cover(n)}
      <span class="tname"><b>${esc(n.name || this._covers[n.id]?.name || "Ohne Namen")}</b><small>${esc(info.join(" · "))}</small></span>
      ${
        folder
          ? `<button class="icon fold ${shut ? "" : "open"}" data-act="fold" data-id="${esc(n.id)}" aria-expanded="${!shut}"
              aria-label="Ordner ${shut ? "aufklappen" : "zuklappen"}">${svg("chevron")}</button>`
          : ""
      }</div>`;
  }

  /** Everything that can be played, grouped by category (own one or inherited from the folder). */
  _renderByCategory() {
    const nodes = this._cfg.nodes.filter((n) => !this._isManual(n));
    const known = this._cfg.categories || [];
    return [...known, { id: "", name: "Ohne Kategorie", emoji: "" }]
      .map((c) => {
        const rows = nodes
          .filter((n) => this._effectiveCat(n) === c.id)
          .map((n) => this._renderRow(n, 0, n.parent && this._node(n.parent) ? `in ${this._node(n.parent).name || "Ordner"}` : ""))
          .join("");
        if (!rows && !c.id) return "";
        return `<div class="tarea" style="--c:${c.id ? esc(this._catColor(c)) : "var(--divider-color)"}"><div class="tgroup">${esc(this._catLabel(c))}</div>${rows || '<p class="hint">Noch nichts zugeordnet.</p>'}</div>`;
      })
      .join("");
  }

  _cat(id) {
    return id ? (this._cfg.categories || []).find((c) => c.id === id) : undefined;
  }

  _catColor(c) {
    const i = (this._cfg.categories || []).indexOf(c);
    return c.color || CAT_COLORS[Math.max(0, i) % CAT_COLORS.length];
  }

  _catLabel(c) {
    return `${c.emoji ? c.emoji + " " : ""}${c.name || "Ohne Namen"}`;
  }

  /** Same rule as the backend: own category, otherwise the one of the nearest folder above. */
  _effectiveCat(n) {
    const seen = new Set();
    while (n && !seen.has(n.id)) {
      seen.add(n.id);
      if (this._cat(n.category)) return n.category;
      n = n.parent ? this._node(n.parent) : null;
    }
    return "";
  }

  /** Category as chips; `inherited` = category id that applies when nothing is chosen. */
  _renderCatSelect(value, inherited, ovr = "") {
    const cats = this._cfg.categories || [];
    if (!cats.length)
      return `<label>Kategorie</label><button data-act="tab" data-tab="categories">Kategorien anlegen</button>`;
    const inh = this._cat(inherited);
    const chip = (id, label) =>
      `<button class="chip ${(this._cat(value) ? value : "") === id ? "on" : ""}" data-act="set-cat" data-cat="${esc(id)}" data-ovr="${esc(ovr)}"
        aria-pressed="${(this._cat(value) ? value : "") === id}">${esc(label)}</button>`;
    return `<label>Kategorie</label><div class="chips">
      ${chip("", inh ? `Wie Ordner (${this._catLabel(inh)})` : "Keine")}${cats.map((c) => chip(c.id, this._catLabel(c))).join("")}</div>`;
  }

  /** Minutes per day until playback stops and the content is locked until midnight. */
  _renderLimit(limit, usedSeconds, attrs, what) {
    const used = Math.round((usedSeconds || 0) / 60);
    return `<label>Tageslimit in Minuten (leer = kein Limit)</label>
      <input type="number" inputmode="numeric" min="0" max="1440" step="5" ${attrs} value="${limit || ""}" placeholder="kein Limit">
      <p class="hint">${limit ? `Heute gehört: ${used} von ${limit} Min. ` : ""}Danach stoppt die Wiedergabe und ${what} ist bis Mitternacht mit ⏳ gesperrt.</p>`;
  }

  _renderCategories() {
    const cats = this._cfg.categories || [];
    const rows = cats
      .map((c, i) => {
        const count = this._cfg.nodes.filter((n) => n.category === c.id).length;
        return `<div class="catrow">
          <input type="color" data-cf="color" data-i="${i}" value="${esc(this._catColor(c))}" aria-label="Farbe" title="Farbe der Kategorie">
          <input class="emo" data-cf="emoji" data-i="${i}" value="${esc(c.emoji)}" placeholder="🎧" aria-label="Emoji" maxlength="16">
          <input data-cf="name" data-i="${i}" value="${esc(c.name)}" placeholder="z. B. Hörspiele" aria-label="Name">
          <label class="lim">Limit <input type="number" inputmode="numeric" min="0" max="1440" step="5" data-cf="limit" data-i="${i}"
            value="${c.limit || ""}" placeholder="–" aria-label="Tageslimit in Minuten"> Min./Tag</label>
          <small>${(this._locked || []).includes(c.id) ? "🔒 gerade gesperrt · " : ""}${count} zugeordnet${c.limit ? ` · heute ${Math.round((this._usage?.categories?.[c.id] || 0) / 60)} Min.` : ""}</small>
          <button data-act="cat-move" data-i="${i}" data-dir="-1" aria-label="Nach oben" ${i ? "" : "disabled"}>↑</button>
          <button data-act="cat-move" data-i="${i}" data-dir="1" aria-label="Nach unten" ${i < cats.length - 1 ? "" : "disabled"}>↓</button>
          <button class="danger" data-act="cat-del" data-i="${i}" aria-label="Kategorie löschen">✕</button></div>`;
      })
      .join("");
    return `<div class="panel"><h2>Kategorien</h2>
      <p class="hint">Die Karte gruppiert die Kacheln danach, in dieser Reihenfolge. Zuordnen kannst du sie bei jedem
      Ordner und Eintrag. Ein Ordner gibt seine Kategorie an alles darin weiter. Für jede Kategorie gibt es außerdem
      einen Sensor mit der Hörzeit von heute.</p>
      <p class="hint">Limit: Ist die Zeit für heute aufgebraucht, stoppt die Wiedergabe und alles in der Kategorie ist
      bis Mitternacht mit ⏳ gesperrt. Leer = kein Limit.</p>
      <p class="hint">Sperren: Für jede Kategorie gibt es in Home Assistant den Schalter „Sperre Kategorie …“, fürs Dashboard und für Automationen.</p>
      ${rows}
      <button data-act="cat-add">+ Kategorie</button></div>`;
  }

  _renderContent(sel, detail) {
    const cats = (this._cfg.categories || []).length;
    if (!cats) this._groupBy = "folder";
    const tree = this._groupBy === "category" ? this._renderByCategory() : this._renderTree(null, 0);
    const list = `<div class="panel tree" data-scroll="tree">
        <div class="bar">
          ${this._picked ? "" : `<button class="cta" data-act="add">+ Hinzufügen</button>`}
          ${!this._picked && this._cfg.nodes.length > 1 ? '<button data-act="pick-start">Auswählen</button>' : ""}
          ${
            cats && this._cfg.nodes.length
              ? `<div class="chips"><button class="chip ${this._groupBy === "folder" ? "on" : ""}" data-act="group" data-by="folder">Ordner</button>
                 <button class="chip ${this._groupBy === "category" ? "on" : ""}" data-act="group" data-by="category">Kategorien</button></div>`
              : ""
          }
        </div>
        <div class="nodes">${tree}</div>
        ${
          this._cfg.nodes.length
            ? ""
            : `<div class="empty">${svg("music")}<b>Noch nichts da</b><p>Tippe auf „+ Hinzufügen“ und suche z. B. nach einer Hörspielserie.</p></div>`
        }
      </div>`;
    const editor = sel
      ? `<div class="panel editor" data-scroll="detail-${esc(sel.id)}">${this._renderEditor(sel)}</div>`
      : `<div class="panel editor"><div class="empty">${svg("folder")}<b>Nichts ausgewählt</b>
          <p>Wähle links einen Eintrag, um ihn zu bearbeiten. Zum Sortieren und Verschieben ziehst du ihn am Griff.</p></div></div>`;
    const bulk = this._picked ? this._renderBulk() : "";
    if (this._small) return detail ? editor : `<div class="stack">${list}${bulk}</div>`;
    return `<div class="cols">${list}${this._picked ? `<div class="panel editor">${bulk}<p class="hint">Tippe links alle Einträge an, die du gemeinsam ändern möchtest. Ein Ordner nimmt seinen Inhalt mit.</p></div>` : editor}</div>`;
  }

  /** Search first: a hit brings name, cover and type along. Links can be pasted into the same field. */
  _renderAdd() {
    const { query, parent, state } = this._add;
    const link = isLink(query);
    const hits = this._results
      .map(
        (r, i) => `<button class="res" data-act="pick" data-i="${i}">
          ${r.image ? `<img src="${esc(r.image)}" alt="" loading="lazy">` : `<span class="ph"></span>`}
          <span class="rt"><b>${esc(r.name)}</b><small>${esc(
            [KIND[r.media_type] || r.media_type, r.subtitle, ["artist", "playlist"].includes(r.media_type) && "füllt sich automatisch"]
              .filter(Boolean)
              .join(" · ")
          )}</small></span><span class="plus">+</span></button>`
      )
      .join("");
    return `<div class="ask add" data-act="add-close"><div class="askbox wide" role="dialog" aria-modal="true" aria-label="Hinzufügen" data-act="noop">
      <div class="dhead"><h2>${this._add.replace ? "Inhalt wählen" : "Hinzufügen"}</h2>
        <button class="icon" data-act="add-close" aria-label="Schließen">${svg("close")}</button></div>
      <div class="row"><input type="text" id="q" value="${esc(query)}" placeholder="Serie, Album, Lied oder Link" autocomplete="off" enterkeyhint="search">
        <button class="cta" data-act="${link ? "add-link" : "search"}">${link ? "Übernehmen" : "Suchen"}</button></div>
      ${
        this._add.replace
          ? ""
          : `<div class="row into"><span>Kommt in</span>${this._renderFolderSelect(parent, null, 'data-add="parent"')}</div>`
      }
      <div class="results" data-scroll="results">${
        state ? `<p class="hint">${esc(state)}</p>` : hits || '<p class="hint">Sucht in Spotify und eurer lokalen Bibliothek. Einen Link aus Spotify kannst du oben einfügen.</p>'
      }</div>
      ${this._add.replace ? "" : '<button class="ghost" data-act="add-folder">Leeren Ordner anlegen</button>'}
    </div></div>`;
  }

  /** Same rule as the backend: own setting, otherwise the nearest folder above. */
  _effectiveAfter(n) {
    const seen = new Set();
    while (n && !seen.has(n.id)) {
      seen.add(n.id);
      if (n.after && n.after !== "inherit") return n.after === "continue";
      n = n.parent ? this._node(n.parent) : null;
    }
    return false;
  }

  /** What happens after a tile: nothing, or the other tiles of the folder. */
  _renderAfter(value, inherited, attrs, folder) {
    const opts = {
      inherit: `Wie ${folder ? "übergeordnet" : "der Ordner"} (${inherited ? "Rest weiterspielen" : "nichts mehr"})`,
      stop: "Danach nichts mehr spielen",
      continue: "Danach den Rest weiterspielen",
    };
    return `<label>${folder ? "Nach jeder Kachel in diesem Ordner" : "Wenn der Eintrag zu Ende ist"}</label>
      <select ${attrs}>${Object.entries(opts)
        .map(([k, l]) => `<option value="${k}" ${k === (value || "inherit") ? "selected" : ""}>${esc(l)}</option>`)
        .join("")}</select>`;
  }

  /** All folders something can be put into; `moving` = node that cannot go into itself. */
  _renderFolderSelect(value, moving, attrs) {
    const blocked = moving ? this._withChildren(moving) : new Set();
    const rows = [];
    const walk = (parent, depth) =>
      this._children(parent).forEach((n) => {
        if (!this._isManual(n) || blocked.has(n.id)) return;
        rows.push([n.id, `${"\u2003".repeat(depth)}${n.name || "Ohne Namen"}`]);
        walk(n.id, depth + 1);
      });
    walk(null, 1);
    return `<select ${attrs}><option value="">Startseite</option>${rows
      .map(([id, l]) => `<option value="${esc(id)}" ${id === value ? "selected" : ""}>${esc(l)}</option>`)
      .join("")}</select>`;
  }

  _select(name, path, value, labels) {
    return `<select data-field="${path}">${Object.entries(labels)
      .map(([k, l]) => `<option value="${k}" ${k === value ? "selected" : ""}>${esc(l)}</option>`)
      .join("")}</select>`;
  }

  /** Editor for locked time windows. `ovr` = uri of an entry in an automatic folder (optional). */
  _renderSchedule(sched, ovr = "") {
    const o = ovr ? ` data-ovr="${esc(ovr)}"` : "";
    if (!sched || !sched.enabled) {
      return `${ovr ? "<h3>⏰ Zeitsteuerung</h3>" : ""}
        <p class="hint">Zu bestimmten Zeiten nicht verfügbar machen, z. B. abends ab 19 Uhr.</p>
        <button data-act="sched-on"${o}>Zeitsteuerung einrichten</button>`;
    }
    const locked = scheduleLocked(sched);
    const windows = (sched.windows || [])
      .map((w, i) => {
        const chips = DAYS.map((d, di) => {
          const on = !w.days || !w.days.length || w.days.includes(di);
          return `<button class="chip ${on ? "on" : ""}" data-act="sched-day" data-w="${i}" data-d="${di}"${o}>${d}</button>`;
        }).join("");
        return `<div class="win">
          <div class="chips">${chips}</div>
          <div class="row">
            <span>von</span><input type="time" data-wf="from" data-w="${i}" value="${esc(w.from)}"${o}>
            <span>bis</span><input type="time" data-wf="to" data-w="${i}" value="${esc(w.to)}"${o}>
            <button class="danger" data-act="sched-win-del" data-w="${i}"${o}>✕</button>
          </div></div>`;
      })
      .join("");
    return `<h3>${ovr ? "⏰ Zeitsteuerung " : ""}<span class="status ${locked ? "off" : "on"}">${locked ? "gerade gesperrt" : "gerade verfügbar"}</span></h3>
      <label class="cb"><input type="checkbox" data-sf="enabled" checked${o}> aktiv</label>
      <label>Gesperrte Zeiten (über Mitternacht geht, z. B. 19:00 bis 07:00)</label>
      ${windows}
      <button data-act="sched-win-add"${o}>+ Sperrzeit</button>
      <label>Während der Sperrzeit</label>
      <select data-sf="mode"${o}>${Object.entries(MODE_LABEL)
        .map(([k, l]) => `<option value="${k}" ${k === sched.mode ? "selected" : ""}>${esc(l)}</option>`)
        .join("")}</select>
      ${
        sched.mode === "hide"
          ? ""
          : `<label>Symbol für die Kinder</label><select data-sf="symbol"${o}>${Object.entries(SYMBOL_LABEL)
              .map(([k, l]) => `<option value="${k}" ${k === sched.symbol ? "selected" : ""}>${esc(l)}</option>`)
              .join("")}</select>`
      }
      <label class="cb"><input type="checkbox" data-sf="stop" ${sched.stop ? "checked" : ""}${o}>
        Laufende Wiedergabe anhalten, wenn die Sperre beginnt</label>`;
  }

  _schedTarget(node, ovr, create = true) {
    if (!ovr) return node;
    node.overrides = node.overrides || {};
    if (!node.overrides[ovr] && create) node.overrides[ovr] = { name: "", image: "", schedule: {} };
    return node.overrides[ovr];
  }

  _renderOverride(n) {
    const uri = this._ovrUri;
    if (!uri || !this._preview || this._preview.id !== n.id) return "";
    const item = this._preview.items.find((c) => c.uri === uri);
    if (!item) return "";
    const ov = (n.overrides || {})[uri] || { name: "", image: "", schedule: {} };
    return `<div class="panel sub">
      <div class="spkhead"><b>Eintrag anpassen: ${esc(item.name)}</b>
        <button data-act="ovr-close">Fertig</button></div>
      <label>Anderer Name (leer = aus der Quelle)</label>
      <input data-of="name" data-ovr="${esc(uri)}" value="${esc(ov.name)}" placeholder="${esc(item.name)}">
      <label>Anderes Bild (leer = Cover aus der Quelle)</label>
      <input data-of="image" data-ovr="${esc(uri)}" value="${esc(ov.image)}" placeholder="/local/kinder/bild.png">
      ${this._renderCatSelect(ov.category, this._effectiveCat(n), uri)}
      ${this._renderLimit(ov.limit, this._usage?.nodes?.[`${n.id}::${uri}`], `data-of="limit" data-ovr="${esc(uri)}"`, "der Eintrag")}
      ${this._renderAfter(ov.after, this._effectiveAfter(n), `data-of="after" data-ovr="${esc(uri)}"`, false)}
      ${this._renderSchedule(ov.schedule, uri)}
      <div class="row actions"><button class="danger" data-act="ovr-reset" data-uri="${esc(uri)}">Anpassung entfernen</button></div>
    </div>`;
  }

  /** One settings row: title and current value visible, controls inside. */
  _section(key, title, value, content) {
    return `<details class="sec" data-sec="${key}" ${this._open.has(key) ? "open" : ""}>
      <summary><span>${title}</span><small>${esc(value)}</small>${svg("chevron")}</summary><div class="in">${content}</div></details>`;
  }

  _schedText(sc) {
    if (!sc || !sc.enabled) return "immer verfügbar";
    const w = (sc.windows || [])[0];
    if (!w) return "keine Sperrzeit";
    const more = sc.windows.length > 1 ? ` und ${sc.windows.length - 1} weitere` : "";
    return `gesperrt ${w.from}–${w.to}${more}`;
  }

  _renderEditor(n) {
    const manual = this._isManual(n);
    const src = n.source || { type: "manual", uri: "", sort: "natural" };
    const dynamic = n.type === "folder" && !manual;
    const uri = dynamic ? src.uri : n.uri;
    const kind = dynamic ? src.type : kindOf(uri);
    const what = n.type === "folder" ? "der ganze Ordner" : "der Eintrag";
    const siblings = this._children(n.parent ?? null);
    const used = Math.round((this._usage?.nodes?.[n.id] || 0) / 60);

    let source = "";
    if (!manual) {
      // playlist, artist and album can be one tile or a folder with one tile per title/episode
      const both = ["playlist", "artist", "album"].includes(kind);
      source = `${
        both
          ? `<label>Auf der Karte</label><div class="segm">
              <button class="${dynamic ? "" : "on"}" data-act="as" data-as="media" aria-pressed="${!dynamic}">Eine Kachel<small>spielt alles ab</small></button>
              <button class="${dynamic ? "on" : ""}" data-act="as" data-as="folder" aria-pressed="${dynamic}">Ordner<small>${
                kind === "artist" ? "ein Album pro Kachel" : "ein Titel pro Kachel"
              }</small></button></div>`
          : ""
      }${dynamic ? `<label>Sortierung</label>${this._select("sort", "source.sort", src.sort, SORT_LABEL)}` : ""}`;
    }

    let preview = "";
    if (dynamic) {
      const mine = this._preview && this._preview.id === n.id;
      if (!mine && src.uri) this._autoPreview(n);
      const list = mine
        ? this._preview.items
            .map((c) => {
              const hidden = (n.excluded || []).includes(c.uri);
              const ov = (n.overrides || {})[c.uri];
              const timed = ov && ov.schedule && ov.schedule.enabled;
              const mark = `${timed ? (scheduleLocked(ov.schedule) ? "🌙 " : "⏰ ") : ""}${ov && ov.limit ? "⏳ " : ""}`;
              return `<div class="pv ${hidden ? "hid" : ""} ${this._ovrUri === c.uri ? "sel" : ""}">
                <label class="pvimg"><input type="checkbox" data-act="toggle-ex" data-uri="${esc(c.uri)}" ${hidden ? "" : "checked"} aria-label="Anzeigen: ${esc(c.name)}">
                ${c.image || (ov && ov.image) ? `<img src="${esc((ov && ov.image) || c.image)}" alt="" loading="lazy">` : `<span class="ph"></span>`}</label>
                <span>${mark}${esc((ov && ov.name) || c.name)}</span>
                <button class="mini" data-act="ovr-edit" data-uri="${esc(c.uri)}">Anpassen</button></div>`;
            })
            .join("") || '<p class="hint">Keine Einträge gefunden.</p>'
        : `<p class="hint">${src.uri ? "Lade Inhalt …" : "Noch keine Quelle gewählt."}</p>`;
      preview = `<h3>Inhalt</h3>
        <p class="hint">Haken entfernen blendet eine Kachel aus. „Anpassen“ ändert Name, Bild, Kategorie, Limit oder Zeiten einzelner Kacheln.</p>
        ${this._renderOverride(n)}
        <div class="pvlist">${list}</div>`;
    }

    return `
      <div class="hero">${this._cover(n, "big")}
        <div class="hf"><label>Name</label>
          <input type="text" data-field="name" value="${esc(n.name)}" placeholder="${esc(this._covers[n.id]?.name || "Name")}">
          <small class="hint">${esc(this._kindText(n))}</small></div></div>
      ${
        manual
          ? `<button class="cta" data-act="add">+ Hier hinzufügen</button>`
          : `<button data-act="replace">${uri ? "Anderen Inhalt wählen" : "Inhalt wählen"}</button>`
      }
      ${source}
      ${this._renderCatSelect(n.category, this._effectiveCat(n.parent ? this._node(n.parent) : null))}
      <label>Liegt in</label>
      <div class="row">${this._renderFolderSelect(n.parent ?? "", n.id, 'data-place="1"')}
        <button data-act="move" data-dir="-1" aria-label="Nach oben" ${siblings[0] === n ? "disabled" : ""}>↑</button>
        <button data-act="move" data-dir="1" aria-label="Nach unten" ${siblings[siblings.length - 1] === n ? "disabled" : ""}>↓</button></div>
      <div class="secs">
        ${this._section("limit", "Tageslimit", n.limit ? `${n.limit} Min. · heute ${used}` : "kein Limit", this._renderLimit(n.limit, this._usage?.nodes?.[n.id], 'data-field="limit"', what))}
        ${this._section(
          "sched",
          "Zeitsteuerung",
          this._schedText(n.schedule),
          this._renderSchedule(n.schedule) + (n.type === "folder" ? '<p class="hint">Gilt für alles in diesem Ordner.</p>' : "")
        )}
        ${this._section(
          "after",
          "Weiterspielen",
          (this._effectiveAfter(n) ? "danach der Rest" : "danach Schluss") +
            ({ child: ", Kind mischt", fixed: ", der Reihe nach", random: ", zufällig" }[n.order_mode] || ""),
          this._renderAfter(n.after, n.parent ? this._effectiveAfter(this._node(n.parent)) : false, 'data-field="after"', n.type === "folder") +
            `<p class="hint">„Rest“ sind die anderen ${
              dynamic ? "Kacheln dieses Ordners" : "Einträge im selben Ordner mit derselben Kategorie"
            }: erst die folgenden, dann die davor. Gesperrte und ausgeblendete werden übersprungen.</p>
            <label>Reihenfolge</label>${this._select("order_mode", "order_mode", n.order_mode || "auto", ORDER_LABEL)}
            <p class="hint">Darf das Kind entscheiden, erscheint der Zufalls-Knopf im Player und oben im geöffneten Ordner.</p>`
        )}
        ${this._section("resume", "Fortsetzen", { inherit: "wie übergeordnet", on: "an letzter Stelle", off: "immer von vorne" }[n.resume || "inherit"], this._select("resume", "resume", n.resume || "inherit", RESUME_LABEL))}
        ${this._section(
          "more",
          "Erweitert",
          [n.image && "eigenes Bild", n.hidden && "ausgeblendet"].filter(Boolean).join(", ") || (manual ? "Bild, Sichtbarkeit" : "Bild, Link, Sichtbarkeit"),
          `<label>Eigenes Bild (leer = Cover automatisch)</label>
           <input type="text" data-field="image" value="${esc(n.image)}" placeholder="/local/kinder/bild.png oder https://…">
           ${manual ? "" : `<label>Link (URI)</label><input type="text" data-field="${dynamic ? "source.uri" : "uri"}" value="${esc(uri)}" placeholder="spotify:album:… oder https://open.spotify.com/…">`}
           <label class="cb"><input type="checkbox" data-field="hidden" ${n.hidden ? "checked" : ""}> Auf der Karte ausblenden</label>`
        )}
      </div>
      ${preview}
      <button class="danger wide" data-act="delete">Löschen</button>`;
  }

  _renderSettings() {
    const s = this._cfg.settings || {};
    return `
      <div class="panel">
        <h2>Fortsetzen</h2>
        <label class="cb"><input type="checkbox" data-set="default_resume" ${s.default_resume ? "checked" : ""}>
          Standard: an letzter Stelle fortsetzen (gilt, wenn Ordner/Eintrag „wie übergeordnet“ steht)</label>
      </div>
      <div class="panel">
        <h2>Wenn eine Kategorie per Schalter gesperrt wird</h2>
        <label class="cb"><input type="checkbox" data-set="category_lock_stops" ${s.category_lock_stops === false ? "" : "checked"}>
          Laufende Wiedergabe aus dieser Kategorie anhalten</label>
      </div>
      <div class="panel">
        <h2>Nach dem Ende</h2>
        <label class="cb"><input type="checkbox" data-set="no_autoplay" ${s.no_autoplay === false ? "" : "checked"}>
          Nichts anderes abspielen</label>
        <p class="hint">Music Assistant kann nach dem letzten Kapitel ähnliche Titel anhängen („Don't stop the music“).
        Startet das Kind etwas über die Karte, wird das für diesen Player abgeschaltet und wieder eingeschaltet,
        sobald ihr dort etwas anderes hört.</p>
      </div>
      <div class="panel">
        <h2>Wenn das Tageslimit erreicht ist</h2>
        <select data-set="limit_end" aria-label="Wenn das Tageslimit erreicht ist">${Object.entries({
          now: "Sofort stoppen",
          chapter: "Laufendes Kapitel oder Lied zu Ende spielen",
          episode: "Ganze Folge zu Ende spielen",
        })
          .map(([k, l]) => `<option value="${k}" ${k === (s.limit_end || "now") ? "selected" : ""}>${l}</option>`)
          .join("")}</select>
        ${
          (s.limit_end || "now") === "now"
            ? ""
            : `<label>Höchstens so viele Minuten länger</label>
               <input type="number" inputmode="numeric" min="1" max="180" data-set="limit_extra" value="${s.limit_extra ?? 30}">
               <p class="hint">Neues lässt sich in dieser Zeit nicht mehr starten. Bei Playlists zählt immer das laufende Lied.</p>`
        }
      </div>
      <div class="panel">
        <h2>Aktualisierung</h2>
        <p class="hint">Automatische Ordner werden geprüft, sobald jemand sie öffnet: Die Karte zeigt sofort die
        bekannten Inhalte und ergänzt Neues nach ein bis zwei Sekunden. Wird eine Playlist in Music Assistant
        aktualisiert, übernehmen die Karten das sofort. Nach dem Speichern aktualisieren sie sich ebenfalls.</p>
        <label>Zusätzlich regelmäßig prüfen (optional) – Playlists alle … Sekunden (0 = aus, mindestens 30)</label>
        <input type="number" min="0" max="3600" step="10" data-set="playlist_refresh_seconds" value="${s.playlist_refresh_seconds ?? 0}">
        <label>Künstler und Alben alle … Minuten (0 = aus)</label>
        <input type="number" min="0" max="1440" step="5" data-set="refresh_minutes" value="${s.refresh_minutes ?? 0}">
        <button data-act="refresh">Jetzt neu abrufen</button>
      </div>
      <div class="panel">
        <h2>Player, Lautstärke und Anzeige</h2>
        <p class="hint">Welche Player das Kind auswählen kann, die maximale Lautstärke und alle Anzeige-Optionen
        stellst du direkt in der Karte ein (Dashboard bearbeiten → Karte bearbeiten, grafisch oder als YAML).
        So kann jedes Gerät eigene Einstellungen haben.</p>
      </div>`;
  }

  /* ------------------------------------------------------------ events */

  _onClick(e) {
    const el = e.composedPath().find((n) => n.dataset && n.dataset.act);
    if (!el) return;
    const act = el.dataset.act;
    const sel = this._sel ? this._node(this._sel) : null;

    switch (act) {
      case "tab":
        this._tab = el.dataset.tab;
        this._picked = null;
        break;
      case "select":
        this._sel = el.dataset.id || null;
        this._ovrUri = null;
        if (this._small && this._sel) this._scroll[`detail-${this._sel}`] = 0;
        break;
      case "pick-start":
        this._picked = new Set();
        this._sel = null;
        break;
      case "pick-end":
        this._picked = null;
        break;
      case "pick-row":
        this._picked[this._picked.has(el.dataset.id) ? "delete" : "add"](el.dataset.id);
        break;
      case "pick-all":
        this._picked = new Set(this._picked.size === this._cfg.nodes.length ? [] : this._cfg.nodes.map((n) => n.id));
        break;
      case "bulk-hide":
        for (const id of this._picked) this._node(id).hidden = !!el.dataset.hide;
        this._touch();
        break;
      case "bulk-delete": {
        const drop = new Set([...this._picked].flatMap((id) => [...this._withChildren(id)]));
        this._ask = {
          title: `${drop.size === 1 ? "Einen Eintrag" : `${drop.size} Einträge`} löschen?`,
          text: `Der Inhalt ausgewählter Ordner ist mitgezählt. Das wird sofort gespeichert${this._dirty ? ", zusammen mit deinen anderen Änderungen." : "."}`,
          yes: () => {
            this._cfg.nodes = this._cfg.nodes.filter((n) => !drop.has(n.id));
            this._picked = null;
            this._touch();
            this._save("Gelöscht ✓");
          },
        };
        break;
      }
      case "back":
        this._back();
        return;
      case "fold":
        this._closed[this._closed.has(el.dataset.id) ? "delete" : "add"](el.dataset.id);
        break;
      case "add": {
        this._results = [];
        this._add = { parent: this._targetFolder(), query: "" };
        this._render();
        this.shadowRoot.getElementById("q")?.focus();
        return;
      }
      case "replace":
        this._results = [];
        this._add = { parent: null, query: sel?.name || "", replace: sel?.id };
        this._render();
        this.shadowRoot.getElementById("q")?.focus();
        return;
      case "add-close":
        this._add = null;
        break;
      case "add-folder":
        this._addNode("folder", this._add.parent, { name: "Neuer Ordner" });
        this._render();
        this.shadowRoot.querySelector('[data-field="name"]')?.select();
        return;
      case "add-link": {
        const uri = this.shadowRoot.getElementById("q").value.trim();
        this._useMedia({ uri, media_type: kindOf(uri), name: "", image: "" });
        break;
      }
      case "as":
        if (!sel) return;
        this._convert(sel, el.dataset.as);
        break;
      case "set-cat": {
        if (!sel) return;
        const t = this._schedTarget(sel, el.dataset.ovr);
        t.category = el.dataset.cat;
        this._touch();
        break;
      }
      case "move": {
        if (!sel) return;
        const sib = this._children(sel.parent ?? null);
        sib.forEach((s, i) => (s.order = i));
        const i = sib.indexOf(sel);
        const j = i + Number(el.dataset.dir);
        if (j < 0 || j >= sib.length) return;
        [sib[i].order, sib[j].order] = [sib[j].order, sib[i].order];
        this._touch();
        break;
      }
      case "delete": {
        if (!sel) return;
        const drop = this._withChildren(sel.id);
        const inside = drop.size - 1;
        // own dialog: window.confirm() is silently answered with "no" where the browser blocks it
        this._ask = {
          title: `„${sel.name || "Eintrag"}“ löschen?`,
          text:
            (inside ? `${inside === 1 ? "Ein Eintrag" : `${inside} Einträge`} darin ${inside === 1 ? "wird" : "werden"} mit gelöscht. ` : "") +
            "Das wird sofort gespeichert" +
            (this._dirty ? ", zusammen mit deinen anderen Änderungen." : "."),
          yes: () => {
            this._cfg.nodes = this._cfg.nodes.filter((n) => !drop.has(n.id));
            this._sel = sel.parent ?? null;
            this._ovrUri = null;
            this._touch();
            this._save("Gelöscht ✓");
          },
        };
        this._render();
        this.shadowRoot.querySelector('.askbox [data-act="ask-no"]')?.focus();
        return;
      }
      case "ask-no":
        this._ask = null;
        break;
      case "ask-yes": {
        const yes = this._ask?.yes;
        this._ask = null;
        yes?.();
        break;
      }
      case "group":
        this._groupBy = el.dataset.by;
        break;
      case "cat-add":
        this._cfg.categories = [...(this._cfg.categories || []), { id: uid(), name: "", emoji: "", color: CAT_COLORS[(this._cfg.categories || []).length % CAT_COLORS.length], limit: 0 }];
        this._touch();
        this._render();
        [...this.shadowRoot.querySelectorAll('[data-cf="name"]')].pop()?.focus();
        return;
      case "cat-move": {
        const cats = this._cfg.categories;
        const i = Number(el.dataset.i), j = i + Number(el.dataset.dir);
        if (j < 0 || j >= cats.length) return;
        for (const c of cats) c.color = this._catColor(c); // keep the colours when the order changes
        [cats[i], cats[j]] = [cats[j], cats[i]];
        this._touch();
        break;
      }
      case "cat-del": {
        for (const c of this._cfg.categories) c.color = this._catColor(c);
        const [gone] = this._cfg.categories.splice(Number(el.dataset.i), 1);
        for (const n of this._cfg.nodes) {
          if (n.category === gone.id) n.category = "";
          for (const o of Object.values(n.overrides || {})) if (o.category === gone.id) o.category = "";
        }
        this._touch();
        break;
      }
      case "search":
        this._search();
        return;
      case "pick": {
        const r = this._results[Number(el.dataset.i)];
        if (!r || !this._add) return;
        this._useMedia(r);
        break;
      }
      case "toggle-ex": {
        if (!sel) return;
        const uri = el.dataset.uri;
        const ex = new Set(sel.excluded || []);
        el.checked ? ex.delete(uri) : ex.add(uri);
        sel.excluded = [...ex];
        this._touch();
        break;
      }
      case "sched-on": {
        if (!sel) return;
        const t = this._schedTarget(sel, el.dataset.ovr);
        t.schedule = defaultSchedule();
        this._touch();
        break;
      }
      case "sched-day": {
        if (!sel) return;
        const w = this._schedTarget(sel, el.dataset.ovr).schedule.windows[Number(el.dataset.w)];
        let days = w.days && w.days.length ? [...w.days] : [0, 1, 2, 3, 4, 5, 6];
        const d = Number(el.dataset.d);
        days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort();
        w.days = days.length === 7 ? [] : days.length ? days : [d === 0 ? 1 : 0]; // never "no day"
        this._touch();
        break;
      }
      case "sched-win-add": {
        if (!sel) return;
        const sc = this._schedTarget(sel, el.dataset.ovr).schedule;
        sc.windows = [...(sc.windows || []), { days: [], from: "19:00", to: "07:00" }];
        this._touch();
        break;
      }
      case "sched-win-del": {
        if (!sel) return;
        const sc = this._schedTarget(sel, el.dataset.ovr).schedule;
        sc.windows.splice(Number(el.dataset.w), 1);
        this._touch();
        break;
      }
      case "ovr-edit":
        this._ovrUri = this._ovrUri === el.dataset.uri ? null : el.dataset.uri;
        this._render();
        this.shadowRoot.querySelector(".panel.sub")?.scrollIntoView({ block: "nearest" });
        return;
      case "ovr-close":
        this._ovrUri = null;
        break;
      case "ovr-reset":
        if (sel && sel.overrides) delete sel.overrides[el.dataset.uri];
        this._ovrUri = null;
        this._touch();
        break;
      case "save":
        this._save();
        return;
      case "refresh":
        this._refresh();
        return;
      default:
        return;
    }
    this._render();
  }

  /** Ids of a node and everything below it. */
  _withChildren(id) {
    const ids = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const n of this._cfg.nodes) if (!ids.has(n.id) && ids.has(n.parent)) (ids.add(n.id), (grew = true));
    }
    return ids;
  }

  /** Phone: from the details back to the list. */
  _back() {
    this._sel = null;
    this._ovrUri = null;
    this._render();
  }

  /** Use a search hit or link: for a new node, or as new content of an existing one. */
  _useMedia(r) {
    const node = this._add.replace && this._node(this._add.replace);
    if (!node) {
      this._addMedia(r.uri, r.name, r.media_type, r.image, this._add.parent);
      return;
    }
    const folder = node.type === "folder" && ["artist", "playlist", "album"].includes(r.media_type);
    if (folder) node.source = { ...node.source, type: r.media_type, uri: r.uri };
    else {
      node.type = "media";
      node.uri = r.uri;
      node.source = { type: "manual", uri: "", sort: "natural" };
    }
    this._covers[node.id] = r.image ? { image: r.image } : {};
    if (!r.image) this._pendingCovers = true;
    if (!node.name) node.name = r.name || "";
    this._add = null;
    this._results = [];
    this._preview = this._previewKey = null;
    this._touch();
  }

  /** One tile <-> folder with one tile per title. Adjustments of single tiles are kept for the way back. */
  _convert(n, as) {
    if (as === n.type) return;
    if (as === "folder") {
      const kind = kindOf(n.uri);
      n.source = { type: kind, uri: n.uri, sort: kind === "artist" ? "natural" : "source" };
      n.uri = "";
    } else {
      n.uri = n.source.uri;
      n.source = { type: "manual", uri: "", sort: "natural" };
    }
    n.type = as;
    this._ovrUri = null;
    this._preview = this._previewKey = null;
    this._touch();
  }

  /** Drag by the grip: between entries = sort, onto a folder = move into it. */
  _dragStart(e) {
    const grip = e.composedPath().find((x) => x.dataset && x.dataset.grip);
    if (!grip || e.button > 0) return;
    e.preventDefault();
    const id = grip.dataset.grip;
    const root = this.shadowRoot;
    const own = this._withChildren(id);
    const row = grip.closest(".tnode");
    const list = root.querySelector(".tree");
    let target = null;
    const clear = () => root.querySelectorAll(".before,.after,.into").forEach((x) => x.classList.remove("before", "after", "into"));
    const move = (ev) => {
      row.classList.add("dragging");
      const box = list.getBoundingClientRect();
      if (ev.clientY < box.top + 50) list.scrollTop -= 12;
      if (ev.clientY > box.bottom - 50) list.scrollTop += 12;
      clear();
      target = null;
      const rows = [...root.querySelectorAll(".tnode")];
      const over = rows.find((x) => {
        const b = x.getBoundingClientRect();
        return ev.clientY >= b.top && ev.clientY < b.bottom;
      });
      if (!over || own.has(over.dataset.id)) {
        // below the last row: end of the start page
        const last = rows[rows.length - 1]?.getBoundingClientRect();
        if (!over && last && ev.clientY >= last.bottom) {
          target = { parent: null, where: "end" };
          rows[rows.length - 1].classList.add("after");
        }
        return;
      }
      const node = this._node(over.dataset.id);
      const b = over.getBoundingClientRect();
      const y = (ev.clientY - b.top) / b.height;
      const where = this._isManual(node) ? (y < 0.25 ? "before" : y > 0.8 && this._closed.has(node.id) ? "after" : "into") : y < 0.5 ? "before" : "after";
      over.classList.add(where);
      target = { node, where };
    };
    const done = (ev) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", done);
      window.removeEventListener("pointercancel", done);
      row.classList.remove("dragging");
      clear();
      if (ev.type !== "pointerup" || !target) return;
      if (target.where === "end") this._moveTo(id, null);
      else if (target.where === "into") {
        this._moveTo(id, target.node.id);
        this._closed.delete(target.node.id);
      } else {
        const parent = target.node.parent ?? null;
        const siblings = this._children(parent).filter((n) => n.id !== id);
        this._moveTo(id, parent, siblings.indexOf(target.node) + (target.where === "after" ? 1 : 0));
      }
      this._render();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", done);
    window.addEventListener("pointercancel", done);
  }

  _onChange(e) {
    const t = e.target;
    let value = t.type === "checkbox" ? t.checked : t.value;
    if ((t.dataset.cf || t.dataset.of || t.dataset.field) === "limit")
      value = Math.min(1440, Math.max(0, Math.round(Number(value)) || 0));
    if (t.dataset.add) {
      this._add.parent = t.value || null;
      return;
    }
    if (t.dataset.bulk) {
      if (value === "-") return;
      const nodes = this._pickedRoots();
      if (t.dataset.bulk === "category") {
        for (const id of this._picked) this._node(id).category = value;
        this._touch();
        this._msg = `Kategorie für ${this._picked.size} gesetzt, noch nicht gespeichert`;
      } else {
        const moved = nodes.filter((n) => this._moveTo(n.id, value || null)).length;
        this._msg = moved === nodes.length ? `${moved} verschoben, noch nicht gespeichert` : `${moved} von ${nodes.length} verschoben: Ein Ordner passt nicht in sich selbst`;
      }
      this._render();
      return;
    }
    if (t.dataset.place) {
      this._moveTo(this._sel, t.value || null);
      this._renderSoon();
      return;
    }
    if (t.dataset.set) {
      this._cfg.settings = this._cfg.settings || {};
      const key = t.dataset.set;
      let val = value;
      if (key === "volume_step") val = Number(value) / 100;
      else if (key === "limit_extra") val = Math.min(180, Math.max(1, Math.round(Number(value)) || 30));
      else if (t.type === "range" || t.type === "number") val = Number(value);
      this._cfg.settings[key] = val;
    } else if (t.dataset.cf) {
      this._cfg.categories[Number(t.dataset.i)][t.dataset.cf] = typeof value === "string" ? value.trim() : value;
    } else if ((t.dataset.sf || t.dataset.wf || t.dataset.of) && this._sel) {
      const node = this._node(this._sel);
      const target = this._schedTarget(node, t.dataset.ovr);
      if (t.dataset.of) target[t.dataset.of] = value;
      else {
        target.schedule = target.schedule && Object.keys(target.schedule).length ? target.schedule : defaultSchedule();
        if (t.dataset.sf) target.schedule[t.dataset.sf] = value;
        else target.schedule.windows[Number(t.dataset.w)][t.dataset.wf] = value;
      }
    } else if (t.dataset.field && this._sel) {
      const n = this._node(this._sel);
      this._setPath(n, t.dataset.field, value);
      if (t.dataset.field.startsWith("source.")) this._preview = this._previewKey = null;
      if (t.dataset.field === "uri" || t.dataset.field === "source.uri") {
        delete this._covers[n.id];
        this._pendingCovers = true;
      }
      // pasted a playlist/artist/album link into a folder: pick the matching source type
      if (t.dataset.field === "source.uri" && n.source) {
        const m = String(value).match(/(?:\/\/|[/:])(playlist|artist|album)[/:]/i);
        if (m) n.source.type = m[1].toLowerCase();
      }
    } else {
      return;
    }
    this._touch();
    this._renderSoon();
  }

  async _search() {
    const q = this.shadowRoot.getElementById("q");
    if (!q || !this._add || !q.value.trim()) return;
    const add = this._add;
    add.query = q.value.trim();
    if (isLink(add.query)) {
      this._useMedia({ uri: add.query, media_type: kindOf(add.query), name: "", image: "" });
      this._render();
      return;
    }
    add.state = "Suche …";
    this._results = [];
    this._scroll.results = 0;
    this._render();
    const query = add.query;
    try {
      const found = await this._hass.callWS({ type: "bestmediacard/search", query });
      if (this._add !== add || add.query !== query) return; // closed or searched again meanwhile
      this._results = found;
      add.state = found.length ? "" : `Nichts gefunden für „${query}“`;
    } catch (err) {
      if (this._add !== add) return;
      add.state = `Suche fehlgeschlagen: ${err.message || err}`;
    }
    this._render();
  }

  /** Load the content of an automatic folder as soon as it is opened. */
  _autoPreview(n) {
    const key = `${n.id}|${n.source.type}|${n.source.uri}|${n.source.sort}`;
    if (this._previewKey === key) return;
    this._previewKey = key;
    setTimeout(() => this._loadPreview(n), 0);
  }

  async _loadPreview(node) {
    const key = this._previewKey;
    let items = [];
    try {
      items = await this._hass.callWS({ type: "bestmediacard/preview", source: node.source });
    } catch (err) {
      if (this._previewKey === key) this._msg = `Inhalt laden fehlgeschlagen: ${err.message || err}`;
    }
    if (this._previewKey !== key) return; // another folder was opened meanwhile
    this._preview = { id: node.id, items };
    this._renderSoon();
  }

  async _refresh() {
    this._msg = "Rufe Quellen neu ab …";
    this._render();
    try {
      const res = await this._hass.callWS({ type: "bestmediacard/refresh" });
      this._msg = res.changed ? `Aktualisiert: ${res.changed} Ordner geändert ✓` : "Aktualisiert, keine Änderungen ✓";
      this._preview = this._previewKey = null;
    } catch (err) {
      this._msg = `Aktualisieren fehlgeschlagen: ${err.message || err}`;
    }
    this._render();
  }

  async _save(done = "Gespeichert ✓") {
    try {
      this._cfg = await this._hass.callWS({ type: "bestmediacard/config/save", config: this._cfg });
      this._dirty = false;
      this._msg = done;
      if (this._pendingCovers) {
        this._pendingCovers = false;
        this._loadCovers();
      }
    } catch (err) {
      this._msg = `Speichern fehlgeschlagen: ${err.message || err}`;
    }
    this._render();
  }
}

const STYLE = `
  /* Notch, status bar, home indicator. Home Assistant provides the variables; on the sides it already
     takes off what the sidebar covers. */
  :host { --sat: var(--safe-area-inset-top, env(safe-area-inset-top, 0px)); --sab: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
          --sal: var(--safe-area-content-inset-left, var(--safe-area-inset-left, env(safe-area-inset-left, 0px)));
          --sar: var(--safe-area-content-inset-right, var(--safe-area-inset-right, env(safe-area-inset-right, 0px)));
          display:block; overflow:hidden; height:100vh; height:100dvh; background: var(--primary-background-color); color: var(--primary-text-color);
          font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, sans-serif)); }
  * { box-sizing:border-box; }
  .page { height:100%; display:flex; flex-direction:column; }
  .head { flex:none; display:flex; align-items:center; gap:4px 12px; min-height:56px; padding: var(--sat) calc(16px + var(--sar)) 0 calc(16px + var(--sal));
          background: var(--app-header-background-color, var(--primary-color)); color: var(--app-header-text-color, #fff); }
  h1 { font-size:20px; font-weight:400; margin:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .tabs { display:flex; gap:4px; flex:1; margin-left:12px; }
  .head .primary { margin-left:auto; flex:none; }
  .small .head { flex-wrap:wrap; padding-left:calc(8px + var(--sal)); padding-right:calc(12px + var(--sar)); }
  .small h1 { flex:1; font-size:18px; }
  .small .tabs { order:9; flex:1 0 100%; margin:0; } .small .tab { flex:1; padding:8px 4px; font-size:14px; }
  svg { width:24px; height:24px; fill:currentColor; flex:none; display:block; }
  .tab { background:transparent; color:inherit; border:none; padding:10px 14px; border-bottom:3px solid transparent; cursor:pointer; font-size:15px; }
  .tab.on { border-bottom-color: currentColor; }
  button { font:inherit; padding:8px 14px; border-radius:8px; border:1px solid var(--divider-color); cursor:pointer;
           background: var(--card-background-color); color: var(--primary-text-color); }
  button.primary { background: var(--card-background-color); color: var(--primary-color); font-weight:600; border:none; }
  button.primary:disabled { opacity:.5; cursor:default; }
  button.danger { color: var(--error-color, #db4437); }
  button.icon { border:none; background:none; color:inherit; padding:8px; min-width:40px; min-height:40px; display:flex; align-items:center; justify-content:center; }
  button.cta { background: var(--primary-color); color: var(--text-primary-color, #fff); border-color:transparent; font-weight:600; }
  button.ghost { border-style:dashed; background:none; width:100%; margin-top:12px; }
  button.wide { width:100%; margin-top:24px; }
  button:disabled { opacity:.4; cursor:default; }
  button:focus-visible, input:focus-visible, select:focus-visible, summary:focus-visible, .tnode:focus-visible { outline:2px solid var(--primary-color); outline-offset:1px; }
  .body { flex:1; min-height:0; width:100%; max-width:1300px; margin:0 auto;
          padding:16px calc(16px + var(--sar)) calc(16px + var(--sab)) calc(16px + var(--sal)); }
  .cols { height:100%; display:grid; grid-template-columns: minmax(300px, 2fr) 3fr; gap:16px; }
  .cols > .panel, .scroll, .small .tree, .small .editor { height:100%; min-height:0; overflow-y:auto; overscroll-behavior:contain; }
  .scroll { display:flex; flex-direction:column; gap:16px; } .scroll > * { flex:none; }
  .small .body { padding:0; }
  .small .scroll { padding:12px calc(12px + var(--sar)) calc(24px + var(--sab)) calc(12px + var(--sal)); }
  .small .tree, .small .editor { border-radius:0; box-shadow:none; padding:12px calc(12px + var(--sar)) calc(24px + var(--sab)) calc(12px + var(--sal)); }
  .panel { background: var(--card-background-color); border-radius: var(--ha-card-border-radius, 12px); padding:16px;
           box-shadow: var(--ha-card-box-shadow, 0 2px 2px rgba(0,0,0,.14)); }
  .bar { position:sticky; top:-16px; z-index:1; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;
         margin:-16px -16px 8px; padding:16px 16px 8px; background: var(--card-background-color); }
  .small .bar { top:-12px; margin:-12px -12px 4px; padding:12px 12px 8px; }
  .bar .chips { margin:0; }
  .tnode { position:relative; display:flex; align-items:center; gap:10px; min-height:60px; padding:6px 4px 6px calc(var(--d, 0) * 24px + 2px);
           border-radius:10px; cursor:pointer; }
  .tnode:hover { background: var(--secondary-background-color); }
  .tnode.sel { background: color-mix(in srgb, var(--primary-color) 18%, transparent); }
  .tnode.hid .cov, .tnode.hid .tname { opacity:.45; }
  .tnode.dragging { opacity:.4; }
  .tnode.before::before, .tnode.after::before { content:""; position:absolute; z-index:2; left:calc(var(--d, 0) * 24px); right:0; height:3px; border-radius:3px;
           background: var(--primary-color); }
  .tnode.before::before { top:-2px; } .tnode.after::before { bottom:-2px; }
  .tnode.into { outline:3px solid var(--primary-color); outline-offset:-3px; }
  .stack { height:100%; display:flex; flex-direction:column; } .stack .tree { flex:1; }
  .bulk .row { flex-wrap:wrap; margin:0 0 8px; } .bulk .row:last-child { margin:0; } .bulk b { flex:1; } .bulk select { flex:1 1 40%; width:auto; }
  .stack .bulk { flex:none; padding:10px calc(12px + var(--sar)) calc(10px + var(--sab)) calc(12px + var(--sal)); background: var(--card-background-color); box-shadow:0 -4px 14px rgba(0,0,0,.18); }
  .stack:has(.bulk) .tree { padding-bottom:12px; }
  .bulk [data-act^="bulk"] { flex:1 1 40%; }
  .tick { flex:none; width:26px; height:26px; margin:0 4px; border-radius:50%; border:2px solid var(--divider-color); display:flex; align-items:center; justify-content:center; font-weight:700; }
  .tick.on { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color, #fff); }
  .grip { flex:none; width:28px; height:44px; display:flex; align-items:center; justify-content:center; cursor:grab; touch-action:none;
          color: var(--secondary-text-color); opacity:.6; }
  .cov { flex:none; width:46px; height:46px; border-radius:8px; overflow:hidden; display:flex; align-items:center; justify-content:center;
         background: var(--secondary-background-color); color: var(--secondary-text-color); }
  .cov img, .big img { width:100%; height:100%; object-fit:cover; display:block; }
  .tname { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
  .tname b { font-weight:500; } .tname small { color: var(--secondary-text-color); font-size:12.5px; }
  .tname b, .tname small { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .fold svg { transition:transform .15s; } .fold.open svg { transform:rotate(90deg); }
  .tarea { margin:0 0 12px; padding:8px; border-radius:12px; background: color-mix(in srgb, var(--c) 10%, transparent); border-left:5px solid var(--c); }
  .tgroup { font-weight:600; font-size:15px; margin:2px 0 6px; padding:0 4px; }
  .hint.none { padding:4px 0 8px; }
  .empty { min-height:240px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:8px; padding:24px;
           color: var(--secondary-text-color); }
  .empty svg { width:56px; height:56px; opacity:.4; } .empty p { margin:0; max-width:320px; font-size:14px; }
  .hero { display:flex; gap:16px; align-items:center; margin-bottom:12px; }
  .big { flex:none; width:104px; height:104px; border-radius:12px; overflow:hidden; display:flex; align-items:center; justify-content:center;
         background: var(--secondary-background-color); color: var(--secondary-text-color); } .big svg { width:44px; height:44px; }
  .hf { flex:1; min-width:0; } .hf label { margin-top:0; } .hf small { display:block; margin-top:6px; }
  .segm { display:grid; grid-template-columns:1fr 1fr; gap:4px; padding:4px; border-radius:12px; background: var(--secondary-background-color); }
  .segm button { border:none; background:none; display:flex; flex-direction:column; align-items:center; gap:2px; }
  .segm button.on { background: var(--card-background-color); box-shadow:0 1px 4px rgba(0,0,0,.2); font-weight:600; }
  .segm small { font-weight:400; font-size:12px; color: var(--secondary-text-color); }
  .secs { margin-top:20px; border-top:1px solid var(--divider-color); }
  .sec { border-bottom:1px solid var(--divider-color); }
  .sec summary { display:flex; align-items:center; gap:12px; min-height:52px; cursor:pointer; list-style:none; }
  .sec summary::-webkit-details-marker { display:none; }
  .sec summary small { flex:1; min-width:0; text-align:right; color: var(--secondary-text-color); font-size:13.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .sec summary svg { transition:transform .15s; opacity:.6; } .sec[open] summary svg { transform:rotate(90deg); }
  .sec .in { padding:0 0 16px; } .sec .in > :first-child { margin-top:0; }
  .page:has(.stack .bulk) ~ .toast { bottom:calc(170px + var(--sab)); }
  .toast { pointer-events:none; position:fixed; z-index:20; left:50%; bottom:calc(20px + var(--sab)); transform:translateX(-50%); max-width:calc(100vw - 32px);
           padding:12px 18px; border-radius:10px; background:#323232; color:#fff; font-size:14px; box-shadow:0 4px 16px rgba(0,0,0,.35); }
  .catrow { display:flex; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap; }
  .catrow input { flex:1 1 160px; width:auto; } .catrow input.emo { flex:0 0 64px; width:64px; min-width:0; text-align:center; }
  .catrow .lim { display:flex; align-items:center; gap:6px; margin:0; white-space:nowrap; }
  .catrow .lim input { flex:0 0 76px; width:76px; }
  .catrow input[type=color] { flex:0 0 44px; width:44px; height:40px; padding:3px; cursor:pointer; }
  .catrow small { color: var(--secondary-text-color); }
  @media (max-width: 800px) {
    .catrow input:not([type=color]):not(.emo) { flex:1 1 120px; } .catrow input.emo { flex-basis:52px; width:52px; }
    .catrow .lim input { flex:0 0 76px !important; }
    .catrow { padding-bottom:12px; margin-bottom:12px; border-bottom:1px solid var(--divider-color); }
    .catrow .lim { flex:1 0 100%; order:1; } .catrow small { flex:1; order:2; } .catrow button { order:3; }
  }
  .ask { position:fixed; inset:0; z-index:10; display:flex; align-items:center; justify-content:center; background: rgba(0,0,0,.5);
         padding: calc(16px + var(--sat)) calc(16px + var(--sar)) calc(16px + var(--sab)) calc(16px + var(--sal)); }
  .askbox { width:100%; max-width:420px; padding:24px; border-radius:16px; background: var(--card-background-color, #fff); box-shadow: 0 8px 32px rgba(0,0,0,.35); }
  .askbox.wide { max-width:560px; max-height:min(720px, 100%); display:flex; flex-direction:column; padding:20px; }
  .dhead { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; } .dhead h2 { margin:0; }
  .into span { font-size:14px; color: var(--secondary-text-color); }
  .add .results { flex:1; min-height:120px; max-height:none; }
  .plus { font-size:24px; padding:0 8px; color: var(--primary-color); }
  @media (max-width: 600px) { .ask.add { padding:0; align-items:stretch; } .ask.add .askbox { max-width:none; max-height:none; border-radius:0;
    padding: calc(12px + var(--sat)) calc(12px + var(--sar)) calc(12px + var(--sab)) calc(12px + var(--sal)); } }
  .askbox:not(.wide) .row { justify-content:flex-end; margin:20px 0 0; }
  button.solid { background: var(--error-color, #db4437); color:#fff; border-color:transparent; }
  .tnode:hover { background: var(--secondary-background-color); }
  .row { display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:8px; }
  .row input, .row select { flex:1; }
  .actions { margin-top:16px; }
  /* 16px keeps iOS from zooming into the page when a field gets the focus */
  .small input, .small select, .add input, .add select { font-size:16px; }
  h2 { margin:0 0 8px; font-size:18px; } h3 { margin:24px 0 4px; font-size:16px; }
  label { display:block; font-size:13px; color: var(--secondary-text-color); margin:12px 0 4px; }
  label.cb { display:flex; gap:8px; align-items:center; color: var(--primary-text-color); font-size:14px; }
  input, select { font:inherit; width:100%; padding:8px 10px; border-radius:8px; border:1px solid var(--divider-color);
                  background: var(--secondary-background-color); color: var(--primary-text-color); box-sizing:border-box; }
  input[type=checkbox] { width:auto; } input[type=range] { padding:0; }
  .hint { font-size:13px; color: var(--secondary-text-color); }
  .results { display:flex; flex-direction:column; gap:6px; max-height:360px; overflow:auto; margin-top:6px; }
  .res { width:100%; border:none; text-align:left; flex:none; display:flex; gap:10px; align-items:center; padding:6px; border-radius:8px; background: var(--secondary-background-color); }
  .res img, .res .ph { width:48px; height:48px; border-radius:6px; object-fit:cover; background: var(--divider-color); flex:none; }
  .rt { flex:1; display:flex; flex-direction:column; min-width:0; } .rt b, .rt small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .rt small { color: var(--secondary-text-color); }
  .pvlist { display:grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap:10px; margin-top:10px; }
  .pv { display:flex; flex-direction:column; gap:4px; margin:0; color: var(--primary-text-color); font-size:12px; position:relative; }
  .pv img { width:100%; aspect-ratio:1; object-fit:cover; border-radius:8px; }
  .pv input { position:absolute; top:6px; left:6px; width:20px; height:20px; }
  .pv.hid img { opacity:.3; }
  .win { padding:8px 10px; margin-bottom:8px; border-radius:10px; background: var(--secondary-background-color); }
  .chips { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px; }
  .chip { padding:6px 10px; border-radius:99px; font-size:13px; }
  .chip.on { background: var(--primary-color); color: var(--text-primary-color, #fff); border-color: transparent; }
  .win .row input[type=time] { flex: 0 1 140px; }
  .status { font-size:12px; font-weight:600; padding:2px 8px; border-radius:99px; margin-left:8px; vertical-align:middle; }
  .status.on { background:#c8e6c9; color:#1b5e20; } .status.off { background:#283593; color:#fff; }
  .panel.sub { margin:12px 0; border: 2px solid var(--primary-color); }
  .pv.sel { outline: 3px solid var(--primary-color); border-radius:10px; }
  .pv .pvimg { position:relative; margin:0; }
  .pv .ph { display:block; width:100%; aspect-ratio:1; border-radius:8px; background: var(--divider-color); }
  button.mini { padding:4px 8px; font-size:12px; }
  .spkhead { display:flex; gap:12px; align-items:baseline; } .spkhead small { color: var(--secondary-text-color); flex:1; }
  .grid2 { display:grid; grid-template-columns: 1fr 1fr; gap:0 16px; } .grid2 .full { grid-column: 1 / -1; }
`;

customElements.define("bestmediacard-panel", BestMediaCardPanel);
