/* Best Media Card – kids card (picture first, big touch targets, responsive). */
const CARD_VERSION = "0.23.0";
const SENDSPIN_FILE = "sendspin-6.1.0.js"; // built by scripts/sendspin, only loaded for "this device"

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
  list: "M7,13V11H21V13H7M7,19V17H21V19H7M7,7V5H21V7H7M3,8V5H2V4H4V8H3M2,17V16H5V20H2V19H4V18.5H3V17.5H4V17H2M4.25,10A0.75,0.75 0 0,1 5,10.75C5,10.95 4.92,11.14 4.79,11.27L3.12,13H5V14H2V13.08L4,11H2V10H4.25Z",
  moon: "M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95Z",
  lock: "M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z",
  hourglass: "M6,2V8H6V8L10,12L6,16V16H6V22H18V16H18V16L14,12L18,8V8H18V2H6M16,16.5V20H8V16.5L12,12.5L16,16.5M12,11.5L8,7.5V4H16V7.5L12,11.5Z",
  shuffle: "M14.83,13.41L13.42,14.82L16.55,17.95L14.5,20H20V14.5L17.96,16.54L14.83,13.41M14.5,4L16.54,6.04L4,18.59L5.41,20L17.96,7.46L20,9.5V4M10.59,9.17L5.41,4L4,5.41L9.17,10.58L10.59,9.17Z",
  chevron: "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",
  speaker: "M12,12A3,3 0 0,0 9,15A3,3 0 0,0 12,18A3,3 0 0,0 15,15A3,3 0 0,0 12,12M12,20A5,5 0 0,1 7,15A5,5 0 0,1 12,10A5,5 0 0,1 17,15A5,5 0 0,1 12,20M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8C10.89,8 10,7.1 10,6C10,4.89 10.89,4 12,4M17,2H7C5.89,2 5,2.89 5,4V20A2,2 0 0,0 7,22H17A2,2 0 0,0 19,20V4C19,2.89 18.1,2 17,2Z",
};
const icon = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS_KEY = "bestmediacard.speaker";
// actions that would change the music: blocked while the lock switch for the room is on
const LOCKED_ACTS = ["play", "open", "play_pause", "next", "previous", "jump", "chapters", "shuffle", "vol_up", "vol_down"];
const DEFAULTS = {
  players: [],
  default_player: "",
  follow_music: false,
  show_player_names: true,
  columns: 0,
  button_size: 100,
  switch_size: 100,
  animations: true,
  spacing: 100,
  show_chapters: true,
  show_shuffle: true,
  show_chapter_bar: true,
  cover_size: 100,
  volume_step: 5,
  idle_timeout: 120,
  show_names: false,
  show_tile_artist: false,
  group_by_category: true,
  show_time_left: true,
  category_time: "bar",
  show_now_playing: true,
  tile_size: 220,
  volume_dots: 6,
  tap_guard_ms: 700,
  default_speaker: "",
  layout: "full",
  theme: "auto",
  local_player: "off",
  local_name: "",
  local_emoji: "📱",
  local_max_volume: 100,
};
// Colours for categories without one of their own, by position.
const CAT_COLORS = ["#7c4dff", "#fb8c00", "#00a08a", "#e91e63", "#1e88e5", "#7cb342", "#f4b400", "#8d6e63"];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/* ------------------------------------------------------------ this device */

const LOCAL = "local"; // stands for this device until Home Assistant knows its media_player
const LOCAL_KEY = "bestmediacard.local.";
const LOCAL_RESUME_MS = 15 * 60 * 1000; // no network for longer: do not start again by itself
/** Own storage names: the web player of Music Assistant can share the address with Home Assistant. */
const localStore = {
  getItem: (key) => {
    try {
      return window.localStorage.getItem(LOCAL_KEY + key);
    } catch (e) {
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      window.localStorage.setItem(LOCAL_KEY + key, value);
    } catch (e) {
      /* private mode: a new player each time */
    }
  },
  removeItem: (key) => {
    try {
      window.localStorage.removeItem(LOCAL_KEY + key);
    } catch (e) {
      /* ignore */
    }
  },
};

/**
 * Makes this phone or tablet a player of Music Assistant. There is one per page, not per card, so
 * the music goes on while another dashboard is open. The connection runs through Home Assistant and
 * therefore also works away from home.
 */
class LocalPlayer extends EventTarget {
  constructor() {
    super();
    this.entity = localStore.getItem("entity");
    this.state = "off"; // off | connecting | ready | lost (reconnecting)
    this.maxVolume = 1;
    window.addEventListener("online", () => this._retryNow());
    document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && this._retryNow());
  }

  static supported() {
    return !!(window.AudioContext && window.WebSocket && window.crypto?.getRandomValues);
  }

  /** Always the current connection, also when no card is on the screen any more. */
  get hass() {
    return document.querySelector("home-assistant")?.hass || this._hass;
  }

  set hass(hass) {
    this._hass = hass;
  }

  _set(state) {
    if (this.state === state) return;
    this.state = state;
    this.dispatchEvent(new Event("change"));
  }

  /** Fetch the library early: sound must be unlocked directly in the tap, without waiting before it. */
  load() {
    this._lib ||= import(new URL(SENDSPIN_FILE, import.meta.url).href).then(
      (lib) => (this._create = lib.SendspinPlayer),
      (err) => {
        this._lib = null;
        throw err;
      }
    );
    return this._lib;
  }

  _build() {
    if (this.player || !this._create) return;
    const ua = navigator.userAgent;
    const ipad = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    const kind = ipad || /iPad/.test(ua) ? "iPad" : /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : "Browser";
    const user = this.hass?.user?.name;
    this.player = new this._create({
      clientName: this.name || (user ? `${kind} (${user})` : kind),
      productName: "Web Player", // the kind of player Music Assistant lets a browser pair by itself
      manufacturer: "Best Media Card",
      softwareVersion: CARD_VERSION,
      storage: localStore,
      codecs: ["opus", "flac", "pcm"], // smallest first: usually on mobile data
      correctionMode: "quality-local", // plays alone, nothing to keep in step with
      minBufferMs: 1000,
      reconnect: { maxAttempts: 0, onExhausted: () => this._lost() }, // see _retry: every connection needs a new address
      onStateChange: (st) => this._onState(st),
    });
  }

  /** Call directly in the tap. */
  unlock() {
    this._build();
    this.player?.unlock().catch((err) => console.warn("bestmediacard: sound is blocked", err));
  }

  connect() {
    if (this.state === "ready" && this.player?.isConnected) return Promise.resolve(this.entity);
    this._connecting ||= this._connect().finally(() => (this._connecting = null));
    return this._connecting;
  }

  async _connect() {
    clearTimeout(this._timer);
    if (this.state !== "lost") this._set("connecting");
    try {
      await this.load();
      this._build();
      const { path } = await this.hass.callWS({ type: "bestmediacard/local/url", client_id: this.player.clientId });
      const url = new URL(this.hass.hassUrl(path), window.location.href);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      this.player.core.config.url = url.href;
      await Promise.race([this.player.connect(), wait(12000).then(() => Promise.reject(new Error("Keine Verbindung")))]);
      const res = await this.hass.callWS({
        type: "bestmediacard/local/register",
        client_id: this.player.clientId,
        pairing_token: this.player.pairingToken,
      });
      this.entity = res.entity_id;
      localStore.setItem("entity", this.entity);
      for (let i = 0; i < 50 && !this.hass.states[this.entity]; i++) await wait(100);
      this._tries = 0;
      this._set("ready");
      this._mediaKeys();
      return this.entity;
    } catch (err) {
      if (this.state === "lost") {
        this._retry();
      } else {
        this.player?.disconnect();
        this._set("off");
      }
      throw err;
    }
  }

  /** The connection broke off (tunnel, dead spot). What is already loaded, up to 30 s, plays on. */
  _lost() {
    if (this.state !== "ready") return;
    this._lostAt = Date.now();
    this._resume = this._playing;
    this._tries = 0;
    this._set("lost");
    this._retry();
  }

  _retry() {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this._retryNow(), Math.min(1000 * 2 ** this._tries++, 10000));
  }

  async _retryNow() {
    if (this.state !== "lost" || this._connecting) return;
    try {
      await this.connect();
    } catch (err) {
      return; // _connect has planned the next try
    }
    // Music Assistant stops a player that disappears: go on where it was
    if (this._resume && Date.now() - this._lostAt < LOCAL_RESUME_MS) this.control("play");
    this._resume = false;
  }

  /** Pause without a network: Home Assistant cannot be asked, so just be silent here. */
  silence() {
    this._resume = false;
    this._playing = false;
    this.player?.disconnect();
    this._set("off");
    this._session();
  }

  control(action) {
    return this.hass
      .callWS({ type: "bestmediacard/control", entity_id: this.entity, action, max_volume: this.maxVolume })
      .catch((err) => console.warn("bestmediacard", action, err));
  }

  /* lock screen, headphones, steering wheel */

  _onState(st) {
    // stopped by the lost connection, not by somebody: remember that it was playing
    if (this.state !== "lost") this._playing = st.isPlaying;
    this._meta = st.serverState?.metadata || this._meta;
    this._session();
  }

  _session() {
    const ms = navigator.mediaSession;
    if (!ms) return;
    ms.playbackState = this._playing ? "playing" : "paused";
    const { title = "", artist = "", album = "" } = this._meta || {};
    const pic = this.hass?.states[this.entity]?.attributes.entity_picture;
    const key = [title, artist, album, pic].join("|");
    if (key === this._metaKey || !window.MediaMetadata) return;
    this._metaKey = key;
    ms.metadata = title
      ? new MediaMetadata({ title, artist: artist || "", album: album || "", artwork: pic ? [{ src: this.hass.hassUrl(pic) }] : [] })
      : null;
  }

  _mediaKeys() {
    const ms = navigator.mediaSession;
    if (!ms) return;
    const on = (name, action) => {
      try {
        ms.setActionHandler(name, async () => {
          if (action === "pause" && this.state !== "ready") return this.silence();
          if (action === "play") this.unlock();
          try {
            await this.connect();
          } catch (err) {
            return console.warn("bestmediacard", err);
          }
          this.control(action);
        });
      } catch (e) {
        /* key unknown to this browser */
      }
    };
    on("play", "play");
    on("pause", "pause");
    on("stop", "pause");
    on("nexttrack", "next");
    on("previoustrack", "previous");
    this._metaKey = null;
    this._session();
  }
}
const localPlayer = () => (window.bestMediaCardLocal ||= new LocalPlayer());
// Notch, status bar and home indicator. Home Assistant (also the Android app) provides the variables.
const INSET = (side) => `var(--safe-area-inset-${side}, env(safe-area-inset-${side}, 0px))`;
// First guess until _fitHeight() has measured where the card really starts.
const LAYOUT_HEIGHT = {
  full: `calc(100dvh - var(--header-height, 56px) - ${INSET("top")} - ${INSET("bottom")})`,
  kiosk: `calc(100dvh - ${INSET("top")} - ${INSET("bottom")})`,
  auto: "auto",
};

