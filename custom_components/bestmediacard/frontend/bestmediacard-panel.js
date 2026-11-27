/* Best Media Card – parent panel (admin). Plain web component, no build step. */

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () =>
  (window.crypto && crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).slice(0, 12);

const SOURCE_LABEL = {
  manual: "Manuell (Einträge hier pflegen)",
  playlist: "Spotify-/MA-Playlist → Titel als Kacheln",
  artist: "Künstler / Serie → Alben als Kacheln",
  album: "Album → Titel als Kacheln",
};
const SORT_LABEL = { natural: "Name (Folge 2 vor Folge 10)", year: "Jahr aufsteigend", year_desc: "Jahr absteigend", source: "Wie in der Quelle" };
const RESUME_LABEL = { inherit: "Wie übergeordneter Ordner", on: "Ja, an letzter Stelle fortsetzen", off: "Nein, immer von vorne" };
const TYPE_TO_SOURCE = { playlist: "playlist", artist: "artist", album: "album" };

class BestMediaCardPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = "content";
    this._sel = null;
    this._cfg = null;
    this._dirty = false;
    this._results = [];
    this._preview = null;
    this._msg = "";
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._init();
  }

  set narrow(v) {
    this._narrow = v;
  }

  async _init() {
    this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
    this.shadowRoot.addEventListener("change", (e) => this._onChange(e));
    this.shadowRoot.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.id === "q") this._search();
    });
    await this._reload();
  }

  async _reload() {
    try {
      const res = await this._hass.callWS({ type: "bestmediacard/config/get" });
      this._cfg = res.config;
      this._candidates = res.candidates;
      this._dirty = false;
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

  _touch() {
    this._dirty = true;
    this._msg = "";
  }

  /* ------------------------------------------------------------ render */

  _render() {
    if (!this._cfg) {
      this.shadowRoot.innerHTML = `<div style="padding:24px">${esc(this._msg || "Lade …")}</div>`;
      return;
    }
    const tabs = [
      ["content", "Inhalte"],
      ["speakers", "Lautsprecher"],
      ["settings", "Einstellungen"],
    ]
      .map(([k, l]) => `<button class="tab ${this._tab === k ? "on" : ""}" data-act="tab" data-tab="${k}">${l}</button>`)
      .join("");
    let body = "";
    if (this._tab === "content") body = this._renderContent();
    if (this._tab === "speakers") body = this._renderSpeakers();
    if (this._tab === "settings") body = this._renderSettings();

    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <div class="head">
        <ha-menu-button></ha-menu-button>
        <h1>Kinder-Player</h1>
        <div class="tabs">${tabs}</div>
        <span class="msg">${esc(this._msg)}</span>
        <button class="primary" data-act="save" ${this._dirty ? "" : "disabled"}>Speichern</button>
      </div>
      <div class="body">${body}</div>`;
    const menu = this.shadowRoot.querySelector("ha-menu-button");
    if (menu) {
      menu.hass = this._hass;
      menu.narrow = this._narrow;
    }
  }

  _renderTree(parent, depth) {
    return this._children(parent)
      .map((n) => {
        const ico = n.type === "folder" ? (n.source?.type && n.source.type !== "manual" ? "🔄" : "📁") : "🎵";
        const row = `<div class="tnode ${n.id === this._sel ? "sel" : ""} ${n.hidden ? "hid" : ""}"
          style="padding-left:${12 + depth * 20}px" data-act="select" data-id="${n.id}">
          ${ico} ${esc(n.name || "(ohne Namen)")}${n.hidden ? " · ausgeblendet" : ""}</div>`;
        const kids = n.type === "folder" && (!n.source || n.source.type === "manual") ? this._renderTree(n.id, depth + 1) : "";
        return row + kids;
      })
      .join("");
  }

  _renderContent() {
    const sel = this._sel ? this._node(this._sel) : null;
    return `
      <div class="cols">
        <div class="panel tree">
          <div class="row">
            <button data-act="add" data-type="folder">+ Ordner</button>
            <button data-act="add" data-type="media">+ Eintrag</button>
          </div>
          <div class="tnode ${this._sel === null ? "sel" : ""}" data-act="select" data-id="">🏠 Startseite</div>
          ${this._renderTree(null, 1) || '<p class="hint">Noch leer – lege einen Ordner oder Eintrag an.</p>'}
        </div>
        <div class="panel editor">${sel ? this._renderEditor(sel) : this._renderRootHint()}</div>
      </div>`;
  }

  _renderRootHint() {
    return `<h2>Startseite</h2>
      <p class="hint">Neue Ordner und Einträge landen im ausgewählten Ordner (bzw. auf der Startseite).
      Ordner mit 🔄 füllen sich automatisch aus einer Quelle, z. B. allen Folgen einer Hörspielserie.</p>`;
  }

  _select(name, path, value, labels) {
    return `<select data-field="${path}">${Object.entries(labels)
      .map(([k, l]) => `<option value="${k}" ${k === value ? "selected" : ""}>${esc(l)}</option>`)
      .join("")}</select>`;
  }

  _renderEditor(n) {
    const isFolder = n.type === "folder";
    const src = n.source || { type: "manual", uri: "", sort: "natural" };
    const dynamic = isFolder && src.type !== "manual";
    const results = this._results.length
      ? `<div class="results">${this._results
          .map(
            (r, i) => `<div class="res">
              ${r.image ? `<img src="${esc(r.image)}">` : `<div class="ph"></div>`}
              <div class="rt"><b>${esc(r.name)}</b><small>${esc(r.media_type)}${r.subtitle ? " · " + esc(r.subtitle) : ""} · ${esc(r.provider)}</small></div>
              <button data-act="pick" data-i="${i}">Übernehmen</button></div>`
          )
          .join("")}</div>`
      : "";
    const searchBox = `
      <label>Suchen (Music Assistant: Spotify + lokale Bibliothek)</label>
      <div class="row"><input id="q" placeholder="z. B. Benjamin Blümchen"><button data-act="search">Suchen</button></div>
      ${results}`;

    let preview = "";
    if (dynamic) {
      const list =
        this._preview && this._preview.id === n.id
          ? this._preview.items
              .map((c) => {
                const hidden = (n.excluded || []).includes(c.uri);
                return `<label class="pv ${hidden ? "hid" : ""}">
                  <input type="checkbox" data-act="toggle-ex" data-uri="${esc(c.uri)}" ${hidden ? "" : "checked"}>
                  ${c.image ? `<img src="${esc(c.image)}">` : ""}<span>${esc(c.name)}</span></label>`;
              })
              .join("") || '<p class="hint">Keine Einträge gefunden.</p>'
          : "";
      preview = `<h3>Inhalt der Quelle</h3>
        <p class="hint">Haken entfernen, um einzelne Kacheln auszublenden.</p>
        <button data-act="preview">Vorschau laden</button>
        <div class="pvlist">${list}</div>`;
    }

    return `
      <h2>${isFolder ? (dynamic ? "🔄 Automatischer Ordner" : "📁 Ordner") : "🎵 Eintrag"}</h2>
      <label>Name (nur für euch, das Kind sieht nur Bilder)</label>
      <input data-field="name" value="${esc(n.name)}">
      <label>Bild-URL (leer = Cover automatisch)</label>
      <input data-field="image" value="${esc(n.image)}" placeholder="/local/kinder/bild.png oder https://…">
      ${
        isFolder
          ? `<label>Inhalt</label>${this._select("src", "source.type", src.type, SOURCE_LABEL)}
             ${
               dynamic
                 ? `<label>Quelle (URI)</label><input data-field="source.uri" value="${esc(src.uri)}" placeholder="spotify:artist:… oder https://open.spotify.com/…">
                    <label>Sortierung</label>${this._select("sort", "source.sort", src.sort, SORT_LABEL)}
                    ${searchBox}`
                 : ""
             }`
          : `<label>URI</label><input data-field="uri" value="${esc(n.uri)}" placeholder="spotify:album:… / library://album/12 / https://open.spotify.com/…">
             ${searchBox}`
      }
      <label>Fortsetzen</label>${this._select("resume", "resume", n.resume || "inherit", RESUME_LABEL)}
      <label class="cb"><input type="checkbox" data-field="hidden" ${n.hidden ? "checked" : ""}> Ausblenden</label>
      <div class="row actions">
        <button data-act="move" data-dir="-1">↑</button>
        <button data-act="move" data-dir="1">↓</button>
        <button class="danger" data-act="delete">Löschen</button>
      </div>
      ${preview}`;
  }

  _renderSpeakers() {
    const used = new Set(this._cfg.speakers.map((s) => s.entity_id));
    const options = (this._candidates || [])
      .filter((c) => !used.has(c.entity_id))
      .map((c) => `<option value="${esc(c.entity_id)}">${esc(c.name)} (${esc(c.entity_id)})</option>`)
      .join("");
    const list = this._cfg.speakers
      .map((s, i) => {
        const pct = Math.round((s.max_volume ?? 0.3) * 100);
        return `<div class="panel spk">
          <div class="spkhead"><b>${esc(s.name || s.entity_id)}</b><small>${esc(s.entity_id)}</small>
            <button class="danger" data-act="spk-del" data-i="${i}">Entfernen</button></div>
          <div class="grid2">
            <div><label>Name</label><input data-spk="${i}" data-field="name" value="${esc(s.name)}"></div>
            <div><label>Symbol (Emoji)</label><input data-spk="${i}" data-field="icon" value="${esc(s.icon)}" placeholder="🦁"></div>
            <div class="full"><label>Bild-URL (statt Emoji)</label><input data-spk="${i}" data-field="image" value="${esc(s.image)}" placeholder="/local/kinder/wohnzimmer.jpg"></div>
            <div class="full"><label>Maximale Lautstärke auf der Karte: <b>${pct}%</b></label>
              <input type="range" min="0" max="100" step="1" data-spk="${i}" data-field="max_volume" value="${pct}"></div>
          </div></div>`;
      })
      .join("");
    return `
      <div class="panel">
        <p class="hint">Nur hier freigegebene Lautsprecher kann das Kind auswählen. Das Limit gilt nur für Bedienung über die Karte:
        Ist der Lautsprecher lauter eingestellt, wird er bei der nächsten Aktion auf der Karte auf das Limit gesetzt.</p>
        <div class="row">
          <select id="newspk">${options || "<option value=''>Keine weiteren Music-Assistant-Player</option>"}</select>
          <button data-act="spk-add">Hinzufügen</button>
        </div>
      </div>
      ${list}`;
  }

  _renderSettings() {
    const s = this._cfg.settings || {};
    const v = (k, d) => (s[k] ?? d);
    const spk = this._cfg.speakers
      .map((x) => `<option value="${esc(x.entity_id)}" ${x.entity_id === s.default_speaker ? "selected" : ""}>${esc(x.name || x.entity_id)}</option>`)
      .join("");
    const range = (key, label, min, max, step, val, unit) => `
      <label>${label}: <b>${val}${unit}</b></label>
      <input type="range" min="${min}" max="${max}" step="${step}" data-set="${key}" value="${val}">`;
    return `
      <div class="panel">
        <h2>Bedienung</h2>
        ${range("volume_step", "Lautstärke-Schritt pro Tipp", 1, 20, 1, Math.round(v("volume_step", 0.05) * 100), "%")}
        ${range("tap_guard_ms", "Schutz gegen Mehrfach-Tippen (Wartezeit)", 0, 3000, 100, v("tap_guard_ms", 700), " ms")}
        ${range("idle_timeout", "Zurück zur Startseite nach (0 = nie)", 0, 600, 10, v("idle_timeout", 120), " s")}
        <label>Standard-Lautsprecher</label>
        <select data-set="default_speaker"><option value="">(erster in der Liste)</option>${spk}</select>
        <p class="hint">Auf jedem Gerät merkt sich die Karte den zuletzt gewählten Lautsprecher.</p>
      </div>
      <div class="panel">
        <h2>Anzeige</h2>
        ${range("tile_size", "Kachelgröße (Mindestbreite)", 100, 500, 10, v("tile_size", 220), " px")}
        ${range("volume_dots", "Anzahl Lautstärke-Balken", 3, 12, 1, v("volume_dots", 6), "")}
        <label class="cb"><input type="checkbox" data-set="show_names" ${s.show_names ? "checked" : ""}> Titel unter den Kacheln anzeigen</label>
        <label class="cb"><input type="checkbox" data-set="show_tile_artist" ${s.show_tile_artist ? "checked" : ""}> Künstler unter den Kacheln anzeigen</label>
        <label class="cb"><input type="checkbox" data-set="show_now_playing" ${s.show_now_playing ?? true ? "checked" : ""}> Titel und Künstler im Player anzeigen (was gerade läuft)</label>
      </div>
      <div class="panel">
        <h2>Fortsetzen</h2>
        <label class="cb"><input type="checkbox" data-set="default_resume" ${s.default_resume ? "checked" : ""}>
          Standard: an letzter Stelle fortsetzen (gilt, wenn Ordner/Eintrag „wie übergeordnet“ steht)</label>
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
        break;
      case "select":
        this._sel = el.dataset.id || null;
        this._results = [];
        break;
      case "add": {
        let parent = null;
        if (sel) parent = sel.type === "folder" && (!sel.source || sel.source.type === "manual") ? sel.id : sel.parent ?? null;
        const siblings = this._children(parent);
        const node = {
          id: uid(),
          type: el.dataset.type,
          parent,
          name: el.dataset.type === "folder" ? "Neuer Ordner" : "",
          image: "",
          order: siblings.length ? Math.max(...siblings.map((s) => s.order)) + 1 : 0,
          hidden: false,
          resume: "inherit",
          uri: "",
          source: { type: "manual", uri: "", sort: "natural" },
          excluded: [],
        };
        this._cfg.nodes.push(node);
        this._sel = node.id;
        this._results = [];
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
        if (!sel || !window.confirm(`„${sel.name || "Eintrag"}“ inkl. Inhalt löschen?`)) return;
        const drop = new Set([sel.id]);
        let grew = true;
        while (grew) {
          grew = false;
          for (const n of this._cfg.nodes) if (!drop.has(n.id) && drop.has(n.parent)) (drop.add(n.id), (grew = true));
        }
        this._cfg.nodes = this._cfg.nodes.filter((n) => !drop.has(n.id));
        this._sel = sel.parent ?? null;
        this._touch();
        break;
      }
      case "search":
        this._search();
        return;
      case "pick": {
        const r = this._results[Number(el.dataset.i)];
        if (!r || !sel) return;
        if (sel.type === "folder") {
          sel.source = sel.source || { type: "manual", uri: "", sort: "natural" };
          sel.source.uri = r.uri;
          if (TYPE_TO_SOURCE[r.media_type]) sel.source.type = TYPE_TO_SOURCE[r.media_type];
          if (!sel.name || sel.name === "Neuer Ordner") sel.name = r.name;
        } else {
          sel.uri = r.uri;
          if (!sel.name) sel.name = r.name;
        }
        this._results = [];
        this._touch();
        break;
      }
      case "preview":
        this._loadPreview(sel);
        return;
      case "toggle-ex": {
        if (!sel) return;
        const uri = el.dataset.uri;
        const ex = new Set(sel.excluded || []);
        el.checked ? ex.delete(uri) : ex.add(uri);
        sel.excluded = [...ex];
        this._touch();
        break;
      }
      case "spk-add": {
        const id = this.shadowRoot.getElementById("newspk").value;
        if (!id) return;
        const c = (this._candidates || []).find((x) => x.entity_id === id);
        this._cfg.speakers.push({ entity_id: id, name: c ? c.name : "", icon: "", image: "", max_volume: 0.3 });
        this._touch();
        break;
      }
      case "spk-del":
        this._cfg.speakers.splice(Number(el.dataset.i), 1);
        this._touch();
        break;
      case "save":
        this._save();
        return;
      default:
        return;
    }
    this._render();
  }

  _onChange(e) {
    const t = e.target;
    const value = t.type === "checkbox" ? t.checked : t.value;
    if (t.dataset.spk !== undefined && t.dataset.field) {
      const s = this._cfg.speakers[Number(t.dataset.spk)];
      s[t.dataset.field] = t.dataset.field === "max_volume" ? Number(value) / 100 : value;
    } else if (t.dataset.set) {
      this._cfg.settings = this._cfg.settings || {};
      const key = t.dataset.set;
      let val = value;
      if (key === "volume_step") val = Number(value) / 100;
      else if (t.type === "range") val = Number(value);
      this._cfg.settings[key] = val;
    } else if (t.dataset.field && this._sel) {
      const n = this._node(this._sel);
      this._setPath(n, t.dataset.field, value);
      if (t.dataset.field.startsWith("source.")) this._preview = null;
    } else {
      return;
    }
    this._touch();
    this._render();
  }

  async _search() {
    const q = this.shadowRoot.getElementById("q");
    if (!q || !q.value.trim()) return;
    const query = q.value.trim();
    this._msg = "Suche …";
    this._render();
    try {
      this._results = await this._hass.callWS({ type: "bestmediacard/search", query });
      this._msg = this._results.length ? "" : "Nichts gefunden";
    } catch (err) {
      this._msg = `Suche fehlgeschlagen: ${err.message || err}`;
    }
    this._render();
    const q2 = this.shadowRoot.getElementById("q");
    if (q2) q2.value = query;
  }

  async _loadPreview(node) {
    if (!node) return;
    this._msg = "Lade Vorschau …";
    this._render();
    try {
      const items = await this._hass.callWS({ type: "bestmediacard/preview", source: node.source });
      this._preview = { id: node.id, items };
      this._msg = "";
    } catch (err) {
      this._msg = `Vorschau fehlgeschlagen: ${err.message || err}`;
    }
    this._render();
  }

  async _save() {
    try {
      this._cfg = await this._hass.callWS({ type: "bestmediacard/config/save", config: this._cfg });
      this._dirty = false;
      this._msg = "Gespeichert ✓";
    } catch (err) {
      this._msg = `Speichern fehlgeschlagen: ${err.message || err}`;
    }
    this._render();
  }
}

