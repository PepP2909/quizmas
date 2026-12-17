/* Quizmas – gemeinsame Helfer für Host und Spieler */
(function () {
  'use strict';

  const QM = (window.QM = {});

  QM.AVATARS = ['🎅', '🤶', '🦌', '⛄', '🧝', '🎄', '🍪', '🎁', '🐧', '🦊', '🧦', '🍭', '🌟', '🔔', '🕯️', '🧸'];
  QM.STYLE_KEYS = ['red', 'green', 'gold', 'blue'];
  QM.STYLE_NAMES = ['Stern', 'Tanne', 'Glocke', 'Schneeflocke'];

  /* ---------- Symbole (eigene SVGs) ---------- */
  const svg = (body, extra = '') =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;
  const stroke = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

  QM.ICONS = {
    star: svg('<path d="M12 2.6 14.47 9.2 21.51 9.51 15.99 13.9 17.88 20.69 12 16.8 6.12 20.69 8.01 13.9 2.49 9.51 9.53 9.2Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'),
    tree: svg('<path d="M12 1.8 16.6 8H14.2L18.6 14H15.8L20.3 20H3.7L8.2 14H5.4L9.8 8H7.4Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><rect x="10.5" y="19.6" width="3" height="3.2" rx=".6" fill="currentColor"/>'),
    bell: svg('<path d="M12 2.2c.9 0 1.5.6 1.5 1.5v.4c2.8.7 4.6 3.2 4.6 6.2v3.9l2 2.6c.5.7 0 1.7-.9 1.7H4.8c-.9 0-1.4-1-.9-1.7l2-2.6v-3.9c0-3 1.8-5.5 4.6-6.2v-.4c0-.9.6-1.5 1.5-1.5Z" fill="currentColor"/><path d="M9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0Z" fill="currentColor"/>'),
    flake: svg(
      [0, 60, 120, 180, 240, 300].map((a) => `<path d="M12 12V2.6M9.2 5 12 7.6 14.8 5" transform="rotate(${a} 12 12)"/>`).join(''),
      `${stroke} stroke-width="2.2"`
    ),
    check: svg('<path d="M5 12.5 9.6 17 19 7" stroke-width="3.2"/>', stroke),
    cross: svg('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke-width="3.2"/>', stroke),
    user: svg('<circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 21c.6-4.2 3.8-6.5 8-6.5s7.4 2.3 8 6.5Z" fill="currentColor"/>'),
    lock: svg('<rect x="5" y="10.5" width="14" height="10.5" rx="2.2" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke-width="2.2"/>', stroke),
    unlock: svg('<rect x="5" y="10.5" width="14" height="10.5" rx="2.2" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 7.7-1.6" stroke-width="2.2"/>', stroke),
    sound: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="currentColor" stroke="none"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" stroke-width="2"/>', stroke),
    mute: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="currentColor" stroke="none"/><path d="M16 9.5l5 5M21 9.5l-5 5" stroke-width="2"/>', stroke),
    expand: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" stroke-width="2.2"/>', stroke),
    arrow: svg('<path d="M5 12h13M13 6l6 6-6 6" stroke-width="2.6"/>', stroke),
    up: svg('<path d="M12 4.5 19 12h-4.2v7.5H9.2V12H5Z" fill="currentColor"/>'),
    crown: svg('<path d="M3 8.5l4.6 3.8L12 5l4.4 7.3L21 8.5 19.2 18H4.8Z" fill="currentColor"/><rect x="4.8" y="19" width="14.4" height="2.2" rx="1" fill="currentColor"/>'),
    close: svg('<path d="M7 7l10 10M17 7 7 17" stroke-width="2.4"/>', stroke),
    exit: svg('<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M9.5 8 5.5 12l4 4M5.5 12H15" stroke-width="2.2"/>', stroke),
    dice: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="currentColor"/><circle cx="8.5" cy="8.5" r="1.6" fill="#fff"/><circle cx="15.5" cy="15.5" r="1.6" fill="#fff"/><circle cx="12" cy="12" r="1.6" fill="#fff"/><circle cx="15.5" cy="8.5" r="1.6" fill="#fff"/><circle cx="8.5" cy="15.5" r="1.6" fill="#fff"/>'),
    clock: svg('<circle cx="12" cy="12.5" r="8.4" stroke-width="2.4"/><path d="M12 8v4.6l3 1.9M9.5 2.6h5" stroke-width="2.4"/>', stroke),
    edit: svg('<path d="M4.5 19.5h3.8L19.2 8.6l-3.8-3.8L4.5 15.7Z" fill="currentColor"/><path d="M13.6 6.6l3.8 3.8" stroke="#fff" stroke-width="1.6"/>', stroke),
    back: svg('<path d="M19 12H6M11 6l-6 6 6 6" stroke-width="2.6"/>', stroke),
    fire: svg('<path d="M12.5 2.5c.6 3.2 4.9 5.2 4.9 10.3A5.4 5.4 0 0 1 12 18.5a5.4 5.4 0 0 1-5.4-5.4c0-2.4 1.3-4 2.6-5.3.2 1.5 1 2.6 2 3 .1-3.5-.6-6 1.3-8.3Z" fill="currentColor"/><path d="M12 21.5a3.2 3.2 0 0 1-3.2-3.2c0-1.7 1.3-2.6 2.2-3.7.5 1.3 1.6 1.7 2.4 1.4.4 1 1.8 1.4 1.8 2.3a3.2 3.2 0 0 1-3.2 3.2Z" fill="currentColor" opacity=".55"/>'),
  };

  const STYLE_ICONS = ['star', 'tree', 'bell', 'flake'];
  QM.styleIcon = (i) => QM.ICONS[STYLE_ICONS[i]] || '';

  QM.HAT = '<svg class="logo-hat" viewBox="0 0 64 50" aria-hidden="true" focusable="false">' +
    '<path d="M6 38C9 22 20 9 36 7c10-1 18 4 21 14-5-4-11-4-15 0-4 4-5 10-5 17Z" fill="#e3263c"/>' +
    '<path d="M14 24c4-8 11-13 20-14" fill="none" stroke="#ff7385" stroke-width="3" stroke-linecap="round" opacity=".65"/>' +
    '<rect x="1" y="33" width="42" height="12" rx="6" fill="#fff"/>' +
    '<rect x="1" y="40" width="42" height="5" rx="2.5" fill="#d9e6f7"/>' +
    '<circle cx="57" cy="22.5" r="6.5" fill="#fff"/></svg>';

  /* ---------- DOM-Helfer ---------- */
  QM.h = function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'html') el.innerHTML = v; // nur für eigene, feste SVG-Strings
        else if (k === 'style' && typeof v === 'object') {
          for (const [sk, sv] of Object.entries(v)) {
            if (sk.startsWith('--')) el.style.setProperty(sk, sv);
            else el.style[sk] = sv;
          }
        } else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.appendChild(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };
  const h = QM.h;

  QM.icon = (name, cls = 'ico') => h('span', { class: cls, html: QM.ICONS[name] || '' });

  QM.logo = (size = '') =>
    h('div', { class: `logo ${size}`, role: 'img', 'aria-label': 'Quizmas' },
      h('span', { class: 'logo-q', html: 'Q' + QM.HAT }),
      h('span', { class: 'logo-rest', text: 'uizmas' }));

  /* ---------- Eigene Figur („c“ + 6 Ziffern: Haut, Outfit, Mütze, Augen, Mund, Extra) ---------- */
  QM.CHAR = {
    skin: { label: 'Haut', values: ['#ffe0c7', '#f6c9a8', '#e0a878', '#b97a4e', '#7a4a2c'] },
    outfit: { label: 'Outfit', values: ['#d62839', '#1f9a55', '#2f6fd6', '#f5a623', '#8e44ad', '#e85d9a', '#2b2b3a', '#f2f4f8'],
      names: ['Rot', 'Grün', 'Blau', 'Gold', 'Lila', 'Pink', 'Schwarz', 'Weiß'] },
    hat: { label: 'Kopf', names: ['Haare', 'Weihnachtsmütze', 'Elfenmütze', 'Bommelmütze', 'Geweih', 'Krone', 'Zylinder', 'Ohrenschützer'] },
    eyes: { label: 'Augen', names: ['Punkte', 'Fröhlich', 'Kulleraugen', 'Zwinkern', 'Brille'] },
    mouth: { label: 'Mund', names: ['Lächeln', 'Grinsen', 'Staunen', 'Zunge', 'Keks'] },
    extra: { label: 'Extra', names: ['Nichts', 'Schal', 'Bart', 'Rentiernase', 'Fliege', 'Sommersprossen'] },
  };
  QM.CHAR_KEYS = ['skin', 'outfit', 'hat', 'eyes', 'mouth', 'extra'];
  const charCount = (k) => (QM.CHAR[k].values || QM.CHAR[k].names).length;
  QM.isChar = (av) => typeof av === 'string' && /^c\d{6}$/.test(av);
  QM.charParts = (code) => QM.CHAR_KEYS.map((k, i) => Math.min(charCount(k) - 1, Number(String(code).charAt(i + 1)) || 0));
  QM.charCode = (parts) => `c${parts.join('')}`;
  QM.randomChar = () => QM.charCode(QM.CHAR_KEYS.map((k) => Math.floor(Math.random() * charCount(k))));

  QM.charSVG = function charSVG(code) {
    const [sk, of, hat, eyes, mouth, extra] = QM.charParts(code);
    const S = QM.CHAR.skin.values[sk];
    const O = QM.CHAR.outfit.values[of];
    const A = of === 0 ? '#1f9a55' : '#d62839'; // Kontrastfarbe für Schal, Fliege …
    const trim = of === 7 ? '#c9d3e3' : '#fff';
    const ink = '#2a1a22';
    const ln = (d, w = 2.6, c = ink) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    let o = `<svg class="char-svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">`;
    // Körper
    o += `<path d="M12 104 C12 80 30 70 50 70 C70 70 88 80 88 104Z" fill="${O}"/>`;
    o += `<path d="M36 72 Q50 82 64 72" stroke="${trim}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    // Kopf
    o += `<circle cx="26" cy="50" r="6" fill="${S}"/><circle cx="74" cy="50" r="6" fill="${S}"/>`;
    o += `<circle cx="50" cy="47" r="25" fill="${S}"/>`;
    if (hat === 0 || hat === 4 || hat === 7) o += `<path d="M25 46 C24 24 40 18 52 19 C66 20 77 30 75 46 C70 35 60 30 50 31 C40 31 30 36 25 46Z" fill="#5a3a22"/>`;
    o += `<circle cx="36" cy="57" r="4.6" fill="#ff8fa3" opacity=".5"/><circle cx="64" cy="57" r="4.6" fill="#ff8fa3" opacity=".5"/>`;
    if (extra === 5) o += '<g fill="#9a5b34" opacity=".7"><circle cx="33" cy="54" r="1"/><circle cx="37" cy="57" r="1"/><circle cx="34" cy="59" r="1"/><circle cx="63" cy="54" r="1"/><circle cx="67" cy="57" r="1"/><circle cx="64" cy="59" r="1"/></g>';
    if (extra === 2) o += `<path d="M27 52 C25 76 39 90 50 90 C61 90 75 76 73 52 C67 62 59 66 50 66 C41 66 33 62 27 52Z" fill="#fff"/><path d="M38 62 Q50 56 62 62 Q56 66 50 63 Q44 66 38 62Z" fill="#fff" stroke="#dbe4f0" stroke-width="1"/>`;
    // Augen
    const dot = (x) => `<ellipse cx="${x}" cy="46" rx="3" ry="3.8" fill="${ink}"/><circle cx="${x + 1}" cy="44.6" r="1" fill="#fff"/>`;
    const arc = (x) => ln(`M${x - 4.5} 47 Q${x} 41 ${x + 4.5} 47`);
    if (eyes === 0) o += dot(41) + dot(59);
    else if (eyes === 1) o += arc(41) + arc(59);
    else if (eyes === 2) o += [41, 59].map((x) => `<circle cx="${x}" cy="46" r="6.2" fill="#fff" stroke="${ink}" stroke-width="1.4"/><circle cx="${x + 0.6}" cy="46.6" r="3.6" fill="${ink}"/><circle cx="${x + 1.8}" cy="45" r="1.3" fill="#fff"/>`).join('');
    else if (eyes === 3) o += dot(41) + arc(59);
    else o += dot(41) + dot(59) + `<g fill="rgba(255,255,255,.25)" stroke="#222" stroke-width="2.4"><circle cx="41" cy="46" r="7"/><circle cx="59" cy="46" r="7"/></g>${ln('M48 46 Q50 44 52 46', 2.4, '#222')}${ln('M34 45 L27 43', 2.4, '#222')}${ln('M66 45 L73 43', 2.4, '#222')}`;
    // Nase
    o += extra === 3 ? '<circle cx="50" cy="54" r="5.2" fill="#ff2a3c"/><circle cx="48.3" cy="52.4" r="1.5" fill="#ffc2c8"/>' : `<circle cx="50" cy="53.5" r="2.8" fill="${ink}" opacity=".18"/>`;
    // Mund
    if (mouth === 0) o += ln('M43 60 Q50 66 57 60');
    else if (mouth === 1) o += `<path d="M41 59 Q50 72 59 59Z" fill="#7a1b2b" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><path d="M45.5 65 Q50 62 54.5 65 Q50 68.5 45.5 65Z" fill="#ff7a8f"/>`;
    else if (mouth === 2) o += `<ellipse cx="50" cy="63" rx="4" ry="5" fill="#7a1b2b" stroke="${ink}" stroke-width="1.4"/>`;
    else if (mouth === 3) o += ln('M43 60 Q50 65 57 60') + `<path d="M47 62.5 Q47 71 50.5 71 Q54 71 53.5 62.5" fill="#ff7a8f" stroke="${ink}" stroke-width="1.4"/>`;
    else o += ln('M42 61 Q48 65 53 61') + '<circle cx="58" cy="63" r="6" fill="#c98a4a" stroke="#9a5b2a" stroke-width="1.2"/><circle cx="56" cy="61.5" r="1.1" fill="#4a2a14"/><circle cx="60" cy="64.5" r="1.1" fill="#4a2a14"/><circle cx="57" cy="65.5" r="0.9" fill="#4a2a14"/>';
    // Extras am Hals
    if (extra === 1) o += `<path d="M28 72 Q50 84 72 72 L73 81 Q50 93 27 81Z" fill="${A}"/><path d="M36 76 l-2 9 M46 79 l-1 10 M56 79 l1 10 M65 76 l2 9" stroke="#fff" stroke-width="2.4" opacity=".75"/><rect x="58" y="80" width="9" height="18" rx="3" fill="${A}"/>`;
    if (extra === 4) o += `<path d="M50 77 L38 71 L38 83Z M50 77 L62 71 L62 83Z" fill="${A}"/><circle cx="50" cy="77" r="3.2" fill="${A}" stroke="${ink}" stroke-width=".8"/>`;
    // Kopfbedeckung
    if (hat === 1) o += '<path d="M24 36 C24 14 42 6 56 8 C72 10 82 22 87 34 L81 38 C77 28 71 24 65 24 C67 28 68 32 68 36Z" fill="#d62839"/><rect x="22" y="31" width="56" height="11" rx="5.5" fill="#fff"/><circle cx="85" cy="38" r="6" fill="#fff"/>';
    if (hat === 2) o += '<path d="M25 36 C33 22 46 6 78 3 C67 13 68 26 75 36Z" fill="#1f9a55"/><path d="M23 33 h54 v8 h-54Z" fill="#d62839"/><path d="M23 41 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5" fill="#d62839"/><circle cx="78" cy="4" r="4.5" fill="#f5c542" stroke="#b8860b" stroke-width="1"/>';
    if (hat === 3) o += `<path d="M24 40 C24 16 76 16 76 40Z" fill="${O === '#f2f4f8' ? '#d62839' : O}"/><rect x="22" y="33" width="56" height="11" rx="5.5" fill="#fff"/><path d="M30 34 v10 M40 34 v10 M50 34 v10 M60 34 v10 M70 34 v10" stroke="${A}" stroke-width="3" opacity=".6"/><circle cx="50" cy="15" r="7.5" fill="#fff"/>`;
    if (hat === 4) o += `${ln('M25 40 C27 18 73 18 75 40', 3.5, '#c0392b')}${ln('M33 24 L26 8 M29 15 L20 13 M27 10 L22 3', 3.6, '#8b5a2b')}${ln('M67 24 L74 8 M71 15 L80 13 M73 10 L78 3', 3.6, '#8b5a2b')}<ellipse cx="24" cy="28" rx="4" ry="7" fill="#8a5a33" transform="rotate(-35 24 28)"/><ellipse cx="76" cy="28" rx="4" ry="7" fill="#8a5a33" transform="rotate(35 76 28)"/>`;
    if (hat === 5) o += '<path d="M28 32 L31 12 L40 22 L50 6 L60 22 L69 12 L72 32Z" fill="#ffc93c" stroke="#c99400" stroke-width="1.6" stroke-linejoin="round"/><rect x="27" y="29" width="46" height="6" rx="2" fill="#f5b400"/><circle cx="50" cy="22" r="3" fill="#e63950"/><circle cx="38" cy="26" r="2.2" fill="#2f6fd6"/><circle cx="62" cy="26" r="2.2" fill="#1f9a55"/>';
    if (hat === 6) o += '<rect x="32" y="4" width="36" height="28" rx="2.5" fill="#22202b"/><rect x="32" y="22" width="36" height="6" fill="#d62839"/><rect x="22" y="29" width="56" height="7" rx="3.5" fill="#22202b"/><path d="M60 22 l4 -5 l2 5" fill="#1f9a55"/>';
    if (hat === 7) o += `${ln('M24 48 C22 16 78 16 76 48', 4.5, '#c0c8d8')}<circle cx="24" cy="50" r="9.5" fill="${O === '#f2f4f8' ? '#e85d9a' : O}" stroke="#fff" stroke-width="3"/><circle cx="76" cy="50" r="9.5" fill="${O === '#f2f4f8' ? '#e85d9a' : O}" stroke="#fff" stroke-width="3"/>`;
    return `${o}</svg>`;
  };

  // Avatar ist entweder eine Zahl (Emoji aus der Liste) oder ein Figur-Code
  QM.avIndex = (av) => (QM.isChar(av) ? QM.charParts(av)[1] : Number(av) || 0);
  QM.fillAvatar = (el, av) => {
    if (QM.isChar(av)) {
      el.classList.add('is-char');
      el.innerHTML = QM.charSVG(av);
    } else {
      el.classList.remove('is-char');
      el.textContent = QM.AVATARS[av] || QM.AVATARS[0];
    }
    return el;
  };
  QM.avatarEl = (av, cls = '') => QM.fillAvatar(h('span', { class: cls }), av);

  QM.bauble = (content, i = 0) => {
    const inner = h('span', { class: 'bauble-emoji' });
    if (QM.isChar(content) || (typeof content === 'number')) QM.fillAvatar(inner, content);
    else inner.textContent = content || '🎄';
    return h('div', { class: `bauble bauble-${QM.STYLE_KEYS[i % 4]}` },
      h('span', { class: 'bauble-cap' }),
      h('span', { class: 'bauble-ball' },
        h('span', { class: 'bauble-band' }),
        inner));
  };

  /* ---------- Format ---------- */
  QM.fmt = (n) => Math.round(Number(n) || 0).toLocaleString('de-DE');
  QM.fmtPin = (p) => String(p || '').replace(/^(\d{3})(\d{3})$/, '$1 $2');
  QM.pick = (list) => list[Math.floor(Math.random() * list.length)];

  /* ---------- Speicher (fehlertolerant) ---------- */
  const storage = (kind) => {
    try { return window[kind]; } catch { return null; }
  };
  QM.store = {
    get(key, kind = 'localStorage') {
      try { return JSON.parse(storage(kind).getItem(key)); } catch { return null; }
    },
    set(key, value, kind = 'localStorage') {
      try { storage(kind).setItem(key, JSON.stringify(value)); } catch { /* egal */ }
    },
    del(key, kind = 'localStorage') {
      try { storage(kind).removeItem(key); } catch { /* egal */ }
    },
  };

  /* ---------- Server ---------- */
  QM.api = async function api(path, body) {
    let res;
    try {
      res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
      });
    } catch {
      throw Object.assign(new Error('Keine Verbindung zum Server.'), { code: 'offline' });
    }
    let data = {};
    try { data = await res.json(); } catch { /* leer */ }
    if (!res.ok) throw Object.assign(new Error(data.error || 'Unbekannter Fehler.'), { code: data.code, status: res.status });
    return data;
  };

  // Server-Uhr: alle Zeitangaben kommen vom Server, damit alle Geräte denselben Countdown sehen
  QM.clock = {
    offset: 0,
    samples: [],
    now() { return Date.now() + this.offset; },
    // Jede Server-Zeit kommt mit Verzögerung an, eine Probe ist also immer
    // "wahre Abweichung minus Laufzeit". Über einen langsamen Tunnel schwankt die
    // Laufzeit stark – die am wenigsten verzögerte Probe der letzten Minute ist die
    // beste Schätzung und hält den Countdown ruhig.
    sample(serverNow) {
      const t = Date.now();
      this.samples.push({ t, v: serverNow - t });
      this.samples = this.samples.filter((s) => t - s.t < 60000).slice(-12);
      this.offset = Math.max(...this.samples.map((s) => s.v));
    },
  };

  // Live-Verbindung mit automatischer Wiederverbindung.
  // Tablets und Handys kappen Verbindungen im Standby oft "halb" – darum zählt der
  // Server-Ping alle 15 s als Lebenszeichen, und fehlt er zu lange, verbinden wir neu.
  QM.connect = function connect(params, on) {
    const qs = new URLSearchParams(params).toString();
    let es = null;
    let closed = false;
    let retry = null;
    let lastMsg = Date.now();
    const parse = (s) => { try { return JSON.parse(s); } catch { return {}; } };
    const alive = (data) => {
      lastMsg = Date.now();
      if (data && typeof data.now === 'number') QM.clock.sample(data.now);
      QM.netStatus(true);
    };
    const reopen = () => {
      if (closed) return;
      if (es) es.close();
      clearTimeout(retry);
      open();
    };
    const open = () => {
      if (closed) return;
      lastMsg = Date.now();
      es = new EventSource('/api/stream?' + qs);
      es.addEventListener('state', (e) => {
        const s = parse(e.data);
        alive(s);
        on.state(s);
      });
      es.addEventListener('ping', (e) => alive(parse(e.data)));
      es.addEventListener('gone', (e) => {
        stop();
        if (on.gone) on.gone(parse(e.data));
      });
      es.addEventListener('kicked', () => {
        stop();
        if (on.kicked) on.kicked();
      });
      es.onerror = () => {
        QM.netStatus(false);
        if (es.readyState === 2 && !closed) {
          clearTimeout(retry);
          retry = setTimeout(open, 2500);
        }
      };
    };
    const watchdog = setInterval(() => {
      if (!closed && Date.now() - lastMsg > 40000) reopen();
    }, 5000);
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || closed) return;
      if (!es || es.readyState !== 1 || Date.now() - lastMsg > 20000) reopen();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onVisible);
    function stop() {
      closed = true;
      clearTimeout(retry);
      clearInterval(watchdog);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onVisible);
      if (es) es.close();
      QM.netStatus(true);
    }
    open();
    return { close: stop };
  };

  // Bildschirm nicht ausgehen lassen (funktioniert über HTTPS, z. B. Safari auf iPad/iPhone)
  let wakeLock = null;
  let wakeWanted = false;
  QM.keepAwake = async function keepAwake(on = true) {
    wakeWanted = on;
    try {
      if (!on) {
        if (wakeLock) await wakeLock.release();
        wakeLock = null;
        return;
      }
      if (!('wakeLock' in navigator) || wakeLock || document.visibilityState !== 'visible') return;
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } catch { wakeLock = null; }
  };
  document.addEventListener('visibilitychange', () => {
    if (wakeWanted && document.visibilityState === 'visible') QM.keepAwake(true);
  });

  QM.isTouch = () => window.matchMedia('(hover: none), (pointer: coarse)').matches;

  /* ---------- Verbindungs-Hinweis ---------- */
  let netTimer = null;
  let netEl = null;
  QM.netStatus = function netStatus(ok) {
    if (!netEl) {
      netEl = h('div', { class: 'net-banner', role: 'status', hidden: true },
        h('span', { class: 'net-dot' }), 'Verbindung wird wiederhergestellt …');
      document.body.appendChild(netEl);
    }
    clearTimeout(netTimer);
    if (ok) netEl.hidden = true;
    else netTimer = setTimeout(() => { netEl.hidden = false; }, 1500);
  };

  /* ---------- Kurze Hinweise ---------- */
  let toastEl = null;
  let toastTimer = null;
  QM.toast = function toast(msg, ms = 3200) {
    if (!toastEl) {
      toastEl = h('div', { class: 'toast', role: 'alert' });
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), ms);
  };

  /* ---------- Eigener Bestätigungsdialog ---------- */
  QM.confirm = function confirmDialog({ title, text, ok = 'OK', cancel = 'Abbrechen', danger = false }) {
    return new Promise((resolve) => {
      const close = (v) => {
        wrap.classList.add('is-leaving');
        document.removeEventListener('keydown', onKey);
        setTimeout(() => wrap.remove(), 200);
        resolve(v);
      };
      const onKey = (e) => { if (e.key === 'Escape') close(false); };
      const okBtn = h('button', { class: `btn ${danger ? 'btn-primary' : 'btn-dark'}`, onClick: () => close(true) }, ok);
      const wrap = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', onClick: (e) => { if (e.target === wrap) close(false); } },
        h('div', { class: 'modal-card dialog' },
          h('h2', { text: title }),
          text ? h('p', { text }) : null,
          h('div', { class: 'dialog-actions' },
            h('button', { class: 'btn btn-soft', onClick: () => close(false) }, cancel),
            okBtn)));
      document.body.appendChild(wrap);
      document.addEventListener('keydown', onKey);
      setTimeout(() => okBtn.focus(), 30);
    });
  };

  /* ---------- Bildschirm-Wechsel mit Überblendung ---------- */
  QM.Screens = class Screens {
    constructor(root) {
      this.root = root;
      this.cur = null;
    }
    show(key, build) {
      if (this.cur && this.cur.key === key) return this.cur;
      const next = build();
      next.key = key;
      next.el.classList.add('screen', 'is-entering');
      this.root.appendChild(next.el);
      const old = this.cur;
      this.cur = next;
      if (old) {
        try { if (old.destroy) old.destroy(); } catch (e) { console.error(e); }
        old.el.classList.add('is-leaving');
        old.el.setAttribute('aria-hidden', 'true');
        setTimeout(() => old.el.remove(), 550);
      }
      void next.el.offsetWidth; // Reflow erzwingen, damit die Einblendung startet
      requestAnimationFrame(() => next.el.classList.remove('is-entering'));
      return next;
    }
  };

  /* ---------- Zahlen hochzählen ---------- */
  QM.tween = function tween(from, to, ms, onUpdate) {
    const start = performance.now();
    let raf = 0;
    const step = (now) => {
      const t = Math.min(1, (now - start) / ms);
      onUpdate(from + (to - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  };

  QM.reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
})();
