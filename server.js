'use strict';
/*
 * Quizmas – Live-Weihnachtsquiz
 * ------------------------------------------------------------
 * Start:   node server.js            → lokal (Mitspieler im selben WLAN)
 *          node server.js --online   → zusätzlich ein öffentlicher Link
 *
 * Kein "npm install" nötig – nur Node.js 18 oder neuer.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const zlib = require('zlib');
const crypto = require('crypto');
const { spawn } = require('child_process');

const PORT = Number(process.env.PORT) || 3000;
const ONLINE = process.argv.includes('--online') || process.env.ONLINE === '1';
const PUBLIC_DIR = path.join(__dirname, 'public');

const CFG = {
  countdownMs: 4600, // "Mach dich bereit" vor der ersten Frage
  // Antworten, die kurz nach Ablauf eintreffen, zählen noch. Die Handys sperren selbst bei 0,
  // das ist also nur Laufzeit-Puffer: Über den Gratis-Tunnel dauert hin und zurück 1–2 s.
  graceMs: ONLINE ? 2000 : 400,
  maxName: 15,
  maxPlayers: 250,
  maxGames: 200,
  points: 1000, // Punkte für eine sofortige richtige Antwort
  avatars: 16,
};

const log = (...args) => console.log(new Date().toLocaleTimeString('de-DE'), ...args);

/* ------------------------------------------------------------------ */
/*  Quiz laden und prüfen                                              */
/* ------------------------------------------------------------------ */

const QUIZ = prepareQuiz(require('./quiz'));

function readMs(q) {
  // So lange steht die Frage allein auf dem Bildschirm, bevor die Antworten kommen
  return Math.round(Math.min(8000, Math.max(4500, 2500 + q.text.length * 40)));
}

function prepareQuiz(raw) {
  if (!raw || !Array.isArray(raw.questions) || raw.questions.length === 0) {
    throw new Error('quiz.js: Es wurden keine Fragen gefunden.');
  }
  const questions = raw.questions.map((q, i) => {
    const nr = i + 1;
    if (!q || !String(q.text || '').trim()) throw new Error(`quiz.js: Frage ${nr} hat keinen Text.`);
    const type = q.type === 'truefalse' ? 'truefalse' : q.type === 'audio' ? 'audio' : 'quiz';
    let answers;
    let styles;
    let correct;
    if (type === 'truefalse') {
      answers = ['Wahr', 'Falsch'];
      styles = [3, 0]; // Wahr = Schneeflocke (blau), Falsch = Stern (rot)
      const c = typeof q.correct === 'boolean' ? q.correct : ['wahr', 'true'].includes(String(q.correct).toLowerCase());
      correct = [c ? 0 : 1];
    } else {
      answers = (Array.isArray(q.answers) ? q.answers : [])
        .map((a) => String(a).trim())
        .filter(Boolean)
        .slice(0, 4);
      if (answers.length < 2) throw new Error(`quiz.js: Frage ${nr} braucht mindestens 2 Antworten.`);
      styles = answers.map((_, k) => k);
      const list = Array.isArray(q.correct) ? q.correct : [q.correct];
      correct = [...new Set(list.map(Number))].filter((k) => Number.isInteger(k) && k >= 0 && k < answers.length);
      if (!correct.length) throw new Error(`quiz.js: Frage ${nr} hat keine gültige richtige Antwort ("correct").`);
    }
    return {
      text: String(q.text).trim(),
      image: q.image ? String(q.image).trim() : '',
      type,
      answers,
      styles,
      correct,
      time: Math.min(120, Math.max(5, Math.round(Number(q.time) || 20))),
      double: q.doublePoints === true,
      info: q.info ? String(q.info).trim() : '',
      // Hörfrage: Ausschnitt aus einer Datei im Ordner "musik", der rückwärts abgespielt wird
      clip: type === 'audio' ? {
        file: String(q.clip || '').trim(),
        start: Math.max(0, Number(q.start) || 0),
        duration: Math.min(30, Math.max(3, Number(q.duration) || 15)),
      } : null,
      clipId: type === 'audio' ? i : -1,
    };
  });
  const totalMs = questions.reduce((sum, q) => sum + readMs(q) + q.time * 800 + 15000, 0);
  return {
    title: String(raw.title || 'Weihnachtsquiz').trim(),
    subtitle: String(raw.subtitle || '').trim(),
    questions,
    minutes: Math.max(1, Math.round(totalMs / 60000)),
  };
}

/* ------------------------------------------------------------------ */
/*  Spiele                                                             */
/* ------------------------------------------------------------------ */

const games = new Map();

const token = () => crypto.randomBytes(18).toString('base64url');

function newPin() {
  for (;;) {
    const pin = String(crypto.randomInt(100000, 1000000));
    if (!games.has(pin)) return pin;
  }
}

function shuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sameSecret(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function cleanSettings(s = {}) {
  return {
    showOnDevices: s.showOnDevices === true,
    shuffleQuestions: s.shuffleQuestions === true,
    shuffleAnswers: s.shuffleAnswers === true,
  };
}

function buildQuestions(settings) {
  let list = QUIZ.questions.map((q) => ({ ...q }));
  if (settings.shuffleQuestions) list = shuffled(list);
  if (settings.shuffleAnswers) {
    list = list.map((q) => {
      if (q.type === 'truefalse') return q;
      const order = shuffled(q.answers.map((_, i) => i));
      return {
        ...q,
        answers: order.map((i) => q.answers[i]),
        correct: order.map((orig, pos) => (q.correct.includes(orig) ? pos : -1)).filter((pos) => pos >= 0),
      };
    });
  }
  return list;
}

function createGame(settings) {
  const game = {
    pin: newPin(),
    hostToken: token(),
    touched: Date.now(),
    settings: cleanSettings(settings),
    questions: [],
    phase: 'lobby',
    locked: false,
    qIndex: -1,
    phaseStart: Date.now(),
    phaseEnd: 0,
    timer: null,
    players: new Map(),
    hosts: new Set(),
    answers: new Map(),
    stats: null,
  };
  game.questions = buildQuestions(game.settings);
  games.set(game.pin, game);
  return game;
}

function endGame(game, reason) {
  clearTimeout(game.timer);
  if (!games.delete(game.pin)) return;
  const data = JSON.stringify({ reason });
  for (const res of game.hosts) { sse(res, 'gone', data); res.end(); }
  for (const p of game.players.values()) {
    for (const res of p.conns) { sse(res, 'gone', data); res.end(); }
  }
  log(`[${game.pin}] Spiel beendet`);
}

/* ---------- Spielablauf (Phasen) ---------- */
// lobby → countdown → (intro → answering → reveal → scoreboard)* → podium

function setPhase(game, phase, ms = 0, then = null, timerMs = ms) {
  clearTimeout(game.timer);
  game.timer = null;
  game.phase = phase;
  game.phaseStart = Date.now();
  game.phaseEnd = ms ? game.phaseStart + ms : 0;
  game.touched = Date.now();
  if (then && timerMs) {
    game.timer = setTimeout(() => {
      game.timer = null;
      then();
    }, timerMs);
  }
  broadcast(game);
}

function resetPlayer(p) {
  Object.assign(p, { score: 0, prevScore: 0, streak: 0, correct: 0, rank: 0, prevRank: 0, last: null });
}

function startGame(game) {
  if (game.phase !== 'lobby' || game.players.size === 0) return;
  game.questions = buildQuestions(game.settings);
  game.qIndex = -1;
  for (const p of game.players.values()) resetPlayer(p);
  log(`[${game.pin}] Spiel startet mit ${game.players.size} Spieler(n)`);
  setPhase(game, 'countdown', CFG.countdownMs, () => beginQuestion(game, 0));
}

function beginQuestion(game, index) {
  game.qIndex = index;
  game.answers = new Map();
  game.stats = null;
  // Eine falsche Antwort, für die der Weihnachtsmann auf dem großen Bildschirm Werbung macht
  const q = game.questions[index];
  const wrong = q.answers.map((_, i) => i).filter((i) => !q.correct.includes(i));
  game.trick = wrong.length ? wrong[Math.floor(Math.random() * wrong.length)] : null;
  setPhase(game, 'intro', readMs(game.questions[index]), () => openAnswers(game));
}

function openAnswers(game) {
  const limit = game.questions[game.qIndex].time * 1000;
  setPhase(game, 'answering', limit, () => closeQuestion(game, false), limit + CFG.graceMs);
}

function ranking(game) {
  return [...game.players.values()].sort((a, b) => b.score - a.score || a.joined - b.joined);
}

function closeQuestion(game, early) {
  if (game.phase !== 'answering') return;
  const q = game.questions[game.qIndex];
  const counts = q.answers.map(() => 0);
  for (const p of game.players.values()) {
    const a = game.answers.get(p.id);
    p.prevScore = p.score;
    p.prevRank = p.rank;
    if (a) counts[a.choice] += 1;
    if (a && a.correct) {
      p.score += a.points;
      p.streak += 1;
      p.correct += 1;
    } else {
      p.streak = 0;
    }
  }
  const order = ranking(game);
  order.forEach((p, i) => { p.rank = i + 1; });
  for (const p of order) {
    const a = game.answers.get(p.id);
    const above = p.rank > 1 ? order[p.rank - 2] : null;
    p.last = {
      q: game.qIndex,
      answered: !!a,
      choice: a ? a.choice : null,
      correct: !!(a && a.correct),
      points: a && a.correct ? a.points : 0,
      streak: p.streak,
      rank: p.rank,
      behind: above ? { name: above.name, diff: above.score - p.score } : null,
    };
  }
  game.stats = { counts, answered: game.answers.size, early };
  setPhase(game, 'reveal');
}

function showPodium(game) {
  ranking(game).forEach((p, i) => { p.rank = i + 1; });
  log(`[${game.pin}] Siegerehrung`);
  setPhase(game, 'podium');
}

function next(game, from, q) {
  // "from"/"q" schützen vor Doppelklicks: nur weiterschalten, wenn der Host den aktuellen Stand sieht
  if (from && from !== game.phase) return;
  if (typeof q === 'number' && q !== game.qIndex) return;
  switch (game.phase) {
    case 'lobby': return startGame(game);
    case 'intro': return openAnswers(game);
    case 'answering': return closeQuestion(game, true);
    case 'reveal':
      if (game.qIndex >= game.questions.length - 1) return showPodium(game);
      return setPhase(game, 'scoreboard');
    case 'scoreboard': return beginQuestion(game, game.qIndex + 1);
    default: return undefined;
  }
}

function restart(game) {
  game.qIndex = -1;
  game.answers = new Map();
  game.stats = null;
  game.locked = false;
  for (const p of game.players.values()) resetPlayer(p);
  log(`[${game.pin}] Neue Runde mit denselben Spielern`);
  setPhase(game, 'lobby');
}

/* ---------- Spieler ---------- */

const isOnline = (p) => p.conns.size > 0 || Date.now() - p.joined < 6000;

const clampAvatar = (a) => {
  const n = Number(a);
  // Eigene Figur: „c“ + 6 Ziffern (Haut, Outfit, Mütze, Augen, Mund, Extra)
  if (typeof a === 'string' && /^c\d{6}$/.test(a)) {
    const max = [5, 8, 8, 5, 5, 6];
    if ([...a.slice(1)].every((d, i) => Number(d) < max[i])) return a;
  }
  return Number.isInteger(n) && n >= 0 && n < CFG.avatars ? n : crypto.randomInt(0, CFG.avatars);
};

function cleanName(value) {
  const s = String(value ?? '')
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f​‌‎‏‪-‮⁦-⁩﻿]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(s).slice(0, CFG.maxName).join('').trim();
}

