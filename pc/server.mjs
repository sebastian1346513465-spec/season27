// Runs only on this PC: serves the app, keeps a backup, sends reminders, talks to the local AI.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import readline from 'node:readline'; import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import * as C from '../app/js/core.js';
const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.resolve(HERE, '../app'), DATA = process.env.S27_DATA || path.join(HERE, 'data');
const PORT = +(process.env.S27_PORT || 4827), HOSTS = [`127.0.0.1:${PORT}`, `localhost:${PORT}`], NTFY = process.env.S27_NTFY || 'https://ntfy.sh', OLLAMA = 'http://127.0.0.1:11434', QUIET = !!process.env.S27_QUIET;
fs.mkdirSync(DATA, { recursive: true });
const load = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { return d; } };
const store = (f, v) => { const p = path.join(DATA, f); fs.writeFileSync(p + '.tmp', JSON.stringify(v)); fs.renameSync(p + '.tmp', p); };
let state = load('state.json', { events: [], settings: null }), sent = load('sent.json', {}), usage = load('usage.json', {}), ntfyNote = '';

/* ---------- local AI ---------- */
const COACH = `You are the coach inside Season 27, a habit game for a teenager who wants a strict routine, healthy weight gain and less screen time. Talk like a calm older sibling: 1 to 3 short sentences, plain words, one concrete next step. No emoji.
Never rate anyone's looks. Never suggest dieting, fasting, skipping meals, supplements beyond food, medicine doses or training through pain. Never discuss sexual content; if it comes up, tell them to press "I'm tempted". For health worries say to ask a parent or doctor. If they sound unsafe, tell them to talk to a trusted adult now or call or text 988.
Choose the one action that fits best, or none.`;
const chatSchema = { type: 'object', properties: { reply: { type: 'string' }, action: { type: 'string', enum: ['none', 'walk', 'workout', 'clean', 'focus', 'water', 'food', 'breathe', 'journal'] } }, required: ['reply', 'action'] };
const lvl = { type: 'string', enum: ['clear', 'a little', 'a lot'] }, zones = ['breakouts', 'dryness', 'puffiness', 'tired_eyes', 'lips', 'teeth'];
const faceSchema = { type: 'object', properties: { main_subject: { type: 'string', enum: ['human face', 'object', 'animal', 'cartoon', 'scenery', 'too dark or blurry'] }, ...Object.fromEntries(zones.map(z => [z, lvl])) }, required: ['main_subject', ...zones] };
const FACE = `Look at this photo for a skincare checklist. First say what main_subject is. Only say "human face" if you can see a real person's eyes, nose and mouth clearly. Then, for each item say "clear", "a little" or "a lot", based only on what is visible: breakouts (red spots), dryness (flaky skin), puffiness (swollen cheeks or eyelids), tired_eyes (dark under-eyes), lips (cracked lips), teeth (visible stains; "clear" if teeth are hidden). When unsure say "clear". Do not judge attractiveness.`;
async function ollama(model, messages, format, ms) {
  const r = await fetch(`${OLLAMA}/api/chat`, { method: 'POST', signal: AbortSignal.timeout(ms), body: JSON.stringify({ model, messages, format, stream: false, keep_alive: '5m', options: { temperature: format === chatSchema ? .6 : 0, num_ctx: 4096, num_predict: 300 } }) });
  if (!r.ok) throw new Error('The AI on this PC did not answer.');
  const text = (await r.json()).message.content; return format ? JSON.parse(text) : text;
}
let models = [], modelsAt = 0;
async function getModels() {
  if (Date.now() - modelsAt < 45e3) return models;
  modelsAt = Date.now();
  try { models = (await (await fetch(`${OLLAMA}/api/tags`, { signal: AbortSignal.timeout(1500) })).json()).models.map(m => ({ name: m.name, vision: (m.capabilities || []).includes('vision') })); } catch { models = []; }
  return models;
}
let busy = false;
const oneAtATime = async fn => { if (busy) throw new Error('The AI is still working on the last one.'); busy = true; try { return await fn(); } finally { busy = false; } };
const api = {
  'GET /api/state': () => state,
  'GET /api/status': async () => ({ ai: (await getModels()).length > 0, usage: usageNow(), ntfy: ntfyNote }),
  'POST /api/state': b => {
    if (!Array.isArray(b.events) || !Array.isArray(b.settings?.schedule)) throw new Error('Bad save.');
    state = { events: C.merge(state.events, b.events), settings: (b.settings.rev || 0) >= (state.settings?.rev || 0) ? b.settings : state.settings };
    store('state.json', state); watch(); setTimeout(plan, 1500); return { ok: true };
  },
  'POST /api/coach': b => oneAtATime(async () => {
    const m = (await getModels()).find(x => !x.vision) || models[0]; if (!m) throw new Error('No local AI found. Start Ollama.');
    const msgs = (b.messages || []).slice(-8).map(x => ({ role: x.role === 'user' ? 'user' : 'assistant', content: String(x.content).slice(0, 1200) }));
    const u = usageNow(), facts = { ...b.facts, ...(u ? { pc_minutes_today: u.active, minutes_at_pc_without_a_break: u.streak, minutes_with_music_or_video: u.media } : {}) };
    const r = await ollama(m.name, [{ role: 'system', content: `${COACH}\nToday so far: ${JSON.stringify(facts).slice(0, 1200)}` }, ...msgs], chatSchema, 120e3);
    return { reply: String(r.reply).slice(0, 900), action: r.action };
  }),
  'POST /api/face': b => oneAtATime(async () => {
    const m = (await getModels()).find(x => x.vision); if (!m) throw new Error('No photo-reading AI found on this PC.');
    if (typeof b.image !== 'string' || b.image.length > 4e6) throw new Error('That photo is too big.');
    // Small models claim a face too easily inside a form, so ask a plain yes or no first.
    const seen = await ollama(m.name, [{ role: 'user', content: 'Is a real human face clearly visible in this photo? Answer yes or no, then say what you see.', images: [b.image] }], undefined, 90e3);
    if (!/^\W*yes\b/i.test(seen)) return { clear_photo: false, zones: {} };
    const r = await ollama(m.name, [{ role: 'user', content: FACE, images: [b.image] }], faceSchema, 150e3);
    return { clear_photo: r.main_subject === 'human face', zones: Object.fromEntries(zones.map(z => [z, Math.max(0, lvl.enum.indexOf(r[z]))])) };
  }),
  'POST /api/ntfy-test': async b => { if (!/^s27-[a-z0-9]{14}$/.test(b.topic)) throw new Error('Bad topic.'); await publish({ topic: b.topic, title: 'Season 27 is connected', message: 'Your reminders will show up here.' }); return { ok: true }; },
};