const STYLE = `
  /* colours: "ha" = Home Assistant theme, "light"/"dark" fixed, "auto" follows the operating system */
  :host {
    display:block;
    --bmc-card: var(--ha-card-background, var(--card-background-color, #fff));
    --bmc-surface: var(--secondary-background-color, #eef0f3);
    --bmc-text: var(--primary-text-color, #1d1f23);
    --bmc-text2: var(--secondary-text-color, #6b7280);
    --bmc-divider: var(--divider-color, #d5d9df);
    --bmc-accent: var(--primary-color, #03a9f4);
    --bmc-on-accent: var(--text-primary-color, #fff);
  }
  :host([data-theme="light"]) {
    --bmc-card: #ffffff; --bmc-surface: #eef0f3; --bmc-text: #1d1f23; --bmc-text2: #6b7280; --bmc-divider: #d5d9df;
    color-scheme: light;
  }
  :host([data-theme="dark"]) {
    --bmc-card: #16181d; --bmc-surface: #24272e; --bmc-text: #eceff4; --bmc-text2: #9aa3ae; --bmc-divider: #3b4049;
    color-scheme: dark;
  }
  @media (prefers-color-scheme: light) {
    :host([data-theme="auto"]) {
      --bmc-card: #ffffff; --bmc-surface: #eef0f3; --bmc-text: #1d1f23; --bmc-text2: #6b7280; --bmc-divider: #d5d9df;
      color-scheme: light;
    }
  }
  @media (prefers-color-scheme: dark) {
    :host([data-theme="auto"]) {
      --bmc-card: #16181d; --bmc-surface: #24272e; --bmc-text: #eceff4; --bmc-text2: #9aa3ae; --bmc-divider: #3b4049;
      color-scheme: dark;
    }
  }
  * { box-sizing:border-box; -webkit-user-select:none; user-select:none;
      -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent; touch-action:manipulation; }
  ha-card { display:block; container-type:inline-size; overflow:hidden;
            background: var(--bmc-background, var(--bmc-card)); color: var(--bmc-text); }

  /* All sizes scale with the card width (container query units). */
  .wrap {
    --gap: calc(clamp(10px, 2.4cqw, 22px) * var(--sp, 1));
    --nav: clamp(48px, 9cqw, 88px);
    --bs: 1; --cs: 1; --ss: 1; --sp: 1;
    --btn: calc(clamp(42px, 9cqw, 88px) * var(--bs));
    --btn-main: calc(clamp(54px, 12cqw, 112px) * var(--bs));
    --cover: calc(clamp(96px, 19cqw, 210px) * var(--cs));
    --radius: clamp(14px, 2.6cqw, 26px);
    --font: clamp(13px, 2cqw, 20px);
    display:flex; flex-direction:column; gap: var(--gap); padding: var(--gap); min-height: 240px;
  }
  button { font:inherit; cursor:pointer; }

  /* ---------- top bar */
  .top { display:flex; align-items:center; gap: var(--gap); flex:none; }
  .nav { width:var(--nav); height:var(--nav); border-radius: calc(var(--nav) * .32); border:none; flex:none; padding:0;
         display:flex; align-items:center; justify-content:center;
         background: var(--bmc-surface); color: var(--bmc-text); }
  .nav svg { width:60%; height:60%; fill: currentColor; }
  .nav.hidden { display:none; }
  /* player switch: segmented "slide switch" like the mode selector in Best Thermostat */
  .seg { --nav: calc(clamp(40px, 8cqw, 84px) * var(--ss)); --font: max(12px, calc(clamp(12px, 1.9cqw, 19px) * min(1, var(--ss))));
         display:flex; gap:4px; padding:4px; flex:1 1 auto; min-width:0; overflow-x:auto; scrollbar-width:none;
         border-radius: calc(var(--nav) * .34); background: var(--bmc-surface); }
  .seg::-webkit-scrollbar { display:none; }
  .seg button { flex:1 0 auto; min-height: calc(var(--nav) - 10px); padding: 0 clamp(10px, 2.2cqw, 22px);
                border:none; border-radius: calc(var(--nav) * .26); background:transparent;
                display:flex; align-items:center; justify-content:center; gap: clamp(6px, 1.2cqw, 12px);
                color: var(--bmc-text2); font-size: var(--font); font-weight:600; white-space:nowrap;
                transition: background .2s, color .2s, box-shadow .2s; }
  .seg button[aria-selected="true"] { background: var(--bmc-accent); color: var(--bmc-on-accent);
                box-shadow: 0 2px 6px rgba(0,0,0,.18); }
  .seg button.off { opacity:.4; }
  .seg button.locked { opacity:.5; }
  .seg button.locked .face { filter: grayscale(1); }
  .seg button.connecting .face, .seg button.connecting .label { animation: connecting 1s ease-in-out infinite; }
  @keyframes connecting { 50% { opacity:.3; } }
  .seg .lk { display:flex; }
  .seg .lk svg { width: calc(var(--nav) * .32); height: calc(var(--nav) * .32); fill: currentColor; }
  .seg button.nope { animation: nope .5s ease-in-out; }
  .seg .face { font-size: calc(var(--nav) * .42); line-height:1; --mdc-icon-size: calc(var(--nav) * .45); }
  img.face { width: calc(var(--nav) * .55); height: calc(var(--nav) * .55); border-radius:50%; object-fit:cover; }
  .seg.nolabel .label { display:none; }
  /* not enough room for all names: only the chosen room keeps its name */
  .seg.tight button:not([aria-selected="true"]):has(.face) .label { display:none; }
  @container (max-width: 480px) { .seg:has(.face) .label { display:none; } }
  .hint { grid-column:1/-1; text-align:center; padding:40px 16px; color: var(--bmc-text2); font-size: var(--font); }

  /* ---------- folder pop-up */
  .area { position:relative; flex:1 1 auto; min-height:0; display:flex; flex-direction:column; gap: var(--gap); }
  .stage { position:relative; flex:1 1 auto; min-height:0; display:flex; flex-direction:column; }
  /* the folder window covers the player switch too, so it gets all the space above the player bar */
  .sheet-wrap { position:absolute; inset: 0; z-index:5; display:flex; padding: 0;
                background: rgba(0,0,0,.38); -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px);
                border-radius: calc(var(--radius) * 1.2); animation: fade .18s; }
  .sheet-wrap.hidden { display:none; }
  .sheet { --tint: var(--bmc-accent); flex:1; min-height:0; display:flex; flex-direction:column; overflow:hidden;
           border-radius: calc(var(--radius) * 1.2); background: var(--bmc-card);
           border: 4px solid var(--tint); box-shadow: 0 12px 40px rgba(0,0,0,.35); animation: pop .22s ease-out;
           transition: border-color .3s; }
  .shead { flex:none; display:flex; align-items:center; gap: var(--gap); padding: calc(var(--gap) * .6);
           background: var(--tint); background: color-mix(in srgb, var(--tint) 38%, var(--bmc-card));
           transition: background .3s; }
  .shead .nav { background: var(--bmc-card); box-shadow: 0 2px 6px rgba(0,0,0,.15); }
  .crumbs { flex:1; min-width:0; display:flex; align-items:center; gap: calc(var(--gap) * .35); overflow-x:auto; scrollbar-width:none; }
  .crumbs::-webkit-scrollbar { display:none; }
  .crumb { flex:none; border:none; padding:0; background:none; display:flex; align-items:center; gap: calc(var(--gap) * .6);
           color: var(--bmc-text); }
  .crumb .ci { width: calc(var(--nav) * .72); height: calc(var(--nav) * .72); border-radius: calc(var(--radius) * .55);
               overflow:hidden; display:flex; align-items:center; justify-content:center; opacity:.8;
               background: var(--bmc-card); box-shadow: 0 2px 6px rgba(0,0,0,.15); }
  .crumb .ci img { width:100%; height:100%; object-fit:cover; }
  .crumb .ci svg { width:62%; height:62%; fill: var(--bmc-text); }
  .crumb.cur .ci { width: calc(var(--nav) * 1.1); height: calc(var(--nav) * 1.1); opacity:1;
                   box-shadow: 0 0 0 4px var(--bmc-card), 0 3px 10px rgba(0,0,0,.25); }
  .crumb .cn { font-size: calc(var(--font) * 1.15); font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width: 40cqw; }
  .crumb.cur { min-width:0; flex: 0 1 auto; }
  .crumb:active .ci { transform: scale(.94); }
  .sep { flex:none; display:flex; }
  .sep svg { width: calc(var(--nav) * .4); height: calc(var(--nav) * .4); fill: var(--bmc-text); opacity:.45; }
  .grid.sub { padding: var(--gap); }
  /* open/close transition: panel fades in/out while the covers fly */
  .sheet-wrap, .sheet, .shead, .grid.sub { transition: background-color .3s, border-color .3s, box-shadow .3s, opacity .3s; }
  .sheet-wrap.closing { background: transparent; -webkit-backdrop-filter:none; backdrop-filter:none; }
  .sheet-wrap.closing .sheet { background: transparent; border-color: transparent; box-shadow:none; animation:none; }
  .sheet-wrap.closing .shead { opacity:0; }
  .sheet-wrap.anim .sheet { animation:none; }
  /* Flying covers stay inside the folder area: above tiles and folder window, but never over the player
     bar, the header of Home Assistant or the frame of the window. */
  .flylayer { position:absolute; inset:0; z-index:6; pointer-events:none; clip-path: inset(-10px -10px 4px -10px); }
  .flylayer:empty { display:none; }
  .tile.fly { position:absolute; margin:0; will-change: transform, opacity; }
  .fly .cover { transition:none; }
  .fly .crumbfly { width:100%; height:100%; object-fit:cover; border-radius: var(--radius); display:block; box-shadow: 0 3px 10px rgba(0,0,0,.25); }
  .away { visibility:hidden; }
  /* while covers are on their way: their places stay empty, texts appear when they have landed */
  .grid .name, .grid .artist, .grid .cat, .grid .tl, .grid .group { transition: opacity .2s, background-color .25s; }
  .landing .tile > .cover { visibility:hidden; }
  .landing .name, .landing .artist, .landing .cat, .landing .tl, .landing .ctime { opacity:0; }
  @keyframes pop { from { transform: scale(.94) translateY(12px); opacity:0; } to { transform:none; opacity:1; } }

  /* ---------- tiles */
  .grid { flex:1 1 auto; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch;
          display:grid; gap: var(--gap); align-content:start; grid-auto-rows: max-content; padding: 4px 4px var(--gap);
          grid-template-columns: repeat(auto-fill, minmax(min(var(--tile), calc((100% - var(--gap)) / 2)), 1fr)); }
  .tile { position:relative; border:none; padding: 0; background:none; text-align:center; font:inherit;
          display:flex; flex-direction:column; align-items:stretch; gap:6px; color: var(--bmc-text);
          min-width:0; max-width:100%; }
  .cover { position:relative; z-index:1; aspect-ratio:1; width:100%; flex:none; border-radius: var(--radius); overflow:hidden;
           background: var(--bmc-surface); display:flex; align-items:center; justify-content:center;
           box-shadow: 0 3px 10px rgba(0,0,0,.16); transition: transform .15s, box-shadow .15s; }
  .cover img { width:100%; height:100%; object-fit:cover; display:block; }
  .cover svg { width:42%; height:42%; fill: var(--bmc-text2); opacity:.7; }
  /* closed folders: the covers inside lie on a small, slightly twisted pile */
  .tile.folder .cover { background:none; box-shadow:none; overflow:visible; }
  .pile { position:absolute; inset:12%; border-radius: var(--radius); overflow:hidden;
          background: var(--bmc-surface); border: clamp(2px, .5cqw, 4px) solid var(--bmc-card);
          box-shadow: 0 3px 10px rgba(0,0,0,.25); display:flex; align-items:center; justify-content:center;
          transform: translate(var(--x, 0), var(--y, 0)) rotate(var(--r, 0deg)); transition: transform .25s; }
  .pile img { width:100%; height:100%; object-fit:cover; display:block; }
  .pile svg { width:42%; height:42%; fill: var(--bmc-text2); opacity:.7; }
  .pile.top { inset:9%; }
  .tile.folder:active .pile:not(.top) { transform: translate(var(--x, 0), var(--y, 0)) rotate(calc(var(--r, 0deg) * 1.6)); }
  .tile:active .cover { transform: scale(.95); }

  /* ---------- locked (time controlled) tiles: greyed out + big symbol */
  .tile.locked .cover > img, .tile.locked .pile img { filter: grayscale(1) brightness(.72) contrast(.9); }
  .tile.locked .cover > svg { opacity:.35; }
  .tile.locked.sym-moon .cover:not(:has(.pile))::after, .tile.locked.sym-moon .pile.top::after {
          content:""; position:absolute; inset:0; background: rgba(26, 35, 92, .35); }
  .tile.locked .name, .tile.locked .artist { opacity:.55; }
  .lockbadge { position:absolute; z-index:3; left:50%; top:50%; width:44%; aspect-ratio:1; transform: translate(-50%, -50%);
               border-radius:50%; display:flex; align-items:center; justify-content:center;
               background:#1a237e; box-shadow: 0 4px 14px rgba(0,0,0,.35), 0 0 0 4px rgba(255,255,255,.85); }
  .lockbadge svg { width:58%; height:58%; fill:#ffd54f; opacity:1; }
  .sym-lock .lockbadge { background:#37474f; } .sym-lock .lockbadge svg { fill:#fff; }
  .sym-hourglass .lockbadge { background:#e65100; } .sym-hourglass .lockbadge svg { fill:#fff; }
  .tile.locked:active .cover { transform:none; }
  /* lock switch on for the chosen room: tiles and player bar greyed out, big lock on top */
  .veil { position:absolute; inset:0; z-index:4; display:flex; align-items:center; justify-content:center;
          border-radius: var(--radius); background: color-mix(in srgb, var(--bmc-card) 55%, transparent); }
  .veil.hidden { display:none; }
  .veil .lockbadge { width:auto; height: min(60%, 34cqw, 220px); }
  .veil.nope .lockbadge { animation: badge .5s ease-in-out; }
  .wrap.locked .grid.main { filter: grayscale(1); opacity:.55; }
  .wrap.locked .player { filter: grayscale(1); opacity:.5; }
  .tile.nope { animation: nope .5s ease-in-out; }
  @keyframes nope { 0%,100% { transform: rotate(0); } 20% { transform: rotate(-4deg); } 40% { transform: rotate(4deg); }
                    60% { transform: rotate(-3deg); } 80% { transform: rotate(2deg); } }
  .tile.nope .lockbadge { animation: badge .5s ease-in-out; }
  .sym-hourglass.nope .lockbadge svg { animation: flip .6s ease-in-out; }
  @keyframes badge { 50% { transform: translate(-50%, -50%) scale(1.18); } }
  @keyframes flip { to { transform: rotate(180deg); } }
  .zzz { position:absolute; z-index:4; left:58%; top:30%; font-weight:800; color:#fff; pointer-events:none;
         text-shadow: 0 2px 6px rgba(26,35,126,.8); font-size: calc(var(--tile, 200px) * .12); animation: zzz 1.6s ease-out forwards; }
  @keyframes zzz { from { opacity:0; transform: translate(0, 0) scale(.6); } 20% { opacity:1; }
                   to { opacity:0; transform: translate(40%, -160%) scale(1.3); } }
  .tile.loading .cover::after { content:""; position:absolute; inset:0; margin:auto; width:30%; height:30%;
          border-radius:50%; border: 6px solid rgba(255,255,255,.85); border-top-color: transparent;
          box-shadow: 0 0 0 9999px rgba(0,0,0,.25); animation: spin .8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .tile.active .cover { box-shadow: 0 0 0 5px var(--bmc-accent), 0 3px 10px rgba(0,0,0,.16); }
  .name, .artist { display:block; width:100%; max-width:100%; min-width:0; }
  .name { font-size: var(--font); font-weight:600; line-height:1.2; overflow:hidden; text-overflow:ellipsis;
          display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
  .artist { font-size: calc(var(--font) * .8); color: var(--bmc-text2); white-space:nowrap;
            overflow:hidden; text-overflow:ellipsis; margin-top:-4px; }
  /* category headings between the tiles */
  /* A category is one coloured area around everything that belongs to it. It takes as many columns as it
     has tiles, so small categories share a row on wide screens. */
  .group { --c: var(--bmc-text2); --area: color-mix(in srgb, var(--c) 17%, var(--bmc-card)); position:relative; display:grid; align-content:start; min-width:0;
           gap: calc(var(--gap) * .8); padding: calc(var(--gap) * .7); border-radius: calc(var(--radius) * 1.1);
           background: var(--area); border: 2px solid color-mix(in srgb, var(--c) 45%, var(--bmc-card)); }
  .landing .group { background: transparent; border-color: transparent; }
  .cat { grid-column:1/-1; min-width:0; display:flex; align-items:center; gap: .45em; text-align:left; font-size: calc(var(--font) * 1.25);
         font-weight:700; line-height:1.2; color:#fff; background: var(--c); border-radius: calc(var(--radius) * .7); padding: .3em .6em;
         /* stays visible while scrolling through a long category */
         position:sticky; top:0; z-index:5; box-shadow: 0 2px 6px rgba(0,0,0,.18); }
  .cat.dark { color:#1d1f23; }
  .cat .ct { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .cat .ce { font-size:1.5em; line-height:1; }
  .empty { grid-column:1/-1; display:flex; justify-content:center; padding:48px; opacity:.35; }
  .empty svg { width:120px; height:120px; fill: currentColor; }

  /* ---------- player: big cover on the left, title + controls on the right */
  .player { flex:none; display:flex; align-items:center; gap: var(--gap); padding: calc(var(--gap) * .8);
            border-radius: calc(var(--radius) * 1.2); background: var(--bmc-surface); }
  .np { position:relative; width:var(--cover); height:var(--cover); border-radius: var(--radius); overflow:hidden; flex:none; padding:0; border:none;
        background: var(--bmc-card); display:flex; align-items:center; justify-content:center;
        box-shadow: 0 3px 10px rgba(0,0,0,.18); }
  .np img { width:100%; height:100%; object-fit:cover; }
  .np svg { width:45%; height:45%; fill: var(--bmc-text2); }
  .np:active { transform: scale(.96); }
  .side { flex:1 1 auto; min-width:0; display:flex; flex-direction:column; justify-content:center; gap: calc(var(--gap) * .6); }
  .meta { min-width:0; max-width:100%; display:flex; flex-direction:column; overflow:hidden; }
  .meta .t, .meta .a { max-width:100%; }
  .meta .t { font-size: calc(var(--font) * 1.1); font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .meta .a { font-size: calc(var(--font) * .9); color: var(--bmc-text2); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .meta:empty { display:none; }
  /* chapter bar: one segment per chapter (width = length), tap jumps there */
  .chapbar { display:flex; align-items:center; gap: clamp(3px, .6cqw, 6px); width:100%; }
  .chapbar.many { gap:2px; }
  .chapbar:empty { display:none; }
  .cseg { flex: var(--w, 1) 1 0; min-width:3px; height: max(30px, calc(var(--btn) * .42)); padding:0; border:none;
          background:none; display:flex; align-items:center; }
  .cseg .bar { position:relative; width:100%; height: clamp(8px, 1.1cqw, 13px); border-radius:99px; overflow:hidden;
               background: var(--bmc-divider); transition: height .2s; }
  .cseg .fill { position:absolute; left:0; top:0; bottom:0; width:0; border-radius:inherit; background: var(--bmc-accent);
                transition: width 1s linear; }
  .cseg.cur .bar { height: clamp(12px, 1.6cqw, 18px); box-shadow: 0 0 0 2px var(--bmc-card); }
  .cseg:active .bar { transform: scaleY(1.3); }
  .badge { position:absolute; right:6%; bottom:6%; padding: 2px 8px; border-radius:99px; pointer-events:none;
           background: rgba(0,0,0,.66); color:#fff; font-size: calc(var(--font) * .85); font-weight:700;
           font-variant-numeric: tabular-nums; }
  .badge:empty { display:none; }
  .ctlrow { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap: calc(var(--gap) * .6) var(--gap); }
  .controls, .volume { display:flex; align-items:center; gap: calc(var(--gap) * .6); flex:none; }
  .ctl { width:var(--btn); height:var(--btn); border-radius:50%; border:none; flex:none; padding:0;
         display:flex; align-items:center; justify-content:center;
         background: var(--bmc-card); color: var(--bmc-text); }
  .ctl svg { width:58%; height:58%; fill: currentColor; }
  .ctl.main { width:var(--btn-main); height:var(--btn-main); background: var(--bmc-accent); color: var(--bmc-on-accent); }
  .ctl:active { transform: scale(.92); }
  .dots { display:flex; gap: clamp(3px, .8cqw, 8px); align-items:flex-end; height: calc(var(--btn) * .7); }
  .dot { width: clamp(6px, 1.4cqw, 14px); border-radius:99px; background: var(--bmc-divider); }
  .dot.on { background: var(--bmc-accent); }
  @container (max-width: 700px) { .ctlrow { justify-content:center; } }

  /* ---------- time left today */
  .timeleft { display:flex; align-items:center; gap:8px; width:100%; font-size: calc(var(--font) * .9); font-weight:700; line-height:1;
              font-variant-numeric: tabular-nums; }
  .timeleft:empty { display:none; }
  .timeleft .tbar { flex:1; height: clamp(10px, 1.4cqw, 16px); border-radius:99px; overflow:hidden; background: var(--bmc-divider); }
  .timeleft .tbar i { display:block; height:100%; border-radius:inherit; background: hsl(var(--hue, 120) 65% 45%); transition: width 1s linear, background-color 1s; }
  .timeleft.soon .sand, .timeleft.ending .sand { animation: sand 2s ease-in-out infinite; }
  .timeleft.ending .tbar i { width:100% !important; background: repeating-linear-gradient(-45deg, #fb8c00 0 8px, #ffb74d 8px 16px); }
  @keyframes sand { 0%, 60% { transform: rotate(0); } 80%, 100% { transform: rotate(180deg); } }
  .tl { position:absolute; z-index:2; left:6%; bottom:6%; padding:3px 8px; border-radius:99px; pointer-events:none; background: rgba(0,0,0,.66); color:#fff;
        font-size: calc(var(--font) * .8); font-weight:700; line-height:1.2; }
  /* time left of a category: in its heading and at the top of an opened folder */
  .cat { overflow:hidden; }
  .cat .ce { flex:none; }
  .cat .clock { flex:none; display:flex; } .cat .clock svg { width:1.15em; height:1.15em; fill:currentColor; }
  .cat .ct { flex: 0 1 auto; min-width:0; }
  .ctime { margin-left:auto; flex:none; min-width:0; display:flex; align-items:center; gap:.45em; font-size: calc(var(--font) * 1.1); font-weight:700; line-height:1;
           white-space:nowrap; font-variant-numeric: tabular-nums; }
  .ctime:empty { display:none; }
  .ctime .cbar { width: clamp(48px, 13cqw, 150px); height: clamp(9px, 1.3cqw, 14px); border-radius:99px; overflow:hidden;
                 background: color-mix(in srgb, currentColor 28%, transparent); }
  .ctime .cbar i { display:block; height:100%; border-radius:inherit; background: currentColor; transition: width .6s; }
  /* narrow category: the name comes first (see _fitHeads) */
  .ctime.nobar .cbar, .ctime.short .unit { display:none; }
  .ctime.soon .sand { animation: sand 2s ease-in-out infinite; }
  .crumb .ci { flex:none; }
  @container (max-width: 560px) { .shead .cbar { display:none; } }
  @container (max-width: 360px) { .shead .unit { display:none; } }
  .shead .ctime { padding: .45em .7em; border-radius:99px; background: var(--bmc-card); color: var(--bmc-text); box-shadow: 0 2px 6px rgba(0,0,0,.15); }

  /* ---------- formats (class set in _fit from the real width AND height of the card)
     default  = tall and wide (tablet, desktop): player bar at the bottom
     f-compact = narrow or low: small cover next to the title, all buttons in one row below
     f-side    = low and wide (phone held sideways, small wall display): player as a column on the right */
  .f-compact, .f-side { --gap: calc(clamp(8px, 2cqw, 14px) * var(--sp, 1)); --font: clamp(13px, 2cqw, 17px); }
  .f-compact .player, .f-side .player { display:grid; align-content:center; align-items:center; gap: calc(var(--gap) * .6) var(--gap);
            grid-template-columns: auto minmax(0, 1fr); grid-template-areas: "np meta" "np bar" "time time" "ctl ctl"; }
  .f-compact .side, .f-side .side { display:contents; }
  .f-compact .np, .f-side .np { grid-area:np; }
  .f-compact .meta, .f-side .meta { grid-area:meta; align-self:end; }
  .f-compact .chapbar, .f-side .chapbar { grid-area:bar; align-self:start; }
  .f-compact .ctlrow, .f-side .ctlrow { grid-area:ctl; }
  .f-compact .timeleft, .f-side .timeleft { grid-area:time; }
  .f-compact .cseg, .f-side .cseg { height:28px; }
  .f-compact .badge, .f-side .badge { right:3px; bottom:3px; padding:1px 6px; font-size:12px; }

  .f-compact { --cover: calc(clamp(60px, 16cqw, 104px) * var(--cs)); --nav: clamp(44px, 9cqw, 64px);
               --btn: calc(clamp(40px, 10.4cqw, 64px) * var(--bs)); --btn-main: calc(clamp(50px, 13.5cqw, 82px) * var(--bs)); }
  .f-compact .ctlrow { gap: 4px; justify-content:space-between; }
  .f-compact .controls, .f-compact .volume { gap: clamp(3px, 1.4cqw, 12px); }
  .f-compact .dots { gap: clamp(2px, .7cqw, 6px); }
  .f-compact .dot { width: clamp(4px, 1.2cqw, 9px); }
  @container (max-width: 350px) { .f-compact .dots { display:none; } }

  .f-side { flex-direction:row; --side: clamp(190px, 30cqw, 330px);
            --nav: clamp(42px, calc(var(--H) * .13), 64px); --cover: calc(clamp(56px, calc(var(--H) * .24), 84px) * var(--cs));
            --btn: calc(clamp(40px, min(calc(var(--H) * .13), calc(var(--side) / 6.2)), 64px) * var(--bs)); --btn-main: calc(var(--btn) * 1.3); }
  .f-side .area { min-width:0; }
  .f-side .player { width: var(--side); overflow-y:auto; scrollbar-width:none; }
  .f-side .ctlrow { flex-direction:column; flex-wrap:nowrap; align-items:center; justify-content:center; gap: calc(var(--gap) * .8); }
  .f-side .seg { --nav: clamp(40px, calc(var(--H) * .13), 60px); }
  @container (max-width: 640px) { .f-side .chapbtn { display:none; } }
  /* enough height for a big cover on top */
  .f-side.f-tall { --cover: calc(min(calc(var(--H) * .34), calc(var(--side) * .72)) * var(--cs)); }
  .f-side.f-tall .player { grid-template-columns: minmax(0, 1fr); grid-template-areas: "np" "meta" "bar" "time" "ctl"; justify-items:center; }
  .f-side.f-tall .meta { text-align:center; width:100%; }

  /* ---------- cover zoom */
  .zoom { position:fixed; inset:0; z-index:9999; display:flex; flex-direction:column; align-items:center; justify-content:center;
          gap:20px; background: rgba(0,0,0,.82);
          padding: calc(24px + ${INSET("top")}) calc(24px + ${INSET("right")}) calc(24px + ${INSET("bottom")}) calc(24px + ${INSET("left")}); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
          animation: fade .2s; }
  .zoom.hidden { display:none; }
  .zoom img, .zoom .ph { width:min(86vw, 68vh); height:min(86vw, 68vh); border-radius: 28px; object-fit:cover;
          box-shadow: 0 12px 40px rgba(0,0,0,.5); background: var(--bmc-card); }
  .zoom .ph { display:flex; align-items:center; justify-content:center; }
  .zoom .ph svg { width:40%; height:40%; fill: var(--bmc-text2); }
  .zoom .zt { color:#fff; text-align:center; max-width: 86vw; }
  .zoom .zt b { display:block; font-size: clamp(18px, 3vmin, 30px); }
  .zoom .zt span { font-size: clamp(14px, 2.4vmin, 22px); opacity:.8; }
  .chaps { width: min(92vw, 720px); max-height:100%; overflow-y:auto; display:flex; flex-direction:column; gap:8px;
           padding:14px; border-radius:24px; background: var(--bmc-card); box-shadow: 0 12px 40px rgba(0,0,0,.5); }
  .chrow { display:flex; align-items:center; gap:14px; padding:10px 14px; border:none; border-radius:16px; text-align:left;
           background: var(--bmc-surface); color: var(--bmc-text); font-size: clamp(15px, 2.2vmin, 20px); }
  .chrow .num { flex:none; width:44px; height:44px; border-radius:50%; display:flex; align-items:center; justify-content:center;
                font-weight:700; background: var(--bmc-card); }
  .chrow .cname { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .chrow .dur { flex:none; color: var(--bmc-text2); font-variant-numeric: tabular-nums; }
  .chrow.cur { background: var(--bmc-accent); color: var(--bmc-on-accent); }
  .chrow.cur .num { color: var(--bmc-accent); }
  .chrow.cur .dur { color: inherit; opacity:.85; }
  .chrow:active { transform: scale(.98); }
  .chapbtn.hidden { display:none; }
  /* shuffle: the pressed look says "mixed" without any text */
  .shufbtn.hidden { display:none; }
  .shufbtn.on { background: var(--bmc-accent); color:#fff; }
  .shufbtn.on svg { fill:#fff; }
  .f-compact .shufbtn:not(.hidden) ~ .chapbtn, .f-side .shufbtn:not(.hidden) ~ .chapbtn { display:none; }
  .inset { position:fixed; visibility:hidden; pointer-events:none; width:0; height: ${INSET("bottom")}; }
  @keyframes fade { from { opacity:0; } to { opacity:1; } }

  .shake { animation: shake .4s; }
  @keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-10px)} 75%{transform:translateX(10px)} }
`;