function joinable(game) {
  if (!game) return { status: 404, error: 'Diesen Game-PIN gibt es nicht. Bitte prüfe die Eingabe.' };
  if (game.locked) return { status: 403, error: 'Das Spiel ist gesperrt – frag den Host.' };
  if (game.phase === 'podium') return { status: 409, error: 'Dieses Spiel ist schon vorbei.' };
  return {};
}

function addPlayer(game, name, avatar) {
  const p = {
    id: token().slice(0, 12),
    token: token(),
    name,
    avatar: clampAvatar(avatar),
    joined: Date.now(),
    conns: new Set(),
  };
  resetPlayer(p);
  game.players.set(p.id, p);
  game.touched = Date.now();
  sendHosts(game);
  return p;
}

function removePlayer(game, p, kicked) {
  game.players.delete(p.id);
  game.answers.delete(p.id);
  for (const res of p.conns) {
    if (kicked) sse(res, 'kicked', '{}');
    res.end();
  }
  p.conns.clear();
  sendHosts(game);
  allAnswered(game);
}

function submitAnswer(game, p, q, choice) {
  if (q !== game.qIndex || game.phase !== 'answering') {
    return { status: 409, error: 'Zu spät – die Zeit ist abgelaufen.', code: 'late' };
  }
  if (game.answers.has(p.id)) return { ok: true };
  const question = game.questions[game.qIndex];
  if (!Number.isInteger(choice) || choice < 0 || choice >= question.answers.length) {
    return { status: 400, error: 'Ungültige Antwort.' };
  }
  // Punkte wie beim Original-Prinzip: sofort = 1000, ganz am Ende = 500
  const elapsed = Math.max(0, Date.now() - game.phaseStart);
  const ratio = Math.min(1, elapsed / (question.time * 1000));
  const correct = question.correct.includes(choice);
  const points = correct ? Math.round((1 - ratio / 2) * CFG.points * (question.double ? 2 : 1)) : 0;
  game.answers.set(p.id, { choice, correct, points, elapsed });
  game.touched = Date.now();
  sendHosts(game);
  sendPlayer(game, p);
  allAnswered(game);
  return { ok: true };
}

function allAnswered(game) {
  if (game.phase !== 'answering') return;
  const online = [...game.players.values()].filter(isOnline);
  if (!online.length || !online.every((p) => game.answers.has(p.id))) return;
  const q = game.qIndex;
  setTimeout(() => {
    if (game.phase === 'answering' && game.qIndex === q) closeQuestion(game, true);
  }, 700);
}

/* ---------- Was Host und Spieler zu sehen bekommen ---------- */