/* ---------- web server ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
http.createServer(async (q, s) => {
  const json = (c, o) => { s.writeHead(c, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); s.end(JSON.stringify(o)); };
  // Other websites must not be able to read or change anything here.
  if (!HOSTS.includes(q.headers.host) || (q.headers.origin && !HOSTS.some(h => q.headers.origin === `http://${h}`))) return json(403, { error: 'Not allowed.' });
  const url = new URL(q.url, 'http://x'), fn = api[`${q.method} ${url.pathname}`];
  if (url.pathname.startsWith('/api/')) {
    if (!fn) return json(404, { error: 'Not found.' });
    try {
      let body;
      if (q.method === 'POST') { if (q.headers['x-s27'] !== '1') return json(403, { error: 'Not allowed.' }); const parts = []; let n = 0; for await (const c of q) { n += c.length; if (n > 30e6) return json(413, { error: 'Too big.' }); parts.push(c); } body = JSON.parse(Buffer.concat(parts).toString('utf8')); }
      json(200, await fn(body));
    } catch (e) { json(500, { error: e.name === 'TimeoutError' ? 'The AI took too long.' : e.message }); }
    return;
  }
  let file; try { file = path.resolve(APP, '.' + decodeURIComponent(url.pathname)); } catch { return json(400, { error: 'Bad address.' }); }
  if (file === APP) file = path.join(APP, 'index.html');
  if (!file.startsWith(APP + path.sep)) return json(404, { error: 'Not found.' });
  fs.readFile(file, (e, d) => { if (e) return json(404, { error: 'Not found.' }); s.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }); s.end(d); });
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? 'Season 27 is already running.' : e.message); process.exit(1); }).listen(PORT, '127.0.0.1', () => console.log(`Season 27 on http://127.0.0.1:${PORT}`));

/* ---------- PC notifications ---------- */
const PS = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File'];
function toast(title, body) { if (QUIET) return console.log('toast:', title, '|', body); spawn('powershell.exe', [...PS, path.join(HERE, 'toast.ps1')], { windowsHide: true, stdio: 'ignore', env: { ...process.env, S27_TITLE: title, S27_BODY: body, S27_URL: `http://127.0.0.1:${PORT}/` } }).on('error', () => {}); }
let last = Date.now();
setInterval(() => {
  const now = Date.now(), from = Math.max(last, now - 20 * 60e3); last = now;
  if (!state.settings) return;
  for (const r of C.reminders(state, C.dayKey(now), from)) if (r.at <= now) toast(r.title, r.body);
}, 15e3);

