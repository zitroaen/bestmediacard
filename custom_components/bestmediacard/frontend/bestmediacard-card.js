/* Best Media Card – kids card (picture first, big touch targets, responsive). */
const CARD_VERSION = "0.2.0";

const P = {
  home: "M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z",
  back: "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
  play: "M8,5.14V19.14L19,12.14L8,5.14Z",
  pause: "M14,19H18V5H14M6,19H10V5H6V19Z",
  next: "M16,18H18V6H16M6,18L14.5,12L6,6V18Z",
  prev: "M6,18V6H8V18H6M9.5,12L18,6V18L9.5,12Z",
  volDown: "M3,9H7L12,4V20L7,15H3V9M14,11H22V13H14V11Z",
  volUp: "M3,9H7L12,4V20L7,15H3V9M14,11H17V8H19V11H22V13H19V16H17V13H14V11Z",
  music: "M21,3V15.5A3.5,3.5 0 0,1 17.5,19A3.5,3.5 0 0,1 14,15.5A3.5,3.5 0 0,1 17.5,12C18.04,12 18.55,12.12 19,12.34V6.47L9,8.6V17.5A3.5,3.5 0 0,1 5.5,21A3.5,3.5 0 0,1 2,17.5A3.5,3.5 0 0,1 5.5,14C6.04,14 6.55,14.12 7,14.34V6L21,3Z",
  folder: "M20,6H12L10,4H4A2,2 0 0,0 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V8A2,2 0 0,0 20,6Z",
  speaker: "M12,12A3,3 0 0,0 9,15A3,3 0 0,0 12,18A3,3 0 0,0 15,15A3,3 0 0,0 12,12M12,20A5,5 0 0,1 7,15A5,5 0 0,1 12,10A5,5 0 0,1 17,15A5,5 0 0,1 12,20M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8C10.89,8 10,7.1 10,6C10,4.89 10.89,4 12,4M17,2H7C5.89,2 5,2.89 5,4V20A2,2 0 0,0 7,22H17A2,2 0 0,0 19,20V4C19,2.89 18.1,2 17,2Z",
};
const icon = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS_KEY = "bestmediacard.speaker";
const DEFAULTS = {
  idle_timeout: 120,
  show_names: false,
  show_tile_artist: false,
  show_now_playing: true,
  tile_size: 220,
  volume_dots: 6,
  tap_guard_ms: 700,
  default_speaker: "",
  layout: "full",
};
const LAYOUT_HEIGHT = {
  full: "calc(100dvh - var(--header-height, 56px) - 24px)",
  kiosk: "100dvh",
  auto: "auto",
};