function hostView(game) {
  const q = game.questions[game.qIndex];
  const inQuestion = q && ['intro', 'answering', 'reveal'].includes(game.phase);
  const reveal = game.phase === 'reveal';
  const players = [...game.players.values()];
  const v = {
    role: 'host',
    now: Date.now(),
    pin: game.pin,
    phase: game.phase,
    locked: game.locked,
    settings: game.settings,
    quiz: { title: QUIZ.title, subtitle: QUIZ.subtitle, total: game.questions.length },
    qIndex: game.qIndex,
    phaseStart: game.phaseStart,
    phaseEnd: game.phaseEnd,
    publicUrl: tunnel.url,
    players: players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, online: isOnline(p) })),
    answered: game.answers.size,
    online: players.filter(isOnline).length,
  };
  if (inQuestion) {
    v.question = {
      text: q.text,
      image: q.image,
      type: q.type,
      answers: q.answers,
      styles: q.styles,
      time: q.time,
      double: q.double,
      correct: reveal ? q.correct : null,
      trick: game.phase === 'answering' || reveal ? game.trick : null,
      info: reveal ? q.info : '',
      clip: q.type === 'audio' && clips().has(q.clipId)
        ? `/api/clip?pin=${encodeURIComponent(game.pin)}&token=${encodeURIComponent(game.hostToken)}&q=${q.clipId}`
        : null,
    };
  }
  if (reveal) v.stats = game.stats;
  if (game.phase === 'scoreboard') {
    v.scoreboard = ranking(game).slice(0, 5).map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: p.score,
      prevScore: p.prevScore,
      rank: p.rank,
      prevRank: p.prevRank,
      streak: p.streak,
    }));
  }
  if (game.phase === 'podium') {
    v.ranking = ranking(game).map((p) => ({
      id: p.id, name: p.name, avatar: p.avatar, score: p.score, rank: p.rank, correct: p.correct,
    }));
  }
  return v;
}

function playerView(game, p) {
  const q = game.questions[game.qIndex];
  const v = {
    role: 'player',
    now: Date.now(),
    pin: game.pin,
    phase: game.phase,
    qIndex: game.qIndex,
    total: game.questions.length,
    phaseStart: game.phaseStart,
    phaseEnd: game.phaseEnd,
    me: { id: p.id, name: p.name, avatar: p.avatar, score: p.score, rank: p.rank, streak: p.streak },
    players: game.players.size,
  };
  if (q && ['intro', 'answering', 'reveal'].includes(game.phase)) {
    const show = game.settings.showOnDevices;
    const a = game.answers.get(p.id);
    v.question = {
      type: q.type,
      count: q.answers.length,
      styles: q.styles,
      time: q.time,
      double: q.double,
      text: show ? q.text : null,
      answers: show ? q.answers : null,
    };
    v.answered = !!a;
    v.choice = a ? a.choice : null;
  }
  if ((game.phase === 'reveal' || game.phase === 'scoreboard') && p.last && p.last.q === game.qIndex) {
    v.result = { ...p.last, solution: q.correct.map((i) => ({ style: q.styles[i], text: q.answers[i] })) };
  }
  if (game.phase === 'podium') {
    v.final = { rank: p.rank, of: game.players.size, score: p.score, correct: p.correct, total: game.questions.length };
  }
  return v;
}

/* ---------- Echtzeit: Server-Sent Events ---------- */

function sse(res, event, data) {
  if (!res.writableEnded) res.write(`event: ${event}\ndata: ${data}\n\n`);
}

function sendHosts(game) {
  if (!game.hosts.size) return;
  const data = JSON.stringify(hostView(game));
  for (const res of game.hosts) sse(res, 'state', data);
}

function sendPlayer(game, p) {
  if (!p.conns.size) return;
  const data = JSON.stringify(playerView(game, p));
  for (const res of p.conns) sse(res, 'state', data);
}

function broadcast(game) {
  sendHosts(game);
  for (const p of game.players.values()) sendPlayer(game, p);
}

function openStream(req, res, url) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 2000\n\n');
  req.socket.setNoDelay(true);

  const game = games.get(url.searchParams.get('pin') || '');
  const fail = (reason) => {
    sse(res, 'gone', JSON.stringify({ reason }));
    res.end();
  };
  if (!game) return fail('Dieses Spiel gibt es nicht mehr.');

  let set;
  let player = null;
  if (url.searchParams.get('role') === 'host') {
    if (!sameSecret(url.searchParams.get('token'), game.hostToken)) return fail('Kein Zugriff auf dieses Spiel.');
    set = game.hosts;
  } else {
    player = game.players.get(url.searchParams.get('id') || '');
    if (!player || !sameSecret(url.searchParams.get('token'), player.token)) {
      return fail('Du bist nicht mehr in diesem Spiel.');
    }
    set = player.conns;
  }

  set.add(res);
  game.touched = Date.now();
  if (player) {
    sendPlayer(game, player);
    if (player.conns.size === 1) sendHosts(game);
  } else {
    sse(res, 'state', JSON.stringify(hostView(game)));
  }

  // Lebenszeichen: hält Proxys/Tunnel offen und lässt Tablets abgerissene Verbindungen erkennen
  const ping = setInterval(() => sse(res, 'ping', `{"now":${Date.now()}}`), 15000);
  const done = () => {
    clearInterval(ping);
    if (!set.delete(res)) return;
    if (player && player.conns.size === 0 && game.players.has(player.id)) {
      sendHosts(game);
      allAnswered(game);
    }
  };
  req.on('close', done);
  res.on('close', done);
  return undefined;
}

/* ------------------------------------------------------------------ */
/*  HTTP                                                               */
/* ------------------------------------------------------------------ */

const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; " +
    "base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 32 * 1024) {
        reject(Object.assign(new Error('Anfrage zu groß.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(body && typeof body === 'object' ? body : {});
      } catch {
        reject(Object.assign(new Error('Ungültige Anfrage.'), { status: 400 }));
      }
      return undefined;
    });
    req.on('error', reject);
  });
}

