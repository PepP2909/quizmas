#!/usr/bin/env node
/*
 * Quizmas – Test-Bots und Lasttest
 *
 * Lässt Bots einem Spiel beitreten, die zufällig (und unterschiedlich schnell) antworten.
 * Alle 5 Sekunden steht da, ob noch alles stabil läuft, am Ende eine Zusammenfassung.
 *
 *   node bots.js <GAME-PIN> [Anzahl=8] [Server=http://localhost:3000] [--rate=3] [--time=Sekunden]
 *
 *   Anzahl     1 bis 250 (mehr Spieler lässt der Server pro Spiel nicht zu)
 *   --rate=N   so viele Bots treten pro Sekunde bei (Standard 3)
 *   --time=S   nach S Sekunden von selbst aufhören (sonst mit Strg+C)
 *
 *   Lasttest auf der echten Seite, z. B.:
 *   node bots.js 123456 250 https://quizmas.onrender.com --rate=5
 */
'use strict';

const flags = {};
const pos = [];
for (const a of process.argv.slice(2)) {
  if (a.startsWith('--')) {
    const [k, v] = a.slice(2).split('=');
    flags[k] = v === undefined ? '1' : v;
  } else {
    pos.push(a);
  }
}
const [pin, countArg, serverArg] = pos;
const MAX = 250; // so viele Spieler lässt der Server pro Spiel zu
const COUNT = Math.max(1, Math.min(MAX, Number(countArg) || 8));
const SERVER = (serverArg || process.env.QUIZMAS_URL || 'http://localhost:3000').replace(/\/$/, '');
const RATE = Math.max(0.2, Math.min(50, Number(flags.rate) || 3));
const TIME = Math.max(0, Number(flags.time) || 0);
const LOUD = COUNT <= 20; // bei vielen Bots keine eigene Zeile pro Bot
const SLOW_MS = 1500; // ab so viel Verzögerung merken es die Spieler

if (!/^\d{6}$/.test(String(pin || ''))) {
  console.log('\n  Aufruf: node bots.js <GAME-PIN> [Anzahl=8] [Server=http://localhost:3000] [--rate=3] [--time=Sekunden]\n');
  process.exit(1);
}

const NAMES = [
  'Bot Rudi', 'Bot Frosty', 'Bot Zimtstern', 'Bot Elfe', 'Bot Wichtel', 'Bot Lebkuchen', 'Bot Stollen',
  'Bot Glöckchen', 'Bot Bratapfel', 'Bot Lametta', 'Bot Plätzchen', 'Bot Mistel', 'Bot Kerze', 'Bot Schlitten',
  'Bot Nussknacker', 'Bot Punsch', 'Bot Eiszapfen', 'Bot Marzipan', 'Bot Engel', 'Bot Tanne',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (...a) => console.log(...a);

/* ------------------------------------------------------------------ */
/*  Messwerte                                                          */
/* ------------------------------------------------------------------ */

const st = {
  start: Date.now(),
  joinMs: [],
  joinFail: 0,
  full: 0,
  live: 0,
  maxLive: 0,
  drops: 0,
  answerMs: [],
  answerFail: 0,
  lagMs: [], // wie spät ein Update ankommt (über dem schnellsten gemessenen)
  spreadMs: [], // wie weit die Bots bei einer neuen Phase auseinanderliegen
  phaseChanges: 0,
  errors: new Map(),
  first: null, // erstes Problem
};
const mark = { join: 0, answer: 0, lag: 0 };
let offset = Infinity; // Uhren-Unterschied Server ↔ hier plus schnellste Laufzeit
const phases = new Map(); // "phase:frage" → { t0, t1 }
const bots = [];
let stopping = false;

const secs = () => Math.round((Date.now() - st.start) / 1000);
const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
const most = (a) => (a.length ? Math.round(Math.max(...a)) : 0);
const p95 = (a) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]);
};

function trouble(what) {
  st.errors.set(what, (st.errors.get(what) || 0) + 1);
  if (!st.first) {
    st.first = { what, bots: st.live, sec: secs() };
    say(`  ⚠️  Erstes Problem nach ${st.first.sec} s bei ${st.live} verbundenen Bots: ${what}`);
  }
}