const STYLE = `
  :host { display:block; min-height:100vh; background: var(--primary-background-color); color: var(--primary-text-color);
          font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif); }
  .head { display:flex; align-items:center; gap:16px; padding:8px 16px; background: var(--app-header-background-color, var(--primary-color));
          color: var(--app-header-text-color, #fff); flex-wrap:wrap; position:sticky; top:0; z-index:2; }
  h1 { font-size:20px; font-weight:400; margin:0 12px 0 0; }
  .tabs { display:flex; gap:4px; }
  .tab { background:transparent; color:inherit; border:none; padding:10px 14px; border-bottom:3px solid transparent; cursor:pointer; font-size:15px; }
  .tab.on { border-bottom-color: currentColor; }
  .msg { margin-left:auto; font-size:14px; opacity:.9; }
  button { font:inherit; padding:8px 14px; border-radius:8px; border:1px solid var(--divider-color); cursor:pointer;
           background: var(--card-background-color); color: var(--primary-text-color); }
  button.primary { background: var(--card-background-color); color: var(--primary-color); font-weight:600; border:none; }
  button.primary:disabled { opacity:.5; cursor:default; }
  button.danger { color: var(--error-color, #db4437); }
  .body { padding:16px; max-width:1200px; margin:0 auto; display:flex; flex-direction:column; gap:16px; }
  .cols { display:grid; grid-template-columns: minmax(260px, 1fr) 2fr; gap:16px; }
  @media (max-width: 800px) { .cols { grid-template-columns: 1fr; } }
  .panel { background: var(--card-background-color); border-radius: var(--ha-card-border-radius, 12px); padding:16px;
           box-shadow: var(--ha-card-box-shadow, 0 2px 2px rgba(0,0,0,.14)); }
  .tree { display:flex; flex-direction:column; gap:2px; }
  .tnode { padding:8px 12px; border-radius:8px; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .tnode:hover { background: var(--secondary-background-color); }
  .tnode.sel { background: var(--primary-color); color: var(--text-primary-color, #fff); }
  .tnode.hid { opacity:.5; }
  .row { display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:8px; }
  .row input, .row select { flex:1; }
  .actions { margin-top:16px; }
  h2 { margin:0 0 8px; font-size:18px; } h3 { margin:24px 0 4px; font-size:16px; }
  label { display:block; font-size:13px; color: var(--secondary-text-color); margin:12px 0 4px; }
  label.cb { display:flex; gap:8px; align-items:center; color: var(--primary-text-color); font-size:14px; }
  input, select { font:inherit; width:100%; padding:8px 10px; border-radius:8px; border:1px solid var(--divider-color);
                  background: var(--secondary-background-color); color: var(--primary-text-color); box-sizing:border-box; }
  input[type=checkbox] { width:auto; } input[type=range] { padding:0; }
  .hint { font-size:13px; color: var(--secondary-text-color); }
  .results { display:flex; flex-direction:column; gap:6px; max-height:360px; overflow:auto; margin-top:6px; }
  .res { display:flex; gap:10px; align-items:center; padding:6px; border-radius:8px; background: var(--secondary-background-color); }
  .res img, .res .ph { width:48px; height:48px; border-radius:6px; object-fit:cover; background: var(--divider-color); flex:none; }
  .rt { flex:1; display:flex; flex-direction:column; min-width:0; } .rt small { color: var(--secondary-text-color); }
  .pvlist { display:grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap:10px; margin-top:10px; }
  .pv { display:flex; flex-direction:column; gap:4px; margin:0; color: var(--primary-text-color); font-size:12px; position:relative; }
  .pv img { width:100%; aspect-ratio:1; object-fit:cover; border-radius:8px; }
  .pv input { position:absolute; top:6px; left:6px; width:20px; height:20px; }
  .pv.hid img { opacity:.3; }
  .spkhead { display:flex; gap:12px; align-items:baseline; } .spkhead small { color: var(--secondary-text-color); flex:1; }
  .grid2 { display:grid; grid-template-columns: 1fr 1fr; gap:0 16px; } .grid2 .full { grid-column: 1 / -1; }
`;

customElements.define("bestmediacard-panel", BestMediaCardPanel);