function lanAddresses() {
  const list = [];
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    for (const a of addrs || []) {
      if ((a.family === 'IPv4' || a.family === 4) && !a.internal) list.push({ name, address: a.address });
    }
  }
  const score = ({ name, address }) => {
    let s = 0;
    if (/^192\.168\./.test(address)) s += 3;
    else if (/^10\./.test(address)) s += 2;
    else if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) s += 1;
    if (/^169\.254\./.test(address)) s -= 20;
    if (/vethernet|virtual|vmware|vbox|docker|wsl|hyper-v|loopback|tailscale|zerotier|hamachi|bluetooth/i.test(name)) s -= 10;
    return s;
  };
  return list.filter((a) => score(a) > -10).sort((a, b) => score(b) - score(a));
}

function info(req) {
  // LAN-Adressen nur verraten, wenn die Seite lokal (nicht über den öffentlichen Link) aufgerufen wird
  const local = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|\d+\.\d+\.\d+\.\d+)(:\d+)?$/i.test(req.headers.host || '');
  return {
    quiz: { title: QUIZ.title, subtitle: QUIZ.subtitle, total: QUIZ.questions.length, minutes: QUIZ.minutes },
    lan: local ? lanAddresses().map((a) => `http://${a.address}:${PORT}`) : [],
    publicUrl: tunnel.url,
    online: ONLINE,
    port: PORT, // für den Wechsel auf die schnelle Host-Seite (http://localhost:PORT/host)
    music: (() => {
      const list = listMusic();
      if (!list.length) return null;
      return {
        name: list[0].name,
        id: list.map((m) => m.id).join('|'),
        tracks: list.map((m) => ({ name: m.name, id: m.id })),
      };
    })(),
  };
}

/* ---------- Eigene Hintergrundmusik ---------- */
// Alle Audiodateien im Ordner "musik" (z. B. gekaufte MP3s) laufen als Playlist nacheinander –
// in der Lobby und während des ganzen Quiz. Ausgeliefert werden sie nur an die Host-Seite
// eines laufenden Spiels (Host-Schlüssel nötig) – über den öffentlichen Link kann sie sonst
// niemand abrufen.
const MUSIC_DIR = path.join(__dirname, 'musik');
const AUDIO_TYPES = {
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg', '.flac': 'audio/flac',
};

function listMusic() {
  let names = [];
  try { names = fs.readdirSync(MUSIC_DIR); } catch { return []; }
  const out = [];
  for (const n of names.sort((a, b) => a.localeCompare(b, 'de', { numeric: true }))) {
    const type = AUDIO_TYPES[path.extname(n).toLowerCase()];
    if (!type) continue;
    const file = path.join(MUSIC_DIR, n);
    try {
      const st = fs.statSync(file);
      if (st.isFile() && st.size > 0 && st.size <= 80 * 1024 * 1024) {
        out.push({ file, type, size: st.size, name: path.basename(n, path.extname(n)), id: `${st.size}-${Math.round(st.mtimeMs)}` });
      }
    } catch { /* nächste Datei */ }
  }
  return out;
}

function findMusic() {
  return listMusic()[0] || null;
}

function serveClip(res, url) {
  const game = games.get(String(url.searchParams.get('pin') || ''));
  if (!game || !sameSecret(url.searchParams.get('token'), game.hostToken)) {
    return json(res, 404, { error: 'Kein Clip gefunden.' });
  }
  const q = game.questions[Number(url.searchParams.get('q'))];
  const clip = q && q.type === 'audio' ? clips().get(q.clipId) : null;
  if (!clip) return json(res, 404, { error: 'Kein Clip gefunden.' });
  res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': clip.length, 'Cache-Control': 'private, no-store', ...SECURITY });
  res.end(clip);
  return undefined;
}

/* ---------- Rückwärts-Clips für Hörfragen ---------- */
// Für Fragen mit type: 'audio' wird der Ausschnitt (clip/start/duration aus quiz.js) aus der
// WAV-Datei im Ordner "musik" geschnitten und rückwärts gedreht – einmalig beim ersten Bedarf.
let CLIPS = null;
function clips() {
  if (CLIPS) return CLIPS;
  CLIPS = new Map();
  for (const q of QUIZ.questions) {
    if (q.type !== 'audio' || !q.clip || q.clipId < 0) continue;
    try {
      const want = q.clip.file.toLowerCase();
      const m = listMusic().find((x) => x.name.toLowerCase() === want || path.basename(x.file).toLowerCase() === want);
      if (!m) throw new Error(`Datei "${q.clip.file}" nicht im Ordner musik gefunden`);
      CLIPS.set(q.clipId, reverseWav(fs.readFileSync(m.file), q.clip.start, q.clip.duration));
    } catch (e) {
      console.warn(`Hörfrage (${q.clipId + 1}): Rückwärts-Clip nicht möglich – ${e.message}`);
    }
  }
  return CLIPS;
}

