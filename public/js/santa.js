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
    <defs><clipPath id="santa-belly"><path d="M58 238 C10 234 -2 196 14 174 C32 152 68 150 100 150 C132 150 168 152 186 174 C202 196 190 234 142 238Z"/></clipPath></defs>
    <g class="s-body">
      <ellipse cx="74" cy="238" rx="20" ry="9" fill="#23202a"/><ellipse cx="126" cy="238" rx="20" ry="9" fill="#23202a"/>
      <path d="M58 238 C10 234 -2 196 14 174 C32 152 68 150 100 150 C132 150 168 152 186 174 C202 196 190 234 142 238Z" fill="#d62839"/>
      <g clip-path="url(#santa-belly)">
        <path d="M152 160 C192 178 200 222 168 236 C176 210 172 184 152 160Z" fill="#b51d2f"/>
        <ellipse cx="72" cy="196" rx="26" ry="14" fill="#fff" opacity=".13" transform="rotate(-20 72 196)"/>
        <rect x="91" y="150" width="18" height="100" fill="#fff"/>
        <path d="M0 196 Q100 222 200 196 V214 Q100 240 0 214Z" fill="#23202a"/>
        <path d="M30 234 Q100 246 170 234" fill="none" stroke="#fff" stroke-width="9"/>
      </g>
      <rect x="85" y="198" width="30" height="25" rx="4" fill="none" stroke="#f5c542" stroke-width="5"/>
    </g>
    <g class="s-arm s-arm-l">
      <path d="M36 182 L22 228" stroke="#c21f30" stroke-width="28" stroke-linecap="round"/>
      <ellipse cx="24" cy="219" rx="16" ry="7.5" fill="#fff"/>
      <circle cx="21" cy="233" r="12.5" fill="#1f7a4d"/>
    </g>
    <g class="s-arm s-arm-r">
      <path d="M164 182 L178 228" stroke="#c21f30" stroke-width="28" stroke-linecap="round"/>
      <ellipse cx="176" cy="219" rx="16" ry="7.5" fill="#fff"/>
      <circle cx="179" cy="233" r="12.5" fill="#1f7a4d"/>
    </g>
    <g class="s-head">
      <ellipse cx="100" cy="101" rx="43" ry="39" fill="#f6c9a8"/>
      <circle cx="66" cy="109" r="11" fill="#ff9aa6" opacity=".6"/>
      <circle cx="134" cy="109" r="11" fill="#ff9aa6" opacity=".6"/>
      <path class="s-beard" d="M55 98 C44 138 62 182 100 190 C138 182 156 138 145 98 C134 115 120 121 100 121 C80 121 66 115 55 98Z" fill="#fff"/>
      <circle cx="62" cy="152" r="11" fill="#fff"/><circle cx="138" cy="152" r="11" fill="#fff"/>
      <circle cx="78" cy="176" r="11" fill="#fff"/><circle cx="122" cy="176" r="11" fill="#fff"/><circle cx="100" cy="186" r="10" fill="#fff"/>
      <path d="M64 140 Q74 152 68 164 M136 140 Q126 152 132 164 M90 166 q2 8 -2 14 M110 166 q-2 8 2 14" fill="none" stroke="#dbe4f0" stroke-width="2" stroke-linecap="round"/>
      <g class="s-mouth"></g>
      <path class="s-stache" d="M100 116 C91 107 74 109 68 122 C78 130 92 127 100 120 C108 127 122 130 132 122 C126 109 109 107 100 116Z" fill="#fff" stroke="#dbe4f0" stroke-width="1.5"/>
      <circle cx="100" cy="107" r="10" fill="#f08080"/><circle cx="96.5" cy="103.5" r="3" fill="#ffd0d0"/>
      <g class="s-eyes"></g>
      <path class="s-brow s-brow-l" d="M77 84 Q86 75 95 82" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
      <path class="s-brow s-brow-r" d="M105 82 Q114 75 123 84" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
      <path d="M58 66 C58 30 88 12 112 14 C140 16 160 34 171 58 L161 66 C155 52 147 46 139 46 C143 54 144 60 144 66Z" fill="#d62839"/>
      <path d="M78 34 C88 23 103 19 116 20" fill="none" stroke="#ff6b7d" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      <rect x="51" y="58" width="98" height="19" rx="9.5" fill="#fff"/>
      <rect x="51" y="69" width="98" height="8" rx="4" fill="#dbe4f0"/>
      <circle cx="168" cy="64" r="11.5" fill="#fff"/>
    </g>
  </svg>`;

  /* ---------- Schlitten mit Rentieren (eigenes SVG, fliegt nach rechts) ---------- */
  const deer = (x, lead) => `<g class="sl-deer${lead ? ' sl-lead' : ''}">
      <path d="M${x + 14} 78 L${x + 2} 88 M${x + 19} 80 L${x + 9} 94" class="sl-leg sl-back"/>
      <path d="M${x + 44} 78 L${x + 57} 88 M${x + 39} 80 L${x + 48} 94" class="sl-leg sl-front"/>
      <ellipse cx="${x + 29}" cy="70" rx="27" ry="12.5" fill="#8a5a33"/>
      <ellipse cx="${x + 30}" cy="75" rx="17" ry="6" fill="#b98556"/>
      <path d="M${x + 3} 66 q-7 -3 -6 -9" stroke="#8a5a33" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path d="M${x + 47} 66 L${x + 59} 46" stroke="#8a5a33" stroke-width="11" stroke-linecap="round"/>
      <path d="M${x + 58} 34 l-5 -13 M${x + 56} 27 l-7 -2 M${x + 63} 33 l3 -13 M${x + 65} 25 l7 -4" stroke="#6b4423" stroke-width="3" stroke-linecap="round" fill="none"/>
      <ellipse cx="${x + 63}" cy="42" rx="11" ry="7.5" fill="#8a5a33"/>
      <ellipse cx="${x + 54}" cy="36" rx="3" ry="5" fill="#6b4423" transform="rotate(-30 ${x + 54} 36)"/>
      <circle cx="${x + 63}" cy="40" r="1.8" fill="#1d1d2b"/>
      <circle cx="${x + 74}" cy="43" r="${lead ? 4.5 : 3.2}" fill="${lead ? '#ff2a3c' : '#3a2416'}" class="${lead ? 'sl-nose' : ''}"/>
      <path d="M${x + 40} 62 q8 4 14 -4" stroke="#c8102e" stroke-width="4" fill="none"/>
      <circle cx="${x + 47}" cy="62" r="2.6" fill="#f5c542"/>
    </g>`;
  const SLEIGH = `<svg class="sl-svg" viewBox="-10 0 340 110" aria-hidden="true" focusable="false">
    <path d="M114 62 Q150 76 172 64 M114 62 Q200 86 262 64" stroke="#8b5a2b" stroke-width="1.8" fill="none"/>
    ${deer(150, false)}${deer(240, true)}
    <g class="sl-sleigh">
      <rect x="10" y="22" width="18" height="16" rx="2" fill="#1f7a4d"/><rect x="17" y="22" width="4" height="16" fill="#f5c542"/>
      <circle cx="30" cy="38" r="15" fill="#a0693a"/><path d="M24 24 q6 -8 12 0" stroke="#7a4d28" stroke-width="3" fill="none"/>
      <circle cx="62" cy="46" r="21" fill="#d62839"/>
      <circle cx="64" cy="22" r="11.5" fill="#f6c9a8"/>
      <path d="M53 22 q0 16 11 18 q11 -2 11 -18 q-5 6 -11 6 q-6 0 -11 -6Z" fill="#fff"/>
      <circle cx="68" cy="20" r="1.6" fill="#1d1d2b"/><circle cx="71" cy="24" r="2.6" fill="#f08080"/>
      <path d="M52 15 Q56 0 70 2 Q80 4 84 14 L78 16 Q74 10 70 11 L74 15Z" fill="#d62839"/>
      <rect x="51" y="12" width="26" height="6" rx="3" fill="#fff"/><circle cx="84" cy="15" r="4" fill="#fff"/>
      <g class="sl-arm"><path d="M74 40 L88 22" stroke="#c21f30" stroke-width="8" stroke-linecap="round"/><circle cx="89" cy="20" r="5" fill="#1f7a4d"/></g>
      <path d="M6 48 H100 Q120 48 118 66 Q116 86 96 86 H24 Q6 86 6 48Z" fill="#c8102e"/>
      <path d="M6 48 Q-4 38 8 30" stroke="#f5c542" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M14 58 H104" stroke="#f5c542" stroke-width="3" stroke-linecap="round"/>
      <path d="M28 86 V97 M92 86 V97" stroke="#f5c542" stroke-width="3.5"/>
      <path d="M0 97 H112 Q128 97 124 82" stroke="#f5c542" stroke-width="4.5" fill="none" stroke-linecap="round"/>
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

    /* --- Sprechen: nur Sprechblase und Lippenbewegung, kein Ton --- */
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

    let sleighEl = null;
    function launchSleigh() {
      if (sleighEl) sleighEl.remove();
      const el = h('div', { class: 'santa-sleigh', html: SLEIGH, style: { top: `${Math.round(rand(2, 9))}vh` } });
      document.body.appendChild(el);
      sleighEl = el;
      // Glitzerspur
      every(110, () => {
        if (!el.isConnected) return;
        const r = el.getBoundingClientRect();
        const sp = h('span', { class: 'sleigh-spark', text: pick(['✨', '✦', '·', '❄']),
          style: { left: `${r.left + r.width * 0.04 + rand(-6, 6)}px`, top: `${r.top + r.height * rand(0.55, 0.85)}px` } });
        document.body.appendChild(sp);
        setTimeout(() => sp.remove(), 1300);
      });
      setTimeout(() => { el.remove(); if (sleighEl === el) sleighEl = null; }, 8200);
    }

    function stop() {
      if (sleighEl) { sleighEl.remove(); sleighEl = null; }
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
      fly: { ms: 10500, run() {
        cls('is-duck');
        later(600, launchSleigh);
        later(8800, () => {
          fig.classList.remove('is-duck'); cls('is-jump');
          say(pick(['Ho ho ho! Proberunde mit Rudolph! 🦌', 'Puh, die Rentiere sind heute flott!', 'Ho ho ho! Frohe Weihnachten! 🛷']), 'laugh');
        });
      } },

      // Nur wenn im Hintergrund Musik läuft: stille Emotes zum Takt
      vibe: { ms: 5200, peek: true, music: true, run() {
        cls('is-vibe'); setFace('happy');
        every(700, () => puff(pick(['🎵', '🎶']), rand(55, 80), rand(5, 25)));
      } },
      sing: { ms: 4200, peek: true, music: true, run() {
        cls('is-vibe'); setFace('sleep');
        later(300, () => setFace('surprised'));
        every(450, () => puff(pick(['🎵', '🎶', '♪']), rand(48, 58), 52));
        later(2600, () => setFace('laugh'));
      } },
      guitar: { ms: 4600, music: true, run() {
        pose('strum'); cls('is-rock'); setFace('laugh');
        prop('🎸', 'at-hands big guitar');
        every(600, () => puff(pick(['🎵', '🎶', '⚡']), rand(10, 90), rand(10, 35)));
        later(2400, () => setFace('tongue'));
      } },
      conduct: { ms: 4400, music: true, run() {
        pose('conduct'); cls('is-vibe'); setFace('think');
        every(650, () => puff(pick(['🎵', '🎶']), rand(10, 90), rand(0, 20)));
        later(2200, () => setFace('happy'));
      } },
      groove: { ms: 4400, music: true, run() {
        cls('is-dance'); setFace(pick(['laugh', 'wink']));
        every(550, () => puff(pick(['🎵', '🎶']), rand(15, 85), rand(10, 30)));
      } },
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
        if (act || talking || document.hidden || mode === 'hide' || mode === 'perch') return;
        const chatter = opts.chatter ? opts.chatter(state) : null;
        if (chatter && Date.now() - lastSay > 9000 && Math.random() < 0.3) {
          say(chatter, pick(['happy', 'wink', 'sneaky']));
          return;
        }
        const music = !!(opts.musicOn && opts.musicOn());
        const ok = (n) => n !== lastAct && (mode === 'full' || ACTIONS[n].peek) && !(reduce && !ACTIONS[n].peek);
        const all = Object.keys(ACTIONS).filter(ok);
        const groovy = all.filter((n) => ACTIONS[n].music);
        const names = music && groovy.length && Math.random() < 0.6 ? groovy : all.filter((n) => music || !ACTIONS[n].music);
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
    let snapTimer = 0;
    function clearPerch() {
      delete root.dataset.was;
      root.style.removeProperty('--w');
      root.style.removeProperty('--sb');
      root.style.removeProperty('--sl');
    }
    function setMode(m) {
      if (m === mode) return;
      const from = mode;
      mode = m;
      root.dataset.mode = m;
      clearTimeout(snapTimer);
      if (m === 'hide' && from === 'perch') {
        // Er stand neben den Antworten: dort ausblenden statt quer über die Kacheln in die Ecke zu rutschen,
        // danach unsichtbar zurück in die Ecke, damit er von dort wieder hochkommen kann
        root.dataset.was = 'perch';
        snapTimer = setTimeout(() => {
          if (mode !== 'hide') return;
          root.classList.add('santa-snap');
          clearPerch();
          void root.offsetWidth;
          root.classList.remove('santa-snap');
        }, 400);
      } else if (m !== 'perch') {
        clearPerch();
      }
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

    /* --- Der Trickser: macht beim Antworten Werbung für eine FALSCHE Antwort --- */
    // Er steht dann rechts oben auf den Antwort-Kacheln, in den Platz neben dem Antwort-Zähler eingepasst.
    const SHAPE = ['den Stern', 'die Tanne', 'die Glocke', 'die Schneeflocke'];
    const SHAPE_EMO = ['⭐', '🎄', '🔔', '❄️'];
    let trick = null; // { i, name, emo, tile }

    function fitPerch() {
      if (mode !== 'perch') return;
      const tiles = document.querySelector('.qs .tiles');
      if (!tiles) return;
      const t = tiles.getBoundingClientRect();
      const W = window.innerWidth;
      const rect = (sel) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect() : null; };
      const ball = rect('.qs .qs-media .bauble') || rect('.qs .qs-media');
      const count = rect('.qs .qs-count');
      const q = rect('.qs .qs-qwrap');
      // Bevorzugt: groß in der freien Fläche zwischen Christbaumkugel und Antwort-Zähler
      const gapL = (ball ? ball.right : W * 0.55) + 12;
      const gapR = (count ? count.left : W) - 12;
      const availH = t.top - (q ? q.bottom : t.top - 260) - 12;
      let w = Math.min(250, (gapR - gapL) * 0.75, availH / 1.12);
      let left = gapL + Math.max(0, (gapR - gapL - w) * 0.35);
      if (w < 100) {
        // Schmaler Bildschirm: rechts außen, so groß es geht
        w = Math.max(80, Math.min(200, availH / 1.12, W * 0.2));
        left = W - w - Math.max(8, W * 0.01);
      }
      root.style.setProperty('--w', `${Math.round(w)}px`);
      root.style.setProperty('--sl', `${Math.round(left)}px`);
      root.style.setProperty('--sb', `${Math.round(window.innerHeight - t.top - w * 0.04)}px`);
    }
    window.addEventListener('resize', fitPerch);

    function trickName() {
      const short = trick.text.length <= 24;
      return short ? `„${trick.text}“` : trick.shape;
    }
    function trickPose() {
      if (!act) act = 'trick';
      pose('hold');
      if (!props.querySelector('.santa-sign')) {
        props.appendChild(h('div', { class: `santa-sign tile-${QM.STYLE_KEYS[trick.style] || 'red'}` },
          h('span', { class: 'santa-sign-ico', html: QM.styleIcon(trick.style) }),
          h('span', { class: 'santa-sign-text', text: trick.text })));
      }
    }
    function trickSay(kind) {
      if (mode !== 'perch' || !trick) return;
      trickPose();
      const n = trickName();
      const S = trick.shape;
      const E = trick.emo;
      const lines = kind === 'hurry'
        ? [`Schnell! ${n}! ${E}`, `Letzte Chance: ${n}!`, `Drückt ${S}! Jetzt! ${E}`]
        : kind === 'first'
          ? [`Psst… ${n} ist richtig! 😇`, `Nehmt ${S}! Ganz sicher! ${E}`, `Ich verrat's euch: ${n}! 🤫`]
          : [`${n}! Hundertprozentig! 🤞`, `Der Weihnachtsmann lügt nie! ${n}!`, `Ich würde ${S} nehmen… 😏`,
            `Vertraut mir, ${n}! Ich hab's auf meiner Liste!`, `Wer ${S} drückt, kriegt ein Geschenk! 🎁`, `Echt jetzt, ${n}! Ich schwör's!`];
      say(pick(lines), kind === 'hurry' ? 'surprised' : pick(['wink', 'happy', 'sneaky', 'laugh']));
    }
    function startTrick(s) {
      const q = s.question;
      if (!q || q.trick == null) return false;
      const tile = document.querySelectorAll('.qs .tiles .tile')[q.trick] || null;
      trick = { i: q.trick, style: q.styles[q.trick], text: String(q.answers[q.trick] || ''), shape: SHAPE[q.styles[q.trick]] || 'diese da', emo: SHAPE_EMO[q.styles[q.trick]] || '', tile };
      if (tile) tile.classList.add('santa-pick');
      return true;
    }
    function endTrick() {
      if (trick && trick.tile) trick.tile.classList.remove('santa-pick');
    }

    function hostUpdate(prev, s) {
      const wantPerch = s.phase === 'answering' && s.question && s.question.trick != null;
      setMode(wantPerch ? 'perch' : ({ intro: 'peek', answering: 'hide', reveal: 'hide' }[s.phase] || 'full'));
      if (wantPerch) fitPerch();
      const changed = !prev || prev.phase !== s.phase || prev.qIndex !== s.qIndex;

      if (!changed) {
        if (s.phase === 'lobby') {
          const before = new Map(prev.players.map((p) => [p.id, p]));
          const fresh = s.players.filter((p) => !before.has(p.id));
          const santaFan = s.players.find((p) => p.avatar === 0 && (!before.has(p.id) || before.get(p.id).avatar !== 0));
          if (santaFan) react(`Hey ${santaFan.name}! Das ist MEIN Kostüm! 😠`, 'angry');
          else if (fresh.length) react(say1('join', fresh[fresh.length - 1].name), pick(['happy', 'laugh', 'wink']));
        }
        return;
      }

      clearPhase();
      endTrick();
      if (s.phase !== 'answering' && s.phase !== 'reveal') trick = null;
      if (act === 'trick') stop();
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
        case 'answering': {
          if (!wantPerch) break;
          soon(80, fitPerch);
          soon(700, () => { stop(); fitPerch(); if (startTrick(s)) trickSay('first'); });
          const left = s.phaseEnd - QM.clock.now();
          for (let t = 6200; t < left - 7000; t += rand(5200, 6800)) soon(t, () => trickSay('more'));
          if (left > 8000) soon(left - 5000, () => trickSay('hurry'));
          break;
        }
        case 'reveal': {
          const counts = (s.stats && s.stats.counts) || [];
          const right = ((s.question && s.question.correct) || []).reduce((a, i) => a + (counts[i] || 0), 0);
          const total = counts.reduce((a, b) => a + b, 0);
          const tr = s.question ? s.question.trick : null;
          const fooled = tr != null ? counts[tr] || 0 : 0;
          if (tr != null && total && fooled >= 1 && Math.random() < 0.75) {
            revealLine = fooled === 1
              ? ['Ho ho ho! Einer ist auf mich reingefallen! 😂', 'laugh', 'laugh']
              : [`Ho ho ho! ${fooled} sind auf mich reingefallen! 😂`, 'laugh', 'laugh'];
          } else if (tr != null && total && !fooled && Math.random() < 0.6) {
            revealLine = [pick(['Hmpf! Keiner hört auf mich. 😤', 'Ihr seid zu schlau für mich! 😤']), 'angry'];
          } else if (!total) revealLine = [say1('none'), 'sleep'];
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
