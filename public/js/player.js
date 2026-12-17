/* Quizmas – Spieler-Ansicht (Handy, Tablet, iPad) */
(function () {
  'use strict';

  const { h, ICONS, AVATARS, STYLE_KEYS, fmt, fmtPin, store } = QM;
  const app = document.getElementById('app');
  const screens = new QM.Screens(app);
  const KEY = 'quizmas-player';
  const ME = 'quizmas-me';
  const SS = 'sessionStorage'; // pro Tab – so können auf einem Gerät auch mehrere Tabs mitspielen

  const NAMES = [
    'Rudi Rentier', 'Keks-Monster', 'Schneeflocke', 'Zimtstern', 'Lebkuchenherz', 'Glühwein-Gabi',
    'Elfe Emma', 'Wichtel Willi', 'Nussknacker', 'Christstollen', 'Schneemann Olli', 'Spekulatius',
    'Plätzchenprofi', 'Eiszapfen', 'Zuckerstange', 'Bratapfel', 'Lametta-Lisa', 'Punsch-Paul',
    'Kerzenschein', 'Glöckchen', 'Vanillekipferl', 'Marzipan-Max', 'Schlitten-Sam', 'Wunschzettel',
    'Krippenspieler', 'Sternsinger', 'Hirte Hannes', 'Dienstplan-Elf', 'Visiten-Wichtel', 'Frühdienst-Elfe',
  ];
  const WAIT_LINES = [
    'Antwort ist im Schlitten!',
    'Die Hirten beraten sich …',
    'Spannend wie die Bescherung!',
    'Kurze Übergabe an die Engel …',
    'Visite beim Christkind …',
    'Der Stern weist den Weg …',
    'Das Christkind schaut nach …',
  ];

  let session = null; // { pin, id, token, name, avatar }
  let conn = null;
  let state = null;
  let local = null; // eigene Antwort, bevor der Server sie bestätigt: { q, choice, late }

  QM.scene({ garland: true, density: 0.8 });
  const santa = QM.santa({ role: 'player' });
  const hud = buildHud();
  boot();

  /* ---------- Start ---------- */
  function boot() {
    const params = new URLSearchParams(location.search);
    const urlPin = (params.get('pin') || '').replace(/\D/g, '').slice(0, 6);
    if (params.has('pin')) history.replaceState(null, '', location.pathname);
    const saved = store.get(KEY, SS);
    if (saved && saved.pin && saved.id && saved.token && (!urlPin || urlPin === saved.pin)) {
      connect(saved);
      return;
    }
    if (saved) store.del(KEY, SS);
    if (urlPin.length === 6) {
      showBusy('Spiel wird gesucht …');
      checkPin(urlPin);
    } else showPin();
  }

  async function checkPin(pin) {
    try {
      await QM.api('/api/join/check', { pin });
      showName(pin);
    } catch (e) {
      showPin(pin, e.message);
    }
  }

  function connect(s) {
    if (conn) conn.close();
    session = s;
    if (!state) showBusy('Verbinde …');
    QM.keepAwake(true);
    conn = QM.connect({ role: 'player', pin: s.pin, id: s.id, token: s.token }, {
      state: onState,
      gone: (d) => {
        const wasPlaying = !!state;
        endSession();
        if (wasPlaying) showGone(d && d.reason);
        else showPin();
      },
      kicked: () => {
        const pin = session && session.pin;
        endSession();
        showKicked(pin);
      },
    });
  }

  function endSession() {
    if (conn) conn.close();
    store.del(KEY, SS);
    conn = null;
    state = null;
    session = null;
    local = null;
    QM.keepAwake(false);
    setPlaying(false);
  }

  function setPlaying(on) {
    document.body.classList.toggle('is-playing', on);
  }

  /* ---------- Zustand vom Server ---------- */
  function onState(s) {
    const prev = state;
    state = s;
    if (session && s.me) {
      session.name = s.me.name;
      session.avatar = s.me.avatar;
    }
    if (local && local.q !== s.qIndex) local = null;
    if (prev && prev.phase !== 'reveal' && s.phase === 'reveal' && s.result && navigator.vibrate) {
      try { navigator.vibrate(s.result.correct ? 60 : [80, 60, 80]); } catch { /* egal */ }
    }
    render(s);
    santa.update(prev, s);
  }

  function render(s) {
    setPlaying(['countdown', 'intro', 'answering', 'reveal', 'scoreboard'].includes(s.phase));
    hud.update(s);
    let scr = null;
    switch (s.phase) {
      case 'lobby': scr = screens.show('lobby', buildLobby); break;
      case 'countdown': scr = screens.show('countdown', buildCountdown); break;
      case 'intro': scr = screens.show(`i${s.qIndex}`, () => buildIntro(s)); break;
      case 'answering': {
        const mine = local && local.q === s.qIndex ? local : null;
        if (s.answered || mine) {
          const choice = s.answered && s.choice != null ? s.choice : mine.choice;
          scr = screens.show(`w${s.qIndex}`, () => buildWait(s, choice));
        } else scr = screens.show(`a${s.qIndex}`, () => buildAnswer(s));
        break;
      }
      case 'reveal':
      case 'scoreboard': scr = screens.show(`r${s.qIndex}`, () => buildResult(s)); break;
      case 'podium': scr = screens.show('final', () => buildFinal(s)); break;
      default: break;
    }
    if (scr && scr.update) scr.update(s);
  }

  /* ---------- Leiste oben/unten während des Spiels ---------- */
  function buildHud() {
    const count = h('span', { class: 'hud-pill' });
    const pin = h('span', { class: 'hud-pill hud-pin' });
    const av = h('span', { class: 'hud-av' });
    const name = h('span', { class: 'hud-name' });
    const score = h('span', { class: 'hud-score', text: '0' });
    document.body.append(
      h('div', { class: 'hud hud-top', 'aria-hidden': 'true' }, count, pin),
      h('div', { class: 'hud hud-bottom' }, h('span', { class: 'hud-me' }, av, name), score));
    let shown = 0;
    let stop = null;
    return {
      update(s) {
        count.textContent = s.qIndex >= 0 ? `Frage ${s.qIndex + 1} von ${s.total}` : 'Gleich geht’s los';
        pin.textContent = `PIN ${fmtPin(s.pin)}`;
        if (av.dataset.av !== String(s.me.avatar)) {
          av.dataset.av = String(s.me.avatar);
          QM.fillAvatar(av, s.me.avatar);
        }
        name.textContent = s.me.name;
        if (s.me.score !== shown) {
          const from = shown;
          shown = s.me.score;
          if (stop) stop();
          if (s.me.score > from && from > 0) stop = QM.tween(from, s.me.score, 900, (v) => { score.textContent = fmt(v); });
          else score.textContent = fmt(s.me.score);
        }
      },
    };
  }

  /* ---------- Hilfs-Bildschirme ---------- */
  function message(cls, kids) {
    return { el: h('section', { class: `pmsg ${cls || ''}` }, kids) };
  }

  function showBusy(text) {
    setPlaying(false);
    screens.show(`busy-${text}`, () => message('', [
      h('div', { class: 'spin-flake big', html: ICONS.flake }),
      h('p', { class: 'pmsg-sub', text }),
    ]));
  }

  function showGone(reason) {
    screens.show('gone', () => message('', [
      QM.logo('lg'),
      h('h1', { text: 'Das Spiel ist vorbei' }),
      h('p', { class: 'pmsg-sub', text: reason || 'Danke fürs Mitspielen!' }),
      h('button', { class: 'btn btn-primary btn-lg', type: 'button', onClick: () => showPin() }, 'Neuem Spiel beitreten'),
    ]));
  }

  function showKicked(pin) {
    screens.show('kicked', () => message('', [
      h('div', { class: 'pmsg-ico', html: ICONS.exit }),
      h('h1', { text: 'Du wurdest entfernt' }),
      h('p', { class: 'pmsg-sub', text: 'Der Host hat dich aus dem Spiel genommen.' }),
      h('button', { class: 'btn btn-ghost btn-lg', type: 'button', onClick: () => showPin(pin || '') }, 'Erneut beitreten'),
    ]));
  }

  /* ---------- 1. Game-PIN ---------- */
  function showPin(pin = '', error = '') {
    setPlaying(false);
    const scr = screens.show('pin', buildPin);
    scr.set(pin, error);
  }

  function buildPin() {
    const input = h('input', {
      class: 'field field-pin',
      type: 'text',
      inputmode: 'numeric',
      pattern: '[0-9]*',
      autocomplete: 'off',
      maxlength: '6',
      placeholder: 'Game-PIN',
      'aria-label': 'Game-PIN',
      enterkeyhint: 'go',
    });
    const err = h('p', { class: 'form-error', role: 'alert', hidden: true });
    const btn = h('button', { class: 'btn btn-dark btn-lg btn-block', type: 'submit' }, 'Weiter');
    const form = h('form', { class: 'entry-card', novalidate: true }, input, err, btn);
    const fail = (msg) => {
      err.textContent = msg;
      err.hidden = false;
      form.classList.remove('is-shake');
      void form.offsetWidth;
      form.classList.add('is-shake');
    };
    input.addEventListener('input', () => {
      const d = input.value.replace(/\D/g, '').slice(0, 6);
      if (input.value !== d) input.value = d;
      err.hidden = true;
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pin = input.value.replace(/\D/g, '');
      if (pin.length !== 6) return fail('Der Game-PIN hat 6 Ziffern.');
      btn.disabled = true;
      try {
        await QM.api('/api/join/check', { pin });
        input.blur();
        showName(pin);
      } catch (ex) {
        fail(ex.message);
      } finally {
        btn.disabled = false;
      }
      return undefined;
    });
    if (!QM.isTouch()) setTimeout(() => input.focus(), 450);
    const el = h('section', { class: 'entry' },
      h('div', { class: 'entry-head' },
        QM.logo('xl'),
        h('p', { class: 'entry-tag', text: 'Das Live-Weihnachtsquiz' })),
      form,
      h('a', { class: 'host-link', href: '/host' }, 'Du bist der Host? Hier ein Spiel starten'));
    return {
      el,
      set(pin, msg) {
        if (pin) input.value = pin;
        if (msg) fail(msg);
      },
    };
  }

  /* ---------- 2. Spitzname ---------- */
  function showName(pin) {
    setPlaying(false);
    screens.show(`name-${pin}`, () => buildName(pin));
  }

  function buildName(pin) {
    const last = store.get(ME) || {};
    const input = h('input', {
      class: 'field',
      type: 'text',
      maxlength: '15',
      autocomplete: 'off',
      autocapitalize: 'words',
      autocorrect: 'off',
      spellcheck: 'false',
      placeholder: 'Dein Spitzname',
      'aria-label': 'Dein Spitzname',
      enterkeyhint: 'go',
    });
    input.value = typeof last.name === 'string' ? last.name.slice(0, 15) : '';
    const err = h('p', { class: 'form-error', role: 'alert', hidden: true });
    const dice = h('button', {
      class: 'btn btn-soft btn-icon dice',
      type: 'button',
      html: ICONS.dice,
      title: 'Zufälliger Weihnachtsname',
      'aria-label': 'Zufälliger Weihnachtsname',
    });
    const btn = h('button', { class: 'btn btn-primary btn-lg btn-block', type: 'submit' }, 'Los geht’s!');
    const form = h('form', { class: 'entry-card', novalidate: true },
      h('div', { class: 'name-row' }, input, dice), err, btn);
    const fail = (msg) => {
      err.textContent = msg;
      err.hidden = false;
      form.classList.remove('is-shake');
      void form.offsetWidth;
      form.classList.add('is-shake');
    };
    dice.addEventListener('click', () => {
      let n = input.value;
      while (n === input.value) n = QM.pick(NAMES);
      input.value = n;
      err.hidden = true;
      dice.classList.remove('is-roll');
      void dice.offsetWidth;
      dice.classList.add('is-roll');
    });
    input.addEventListener('input', () => { err.hidden = true; });
    // Vorausgefüllten Namen beim Antippen ganz markieren – Tippen ersetzt ihn dann
    input.addEventListener('focus', () => setTimeout(() => {
      if (document.activeElement === input && input.value) input.select();
    }, 0));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name) return fail('Bitte gib einen Spitznamen ein.');
      btn.disabled = true;
      try {
        const r = await QM.api('/api/join', { pin, name, avatar: last.avatar });
        input.blur();
        const s = { pin: r.pin, id: r.id, token: r.token, name: r.name, avatar: r.avatar };
        store.set(KEY, s, SS);
        store.set(ME, { name: r.name, avatar: r.avatar });
        connect(s);
      } catch (ex) {
        btn.disabled = false;
        if (ex.status === 404 || ex.status === 403) showPin(pin, ex.message);
        else fail(ex.message);
      }
      return undefined;
    });
    if (!QM.isTouch()) setTimeout(() => input.focus(), 450);
    const el = h('section', { class: 'entry' },
      h('div', { class: 'entry-head' },
        QM.logo('lg'),
        h('span', { class: 'pin-pill', text: `Game-PIN ${fmtPin(pin)}` })),
      form,
      h('button', { class: 'host-link link-btn', type: 'button', onClick: () => showPin(pin) }, 'Anderen Game-PIN eingeben'));
    return { el };
  }

  /* ---------- 3. Lobby ---------- */
  function buildLobby() {
    const ball = h('button', { class: 'me-bauble', type: 'button', 'aria-label': 'Avatar ändern' });
    const name = h('div', { class: 'me-name' });
    const count = h('span');
    const leave = h('button', { class: 'btn btn-ghost leave', type: 'button', onClick: leaveGame }, QM.icon('exit'), 'Verlassen');
    ball.addEventListener('click', pickAvatar);
    const pin = h('span', { class: 'pin-pill' });
    const el = h('section', { class: 'plobby' },
      h('div', { class: 'plobby-top' }, pin, leave),
      h('div', { class: 'plobby-main' },
        h('h1', { text: 'Du bist dabei!' }),
        ball,
        name,
        h('p', { class: 'pmsg-sub', text: 'Siehst du deinen Namen auf dem großen Bildschirm?' })),
      h('div', { class: 'plobby-foot' },
        h('p', null,
          h('span', { class: 'dots dots-sm', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
          'Warte auf den Start … ', count)));
    let av = -1;
    return {
      el,
      update(s) {
        pin.textContent = `Game-PIN ${fmtPin(s.pin)}`;
        name.textContent = s.me.name;
        count.textContent = s.players === 1 ? '(1 Mitspieler)' : `(${s.players} Mitspieler)`;
        if (s.me.avatar !== av) {
          av = s.me.avatar;
          ball.textContent = '';
          ball.append(QM.bauble(av, QM.avIndex(av)), h('span', { class: 'me-edit', html: ICONS.edit }));
        }
      },
    };
  }

  function pickAvatar() {
    if (!state || !session) return;
    const cur = state.me.avatar;
    const close = () => {
      wrap.classList.add('is-leaving');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => wrap.remove(), 200);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };

    /* --- Emoji-Auswahl --- */
    const grid = h('div', { class: 'av-grid' }, AVATARS.map((a, i) =>
      h('button', {
        class: `av-opt${i === cur ? ' is-on' : ''}`,
        type: 'button',
        'aria-label': `Avatar ${i + 1}`,
        'aria-pressed': i === cur ? 'true' : 'false',
        text: a,
        onClick: () => {
          close();
          chooseAvatar(i);
        },
      })));

    /* --- Figur bauen --- */
    let parts = QM.charParts(QM.isChar(cur) ? cur : QM.randomChar());
    const preview = h('div', { class: 'cb-preview' });
    const rows = h('div', { class: 'cb-rows' });
    const redraw = () => {
      const code = QM.charCode(parts);
      preview.textContent = '';
      preview.appendChild(QM.bauble(code, QM.avIndex(code)));
      rows.querySelectorAll('[data-k]').forEach((row) => {
        const k = row.dataset.k;
        const i = QM.CHAR_KEYS.indexOf(k);
        const val = row.querySelector('.cb-val');
        if (val) val.textContent = QM.CHAR[k].names[parts[i]];
        row.querySelectorAll('.cb-swatch').forEach((sw, n) => sw.classList.toggle('is-on', n === parts[i]));
      });
    };
    const step = (k, d) => {
      const i = QM.CHAR_KEYS.indexOf(k);
      const n = (QM.CHAR[k].values || QM.CHAR[k].names).length;
      parts[i] = (parts[i] + d + n) % n;
      redraw();
    };
    for (const k of QM.CHAR_KEYS) {
      const def = QM.CHAR[k];
      const i = QM.CHAR_KEYS.indexOf(k);
      if (def.values) {
        rows.appendChild(h('div', { class: 'cb-row', 'data-k': k },
          h('span', { class: 'cb-label', text: def.label }),
          h('div', { class: 'cb-swatches' }, def.values.map((c, n) =>
            h('button', {
              class: 'cb-swatch',
              type: 'button',
              style: { '--c': c },
              'aria-label': `${def.label} ${def.names ? def.names[n] : n + 1}`,
              onClick: () => { parts[i] = n; redraw(); },
            })))));
      } else {
        rows.appendChild(h('div', { class: 'cb-row', 'data-k': k },
          h('span', { class: 'cb-label', text: def.label }),
          h('div', { class: 'cb-stepper' },
            h('button', { class: 'cb-arrow', type: 'button', 'aria-label': `${def.label} zurück`, text: '‹', onClick: () => step(k, -1) }),
            h('span', { class: 'cb-val' }),
            h('button', { class: 'cb-arrow', type: 'button', 'aria-label': `${def.label} weiter`, text: '›', onClick: () => step(k, 1) }))));
      }
    }
    const builder = h('div', { class: 'cb' },
      preview,
      rows,
      h('div', { class: 'cb-actions' },
        h('button', { class: 'btn btn-soft', type: 'button', onClick: () => { parts = QM.charParts(QM.randomChar()); redraw(); } }, QM.icon('dice'), 'Zufall'),
        h('button', { class: 'btn btn-primary', type: 'button', onClick: () => { close(); chooseAvatar(QM.charCode(parts)); } }, 'Speichern')));
    redraw();

    /* --- Reiter --- */
    const tabBuild = h('button', { class: 'cb-tab', type: 'button', text: 'Figur bauen' });
    const tabEmoji = h('button', { class: 'cb-tab', type: 'button', text: 'Emoji' });
    const setTab = (build) => {
      builder.hidden = !build;
      grid.hidden = build;
      tabBuild.classList.toggle('is-on', build);
      tabEmoji.classList.toggle('is-on', !build);
    };
    tabBuild.addEventListener('click', () => setTab(true));
    tabEmoji.addEventListener('click', () => setTab(false));
    setTab(true); // Figur bauen zuerst zeigen

    const wrap = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Avatar wählen' },
      h('div', { class: 'modal-card av-card' },
        h('h2', { text: 'Dein Avatar' }),
        h('div', { class: 'cb-tabs' }, tabBuild, tabEmoji),
        builder,
        grid,
        h('button', { class: 'btn btn-soft btn-block', type: 'button', onClick: close }, 'Abbrechen')));
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
  }

  async function chooseAvatar(i) {
    if (!session) return;
    store.set(ME, { name: session.name, avatar: i });
    try {
      await QM.api('/api/avatar', { pin: session.pin, id: session.id, token: session.token, avatar: i });
    } catch (e) {
      QM.toast(e.message);
    }
  }

  async function leaveGame() {
    const ok = await QM.confirm({
      title: 'Spiel verlassen?',
      text: 'Du kannst danach mit dem Game-PIN wieder beitreten.',
      ok: 'Verlassen',
      danger: true,
    });
    if (!ok || !session) return;
    const s = session;
    endSession();
    showPin(s.pin);
    try {
      await QM.api('/api/leave', { pin: s.pin, id: s.id, token: s.token });
    } catch { /* schon weg */ }
  }

  /* ---------- 4. Countdown & Frage ---------- */
  function buildCountdown() {
    return message('', [
      h('div', { class: 'spin-flake big', html: ICONS.flake }),
      h('h1', { text: 'Mach dich bereit!' }),
      h('p', { class: 'pmsg-sub', text: `${state.total} Fragen warten auf dich` }),
    ]);
  }

  // Balken, der bis zum Ende der aktuellen Phase schrumpft; onEnd läuft einmal bei 0
  function phaseBar(cls, totalMs, onEnd) {
    const fill = h('span');
    const bar = h('div', { class: cls }, fill);
    let raf = 0;
    let ended = false;
    const loop = () => {
      if (state) {
        const total = totalMs || Math.max(1, state.phaseEnd - state.phaseStart);
        const left = Math.max(0, state.phaseEnd - QM.clock.now());
        fill.style.transform = `scaleX(${Math.min(1, left / total).toFixed(4)})`;
        bar.classList.toggle('is-hurry', !!totalMs && left < 5000);
        if (!left && state.phaseEnd && !ended) {
          ended = true;
          if (onEnd) onEnd();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return { bar, stop: () => cancelAnimationFrame(raf) };
  }

  function buildIntro(s) {
    const q = s.question;
    const bar = phaseBar('pbar');
    const el = h('section', { class: 'pmsg pintro' },
      h('p', { class: 'pintro-kicker', text: `Frage ${s.qIndex + 1}` }),
      q.double ? h('span', { class: 'double-badge' }, QM.icon('star'), 'Doppelte Punkte!') : null,
      q.text
        ? h('h1', { class: 'pintro-q', text: q.text })
        : h('h1', { text: 'Schau auf den großen Bildschirm!' }),
      bar.bar);
    return { el, destroy: bar.stop };
  }

  function buildAnswer(s) {
    const q = s.question;
    // Bei 0 sperrt das Handy selbst. Der Server nimmt danach noch kurz Antworten an,
    // die unterwegs sind (langsamer Tunnel) – aber niemand bekommt heimlich mehr Zeit.
    let el = null;
    const timer = phaseBar('ptimer', q.time * 1000, () => { if (el) el.classList.add('is-over'); });
    const tiles = q.styles.map((st, i) => {
      const label = q.answers ? q.answers[i] : null;
      const b = h('button', {
        class: `tile ptile tile-${STYLE_KEYS[st]}`,
        type: 'button',
        'aria-label': label ? `Antwort: ${label}` : `Antwort ${QM.STYLE_NAMES[st]}`,
      },
      h('span', { class: 'tile-ico', html: QM.styleIcon(st) }),
      label ? h('span', { class: 'tile-text', text: label }) : null);
      b.addEventListener('click', () => answer(s.qIndex, i));
      return b;
    });
    el = h('section', { class: `pans n${q.count}${q.answers ? ' with-text' : ''}` },
      timer.bar,
      q.text ? h('div', { class: 'pans-q' }, h('h1', { text: q.text })) : null,
      h('div', { class: 'pans-grid' }, tiles, h('p', { class: 'pans-over', role: 'status', text: 'Zeit ist um!' })));
    return { el, destroy: timer.stop };
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function answer(q, choice) {
    if (!session || !state || state.phase !== 'answering' || state.qIndex !== q || local) return;
    if (state.phaseEnd && QM.clock.now() >= state.phaseEnd) return; // Countdown abgelaufen
    local = { q, choice, late: false };
    if (navigator.vibrate) {
      try { navigator.vibrate(15); } catch { /* egal */ }
    }
    render(state);
    const s = session;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await QM.api('/api/answer', { pin: s.pin, id: s.id, token: s.token, q, choice });
        return;
      } catch (e) {
        if (e.code === 'late') {
          if (local && local.q === q) {
            local.late = true;
            if (state) render(state);
          }
          return;
        }
        if (e.code === 'gone') return; // die Live-Verbindung meldet gleich, was los ist
        if (e.code !== 'offline') break;
        await sleep(700);
      }
    }
    // Nicht angekommen: nochmal antworten lassen
    if (local && local.q === q && state && state.phase === 'answering') {
      local = null;
      render(state);
      QM.toast('Antwort konnte nicht gesendet werden – bitte nochmal tippen.');
    }
  }

  function buildWait(s, choice) {
    const st = s.question.styles[choice];
    const title = h('h1', { text: QM.pick(WAIT_LINES) });
    const sub = h('p', { class: 'pmsg-sub', text: 'Mal sehen, ob es stimmt …' });
    const el = h('section', { class: 'pmsg pwait' },
      h('div', { class: `tile pwait-tile tile-${STYLE_KEYS[st]}` }, h('span', { class: 'tile-ico', html: QM.styleIcon(st) })),
      title,
      sub,
      h('div', { class: 'dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')));
    return {
      el,
      update() {
        if (local && local.late) {
          title.textContent = 'Leider zu spät!';
          sub.textContent = 'Die Zeit war schon abgelaufen.';
        }
      },
    };
  }

  /* ---------- 5. Ergebnis der Frage ---------- */
  function buildResult(s) {
    const r = s.result;
    const kind = !r ? 'missed' : r.correct ? 'right' : r.answered ? 'wrong' : 'timeout';
    const icons = { right: 'check', wrong: 'cross', timeout: 'clock', missed: 'flake' };
    const titles = {
      right: 'Richtig!',
      wrong: 'Leider falsch',
      timeout: 'Zeit ist um!',
      missed: 'Frage verpasst',
    };
    const kids = [
      h('div', { class: 'pres-ico', html: ICONS[icons[kind]] }),
      h('h1', { text: titles[kind] }),
    ];
    if (kind === 'right') {
      if (r.streak >= 2) kids.push(h('span', { class: 'pres-streak' }, QM.icon('fire'), `Antwort-Serie: ${r.streak}`));
      kids.push(h('div', { class: 'pres-points', text: `+ ${fmt(r.points)}` }));
    } else if (kind === 'missed') {
      kids.push(h('p', { class: 'pmsg-sub', text: 'Bei der nächsten Frage bist du dabei!' }));
    } else {
      kids.push(h('p', { class: 'pmsg-sub', text: kind === 'timeout' ? 'Diesmal keine Antwort. Richtig gewesen wäre:' : 'Richtig gewesen wäre:' }));
      kids.push(h('div', { class: 'pres-solution' }, (r.solution || []).map((x) =>
        h('span', { class: `sol tile-${STYLE_KEYS[x.style]}` },
          h('span', { class: 'sol-ico', html: QM.styleIcon(x.style) }),
          h('span', { text: x.text })))));
    }
    if (r) {
      let line = '';
      if (r.rank === 1) line = 'Du führst – weiter so!';
      else if (r.behind && r.behind.diff === 0) line = `Gleichauf mit ${r.behind.name}`;
      else if (r.behind) line = `${fmt(r.behind.diff)} Punkte hinter ${r.behind.name}`;
      kids.push(h('div', { class: 'pres-rank' },
        h('span', { class: 'pres-place', text: `Platz ${r.rank}` }),
        line ? h('span', { text: line }) : null));
    }
    return { el: h('section', { class: `pmsg pres is-${kind}` }, kids) };
  }

  /* ---------- 6. Endergebnis ---------- */
  // Gleicher Zeitplan wie die Siegerehrung auf dem großen Bildschirm
  function revealAt(rank, n) {
    let t = 700;
    if (n >= 3) {
      if (rank === 3) return t;
      t += 1900;
    }
    if (n >= 2) {
      if (rank === 2) return t;
      t += 1600;
    }
    return t + 2500;
  }

  function buildFinal(s) {
    const f = s.final;
    const wait = h('div', { class: 'pfinal-wait' },
      h('div', { class: 'spin-flake big', html: ICONS.flake }),
      h('h1', { text: 'Trommelwirbel …' }),
      h('p', { class: 'pmsg-sub', text: 'Schau auf den großen Bildschirm!' }));
    const res = h('div', { class: 'pfinal-res', hidden: true });
    const el = h('section', { class: 'pmsg pfinal' }, wait, res);
    const lines = {
      1: 'Du hast das Weihnachtsquiz gewonnen!',
      2: 'Fast ganz oben – richtig stark!',
      3: 'Ab aufs Treppchen!',
    };
    const show = () => {
      wait.hidden = true;
      res.hidden = false;
      const top = f.rank <= 3;
      const medal = QM.bauble(top ? String(f.rank) : s.me.avatar, QM.avIndex(s.me.avatar));
      if (top) medal.classList.add('medal', `medal-${f.rank}`);
      res.append(
        medal,
        h('h1', { text: top ? `${f.rank}. Platz!` : `Platz ${f.rank} von ${f.of}` }),
        h('p', { class: 'pmsg-sub', text: top ? lines[f.rank] : f.rank <= Math.ceil(f.of / 2) ? 'Starke Leistung – fast auf dem Treppchen!' : 'Gut gespielt – nächstes Jahr holst du dir das Treppchen!' }),
        h('div', { class: 'pfinal-stats' },
          h('div', null, h('b', { text: fmt(f.score) }), h('span', { text: 'Punkte' })),
          h('div', null, h('b', { text: `${f.correct}/${f.total}` }), h('span', { text: 'richtig' }))),
        h('p', { class: 'pfinal-foot', text: 'Danke fürs Mitspielen! Frohe Weihnachten!' }));
      if (top) {
        QM.confetti({ count: f.rank === 1 ? 220 : 130, duration: 5500 });
        QM.confettiCannons();
        if (f.rank === 1) {
          QM.fireworks({ duration: 7000, every: 800 });
          res.classList.add('is-champ');
        }
        if (navigator.vibrate) {
          try { navigator.vibrate([60, 50, 60, 50, 120]); } catch { /* egal */ }
        }
      }
    };
    const delay = Math.max(0, s.phaseStart + revealAt(f.rank, f.of) - QM.clock.now());
    const timer = setTimeout(show, delay);
    return { el, destroy() { clearTimeout(timer); } };
  }
})();