const STYLE = `
  :host { display:block; }
  * { box-sizing:border-box; -webkit-user-select:none; user-select:none;
      -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent; touch-action:manipulation; }
  ha-card { display:block; container-type:inline-size; overflow:hidden;
            background: var(--bmc-background, var(--ha-card-background, var(--card-background-color))); }

  /* All sizes scale with the card width (container query units). */
  .wrap {
    --gap: clamp(10px, 2.4cqw, 22px);
    --nav: clamp(48px, 9cqw, 88px);
    --btn: clamp(46px, 10cqw, 92px);
    --btn-main: clamp(58px, 13cqw, 116px);
    --radius: clamp(14px, 2.6cqw, 26px);
    --font: clamp(13px, 2cqw, 20px);
    display:flex; flex-direction:column; gap: var(--gap); padding: var(--gap); min-height: 320px;
  }
  button { font:inherit; cursor:pointer; }

  /* ---------- top bar */
  .top { display:flex; align-items:center; gap: var(--gap); flex:none; }
  .nav { width:var(--nav); height:var(--nav); border-radius: calc(var(--nav) * .32); border:none; flex:none; padding:0;
         display:flex; align-items:center; justify-content:center;
         background: var(--secondary-background-color); color: var(--primary-text-color); }
  .nav svg { width:60%; height:60%; fill: currentColor; }
  .nav.hidden { display:none; }
  .speakers { display:flex; gap: calc(var(--gap) * .7); margin-left:auto; overflow-x:auto; padding:6px; scrollbar-width:none; }
  .speakers::-webkit-scrollbar { display:none; }
  .spk { width:var(--nav); height:var(--nav); border-radius:50%; border:none; padding:0; flex:none;
         background: var(--secondary-background-color); font-size: calc(var(--nav) * .5); line-height:1; overflow:hidden;
         display:flex; align-items:center; justify-content:center; color: var(--primary-text-color);
         box-shadow: 0 0 0 0 var(--primary-color); transition: transform .15s, box-shadow .15s; }
  .spk img { width:100%; height:100%; object-fit:cover; }
  .spk svg { width:55%; height:55%; fill: currentColor; }
  .spk.sel { box-shadow: 0 0 0 5px var(--primary-color); transform: scale(1.06); }
  .spk.off { opacity:.35; }

  /* ---------- tiles */
  .grid { flex:1 1 auto; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch;
          display:grid; gap: var(--gap); align-content:start; padding: 4px 4px var(--gap);
          grid-template-columns: repeat(auto-fill, minmax(min(var(--tile), calc((100% - var(--gap)) / 2)), 1fr)); }
  .tile { position:relative; border:none; padding: 14px 0 0; background:none; text-align:center;
          display:flex; flex-direction:column; gap:6px; color: var(--primary-text-color); min-width:0; }
  .cover { position:relative; z-index:1; aspect-ratio:1; width:100%; border-radius: var(--radius); overflow:hidden;
           background: var(--secondary-background-color); display:flex; align-items:center; justify-content:center;
           box-shadow: 0 3px 10px rgba(0,0,0,.16); transition: transform .15s, box-shadow .15s; }
  .cover img { width:100%; height:100%; object-fit:cover; display:block; }
  .cover svg { width:42%; height:42%; fill: var(--secondary-text-color); opacity:.7; }
  /* folders look like a stack of cards (drawn inside the tile's top padding) */
  .tile.folder::before, .tile.folder::after { content:""; position:absolute; height:30px; border-radius: var(--radius);
           background: var(--primary-color); }
  .tile.folder::before { top:7px; left:7%; right:7%; opacity:.35; }
  .tile.folder::after { top:0; left:15%; right:15%; opacity:.18; }
  .tile:active .cover { transform: scale(.95); }
  .tile.active .cover { box-shadow: 0 0 0 5px var(--primary-color), 0 3px 10px rgba(0,0,0,.16); }
  .name { font-size: var(--font); font-weight:600; line-height:1.2; overflow:hidden; text-overflow:ellipsis;
          display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
  .artist { font-size: calc(var(--font) * .8); color: var(--secondary-text-color); white-space:nowrap;
            overflow:hidden; text-overflow:ellipsis; margin-top:-4px; }
  .empty { grid-column:1/-1; display:flex; justify-content:center; padding:48px; opacity:.35; }
  .empty svg { width:120px; height:120px; fill: currentColor; }

  /* ---------- player */
  .player { flex:none; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between;
            gap: calc(var(--gap) * .8) var(--gap); padding: calc(var(--gap) * .8);
            border-radius: calc(var(--radius) * 1.2); background: var(--secondary-background-color); }
  .now { display:flex; align-items:center; gap: calc(var(--gap) * .8); min-width:0; flex: 1 1 0; }
  .np { width:var(--btn); height:var(--btn); border-radius: calc(var(--radius) * .8); overflow:hidden; flex:none;
        background: var(--card-background-color); display:flex; align-items:center; justify-content:center; }
  .np img { width:100%; height:100%; object-fit:cover; }
  .np svg { width:50%; height:50%; fill: var(--secondary-text-color); }
  .meta { min-width:0; display:flex; flex-direction:column; }
  .meta .t { font-size: var(--font); font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .meta .a { font-size: calc(var(--font) * .85); color: var(--secondary-text-color); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .meta:empty { display:none; }
  .controls, .volume { display:flex; align-items:center; gap: calc(var(--gap) * .7); flex:none; }
  .ctl { width:var(--btn); height:var(--btn); border-radius:50%; border:none; flex:none; padding:0;
         display:flex; align-items:center; justify-content:center;
         background: var(--card-background-color); color: var(--primary-text-color); }
  .ctl svg { width:58%; height:58%; fill: currentColor; }
  .ctl.main { width:var(--btn-main); height:var(--btn-main); background: var(--primary-color); color: var(--text-primary-color, #fff); }
  .ctl:active { transform: scale(.92); }
  .dots { display:flex; gap: clamp(3px, .8cqw, 8px); align-items:flex-end; height: calc(var(--btn) * .7); }
  .dot { width: clamp(6px, 1.4cqw, 14px); border-radius:99px; background: var(--divider-color, #ccc); }
  .dot.on { background: var(--primary-color); }

  /* Narrow cards (phones): now-playing on its own row, then transport + volume centered. */
  @container (max-width: 1000px) {
    .now { flex: 1 1 100%; }
    .controls, .volume { flex: 1 1 auto; justify-content:center; }
  }
  @container (max-width: 330px) {
    .controls, .volume { flex: 1 1 100%; }
  }

  .shake { animation: shake .4s; }
  @keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-10px)} 75%{transform:translateX(10px)} }
`;

class BestMediaCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._stack = []; // folder ids
    this._items = [];
    this._speakers = [];
    this._speaker = null;
    this._lastTap = 0;
    this._active = null;
    this._idle = null;
    this._server = {};
  }

  setConfig(config) {
    // Only per-device overrides live in the card config; everything else comes from the panel.
    this._config = { ...config };
    if (this.shadowRoot.firstChild) this._applyConfig();
  }

  static getStubConfig() {
    return {};
  }

  static getConfigElement() {
    return document.createElement("bestmediacard-card-editor");
  }

  getCardSize() {
    return 12;
  }

  getGridOptions() {
    return { columns: "full", rows: "auto" };
  }

  /** Card config override → panel setting → default. */
  _opt(key) {
    const c = this._config?.[key];
    if (c !== undefined && c !== null && c !== "") return c;
    const s = this._server?.[key];
    if (s !== undefined && s !== null && s !== "") return s;
    return DEFAULTS[key];
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) {
      this._build();
      this._load(null);
    }
    this._updatePlayer();
  }

  /* ---------------------------------------------------------------- DOM */

  _build() {
    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <ha-card>
        <div class="wrap">
          <div class="top">
            <button class="nav home hidden" data-act="home" aria-label="Start">${icon(P.home)}</button>
            <button class="nav back hidden" data-act="back" aria-label="Zurück">${icon(P.back)}</button>
            <div class="speakers"></div>
          </div>
          <div class="grid"></div>
          <div class="player">
            <div class="now"><div class="np"></div><div class="meta"></div></div>
            <div class="controls">
              <button class="ctl" data-act="previous" aria-label="Zurück">${icon(P.prev)}</button>
              <button class="ctl main" data-act="play_pause" aria-label="Play/Pause">${icon(P.play)}</button>
              <button class="ctl" data-act="next" aria-label="Weiter">${icon(P.next)}</button>
            </div>
            <div class="volume">
              <button class="ctl" data-act="vol_down" aria-label="Leiser">${icon(P.volDown)}</button>
              <div class="dots"></div>
              <button class="ctl" data-act="vol_up" aria-label="Lauter">${icon(P.volUp)}</button>
            </div>
          </div>
        </div>
      </ha-card>`;
    this._applyConfig();
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    this.shadowRoot.addEventListener("contextmenu", (ev) => ev.preventDefault());
  }

  _applyConfig() {
    const wrap = this.shadowRoot.querySelector(".wrap");
    if (!wrap) return;
    const layout = this._opt("layout");
    wrap.style.height = this._config.height || LAYOUT_HEIGHT[layout] || LAYOUT_HEIGHT.full;
    wrap.style.setProperty("--tile", `${this._opt("tile_size")}px`);
  }

  _$(sel) {
    return this.shadowRoot.querySelector(sel);
  }

  /* --------------------------------------------------------------- data */

  async _load(folderId) {
    try {
      const res = await this._hass.callWS({ type: "bestmediacard/browse", folder_id: folderId });
      this._items = res.items;
      this._speakers = res.speakers;
      this._server = res.settings || {};
      this._applyConfig();
      this._pickSpeaker();
      this._renderSpeakers();
      this._renderGrid();
      this._updatePlayer(true);
    } catch (err) {
      console.error("bestmediacard browse", err);
      this._shake(this._$(".grid"));
    }
  }

  _pickSpeaker() {
    const ids = this._speakers.map((s) => s.entity_id);
    if (this._speaker && ids.includes(this._speaker)) return;
    let stored = null;
    try {
      stored = window.localStorage.getItem(LS_KEY);
    } catch (e) {
      /* ignore */
    }
    this._speaker =
      [this._config.default_speaker, stored, this._server.default_speaker, ids[0]].find((id) => id && ids.includes(id)) || null;
  }

  /* ------------------------------------------------------------- render */

  _renderSpeakers() {
    const box = this._$(".speakers");
    box.style.display = this._speakers.length > 1 ? "flex" : "none";
    box.innerHTML = this._speakers
      .map((s) => {
        const st = this._hass.states[s.entity_id];
        const off = !st || st.state === "unavailable";
        const face = s.image ? `<img src="${esc(s.image)}" alt="">` : s.icon ? esc(s.icon) : icon(P.speaker);
        return `<button class="spk ${s.entity_id === this._speaker ? "sel" : ""} ${off ? "off" : ""}"
                  data-act="speaker" data-id="${esc(s.entity_id)}" aria-label="${esc(s.name)}">${face}</button>`;
      })
      .join("");
    this._$(".home").classList.toggle("hidden", this._stack.length === 0);
    this._$(".back").classList.toggle("hidden", this._stack.length < 2);
  }

  _renderGrid() {
    const grid = this._$(".grid");
    if (!this._items.length) {
      grid.innerHTML = `<div class="empty">${icon(P.music)}</div>`;
      return;
    }
    const showName = !!this._opt("show_names");
    const showArtist = !!this._opt("show_tile_artist");
    grid.innerHTML = this._items
      .map((it) => {
        const img = it.image
          ? `<img src="${esc(it.image)}" loading="lazy" draggable="false" alt="">`
          : icon(it.kind === "folder" ? P.folder : P.music);
        const name = showName && it.name ? `<div class="name">${esc(it.name)}</div>` : "";
        const artist = showArtist && it.artist ? `<div class="artist">${esc(it.artist)}</div>` : "";
        return `<button class="tile ${it.kind} ${it.id === this._active ? "active" : ""}"
                  data-act="${it.kind === "folder" ? "open" : "play"}" data-id="${esc(it.id)}" aria-label="${esc(it.name)}">
                  <div class="cover">${img}</div>${name}${artist}</button>`;
      })
      .join("");
    grid.scrollTop = 0;
  }

  _updatePlayer(force = false) {
    if (!this._hass || !this._$(".player")) return;
    const st = this._speaker ? this._hass.states[this._speaker] : null;
    const spk = this._speakers.find((s) => s.entity_id === this._speaker);
    this._$(".player").style.visibility = st ? "visible" : "hidden";
    if (!st) return;
    const a = st.attributes;

    const pic = a.entity_picture;
    const np = this._$(".np");
    const src = pic ? this._hass.hassUrl(pic) : "";
    if (force || np.dataset.src !== src) {
      np.dataset.src = src;
      np.innerHTML = src ? `<img src="${esc(src)}" alt="">` : icon(P.music);
    }

    const meta = this._$(".meta");
    const idle = ["off", "idle", "standby", "unavailable"].includes(st.state);
    const title = this._opt("show_now_playing") && !idle ? a.media_title || "" : "";
    const artist = title ? a.media_artist || a.media_album_artist || a.media_album_name || "" : "";
    const metaKey = `${title}|${artist}`;
    if (force || meta.dataset.key !== metaKey) {
      meta.dataset.key = metaKey;
      meta.innerHTML = title
        ? `<div class="t">${esc(title)}</div>${artist ? `<div class="a">${esc(artist)}</div>` : ""}`
        : "";
    }

    const playing = st.state === "playing";
    const main = this._$(".ctl.main");
    if (force || main.dataset.playing !== String(playing)) {
      main.dataset.playing = String(playing);
      main.innerHTML = icon(playing ? P.pause : P.play);
    }

    const n = Number(this._opt("volume_dots"));
    const max = spk?.max_volume || 1;
    const vol = Math.min(Number(a.volume_level || 0), max);
    const on = Math.round((vol / max) * n);
    const dots = this._$(".dots");
    const key = `${n}:${on}`;
    if (force || dots.dataset.key !== key) {
      dots.dataset.key = key;
      dots.innerHTML = Array.from({ length: n }, (_, i) => {
        const h = 30 + Math.round((70 * (i + 1)) / n);
        return `<div class="dot ${i < on ? "on" : ""}" style="height:${h}%"></div>`;
      }).join("");
    }
  }

  /* ------------------------------------------------------------ actions */

  _onClick(ev) {
    const el = ev.composedPath().find((n) => n.dataset && n.dataset.act);
    if (!el) return;
    this._resetIdle();
    const act = el.dataset.act;
    const now = Date.now();
    // Toddler protection: ignore rapid repeated taps on play/transport.
    const guard = ["play", "play_pause", "next", "previous"].includes(act) ? Number(this._opt("tap_guard_ms")) : 250;
    if (now - this._lastTap < guard) return;
    this._lastTap = now;

    switch (act) {
      case "open":
        this._stack.push(el.dataset.id);
        this._load(el.dataset.id);
        break;
      case "back":
        this._stack.pop();
        this._load(this._stack[this._stack.length - 1] ?? null);
        break;
      case "home":
        this._stack = [];
        this._load(null);
        break;
      case "speaker":
        this._speaker = el.dataset.id;
        try {
          window.localStorage.setItem(LS_KEY, this._speaker);
        } catch (e) {
          /* ignore */
        }
        this._renderSpeakers();
        this._updatePlayer(true);
        break;
      case "play":
        this._play(el);
        break;
      case "vol_up":
      case "vol_down":
        this._call(el, { type: "bestmediacard/volume", direction: act === "vol_up" ? "up" : "down" });
        break;
      default:
        this._call(el, { type: "bestmediacard/control", action: act });
    }
  }

  async _play(el) {
    this._active = el.dataset.id;
    this.shadowRoot.querySelectorAll(".tile.active").forEach((t) => t.classList.remove("active"));
    el.classList.add("active");
    await this._call(el, { type: "bestmediacard/play", ref: el.dataset.id });
  }

  async _call(el, msg) {
    if (!this._speaker) {
      this._shake(this._$(".speakers"));
      return;
    }
    try {
      await this._hass.callWS({ ...msg, entity_id: this._speaker });
    } catch (err) {
      console.error("bestmediacard", msg.type, err);
      this._shake(el);
    }
  }

  _shake(el) {
    if (!el) return;
    el.classList.remove("shake");
    void el.offsetWidth;
    el.classList.add("shake");
  }

  _resetIdle() {
    clearTimeout(this._idle);
    const secs = Number(this._opt("idle_timeout"));
    if (!secs) return;
    this._idle = setTimeout(() => {
      if (this._stack.length) {
        this._stack = [];
        this._load(null);
      }
    }, secs * 1000);
  }

  disconnectedCallback() {
    clearTimeout(this._idle);
  }
}

const EDITOR_SCHEMA = [
  { name: "default_speaker", selector: { entity: { domain: "media_player" } } },
  {
    name: "layout",
    selector: {
      select: {
        mode: "dropdown",
        options: [
          { value: "full", label: "Ganze Höhe (mit HA-Kopfzeile)" },
          { value: "kiosk", label: "Ganze Höhe (ohne Kopfzeile / Kiosk)" },
          { value: "auto", label: "Automatisch" },
        ],
      },
    },
  },
];
const EDITOR_LABELS = {
  default_speaker: "Lautsprecher auf diesem Gerät vorauswählen (optional)",
  layout: "Höhe der Karte",
};

class BestMediaCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
    else this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:12px">
          <div class="form"></div>
          <p style="margin:0;color:var(--secondary-text-color);font-size:14px">
            Inhalte, Lautsprecher, Lautstärke-Limits und Anzeige (Kachelgröße, Namen, Rückkehr zur Startseite …)
            stellst du in der Seitenleiste unter <a href="/bestmediacard">Kinder-Player</a> ein.
          </p>
        </div>`;
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => EDITOR_LABELS[s.name] || s.name;
      this._form.addEventListener("value-changed", (ev) => {
        const cfg = { ...this._config, ...ev.detail.value };
        Object.keys(cfg).forEach((k) => (cfg[k] === "" || cfg[k] === undefined) && delete cfg[k]);
        this._config = cfg;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: cfg }, bubbles: true, composed: true }));
      });
      this.querySelector(".form").appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = EDITOR_SCHEMA;
    this._form.data = { layout: "full", ...this._config };
  }
}

if (!customElements.get("bestmediacard-card-editor")) {
  customElements.define("bestmediacard-card-editor", BestMediaCardEditor);
}

if (!customElements.get("bestmediacard-card")) {
  customElements.define("bestmediacard-card", BestMediaCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "bestmediacard-card",
    name: "Best Media Card",
    description: "Kinderfreundlicher Player für Hörbücher und Lieder (Music Assistant / Sonos)",
  });
  console.info(`%c BESTMEDIACARD %c ${CARD_VERSION} `, "background:#7c4dff;color:#fff", "");
}