/** Dark text on light category colours. */
const isLight = (hex) => {
  const m = /^#(..)(..)(..)$/.exec(hex || "");
  if (!m) return false;
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
};

class BestMediaCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._stack = []; // open folders: {id, name, image}
    this._subItems = null;
    this._items = [];
    this._speaker = null;
    this._lastTap = 0;
    this._active = null;
    this._idle = null;
    this._locks = { all: false, players: {} }; // lock switches ("visitors here")
  }

  setConfig(config) {
    this._config = { ...config };
    this.setAttribute("data-theme", this._opt("theme"));
    if (this.shadowRoot.firstChild) {
      this._applyConfig();
      this._watchLocal();
      this._pickSpeaker();
      this._renderSpeakers();
      this._fetchLocks();
      this._renderGrid();
      this._updatePlayer(true);
    }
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

  /** Card config value or default. */
  _opt(key) {
    const c = this._config?.[key];
    return c !== undefined && c !== null && c !== "" ? c : DEFAULTS[key];
  }

  /** Normalised player list from the card config. */
  get _players() {
    const list = (this._config?.players || [])
      .map((p) => (typeof p === "string" ? { entity: p } : { ...p, entity: p.entity || p.entity_id }))
      .filter((p) => p.entity)
      .map((p) => ({ max_volume: 30, ...p }));
    if (this._localOn()) {
      const entity = localPlayer().entity || LOCAL;
      const own = list.find((p) => p.entity === entity); // also chosen as a normal player: show it once
      if (own) own.local = true;
      else
        list.push({
          entity,
          local: true,
          name: this._opt("local_name") || "Dieses Gerät",
          emoji: this._opt("local_emoji"),
          max_volume: Number(this._opt("local_max_volume")),
        });
    }
    return list;
  }

  /** Offer this device as a player? "phone" leaves out tablets, e.g. the one on the wall. */
  _localOn() {
    const mode = this._opt("local_player");
    if (mode === "off" || mode === false || !LocalPlayer.supported()) return false;
    return mode !== "phone" || Math.min(window.screen.width, window.screen.height) < 600;
  }

  _isLocal(entity) {
    return !!entity && this._localOn() && entity === (localPlayer().entity || LOCAL);
  }

  /** Library and listener for "this device". */
  _watchLocal() {
    const on = this.isConnected && this._localOn();
    if (on && !this._onLocal) {
      this._onLocal = () => {
        this._renderSpeakers();
        this._updatePlayer(true);
      };
      localPlayer().addEventListener("change", this._onLocal);
      localPlayer().load().catch((err) => console.error("bestmediacard: player for this device", err));
    } else if (!on && this._onLocal) {
      localPlayer().removeEventListener("change", this._onLocal);
      this._onLocal = null;
    }
    if (on) localPlayer().name = this._opt("local_name");
  }

  /** Connect this device (again). Tells the parents what is wrong if it does not work. */
  async _connectLocal() {
    const local = localPlayer();
    const before = local.entity || LOCAL;
    local.hass = this._hass;
    local.maxVolume = Math.min(Math.max(Number(this._players.find((p) => p.local)?.max_volume ?? 100), 0), 100) / 100;
    try {
      const entity = await local.connect();
      if (this._speaker === before) this._speaker = entity; // the first time, or the player was deleted
      return entity;
    } catch (err) {
      const message = `Dieses Gerät als Lautsprecher: ${err?.message || "keine Verbindung"}`;
      this.dispatchEvent(new CustomEvent("hass-notification", { detail: { message }, bubbles: true, composed: true }));
      throw err;
    }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) {
      this._build();
      this._watchLocal();
      this._load(null);
      this._fetchLocks();
      this._subscribe();
    }
    // Home Assistant hands every card every state change in the house: only work when one
    // of our players changed (state objects are replaced on change, so identity is enough).
    const players = this._players;
    let changed = first || players.length !== (this._seen ? this._seen.length : -1);
    const seen = players.map((p) => hass.states[p.entity]);
    if (!changed) changed = seen.some((st, i) => st !== this._seen[i]);
    this._seen = seen;
    if (!changed) return;
    this._updatePlayer();
    this._syncTick();
  }

  /** The chapter progress only needs a timer while something plays and the card is visible. */
  _syncTick() {
    const st = this._speaker && this._hass ? this._hass.states[this._speaker] : null;
    const want =
      this.isConnected && document.visibilityState === "visible" && st && st.state === "playing" &&
      (this._opt("show_chapter_bar") || this._time?.current);
    if (want && !this._tick) this._tick = setInterval(() => {
        this._renderChapbar();
        this._renderTime();
      }, 1000);
    if (!want && this._tick) {
      clearInterval(this._tick);
      this._tick = null;
    }
  }

  /* ---------------------------------------------------------------- DOM */

  _build() {
    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <ha-card>
        <div class="wrap">
          <div class="area">
          <div class="top">
            <div class="seg" role="tablist"></div>
          </div>
          <div class="stage">
            <div class="grid main"></div>
            <div class="veil sym-lock hidden" data-act="veil" aria-label="Gesperrt">
              <span class="lockbadge">${icon(P.lock)}</span>
            </div>
          </div>
            <div class="sheet-wrap hidden" data-act="close">
              <div class="sheet" data-act="noop">
                <div class="shead">
                  <button class="nav back" data-act="back" aria-label="Zurück">${icon(P.back)}</button>
                  <div class="crumbs"></div>
                  <div class="ctime"></div>
                  <button class="nav shufbtn hidden" data-act="shuffle" aria-label="Zufällig">${icon(P.shuffle)}</button>
                </div>
                <div class="grid sub"></div>
              </div>
            </div>
            <div class="flylayer"></div>
          </div>
          <div class="player">
            <button class="np" data-act="zoom" aria-label="Cover groß anzeigen"></button>
            <div class="side">
            <div class="meta"></div>
            <div class="chapbar"></div>
            <div class="timeleft"></div>
            <div class="ctlrow">
            <div class="controls">
              <button class="ctl" data-act="previous" aria-label="Zurück">${icon(P.prev)}</button>
              <button class="ctl main" data-act="play_pause" aria-label="Play/Pause">${icon(P.play)}</button>
              <button class="ctl" data-act="next" aria-label="Weiter">${icon(P.next)}</button>
              <button class="ctl shufbtn hidden" data-act="shuffle" aria-label="Zufällig">${icon(P.shuffle)}</button>
              <button class="ctl chapbtn" data-act="chapters" aria-label="Kapitel">${icon(P.list)}</button>
            </div>
            <div class="volume">
              <button class="ctl" data-act="vol_down" aria-label="Leiser">${icon(P.volDown)}</button>
              <div class="dots"></div>
              <button class="ctl" data-act="vol_up" aria-label="Lauter">${icon(P.volUp)}</button>
            </div>
            </div>
            </div>
          </div>
        </div>
      </ha-card>
      <div class="zoom hidden" data-act="unzoom"></div>
      <div class="zoom chapwrap hidden" data-act="unchap"><div class="chaps" data-act="noop"></div></div>
      <i class="inset"></i>`;
    this._applyConfig();
    this._watchSize();
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    this.shadowRoot.addEventListener("contextmenu", (ev) => ev.preventDefault());
  }

  _applyConfig() {
    const wrap = this.shadowRoot.querySelector(".wrap");
    if (!wrap) return;
    const layout = this._opt("layout");
    wrap.style.height = this._config.height || LAYOUT_HEIGHT[layout] || LAYOUT_HEIGHT.full;
    this._height = null;
    wrap.style.setProperty("--tile", `${this._opt("tile_size")}px`);
    wrap.style.setProperty("--bs", Number(this._opt("button_size")) / 100);
    wrap.style.setProperty("--cs", Number(this._opt("cover_size")) / 100);
    wrap.style.setProperty("--ss", Number(this._opt("switch_size")) / 100);
    wrap.style.setProperty("--sp", Number(this._opt("spacing")) / 100);
    this.shadowRoot.querySelector(".chapbtn")?.classList.toggle("hidden", !this._opt("show_chapters"));
    this._fit();
  }

  /** Choose the format from the real size of the card, then the number of columns. */
  _fit() {
    const wrap = this._$(".wrap");
    if (!wrap || !wrap.clientWidth) return;
    this._fitHeight(wrap);
    const w = wrap.clientWidth;
    const fixed = !!this._config.height || this._opt("layout") !== "auto"; // "auto" grows with its content
    const h = fixed ? wrap.clientHeight : Infinity;
    const side = w >= 480 && h < 640 && w > h * 1.25;
    wrap.classList.toggle("f-side", side);
    wrap.classList.toggle("f-tall", side && h >= 440);
    wrap.classList.toggle("f-compact", !side && (w < 700 || h < 640));
    wrap.style.setProperty("--H", `${fixed ? h : 900}px`);
    this._fitSwitch();
    this._fitGrid(this._$(".grid.main"), fixed);
    this._fitGrid(this._$(".grid.sub"), fixed);
  }

  /** Fill exactly the space between the top of the card and the home indicator / bottom edge. */
  _fitHeight(wrap) {
    if (this._config.height || this._opt("layout") === "auto") return;
    let top = this.getBoundingClientRect().top + window.scrollY;
    for (let el = this; el; el = el.assignedSlot || el.parentNode || el.host) if (el.scrollTop && el !== document.scrollingElement) top += el.scrollTop;
    // further down on a dashboard with other cards: keep the height of a whole screen
    if (top > window.innerHeight * 0.4 || top < 0) return;
    const card = this._$("ha-card");
    const framed = parseFloat(getComputedStyle(card).borderTopLeftRadius) > 0; // not in a panel view
    const height = Math.floor(window.innerHeight - top - this._$(".inset").offsetHeight - (framed ? 10 : 0));
    if (height < 240 || height === this._height) return;
    this._height = height;
    wrap.style.height = `${height}px`;
  }

  _fitSwitch() {
    const seg = this._$(".seg");
    seg.classList.remove("tight");
    if (seg.scrollWidth > seg.clientWidth + 1) seg.classList.add("tight");
  }

  _fitGrid(grid, fixed) {
    if (!grid || !grid.clientWidth) return; // folder is closed
    const css = getComputedStyle(grid);
    const gap = parseFloat(css.columnGap) || 0;
    const width = grid.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    let cols = Number(this._opt("columns"));
    if (!(cols > 0)) {
      let tile = Number(this._opt("tile_size"));
      if (tile === DEFAULTS.tile_size) {
        // default size: at least three per row where there is room, and never taller than the visible area
        if (width >= 440) tile = Math.min(tile, (width - 2 * gap) / 3);
        if (fixed) tile = Math.min(tile, Math.max(104, grid.clientHeight * 0.62));
      }
      cols = Math.max(2, Math.floor((width + gap + 0.5) / (tile + gap)));
    }
    if (Number(grid.dataset.cols) !== cols) {
      grid.dataset.cols = cols;
      grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    }
    grid.querySelectorAll(".group").forEach((g) => {
      // a single tile would leave no room for its heading
      const span = Math.min(cols, Math.max(Number(g.dataset.n), 2));
      g.style.gridColumn = `span ${span}`;
      g.style.gridTemplateColumns = `repeat(${span}, minmax(0, 1fr))`;
    });
    this._fitHeads(grid);
  }

  /** Follow every size change: rotation, split view, sidebar opened, window resized. */
  _watchSize() {
    if (this._sizeObs || !window.ResizeObserver || !this._$(".wrap")) return;
    this._sizeObs = new ResizeObserver(() => {
      cancelAnimationFrame(this._sizeRaf);
      this._sizeRaf = requestAnimationFrame(() => this._fit());
    });
    this._sizeObs.observe(this._$(".wrap"));
    this._onResize = () => this._fit(); // only the height changed (rotation, toolbar)
    window.addEventListener("resize", this._onResize);
    this._sizeObs.observe(this._$(".grid.main"));
  }

  _$(sel) {
    return this.shadowRoot.querySelector(sel);
  }

  /* --------------------------------------------------------------- data */

  async _load(folderId) {
    try {
      const res = await this._hass.callWS({ type: "bestmediacard/browse", folder_id: folderId });
      while (this._anim) await wait(50); // never swap tiles while covers are flying
      this._categories = res.categories || this._categories;
      const sig = JSON.stringify([res.items, res.categories]);
      if (folderId) {
        // ignore late answers for folders that are no longer open
        const open = this._stack[this._stack.length - 1];
        if (open?.id !== folderId) return;
        if (res.locked) {
          // the folder just became unavailable (time control): back to the start page
          this._clearFly();
          this._stack = [];
          this._goto();
          this._load(null);
          return;
        }
        this._subItems = res.items;
        open.shuffleChoice = !!res.shuffle_choice;
        if (open.sig !== sig || !this._$(".grid.sub .tile")) {
          open.sig = sig;
          this._renderSheet();
        }
      } else {
        this._items = res.items;
        if (this._sig !== sig) {
          this._sig = sig;
          this._renderGrid();
        }
      }
      this._pickSpeaker();
      this._renderSpeakers();
      this._applyLock();
      this._updatePlayer(true);
      this._syncTick();
      this._fetchTime();
      this._fetchPlayback();
    } catch (err) {
      console.error("bestmediacard browse", err);
      this._clearFly();
      this._shake(this._$(folderId ? ".sheet" : ".grid.main"));
    }
  }

  /* ---------------------------------------------------------- shuffle */

  /** Running tile and state of the shuffle button (also after the next song started by itself). */
  async _fetchPlayback(change) {
    const speaker = this._speaker;
    if (!speaker || speaker === LOCAL || !this._hass) return;
    try {
      const res = await this._hass.callWS({ type: "bestmediacard/playback", entity_id: speaker, ...change });
      if (speaker !== this._speaker) return;
      this._playback = res;
    } catch (err) {
      if (change) throw err;
      this._playback = null; // older integration
    }
    const ref = this._playback?.ref;
    if (ref && !this._pending && ref !== this._active) {
      this._active = ref;
      this.shadowRoot.querySelectorAll(".grid .tile").forEach((t) => t.classList.toggle("active", t.dataset.id === ref));
    }
    this._renderShuffle();
  }

  _renderShuffle() {
    const p = this._opt("show_shuffle") ? this._playback : null;
    const folder = this._stack[this._stack.length - 1];
    const show = (el, visible) => {
      if (!el) return;
      el.classList.toggle("hidden", !visible);
      el.classList.toggle("on", !!p?.shuffle);
      el.setAttribute("aria-pressed", String(!!p?.shuffle));
    };
    show(this._$(".controls .shufbtn"), !!p?.choice);
    show(this._$(".shead .shufbtn"), !!(p && folder?.shuffleChoice));
  }

  async _toggleShuffle(el) {
    const on = !this._playback?.shuffle;
    this._playback = { ...this._playback, shuffle: on }; // react at once
    this._renderShuffle();
    try {
      await this._fetchPlayback({ shuffle: on });
    } catch (err) {
      console.error("bestmediacard shuffle", err);
      this._playback = { ...this._playback, shuffle: !on };
      this._renderShuffle();
      this._shake(el);
    }
  }

  /* ---------------------------------------------------------- time left */

  /** Time left today: for what is playing, per category and per tile (only where a limit is set). */
  async _fetchTime() {
    if ((!this._opt("show_time_left") && this._categoryTime() === "off") || !this._speaker || this._speaker === LOCAL || !this._hass) return;
    const ids = [...(this._items || []), ...(this._subItems || [])].map((it) => it.id);
    const speaker = this._speaker;
    try {
      const res = await this._hass.callWS({ type: "bestmediacard/time_left", entity_id: speaker, refs: [...new Set(ids)] });
      if (speaker !== this._speaker) return;
      this._time = { ...res, at: Date.now() };
    } catch (err) {
      this._time = null; // older integration
    }
    this._applyTime();
    this._renderTime();
    this._syncTick();
  }

  _minutes(secs) {
    return Math.ceil(secs / 60);
  }

  /** Time left of categories: "bar" | "minutes" | "off". Cards that hid all times before stay that way. */
  _categoryTime() {
    if (this._config?.category_time === undefined && this._config?.show_time_left === false) return "off";
    const mode = this._opt("category_time");
    return ["bar", "minutes", "off"].includes(mode) ? mode : "off";
  }

  /** Draw the time left of a category into a heading (also "0" once it is used up). */
  _drawCategoryTime(box, id) {
    const mode = this._categoryTime();
    const left = mode === "off" ? undefined : this._time?.categories?.[id];
    if (left === undefined) {
      if (box.firstChild) box.innerHTML = "";
      return;
    }
    const total = this._time.totals?.[id];
    const bar = mode === "bar" && total > 0;
    const share = bar ? Math.max(0, Math.min(100, (left / total) * 100)) : 0;
    if (!box.firstChild || !!box.querySelector(".cbar") !== bar)
      box.innerHTML = `<span class="sand">⏳</span>${bar ? '<span class="cbar"><i></i></span>' : ""}<span class="cmin"></span><span class="unit">Min.</span>`;
    if (bar) box.querySelector("i").style.width = `${share.toFixed(1)}%`;
    box.querySelector(".cmin").textContent = this._minutes(left);
    box.classList.toggle("soon", left > 0 && left < 300);
    box.setAttribute("aria-label", `Noch ${this._minutes(left)} Minuten heute`);
  }

  /** Headings of narrow categories: first give up the bar, then "Min.", so the name stays readable. */
  _fitHeads(root) {
    root?.querySelectorAll(".cat").forEach((el) => {
      const time = el.querySelector(".ctime");
      if (!time) return;
      time.classList.remove("nobar", "short");
      if (!time.firstChild) return;
      const name = el.querySelector(".ct");
      const crowded = () => name.scrollWidth > name.clientWidth + 1 || time.getBoundingClientRect().right > el.getBoundingClientRect().right - 4;
      if (crowded()) time.classList.add("nobar");
      if (crowded()) time.classList.add("short");
    });
  }

  /** Time left on category headings, on the opened folder and on tiles with a limit of their own. */
  _applyTime() {
    const t = this._opt("show_time_left") ? this._time : null;
    const badge = (el, left) => {
      let b = el.querySelector(":scope > .tl");
      const text = left > 0 ? `⏳ ${this._minutes(left)}` : "";
      if (!text) return b?.remove();
      if (!b) el.appendChild((b = Object.assign(document.createElement("span"), { className: "tl" })));
      if (b.textContent !== text) b.textContent = text;
    };
    this.shadowRoot.querySelectorAll(".cat").forEach((el) => this._drawCategoryTime(el.querySelector(".ctime"), el.dataset.cat));
    this._fitHeads(this._$(".grid.main"));
    this._fitHeads(this._$(".grid.sub"));
    // opened folder: at the top, if everything in it belongs to the same category
    const inside = new Set((this._subItems || []).map((it) => it.category));
    const head = this._$(".shead .ctime");
    if (head) this._drawCategoryTime(head, inside.size === 1 ? [...inside][0] : "");
    this.shadowRoot.querySelectorAll(".grid .tile:not(.locked)").forEach((el) => {
      let left = t?.tiles[el.dataset.id];
      // without a heading the tile itself shows the time of its category
      if (!el.closest(".group")) {
        const it = [...(this._subItems || []), ...this._items].find((x) => x.id === el.dataset.id);
        const cat = t?.categories[it?.category];
        if (cat !== undefined && this._stack.length === 0 && this._categoryTime() !== "off") left = Math.min(left ?? Infinity, cat);
      }
      badge(el.querySelector(".cover"), left);
    });
  }

  /** Bar that runs empty for what is playing: green, orange, red. */
  _renderTime() {
    const box = this._$(".timeleft");
    if (!box) return;
    const cur = this._opt("show_time_left") && this._time?.current;
    const st = this._speaker ? this._hass.states[this._speaker]?.state : null;
    if (!cur || !["playing", "paused"].includes(st) || (!cur.left && !cur.ending)) {
      if (box.firstChild) box.innerHTML = "";
      return;
    }
    const left = Math.max(0, cur.left - (st === "playing" ? (Date.now() - this._time.at) / 1000 : 0));
    const share = Math.min(1, left / (cur.total || 1));
    if (!box.firstChild) box.innerHTML = `<span class="sand">⏳</span><span class="tbar"><i></i></span><span class="tmin"></span>`;
    box.classList.toggle("ending", !!cur.ending);
    box.classList.toggle("soon", left < 300);
    box.setAttribute("aria-label", cur.ending ? "Zeit ist um, läuft noch zu Ende" : `Noch ${this._minutes(left)} Minuten`);
    const bar = box.querySelector("i");
    bar.style.width = `${(share * 100).toFixed(1)}%`;
    bar.style.setProperty("--hue", Math.round(Math.min(1, share * 1.6) * 130));
    box.querySelector(".tmin").textContent = cur.ending ? "" : this._minutes(left);
  }

  _pickSpeaker() {
    const ids = this._players.map((p) => p.entity);
    if (this._speaker && ids.includes(this._speaker)) return;
    let stored = null;
    try {
      stored = window.localStorage.getItem(LS_KEY);
    } catch (e) {
      /* ignore */
    }
    if (stored === LOCAL) stored = this._players.find((p) => p.local)?.entity;
    this._speaker =
      [stored, this._opt("default_player"), ids[0]].find((id) => id && ids.includes(id)) || null;
  }

  /* ------------------------------------------------------------- render */

  _renderSpeakers() {
    const box = this._$(".seg");
    const players = this._players;
    box.style.display = players.length > 1 ? "flex" : "none";
    box.classList.toggle("nolabel", !this._opt("show_player_names"));
    box.innerHTML = players
      .map((p) => {
        const st = this._hass.states[p.entity];
        // this device connects when it is tapped, so it is never "off"
        const off = !p.local && (!st || st.state === "unavailable");
        const busy = p.local && ["connecting", "lost"].includes(localPlayer().state);
        const locked = this._isLocked(p.entity);
        const name = p.name || st?.attributes.friendly_name || p.entity;
        let face = "";
        if (p.image) face = `<img class="face" src="${esc(p.image)}" alt="">`;
        else if (p.emoji) face = `<span class="face">${esc(p.emoji)}</span>`;
        else if (p.icon) face = `<ha-icon class="face" icon="${esc(p.icon)}"></ha-icon>`;
        return `<button role="tab" aria-selected="${p.entity === this._speaker}" class="${off ? "off" : ""} ${locked ? "locked" : ""} ${busy ? "connecting" : ""}"
                  data-act="speaker" data-id="${esc(p.entity)}" aria-label="${esc(name)}${locked ? " (gesperrt)" : ""}">
                  ${face}<span class="label">${esc(name)}</span>${locked ? `<span class="lk">${icon(P.lock)}</span>` : ""}</button>`;
      })
      .join("");
    this._$(".top").style.display = players.length > 1 ? "flex" : "none";
    this._fitSwitch();
  }

  /** Tiles, with a heading per category if the folder contains more than one group. */
  _tiles(items) {
    if (!items.length) return `<div class="empty">${icon(P.music)}</div>`;
    const cats = this._opt("group_by_category") ? this._categories || [] : [];
    const groups = [...cats, null]
      .map((c) => ({
        c,
        items: items.filter((it) => (c ? it.category === c.id : !cats.some((x) => x.id === it.category))),
      }))
      .filter((g) => g.items.length);
    // a single group needs no heading, unless it is the place for the time left
    const timed = groups.length === 1 && !this._stack.length && this._categoryTime() !== "off" && groups[0].c?.limit > 0;
    if (groups.length < 2 && !timed) return this._tileList(items);
    return groups
      .map(({ c, items: part }) => {
        const emoji = c && c.emoji ? `<span class="ce">${esc(c.emoji)}</span>` : "";
        const color = c ? c.color || CAT_COLORS[cats.indexOf(c) % CAT_COLORS.length] : "";
        return `<section class="group" data-n="${part.length}" ${color ? `style="--c:${esc(color)}"` : ""}>
          <div class="cat ${isLight(color) ? "dark" : ""}" role="heading" aria-level="2" data-cat="${esc(c ? c.id : "")}">${emoji}<span class="ct">${esc(c ? c.name : "Weitere")}</span>${c?.locked ? `<span class="clock" role="img" aria-label="Gesperrt">${icon(P.lock)}</span>` : ""}<span class="ctime"></span></div>
          ${this._tileList(part)}</section>`;
      })
      .join("");
  }

  _tileList(items) {
    const showName = !!this._opt("show_names");
    const showArtist = !!this._opt("show_tile_artist");
    return items
      .map((it) => {
        const img = it.kind === "folder" ? this._pile(it) : it.image
          ? `<img src="${esc(it.image)}" loading="lazy" decoding="async" draggable="false" alt="">`
          : icon(P.music);
        const name = showName && it.name ? `<div class="name">${esc(it.name)}</div>` : "";
        const artist = showArtist && it.artist ? `<div class="artist">${esc(it.artist)}</div>` : "";
        if (it.locked) {
          // unavailable right now: greyed out with a big symbol (moon = "sleeping"), tap only wiggles
          const sym = ["moon", "lock", "hourglass"].includes(it.locked.symbol) ? it.locked.symbol : "moon";
          return `<button class="tile ${it.kind} locked sym-${sym}" data-act="locked" data-id="${esc(it.id)}"
                    aria-label="${esc(it.name)} (gerade nicht verfügbar)" aria-disabled="true">
                    <div class="cover">${img}<span class="lockbadge">${icon(P[sym])}</span></div>${name}${artist}</button>`;
        }
        return `<button class="tile ${it.kind} ${it.id === this._active ? "active" : ""}"
                  data-act="${it.kind === "folder" ? "open" : "play"}" data-id="${esc(it.id)}" aria-label="${esc(it.name)}">
                  <div class="cover">${img}</div>${name}${artist}</button>`;
      })
      .join("");
  }

  /** Folder tile: up to three covers lying on top of each other, each slightly twisted. */
  _pile(it) {
    const stack = (it.stack || []).filter((u) => u !== it.image);
    const top = it.image || stack.shift() || null;
    const back = stack.slice(0, 2);
    while (back.length < 2) back.push(null); // empty cards behind so it still reads as a pile
    let h = 0;
    for (const ch of String(it.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = (n) => ((h >>> (n * 5)) % 100) / 100; // stable per folder
    const card = (url, cls, r, x, y) =>
      `<div class="pile ${cls}" style="--r:${r.toFixed(1)}deg;--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%">${
        url ? `<img src="${esc(url)}" loading="lazy" decoding="async" draggable="false" alt="">` : icon(cls === "top" ? P.folder : P.music)
      }</div>`;
    return (
      card(back[1], "b2", -13 - rnd(1) * 5, -8 - rnd(2) * 3, 4) +
      card(back[0], "b1", 10 + rnd(3) * 5, 8 + rnd(4) * 3, -3) +
      card(top, "top", (rnd(5) - 0.5) * 6, 0, 2)
    );
  }

  _renderGrid() {
    const grid = this._$(".grid.main");
    grid.innerHTML = this._players.length
      ? this._tiles(this._items)
      : `<div class="hint">Bitte in der Kartenkonfiguration mindestens einen Player auswählen.</div>`;
    this._fitGrid(grid, !!this._config.height || this._opt("layout") !== "auto");
    this._applyTime();
  }

  /** Folder pop-up: header with back arrow + picture breadcrumb, tinted in the folder's colour. */
  _renderSheet() {
    const wrap = this._$(".sheet-wrap");
    const open = this._stack.length > 0;
    const wasHidden = wrap.classList.contains("hidden");
    wrap.classList.toggle("hidden", !open);
    if (!open) {
      wrap.classList.remove("closing", "anim");
      return;
    }
    if (wasHidden) {
      const sheet = this._$(".sheet");
      wrap.classList.toggle("anim", this._animOn());
      if (this._animOn()) {
        // start transparent and fade the panel in while the covers fly out of the pile
        wrap.classList.add("closing");
        void wrap.offsetWidth;
        requestAnimationFrame(() => wrap.classList.remove("closing"));
      } else {
        sheet.style.animation = "none";
        void sheet.offsetWidth;
        sheet.style.animation = "";
      }
    }

    const showName = !!this._opt("show_names");
    const crumbImg = (f) =>
      f.image ? `<img src="${esc(f.image)}" alt="" draggable="false">` : icon(f.home ? P.home : P.folder);
    const path = [{ home: true, name: "" }, ...this._stack];
    this._$(".crumbs").innerHTML = path
      .map((f, i) => {
        const cur = i === path.length - 1;
        const sep = i ? `<span class="sep">${icon(P.chevron)}</span>` : "";
        return `${sep}<button class="crumb ${cur ? "cur" : ""} ${f.home ? "home" : ""}" data-act="crumb" data-i="${i - 1}"
                  aria-label="${esc(f.home ? "Start" : f.name)}">
                  <span class="ci">${crumbImg(f)}</span>${cur && showName && f.name ? `<span class="cn">${esc(f.name)}</span>` : ""}
                </button>`;
      })
      .join("");
    const crumbs = this._$(".crumbs");
    crumbs.scrollLeft = crumbs.scrollWidth;

    const sub = this._$(".grid.sub");
    const key = `${this._stack[this._stack.length - 1].id}|${(this._subItems || []).length}`;
    sub.innerHTML = this._subItems ? this._tiles(this._subItems) : "";
    this._fitGrid(sub, !!this._config.height || this._opt("layout") !== "auto");
    if (sub.dataset.key !== key) sub.scrollTop = 0;
    sub.dataset.key = key;
    this._applyTime();
    if (this._flyFrom && this._subItems && !this._anim) this._flyIn();

    this._renderShuffle();
    this._tint(this._stack[this._stack.length - 1].image);
  }

  /** Average colour of the folder cover (same-origin via the HA image proxy). */
  _tint(url) {
    const sheet = this._$(".sheet");
    this._tints = this._tints || {};
    const apply = (c) => sheet.style.setProperty("--tint", c || "var(--bmc-accent)");
    if (!url) return apply(null);
    if (url in this._tints) return apply(this._tints[url]);
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 8;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, 8, 8);
        const d = ctx.getImageData(0, 0, 8, 8).data;
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) {
          r += d[i];
          g += d[i + 1];
          b += d[i + 2];
        }
        const n = d.length / 4;
        this._tints[url] = `rgb(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)})`;
      } catch (e) {
        this._tints[url] = null;
      }
      if (this._stack[this._stack.length - 1]?.image === url) apply(this._tints[url]);
    };
    img.onerror = () => (this._tints[url] = null);
    img.src = url;
  }

  _updatePlayer(force = false) {
    if (!this._hass || !this._$(".player")) return;
    const st = this._speaker ? this._hass.states[this._speaker] : null;
    const spk = this._players.find((p) => p.entity === this._speaker);
    this._$(".player").style.visibility = st ? "visible" : "hidden";
    if (!st) return;
    const a = st.attributes;

    // Some players drop title/cover while paused: keep the last known values.
    this._last = this._last || {};
    const gone = ["off", "unavailable"].includes(st.state);
    if (gone) delete this._last[this._speaker];
    else if (a.media_title || a.entity_picture)
      this._last[this._speaker] = {
        pic: a.entity_picture || this._last[this._speaker]?.pic || "",
        title: a.media_title || "",
        artist: a.media_artist || a.media_album_artist || a.media_album_name || "",
      };
    const now = this._last[this._speaker] || { pic: "", title: "", artist: "" };
    this._now = now;

    const np = this._$(".np");
    const src = now.pic ? this._hass.hassUrl(now.pic) : "";
    if (force || np.dataset.src !== src) {
      np.dataset.src = src;
      np.innerHTML = (src ? `<img src="${esc(src)}" alt="">` : icon(P.music)) + `<span class="badge"></span>`;
    }

    const meta = this._$(".meta");
    const title = this._opt("show_now_playing") ? now.title : "";
    const artist = title ? now.artist : "";
    const metaKey = `${title}|${artist}`;
    if (force || meta.dataset.key !== metaKey) {
      meta.dataset.key = metaKey;
      meta.innerHTML = title
        ? `<div class="t">${esc(title)}</div>${artist ? `<div class="a">${esc(artist)}</div>` : ""}`
        : "";
    }
    if (!this._$(".zoom").classList.contains("hidden")) this._renderZoom();

    // chapters: refetch the queue whenever the track changes
    // Fetch the chapter list only when the album/playlist changes or the current title is not
    // in the list we already have, not on every track change.
    const chapKey = `${this._speaker}|${a.media_album_name || ""}|${a.media_playlist || ""}`;
    const known =
      this._chap && this._chap.speaker === this._speaker && a.media_title &&
      this._chap.items.some((c) => c.name === a.media_title);
    const wantChapters = this._opt("show_chapter_bar") || this._opt("show_chapters");
    if (wantChapters && !["off", "unavailable", "idle"].includes(st.state) &&
        (this._chapKey !== chapKey || (!known && this._chapTitle !== a.media_title))) {
      this._chapKey = chapKey;
      this._chapTitle = a.media_title;
      clearTimeout(this._chapTimer);
      this._chapTimer = setTimeout(() => this._fetchChapters(), 400);
    }
    this._renderChapbar();
    this._renderTime();

    const playing = st.state === "playing";
    const main = this._$(".ctl.main");
    if (force || main.dataset.playing !== String(playing)) {
      main.dataset.playing = String(playing);
      main.innerHTML = icon(playing ? P.pause : P.play);
    }

    const n = Number(this._opt("volume_dots"));
    const max = (Number(spk?.max_volume ?? 30) || 1) / 100;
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
    if (this._anim) return; // covers are flying
    this._resetIdle();
    const act = el.dataset.act;
    const now = Date.now();
    // Toddler protection: ignore rapid repeated taps on play/transport.
    const guard = ["play", "play_pause", "next", "previous", "jump"].includes(act)
      ? Number(this._opt("tap_guard_ms"))
      : ["zoom", "unzoom", "noop", "close", "chapters", "unchap"].includes(act) ? 0 : act === "locked" ? 500 : 250;
    if (now - this._lastTap < guard) return;
    this._lastTap = now;

    // lock switch on for this room: nothing may change the music, tapping only wiggles the lock
    if (LOCKED_ACTS.includes(act) && this._isLocked(this._speaker)) {
      this._nope(this._$(".veil"));
      return;
    }

    // browsers only allow sound that starts directly in a tap
    const own = this._isLocal(act === "speaker" ? el.dataset.id : this._speaker);
    const playing = this._hass.states[this._speaker]?.state === "playing";
    if (own && (["speaker", "play", "next", "previous", "jump"].includes(act) || (act === "play_pause" && !playing))) {
      localPlayer().hass = this._hass;
      localPlayer().unlock();
    }

    switch (act) {
      case "zoom":
        this._renderZoom();
        this._$(".zoom").classList.remove("hidden");
        break;
      case "unzoom":
        this._$(".zoom").classList.add("hidden");
        break;
      case "noop":
        break;
      case "locked":
        this._nope(el);
        break;
      case "chapters":
        this._openChapters();
        break;
      case "unchap":
        this._$(".chapwrap").classList.add("hidden");
        break;
      case "jump":
        this._$(".chapwrap").classList.add("hidden");
        this._call(el, { type: "bestmediacard/jump", index: Number(el.dataset.i) }).then(() =>
          setTimeout(() => this._fetchChapters(), 800)
        );
        break;
      case "open": {
        const list = this._stack.length ? this._subItems || [] : this._items;
        const it = list.find((x) => x.id === el.dataset.id) || { id: el.dataset.id };
        const open = this._stack[this._stack.length - 1];
        if (open) Object.assign(open, { items: this._subItems, scroll: this._$(".grid.sub").scrollTop });
        if (this._animOn()) this._liftPile(el);
        this._stack.push({ id: it.id, name: it.name, image: it.image || it.stack?.[0] || null });
        this._subItems = null;
        this._renderSheet();
        this._load(it.id);
        break;
      }
      case "shuffle":
        this._toggleShuffle(el);
        break;
      case "back":
        this._leave(this._stack.length - 1);
        break;
      case "crumb":
        this._leave(Number(el.dataset.i) + 1);
        break;
      case "close":
      case "home":
        this._leave(0);
        break;
      case "speaker": {
        if (this._isLocked(el.dataset.id)) {
          this._nope(el); // locked room cannot be chosen
          break;
        }
        if (this._isLocal(el.dataset.id)) this._chooseLocal();
        else this._choose(el.dataset.id);
        break;
      }
      case "play":
        this._play(el);
        break;
      case "vol_up":
      case "vol_down":
        this._call(el, { type: "bestmediacard/volume", direction: act === "vol_up" ? "up" : "down" });
        break;
      default:
        // no network: at least the pause button has to work
        if (act === "play_pause" && this._isLocal(this._speaker) && localPlayer().state === "lost") {
          localPlayer().silence();
          break;
        }
        this._call(el, { type: "bestmediacard/control", action: act });
    }
  }

  async _chooseLocal() {
    try {
      this._choose(await this._connectLocal());
    } catch (err) {
      console.error("bestmediacard: this device", err);
      this._shake(this._$(".seg"));
    }
  }

  /** Switch the card to a player. */
  _choose(entity) {
    const previous = this._speaker;
    this._speaker = entity;
    // music never moves out of a locked room (e.g. the visitors' music in the living room)
    if (this._opt("follow_music") && previous && previous !== this._speaker && !this._isLocked(previous))
      this._transfer(previous, this._speaker);
    try {
      window.localStorage.setItem(LS_KEY, this._isLocal(this._speaker) ? LOCAL : this._speaker);
    } catch (e) {
      /* ignore */
    }
    this._renderSpeakers();
    this._applyLock();
    this._time = null;
    this._playback = null;
    this._renderShuffle();
    this._fetchTime();
    this._fetchPlayback();
    this._updatePlayer(true);
    this._syncTick();
  }

  async _play(el) {
    // Ignore further taps until the requested item actually plays (prevents restarting it again and again).
    if (this._pending) return;
    if (this._active === el.dataset.id && this._hass.states[this._speaker]?.state === "playing" &&
        Date.now() - (this._activeAt || 0) < 15000) return;
    this._pending = true;
    this._activeAt = Date.now();
    el.classList.add("loading");
    try {
      await this._playInner(el);
      const until = Date.now() + 8000;
      while (Date.now() < until && this._hass.states[this._speaker]?.state !== "playing") {
        await new Promise((r) => setTimeout(r, 250));
      }
    } finally {
      this._pending = false;
      this.shadowRoot.querySelectorAll(".tile.loading").forEach((t) => t.classList.remove("loading"));
    }
  }

  async _playInner(el) {
    this._active = el.dataset.id;
    this.shadowRoot.querySelectorAll(".tile.active").forEach((t) => t.classList.remove("active"));
    el.classList.add("active");
    await this._call(el, { type: "bestmediacard/play", ref: el.dataset.id });
  }

  /** Feedback when a locked tile is tapped: wiggle, and sleepy "Zzz" for the moon. */
  _nope(el) {
    el.classList.remove("nope");
    void el.offsetWidth;
    el.classList.add("nope");
    if (el.classList.contains("sym-moon")) {
      const cover = el.querySelector(".cover");
      ["z", "Z", "Z"].forEach((ch, i) => {
        const z = document.createElement("span");
        z.className = "zzz";
        z.textContent = ch;
        z.style.animationDelay = `${i * 0.25}s`;
        z.style.left = `${58 + i * 8}%`;
        cover.appendChild(z);
        setTimeout(() => z.remove(), 2400);
      });
    }
  }

  async _openChapters() {
    if (!this._speaker) return;
    const wrap = this._$(".chapwrap");
    const box = this._$(".chaps");
    box.innerHTML = `<div class="hint">…</div>`;
    wrap.classList.remove("hidden");
    try {
      const res = await this._hass.callWS({ type: "bestmediacard/chapters", entity_id: this._speaker });
      const fmt = (sec) => {
        if (!sec) return "";
        const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = Math.floor(sec % 60);
        return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
      };
      box.innerHTML = res.items.length
        ? res.items
            .map(
              (c) => `<button class="chrow ${c.index === res.index ? "cur" : ""}" data-act="jump" data-i="${c.index}">
                <span class="num">${c.index + 1}</span><span class="cname">${esc(c.name)}</span><span class="dur">${fmt(c.duration)}</span>
              </button>`
            )
            .join("")
        : `<div class="hint">${icon(P.music)}</div>`;
      box.querySelector(".chrow.cur")?.scrollIntoView({ block: "center" });
    } catch (err) {
      console.error("bestmediacard chapters", err);
      wrap.classList.add("hidden");
      this._shake(this._$(".chapbtn"));
    }
  }

  /* ------------------------------------------------------- animations */

  _animOn() {
    if (!this._opt("animations") || !Element.prototype.animate) return false;
    try {
      return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) {
      return true;
    }
  }

  /** Tiles of a grid that are visible right now (only those fly). */
  _visibleTiles(grid) {
    const box = grid.getBoundingClientRect();
    return [...grid.querySelectorAll(".tile")]
      .filter((t) => {
        const c = t.querySelector(".cover").getBoundingClientRect();
        return c.width > 0 && c.bottom > box.top + 4 && c.top < box.bottom - 4;
      })
      .slice(0, 16);
  }

  /** The three cards of a folder pile, top first: centre, size and rotation. */
  _pileShape(tile) {
    return [".pile.top", ".pile.b1", ".pile.b2"].map((sel) => {
      const el = tile.querySelector(sel);
      const b = el.getBoundingClientRect(); // rotating keeps the centre
      return {
        x: b.left + b.width / 2,
        y: b.top + b.height / 2,
        w: el.offsetWidth,
        r: parseFloat(el.style.getPropertyValue("--r")) || 0,
      };
    });
  }

  /** Copy of a tile's cover in the fly layer, exactly on top of the original. */
  _clone(tile, z) {
    const layer = this._$(".flylayer");
    const base = this._$(".area").getBoundingClientRect();
    const b = tile.querySelector(".cover").getBoundingClientRect();
    const fly = document.createElement("div");
    fly.className = tile.className.replace(/\b(away|nope)\b/g, "") + " fly";
    fly.appendChild(tile.querySelector(".cover").cloneNode(true)).classList.remove("away");
    Object.assign(fly.style, { left: `${b.left - base.left}px`, top: `${b.top - base.top}px`, width: `${b.width}px`, height: `${b.height}px`, zIndex: z });
    layer.appendChild(fly);
    return { fly, x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width };
  }

  _clearFly() {
    const layer = this._$(".flylayer");
    if (!layer) return;
    layer.innerHTML = "";
    this.shadowRoot.querySelectorAll(".away").forEach((x) => x.classList.remove("away"));
    this.shadowRoot.querySelectorAll(".landing").forEach((x) => x.classList.remove("landing"));
    this._flyFrom = null;
  }

  /**
   * Move cover copies between their places in the grid and a folder pile. The order on top of each
   * other never changes: the first cover is the top of the pile, later ones lie further down.
   */
  async _flight(clones, shape, open) {
    const last = shape.length - 1;
    const runs = clones.map((c, i) => {
      const p = shape[Math.min(i, last)];
      const hidden = i > last; // more covers than the pile shows: they appear from / vanish below it
      const pile = {
        transform: `translate(${p.x - c.x}px, ${p.y - c.y}px) rotate(${p.r}deg) scale(${p.w / c.w})`,
        opacity: hidden ? 0 : 1,
      };
      const place = { transform: "none", opacity: 1 };
      const frames = open
        ? [pile, { opacity: 1, offset: 0.35 }, place]
        : [place, { opacity: 1, offset: 0.7 }, pile];
      return c.fly.animate(frames, {
        duration: open ? 460 : 340,
        delay: open ? i * 24 : (clones.length - 1 - i) * 14,
        easing: open ? "cubic-bezier(.2,.8,.2,1)" : "cubic-bezier(.45,.05,.3,1)",
        fill: "both",
      }).finished.catch(() => {});
    });
    await Promise.race([Promise.all(runs), wait(2000)]);
  }

  /** Lift the pile off its tile: it stays visible above the opening window until the content is there. */
  _liftPile(tile) {
    this._clearFly();
    this._flyFrom = { shape: this._pileShape(tile), pile: this._clone(tile, 200) };
    tile.querySelector(".cover").classList.add("away");
  }

  async _flyIn() {
    const from = this._flyFrom;
    const sub = this._$(".grid.sub");
    this._anim = true;
    sub.classList.add("landing");
    try {
      const tiles = this._visibleTiles(sub);
      const imgs = tiles.flatMap((t) => [...t.querySelectorAll("img")]);
      await Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), wait(400)]);
      if (tiles.length) {
        const clones = tiles.map((t, i) => this._clone(t, 100 - i));
        // the copy of the pile has the same shape: dissolve it into the first covers
        from.pile.fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "both" });
        await this._flight(clones, from.shape, true);
      }
    } finally {
      this._clearFly();
      this._anim = false;
    }
  }

  /** Leave the folder pop-up to the given depth (0 = closed), covers fly back onto their pile. */
  async _leave(depth) {
    depth = Math.max(0, Math.min(depth, this._stack.length));
    if (depth === this._stack.length || this._anim) return;
    const id = this._stack[depth].id; // the folder that gets closed
    const parent = depth ? this._stack[depth - 1] : null;
    const sub = this._$(".grid.sub");
    const waiting = !!this._flyFrom; // closed before the content arrived
    this._clearFly();
    const clones = this._animOn() && !waiting && this._subItems ? this._visibleTiles(sub).map((t, i) => this._clone(t, 100 - i)) : [];
    this._stack = this._stack.slice(0, depth);
    this._subItems = parent?.items || null;
    if (clones.length && (!depth || this._subItems)) {
      this._anim = true;
      try {
        if (depth) {
          this._renderSheet();
          sub.scrollTop = parent.scroll || 0;
          sub.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
        } else {
          sub.classList.add("landing"); // window fades, the start page shows through
          this._$(".sheet-wrap").classList.add("closing");
        }
        const tile = [...(depth ? sub : this._$(".grid.main")).querySelectorAll(".tile.folder")].find((t) => t.dataset.id === id);
        if (tile) {
          tile.querySelector(".cover").classList.add("away");
          await this._flight(clones, this._pileShape(tile), false);
          // the real pile lies below in the same place: fade the copies out instead of cutting
          tile.querySelector(".cover").classList.remove("away");
          await Promise.all(clones.map((c) => c.fly.animate([{ opacity: 0 }], { duration: 110, fill: "forwards" }).finished.catch(() => {})));
        } else {
          await Promise.all(clones.map((c) => c.fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }).finished.catch(() => {})));
        }
      } finally {
        this._clearFly();
        this._anim = false;
      }
    }
    this._goto();
  }

  _goto() {
    const open = this._stack[this._stack.length - 1];
    if (!open || !this._subItems) this._renderSheet();
    else if (!this._$(".grid.sub .tile")) this._renderSheet();
    if (open) this._load(open.id);
  }

  _renderZoom() {
    const now = this._now || {};
    const src = now.pic ? this._hass.hassUrl(now.pic) : "";
    const key = `${src}|${now.title}|${now.artist}|${this._opt("show_now_playing")}`;
    const z = this._$(".zoom");
    if (z.dataset.key === key) return;
    z.dataset.key = key;
    const text =
      this._opt("show_now_playing") && now.title
        ? `<div class="zt" data-act="noop"><b>${esc(now.title)}</b>${now.artist ? `<span>${esc(now.artist)}</span>` : ""}</div>`
        : "";
    z.innerHTML = `${src ? `<img src="${esc(src)}" alt="" data-act="noop">` : `<div class="ph" data-act="noop">${icon(P.music)}</div>`}${text}`;
  }

  async _transfer(source, target) {
    const p = this._players.find((x) => x.entity === target) || {};
    try {
      await this._hass.callWS({
        type: "bestmediacard/transfer",
        source,
        target,
        max_volume: Math.min(Math.max(Number(p.max_volume ?? 30), 0), 100) / 100,
      });
    } catch (err) {
      console.error("bestmediacard transfer", err);
      this._shake(this._$(".seg"));
    }
  }

  async _call(el, msg) {
    if (!this._speaker) {
      this._shake(this._$(".seg"));
      return;
    }
    try {
      if (this._isLocal(this._speaker)) await this._connectLocal();
      const p = this._players.find((x) => x.entity === this._speaker) || {};
      await this._hass.callWS({
        ...msg,
        entity_id: this._speaker,
        max_volume: Math.min(Math.max(Number(p.max_volume ?? 30), 0), 100) / 100,
        ...(msg.type === "bestmediacard/volume" ? { step: Number(this._opt("volume_step")) / 100 } : {}),
      });
    } catch (err) {
      console.error("bestmediacard", msg.type, err);
      this._shake(el);
    }
  }

  /* --------------------------------------------------------------- locks */

  _isLocked(entity) {
    if (!entity) return false;
    return !!(this._locks.all || this._locks.players[entity]);
  }

  /** Lock state of our players (switches "Sperre …" of the integration). */
  async _fetchLocks() {
    if (!this._hass || !this._players.length) return;
    try {
      const res = await this._hass.callWS({
        type: "bestmediacard/locks",
        entity_ids: this._players.map((p) => p.entity).filter((id) => id !== LOCAL),
      });
      this._locks = { all: !!res.all, players: res.players || {} };
    } catch (err) {
      // older integration without locks: behave as unlocked
      this._locks = { all: false, players: {} };
    }
    if (!this._$(".seg")) return;
    this._renderSpeakers();
    this._applyLock();
  }

  /** Grey out tiles and player bar of a locked room and show a big lock on top. */
  _applyLock() {
    const locked = this._isLocked(this._speaker);
    const wrap = this._$(".wrap");
    if (!wrap) return;
    const was = wrap.classList.contains("locked");
    wrap.classList.toggle("locked", locked);
    this._$(".veil").classList.toggle("hidden", !locked);
    if (locked && !was) {
      if (this._stack.length) this._leave(0);
      this._$(".chapwrap")?.classList.add("hidden");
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
      if (this._stack.length) this._leave(0);
    }, secs * 1000);
  }

  /** Reload automatically when the parents save or a source (playlist, artist …) changed. */
  async _subscribe() {
    if (this._unsubEvents || !this._hass?.connection) return;
    try {
      this._unsubEvents = await this._hass.connection.subscribeMessage(
        (ev) => {
          if (ev?.reason === "locks") this._fetchLocks();
          else if (ev?.reason === "queue") {
            // next tile, other order or more songs: tile, button and chapters follow
            clearTimeout(this._queueTimer);
            this._queueTimer = setTimeout(() => {
              this._fetchPlayback();
              this._fetchChapters();
              this._fetchTime();
            }, 200);
          } else if (ev?.reason === "time") {
            clearTimeout(this._timeTimer);
            this._timeTimer = setTimeout(() => this._fetchTime(), 250);
          } else this._reloadAll();
        }, {
        type: "bestmediacard/subscribe",
      });
    } catch (err) {
      console.warn("bestmediacard: no live updates", err);
    }
  }

  _reloadAll() {
    clearTimeout(this._reloadTimer);
    this._reloadTimer = setTimeout(() => {
      this._load(null);
      this._fetchLocks();
      if (this._stack.length) this._load(this._stack[this._stack.length - 1].id);
    }, 300);
  }

  connectedCallback() {
    if (this._hass && !this._unsubEvents) this._subscribe();
    // iPad woke up / app came back to the foreground: fetch fresh content
    if (!this._onVisible) {
      this._onVisible = () => {
        if (document.visibilityState === "hidden") {
          this._hiddenAt = Date.now();
        } else if (this._hass && this._$(".grid") && Date.now() - (this._hiddenAt || 0) > 30000) {
          this._reloadAll(); // was away for a while (iPad asleep): fetch fresh content
        }
        this._syncTick();
      };
      document.addEventListener("visibilitychange", this._onVisible);
    }
    this._syncTick();
    this._watchSize();
    if (this._hass) this._watchLocal();
  }

  disconnectedCallback() {
    this._watchLocal(); // the music itself goes on
    this._sizeObs?.disconnect();
    this._sizeObs = null;
    window.removeEventListener("resize", this._onResize);
    this._clearFly();
    cancelAnimationFrame(this._sizeRaf);
    clearInterval(this._tick);
    this._tick = null;
    if (this._onVisible) {
      document.removeEventListener("visibilitychange", this._onVisible);
      this._onVisible = null;
    }
    clearTimeout(this._idle);
    clearInterval(this._tick);
    if (this._unsubEvents) {
      Promise.resolve(this._unsubEvents)
        .then((unsub) => unsub())
        .catch(() => {});
      this._unsubEvents = null;
    }
  }

  /* ------------------------------------------------------- chapter bar */

  async _fetchChapters() {
    const speaker = this._speaker;
    if (!speaker || !this._hass || (!this._opt("show_chapter_bar") && !this._opt("show_chapters"))) return;
    try {
      const res = await this._hass.callWS({ type: "bestmediacard/chapters", entity_id: speaker });
      if (speaker !== this._speaker) return;
      this._chap = { speaker, items: res.items || [], index: res.index };
    } catch (err) {
      this._chap = { speaker, items: [], index: null };
    }
    this._chapStruct = null;
    this._renderChapbar();
  }

  _renderChapbar() {
    const bar = this._$(".chapbar");
    if (!bar || !this._hass) return;
    const st = this._speaker ? this._hass.states[this._speaker] : null;
    const badge = this._$(".np .badge");
    if (!st || !this._opt("show_chapter_bar") || ["off", "unavailable"].includes(st.state) || !this._last?.[this._speaker]) {
      bar.innerHTML = "";
      this._chapStruct = null;
      if (badge) badge.textContent = "";
      return;
    }
    const a = st.attributes;
    const chap = this._chap && this._chap.speaker === this._speaker ? this._chap : { items: [], index: null };
    let items = chap.items;
    let cur = chap.index ?? 0;
    // the server index can lag behind a track change: prefer matching the title
    const byTitle = a.media_title ? items.findIndex((c) => c.name === a.media_title) : -1;
    if (byTitle >= 0) cur = byTitle;
    if (items.length < 2) {
      items = [{ index: 0, duration: a.media_duration || 1 }];
      cur = 0;
    }
    cur = Math.min(Math.max(cur, 0), items.length - 1);

    let pos = Number(a.media_position || 0);
    if (st.state === "playing" && a.media_position_updated_at) {
      pos += Math.max(0, (Date.now() - Date.parse(a.media_position_updated_at)) / 1000);
    }
    const dur = Number(a.media_duration || items[cur].duration || 0);
    const pct = dur > 0 ? Math.min(100, (pos / dur) * 100) : 0;

    const struct = `${this._speaker}|${items.length}|${cur}`;
    if (this._chapStruct !== struct) {
      this._chapStruct = struct;
      const jump = items.length > 1;
      bar.classList.toggle("many", items.length > 30);
      bar.innerHTML = items
        .map((c, i) => {
          const w = items.length > 30 ? 1 : Math.max(Number(c.duration) || 1, 1);
          return `<button class="cseg ${i === cur ? "cur" : ""}" style="--w:${w}"
                    ${jump ? `data-act="jump" data-i="${c.index}"` : ""} aria-label="Kapitel ${i + 1}">
                    <span class="bar"><span class="fill" style="width:${i < cur ? 100 : 0}%"></span></span></button>`;
        })
        .join("");
    }
    const fill = bar.querySelector(".cseg.cur .fill");
    if (fill) fill.style.width = `${pct.toFixed(2)}%`;
    if (badge) badge.textContent = items.length > 1 ? `${cur + 1}/${items.length}` : "";
  }
}

const PERCENT = (min, max, step = 1, unit = "%") => ({ number: { min, max, step, mode: "slider", unit_of_measurement: unit } });
const playerKey = (id) => `p_${id.replace(/[^a-z0-9]/gi, "_")}`;
const EDITOR_LABELS = {
  players: "Player, die das Kind auswählen kann",
  name: "Name (leer = Name aus Home Assistant)",
  emoji: "Emoji (z. B. 🦁)",
  icon: "oder Icon",
  image: "oder Bild-URL (z. B. /local/kinder/wohnzimmer.jpg)",
  max_volume: "Maximale Lautstärke über die Karte",
  default_player: "Vorausgewählter Player",
  volume_step: "Lautstärke-Schritt pro Tipp",
  tap_guard_ms: "Schutz gegen Mehrfach-Tippen",
  idle_timeout: "Zurück zur Startseite nach (0 = nie)",
  layout: "Höhe der Karte",
  show_player_names: "Namen im Player-Schalter anzeigen",
  show_names: "Titel unter den Kacheln",
  show_tile_artist: "Künstler unter den Kacheln",
  show_time_left: "Restzeit im Player und an Kacheln mit eigenem Tageslimit",
  category_time: "Verbleibendes Tageslimit oben in der Kategorie",
  group_by_category: "Nach Kategorien gruppieren (Kategorien pflegst du unter „Kinder-Player“)",
  show_now_playing: "Titel und Künstler im Player (was gerade läuft)",
  tile_size: "Kachelgröße (Mindestbreite, bestimmt die Spaltenzahl automatisch)",
  button_size: "Größe der Knöpfe",
  switch_size: "Größe des Player-Schalters oben",
  theme: "Farbschema",
  animations: "Animationen (Cover fliegen beim Öffnen/Schließen von Ordnern)",
  spacing: "Abstände und Ränder",
  show_chapter_bar: "Kapitel-Leiste (Fortschritt pro Kapitel, Tippen springt dorthin)",
  show_chapters: "Kapitel-Knopf (Titel des laufenden Albums anzeigen und anspringen)",
  show_shuffle: "Zufalls-Knopf anzeigen (bei Liedern, die nacheinander laufen)",
  cover_size: "Größe des Covers in der Player-Leiste",
  columns: "Feste Anzahl Spalten (0 = automatisch nach Kachelgröße)",
  follow_music: "Musik wandert mit, wenn ein anderer Player gewählt wird",
  volume_dots: "Anzahl Lautstärke-Balken",
  local_player: "Musik auf diesem Gerät abspielen, z. B. unterwegs",
  local_name: "Name (leer = Dieses Gerät)",
  local_emoji: "Emoji",
  local_max_volume: "Maximale Lautstärke über die Karte",
};
const PLAYER_FIELDS = ["name", "emoji", "icon", "image", "max_volume"];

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

  _players() {
    return (this._config.players || []).map((p) => (typeof p === "string" ? { entity: p } : { ...p, entity: p.entity || p.entity_id }));
  }

  _schema() {
    const players = this._players();
    const name = (id) => this._hass?.states[id]?.attributes.friendly_name || id;
    return [
      {
        name: "players",
        selector: { entity: { multiple: true, filter: { domain: "media_player", integration: "music_assistant" } } },
      },
      ...players.map((p) => ({
        type: "expandable",
        name: playerKey(p.entity),
        title: `${p.emoji ? p.emoji + " " : ""}${p.name || name(p.entity)} · max. ${p.max_volume ?? 30} %`,
        icon: p.icon || "mdi:speaker",
        schema: [
          { name: "max_volume", selector: PERCENT(0, 100) },
          { name: "name", selector: { text: {} } },
          { name: "emoji", selector: { text: {} } },
          { name: "icon", selector: { icon: {} } },
          { name: "image", selector: { text: {} } },
        ],
      })),
      {
        type: "expandable",
        name: "",
        flatten: true,
        title: "Bedienung",
        icon: "mdi:gesture-tap",
        schema: [
          { name: "follow_music", selector: { boolean: {} } },
          { name: "default_player", selector: { entity: { domain: "media_player", include_entities: players.map((p) => p.entity) } } },
          { name: "volume_step", selector: PERCENT(1, 20) },
          { name: "tap_guard_ms", selector: PERCENT(0, 3000, 100, "ms") },
          { name: "idle_timeout", selector: PERCENT(0, 600, 10, "s") },
        ],
      },
      {
        type: "expandable",
        name: "",
        flatten: true,
        title: "Dieses Gerät (unterwegs hören)",
        icon: "mdi:cellphone-sound",
        schema: [
          {
            name: "local_player",
            selector: {
              select: {
                mode: "dropdown",
                options: [
                  { value: "off", label: "Aus" },
                  { value: "phone", label: "Nur auf Handys anbieten" },
                  { value: "always", label: "Auf allen Geräten anbieten (auch Tablet und PC)" },
                ],
              },
            },
          },
          { name: "local_max_volume", selector: PERCENT(0, 100) },
          { name: "local_name", selector: { text: {} } },
          { name: "local_emoji", selector: { text: {} } },
        ],
      },
      {
        type: "expandable",
        name: "",
        flatten: true,
        title: "Anzeige",
        icon: "mdi:palette-outline",
        schema: [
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
          {
            name: "theme",
            selector: {
              select: {
                mode: "dropdown",
                options: [
                  { value: "auto", label: "Automatisch (folgt dem Betriebssystem)" },
                  { value: "light", label: "Immer hell" },
                  { value: "dark", label: "Immer dunkel" },
                  { value: "ha", label: "Wie das Home-Assistant-Design" },
                ],
              },
            },
          },
          { name: "animations", selector: { boolean: {} } },
          { name: "show_player_names", selector: { boolean: {} } },
          { name: "show_names", selector: { boolean: {} } },
          { name: "show_tile_artist", selector: { boolean: {} } },
          { name: "group_by_category", selector: { boolean: {} } },
          { name: "show_time_left", selector: { boolean: {} } },
          {
            name: "category_time",
            selector: {
              select: {
                mode: "dropdown",
                options: [
                  { value: "bar", label: "Balken und Minuten" },
                  { value: "minutes", label: "Nur Minuten" },
                  { value: "off", label: "Nicht anzeigen" },
                ],
              },
            },
          },
          { name: "show_now_playing", selector: { boolean: {} } },
          { name: "show_chapter_bar", selector: { boolean: {} } },
          { name: "show_chapters", selector: { boolean: {} } },
          { name: "show_shuffle", selector: { boolean: {} } },
          { name: "tile_size", selector: PERCENT(100, 500, 10, "px") },
          { name: "columns", selector: PERCENT(0, 10, 1, "") },
          { name: "button_size", selector: PERCENT(50, 200, 5) },
          { name: "switch_size", selector: PERCENT(50, 150, 5) },
          { name: "spacing", selector: PERCENT(25, 150, 5) },
          { name: "cover_size", selector: PERCENT(50, 250, 5) },
          { name: "volume_dots", selector: PERCENT(3, 12, 1, "") },
        ],
      },
    ];
  }

  _data() {
    const { players, ...rest } = this._config;
    const data = { ...DEFAULTS, ...rest, players: this._players().map((p) => p.entity) };
    delete data.layout_height;
    for (const p of this._players()) {
      const sec = { max_volume: 30 };
      PLAYER_FIELDS.forEach((f) => p[f] !== undefined && (sec[f] = p[f]));
      data[playerKey(p.entity)] = sec;
    }
    return data;
  }

  _changed(value) {
    const old = Object.fromEntries(this._players().map((p) => [p.entity, p]));
    const players = (value.players || []).map((id) => {
      const sec = value[playerKey(id)] || old[id] || {};
      const p = { entity: id };
      PLAYER_FIELDS.forEach((f) => {
        if (sec[f] !== undefined && sec[f] !== "" && sec[f] !== null) p[f] = sec[f];
      });
      if (p.max_volume === undefined) p.max_volume = 30;
      return p;
    });
    const cfg = { type: this._config.type, players };
    for (const [k, v] of Object.entries(value)) {
      if (k === "players" || k.startsWith("p_") || v === undefined || v === "") continue;
      if (k in DEFAULTS && JSON.stringify(v) === JSON.stringify(DEFAULTS[k])) continue; // keep YAML short
      cfg[k] = v;
    }
    for (const k of Object.keys(this._config)) {
      if (!(k in DEFAULTS) && !(k in cfg) && k !== "players") cfg[k] = this._config[k]; // unknown keys stay
    }
    this._config = cfg;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: cfg }, bubbles: true, composed: true }));
    this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:12px">
          <div class="form"></div>
          <p style="margin:0;color:var(--secondary-text-color);font-size:14px">
            Ordner und Inhalte pflegst du in der Seitenleiste unter <a href="/bestmediacard">Kinder-Player</a>.
          </p>
        </div>`;
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => EDITOR_LABELS[s.name] || s.title || s.name;
      this._form.addEventListener("value-changed", (ev) => this._changed(ev.detail.value));
      this.querySelector(".form").appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = this._schema();
    this._form.data = this._data();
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
    preview: false,
  });
  console.info(`%c BESTMEDIACARD %c ${CARD_VERSION} `, "background:#7c4dff;color:#fff", "");
}
