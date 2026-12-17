/* Quizmas – Host-Bildschirm (Fernseher, Beamer, Laptop oder iPad) */
(function () {
  'use strict';

  const { h, ICONS, AVATARS, STYLE_KEYS, fmt, fmtPin, store, audio } = QM;
  const app = document.getElementById('app');
  const screens = new QM.Screens(app);
  const KEY = 'quizmas-host';

  let info = null;
  let state = null;
  let conn = null;
  let lanIndex = 0;
  let ending = false;
  let busy = false;

  QM.scene({ garland: true, moon: true });
  const santa = QM.santa({
    role: 'host',
    chatter: (s) => (!s || s.phase === 'lobby' ? QM.pick(QM.santaLines.lobby) : null),
    musicOn: () => audio.running() && !audio.isMuted() && !!audio.nowPlaying(),
  });
  document.addEventListener('keydown', onKey);
  document.addEventListener('fullscreenchange', syncTools);
  document.addEventListener('webkitfullscreenchange', syncTools);
  boot();

  async function boot() {
    adoptHandoff();
    try {
      info = await (await fetch('/api/info', { cache: 'no-store' })).json();
    } catch {
      info = null;
    }
    const s = store.get(KEY);
    if (s && s.pin && s.token) connect(s);
    else showSetup();
  }

  // Ein laufendes Spiel von einer anderen Adresse übernehmen (z. B. vom langsamen öffentlichen
  // Link auf http://localhost). Die Zugangsdaten stehen im #-Teil – der geht nie an einen Server.
  function adoptHandoff() {
    const m = /^#resume=(\d{6})\.([A-Za-z0-9_-]{16,64})$/.exec(location.hash);
    if (!m) return;
    store.set(KEY, { pin: m[1], token: m[2] });
    history.replaceState(null, '', location.pathname + location.search);
  }

  // Läuft diese Host-Seite über den öffentlichen Link? Dann geht jeder Klick übers Internet
  // (Gratis-Tunnel: 1–3 s). Direkt auf dem Server-PC reagiert sie sofort.
  function viaTunnel() {
    const pub = (state && state.publicUrl) || (info && info.publicUrl) || '';
    return (!!pub && location.origin === pub) || /\.lhr\.life$/i.test(location.hostname);
  }

  function slowBanner(withGame) {
    if (!viaTunnel()) return null;
    const link = h('a', { class: 'btn slow-btn', href: '#' }, 'Schnelle Host-Seite öffnen', QM.icon('arrow'));
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const s = withGame ? store.get(KEY) : null;
      location.href = `http://localhost:${(info && info.port) || 3000}/host${s ? `#resume=${s.pin}.${s.token}` : ''}`;
    });
    return h('div', { class: 'slow-banner', role: 'note' },
      h('span', { class: 'slow-ico', html: ICONS.clock }),
      h('p', null,
        h('b', { text: 'Langsame Verbindung: ' }),
        withGame
          ? 'Diese Host-Seite läuft über den öffentlichen Link, jeder Klick braucht 1–3 Sekunden. Auf dem PC, auf dem Quizmas läuft, reagiert sie sofort – das Spiel und alle Mitspieler ziehen mit um.'
          : 'Diese Host-Seite läuft über den öffentlichen Link, jeder Klick braucht 1–3 Sekunden. Auf dem PC, auf dem Quizmas läuft, reagiert sie sofort.'),
      link);
  }

  function connect(s) {
    if (conn) conn.close();
    // Eigene Hintergrundmusik (Ordner "musik" auf dem Server, alle Titel als Playlist) –
    // nur mit Host-Schlüssel abrufbar
    if (info && info.music) {
      const q = `pin=${encodeURIComponent(s.pin)}&token=${encodeURIComponent(s.token)}`;
      const tracks = info.music.tracks && info.music.tracks.length ? info.music.tracks : [{ name: info.music.name, id: info.music.id }];
      audio.setTracks(tracks.map((t, i) => ({ url: `/api/music?${q}&i=${i}`, key: t.id })));
    }
    conn = QM.connect({ role: 'host', pin: s.pin, token: s.token }, {
      state: onState,
      gone: (d) => {
        // Nur Bescheid geben, wenn ein laufendes Spiel unerwartet endet –
        // nicht beim Öffnen der Seite mit einem alten, längst beendeten Spiel
        const quiet = ending || !state;
        store.del(KEY);
        conn = null;
        state = null;
        audio.music(null);
        showSetup(quiet ? '' : d && d.reason);
        ending = false;
      },
    });
  }

  async function act(action, extra) {
    const s = store.get(KEY);
    if (!s) return;
    try {
      await QM.api('/api/host/action', Object.assign({ pin: s.pin, token: s.token, action }, extra || {}));
    } catch (e) {
      setPending(false);
      if (e.code === 'gone') {
        store.del(KEY);
        showSetup(e.message);
      } else QM.toast(e.message);
    }
  }

  function next() {
    if (!state || busy) return;
    if (state.phase === 'lobby' && !state.players.length) return;
    if (state.phase === 'countdown' || state.phase === 'podium') return;
    busy = true;
    setTimeout(() => { busy = false; }, 2500);
    setPending(true); // sofort sichtbar reagieren, auch wenn das Netz noch unterwegs ist
    act('next', { from: state.phase, q: state.qIndex });
  }

  let pendingTimer = null;
  function setPending(on) {
    clearTimeout(pendingTimer);
    for (const b of document.querySelectorAll('.btn-advance')) b.classList.toggle('is-pending', on);
    if (on) pendingTimer = setTimeout(() => setPending(false), 8000);
  }

  /* ---------- Ton & Vollbild ---------- */
  const toolEls = new Set();
  function tools() {
    const mute = h('button', { class: 'btn btn-icon tool', type: 'button', onClick: toggleMute });
    const full = h('button', {
      class: 'btn btn-icon tool',
      type: 'button',
      html: ICONS.expand,
      title: 'Vollbild (F)',
      'aria-label': 'Vollbild',
      onClick: toggleFullscreen,
    });
    const d = document.documentElement;
    if (!d.requestFullscreen && !d.webkitRequestFullscreen) full.hidden = true;
    const el = h('div', { class: 'tools' }, mute, full);
    el.muteBtn = mute;
    toolEls.add(el);
    syncTool(el);
    return el;
  }
  function syncTool(el) {
    const m = audio.isMuted();
    el.muteBtn.innerHTML = m ? ICONS.mute : ICONS.sound;
    el.muteBtn.title = m ? 'Ton einschalten (M)' : 'Ton ausschalten (M)';
    el.muteBtn.setAttribute('aria-label', el.muteBtn.title);
  }
  function syncTools() {
    for (const el of toolEls) {
      if (el.isConnected) syncTool(el);
      else toolEls.delete(el);
    }
  }
  function toggleMute() {
    audio.unlock();
    audio.setMuted(!audio.isMuted());
    syncTools();
  }
  function toggleFullscreen() {
    const d = document;
    const el = d.documentElement;
    try {
      const r = d.fullscreenElement || d.webkitFullscreenElement
        ? (d.exitFullscreen || d.webkitExitFullscreen).call(d)
        : (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      if (r && r.catch) r.catch(() => {});
    } catch { /* nicht unterstützt */ }
  }

  function onKey(e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (document.querySelector('.modal')) return;
    const k = e.key;
    if (k === 'm' || k === 'M') toggleMute();
    else if (k === 'f' || k === 'F') toggleFullscreen();
    else if ((k === ' ' || k === 'Enter' || k === 'ArrowRight') && state) {
      if ((k === ' ' || k === 'Enter') && e.target.closest && e.target.closest('button')) return;
      e.preventDefault();
      next();
    }
  }

  /* ---------- Zustand vom Server ---------- */
  function onState(s) {
    const prev = state;
    state = s;
    // Erst ein Phasenwechsel beendet das Warten – nicht jede Zwischenmeldung (z. B. neue Antworten)
    if (!prev || prev.phase !== s.phase || prev.qIndex !== s.qIndex) {
      busy = false;
      setPending(false);
    }
    sounds(prev, s);
    render(s);
    santa.update(prev, s);
  }

  function render(s) {
    document.body.dataset.phase = s.phase;
    let scr = null;
    switch (s.phase) {
      case 'lobby': scr = screens.show('lobby', buildLobby); break;
      case 'countdown': scr = screens.show('countdown', buildCountdown); break;
      case 'intro':
      case 'answering':
      case 'reveal': scr = screens.show(`q${s.qIndex}`, () => buildQuestion(s)); break;
      case 'scoreboard': scr = screens.show(`sb${s.qIndex}`, () => buildScoreboard(s)); break;
      case 'podium': scr = screens.show('podium', () => buildPodium(s)); break;
      default: break;
    }
    if (scr && scr.update) scr.update(s);
  }

  function sounds(a, b) {
    // Eigene Musik läuft vom Start bis zur Siegerehrung durch (Playlist). Ohne eigene Dateien:
    // Lobby „Jingle Bells“, bei den Fragen die Spannungs-Schleife, sonst Stille.
    const own = audio.hasTrack();
    audio.music(b.phase === 'lobby' ? 'lobby' : b.phase === 'answering' ? 'think' : own ? 'lobby' : null);
    if (a && a.phase === b.phase && a.qIndex === b.qIndex) {
      if (b.phase === 'lobby' && b.players.length > a.players.length) audio.sfx.join();
      return;
    }
    if (!a) return; // nach einem Neuladen keine Effekte nachholen
    if (b.phase === 'intro') audio.sfx.question();
    else if (b.phase === 'reveal') {
      if (!b.stats || !b.stats.early) audio.sfx.timeUp();
      setTimeout(() => audio.sfx.reveal(), 450);
    } else if (b.phase === 'scoreboard') audio.sfx.board();
  }

  const songLabel = (n) => (n.length > 40 ? `${n.slice(0, 39)}…` : n);

  /* ---------- 1. Spiel einrichten ---------- */
  function showSetup(message) {
    document.body.dataset.phase = 'setup';
    const scr = screens.show('setup', buildSetup);
    scr.setMessage(message || '');
  }

  function buildSetup() {
    const quiz = (info && info.quiz) || { title: 'Das große Weihnachtsquiz', subtitle: '', total: 0, minutes: 0 };
    const opts = Object.assign(
      { showOnDevices: false, shuffleQuestions: false, shuffleAnswers: false },
      store.get('quizmas-settings') || {}
    );
    const sw = (key, title, hint) => {
      const input = h('input', { type: 'checkbox', id: `opt-${key}` });
      input.checked = !!opts[key];
      input.addEventListener('change', () => {
        opts[key] = input.checked;
        store.set('quizmas-settings', opts);
      });
      return h('label', { class: 'switch', for: `opt-${key}` },
        input,
        h('span', { class: 'switch-track' }),
        h('span', { class: 'switch-text' }, h('b', { text: title }), hint ? h('small', { text: hint }) : null));
    };
    const msg = h('p', { class: 'setup-msg', role: 'status', hidden: true });
    const btn = h('button', { class: 'btn btn-primary btn-xl btn-block', type: 'button' }, 'Spiel erstellen', QM.icon('arrow'));
    btn.addEventListener('click', async () => {
      audio.unlock();
      btn.disabled = true;
      try {
        const r = await QM.api('/api/host/create', { settings: opts });
        store.set(KEY, { pin: r.pin, token: r.token });
        connect(r);
      } catch (e) {
        QM.toast(e.message);
        btn.disabled = false;
      }
    });
    const step = (n, text) => h('li', null, h('b', { text: n }), h('span', { text }));
    const el = h('section', { class: 'setup' },
      h('div', { class: 'corner-tools' }, tools()),
      slowBanner(false),
      h('div', { class: 'setup-grid' },
        h('div', { class: 'setup-intro' },
          QM.logo('xl'),
          h('p', { class: 'setup-tagline', text: 'Das Live-Quiz für eure Weihnachtsfeier' }),
          h('ol', { class: 'steps' },
            step('1', 'Spiel erstellen und diesen Bildschirm für alle sichtbar machen'),
            step('2', 'Alle scannen den QR-Code oder geben den Game-PIN ein'),
            step('3', 'Schnell antworten – wer schneller ist, bekommt mehr Punkte'))),
        h('div', { class: 'setup-card' },
          h('span', { class: 'setup-kicker', text: 'Heutiges Quiz' }),
          h('h1', { text: quiz.title }),
          quiz.subtitle ? h('p', { class: 'setup-sub', text: quiz.subtitle }) : null,
          h('div', { class: 'chips' },
            h('span', { class: 'chip', text: `${quiz.total} Fragen` }),
            h('span', { class: 'chip', text: `ca. ${quiz.minutes} Minuten` }),
            h('span', { class: 'chip', text: info && info.music ? `♪ ${info.music.tracks && info.music.tracks.length > 1 ? `${info.music.tracks.length} Songs` : songLabel(info.music.name)}` : 'Mit Musik' })),
          h('div', { class: 'setup-options' },
            sw('showOnDevices', 'Fragen & Antworten auf den Handys zeigen', 'Gut, wenn nicht alle den großen Bildschirm sehen'),
            sw('shuffleQuestions', 'Fragen mischen'),
            sw('shuffleAnswers', 'Antworten mischen')),
          msg,
          btn)));
    return {
      el,
      setMessage(m) {
        msg.textContent = m;
        msg.hidden = !m;
      },
    };
  }

  /* ---------- 2. Lobby ---------- */
  function joinBase() {
    if (state && state.publicUrl) return state.publicUrl;
    const local = /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(location.hostname);
    if (!local) return location.origin;
    const lan = info && info.lan && info.lan.length ? info.lan[lanIndex % info.lan.length] : null;
    return lan || location.origin;
  }

  function buildLobby() {
    const touch = QM.isTouch();
    const urlText = h('strong', { class: 'join-url' });
    const urlHint = h('span', { class: 'join-hint' });
    const pinText = h('strong', { class: 'join-pin-num' });
    const qr = h('div', { class: 'join-qr' });
    const count = h('span', { class: 'count-num', text: '0' });
    const lockBtn = h('button', { class: 'btn btn-icon', type: 'button', onClick: () => act('lock', { value: !state.locked }) });
    const startBtn = h('button', { class: 'btn btn-primary btn-lg btn-advance', type: 'button', onClick: next }, 'Start', QM.icon('arrow'));
    const endBtn = h('button', { class: 'btn btn-ghost', type: 'button', onClick: endGame }, 'Beenden');
    const list = h('div', { class: 'lobby-players' });
    const empty = h('div', { class: 'lobby-empty' },
      h('div', { class: 'spin-flake', html: ICONS.flake }),
      h('p', { class: 'lobby-wait', text: 'Warte auf Mitspieler …' }),
      h('p', { class: 'lobby-wait-sub', text: 'QR-Code scannen oder Game-PIN eingeben' }));
    const how = h('button', { class: 'join-box join-how', type: 'button' },
      h('span', { class: 'join-label', text: 'Beitreten auf' }), urlText, urlHint);
    how.addEventListener('click', () => {
      // Mehrere Netzwerke? Ein Klick zeigt die nächste Adresse
      if (info && info.lan && info.lan.length > 1 && !(state && state.publicUrl)) {
        lanIndex++;
        update(state);
      }
    });
    const lockedNote = h('div', { class: 'locked-note', hidden: true }, QM.icon('lock'), 'Gesperrt – niemand kann mehr beitreten');
    const chips = new Map();
    let qrFor = '';
    let armed = null;

    const el = h('section', { class: 'lobby' },
      h('div', { class: 'join-bar' },
        how,
        h('div', { class: 'join-box join-pin' }, h('span', { class: 'join-label', text: 'Game-PIN' }), pinText),
        qr,
        lockedNote),
      h('div', { class: 'lobby-bar' },
        h('div', { class: 'player-count', title: 'Mitspieler' }, QM.icon('user'), count),
        QM.logo('lg'),
        h('div', { class: 'lobby-actions' }, endBtn, lockBtn, tools(), startBtn)),
      slowBanner(true),
      h('div', { class: 'lobby-stage' }, empty, list),
      h('p', { class: 'lobby-tip', text: touch ? 'Tippe zweimal auf einen Namen, um jemanden zu entfernen.' : 'Klicke auf einen Namen, um jemanden zu entfernen.' }));

    function kick(p, chip) {
      // Auf Touch-Geräten (iPad) erst "scharf schalten" – kein versehentliches Entfernen
      if (touch && armed !== chip) {
        if (armed) armed.classList.remove('is-armed');
        armed = chip;
        chip.classList.add('is-armed');
        setTimeout(() => {
          if (armed === chip) {
            chip.classList.remove('is-armed');
            armed = null;
          }
        }, 2500);
        return;
      }
      chip.classList.add('is-leaving');
      act('kick', { id: p.id });
    }

    function update(s) {
      pinText.textContent = fmtPin(s.pin);
      const base = joinBase();
      urlText.textContent = base.replace(/^https?:\/\//, '');
      const lan = /^http:\/\/\d+\.\d+\.\d+\.\d+/.test(base);
      urlHint.textContent = lan ? 'Alle müssen im selben WLAN sein' : '';
      urlHint.hidden = !lan;
      const target = `${base}/?pin=${s.pin}`;
      if (target !== qrFor) {
        qrFor = target;
        qr.innerHTML = QM.qr.svg(target, { margin: 1 });
      }
      count.textContent = s.players.length;
      startBtn.disabled = s.players.length === 0;
      lockBtn.innerHTML = s.locked ? ICONS.lock : ICONS.unlock;
      lockBtn.classList.toggle('is-on', s.locked);
      lockBtn.title = s.locked ? 'Entsperren' : 'Spiel sperren (niemand kann mehr beitreten)';
      lockBtn.setAttribute('aria-label', lockBtn.title);
      lockedNote.hidden = !s.locked;
      el.classList.toggle('is-locked', s.locked);

      const ids = new Set(s.players.map((p) => p.id));
      for (const [id, c] of chips) {
        if (!ids.has(id)) {
          chips.delete(id);
          c.classList.add('is-leaving');
          setTimeout(() => c.remove(), 320);
        }
      }
      for (const p of s.players) {
        let c = chips.get(p.id);
        if (!c) {
          c = h('button', { class: 'pchip', type: 'button' },
            h('span', { class: 'pchip-av' }),
            h('span', { class: 'pchip-name' }),
            h('span', { class: 'pchip-x', html: ICONS.close }));
          const chip = c;
          chip.addEventListener('click', () => kick(p, chip));
          chips.set(p.id, c);
          list.appendChild(c);
        }
        const avEl = c.querySelector('.pchip-av');
        if (avEl.dataset.av !== String(p.avatar)) {
          avEl.dataset.av = String(p.avatar);
          QM.fillAvatar(avEl, p.avatar);
        }
        c.querySelector('.pchip-name').textContent = p.name;
        c.classList.toggle('is-offline', !p.online);
        c.title = p.online ? `${p.name} entfernen` : `${p.name} (gerade nicht verbunden) entfernen`;
      }
      empty.hidden = s.players.length > 0;
    }

    return { el, update };
  }

  async function endGame() {
    const ok = await QM.confirm({
      title: 'Spiel beenden?',
      text: 'Alle Mitspieler werden getrennt. Danach kannst du ein neues Spiel erstellen.',
      ok: 'Beenden',
      danger: true,
    });
    if (!ok) return;
    ending = true;
    act('end');
  }

  /* ---------- 3. Countdown vor Frage 1 ---------- */
  function buildCountdown() {
    const num = h('div', { class: 'cd-num' });
    const el = h('section', { class: 'countdown' },
      h('p', { class: 'cd-kicker', text: 'Gleich geht’s los' }),
      h('h1', { class: 'cd-title', text: state.quiz.title }),
      h('div', { class: 'cd-ring' }, num),
      h('p', { class: 'cd-sub', text: `${state.quiz.total} Fragen · Wer schneller antwortet, bekommt mehr Punkte` }));
    let raf = 0;
    let shown = 0;
    const loop = () => {
      const left = state ? state.phaseEnd - QM.clock.now() : 0;
      const n = Math.max(1, Math.min(3, Math.ceil(left / 1000)));
      if (n !== shown && left > 0) {
        shown = n;
        num.textContent = n;
        num.classList.remove('is-pop');
        void num.offsetWidth;
        num.classList.add('is-pop');
        audio.sfx.count(n);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return { el, destroy() { cancelAnimationFrame(raf); } };
  }

  /* ---------- 4. Frage: Einblenden → Antworten → Auflösung ---------- */
  function buildQuestion(s0) {
    const q = s0.question;
    const clipUrl = q.clip || null; // Hörfrage: rückwärts abgespielter Ausschnitt
    const C = 2 * Math.PI * 45;
    const ring = h('div', {
      class: 'timer-ring',
      html: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ring-bg" cx="50" cy="50" r="45"/><circle class="ring-fg" cx="50" cy="50" r="45" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="0"/></svg>`,
    });
    const ringFg = ring.querySelector('.ring-fg');
    const timerNum = h('span', { class: 'timer-num', text: String(q.time) });
    const countNum = h('span', { class: 'count-num', text: '0' });
    const chart = h('div', { class: 'chart' });
    const introFill = h('span');
    const infoText = h('p');
    const infoBox = h('div', { class: 'qs-info' },
      h('span', { class: 'qs-info-ico', html: ICONS.star }),
      h('div', null, h('b', { text: 'Wusstest du?' }), infoText));
    const tiles = q.answers.map((text, i) => {
      const st = q.styles[i];
      return h('div', { class: `tile tile-${STYLE_KEYS[st]}` },
        h('span', { class: 'tile-ico', html: QM.styleIcon(st) }),
        h('span', { class: 'tile-text', text }),
        h('span', { class: 'tile-mark', html: ICONS.check }));
    });
    const nextBtn = h('button', { class: 'btn btn-primary btn-advance', type: 'button', onClick: next }, 'Weiter', QM.icon('arrow'));
    const skipBtn = h('button', { class: 'btn btn-ghost btn-advance', type: 'button', onClick: next }, 'Überspringen');

    const el = h('section', { class: `qs n${q.answers.length}` },
      h('header', { class: 'qs-top' },
        h('span', { class: 'pill', text: `Frage ${s0.qIndex + 1} von ${s0.quiz.total}` }),
        q.double ? h('span', { class: 'pill pill-gold', text: 'Doppelte Punkte' }) : null,
        h('span', { class: 'pill pill-soft', text: `PIN ${fmtPin(s0.pin)}` }),
        h('div', { class: 'qs-actions' }, skipBtn, nextBtn, tools())),
      h('div', { class: 'qs-qwrap' },
        h('div', { class: 'qs-question' }, h('h1', { text: q.text })),
        h('div', { class: 'intro-bar' }, introFill)),
      h('div', { class: 'qs-mid' },
        h('div', { class: 'qs-timer' }, ring, timerNum),
        h('div', { class: 'qs-media' }, QM.bauble(q.image, s0.qIndex), chart),
        h('div', { class: 'qs-count' }, countNum, h('span', { class: 'qs-count-label', text: 'Antworten' }))),
      infoBox,
      h('div', { class: 'tiles' }, tiles));

    let phase = null;
    let raf = 0;
    let lastSec = -1;
    let revealed = false;

    function loop() {
      if (!state) return;
      const now = QM.clock.now();
      if (state.phase === 'intro') {
        const total = Math.max(1, state.phaseEnd - state.phaseStart);
        introFill.style.transform = `scaleX(${Math.max(0, (state.phaseEnd - now) / total).toFixed(4)})`;
      } else if (state.phase === 'answering') {
        const total = q.time * 1000;
        const left = Math.max(0, state.phaseEnd - now);
        const sec = Math.ceil(left / 1000);
        if (sec !== lastSec) {
          lastSec = sec;
          timerNum.textContent = sec;
          el.classList.toggle('is-hurry', sec <= 5);
          if (sec <= 5 && sec > 0) audio.sfx.tick(sec === 1);
        }
        ringFg.style.strokeDashoffset = (C * (1 - left / total)).toFixed(2);
      }
      raf = requestAnimationFrame(loop);
    }

    function reveal(s) {
      if (revealed) return;
      revealed = true;
      timerNum.textContent = '0';
      ringFg.style.strokeDashoffset = C.toFixed(2);
      const correct = (s.question && s.question.correct) || [];
      tiles.forEach((t, i) => t.classList.add(correct.includes(i) ? 'is-correct' : 'is-wrong'));
      const counts = (s.stats && s.stats.counts) || q.answers.map(() => 0);
      const max = Math.max(1, ...counts);
      chart.textContent = '';
      counts.forEach((n, i) => {
        const st = q.styles[i];
        const ok = correct.includes(i);
        chart.appendChild(h('div', { class: `bar tile-${STYLE_KEYS[st]}${ok ? ' is-correct' : ''}`, style: { '--h': (n / max).toFixed(3) } },
          h('span', { class: 'bar-label' },
            h('span', { class: 'bar-ico', html: QM.styleIcon(st) }),
            h('span', { text: String(n) }),
            ok ? h('span', { class: 'bar-check', html: ICONS.check }) : null),
          h('span', { class: 'bar-fill' })));
      });
      requestAnimationFrame(() => requestAnimationFrame(() => chart.classList.add('is-in')));
      if (s.question && s.question.info) {
        infoText.textContent = s.question.info;
        infoBox.classList.add('has-text');
      }
    }

    return {
      el,
      update(s) {
        countNum.textContent = s.answered;
        if (s.phase === phase) return;
        phase = s.phase;
        el.dataset.phase = phase;
        skipBtn.hidden = phase === 'reveal';
        nextBtn.hidden = phase !== 'reveal';
        cancelAnimationFrame(raf);
        if (clipUrl) {
          if (phase === 'intro' || phase === 'answering') audio.playClip(clipUrl);
          else audio.stopClip();
        }
        if (phase === 'reveal') {
          el.classList.remove('is-hurry');
          reveal(s);
        } else {
          raf = requestAnimationFrame(loop);
        }
      },
      destroy() {
        cancelAnimationFrame(raf);
        if (clipUrl) audio.stopClip();
      },
    };
  }

  /* ---------- 5. Rangliste ---------- */
  function buildScoreboard(s) {
    const rows = s.scoreboard || [];
    const list = h('div', { class: 'sb-list' });
    const nextBtn = h('button', { class: 'btn btn-primary btn-advance', type: 'button', onClick: next }, 'Weiter', QM.icon('arrow'));
    const finishBtn = h('button', { class: 'btn btn-ghost', type: 'button', onClick: finish }, 'Zur Siegerehrung');
    const el = h('section', { class: 'sb' },
      h('header', { class: 'qs-top' },
        h('span', { class: 'pill', text: `Nach Frage ${s.qIndex + 1} von ${s.quiz.total}` }),
        h('div', { class: 'qs-actions' }, finishBtn, nextBtn, tools())),
      h('h1', { class: 'sb-title', text: 'Rangliste' }),
      list);

    // Erst in alter Reihenfolge zeigen, dann animiert umsortieren (FLIP) und Punkte hochzählen
    const items = new Map();
    rows.slice()
      .sort((a, b) => b.prevScore - a.prevScore || a.rank - b.rank)
      .forEach((r, i) => {
        const score = h('span', { class: 'sb-score', text: fmt(r.prevScore) });
        const rank = h('span', { class: 'sb-rank', text: r.prevRank ? `${r.prevRank}.` : '' });
        const row = h('div', { class: 'sb-row', style: { '--i': i } },
          rank,
          QM.avatarEl(r.avatar, 'sb-av'),
          h('span', { class: 'sb-name', text: r.name }),
          r.streak >= 2 ? h('span', { class: 'sb-streak', title: 'Antwort-Serie' }, QM.icon('fire'), String(r.streak)) : h('span'),
          score);
        list.appendChild(row);
        items.set(r.id, { r, row, score, rank });
      });

    const timer = setTimeout(() => {
      const first = new Map();
      for (const [id, it] of items) first.set(id, it.row.getBoundingClientRect().top);
      rows.forEach((r) => list.appendChild(items.get(r.id).row));
      for (const [id, it] of items) {
        const dy = first.get(id) - it.row.getBoundingClientRect().top;
        if (dy) {
          it.row.style.transition = 'none';
          it.row.style.transform = `translateY(${dy}px)`;
        }
      }
      void list.offsetWidth;
      for (const it of items.values()) {
        it.row.style.transition = '';
        it.row.style.transform = '';
        it.rank.textContent = `${it.r.rank}.`;
        QM.tween(it.r.prevScore, it.r.score, 1200, (v) => { it.score.textContent = fmt(v); });
        if (it.r.prevRank && it.r.rank < it.r.prevRank) it.row.classList.add('is-up');
        if (it.r.rank === 1) it.row.classList.add('is-first');
      }
    }, 1100);

    return { el, destroy() { clearTimeout(timer); } };
  }

  /* ---------- 6. Siegerehrung ---------- */
  function buildPodium(s) {
    const r = s.ranking || [];
    const cols = new Map();
    const stage = h('div', { class: 'pod-stage' });
    for (const [p, place] of [[r[1], 2], [r[0], 1], [r[2], 3]]) {
      if (!p) {
        stage.appendChild(h('div', { class: 'pod-col is-empty' }));
        continue;
      }
      const col = h('div', { class: `pod-col place-${place}` },
        place === 1 ? h('div', { class: 'pod-rays', 'aria-hidden': 'true' }) : null,
        place === 1 ? h('div', { class: 'pod-mystery', 'aria-hidden': 'true', text: '?' }) : null,
        h('div', { class: 'pod-person' },
          place === 1 ? h('span', { class: 'pod-crown', html: ICONS.crown }) : null,
          QM.avatarEl(p.avatar, 'pod-av'),
          h('span', { class: 'pod-name', text: p.name }),
          h('span', { class: 'pod-score', text: `${fmt(p.score)} Punkte` })),
        h('div', { class: 'pod-block' },
          h('span', { class: 'pod-place', text: `${place}.` }),
          h('span', { class: 'pod-correct', text: `${p.correct} von ${s.quiz.total} richtig` })));
      cols.set(place, col);
      stage.appendChild(col);
    }
    const actions = h('div', { class: 'pod-actions' },
      h('button', { class: 'btn btn-dark', type: 'button', onClick: () => showResults(state) }, 'Alle Ergebnisse'),
      h('button', { class: 'btn btn-dark', type: 'button', onClick: replay }, 'Nochmal spielen'),
      h('button', { class: 'btn btn-primary', type: 'button', onClick: newGame }, 'Neues Spiel'),
      tools());
    const el = h('section', { class: 'podium is-dark' },
      h('div', { class: 'pod-dim', 'aria-hidden': 'true' }),
      h('div', { class: 'pod-lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('h1', { class: 'pod-title', text: 'Siegerehrung' }),
      stage,
      actions,
      h('div', { class: 'pod-flash', 'aria-hidden': 'true' }));

    // Zeitplan wie bisher (die Handys zeigen ihr Ergebnis im selben Takt):
    // Platz 3 → Platz 2 → Trommelwirbel → Sieger
    const timers = [];
    let stopFireworks = null;
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const show = (place) => {
      const c = cols.get(place);
      if (c) c.classList.add('is-shown');
    };
    let t = 700;
    if (cols.has(3)) {
      at(t, () => { show(3); audio.sfx.hit(3); });
      t += 1900;
    }
    if (cols.has(2)) {
      at(t, () => { show(2); audio.sfx.hit(2); });
      t += 1600;
    }
    at(t, () => {
      audio.sfx.roll(2.4);
      el.classList.add('is-roll');
      const c = cols.get(1);
      if (c) c.classList.add('is-block');
    });
    t += 2500;
    at(t, () => {
      el.classList.remove('is-roll');
      el.classList.add('is-winner');
      el.classList.remove('is-dark');
      show(1);
      audio.sfx.fanfare();
      const person = cols.get(1) && cols.get(1).querySelector('.pod-person');
      const rect = person && person.getBoundingClientRect();
      QM.confetti({ origin: rect ? { x: rect.left + rect.width / 2, y: rect.top + 30 } : null, count: 220 });
      QM.confettiCannons();
      stopFireworks = QM.fireworks({ duration: 9000, every: 650 });
      at(2600, () => QM.confettiCannons());
      at(4200, () => QM.confetti({ count: 160, duration: 6500 }));
    });
    at(t + 1400, () => el.classList.add('is-done'));
    return {
      el,
      destroy() {
        timers.forEach(clearTimeout);
        if (stopFireworks) stopFireworks();
      },
    };
  }

  function showResults(s) {
    const rows = (s && s.ranking) || [];
    const onEsc = (e) => { if (e.key === 'Escape') close(); };
    const close = () => {
      wrap.remove();
      document.removeEventListener('keydown', onEsc);
    };
    document.addEventListener('keydown', onEsc);
    const wrap = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Alle Ergebnisse' },
      h('div', { class: 'modal-card' },
        h('div', { class: 'modal-head' },
          h('h2', { text: 'Alle Ergebnisse' }),
          h('button', { class: 'btn btn-soft btn-icon', type: 'button', 'aria-label': 'Schließen', html: ICONS.close, onClick: close })),
        h('table', { class: 'results' },
          h('thead', null, h('tr', null,
            h('th', { text: 'Platz' }), h('th', { text: 'Spieler' }), h('th', { text: 'Richtig' }), h('th', { text: 'Punkte' }))),
          h('tbody', null, rows.map((p) => h('tr', { class: p.rank <= 3 ? `top top-${p.rank}` : '' },
            h('td', { text: `${p.rank}.` }),
            h('td', null, QM.avatarEl(p.avatar, 'res-av'), h('span', { text: p.name })),
            h('td', { text: `${p.correct}/${s.quiz.total}` }),
            h('td', { text: fmt(p.score) })))))));
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    document.body.appendChild(wrap);
  }

  async function finish() {
    const ok = await QM.confirm({
      title: 'Quiz jetzt beenden?',
      text: 'Die restlichen Fragen werden übersprungen und es geht direkt zur Siegerehrung.',
      ok: 'Zur Siegerehrung',
    });
    if (ok) act('finish');
  }

  async function replay() {
    const ok = await QM.confirm({
      title: 'Nochmal spielen?',
      text: 'Alle bleiben im Spiel, die Punkte werden auf null gesetzt und es geht zurück in die Lobby.',
      ok: 'Neue Runde',
    });
    if (ok) act('restart');
  }

  async function newGame() {
    const ok = await QM.confirm({
      title: 'Neues Spiel erstellen?',
      text: 'Dieses Spiel wird beendet und alle Mitspieler werden getrennt.',
      ok: 'Neues Spiel',
      danger: true,
    });
    if (!ok) return;
    ending = true;
    act('end');
  }
})();