/* ---------- phone notifications through ntfy ---------- */
async function publish(m) { const r = await fetch(NTFY, { method: 'POST', signal: AbortSignal.timeout(15e3), body: JSON.stringify(m) }); if (!r.ok) throw new Error(r.status === 429 ? 'ntfy says to slow down. Reminders will catch up soon.' : `ntfy answered ${r.status}.`); }
let planning = false;
async function plan() {
  if (planning) return; planning = true;
  try {
    const now = Date.now(), topic = state.settings?.topic, want = new Map();
    if (topic) for (let i = 0; i < 4; i++) for (const r of C.reminders(state, C.addDays(C.dayKey(now), i), now)) if (r.at > now + 60e3 && r.at < now + 71 * 3600e3) { const sig = `${r.at}|${r.title}|${r.body}`; want.set(`${r.id}-${createHash('sha256').update(sig).digest('hex').slice(0, 6)}`, r); }
    for (const [id, s] of Object.entries(sent)) if (s.at < now) delete sent[id];
    let budget = 8; // ntfy allows about 12 requests a minute
    for (const [id, s] of Object.entries(sent)) if ((!want.has(id) || s.topic !== topic) && budget-- > 0) { const r = await fetch(`${NTFY}/${s.topic}/${id}`, { method: 'DELETE', signal: AbortSignal.timeout(15e3) }); if (r.ok || r.status === 404) delete sent[id]; }
    for (const [id, r] of [...want].sort((a, b) => a[1].at - b[1].at)) {
      if (sent[id] || budget-- <= 0) continue;
      await publish({ topic, title: r.title, message: r.body, delay: String(Math.floor(r.at / 1000)), sequence_id: id, click: 'https://sebastian1346513465-spec.github.io/season27/' });
      sent[id] = { at: r.at, topic };
    }
    ntfyNote = topic ? `${Object.keys(sent).length} reminders are queued for your phone.` : '';
  } catch (e) { ntfyNote = `Phone reminders hit a snag: ${e.message}`; }
  store('sent.json', sent); planning = false;
}
setInterval(plan, 60e3); setTimeout(plan, 3000);

/* ---------- PC time: program names and minutes only ---------- */
let child = null, streak = 0, away = 0, lastNudge = Date.now(), mediaTold = '', lastSample = 0;
const day = () => { const k = C.dayKey(); if (usage.d !== k) usage = { d: k, active: 0, media: 0, apps: {} }; return usage; };
function usageNow() { if (!state.settings?.watch) return null; const u = day(); return { active: Math.round(u.active), media: Math.round(u.media), streak: Math.round(streak), apps: Object.entries(u.apps).map(([a, m]) => [a, Math.round(m)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 8) }; }
function watch() {
  const on = !!state.settings?.watch && !process.env.S27_NOWATCH;
  if (!on) { child?.kill(); child = null; return; }
  if (child) return;
  const me = child = spawn('powershell.exe', [...PS, path.join(HERE, 'watch.ps1')], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
  me.on('error', () => {}); me.on('exit', () => { if (child === me) { child = null; setTimeout(watch, 60e3); } });
  readline.createInterface({ input: me.stdout }).on('line', l => { try { sample(JSON.parse(l)); } catch { /* skip a bad line */ } });
}
function sample({ app, idle, media }) {
  const u = day(), now = Date.now(), m = Math.min(.5, lastSample ? (now - lastSample) / 60e3 : .25); lastSample = now;
  if (media) u.media += m;
  if (idle < 120 && app) { u.active += m; u.apps[app] = (u.apps[app] || 0) + m; streak += m; away = 0; } else if ((away += m) >= 5) streak = 0;
  store('usage.json', u);
  const p = state.settings.profile, mins = C.minuteOf(now); if (mins < p.wake || idle > 300) return;
  if (streak >= 90 && now - lastNudge > 45 * 60e3) { lastNudge = now; toast(`${Math.round(streak)} minutes at the PC without a break`, 'Stand up, drink a cup of water and walk around for ten.'); }
  if (u.media >= 180 && mediaTold !== u.d) { mediaTold = u.d; toast('3 hours of music or videos today', 'Give your head some quiet. Go for a walk without headphones.'); }
}
watch(); process.on('exit', () => child?.kill()); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(0));
