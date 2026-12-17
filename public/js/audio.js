/* Quizmas – Musik & Soundeffekte, komplett im Browser synthetisiert (Web Audio).
 * Eigene Musik: alle Audiodateien aus dem Ordner "musik" laufen als Playlist nacheinander
 *        (in Schleife) – vom Start bis zur Siegerehrung. Gibt es keine, spielt stattdessen
 *        „Jingle Bells“ (gemeinfrei, 1857) in der Lobby und eine leise Spannungs-Schleife
 *        bei den Fragen. */
(function () {
  'use strict';

  const QM = window.QM;
  const A = (QM.audio = {});

  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let verb = null;
  let noiseBuf = null;
  let muted = QM.store.get('quizmas-muted') === true;
  let current = null;
  let wanted = null;
  let playlist = null; // eigene Musik: { key, items: [{ url, key, buf }], idx }
  let clip = null; // Rückwärts-Clip einer Hörfrage: { url, src, gain }

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      // iPhone/iPad: auch bei Stumm-Schalter abspielen (Safari 16.4+)
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch { /* egal */ }
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    comp.connect(ctx.destination);

    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(comp);

    verb = ctx.createConvolver();
    verb.buffer = impulse(2.2, 2.8);
    const verbOut = ctx.createGain();
    verbOut.gain.value = 0.3;
    verb.connect(verbOut);
    verbOut.connect(master);

    musicBus = ctx.createGain();
    musicBus.gain.value = 0.5;
    musicBus.connect(master);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.75;
    sfxBus.connect(master);
    const sfxSend = ctx.createGain();
    sfxSend.gain.value = 0.35;
    sfxBus.connect(sfxSend);
    sfxSend.connect(verb);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- Instrumente ---------- */
  function bell(dest, t, midi, dur = 1.2, vol = 0.3) {
    const f = mtof(midi);
    const out = ctx.createGain();
    out.gain.value = vol;
    out.connect(dest);
    for (const [ratio, amp, k] of [[1, 1, 1], [2, 0.35, 0.5], [3, 0.12, 0.3], [4.16, 0.08, 0.16]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(amp, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * k);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + dur * k + 0.05);
    }
  }

  function pluck(dest, t, midi, dur = 0.35, vol = 0.12, type = 'triangle', cutoff = 2400) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = mtof(midi);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(200, cutoff / 4), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dest, t, { dur = 0.15, vol = 0.2, type = 'bandpass', freq = 8000, q = 1, attack = 0.002 } = {}) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(t, Math.random() * 1.5);
    src.stop(t + attack + dur + 0.05);
    return f;
  }

  function jingle(dest, t, vol = 0.12) {
    for (let i = 0; i < 3; i++) {
      noise(dest, t + i * 0.011, {
        dur: 0.09 + Math.random() * 0.05,
        vol: vol * (1 - i * 0.2),
        freq: 7200 + i * 1600 + Math.random() * 600,
        q: 7,
      });
    }
  }

  function thump(dest, t, vol = 0.5) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.28);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.45);
  }

  const snare = (dest, t, vol = 0.18) => noise(dest, t, { dur: 0.09, vol, type: 'highpass', freq: 1800, q: 0.7 });
  const crash = (dest, t, vol = 0.18) => noise(dest, t, { dur: 1.8, vol, type: 'highpass', freq: 5000, q: 0.5, attack: 0.004 });
  function whoosh(dest, t, vol = 0.12) {
    const f = noise(dest, t, { dur: 0.5, vol, type: 'bandpass', freq: 400, q: 1.2, attack: 0.15 });
    f.frequency.setValueAtTime(400, t);
    f.frequency.exponentialRampToValueAtTime(5000, t + 0.6);
  }

  /* ---------- Lieder ---------- */
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (s) => {
    const m = /^([A-G])([#b]?)(\d)$/.exec(s);
    return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  };
  const melody = (str) => {
    const ev = [];
    let beat = 0;
    for (const tok of str.split(/\s+/).filter(Boolean)) {
      const [n, d] = tok.split('/');
      const dur = Number(d);
      if (n !== 'R') ev.push({ b: beat, m: midi(n), d: dur });
      beat += dur;
    }
    return ev;
  };

  function songLobby() {
    const ev = [];
    const verse = 'E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 G5/1 C5/1.5 D5/0.5 E5/4 F5/1 F5/1 F5/1.5 F5/0.5 F5/1 E5/1 E5/1 E5/0.5 E5/0.5 ';
    for (const n of melody(`${verse}E5/1 D5/1 D5/1 E5/1 D5/2 G5/2 ${verse}G5/1 G5/1 F5/1 D5/1 C5/4`)) {
      ev.push({ b: n.b, fn: (bus, t, spb) => bell(bus, t, n.m, Math.min(1.6, n.d * spb + 0.6), 0.22) });
    }
    const ROOT = { C: ['C3', 'G2'], F: ['F2', 'C3'], D: ['D3', 'A2'], G: ['G2', 'D3'] };
    const STAB = { C: ['C4', 'E4', 'G4'], F: ['F4', 'A4', 'C5'], D: ['D4', 'F#4', 'A4', 'C5'], G: ['G3', 'B3', 'D4', 'F4'] };
    'C C C C F C D G C C C C F C G C'.split(' ').forEach((c, bar) => {
      const b0 = bar * 4;
      ev.push({ b: b0, fn: (bus, t, spb) => pluck(bus, t, midi(ROOT[c][0]), spb * 0.9, 0.2, 'triangle', 900) });
      ev.push({ b: b0 + 2, fn: (bus, t, spb) => pluck(bus, t, midi(ROOT[c][1]), spb * 0.9, 0.17, 'triangle', 900) });
      for (const off of [1, 3]) {
        ev.push({ b: b0 + off, fn: (bus, t, spb) => STAB[c].forEach((s) => pluck(bus, t, midi(s), spb * 0.5, 0.035, 'triangle', 2600)) });
      }
      for (let k = 0; k < 8; k++) {
        const vol = k === 2 || k === 6 ? 0.09 : k % 2 ? 0.045 : 0.06;
        ev.push({ b: b0 + k * 0.5, fn: (bus, t) => jingle(bus, t, vol) });
      }
    });
    return { bpm: 132, beats: 64, wet: 0.3, ev: ev.sort((a, b) => a.b - b.b) };
  }

  function songThink() {
    const ev = [];
    const prog = [
      ['A2', ['A4', 'C5', 'E5', 'A5']],
      ['F2', ['F4', 'A4', 'C5', 'F5']],
      ['C3', ['C5', 'E5', 'G5', 'C6']],
      ['G2', ['G4', 'B4', 'D5', 'G5']],
    ];
    const pattern = [0, 1, 2, 3, 2, 1, 2, 1];
    for (let bar = 0; bar < 8; bar++) {
      const [root, tones] = prog[bar % 4];
      const b0 = bar * 4;
      for (let k = 0; k < 8; k++) {
        const b = b0 + k * 0.5;
        ev.push({ b, fn: (bus, t, spb) => pluck(bus, t, midi(root), spb * 0.42, k % 2 ? 0.1 : 0.16, 'triangle', 700) });
        ev.push({ b, fn: (bus, t) => bell(bus, t, midi(tones[pattern[k]]), 0.55, k === 0 ? 0.11 : 0.075) });
      }
      for (let k = 0; k < 4; k++) ev.push({ b: b0 + k, fn: (bus, t) => jingle(bus, t, k % 2 ? 0.05 : 0.03) });
      ev.push({ b: b0, fn: (bus, t) => thump(bus, t, 0.22) });
      ev.push({ b: b0 + 2, fn: (bus, t) => thump(bus, t, 0.16) });
    }
    return { bpm: 118, beats: 32, wet: 0.18, ev: ev.sort((a, b) => a.b - b.b) };
  }

  const SONGS = {};

  // Sequencer: plant Noten etwas im Voraus auf der Audio-Uhr ein (präzise trotz JS-Timern)
  // Eigene Musikdatei: läuft durch dieselbe Engine (Lautstärke, Stummschalter M, iPad-Freigabe)
  // Eigene Musik: alle Titel nacheinander, am Ende wieder von vorn (Playlist in Schleife)
  function playTrackItem(s) {
    if (s.stopped || !playlist || !playlist.items.length) return;
    // Nächsten schon geladenen Titel nehmen (die übrigen laden evtl. noch im Hintergrund)
    const n = playlist.items.length;
    let k = 0;
    while (k < n && !playlist.items[(playlist.idx + k) % n].buf) k++;
    if (k >= n) return;
    playlist.idx = (playlist.idx + k) % n;
    const item = playlist.items[playlist.idx];
    const src = ctx.createBufferSource();
    src.buffer = item.buf;
    src.connect(s.bus);
    src.onended = () => {
      if (s.stopped) return;
      playlist.idx = (playlist.idx + 1) % playlist.items.length;
      playTrackItem(s);
    };
    src.start(ctx.currentTime + 0.03);
    s.src = src;
  }

  function startTrack() {
    const bus = ctx.createGain();
    bus.gain.value = 0.0001;
    bus.connect(musicBus);
    bus.gain.setTargetAtTime(1.15, ctx.currentTime, 0.35);
    const s = { name: 'lobby', custom: true, bus, src: null, timer: 0, stopped: false };
    playTrackItem(s);
    return s;
  }

  function startSong(name) {
    if (name === 'lobby' && playlist && playlist.items.some((i) => i.buf)) return startTrack();
    if (!SONGS[name]) SONGS[name] = name === 'lobby' ? songLobby() : songThink();
    const def = SONGS[name];
    const bus = ctx.createGain();
    bus.gain.value = 0.0001;
    bus.connect(musicBus);
    const send = ctx.createGain();
    send.gain.value = def.wet;
    bus.connect(send);
    send.connect(verb);
    bus.gain.setTargetAtTime(1, ctx.currentTime, 0.15);
    const spb = 60 / def.bpm;
    const s = { name, bus, start: ctx.currentTime + 0.12, i: 0, loop: 0, timer: 0 };
    const tick = () => {
      const horizon = ctx.currentTime + 0.35;
      for (;;) {
        const e = def.ev[s.i];
        const t = s.start + (s.loop * def.beats + e.b) * spb;
        if (t > horizon) break;
        if (t > ctx.currentTime - 0.02) {
          try { e.fn(bus, t, spb); } catch { /* egal */ }
        }
        if (++s.i >= def.ev.length) {
          s.i = 0;
          s.loop++;
        }
      }
    };
    tick();
    s.timer = setInterval(tick, 60);
    return s;
  }

  function stopSong(s) {
    clearInterval(s.timer);
    s.stopped = true;
    const t = ctx.currentTime;
    s.bus.gain.cancelScheduledValues(t);
    s.bus.gain.setTargetAtTime(0.0001, t, 0.12);
    setTimeout(() => {
      try { if (s.src) s.src.stop(); } catch { /* egal */ }
      try { s.bus.disconnect(); } catch { /* egal */ }
    }, 1500);
  }

  // decodeAudioData: ältere Safari-Versionen kennen nur die Variante mit Rückruf
  const decode = (c, data) => new Promise((resolve, reject) => {
    const p = c.decodeAudioData(data, resolve, reject);
    if (p && typeof p.then === 'function') p.then(resolve, reject);
  });

  // Titel der Reihe nach laden: Sobald der erste fertig ist, läuft er – die übrigen
  // kommen im Hintergrund dazu. Bis dahin bleibt es still (kein „Jingle Bells“ vorweg).
  async function loadTrack(t) {
    const c = init();
    if (!c) return;
    t.loading = true;
    for (const item of t.items) {
      try {
        const res = await fetch(item.url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.arrayBuffer();
        if (playlist !== t) return;
        item.buf = await decode(c, data);
      } catch (e) {
        item.buf = null;
        item.failed = true;
        console.warn('Musikdatei konnte nicht geladen werden:', item.key, e && e.message);
      }
      if (playlist !== t) return;
      if (item.buf) switchToOwn();
    }
    t.loading = false;
    t.items = t.items.filter((i) => i.buf);
    if (!t.items.length) {
      playlist = null; // keine Datei brauchbar → weiter mit „Jingle Bells“
      applyMusic();
      return;
    }
    t.idx = Math.min(t.idx || 0, t.items.length - 1);
  }

  function switchToOwn() {
    // Läuft noch die eingebaute Musik statt der eigenen? Dann sanft auf die eigene wechseln.
    if (current && current.name === 'lobby' && !current.custom) {
      stopSong(current);
      current = null;
    }
    applyMusic();
  }

  // Bei eigener Musik läuft die Playlist auch während der Fragen weiter
  // (statt der synthetischen Spannungs-Schleife).
  function effectiveWanted() {
    if (!playlist || !wanted) return wanted;
    if (playlist.items.some((i) => i.buf)) return wanted === 'think' ? 'lobby' : wanted;
    // Eigene Musik lädt noch: lieber kurz Stille als die eingebaute Melodie vorweg
    return playlist.loading ? null : wanted;
  }

  function applyMusic() {
    if (!ctx || ctx.state !== 'running') return;
    const w = effectiveWanted();
    if (current && current.name === w) return;
    if (current) {
      stopSong(current);
      current = null;
    }
    if (w) current = startSong(w);
  }

  /* ---------- Öffentliche Schnittstelle ---------- */
  A.unlock = function unlock() {
    const c = init();
    if (!c) return;
    if (c.state !== 'running') {
      c.resume().then(applyMusic).catch(() => {});
    } else {
      applyMusic();
    }
  };
  A.running = () => !!ctx && ctx.state === 'running';
  A.isMuted = () => muted;
  A.setMuted = (m) => {
    muted = m;
    QM.store.set('quizmas-muted', m);
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.85, ctx.currentTime, 0.05);
  };
  A.music = (name) => {
    wanted = name || null;
    applyMusic();
  };
  // Eigene Musik (Playlist) setzen: [{ url, key }, …]. key = Kennung der Datei(en): dieselbe
  // Liste wird nur einmal geladen, auch wenn sich die Adresse ändert (neues Spiel → neuer
  // Host-Schlüssel in der Adresse).
  A.setTracks = (list) => {
    const items = (list || []).filter((i) => i && i.url).map((i) => ({ url: i.url, key: String(i.key || i.url), buf: null }));
    if (!items.length) {
      playlist = null;
      applyMusic();
      return;
    }
    const key = items.map((i) => i.key).join('|');
    if (playlist && playlist.key === key) {
      items.forEach((i, n) => { if (playlist.items[n]) playlist.items[n].url = i.url; });
      return;
    }
    playlist = { key, items, idx: 0 };
    loadTrack(playlist);
  };
  A.setTrack = (url, key) => A.setTracks(url ? [{ url, key }] : []);
  A.hasTrack = () => !!(playlist && playlist.items.some((i) => i.buf));

  // Rückwärts-Clip für Hörfragen: läuft in Schleife, die Hintergrundmusik wird dabei leiser
  let clipReq = 0;
  A.stopClip = () => {
    clipReq++;
    if (!ctx) return;
    if (musicBus) musicBus.gain.setTargetAtTime(0.5, ctx.currentTime, 0.3);
    if (!clip) return;
    const s = clip;
    clip = null;
    const t = ctx.currentTime;
    s.gain.gain.cancelScheduledValues(t);
    s.gain.gain.setTargetAtTime(0.0001, t, 0.1);
    try { s.src.stop(t + 0.6); } catch { /* egal */ }
    setTimeout(() => { try { s.gain.disconnect(); } catch { /* egal */ } }, 1200);
  };
  A.playClip = async (url) => {
    const c = init();
    if (!c || !url) return;
    if (clip && clip.url === url) return;
    A.stopClip();
    const my = clipReq;
    let buf;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      buf = await decode(c, await res.arrayBuffer());
    } catch (e) {
      console.warn('Clip konnte nicht geladen werden:', e && e.message);
      return;
    }
    if (my !== clipReq) return;
    const gain = c.createGain();
    gain.gain.value = 0.0001;
    gain.connect(master);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(gain);
    src.start(c.currentTime + 0.03);
    gain.gain.setTargetAtTime(0.9, c.currentTime, 0.2);
    if (musicBus) musicBus.gain.setTargetAtTime(0.12, c.currentTime, 0.3);
    clip = { url, src, gain };
  };
  A.hasClip = () => !!clip;
  A.nowPlaying = () => (current ? (current.custom ? 'eigene Musik' : current.name) : null);

  const at = () => (ctx && ctx.state === 'running' ? ctx.currentTime + 0.01 : null);
  const play = (fn) => () => {
    const t = at();
    if (t != null) fn(t);
  };
  const playArg = (fn) => (arg) => {
    const t = at();
    if (t != null) fn(t, arg);
  };

  A.sfx = {
    join: play((t) => {
      bell(sfxBus, t, QM.pick([84, 88, 91]), 0.8, 0.12);
      jingle(sfxBus, t, 0.08);
    }),
    count: playArg((t, n) => {
      thump(sfxBus, t, 0.5);
      bell(sfxBus, t, n === 1 ? 84 : 79, 0.9, 0.18);
    }),
    go: play((t) => {
      [72, 76, 79, 84].forEach((m, i) => bell(sfxBus, t + i * 0.05, m, 1.4, 0.16));
      crash(sfxBus, t, 0.1);
    }),
    question: play((t) => {
      whoosh(sfxBus, t, 0.14);
      bell(sfxBus, t + 0.18, 88, 1.2, 0.12);
    }),
    tick: playArg((t, last) => pluck(sfxBus, t, last ? 96 : 91, 0.06, 0.16, 'square', 5000)),
    timeUp: play((t) => {
      bell(sfxBus, t, 79, 1.4, 0.24);
      bell(sfxBus, t + 0.32, 72, 1.8, 0.24);
      thump(sfxBus, t, 0.35);
    }),
    reveal: play((t) => {
      [84, 88, 91, 96].forEach((m, i) => bell(sfxBus, t + i * 0.07, m, 1, 0.1));
      jingle(sfxBus, t, 0.1);
    }),
    board: play((t) => {
      for (let i = 0; i < 6; i++) jingle(sfxBus, t + i * 0.09, 0.08);
      [79, 84, 88].forEach((m, i) => bell(sfxBus, t + 0.1 + i * 0.12, m, 1.1, 0.12));
    }),
    hit: playArg((t, place) => {
      thump(sfxBus, t, 0.6);
      crash(sfxBus, t, 0.08);
      bell(sfxBus, t, place === 2 ? 79 : 76, 1.6, 0.2);
    }),
    roll: playArg((t, sec) => {
      const n = Math.floor(sec * 24);
      for (let i = 0; i < n; i++) snare(sfxBus, t + i / 24, 0.04 + 0.16 * (i / n));
    }),
    fanfare: play((t) => {
      thump(sfxBus, t, 0.7);
      crash(sfxBus, t, 0.22);
      [[72, 0], [76, 0.12], [79, 0.24], [84, 0.36], [79, 0.6], [84, 0.72], [88, 0.84]].forEach(([m, d]) => bell(sfxBus, t + d, m, 1.8, 0.2));
      pluck(sfxBus, t, 48, 1.4, 0.3, 'triangle', 800);
      for (let i = 0; i < 10; i++) jingle(sfxBus, t + 0.9 + i * 0.08, 0.07);
    }),
  };

  // Browser erlauben Ton erst nach einer echten Berührung/Klick (besonders Safari auf iPad/iPhone)
  const unlockOnce = () => A.unlock();
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) {
    document.addEventListener(ev, unlockOnce, { capture: true, passive: true });
  }
})();