function onState(bot, s, recv) {
  // Verzögerung: Server schreibt seine Uhrzeit in jedes Update
  const raw = recv - s.now;
  if (raw < offset) offset = raw;
  const lag = raw - offset;
  st.lagMs.push(lag);
  if (lag > SLOW_MS) trouble(`Update kam ${(lag / 1000).toFixed(1)} s zu spät`);

  // Versatz: Wie weit auseinander bekommen die Bots eine neue Frage / Phase?
  const key = `${s.phase}:${s.qIndex}`;
  if (bot.key !== null && bot.key !== key) {
    let e = phases.get(key);
    if (!e) {
      e = { t0: recv, t1: recv };
      phases.set(key, e);
      st.phaseChanges++;
    }
    e.t1 = recv;
    const spread = e.t1 - e.t0;
    st.spreadMs.push(spread);
    if (spread > SLOW_MS) trouble(`Bots bekamen die neue Phase ${(spread / 1000).toFixed(1)} s versetzt`);
  }
  bot.key = key;

  if (s.phase === 'answering' && !s.answered && bot.answeredQ !== s.qIndex) {
    bot.answeredQ = s.qIndex;
    if (Math.random() < 0.08) return; // manchmal gar nicht antworten
    const q = s.qIndex;
    const wait = s.question.time * 1000 * (0.08 + (1 - bot.skill) * 0.6 * Math.random());
    const choice = Math.floor(Math.random() * s.question.count);
    sleep(wait).then(async () => {
      if (stopping) return;
      const t = Date.now();
      try {
        await post('/api/answer', { pin, id: bot.id, token: bot.token, q, choice });
        st.answerMs.push(Date.now() - t);
      } catch (e) {
        st.answerFail++;
        trouble(`Antwort abgelehnt: ${e.message}`);
      }
    });
  }
}

/* ------------------------------------------------------------------ */
/*  Ein Bot                                                            */
/* ------------------------------------------------------------------ */

async function post(path, body, signal) {
  const res = await fetch(SERVER + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function botName(i, retry) {
  if (retry) return `Bot ${Math.random().toString(36).slice(2, 8)}`;
  const base = NAMES[i % NAMES.length];
  return i < NAMES.length ? base : `${base.slice(0, 11)} ${Math.floor(i / NAMES.length) + 1}`;
}

async function join(i) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const t = Date.now();
    try {
      const me = await post('/api/join', { pin, name: botName(i, attempt > 0), avatar: i % 16 });
      st.joinMs.push(Date.now() - t);
      return me;
    } catch (e) {
      if (e.status === 409 && /Namen/.test(e.message)) continue; // Name schon vergeben: anderen nehmen
      if (e.status === 403 && /voll/.test(e.message)) {
        st.full++;
        if (st.full === 1) say('  Das Spiel ist voll (der Server lässt 250 Spieler zu).');
        return null;
      }
      st.joinFail++;
      trouble(`Beitritt fehlgeschlagen: ${e.message}`);
      return null;
    }
  }
  st.joinFail++;
  return null;
}