function reverseWav(buf, startSec, durSec) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error('keine WAV-Datei');
  let p = 12;
  let fmt = null;
  let dataOff = -1;
  let dataLen = 0;
  while (p + 8 <= buf.length) {
    const id = buf.toString('ascii', p, p + 4);
    const len = buf.readUInt32LE(p + 4);
    if (id === 'fmt ') {
      fmt = { format: buf.readUInt16LE(p + 8), channels: buf.readUInt16LE(p + 10), rate: buf.readUInt32LE(p + 12), blockAlign: buf.readUInt16LE(p + 20), bits: buf.readUInt16LE(p + 22) };
    } else if (id === 'data') {
      dataOff = p + 8;
      dataLen = Math.min(len, buf.length - dataOff);
      break;
    }
    p += 8 + len + (len % 2);
  }
  if (!fmt || dataOff < 0) throw new Error('WAV-Aufbau unbekannt');
  if (fmt.format !== 1 || fmt.bits !== 16) throw new Error('nur 16-Bit-PCM-WAV wird unterstützt');
  const { blockAlign, rate } = fmt;
  const frames = Math.floor(dataLen / blockAlign);
  const from = Math.min(frames, Math.floor(startSec * rate));
  const count = Math.max(1, Math.min(frames - from, Math.floor(durSec * rate)));
  const data = Buffer.alloc(count * blockAlign);
  for (let i = 0; i < count; i++) {
    const src = dataOff + (from + count - 1 - i) * blockAlign;
    buf.copy(data, i * blockAlign, src, src + blockAlign);
  }
  const out = Buffer.alloc(44 + data.length);
  out.write('RIFF', 0, 'ascii');
  out.writeUInt32LE(36 + data.length, 4);
  out.write('WAVE', 8, 'ascii');
  out.write('fmt ', 12, 'ascii');
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(fmt.channels, 22);
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * blockAlign, 28);
  out.writeUInt16LE(blockAlign, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36, 'ascii');
  out.writeUInt32LE(data.length, 40);
  data.copy(out, 44);
  return out;
}

function serveMusic(res, url) {
  const game = games.get(String(url.searchParams.get('pin') || ''));
  const list = listMusic();
  const idx = Math.max(0, Math.min(list.length - 1, Number(url.searchParams.get('i')) || 0));
  const m = list[idx];
  if (!game || !sameSecret(url.searchParams.get('token'), game.hostToken) || !m) {
    return json(res, 404, { error: 'Keine Musik gefunden.' });
  }
  res.writeHead(200, { 'Content-Type': m.type, 'Content-Length': m.size, 'Cache-Control': 'private, no-store', ...SECURITY });
  const stream = fs.createReadStream(m.file);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
  return undefined;
}

async function api(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/stream') return openStream(req, res, url);
  if (req.method === 'GET' && url.pathname === '/api/info') return json(res, 200, info(req));
  if (req.method === 'GET' && url.pathname === '/api/ping') return json(res, 200, { ok: true, app: 'quizmas' });
  if (req.method === 'GET' && url.pathname === '/api/music') return serveMusic(res, url);
  if (req.method === 'GET' && url.pathname === '/api/clip') return serveClip(res, url);
  if (req.method !== 'POST') return json(res, 405, { error: 'Methode nicht erlaubt.' });

  const body = await readBody(req);
  switch (url.pathname) {
    case '/api/host/create': {
      sweep();
      if (games.size >= CFG.maxGames) {
        return json(res, 503, { error: 'Gerade laufen zu viele Spiele. Bitte versuche es gleich noch einmal.' });
      }
      const game = createGame(body.settings);
      log(`Neues Spiel – PIN ${game.pin}`);
      return json(res, 200, { pin: game.pin, token: game.hostToken });
    }

    case '/api/host/action': {
      const game = games.get(String(body.pin || ''));
      if (!game || !sameSecret(body.token, game.hostToken)) {
        return json(res, 404, { error: 'Dieses Spiel gibt es nicht mehr.', code: 'gone' });
      }
      game.touched = Date.now();
      switch (body.action) {
        case 'next': next(game, body.from, body.q); break;
        case 'kick': {
          const p = game.players.get(String(body.id || ''));
          if (p) {
            removePlayer(game, p, true);
            log(`[${game.pin}] ${p.name} wurde entfernt`);
          }
          break;
        }
        case 'lock': game.locked = body.value === true; sendHosts(game); break;
        case 'settings':
          if (game.phase === 'lobby') {
            game.settings = cleanSettings({ ...game.settings, ...(body.value || {}) });
            sendHosts(game);
          }
          break;
        case 'restart': restart(game); break;
        case 'finish':
          // Quiz vorzeitig beenden: restliche Fragen überspringen, direkt zur Siegerehrung
          if (game.phase === 'reveal' || game.phase === 'scoreboard') {
            game.questions = game.questions.slice(0, game.qIndex + 1); // "x von y richtig" zählt nur gespielte Fragen
            showPodium(game);
          }
          break;
        case 'end': endGame(game, 'Der Host hat das Spiel beendet.'); break;
        default: return json(res, 400, { error: 'Unbekannte Aktion.' });
      }
      return json(res, 200, { ok: true });
    }

    case '/api/join/check': {
      const r = joinable(games.get(String(body.pin || '').trim()));
      return r.error ? json(res, r.status, r) : json(res, 200, { ok: true });
    }

    case '/api/join': {
      const game = games.get(String(body.pin || '').trim());
      const r = joinable(game);
      if (r.error) return json(res, r.status, r);
      const name = cleanName(body.name);
      if (!name) return json(res, 400, { error: 'Bitte gib einen Spitznamen ein.' });
      const key = name.toLocaleLowerCase('de');
      for (const p of game.players.values()) {
        if (p.name.toLocaleLowerCase('de') === key) {
          return json(res, 409, { error: 'Diesen Namen gibt es schon – nimm einen anderen.' });
        }
      }
      if (game.players.size >= CFG.maxPlayers) return json(res, 403, { error: 'Das Spiel ist leider voll.' });
      const p = addPlayer(game, name, body.avatar);
      log(`[${game.pin}] ${name} ist beigetreten`);
      return json(res, 200, { id: p.id, token: p.token, name: p.name, avatar: p.avatar, pin: game.pin });
    }

    case '/api/answer':
    case '/api/avatar':
    case '/api/leave': {
      const game = games.get(String(body.pin || ''));
      const p = game && game.players.get(String(body.id || ''));
      if (!p || !sameSecret(body.token, p.token)) {
        return json(res, 404, { error: 'Du bist nicht mehr in diesem Spiel.', code: 'gone' });
      }
      if (url.pathname === '/api/answer') {
        const r = submitAnswer(game, p, Number(body.q), Number(body.choice));
        return r.error ? json(res, r.status, r) : json(res, 200, r);
      }
      if (url.pathname === '/api/avatar') {
        p.avatar = clampAvatar(body.avatar);
        sendHosts(game);
        sendPlayer(game, p);
        return json(res, 200, { ok: true });
      }
      removePlayer(game, p, false);
      log(`[${game.pin}] ${p.name} hat das Spiel verlassen`);
      return json(res, 200, { ok: true });
    }

    default:
      return json(res, 404, { error: 'Nicht gefunden.' });
  }
}

