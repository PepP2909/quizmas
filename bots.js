#!/usr/bin/env node
/*
 * Quizmas – Test-Bots
 * Lässt ein paar Bots einem Spiel beitreten, die zufällig (und unterschiedlich schnell) antworten.
 *
 *   node bots.js <GAME-PIN> [Anzahl=8] [Server=http://localhost:3000]
 */
'use strict';

const [pin, countArg, serverArg] = process.argv.slice(2);
const COUNT = Math.max(1, Math.min(60, Number(countArg) || 8));
const SERVER = (serverArg || process.env.QUIZMAS_URL || 'http://localhost:3000').replace(/\/$/, '');

if (!/^\d{6}$/.test(String(pin || ''))) {
  console.log('\n  Aufruf: node bots.js <GAME-PIN> [Anzahl=8] [Server=http://localhost:3000]\n');
  process.exit(1);
}

const NAMES = [
  'Bot Rudi', 'Bot Frosty', 'Bot Zimtstern', 'Bot Elfe', 'Bot Wichtel', 'Bot Lebkuchen', 'Bot Stollen',
  'Bot Glöckchen', 'Bot Bratapfel', 'Bot Lametta', 'Bot Plätzchen', 'Bot Mistel', 'Bot Kerze', 'Bot Schlitten',
  'Bot Nussknacker', 'Bot Punsch', 'Bot Eiszapfen', 'Bot Marzipan', 'Bot Engel', 'Bot Tanne',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function post(path, body) {
  const res = await fetch(SERVER + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

async function runBot(i) {
  const name = NAMES[i % NAMES.length] + (i >= NAMES.length ? ` ${Math.floor(i / NAMES.length) + 1}` : '');
  const me = await post('/api/join', { pin, name: name.slice(0, 15), avatar: i % 16 });
  const skill = 0.25 + Math.random() * 0.6; // wie schnell der Bot ist
  console.log(`  ${me.name} ist beigetreten`);
  const url = `${SERVER}/api/stream?role=player&pin=${pin}&id=${me.id}&token=${me.token}`;
  const res = await fetch(url, { headers: { Accept: 'text/event-stream' } });
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let answeredQ = -1;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let cut;
    while ((cut = buf.indexOf('\n\n')) >= 0) {
      const block = buf.slice(0, cut);
      buf = buf.slice(cut + 2);
      const event = (block.match(/^event: (.*)$/m) || [])[1];
      const data = (block.match(/^data: (.*)$/m) || [])[1];
      if (event === 'gone' || event === 'kicked') {
        console.log(`  ${me.name}: ${event === 'kicked' ? 'wurde entfernt' : 'Spiel beendet'}`);
        return;
      }
      if (event !== 'state' || !data) continue;
      const s = JSON.parse(data);
      if (s.phase === 'answering' && !s.answered && answeredQ !== s.qIndex) {
        answeredQ = s.qIndex;
        if (Math.random() < 0.08) continue; // manchmal gar nicht antworten
        const q = s.qIndex;
        const wait = (s.question.time * 1000) * (0.08 + (1 - skill) * 0.6 * Math.random());
        const choice = Math.floor(Math.random() * s.question.count);
        sleep(wait).then(() => post('/api/answer', { pin, id: me.id, token: me.token, q, choice })).catch(() => {});
      }
    }
  }
}

(async () => {
  console.log(`\n  ${COUNT} Bots treten Spiel ${pin} auf ${SERVER} bei …\n`);
  const bots = [];
  for (let i = 0; i < COUNT; i++) {
    bots.push(runBot(i).catch((e) => console.log(`  Bot ${i + 1}: ${e.message}`)));
    await sleep(250 + Math.random() * 400);
  }
  await Promise.all(bots);
  console.log('\n  Alle Bots sind fertig.\n');
})();