async function stream(bot) {
  const url = `${SERVER}/api/stream?role=player&pin=${pin}&id=${bot.id}&token=${bot.token}`;
  bot.ctrl = new AbortController();
  const res = await fetch(url, { headers: { Accept: 'text/event-stream' }, signal: bot.ctrl.signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  st.live++;
  st.maxLive = Math.max(st.maxLive, st.live);
  try {
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return 'Verbindung vom Server geschlossen';
      const recv = Date.now();
      buf += dec.decode(value, { stream: true });
      let cut;
      while ((cut = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, cut);
        buf = buf.slice(cut + 2);
        const event = (block.match(/^event: (.*)$/m) || [])[1];
        const data = (block.match(/^data: (.*)$/m) || [])[1];
        if (event === 'gone' || event === 'kicked') return event;
        if (event === 'state' && data) onState(bot, JSON.parse(data), recv);
      }
    }
  } finally {
    st.live--;
  }
}

async function runBot(i) {
  const me = await join(i);
  if (!me) return;
  const bot = { i, id: me.id, token: me.token, name: me.name, skill: 0.25 + Math.random() * 0.6, key: null, answeredQ: -1, ctrl: null };
  bots.push(bot);
  if (LOUD) say(`  ${me.name} ist beigetreten`);
  for (let retries = 0; ; retries++) {
    let why;
    try {
      why = await stream(bot);
    } catch (e) {
      why = e.message;
    }
    if (stopping) return;
    if (why === 'gone' || why === 'kicked') {
      if (LOUD) say(`  ${me.name}: ${why === 'kicked' ? 'wurde entfernt' : 'Spiel beendet'}`);
      return;
    }
    st.drops++;
    trouble(`Verbindung abgebrochen (${why})`);
    if (retries >= 5) return;
    bot.key = null; // nach dem Wiederverbinden zählt das erste Update nicht als Versatz
    await sleep(2000); // wie ein echtes Handy: nach 2 s neu verbinden
  }
}

/* ------------------------------------------------------------------ */
/*  Ausgabe                                                            */
/* ------------------------------------------------------------------ */

function report() {
  const joins = st.joinMs.slice(mark.join);
  const answers = st.answerMs.slice(mark.answer);
  const lag = st.lagMs.slice(mark.lag);
  mark.join = st.joinMs.length;
  mark.answer = st.answerMs.length;
  mark.lag = st.lagMs.length;
  const parts = [
    `${String(secs()).padStart(4)} s`,
    `${String(st.live).padStart(3)}/${COUNT} verbunden`,
    joins.length ? `Beitritt ⌀ ${avg(joins)} ms` : null,
    lag.length ? `Verzögerung p95 ${p95(lag)} ms` : null,
    answers.length ? `${answers.length} Antworten ⌀ ${avg(answers)} ms` : null,
    `Fehler ${st.joinFail + st.answerFail}`,
    `Abbrüche ${st.drops}`,
  ];
  say(`  ${parts.filter(Boolean).join('  ·  ')}`);
}

function summary() {
  const all = st.joinMs.length;
  say('\n  ────────────── Zusammenfassung ──────────────');
  say(`  Dauer:                   ${secs()} s`);
  say(`  Beigetreten:             ${all} von ${COUNT}${all ? `  (⌀ ${avg(st.joinMs)} ms, langsamster ${most(st.joinMs)} ms)` : ''}`);
  say(`  Gleichzeitig verbunden:  höchstens ${st.maxLive}`);
  say(`  Verbindungsabbrüche:     ${st.drops}`);
  say(`  Antworten:               ${st.answerMs.length} angekommen, ${st.answerFail} abgelehnt${st.answerMs.length ? `  (⌀ ${avg(st.answerMs)} ms, langsamste ${most(st.answerMs)} ms)` : ''}`);
  say(`  Verzögerung der Updates: p95 ${p95(st.lagMs)} ms, höchstens ${most(st.lagMs)} ms`);
  say(`  Versatz bei neuer Phase: ${st.phaseChanges ? `höchstens ${most(st.spreadMs)} ms (${st.phaseChanges} Phasenwechsel)` : '– (Spiel wurde nicht gestartet)'}`);
  if (st.errors.size) {
    say('  Probleme:');
    for (const [what, n] of st.errors) say(`    ${n}× ${what}`);
  }
  if (st.first) say(`\n  Ergebnis: ⚠️  Erste Probleme nach ${st.first.sec} s bei ${st.first.bots} verbundenen Bots.`);
  else if (!st.phaseChanges) say(`\n  Ergebnis: ✅ ${st.maxLive} Bots stabil verbunden. Starte das Quiz am Bildschirm, um auch die Fragen unter Last zu testen.`);
  else say(`\n  Ergebnis: ✅ Stabil mit ${st.maxLive} Bots.`);
  say('');
}

function stop() {
  if (stopping) return;
  stopping = true;
  clearInterval(ticker);
  for (const b of bots) if (b.ctrl) b.ctrl.abort();
  summary();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

const ticker = setInterval(report, 5000);
if (TIME) setTimeout(stop, TIME * 1000);

(async () => {
  say(`\n  ${COUNT} Bots treten Spiel ${pin} auf ${SERVER} bei (${RATE} pro Sekunde) …`);
  say(`  Alle 5 s kommt ein Zwischenstand. Beenden mit Strg+C.\n`);
  const runs = [];
  for (let i = 0; i < COUNT && !stopping; i++) {
    runs.push(runBot(i).catch((e) => trouble(`Bot ${i + 1}: ${e.message}`)));
    await sleep((1000 / RATE) * (0.6 + Math.random() * 0.8));
  }
  await Promise.all(runs);
  if (!stopping) {
    say('\n  Alle Bots sind fertig.');
    stop();
  }
})();