/* ---------- Statische Dateien ---------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};
const PAGES = { '/': 'index.html', '/host': 'host.html', '/host/': 'host.html' };
const fileCache = new Map();

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY });
  res.end('Nicht gefunden');
}

function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, SECURITY);
    res.end();
    return;
  }
  let rel = PAGES[url.pathname];
  if (!rel) {
    try { rel = decodeURIComponent(url.pathname); } catch { rel = ''; }
  }
  const file = path.join(PUBLIC_DIR, path.normalize('/' + rel).replace(/^[/\\]+/, ''));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return notFound(res);

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return notFound(res);
    let entry = fileCache.get(file);
    if (!entry || entry.mtime !== st.mtimeMs) {
      const raw = fs.readFileSync(file);
      const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
      entry = { mtime: st.mtimeMs, raw, type, gz: /text|javascript|json|svg/.test(type) ? zlib.gzipSync(raw) : null };
      fileCache.set(file, entry);
    }
    const gzip = entry.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    const data = gzip ? entry.gz : entry.raw;
    res.writeHead(200, {
      'Content-Type': entry.type,
      'Content-Length': data.length,
      'Cache-Control': 'no-cache',
      ...(gzip ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}),
      ...SECURITY,
    });
    res.end(req.method === 'HEAD' ? undefined : data);
    return undefined;
  });
  return undefined;
}

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    api(req, res, url).catch((err) => {
      if (!err.status) console.error(err);
      if (!res.headersSent) json(res, err.status || 500, { error: err.status ? err.message : 'Interner Fehler.' });
    });
    return;
  }
  serveStatic(req, res, url);
});

/* ------------------------------------------------------------------ */
/*  Öffentlicher Link (Tunnel)                                         */
/* ------------------------------------------------------------------ */

const tunnel = { url: null, proc: null, tries: 0 };
let shuttingDown = false;
let healthTimer = null;
let healthFails = 0;

function stopHealth() {
  if (healthTimer) clearInterval(healthTimer);
  healthTimer = null;
  healthFails = 0;
}

// Prüft alle 15 s, ob der öffentliche Link noch zu uns führt. localhost.run trennt Tunnel
// manchmal still (die ssh-Verbindung bleibt offen, der Link ist aber tot) – dann wird der
// Tunnel neu gestartet und die Host-Seite bekommt automatisch einen neuen Link samt QR-Code.
function startHealth(proc, url) {
  stopHealth();
  const check = async () => {
    if (tunnel.proc !== proc || tunnel.url !== url) return;
    let ok = false;
    try {
      const res = await fetch(`${url}/api/ping`, { signal: AbortSignal.timeout(8000), headers: { 'cache-control': 'no-cache' } });
      ok = res.ok && (await res.text()).includes('quizmas');
    } catch { ok = false; }
    if (tunnel.proc !== proc || tunnel.url !== url) return;
    if (ok) { healthFails = 0; return; }
    if (++healthFails >= 2) {
      log('Öffentlicher Link antwortet nicht mehr – Tunnel wird neu gestartet …');
      stopHealth();
      try { proc.kill(); } catch { /* egal */ }
    }
  };
  healthTimer = setInterval(check, 15000);
  healthTimer.unref();
}

