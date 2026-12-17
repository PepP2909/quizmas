/* Quizmas – der Weihnachtsmann: macht Quatsch im Hintergrund, schneidet Grimassen und redet mit */
(function () {
  'use strict';

  const QM = window.QM;
  const h = QM.h;
  const pick = QM.pick;
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- Gesicht: Augen, Münder, Augenbrauen ---------- */
  const INK = '#2a1a22';
  const line = (d, w = 3.2) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4.2" ry="5.6" fill="${INK}"/><circle cx="${x + 1.5}" cy="${y - 2}" r="1.5" fill="#fff"/>`;
  const ball = (x, y, px, py) => `<circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="${x + px}" cy="${y + py}" r="3.3" fill="${INK}"/>`;
  const arc = (x) => line(`M${x - 6} 95 Q${x} 86 ${x + 6} 95`);
  const shut = (x) => line(`M${x - 6} 92 Q${x} 98 ${x + 6} 92`);
  const ex = (x) => line(`M${x - 5} 87 L${x + 5} 97 M${x + 5} 87 L${x - 5} 97`, 3);

  const EYES = {
    open: dot(86, 92) + dot(114, 92),
    happy: arc(86) + arc(114),
    closed: shut(86) + shut(114),
    wink: dot(86, 92) + arc(114),
    wide: ball(86, 91, 0, 0) + ball(114, 91, 0, 0),
    cross: ball(86, 92, 3, 1) + ball(114, 92, -3, 1),
    side: ball(86, 92, -3.2, 0) + ball(114, 92, -3.2, 0),
    up: ball(86, 92, 0, -3.2) + ball(114, 92, 0, -3.2),
    xx: ex(86) + ex(114),
    squint: line('M79 87 L91 92 L79 97') + line('M121 87 L109 92 L121 97'),
  };

  const MOUTHS = {
    smile: line('M89 128 Q100 139 111 128'),
    grin: `<path d="M86 127 Q100 150 114 127Z" fill="#7a1b2b" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M93 138 Q100 133 107 138 Q100 145 93 138Z" fill="#ff7a8f"/>`,
    o: `<ellipse cx="100" cy="133" rx="6" ry="8" fill="#7a1b2b" stroke="${INK}" stroke-width="2"/>`,
    small: `<ellipse cx="100" cy="132" rx="3.5" ry="4" fill="#7a1b2b"/>`,
    talk: `<ellipse cx="100" cy="132" rx="7" ry="5.5" fill="#7a1b2b" stroke="${INK}" stroke-width="2"/>`,
    tongue: `${line('M88 128 Q100 137 112 128')}<path d="M95 132 Q95 146 101 146 Q107 146 106 132" fill="#ff7a8f" stroke="${INK}" stroke-width="2"/><path d="M100.5 135v7" stroke="#d94a63" stroke-width="1.4"/>`,
    frown: line('M89 136 Q100 126 111 136'),
    flat: line('M91 132 H109'),
    wavy: line('M86 132 q3.5 -4 7 0 t7 0 t7 0 t7 0', 2.8),
    chew: `<ellipse class="s-chew" cx="100" cy="132" rx="6" ry="3" fill="#7a1b2b"/>`,
    zip: `${line('M88 132 H112', 2.6)}${line('M91 129v6M95 129v6M99 129v6M103 129v6M107 129v6', 1.4)}`,
  };

  // Gesicht = [Augen, Mund, Augenbrauen]
  const FACES = {
    normal: ['open', 'smile', ''],
    happy: ['happy', 'grin', 'up'],
    laugh: ['squint', 'grin', 'up'],
    wink: ['wink', 'smile', ''],
    tongue: ['wink', 'tongue', 'up'],
    silly: ['cross', 'tongue', 'up'],
    surprised: ['wide', 'o', 'up'],
    angry: ['open', 'frown', 'angry'],
    sleep: ['closed', 'small', ''],
    dizzy: ['xx', 'wavy', 'sad'],
    sneaky: ['side', 'flat', 'angry'],
    think: ['up', 'flat', 'up'],
    sad: ['open', 'frown', 'sad'],
    chew: ['happy', 'chew', ''],
    secret: ['side', 'zip', 'up'],
  };

  /* ---------- Die Figur (eigenes SVG) ---------- */
  const FIGURE = `<svg class="santa-svg" viewBox="0 0 200 240" aria-hidden="true" focusable="false">
    <g class="s-body">
      <path d="M28 242 C28 186 54 156 100 154 C146 156 172 186 172 242Z" fill="#d62839"/>
      <path d="M140 166 C160 180 170 205 172 242 H150 C152 210 148 186 140 166Z" fill="#b51d2f"/>
      <rect x="91" y="156" width="18" height="86" fill="#fff"/>
      <rect x="31" y="204" width="138" height="15" fill="#23202a"/>
      <rect x="88" y="200.5" width="24" height="22" rx="3.5" fill="none" stroke="#f5c542" stroke-width="4.5"/>
    </g>
    <g class="s-arm s-arm-l">
      <path d="M50 172 L38 222" stroke="#c21f30" stroke-width="24" stroke-linecap="round"/>
      <ellipse cx="38" cy="215" rx="14" ry="6.5" fill="#fff"/>
      <circle cx="37" cy="228" r="11" fill="#1f7a4d"/>
    </g>
    <g class="s-arm s-arm-r">
      <path d="M150 172 L162 222" stroke="#c21f30" stroke-width="24" stroke-linecap="round"/>
      <ellipse cx="162" cy="215" rx="14" ry="6.5" fill="#fff"/>
      <circle cx="163" cy="228" r="11" fill="#1f7a4d"/>
    </g>
    <g class="s-head">
      <circle cx="72" cy="104" r="7.5" fill="#ff9aa6" opacity=".7"/>
      <circle cx="100" cy="100" r="36" fill="#f6c9a8"/>
      <circle cx="72" cy="105" r="7" fill="#ff9aa6" opacity=".55"/>
      <circle cx="128" cy="105" r="7" fill="#ff9aa6" opacity=".55"/>
      <path class="s-beard" d="M62 98 C55 132 70 170 100 178 C130 170 145 132 138 98 C130 113 118 119 100 119 C82 119 70 113 62 98Z" fill="#fff"/>
      <circle cx="72" cy="150" r="9" fill="#fff"/><circle cx="128" cy="150" r="9" fill="#fff"/>
      <circle cx="86" cy="168" r="9" fill="#fff"/><circle cx="114" cy="168" r="9" fill="#fff"/>
      <path d="M70 140 Q78 150 74 160 M130 140 Q122 150 126 160 M100 160 v10" fill="none" stroke="#dbe4f0" stroke-width="2" stroke-linecap="round"/>
      <g class="s-mouth"></g>
      <path class="s-stache" d="M100 116 C92 108 78 110 72 121 C80 128 92 126 100 120 C108 126 120 128 128 121 C122 110 108 108 100 116Z" fill="#fff" stroke="#dbe4f0" stroke-width="1.5"/>
      <circle cx="100" cy="107" r="8.5" fill="#f08080"/><circle cx="97" cy="104" r="2.6" fill="#ffd0d0"/>
      <g class="s-eyes"></g>
      <path class="s-brow s-brow-l" d="M78 84 Q86 76 94 82" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>
      <path class="s-brow s-brow-r" d="M106 82 Q114 76 122 84" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M62 66 C62 32 88 14 112 16 C138 18 156 34 167 58 L157 66 C151 52 143 46 135 46 C139 54 140 60 140 66Z" fill="#d62839"/>
      <path d="M80 34 C90 24 104 21 116 22" fill="none" stroke="#ff6b7d" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      <rect x="57" y="60" width="86" height="17" rx="8.5" fill="#fff"/>
      <rect x="57" y="70" width="86" height="7" rx="3.5" fill="#dbe4f0"/>
      <circle cx="164" cy="63" r="10.5" fill="#fff"/>
    </g>
  </svg>`;

  /* ---------- Sprüche ---------- */
  const LINES = {
    hello: ['Ho ho ho! Willkommen bei Quizmas!', 'Ho ho ho! Wer ist bereit fürs Quiz?'],
    join: [
      (n) => `Ho ho ho, ${n}!`,
      (n) => `Willkommen, ${n}! Warst du brav?`,
      (n) => `${n} ist da! Jetzt wird's lustig.`,
      (n) => `Ah, ${n}! Dich hab ich schon auf meiner Liste.`,
    ],
    lobby: [
      'Scannt den QR-Code, ich hab nicht ewig Zeit!',
      'Ich hab die Geschenke schon eingepackt… fast.',
      'Wer zu spät kommt, kriegt Kohle! 😏',
      'Psst… Rudolph ist heute erkältet.',
      'Ich wette, ich weiß alle Antworten.',
      'Noch jemand? Plätzchen gibt\'s erst danach!',
    ],
    countdown: ['Festhalten! Es geht los!', 'Ho ho ho – auf die Plätze!', 'Rentiere anschnallen!'],
    intro: ['Oh, die weiß ich!', 'Hmm… gute Frage.', 'Die hab ich selbst geschrieben! 😇', 'Na, die ist doch einfach!', 'Ui, die ist knifflig…'],
    double: ['Doppelte Punkte! Jetzt nicht schlafen!', 'Doppelte Punkte! Jetzt wird\'s ernst!'],
    last: ['Letzte Frage! Jetzt zählt\'s!', 'Die allerletzte Frage! 😱'],
    none: ['Hallo? Schläft hier jemand? 😴'],
    zero: ['Keiner?! Oh, oh, oh…', 'Niemand?! Das gibt Nachsitzen!'],
    all: ['Alle richtig! Ihr Wichtel-Genies!', 'Alle richtig! Ho ho ho!'],
    hard: ['Die war fies, ich weiß. 😏', 'Hihi, reingelegt!'],
    ok: ['Nicht schlecht, nicht schlecht!', 'Gar nicht übel!', 'Brav, brav!'],
    newLead: [(n) => `${n} übernimmt die Führung!`, (n) => `Uiii, ${n} ist jetzt vorne!`],
    lead: [(n) => `${n} führt… noch! 😏`, (n) => `${n}, ich hab dich im Auge.`],
    climb: [(n) => `${n} prescht nach vorne!`, (n) => `Guck mal, ${n} holt auf!`],
    drumroll: ['Und jetzt… die Siegerehrung! 🥁', 'Trommelwirbel bitte! 🥁'],
    winner: [(n) => `${n} gewinnt! Ab auf die Brav-Liste!`, (n) => `Ho ho ho! Glückwunsch, ${n}!`],
    poke: ['Hihi, das kitzelt!', 'Hey!', 'Ho ho– huch!', 'Ja bitte?', 'Wer stupst mich da?'],
    poke2: ['Nicht am Bart ziehen!', 'Ich arbeite hier!', 'Vorsicht, ich hab eine Liste…', 'Noch einmal und…!'],
    poke3: ['So, jetzt reicht\'s! Unartig-Liste!', 'Ich sag\'s Mama Claus!', 'Kohle! Nur Kohle für dich!'],
    list: ['Mal sehen, wer brav war…', 'Hmm… du da hinten… 🤔', 'Brav… unartig… brav…'],
    woke: ['Huch! Ich war wach! 👀', 'Ich hab nur die Augen ausgeruht!'],
    snack: ['Mmmh… Kekse!', 'Lecker! Noch einer?', 'Ahh, das tut gut.'],
    oops: ['Ups!', 'Hoppla!'],
    // Handy
    hi: [(n) => `Hallo ${n}! Viel Glück!`, (n) => `Ho ho ho, ${n}! Zeig, was du kannst!`],
    focus: ['Konzentration!', 'Du schaffst das!'],
    right: ['Super!', 'Bravo!', 'Ho ho ho, richtig!', 'Klasse gemacht!'],
    wrong: ['Upsi!', 'Knapp daneben!', 'Das kann jedem passieren… 😅', 'Oh, oh, oh…'],
    late: ['Eingeschlafen? 😴', 'Zu langsam, zu langsam!'],
    streak: [(k) => `${k} in Folge! Du bist on fire! 🔥`],
    first: ['Du führst! Ich bin beeindruckt.'],
    won: ['Du hast gewonnen! 🏆 Ho ho ho!'],
    podium: ['Aufs Treppchen! Klasse!'],
    played: ['Gut gespielt! Frohe Weihnachten!'],
  };
  QM.santaLines = LINES;
  const say1 = (key, ...a) => {
    const l = pick(LINES[key]);
    return typeof l === 'function' ? l(...a) : l;
  };

  /* ---------- Weihnachtsmann anlegen ---------- */
  QM.santa = function santa(opts = {}) {
    const role = opts.role || 'host';
    const reduce = QM.reducedMotion();

    const bubble = h('div', { class: 'santa-bubble', role: 'status' });
    const props = h('div', { class: 'santa-props' });
    const fig = h('div', { class: 'santa-fig', html: FIGURE }, props);
    const stage = h('div', { class: 'santa-stage' }, bubble, fig);
    const root = h('div', { class: `santa santa-${role}`, 'data-mode': 'full' }, stage);
    document.body.appendChild(root);

    const svg = fig.querySelector('svg');
    const eyesEl = svg.querySelector('.s-eyes');
    const mouthEl = svg.querySelector('.s-mouth');

    let face = 'normal';
    let mode = 'full';
    let act = null;
    let actTimers = [];
    let lastAct = '';
    let talking = false;
    let talkTimer = 0;
    let talkEnd = 0;
    let bubbleTimer = 0;
    let phaseTimers = [];
    let pokes = [];
    let lastSay = 0;
    let state = null;

    /* --- Gesicht --- */
    function setFace(name) {
      const f = FACES[name] || FACES.normal;
      face = name;
      eyesEl.innerHTML = EYES[f[0]];
      if (!talking) mouthEl.innerHTML = MOUTHS[f[1]];
      svg.dataset.brow = f[2];
    }
    setFace('normal');

    // Blinzeln, nur bei offenen Augen
    (function blink() {
      setTimeout(() => {
        if (FACES[face][0] === 'open') {
          eyesEl.classList.add('is-blink');
          setTimeout(() => eyesEl.classList.remove('is-blink'), 140);
        }
        blink();
      }, rand(2200, 5500));
    })();

    /* --- Sprechen: Sprechblase, Lippenbewegung, optional Stimme --- */
    function say(text, faceName, ms) {
      if (!text) return;
      if (faceName) setFace(faceName);
      lastSay = Date.now();
      bubble.textContent = text;
      bubble.classList.remove('is-in');
      void bubble.offsetWidth;
      bubble.classList.add('is-in');
      const dur = ms || Math.min(6500, 2300 + text.length * 55);
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.remove('is-in'), dur);

      // Mund klappt beim Reden auf und zu
      talking = true;
      talkEnd = Date.now() + Math.min(dur - 400, 500 + text.length * 65);
      clearInterval(talkTimer);
      let open = false;
      talkTimer = setInterval(() => {
        if (Date.now() > talkEnd) {
          clearInterval(talkTimer);
          talking = false;
          mouthEl.innerHTML = MOUTHS[FACES[face][1]];
          return;
        }
        open = !open;
        mouthEl.innerHTML = open ? MOUTHS.talk : MOUTHS[FACES[face][1]];
      }, 130);

      speak(text);
    }

    let voice = null;
    function speak(text) {
      if (!opts.voice || !('speechSynthesis' in window)) return;
      if (QM.audio && QM.audio.isMuted && QM.audio.isMuted()) return;
      const clean = text.replace(/[\p{Extended_Pictographic}‍️]/gu, '').trim();
      if (!clean) return;
      try {
        const synth = window.speechSynthesis;
        if (!voice) voice = synth.getVoices().find((v) => /^de/i.test(v.lang)) || null;
        synth.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = 'de-DE';
        if (voice) u.voice = voice;
        u.pitch = 0.55;
        u.rate = 0.98;
        u.volume = 0.9;
        synth.speak(u);
      } catch { /* ohne Stimme geht's auch */ }
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', () => { voice = null; });
    }

    /* --- Requisiten & kleine Effekte --- */
    function prop(text, cls) {
      const el = h('span', { class: `santa-prop ${cls || ''}`, text });
      props.appendChild(el);
      return el;
    }
    function puff(text, x, y, cls = 'up') {
      const el = h('span', { class: `santa-fx fx-${cls}`, text, style: { left: `${x}%`, top: `${y}%` } });
      props.appendChild(el);
      setTimeout(() => el.remove(), 1800);
    }

    /* --- Aktionen --- */
    function later(ms, fn) { actTimers.push(setTimeout(fn, ms)); }
    function every(ms, fn) { const id = setInterval(fn, ms); actTimers.push(id); }

    function stop() {
      actTimers.forEach((t) => { clearTimeout(t); clearInterval(t); });
      actTimers = [];
      act = null;
      fig.className = 'santa-fig';
      svg.removeAttribute('data-pose');
      props.textContent = '';
      setFace('normal');
    }

    function pose(p) {
      if (p) svg.dataset.pose = p;
      else svg.removeAttribute('data-pose');
    }
    function cls(...c) { fig.classList.add(...c); }

    const ACTIONS = {
      wave: { ms: 2800, run() {
        pose('wave'); setFace('happy');
        if (Math.random() < 0.5) say('Ho ho ho!');
      } },
      snack: { ms: 4600, run() {
        const food = pick(['🍪', '🍪', '🥛', '☕', '🍫']);
        pose('mouth'); setFace('happy');
        prop(food, 'at-mouth');
        later(600, () => {
          setFace(food === '🍪' || food === '🍫' ? 'chew' : 'sleep');
          if (food === '🍪') every(320, () => puff('•', rand(44, 56), 60, 'crumb'));
        });
        later(3000, () => { pose(null); props.textContent = ''; say(say1('snack'), 'happy'); });
      } },
      sleep: { ms: 7800, run() {
        setFace('sleep'); cls('is-sleep');
        every(900, () => puff(pick(['z', 'Z', 'z']), rand(62, 72), 20));
        later(6000, () => {
          fig.classList.remove('is-sleep'); cls('is-jump');
          say(say1('woke'), 'surprised');
        });
      } },
      dance: { ms: 4400, run() {
        cls('is-dance'); setFace('laugh');
        every(550, () => puff(pick(['🎵', '🎶']), rand(15, 85), rand(10, 30)));
        if (Math.random() < 0.4) say(pick(['Jingle bells, jingle bells… 🎶', 'Dance, dance! 💃', 'Ho ho ho! 🎶']));
      } },
      list: { ms: 4800, run() {
        pose('hold'); setFace('sneaky');
        prop('📜', 'at-hands big');
        later(900, () => say(say1('list'), 'sneaky'));
        later(3200, () => setFace('think'));
      } },
      peekaboo: { ms: 3200, run() {
        cls('is-duck');
        later(1500, () => {
          fig.classList.remove('is-duck'); cls('is-jump');
          say('Buh!', 'surprised', 1800);
        });
      } },
      sneeze: { ms: 4000, run() {
        setFace('think');
        later(250, () => say('Ha… ha…', 'surprised', 1200));
        later(1300, () => {
          cls('is-sneeze'); setFace('dizzy');
          say('HATSCHI! 🤧', 'dizzy', 1800);
          for (let i = 0; i < 6; i++) puff('❄', rand(20, 80), rand(30, 55), 'burst');
        });
        later(2900, () => { fig.classList.remove('is-sneeze'); say('\'Tschuldigung.', 'wink', 1300); });
      } },
      juggle: { ms: 4600, run() {
        pose('up'); setFace('think'); cls('is-juggle');
        ['🎁', '🎄', '🎁'].forEach((g, i) => prop(g, `juggle j${i}`));
        later(3300, () => {
          props.textContent = '';
          pose(null);
          say(say1('oops'), 'surprised', 1400);
          puff('🎁', 70, 70, 'drop');
        });
      } },
      grimace: { ms: 2900, peek: true, run() {
        cls('is-wobble');
        const seq = ['silly', 'tongue', 'dizzy', 'surprised', 'laugh'];
        seq.forEach((f, i) => later(i * 520, () => setFace(f)));
        if (Math.random() < 0.4) later(300, () => say(pick(['Bläääh! 😜', 'Grimassen-Weltmeister!', 'Guck mal! 🤪'])));
      } },
      laugh: { ms: 2300, peek: true, run() {
        cls('is-laugh'); setFace('laugh');
        say(pick(['HO HO HO!', 'Ho ho ho!']), 'laugh');
      } },
      look: { ms: 2200, peek: true, run() {
        cls('is-tilt'); setFace('sneaky');
      } },
      wink: { ms: 1300, peek: true, run() { setFace('wink'); } },
    };

    function run(name) {
      stop();
      act = name;
      lastAct = name;
      ACTIONS[name].run();
      later(ACTIONS[name].ms, () => stop());
    }

    // Zufälliger Quatsch zwischendurch
    (function idle() {
      setTimeout(() => {
        idle();
        if (act || talking || document.hidden || mode === 'hide') return;
        const chatter = opts.chatter ? opts.chatter(state) : null;
        if (chatter && Date.now() - lastSay > 9000 && Math.random() < 0.3) {
          say(chatter, pick(['happy', 'wink', 'sneaky']));
          return;
        }
        const names = Object.keys(ACTIONS).filter((n) =>
          n !== lastAct && (mode === 'full' || ACTIONS[n].peek) && !(reduce && !ACTIONS[n].peek));
        if (names.length) run(pick(names));
      }, rand(5500, 11000));
    })();

    /* --- Anstupsen: er redet zurück --- */
    svg.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const now = Date.now();
      pokes = pokes.filter((t) => now - t < 7000);
      pokes.push(now);
      stop();
      const n = pokes.length;
      if (n >= 6) {
        say(say1('poke3'), 'angry');
        cls('is-huff');
        later(2200, () => stop());
        pokes = [];
      } else if (n >= 3) {
        say(say1('poke2'), pick(['sneaky', 'surprised', 'angry']));
        cls('is-jump');
        later(1600, () => stop());
      } else {
        say(say1('poke'), pick(['laugh', 'surprised', 'silly', 'tongue', 'wink']));
        cls('is-jump');
        later(1600, () => stop());
      }
    });

    /* --- Anzeige je nach Spielphase --- */
    function setMode(m) {
      if (m === mode) return;
      mode = m;
      root.dataset.mode = m;
      if (m === 'hide') {
        stop();
        bubble.classList.remove('is-in');
      } else if (m === 'peek' && act && !ACTIONS[act].peek) stop();
    }

    function soon(ms, fn) { phaseTimers.push(setTimeout(fn, ms)); }
    function clearPhase() { phaseTimers.forEach(clearTimeout); phaseTimers = []; }
    function react(text, faceName, extra) {
      if (mode === 'hide') return;
      if (extra && (mode === 'full' || ACTIONS[extra].peek)) run(extra);
      else stop();
      say(text, faceName); // nach der Aktion, damit Spruch und Gesicht gewinnen
    }

    /* --- Reaktionen auf dem großen Bildschirm --- */
    // Während geantwortet und aufgelöst wird, taucht er ab, damit er keine Antwort verdeckt.
    // Seinen Kommentar zur Auflösung gibt er dann zu Beginn der Rangliste ab.
    let revealLine = null;

    function hostUpdate(prev, s) {
      setMode({ intro: 'peek', answering: 'hide', reveal: 'hide' }[s.phase] || 'full');
      const changed = !prev || prev.phase !== s.phase || prev.qIndex !== s.qIndex;

      if (!changed) {
        if (s.phase === 'lobby') {
          const before = new Map(prev.players.map((p) => [p.id, p]));
          const fresh = s.players.filter((p) => !before.has(p.id));
          const santaFan = s.players.find((p) => p.avatar === '🎅' && (!before.has(p.id) || before.get(p.id).avatar !== '🎅'));
          if (santaFan) react(`Hey ${santaFan.name}! Das ist MEIN Kostüm! 😠`, 'angry');
          else if (fresh.length) react(say1('join', fresh[fresh.length - 1].name), pick(['happy', 'laugh', 'wink']));
        }
        return;
      }

      clearPhase();
      if (s.phase !== 'reveal' && s.phase !== 'scoreboard') revealLine = null;
      if (!prev) {
        if (s.phase === 'lobby') soon(1200, () => react(say1('hello'), 'happy', 'wave'));
        return;
      }
      switch (s.phase) {
        case 'lobby': soon(800, () => react(say1('hello'), 'happy', 'wave')); break;
        case 'countdown': react(say1('countdown'), 'laugh', 'dance'); break;
        case 'intro': {
          const last = s.quiz && s.qIndex === s.quiz.total - 1;
          const dbl = s.question && s.question.double;
          soon(700, () => react(last ? say1('last') : dbl ? say1('double') : say1('intro'), last || dbl ? 'surprised' : pick(['think', 'wink', 'happy'])));
          break;
        }
        case 'reveal': {
          const counts = (s.stats && s.stats.counts) || [];
          const right = ((s.question && s.question.correct) || []).reduce((a, i) => a + (counts[i] || 0), 0);
          const total = counts.reduce((a, b) => a + b, 0);
          if (!total) revealLine = [say1('none'), 'sleep'];
          else if (!right) revealLine = [say1('zero'), 'dizzy'];
          else if (right === total) revealLine = [say1('all'), 'laugh', 'laugh'];
          else if (right / total < 0.35) revealLine = [say1('hard'), 'tongue'];
          else revealLine = [say1('ok'), pick(['wink', 'happy'])];
          break;
        }
        case 'scoreboard': {
          const rows = s.scoreboard || [];
          let t = 900;
          if (revealLine) {
            const r = revealLine;
            soon(t, () => react(...r));
            revealLine = null;
            t += 3600;
          }
          if (!rows.length) break;
          const top = rows[0];
          const climber = rows.find((r) => r.prevRank && r.prevRank - r.rank >= 2);
          soon(t, () => {
            if (s.qIndex > 0 && top.prevRank > 1) react(say1('newLead', top.name), 'surprised');
            else if (climber) react(say1('climb', climber.name), 'happy');
            else react(say1('lead', top.name), 'sneaky');
          });
          break;
        }
        case 'podium': {
          const r = s.ranking || [];
          const n = r.length;
          const at = n >= 3 ? 6700 : n === 2 ? 4800 : 3200;
          soon(300, () => react(say1('drumroll'), 'think'));
          if (r[0]) soon(at + 400, () => react(say1('winner', r[0].name), 'laugh', 'dance'));
          break;
        }
        default: break;
      }
    }

    /* --- Reaktionen auf dem Handy --- */
    function playerUpdate(prev, s) {
      const m = { lobby: 'full', reveal: 'full', scoreboard: 'full', podium: 'full', answering: 'hide' }[s.phase] || 'peek';
      setMode(m);
      if (prev && prev.phase === s.phase && prev.qIndex === s.qIndex) return;
      clearPhase();
      const name = s.me ? s.me.name : '';
      switch (s.phase) {
        case 'lobby': if (!prev || prev.phase !== 'lobby') soon(900, () => react(say1('hi', name), 'happy', 'wave')); break;
        case 'intro': if (Math.random() < 0.35) react(say1('focus'), 'wink'); break;
        case 'reveal': {
          if (!prev) break;
          const r = s.result;
          soon(700, () => {
            if (r && r.correct) {
              if (r.streak >= 3) react(say1('streak', r.streak), 'laugh', 'dance');
              else react(say1('right'), 'happy', 'laugh');
            } else if (r && r.answered) react(say1('wrong'), pick(['tongue', 'surprised', 'sad']));
            else react(say1('late'), 'sleep');
          });
          break;
        }
        case 'scoreboard':
          if (s.me && s.me.rank === 1) soon(600, () => react(say1('first'), 'wink'));
          break;
        case 'podium': {
          const f = s.final;
          if (!f) break;
          soon(6500, () => {
            if (f.rank === 1) react(say1('won'), 'laugh', 'dance');
            else if (f.rank <= 3) react(say1('podium'), 'happy', 'wave');
            else react(say1('played'), 'wink', 'wave');
          });
          break;
        }
        default: break;
      }
    }

    const api = {
      say,
      face: setFace,
      act: run,
      mode: setMode,
      actions: Object.keys(ACTIONS),
      update(prev, s) {
        state = s;
        if (role === 'host') hostUpdate(prev, s);
        else playerUpdate(prev, s);
      },
    };
    QM.santa.current = api; // zum Ausprobieren in der Konsole: QM.santa.current.act('dance')
    return api;
  };
})();