function startTunnel() {
  // localhost.run: kostenlos, ohne Konto, braucht nur ssh (in Windows 10/11 eingebaut).
  // Bewusst NICHT Cloudflares Schnell-Tunnel (trycloudflare): Die unterstützen laut Cloudflare
  // keine Server-Sent Events – genau darüber laufen alle Live-Updates des Quiz.
  // Eigene known_hosts-Datei (die persönliche ~/.ssh bleibt unberührt) und keine eigenen
  // SSH-Schlüssel an den Dienst schicken – der Tunnel braucht kein Konto.
  const cmd = 'ssh';
  const args = ['-T', '-o', 'StrictHostKeyChecking=accept-new',
    '-o', `UserKnownHostsFile="${path.join(os.tmpdir(), 'quizmas_known_hosts').replace(/\\/g, '/')}"`,
    '-o', 'PubkeyAuthentication=no', '-o', 'ServerAliveInterval=20',
    '-o', 'ServerAliveCountMax=3', '-o', 'ExitOnForwardFailure=yes',
    '-R', `80:localhost:${PORT}`, 'nokey@localhost.run'];
  const pattern = /https:\/\/[a-z0-9.-]+\.lhr\.life/gi;

  log('Öffentlicher Link wird über localhost.run erstellt …');
  let proc;
  try {
    proc = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  } catch (err) {
    log('Tunnel konnte nicht gestartet werden:', err.message);
    return;
  }
  tunnel.proc = proc;
  // Jedes Datenpaket samt kurzem Rest des vorigen durchsuchen: Ein Link kann auf zwei Pakete
  // verteilt ankommen. Erst NACH der Suche kürzen – localhost.run schickt direkt hinter dem
  // Link einen ~10 KB großen QR-Code, ein vorher gekürzter Puffer verlöre den Link.
  // Der zuletzt genannte Link gilt (der Dienst kann ihn während der Laufzeit wechseln).
  const watch = (stream) => {
    let tail = '';
    stream.on('data', (chunk) => {
      const text = tail + chunk;
      const found = text.match(pattern);
      if (found) onUrl(found[found.length - 1]);
      tail = text.slice(-200);
    });
  };
  const slow = setTimeout(() => {
    if (!tunnel.url && tunnel.proc === proc) log('Noch kein öffentlicher Link – Internetverbindung prüfen. Neuer Versuch läuft automatisch.');
  }, 30000);
  slow.unref();
  const onUrl = (url) => {
    if (url !== tunnel.url) {
      tunnel.url = url;
      tunnel.tries = 0;
      console.log(`\n  🌍  Öffentlicher Link:  ${tunnel.url}\n      Host-Seite:          ${tunnel.url}/host\n`);
      for (const g of games.values()) sendHosts(g);
    }
    if (url === tunnel.url) startHealth(proc, url);
  };
  watch(proc.stdout);
  watch(proc.stderr);
  proc.on('error', (err) => log('Tunnel-Fehler:', err.message));
  proc.on('exit', () => {
    tunnel.proc = null;
    stopHealth();
    if (tunnel.url) {
      tunnel.url = null;
      for (const g of games.values()) sendHosts(g);
    }
    if (shuttingDown) return;
    const wait = Math.min(30000, 3000 * ++tunnel.tries);
    log(`Tunnel getrennt – neuer Versuch in ${Math.round(wait / 1000)} s …`);
    setTimeout(startTunnel, wait);
  });
}

/* ------------------------------------------------------------------ */
/*  Aufräumen & Start                                                  */
/* ------------------------------------------------------------------ */

function sweep() {
  const now = Date.now();
  for (const game of games.values()) {
    const active = game.hosts.size > 0 || [...game.players.values()].some((p) => p.conns.size > 0);
    const idle = now - game.touched;
    if ((!active && idle > 45 * 60e3) || idle > 8 * 3600e3) endGame(game, 'Das Spiel wurde wegen Inaktivität beendet.');
  }
}
setInterval(sweep, 60e3).unref();

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  if (tunnel.proc) tunnel.proc.kill();
  stopHealth();
  for (const game of games.values()) endGame(game, 'Der Server wurde beendet.');
  server.close();
  setTimeout(() => process.exit(0), 300).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n  Port ${PORT} ist schon belegt – läuft Quizmas vielleicht schon?\n`);
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, () => {
  const lan = lanAddresses()[0];
  console.log('\n  🎄  Quizmas läuft!\n');
  console.log(`      Host-Seite (dieser PC):   http://localhost:${PORT}/host`);
  if (lan) console.log(`      Mitspieler im WLAN:       http://${lan.address}:${PORT}`);
  console.log(`\n      ${QUIZ.questions.length} Fragen geladen: „${QUIZ.title}“`);
  console.log('      Beenden mit Strg+C\n');
  if (ONLINE) startTunnel();
});
