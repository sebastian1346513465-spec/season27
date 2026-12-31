import * as C from './core.js';
import { FISH, oldPet, STAGES, stageOf, pageOf, ring, tube, icon } from './art.js';
import { makeFish } from './fish.js';
import { makePet, WOLF } from './pets.js';
import { plop, chime, zap, audio, setBed, BEDS } from './sound.js';
import './glass.js';
import { openPanic } from './play.js';
import { makeScene, SCENES } from './scenes.js';
import { onboard } from './onboard.js';
import { WORKOUTS, RECORDS, FOODS, TRIGGERS, GUIDES, FACE_ZONES, LEVELS } from './content.js';
import { quickReply, fallback, AI_ACTS } from './coach.js';
import { startSync, newCode, cleanCode } from './sync.js';

const isNew = () => !st.settings?.base; // no answers yet: ask first
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LOCAL = ['127.0.0.1', 'localhost'].includes(location.hostname);
const SITE = 'https://sebastian1346513465-spec.github.io/season27/';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/* ---------- state ---------- */
const KEY = 's27';
let st = { events: [], settings: null, timer: null, chat: [], hashes: [], link: null, seen: 0 };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* unreadable save: start clean, PC backup restores it */ }
let sum, view = 'today', pc = { on: false, ai: false, usage: null }, sync = null, linkState = 'off', thinking = false, clockBad = false, shopTab = 'creatures', bodyTab = 'food', rankTab = 'you', bed = 'off', sel = null, board = null, shownCoins = null, fighting = false;
const recount = () => { sum = C.summarize(st.events); };
recount();

let backupTimer;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { toast('This device is out of space, so saving failed. Free some up.'); }
  if (LOCAL && st.settings) { clearTimeout(backupTimer); backupTimer = setTimeout(() => api('/api/state', { events: st.events, settings: st.settings }).catch(() => {}), 400); }
}
const api = async (path, body) => {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-s27': '1' }, body: JSON.stringify(body) } : {});
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'The PC helper had a problem.');
  return r.json();
};
const ask = (path, body) => (LOCAL ? api(path, body) : sync ? sync.rpc(path, body) : Promise.reject(new Error('Link your PC in settings to use the AI.')));

function add(...list) {
  const now = Date.now();
  const full = list.map(e => ({ id: e.id || `${e.k}-${now}-${newCode(6)}`, t: now, d: C.dayKey(now), ...e }));
  const before = st.events.length;
  st.events = C.merge(st.events, full);
  recount(); save(); sync?.push(full);
  return st.events.length > before;
}
function setSettings(patch) {
  st.settings = { ...st.settings, ...patch, rev: Date.now() };
  save(); sync?.settings(st.settings);
}
function takeSettings(s) {
  if (!s || !Array.isArray(s.schedule) || !s.profile || (s.rev || 0) <= (st.settings?.rev || 0)) return;
  const first = isNew(); st.settings = s; save(); first ? go('today') : render();
}
function takeEvents(list) { const n = st.events.length; st.events = C.merge(st.events, list); if (st.events.length !== n) { recount(); save(); render(); } }

const today = () => C.dayKey();
const tasks = () => C.tasksFor(st.settings, today());
const isDone = t => sum.ev.some(e => e.k === 'done' && e.d === today() && e.task === t.id);
const next = () => C.pickNow(tasks(), today(), Date.now(), isDone);
const dayEvents = k => sum.ev.filter(e => e.d === today() && e.k === k);
const weight = () => sum.ev.filter(e => e.k === 'weight').at(-1)?.lb || st.settings.profile.weight;
const goals = () => C.targets(st.settings.profile, weight(), tasks().some(t => t.id === 'workout'));
const creature = () => { const id = st.settings?.creature || '', c = FISH[id] ? id : oldPet(id); return owns('c', c) ? c : 'goldfish'; };
// c fish, s scenes: same shop rules for both.
const KIND = { c: { all: FISH, pre: '', key: 'creature' }, s: { all: SCENES, pre: 'sc-', key: 'scene', def: 'dust' } };
const inUse = k => (k === 'c' ? creature() : KIND[k].all[st.settings?.[KIND[k].key]] && owns(k, st.settings[KIND[k].key]) ? st.settings[KIND[k].key] : KIND[k].def);
const owns = (k, id) => { const x = KIND[k].all[id]; return !x.price || sum.owned.has(KIND[k].pre + id); };
const fed = id => sum.pets[id] || 0, petName = id => st.settings?.names?.[id] || FISH[id].name;
const perk = on => { const p = FISH[creature()]; return p.on === on ? +/\d+/.exec(p.perk)[0] / 100 : p.on === 'all' ? .1 : 0; };
const combo = () => C.comboOf(tasks(), sum.ev, today(), Date.now());
const REWARDS = [{ id: 'r1', name: '1 hour of gaming', cost: 120 }, { id: 'r2', name: 'Movie night', cost: 180 }, { id: 'r3', name: 'Order food you love', cost: 300 }, { id: 'r4', name: 'Buy something small', cost: 600 }];
const rewards = () => st.settings.rewards || REWARDS;

/* ---------- earning ---------- */
function earn(xp, on, late) { return C.reward(xp, { late, streak: sum.streak, perk: perk(on) + (late ? 0 : Math.min(combo(), 10) * .05), double: sum.double > Date.now() }); }
let lastTap = null;
function celebrate(r, text) {
  toast(r.coins ? `${text} +${r.coins}` : text); navigator.vibrate?.(40); if (r.coins) burst();
  tank.jump();
}
// Droplets fly from whatever was tapped into the fish's water.
function burst() {
  const box = tank.el.isConnected && !st.timer ? tank.el : $('.chip'); if (!box) return; const to = box.getBoundingClientRect(), x1 = to.left + to.width / 2, y1 = to.top + to.height / 2, a = lastTap || { x: innerWidth / 2, y: innerHeight * .75 };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 14; i++) {
    const d = document.createElement('i'), z = 7 + Math.random() * 15, sx = (Math.random() - .5) * 190, sy = (Math.random() - .2) * 130; d.className = 'drop'; d.style.cssText = `width:${z}px;height:${z}px`; document.body.append(d);
    d.animate([{ transform: `translate(${a.x}px,${a.y}px) scale(.2)` }, { transform: `translate(${a.x + sx}px,${a.y + sy}px) scale(1)`, offset: .34, easing: 'cubic-bezier(.65,0,.9,.4)' }, { transform: `translate(${x1}px,${y1}px) scale(.35)` }], { duration: 820 + i * 34, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }).onfinish = () => { d.remove(); if (i % 5 === 3) plop(1 + i * .05); };
  }
}
const typeOf = id => (/walk|workout/.test(id) ? 'move' : /focus/.test(id) ? 'focus' : /clean/.test(id) ? 'clean' : '');
function claim(task, xp = task.xp, half = false, mins = 0) {
  if (clockBad) return toast('Your device clock moved backward. Set it to automatic to keep scoring.');
  const late = C.statusOf(task, today(), Date.now(), false) === 'late', chain = combo();
  const on = task.move ? 'move' : task.kind === 'food' ? 'food' : task.kind === 'water' ? 'water' : task.id === 'focus' ? 'focus' : '';
  const r = earn(xp, on, late || half);
  if (!add({ id: `done-${today()}-${task.id}`, k: 'done', task: task.id, title: task.title, ...(mins ? { on: typeOf(task.id), mins } : {}), ...(late || half ? { late: true } : {}), ...r })) return toast('Already scored today.');
  checks(); celebrate(r, chain >= 2 && !late ? `Combo ${chain + 1}!` : 'Done!'); render();
}
function checks() {
  const list = tasks();
  if (C.isCleared(list, isDone) && !sum.cleared.has(today()) && add({ id: `clear-${today()}`, k: 'clear', coins: 40 })) setTimeout(() => toast(`Day cleared. Streak: ${sum.streak}. +40 credits`), 2600);
  if (C.questsFor(today(), sum.ev).every(q => q.done) && add({ id: `quest-${today()}`, k: 'quest', coins: C.QUEST_PRIZE })) setTimeout(() => { toast(`Daily three done. +${C.QUEST_PRIZE} credits`); chime(); }, 1500);
  const got = C.trophiesOf(sum).filter(t => t.done && add({ id: `trophy-${t.id}`, k: 'trophy', coins: C.TROPHY_PRIZE }));
  if (got.length) setTimeout(() => { toast(`Trophy: ${got[0].name}. +${got.length * C.TROPHY_PRIZE} credits`); chime(); }, 3900);
  const b = C.bossFor(sum.week, sum.lastWeekXp);
  if (sum.weekXp >= b.hp && !sum.bosses.has(sum.week) && add({ id: `boss-${sum.week}`, k: 'boss', week: sum.week, coins: b.prize })) setTimeout(() => toast(`Weekly target hit. +${b.prize} credits`), 5200);
}

/* ---------- small ui ---------- */
let toastT;
function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
function sheet(title, html, low) {
  const d = $('#sheet'); d.classList.toggle('low', !!low);
  d.innerHTML = `<div class="sheet"><div class="sheethead"><h2 id="sheet-title">${esc(title)}</h2><button class="x" data-a="close" aria-label="Close">${icon('close')}</button></div>${html}</div>`;
  if (!d.open) d.showModal();
}
const close = () => { stopCam(); $('#sheet').open && $('#sheet').close(); };
$('#sheet').addEventListener('close', () => { stopCam(); render(); });
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') close(); });
const actBtn = (a, cls = 'small') => (a.act === 'link' ? `<a class="btn ${cls}" href="${esc(a.arg)}">${esc(a.label)}</a>` : `<button class="btn ${cls}" data-a="${a.act}" data-v="${esc(a.arg ?? '')}">${esc(a.label)}</button>`);
const seg = (name, opts, val) => `<div class="seg">${opts.map(([v, l]) => `<button type="button" data-seg="${name}" data-v="${v}" aria-pressed="${Array.isArray(val) ? val.includes(v) : val === v}">${esc(l)}</button>`).join('')}</div>`;
const holdBtn = (label, a, v = '') => `<button class="btn go wide hold" data-hold="${a}" data-v="${esc(v)}"><i></i><span>${label}</span></button>`;
/* ---------- world ---------- */
const tank = makeFish({ id: creature() }), scene = makeScene(); document.body.prepend(scene.el);
let foe = null, heroId = null; const wolf = () => (foe ||= makePet({ creature: 'hellwolf' }));
// One fish, one canvas. It moves into whichever .tank is on the page.
function renderWorld() {
  if (fighting) return;
  const s = !isNew(), trying = s && view === 'shop' && sel, id = !s ? heroId || 'goldfish' : trying && sel.kind === 'c' ? sel.id : creature(), slot = $('#content .tank');
  scene.set(trying && sel.kind === 's' ? sel.id : inUse('s')); $('#app').dataset.view = s ? view : 'setup';
  if (!st.timer) { if (slot && tank.el.parentElement !== slot) slot.prepend(tank.el); tank.set({ id, stage: !s || !owns('c', id) ? 3 : stageOf(fed(id)), level: s && view === 'today' ? .1 + .75 * Math.min(1, dayEvents('water').length / goals().cups) : .45, breathe: false, energy: .3 }); }
  $('#hud').innerHTML = s ? `<button class="chip" data-a="credits" aria-label="${sum.coins} credits. Open the shop">${icon('drop', 20)}<b class="coins">${shownCoins ?? sum.coins}</b>${sum.double > Date.now() ? `<span>x2 for ${Math.ceil((sum.double - Date.now()) / 60e3)} min</span>` : ''}</button>${view === 'today' ? '' : `<button class="iconbtn panicbtn" data-a="urge" aria-label="Panic. I am tempted">${icon('panic')}</button>`}<button class="iconbtn" data-a="settings" aria-label="Settings">${icon('gear')}</button>` : '';
  countUp();
}
let counting = 0;
function countUp() {
  const from = shownCoins ?? sum.coins, to = sum.coins, id = ++counting, t0 = performance.now(); shownCoins = from; if (from === to) return;
  const step = now => { if (id !== counting) return; const k = Math.min(1, Math.max(0, (now - t0) / 900)); shownCoins = Math.round(from + (to - from) * (1 - (1 - k) ** 4)); const el = $('.coins'); if (el) el.textContent = shownCoins; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function scoreLine() {
  const g = C.ghostScore(sum.ev, sum.best, Date.now()), diff = sum.today - g;
  const p = `${sum.today} points today`;
  if (!sum.best) return sum.today ? `${p}. This is the day to beat.` : `${p}. Set your first score.`;
  if (sum.today > sum.best.xp) return `${p}. New best day.`;
  return diff > 0 ? `${p}, ${diff} ahead of your best day` : diff ? `${p}, ${-diff} behind your best day` : `${p}, level with your best day`;
}

/* ---------- views ---------- */
const V = {};
const bar = (v, say) => `<div class="bar" role="img" aria-label="${say}" style="--v:${Math.max(0, Math.min(1, v || 0)).toFixed(3)}"><i></i></div>`;
const QUICK = { breakfast: [1, 2, 3], lunch: [13, 8, 10], snack: [4, 7, 18], dinner: [11, 8, 15], shake: [19, 4, 6] };
const HOW = { up: 'Feet on the floor, light on. Only hold this if you are standing up.', screens: 'Phone and laptop charge outside your room tonight.', sleep: 'Lights off now. Hold, put this away, and close your eyes.' };
const photoBtn = t => `<label class="btn go">Take the photo<input type="file" accept="image/*" capture="environment" data-photo="${t.id}" class="file"></label>`;
// Everything needed to do a task, right where you see it.
function doIt(t) {
  if (t.kind === 'timer') return `<div class="mins">${t.mins.map(m => `<button class="btn go" data-a="begin" data-v="${esc(JSON.stringify({ task: t.id, title: t.title, mins: m }))}">${m} min</button>`).join('')}</div>`;
  if (t.kind === 'food') return `<div class="mins">${(QUICK[t.id] || QUICK.lunch).map(i => `<button class="btn" data-a="ate" data-v="${i}">${FOODS[i][0].replace('Milk, banana, peanut butter and oats shake', 'Big shake')}</button>`).join('')}<button class="btn go" data-a="food">Something else</button></div>`;
  if (t.kind === 'water') return '<button class="btn go" data-a="water">Drink it</button>';
  if (t.kind === 'journal') return '<button class="btn go" data-a="journal">Write it down</button>';
  if (t.kind === 'photo') return `<div class="mins">${photoBtn(t)}${holdBtn('No camera? Hold for half', 'half', t.id)}</div>`;
  return holdBtn('Hold for 3 seconds', 'held', t.id);
}
const toneOf = t => (!t ? '' : t.kind === 'food' ? 'food' : t.move ? 'move' : '');
V.today = () => {
  const now = Date.now(), list = tasks(), n = next(), g = goals(), cups = dayEvents('water').length, f = dayEvents('food'), kcal = f.reduce((a, e) => a + e.kcal, 0), prot = f.reduce((a, e) => a + e.protein, 0), doneN = list.filter(isDone).length;
  const open = n && C.canStart(n, today(), now), late = n && C.statusOf(n, today(), now, false) === 'late', u = pc.usage, hm = m => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`), big = !!FISH[creature()].big;
  const nudge = u && u.streak >= 75 ? `${hm(u.streak)} straight at the PC. Get up for a minute.` : u && u.media >= 180 ? `${hm(u.media)} of sound today. Go quiet for a while.` : '';
  const wd = st.settings.profile.workoutDays, monday = C.weekKey(today()), trained = Array.from({ length: 7 }, (_, i) => C.addDays(monday, i)).map(d => ({ d, on: wd.includes(C.weekday(d)), done: sum.ev.some(e => e.k === 'done' && e.task === 'workout' && e.d === d) })), wk = trained.filter(x => x.done).length;
  const three = C.questsFor(today(), sum.ev).filter(q => q.done).length, bedAt = list.find(t => t.id === 'sleep'), at = n ? list.findIndex(t => t.id === n.id) : list.length;
  return `<div class="dash">
  <header class="top"><h1>${new Date(today() + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h1><p class="${nudge ? 'nudge' : 'soft'}">${nudge || scoreLine()}</p></header>
  <section class="tile t-now ${toneOf(n)}"><div class="grow"><h2>${n ? (open ? 'Do this now' : 'Next up') : 'All done'}</h2><p class="huge">${n ? esc(n.title) : 'Day finished'}</p><p class="soft">${!n ? 'Rest. You earned it.' : !open ? `Opens at ${C.clock(n.at)}. Until then, get ahead:` : late ? 'Late, so it pays half. Still worth it.' : HOW[n.id] || (n.kind === 'photo' ? 'Do it, then take a photo of it. The photo is checked and thrown away.' : n.kind === 'food' ? 'What did you eat?' : n.kind === 'timer' ? 'You get paid when the clock hits zero.' : `Worth ${n.xp} points.`)}</p></div>
   ${open ? doIt(n) : `<div class="mins">${[['Focus', 'focus'], ['Clean', 'clean'], ['Walk', 'walk'], ['Breathe', 'breathe']].map(([l, a]) => actBtn({ label: l, act: a }, '')).join('')}</div>`}</section>
  <button class="tile t-panic panicbtn" data-a="urge">${icon('panic', 34)}<span><b>Panic</b>I'm tempted</span></button>
  <section class="tile t-water water"><div class="tank" data-fish></div><div class="over"><div><h2>Water</h2><p class="num">${cups}<small>of ${g.cups} cups</small></p></div><div class="duo" role="group" aria-label="Your fish">${[['small', 'Small'], ['big', 'Big']].map(([k, l]) => `<button data-a="size" data-v="${k}" aria-pressed="${(k === 'big') === big}">${l}</button>`).join('')}</div></div><div class="under"><button class="btn go" data-a="water">Drink a cup</button>${cups ? '<button class="link sm" data-a="unwater">Undo</button>' : ''}</div></section>
  <section class="tile t-food food"><h2>Food</h2><p class="num">${kcal.toLocaleString()}<small>of ${g.kcal.toLocaleString()} calories</small></p>${bar(kcal / g.kcal, `${kcal} of ${g.kcal} calories`)}<p class="line pc"><span>Protein</span><b>${prot} of ${g.protein} g</b></p>${bar(prot / g.protein, `${prot} of ${g.protein} grams of protein`)}<button class="btn go" data-a="food">Log food</button></section>
  <section class="tile t-move move"><h2>Training</h2><p class="num">${wk}<small>of ${wd.length} this week</small></p><div class="week">${trained.map(x => `<span class="${x.done ? 'done' : x.on ? 'on' : ''} ${x.d === today() ? 'td' : ''}"><i>${x.done ? icon('check', 16) : ''}</i>${'SMTWTFS'[C.weekday(x.d)]}</span>`).join('')}</div><p class="soft sm pc">Start a workout, in minutes</p><div class="mins four">${[15, 30, 45, 60].map(m => `<button class="btn go" data-a="train" data-v="${m}" aria-label="Start a ${m} minute workout">${m}</button>`).join('')}</div><button class="btn go ph" data-a="workout">Start</button></section>
  <section class="tile t-score"><h2>Today</h2><p class="num">${sum.today}<small>${sum.best ? `points, best is ${sum.best.xp}` : 'points'}</small></p>${bar(sum.today / Math.max(C.DAY_TARGET, sum.best?.xp || 0), `${sum.today} points today`)}
   <ul class="facts"><li><span>Streak</span><b>${sum.streak} ${sum.streak === 1 ? 'day' : 'days'}</b></li><li><button data-a="three"><span>Daily three</span><b>${three} of 3</b></button></li>${bedAt ? `<li><span>Lights out</span><b>${C.clock(bedAt.at)}</b></li>` : ''}${u ? `<li><span>PC time</span><b>${hm(u.active)}</b></li>` : ''}</ul></section>
  <section class="tile t-tell"><form data-f="chat" class="ask1"><input aria-label="Tell the coach" name="q" maxlength="500" autocomplete="off" placeholder="Tell me what you've been doing"><button class="btn go">Send</button></form></section>
  <section class="tile t-plan"><div class="row spread"><h2>Your day</h2><b class="soft">${doneN} of ${list.length}</b></div><ul class="plan">${list.map((t, i) => { const d = isDone(t), s = C.statusOf(t, today(), now, d), ok = !d && C.canStart(t, today(), now), me = n && t.id === n.id, far = i < at - 1 || i > at + 4; return `<li class="${d ? 'done' : s === 'missed' ? 'gone' : ''} ${me ? 'me' : ''} ${far ? 'far' : ''}"><button data-a="task" data-v="${t.id}" ${ok ? '' : 'disabled'}><i>${d ? icon('check', 17) : ''}</i><span>${esc(t.title)}</span><small>${s === 'missed' ? 'Missed' : s === 'late' ? 'Half pay' : C.clock(t.at)}</small></button></li>`; }).join('')}</ul><button class="btn wholeday" data-a="plan">Whole day</button></section>
  </div>`;
};
function planSheet() {
  const now = Date.now(), list = tasks(), n = next(), sd = C.seasonDay(today()), cb = combo(), state = t => (isDone(t) ? 'done' : n && t.id === n.id ? 'next' : C.statusOf(t, today(), now, false));
  sheet(sd < 1 ? 'Warm-up day' : `Day ${sd}`, `<div class="stack lg"><ul class="list">${list.map(t => { const d = isDone(t), s = state(t), ok = C.canStart(t, today(), now); return `<li class="${d ? 'done' : s === 'missed' ? 'gone' : s === 'next' ? 'up' : ''}"><span class="t">${C.clock(t.at)}</span><span class="n">${esc(t.title)}${s === 'late' ? '<small>Pays half</small>' : s === 'missed' ? '<small>Missed</small>' : ''}</span>${d ? `<span class="tick" role="img" aria-label="Done">${icon('check')}</span>` : ok ? `<button class="btn small ${s === 'next' ? 'go' : ''}" data-a="task" data-v="${t.id}" aria-label="Start: ${esc(t.title)}">Start</button>` : ''}</li>`; }).join('')}</ul>${cb >= 2 ? `<p class="soft">Combo ${cb}. Your next one pays ${Math.min(cb, 10) * 5}% extra.</p>` : ''}${dayEvents('water').length ? '<button class="link sm" data-a="unwater">Undo last cup of water</button>' : ''}</div>`);
}
function threeSheet() {
  const n = next(), ok = n && C.canStart(n, today(), Date.now()), three = C.questsFor(today(), sum.ev);
  sheet('Daily three', `<div class="stack"><p class="soft">${three.every(q => q.done) ? `All done. +${C.QUEST_PRIZE} credits.` : `Finish all three for ${C.QUEST_PRIZE} credits. New ones every day.`}</p>${three.map(q => `<button class="quest ${q.done ? 'done' : ''}" data-a="${q.act || (ok ? 'task' : 'nudge')}" data-v="${q.act ? '' : n?.id || ''}">${tube(q.have / q.need, q.title, q.done ? 'Done' : `${q.have}/${q.need}`)}</button>`).join('')}</div>`);
}
const bonusSheet = () => sheet('Do extra', `<div class="stack"><p class="soft">Three of these pay each day.</p>${[['Focus', 'focus'], ['Clean', 'clean'], ['Walk', 'walk'], ['Breathe for 2 minutes', 'breathe'], ['Empty your head', 'journal']].map(([label, act]) => actBtn({ label, act }, 'wide')).join('')}</div>`);
V.coach = () => `<div class="stack"><h1>Coach</h1>
  ${st.chat.length ? '' : `<p class="soft">What's going on? ${LOCAL && pc.ai || linkState === 'on' ? '' : 'Open questions need the AI on your PC.'}</p>`}
  <div class="chat" aria-live="polite">${st.chat.map(m => `<div class="msg ${m.me ? 'me' : ''} ${m.kind === 'care' ? 'care' : ''}">${esc(m.text)}${m.acts?.length ? `<div class="row">${m.acts.map(a => actBtn(a)).join('')}</div>` : ''}</div>`).join('')}${thinking ? '<div class="msg">Thinking. Your PC can take up to a minute.</div>' : ''}</div>
  <div class="row">${['I\'m bored', 'I\'ve been on my PC too long', 'I\'m stressed', 'I can\'t sleep'].map(s => `<button class="btn small" data-a="say" data-v="${esc(s)}">${s}</button>`).join('')}</div>
  <form data-f="chat" class="ask1"><input aria-label="Message" name="q" maxlength="500" autocomplete="off" placeholder="I played games for 3 hours"><button class="btn go">Send</button></form>
  ${st.chat.length ? '<button class="link sm" data-a="clearchat">Clear this chat</button>' : ''}</div>`;
V.body = () => {
  const f = dayEvents('food'), k = f.reduce((n, e) => n + e.kcal, 0), p = f.reduce((n, e) => n + e.protein, 0), g = goals(), ws = sum.ev.filter(e => e.k === 'weight');
  const wk = sum.ev.filter(e => e.k === 'done' && e.task === 'workout' && C.weekKey(e.d) === sum.week).length, face = sum.ev.filter(e => e.k === 'face').at(-1);
  const part = { food: `  <section class="stack"><div class="row spread"><h2>Food today</h2>${actBtn({ label: 'Log food', act: 'food' })}</div>
   ${tube(k / g.kcal, `${k} calories`, g.kcal)}${tube(p / g.protein, `${p} g protein`, `${g.protein} g`)}
   ${f.length ? `<ul class="list">${f.map(e => `<li><span class="n">${esc(e.name)}<small>${e.kcal} calories, ${e.protein} g protein</small></span><button class="link sm" data-a="undo" data-v="${esc(e.id)}">Remove</button></li>`).join('')}</ul>` : '<p class="soft">Targets are estimates for slow, steady growth. Going over is fine.</p>'}</section>`, train: `  <section class="stack"><div class="row spread"><h2>Weight</h2>${actBtn({ label: 'Weigh in', act: 'weigh' })}</div>${weightChart(ws)}<p class="soft sm">Once a week, in the morning. Half a pound up per week is solid.</p></section>
  <section class="stack"><div class="row spread"><h2>Training</h2>${actBtn({ label: 'Work out', act: 'workout' })}</div>${tube(wk / Math.max(1, st.settings.profile.workoutDays.length), `${wk} of ${st.settings.profile.workoutDays.length} this week`)}</section>`, face: `  <section class="stack"><h2>Face check</h2><p>${face ? `Last check: ${niceDate(face.d)}. ${Object.entries(face.obs).filter(([, v]) => v).map(([z, v]) => `${FACE_ZONES[z][0]}: ${LEVELS[v].toLowerCase()}`).join('. ') || 'All clear'}.` : 'Skin, puffiness, eyes, teeth. You get a plan, never a rating.'}</p><div>${actBtn({ label: 'Start a face check', act: 'face' })}</div></section>
  <section class="stack"><h2>What should I use?</h2><div class="row">${Object.entries(GUIDES).map(([id, x]) => actBtn({ label: x.name, act: 'guide', arg: id })).join('')}</div></section>` };
  return `<div class="stack lg">${tabs('bodytab', [['food', 'Food'], ['train', 'Training'], ['face', 'Face']], bodyTab)}${part[bodyTab]}</div>`;
};
const tabs = (act, l, on) => `<div class="seg tabs">${l.map(([k, x]) => `<button data-a="${act}" data-v="${k}" aria-pressed="${on === k}">${x}</button>`).join('')}</div>`;
function weightChart(ws) {
  if (ws.length < 2) return `<p>${ws.length ? `<b>${ws[0].lb} lb</b> logged. Your chart starts with the next weigh-in.` : `Starting at <b>${st.settings.profile.weight} lb</b>.`}</p>`;
  const w = ws.slice(-20), lo = Math.min(...w.map(e => e.lb)) - 1, hi = Math.max(...w.map(e => e.lb)) + 1, X = e => 10 + (e.t - w[0].t) / Math.max(1, w.at(-1).t - w[0].t) * 380, Y = e => 110 - (e.lb - lo) / (hi - lo) * 90, ch = Math.round((w.at(-1).lb - w[0].lb) * 10) / 10;
  return `<p><b>${w.at(-1).lb} lb</b>, ${ch >= 0 ? 'up' : 'down'} ${Math.abs(ch)} lb since ${niceDate(w[0].d)}</p><svg viewBox="0 0 400 120" role="img" aria-label="Weight from ${w[0].lb} to ${w.at(-1).lb} pounds"><polyline points="${w.map(e => `${X(e)},${Y(e)}`).join(' ')}" fill="none" stroke="var(--a)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${w.map(e => `<circle cx="${X(e)}" cy="${Y(e)}" r="4" fill="var(--a)"/>`).join('')}</svg>`;
}
const niceDate = d => new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const BOOSTS = {
  shield: { name: 'Streak shield', cost: 200, icon: 'shield', text: 'Miss a day, keep your streak. Hold up to 2.', have: () => (sum.shields ? `You have ${sum.shields}` : ''), blocked: () => sum.shields >= 2 && 'Full' },
  double: { name: 'Double hour', cost: 75, icon: 'panic', text: 'Twice the credits for 60 minutes. Pop it before a workout. Once a day.', have: () => (sum.double > Date.now() ? `${Math.ceil((sum.double - Date.now()) / 60e3)} min left` : ''), blocked: () => (sum.double > Date.now() ? 'Running' : dayEvents('double').length && 'Tomorrow') },
};
const TABS = { creatures: 'c', scenes: 's' };
V.shop = () => {
  const s = sel || { kind: 'c', id: creature() }, isC = s.kind === 'c', it = KIND[s.kind].all[s.id], put = isC ? fed(s.id) : 0, size = stageOf(put), nx = STAGES[size], own = owns(s.kind, s.id), using = s.id === inUse(s.kind), left = it.price - sum.coins, picking = TABS[shopTab];
  const card = (kind, id, x) => `<button class="card" data-a="sel" data-v="${kind}:${id}" aria-pressed="${s.kind === kind && s.id === id}"><img class="${kind}" src="img/${KIND[kind].pre + id}.webp?6" alt="" width="160" height="160" loading="lazy"><b>${x.name}</b><small>${id === inUse(kind) ? 'In use' : owns(kind, id) ? 'Yours' : x.price}</small></button>`;
  return `<div class="stack lg">
  ${!picking ? '' : `<section class="hero"><div class="tile tank"></div><div class="stack pick"><div><h1>${isC && own ? esc(petName(s.id)) : it.name}</h1>${isC ? `<p class="soft">${it.perk}</p>` : ''}</div>
    ${own ? (using ? (!isC ? '<p class="soft">You are using this one.</p>' : `${nx ? `${tube((put - STAGES[size - 1]) / (nx - STAGES[size - 1]), `Size ${size} of 3`, `${nx - put} to grow`)}<div class="pair"><button class="btn go" data-a="treat" data-v="25" ${sum.coins < 25 ? 'disabled' : ''}>Feed 25</button><button class="btn" data-a="treat" data-v="100" ${sum.coins < 100 ? 'disabled' : ''}>Feed 100</button></div>` : '<p>Full size.</p>'}<div class="pair"><button class="btn" data-a="trick">Jump</button><button class="btn" data-a="rename">Rename</button></div>`) : `<button class="btn go big wide" data-a="useit" data-v="${s.kind}:${s.id}">Use ${it.name}</button>`)
      : `${left > 0 ? tube(sum.coins / it.price, `${sum.coins} / ${it.price}`) : ''}<button class="btn go big wide" data-a="buyit" data-v="${s.kind}:${s.id}" ${left > 0 ? 'disabled' : ''}>${left > 0 ? `${left} to go` : `Unlock for ${it.price}`}</button>`}</div></section>`}
  <div class="seg tabs shoptabs">${[['creatures', 'Fish'], ['scenes', 'Scenes'], ['boosts', 'Boosts'], ['rewards', 'Real life']].map(([k, l]) => `<button data-a="shoptab" data-v="${k}" aria-pressed="${shopTab === k}">${l}</button>`).join('')}</div>
  ${shopTab === 'creatures' ? [['Small fish', false], ['Big fish', true]].map(([h, b]) => `<section class="stack"><h2>${h}</h2><div class="cards">${Object.entries(FISH).filter(([, x]) => !!x.big === b).map(([k, x]) => card('c', k, x)).join('')}</div></section>`).join('') : picking ? `<div class="cards">${Object.entries(KIND[picking].all).sort((x, z) => x[1].price - z[1].price).map(([k, x]) => card(picking, k, x)).join('')}</div>`
    : shopTab === 'boosts' ? `<ul class="list boosts">${Object.entries(BOOSTS).map(([k, x]) => { const no = x.blocked(), gap = x.cost - sum.coins; return `<li>${icon(x.icon, 38)}<span class="n"><b>${x.name}</b><small>${x.text}${x.have() ? ` <b>${x.have()}.</b>` : ''}</small></span><button class="btn small ${no || gap > 0 ? '' : 'go'}" data-a="boost" data-v="${k}" ${no || gap > 0 ? 'disabled' : ''}>${no || (gap > 0 ? `${gap} to go` : x.cost)}</button></li>`; }).join('')}</ul>`
    : `<section class="stack"><h1>Real life</h1><p class="soft">Things you want. Earn them first.</p><ul class="list">${rewards().map(x => `<li><span class="n">${esc(x.name)}<small>${x.cost} credits <button class="link sm" data-a="rmreward" data-v="${esc(x.id)}" aria-label="Remove ${esc(x.name)}">Remove</button></small></span><button class="btn small ${sum.coins >= x.cost ? 'go' : ''}" data-a="redeem" data-v="${esc(x.id)}" ${sum.coins < x.cost ? 'disabled' : ''}>${sum.coins < x.cost ? `${x.cost - sum.coins} to go` : 'Claim'}</button></li>`).join('')}</ul></section>
      <form data-f="reward" class="stack"><h2>Add your own</h2><div class="two"><label class="f"><span>Reward</span><input name="name" maxlength="40" required placeholder="New hoodie"></label><label class="f"><span>Credits</span><input name="cost" type="number" min="10" max="5000" inputmode="numeric" required placeholder="1500"></label></div><button class="btn">Add it</button></form>`}</div>`;
};
V.rank = () => {
  const now4 = C.statsOf(st.settings.base, C.statCounts(sum.ev));
  const b = C.bossFor(sum.week, sum.lastWeekXp), dead = sum.bosses.has(sum.week);
  const u = sum.ev.filter(e => e.k === 'urge'), won = u.filter(e => e.res === 'won').length, trig = {}; u.forEach(e => { if (e.trigger) trig[e.trigger] = (trig[e.trigger] || 0) + 1; });
  const cause = Object.entries(trig).sort((a, z) => z[1] - a[1])[0], risk = C.riskHour(st.events);
  const top = Object.entries(sum.days).sort((a, z) => z[1] - a[1]).slice(0, 5), place = sum.today ? 1 + Object.entries(sum.days).filter(([d, x]) => d !== today() && x > sum.today).length : 0;
  const live = board && board.players.length >= board.open_at;
  const tro = C.trophiesOf(sum), part = { you: `<h1>${esc(st.settings.profile.name || 'You')}</h1><section class="rating"><strong>${now4.all}</strong><div class="four">${C.STATS.map(([k, l]) => `<div><span>${l}</span><b>${now4[k]}${now4[k] > st.settings.base[k] ? `<small>+${now4[k] - st.settings.base[k]}</small>` : ''}</b><i class="pips" style="--p:${now4[k]}%"></i></div>`).join('')}</div></section>
  <section class="stack"><h2>This week</h2>${tube(sum.weekXp / b.hp, dead ? 'Target hit' : `${sum.weekXp} / ${b.hp}`, dead ? '' : `+${b.prize}`)}</section>
  <section class="stats"><div><b>${sum.streak}</b><span>Streak</span></div><div><b>${sum.longest}</b><span>Longest</span></div><div><b>${sum.level}</b><span>Level</span></div></section>`,
   scores: `<section class="stack"><div class="row spread"><h2>You vs you</h2>${place ? `<span class="soft">Today is #${place}</span>` : ''}</div>${top.length ? `<ol class="board">${top.map(([d, x], i) => `<li>${tube(x / top[0][1], `${i + 1}. ${d === today() ? 'Today' : niceDate(d)}`, x)}</li>`).join('')}</ol>` : '<p class="soft">Score something and today takes first place.</p>'}</section><section class="stack"><div class="row spread"><h2>World</h2>${live ? `<span class="soft">${board.players.length} players</span>` : ''}</div>${live ? `<ol class="board">${board.players.slice(0, 20).map((p, i) => `<li>${tube(p.score / Math.max(1, board.players[0].score), `${i + 1}. ${esc(p.name)}`, p.score)}</li>`).join('')}</ol>` : `<div class="soon">${icon('lock', 26)}<b>Coming soon</b><span class="soft">Opens by itself when enough people join.</span></div>`}</section><section class="stack"><h2>Personal records</h2><ul class="list">${Object.entries(RECORDS).map(([k, [n, unit]]) => `<li><span class="n">${n}<small>${sum.records[k] ? `${sum.records[k].n} ${unit}, ${niceDate(sum.records[k].d)}` : 'No record yet'}</small></span><button class="btn small" data-a="record" data-v="${k}">${sum.records[k] ? 'Beat it' : 'Set it'}</button></li>`).join('')}</ul></section>`,
   trophies: `<div class="row spread"><h2>Trophies</h2><span class="soft">${tro.filter(t => t.done).length} of ${tro.length}</span></div><div class="cups">${tro.map(t => `<div class="cup ${t.done ? 'done' : ''}"><span class="ball"><i class="fill" style="--v:${(t.have / t.need).toFixed(3)}"><b></b><b></b></i>${t.done ? icon('check', 26) : `<strong>${t.have}</strong>`}</span><b>${t.name}</b><small>${t.text}</small></div>`).join('')}</div>`,
   year: `  <section class="stack"><h2>2027</h2><p class="soft">Bright days are the ones you cleared.</p><div class="year">${Array.from({ length: 12 }, (_, m) => `<span>${new Date(2027, m).toLocaleString('en-US', { month: 'short' })}</span>${Array.from({ length: 31 }, (_, d) => { const dt = new Date(2027, m, d + 1); if (dt.getMonth() !== m) return '<i class="no"></i>'; const k = `2027-${String(m + 1).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`, x = sum.days[k] || 0; return `<i class="${sum.cleared.has(k) ? 'c' : x >= 100 ? 'b' : x ? 'a' : ''} ${k === today() ? 'td' : ''}"></i>`; }).join('')}`).join('')}</div></section>
  <section class="stack"><h2>Urges</h2><p>${u.length ? `<b>${won}</b> ridden out of ${u.length} logged.${cause ? ` Usual trigger: ${cause[0].toLowerCase()}.` : ''}${risk != null ? ` They show up most around ${C.clock(risk * 60)}, so plan to be around people or out of your room then.` : ''}` : 'Nothing logged. Hit the red button when you need it.'}</p></section>` };
  return `<div class="stack lg">${tabs('ranktab', [['you', 'You'], ['scores', 'Scores'], ['trophies', 'Trophies'], ['year', 'Year']], rankTab)}${part[rankTab]}</div>`;
};

let ob = null;
function render() {
  if (holding) return; // never swap a button out from under a finger
  if (isNew()) { $('#nav').innerHTML = ''; ob ||= startSetup(); return renderWorld(); }
  ob = null; const day = $('.plan')?.scrollTop;
  const el = $('#content'), box = $('#view'), a = document.activeElement;
  if (!(el.contains(a) && a.matches('input,textarea'))) { const y = box.scrollTop, k = a?.dataset?.a && el.contains(a) ? `[data-a="${a.dataset.a}"][data-v="${CSS.escape(a.dataset.v ?? '')}"]` : ''; el.innerHTML = V[view](); box.scrollTop = y; if (k) el.querySelector(k)?.focus({ preventScroll: true }); showTab(); const pl = $('.plan'), me = pl?.querySelector('.me'); if (pl) pl.scrollTop = day ?? (me ? me.offsetTop - pl.offsetTop - 60 : 0); }
  renderWorld();
  if (!$('#pill')) $('#nav').innerHTML = '<i id="pill"></i><div></div>';
  $('#nav div').innerHTML = [['today', 'Today'], ['coach', 'Coach'], ['body', 'Body'], ['shop', 'Shop'], ['rank', 'Rank']].map(([k, l]) => `<button data-a="go" data-v="${k}" ${k === view ? 'aria-current="page"' : ''}>${icon(k)}<span>${l}</span></button>`).join('');
  const at = ['today', 'coach', 'body', 'shop', 'rank'].indexOf(view); if ($('#nav').style.getPropertyValue('--i') !== String(at)) { $('#nav').style.setProperty('--i', at); $('#pill').animate([{ scale: '1 1' }, { scale: '1.28 .84', offset: .35 }, { scale: '.94 1.05', offset: .7 }, { scale: '1 1' }], { duration: 520, easing: 'ease-out' }); }
}
const showTab = () => { const b = $('.shoptabs [aria-pressed=true]'); if (b) b.parentElement.scrollLeft = b.offsetLeft - (b.parentElement.clientWidth - b.offsetWidth) / 2; };
function go(v) { if (v !== 'shop') sel = null; view = v; if (v === 'rank') loadBoard(); if ($('#view').contains(document.activeElement)) document.activeElement.blur(); render(); const mine = [...$('#content').querySelectorAll('.msg.me')].at(-1); if (v === 'coach' && mine) $('#view').scrollTop += mine.getBoundingClientRect().top - $('#view').getBoundingClientRect().top - 24; else $('#view').scrollTop = 0; }

// The world board is a public file on the site. It shows itself once enough players are in it.
async function loadBoard() {
  try { const j = await (await fetch(`${LOCAL ? SITE : ''}board.json`, { cache: 'no-store' })).json(); board = { open_at: Math.max(2, +j.open_at || 25), players: (Array.isArray(j.players) ? j.players : []).filter(p => typeof p?.name === 'string' && Number.isFinite(p.score)).map(p => ({ name: p.name.slice(0, 20), score: p.score })).sort((a, b) => b.score - a.score) }; if (view === 'rank' && board.players.length >= board.open_at) render(); } catch { /* offline: stays on coming soon */ }
}

/* ---------- first run ---------- */
function startSetup() {
  return onboard({ el: $('#content'), esc, linkPc: !LOCAL, old: st.settings, fish: id => { heroId = id; renderWorld(); tank.tap(); plop(1.1); },
    done: s => { heroId = null; view = 'today'; add({ k: 'weight', lb: s.profile.weight }); setSettings({ scene: 'dust', watch: true, topic: null, ...(st.settings || {}), ...s }); chime(); render(); $('#view').scrollTop = 0; } });
}

/* ---------- task flows ---------- */
function startTask(id) {
  const t = tasks().find(x => x.id === id); if (!t) return;
  if (isDone(t)) return toast('Already scored today.');
  if (!C.canStart(t, today(), Date.now())) return toast(C.statusOf(t, today(), Date.now(), false) === 'missed' ? 'Too late for that one. Get the next.' : `That opens closer to ${C.clock(t.at)}.`);
  if (t.kind === 'timer') return t.mins.length > 1 ? pickMins(t) : startTimer({ task: t.id, title: t.title, mins: t.mins[0] });
  if (t.kind === 'food') return foodSheet();
  if (t.kind === 'water') return drink();
  if (t.kind === 'journal') return journalSheet();
  sheet(t.title, `<div class="stack"><p>${t.kind === 'photo' ? 'Do it first, then take a photo of it. The photo is checked and thrown away, never saved.' : HOW[t.id] || 'Finish it first, then hold the button. This only works if you are honest.'}</p>${doIt(t)}</div>`);
}
function pickMins(t) { sheet(t.title, `<div class="stack"><p>Pick your time. You get paid when the clock hits zero, and not a second sooner.</p>${t.mins.map((m, i) => `<button class="btn wide ${i ? '' : 'go'}" data-a="begin" data-v="${esc(JSON.stringify({ task: t.id, title: t.title, mins: m, free: t.free }))}">${m} minutes, ${C.timerXp(t, m)} points</button>`).join('')}</div>`); }
function openOr(id, free) { const t = tasks().find(x => x.id === id); if (t && !isDone(t) && C.canStart(t, today(), Date.now())) return startTask(id); pickMins({ id: 'bonus-' + id, free: true, ...free }); }
async function photo(input) {
  const f = input.files[0], t = tasks().find(x => x.id === input.dataset.photo); if (!f || !t) return;
  if (!f.type.startsWith('image/')) return toast('That is not a photo.');
  if (Date.now() - f.lastModified > 10 * 60e3) return toast('That photo is old. Take a new one.');
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].slice(0, 8).join('.');
  if (st.hashes.includes(h)) return toast('You used that photo already. Take a new one.');
  st.hashes = [...st.hashes, h].slice(-120); close(); claim(t);
}
function drink() {
  const w = dayEvents('water'), hourAgo = w.filter(e => e.t > Date.now() - 3600e3).length;
  if (hourAgo >= 4) return toast("That's 4 cups in an hour. Give your body a break before more.");
  const pays = w.length < goals().cups && !(w.length && Date.now() - w.at(-1).t < 10 * 60e3) && !clockBad, r = pays ? earn(4, 'water') : { xp: 0, coins: 0 };
  add({ k: 'water', ...r });
  const t = tasks().find(x => x.id === 'water');
  if (t && !isDone(t) && C.canStart(t, today(), Date.now())) claim(t); else { checks(); r.coins ? celebrate(r, 'Cup of water.') : toast(w.length >= goals().cups ? 'Logged. You already hit your water goal.' : 'Logged. Cups pay once every 10 minutes.'); render(); }
}
function foodSheet() {
  sheet('What did you eat?', `<div class="stack lg"><div class="foods">${FOODS.map((f, i) => `<button data-a="ate" data-v="${i}"><b>${f[0]}</b><small>${f[1]} cal</small></button>`).join('')}</div><form data-f="food" class="stack"><label class="f"><span>Something else</span><input name="name" maxlength="60" required placeholder="Leftover lasagna"></label><fieldset><legend>How big was it?</legend><select name="size" aria-label="How big was it?"><option value="200,7">Snack</option><option value="500,22" selected>Normal plate</option><option value="800,38">Big plate</option></select></fieldset><button class="btn go">Log it</button></form></div>`);
}
function ate(name, kcal, protein) {
  add({ k: 'food', name, kcal, protein }); close();
  const open = tasks().filter(t => t.kind === 'food' && !isDone(t) && C.canStart(t, today(), Date.now()));
  const lastPaid = sum.ev.filter(e => e.k === 'done' && e.d === today() && tasks().some(t => t.kind === 'food' && t.id === e.task)).at(-1);
  if (open.length && !(lastPaid && Date.now() - lastPaid.t < 45 * 60e3)) claim(open.find(t => C.statusOf(t, today(), Date.now(), false) === 'now') || open.at(-1));
  else { toast(`${name} logged.`); render(); }
}
function journalSheet() { sheet('Empty your head', `<form data-f="journal" class="stack"><label class="f"><span>What's on your mind? Messy is fine.</span><textarea name="text" required minlength="40" maxlength="4000"></textarea></label><label class="f"><span>One thing you can do about it tomorrow</span><input name="step" maxlength="200" placeholder="Leave blank if there's nothing to do"></label><p class="soft sm">Saved only on your own devices.</p><button class="btn go">Save it and let it go</button></form>`); }

/* ---------- timers ---------- */
let tickPerf = performance.now(), tickDate = Date.now(), wasHidden = true, lock = null;
document.addEventListener('visibilitychange', () => { wasHidden = true; if (document.visibilityState === 'visible') { grabLock(); render(); drawTimer(true); } });
const grabLock = async () => { try { if (st.timer && document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ } };
const checkIn = () => Date.now() + (4 + Math.random() * 3) * 60e3;
function startTimer(o) {
  if (st.timer) return toast('Finish or quit the timer that is already running.');
  close(); $('#toast').classList.remove('on'); try { audio(); } catch { /* sound is optional */ }
  const watch = o.mins >= 15 && /workout|focus/.test(o.task);
  st.timer = { ...o, end: Date.now() + o.mins * 60e3, d: today(), check: watch ? checkIn() : null, held: null, ticks: [] };
  save(); grabLock(); drawTimer(true);
}
const remaining = t => Math.max(0, (t.held || t.end) - (t.held ? t.heldAt : Date.now()));
function drawTimer(all) {
  document.body.classList.toggle('timing', !!st.timer);
  const t = st.timer, el = $('#full'); if (!t) { el.hidden = true; $('#app').inert = false; return; }
  const left = remaining(t), txt = `${Math.floor(Math.ceil(left / 1000) / 60)}:${String(Math.ceil(left / 1000) % 60).padStart(2, '0')}`;
  if (!all && !el.hidden) { const c = el.querySelector('.clock'), share = Math.min(1, left / (t.mins * 60e3)); if (t.shown !== txt) { t.shown = txt; if (t.task !== 'breathe') c.textContent = txt; el.querySelector('.ringwrap').innerHTML = ring(1 - share, null); } return; }
  const over = left <= 0, move = /workout/.test(t.task);
  const plan = move ? WORKOUTS[st.settings.profile.gear][Math.floor(C.seasonDay(t.d) / 2) & 1] : null, rounds = { 15: 2, 30: 3, 45: 4, 60: 5 }[t.mins] || 3;
  el.hidden = false; $('#app').inert = true;
  const c = creature(), calm = Math.min(1, left / (t.mins * 60e3));
  if (!el.querySelector('.timer')) el.innerHTML = '<div class="timer" role="dialog" aria-label="Timer"><div class="stage"><div class="ringwrap"></div></div><div class="clock" role="timer"></div><div id="full-body"></div></div>';
  const stage = el.querySelector('.stage'); if (tank.el.parentElement !== stage) stage.prepend(tank.el);
  tank.set({ id: c, stage: stageOf(fed(c)), level: .3, energy: over ? .2 : t.task === 'breathe' ? .05 : move ? .9 : .3, breathe: !over && t.task === 'breathe' });
  el.querySelector('.ringwrap').innerHTML = ring(1 - calm, null); el.querySelector('.clock').textContent = t.task === 'breathe' || over ? '' : txt;
  $('#full-body').innerHTML = `   <h1>${over ? 'Time. Nice work.' : esc(t.title)}</h1>
   ${t.held ? `<div class="stack"><p><b>Still going?</b> The clock is paused until you tap.</p><button class="btn go wide" data-a="still">Still going</button></div>` : ''}
   ${!over && t.task === 'breathe' ? '<p class="soft">Breathe in while it rises. Breathe out while it sinks. Two minutes.</p>' : ''}
   ${!over && plan ? `<p>${rounds} rounds of these. Rest 1 to 2 minutes between rounds. Stop if something hurts.</p><ul class="list">${plan.map(([n, how, reps]) => `<li><span class="n">${n}, ${reps}<small>${how}</small></span></li>`).join('')}</ul>` : ''}
   ${over ? '<button class="btn go wide" data-a="claimtimer">Collect my points</button>' : `<div class="row mid2"><button class="btn small" data-a="bed">${icon('sound', 20)}${BEDS[bed]}</button><button class="btn small" data-a="quit">Quit, no points</button></div><p class="soft sm">Keep Season 27 open so you hear the bell.</p>`}`;
  if (all === 'focus') el.querySelector('button')?.focus();
}
setInterval(() => {
  const p = performance.now(), d = Date.now(), jump = (d - tickDate) - (p - tickPerf);
  // Clock moved while the app was open and on screen: give the skipped time back to the timer.
  if (!wasHidden && st.timer && jump > 5000) { st.timer.end += jump; if (st.timer.check) st.timer.check += jump; save(); toast('The clock jumped, so the timer kept its real time.'); }
  tickPerf = p; tickDate = d; if (document.visibilityState === 'visible') wasHidden = false;
  const bad = d < st.seen - 120e3; if (bad !== clockBad) clockBad = bad; if (d > st.seen) st.seen = d;
  const t = st.timer; if (!t) return;
  if (t.check && !t.held && document.visibilityState === 'visible' && d > t.check && remaining(t) > 60e3) { t.held = t.end; t.heldAt = d; save(); chime(); navigator.vibrate?.([80, 60, 80]); return drawTimer('focus'); }
  const left = remaining(t);
  if (left <= 0 && !t.rang) { t.rang = true; save(); chime(); navigator.vibrate?.([200, 80, 200]); return drawTimer('focus'); }
  if (left > 0) drawTimer(false);
}, 500);
setInterval(() => { if (!isNew() && !st.timer && !fighting && !$('#sheet').open) render(); }, 30000);

const quiet = () => { bed = 'off'; setBed('off'); };
function finishTimer() {
  const t = st.timer; if (!t || remaining(t) > 0) return;
  st.timer = null; quiet(); lock?.release?.(); save(); drawTimer();
  if (t.task === 'breathe') { const paid = dayEvents('breathe').length < 2, r = paid ? earn(5) : { xp: 0, coins: 0 }; add({ k: 'breathe', ...r }); checks(); celebrate(r, 'Calmer.'); return render(); }
  if (t.free) { const paid = dayEvents('bonus').length < 3, r = paid ? earn(C.timerXp({ id: 'x', free: true }, t.mins), /walk|workout/.test(t.task) ? 'move' : 'focus') : { xp: 0, coins: 0 }; add({ k: 'bonus', title: t.title, on: typeOf(t.task), mins: t.mins, ...r }); checks(); celebrate(r, paid ? 'Bonus round done.' : 'Done. You hit the 3 bonus limit for today.'); return render(); }
  const task = C.tasksFor(st.settings, t.d).find(x => x.id === t.task) || { id: t.task, title: t.title, xp: 10, at: 0 };
  if (t.d !== today()) return toast('That timer was from yesterday, so it does not count today.');
  claim(task, C.timerXp(task, t.mins), false, t.mins);
  if (t.task === 'workout') setTimeout(() => sheet('Beat a record?', `<div class="stack"><p>Try for a new best while you're warm, or call it a day.</p>${Object.entries(RECORDS).map(([k, [n]]) => `<button class="btn wide" data-a="record" data-v="${k}">${n}${sum.records[k] ? `, best ${sum.records[k].n}` : ''}</button>`).join('')}</div>`), 1500);
}
function panic() {
  if (fighting || st.timer) return; close(); const box = $('#app'); fighting = true; scene.pause(true); box.inert = true; zap('punch');
  const end = fn => x => { fighting = false; scene.pause(false); box.inert = false; render(); fn(x); };
  openPanic({ root: $('#fight'), liquid: wolf(), from: lastTap || { x: innerWidth / 2, y: innerHeight / 2 }, mine: { creature: 'hellwolf', rage: false, rise: 0 }, why: st.settings.why || [], sound: zap, leaveIcon: icon('close'),
    onWin: end(won), onSlip: end(() => triggerSheet('What set it off?', 'slip')), onLeave: end(() => {}) });
}
function won(x) {
  const paid = dayEvents('urge').filter(e => e.res === 'won').length < 4, r = paid ? earn(25, 'urge') : { xp: 0, coins: 0 };
  add({ id: `urge-${Date.now()}-${newCode(5)}`, k: 'urge', res: 'won', secs: x.seconds, ...r }); checks(); celebrate(r, 'You beat it.'); render(); triggerSheet('What set it off?', 'won');
}
function triggerSheet(title, res) { sheet(title, `<div class="stack"><p>${res === 'slip' ? "You didn't lose credits or your streak. One tap here helps you spot the pattern." : 'One tap helps you spot the pattern.'}</p><div class="row">${TRIGGERS.map(x => `<button class="btn small" data-a="${res === 'slip' ? 'slipped' : 'trig'}" data-v="${x}">${x}</button>`).join('')}</div></div>`); }

/* ---------- guides and face check ---------- */
function guideSheet(id, form) {
  const g = GUIDES[id];
  if (!form) return sheet(g.name, `<form data-f="guide" data-id="${id}" class="stack">${g.ask.map(([q, o], i) => `<label class="f"><span>${q}</span><select name="${i}">${o.map((x, j) => `<option value="${j}">${x}</option>`).join('')}</select></label>`).join('')}<button class="btn go">Get my list</button></form>`);
  const a = g.ask.map((_, i) => +form.get(String(i))), flag = g.ask.some((q, i) => q[2] != null && a[i] === q[2]), h = typeof g.habits === 'function' ? g.habits(a) : g.habits;
  sheet(g.name, `<div class="stack lg">${flag ? `<p class="msg care" style="max-width:none"><b>See someone first.</b> ${g.see}</p>` : ''}<section class="stack"><h3>Do this, it's free</h3><ul>${h.map(x => `<li style="margin:0 0 6px">${x}</li>`).join('')}</ul></section>
   ${flag ? '' : `<section><h3>Worth buying, most useful first</h3><ul class="list">${g.items(a).map(p => `<li><span class="n">${p.name}<small>${p.why} ${p.how}${p.avoid ? ` <b>${p.avoid}</b>` : ''}</small></span><a class="btn small" href="${p.link}" target="_blank" rel="noopener noreferrer">Find it</a></li>`).join('')}</ul></section><p class="soft sm">Add one new product at a time and test it on a small spot for a day. Skip anything you're allergic to. Store brands with the same ingredient work too.</p>`}${g.note ? `<p><b>${g.note}</b></p>` : ''}</div>`);
}
let cam = null; const stopCam = () => { cam?.getTracks().forEach(t => t.stop()); cam = null; };
const aiReady = () => (LOCAL ? pc.ai : linkState === 'on');
function faceSheet() {
  sheet('Face check', `<div class="stack"><p>Stand facing a window, no filter, hair back. This looks for things you can change. It does not rate your looks, because those scores are made up.</p>${aiReady() ? `<div id="camwrap" class="stack"><button class="btn go wide" data-a="camon">Use my camera</button><label class="btn wide">Pick a photo<input type="file" accept="image/*" data-face style="position:absolute;opacity:0;width:1px;min-height:1px;height:1px"></label></div><p class="soft sm">Your own PC checks the photo, then it's thrown away. It never goes online.</p>` : `<p class="soft">Photo checking runs on your PC, and it isn't connected right now. You can still do the mirror check.</p>`}<button class="btn wide" data-a="mirror">Do it with a mirror</button></div>`);
}
async function camOn() {
  try { cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 1280 } }); } catch { return toast('No camera access. Allow it in your browser, or pick a photo.'); }
  if (!$('#camwrap')) return stopCam();
  $('#camwrap').innerHTML = '<video class="cam" autoplay playsinline muted></video><button class="btn go wide" data-a="snap">Take the photo</button>'; $('#camwrap video').srcObject = cam;
}
async function checkFace(src, w, h) {
  const k = Math.min(1, 896 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  const image = c.toDataURL('image/jpeg', .85).split(',')[1]; stopCam();
  sheet('Checking your photo', '<div class="stack"><p>Your PC is looking at it. This can take a minute or two.</p></div>');
  let r; try { r = await ask('/api/face', { image }); } catch (e) { return mirrorSheet({}, `The photo check didn't work: ${e.message} Use a mirror instead.`); }
  if (!r.clear_photo) return mirrorSheet({}, "I couldn't see your face clearly in that photo. Try brighter light, or use a mirror.");
  mirrorSheet(r.zones, "Here's what your PC noticed. It makes mistakes, so check each one in a mirror and fix what's wrong.");
}
function mirrorSheet(z = {}, intro = 'Look in a mirror in good light and pick what you see.') { sheet('What do you see?', `<form data-f="face" class="stack"><p>${esc(intro)}</p>${Object.entries(FACE_ZONES).map(([k, [l]]) => `<label class="f"><span>${l}</span><select name="${k}">${LEVELS.map((x, i) => `<option value="${i}" ${z[k] === i ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`).join('')}<button class="btn go">Make my plan</button></form>`); }
function facePlan(fd) {
  const obs = Object.fromEntries(Object.keys(FACE_ZONES).map(k => [k, +fd.get(k)])), last = sum.ev.filter(e => e.k === 'face').at(-1); add({ k: 'face', obs });
  const found = Object.entries(obs).filter(([, v]) => v).sort((a, b) => b[1] - a[1]), ids = [...new Set(found.map(([k]) => FACE_ZONES[k][1]))].slice(0, 3);
  const better = last ? Object.keys(obs).filter(k => obs[k] < last.obs[k]).map(k => FACE_ZONES[k][0].toLowerCase()) : [];
  sheet('Your plan', `<div class="stack">${better.length ? `<p><b>Better than last time:</b> ${better.join(', ')}.</p>` : ''}${ids.length ? `<p>Work on these in order. Stick with it for 4 weeks before judging, then check again.</p>${ids.map(i => `<section class="stack"><h3>${GUIDES[i].name}</h3><p>${(typeof GUIDES[i].habits === 'function' ? GUIDES[i].habits([0, 0, 0, 0]) : GUIDES[i].habits).slice(0, 2).join('. ')}.</p><div>${actBtn({ label: 'Get product ideas', act: 'guide', arg: i })}</div></section>`).join('')}` : '<p>All clear. Keep washing your face twice a day and wear sunscreen outside. Check again in 4 weeks.</p>'}<p class="soft sm">This isn't medical advice. If something hurts, spreads or worries you, show a doctor.</p></div>`);
}

/* ---------- settings ---------- */
function settingsSheet() {
  const s = st.settings;
  sheet('Settings', `<div class="stack lg">
   <section><h3>Your schedule</h3><p class="soft sm">Left is school or work days, right is free days. Clear a time to skip it on those days.</p><form data-f="sched" class="stack"><ul class="list">${s.schedule.filter(t => !t.hidden).map(t => `<li style="flex-wrap:wrap"><span class="n" style="flex-basis:100%">${esc(t.title)}</span><input type="time" style="flex:1" name="t:${t.id}" value="${t.time == null ? '' : C.toInput(t.time)}" aria-label="${esc(t.title)}, school or work days"><input type="time" style="flex:1" name="o:${t.id}" value="${t.off == null ? '' : C.toInput(t.off)}" aria-label="${esc(t.title)}, free days"><button type="button" class="link sm" data-a="rmtask" data-v="${t.id}" aria-label="Remove ${esc(t.title)}">Remove</button></li>`).join('')}</ul><button class="btn go">Save times</button></form>
    <form data-f="addtask" class="stack" style="margin-top:20px"><h3>Add your own</h3><label class="f"><span>What is it?</span><input name="title" maxlength="50" required placeholder="Practice guitar"></label><div class="two"><label class="f"><span>Time</span><input type="time" name="time" required></label><label class="f"><span>Proof</span><select name="kind"><option value="20">20 minute timer</option><option value="5">5 minute timer</option><option value="45">45 minute timer</option><option value="hold">Hold a button</option></select></label></div><button class="btn">Add it</button></form></section>
   ${LOCAL ? `<section class="stack"><h3>iPhone reminders</h3>${s.topic ? `<p>In the free <b>ntfy</b> app, tap plus and type this topic:</p><p class="code">${esc(s.topic)}</p><p class="soft sm">${pc.ntfy ? esc(pc.ntfy) : 'Your PC queues reminders up to 3 days ahead, so they arrive even when it is off.'}</p><div class="row"><button class="btn small" data-a="ntfytest">Send a test</button><button class="btn small" data-a="ntfyoff">Turn off</button></div>` : `<p>Reminders go through ntfy, a free notification service. It sees the reminder text, like "Eat dinner", and nothing else you log.</p><div><button class="btn small go" data-a="ntfyon">Turn on iPhone reminders</button></div>`}</section>` : ''}
   <section class="stack"><h3>Link phone and PC</h3>${st.link ? `<p>${linkState === 'on' ? '<b>Connected.</b> Everything matches.' : 'Waiting for the other device. They match up whenever both are open.'}</p>${LOCAL ? `<p>On your iPhone, open this page in Safari, tap Share, then Add to Home Screen:</p><p><b style="overflow-wrap:anywhere">${SITE}</b></p><img src="icons/qr.svg" alt="QR code for the Season 27 page" width="170" height="170"><p>Then tap "I already set this up on my PC" and type this code:</p><p class="code">${st.link.match(/.{1,4}/g).join('-')}</p>` : ''}<div><button class="btn small" data-a="unlink">Unlink this device</button></div>` : LOCAL ? '<div><button class="btn small go" data-a="newlink">Link my iPhone</button></div>' : '<div><button class="btn small go" data-a="link">Enter the code from my PC</button></div>'}</section>
   ${LOCAL ? `<section class="stack"><h3>PC time</h3><label class="row" style="flex-wrap:nowrap"><input type="checkbox" data-c="watch" ${s.watch ? 'checked' : ''}><span>Count my PC and music time so the coach can nudge me</span></label><p class="soft sm">Only program names and minutes, only on this PC. Never what you type, watch or visit.</p>${pc.usage?.apps?.length ? `<p class="sm">Today: ${pc.usage.apps.slice(0, 5).map(([a, m]) => `${esc(a)} ${m} min`).join(', ')}.</p>` : ''}</section>` : ''}
   <section class="stack"><h3>Workout gear</h3>${seg('gearset', [['none', 'Nothing'], ['dumbbells', 'Dumbbells'], ['gym', 'A gym']], s.profile.gear)}</section>
   <section class="stack"><h3>Your save</h3><div class="row"><button class="btn small" data-a="export">Download a backup</button><label class="btn small">Load a backup<input type="file" accept="application/json,.json" data-import style="position:absolute;opacity:0;width:1px;min-height:1px;height:1px"></label></div></section>
   <button class="link sm" data-a="animals">Who made the fish</button></div>`);
}
const animalsSheet = () => sheet('Who made the fish', `<div class="stack"><p>The 3D models are the work of these artists, shared under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. They were made smaller for phones, and relit here. The artists did not make or approve this app.</p><ul class="list">${[...Object.values(FISH), WOLF].map(p => `<li><span class="n">${p.name}<small>${esc(p.credit[0])}</small></span><a class="btn small" href="${pageOf(p)}" target="_blank" rel="noopener noreferrer">See it</a></li>`).join('')}</ul></div>`);
const newId = t => `x-${t.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20)}-${newCode(3).toLowerCase()}`;
function linkUp() {
  sync?.stop(); sync = null; linkState = 'off'; if (!st.link || !window.Peer) return;
  sync = startSync({ code: st.link, role: LOCAL ? 'pc' : 'ph', state: () => ({ events: st.events, settings: st.settings }), onEvents: takeEvents, onSettings: takeSettings,
    onRpc: (p, b) => (LOCAL && ['/api/coach', '/api/face'].includes(p) ? api(p, b) : Promise.reject(new Error('Not available.'))), onStatus: s => { linkState = s; if (!$('#sheet').open && !st.timer) render(); } });
}

/* ---------- coach ---------- */
async function say(text) {
  text = text.trim(); if (!text || thinking) return;
  const push = m => { st.chat = [...st.chat, m].slice(-40); save(); };
  const ctx = { next: next(), usage: pc.usage }; push({ me: true, text });
  let r = quickReply(text, ctx);
  if (!r) {
    if (aiReady()) {
      thinking = true; go('coach');
      try {
        const a = await ask('/api/coach', { messages: st.chat.filter(m => m.kind !== 'care').slice(-8).map(m => ({ role: m.me ? 'user' : 'assistant', content: m.text })), facts: { time: C.clock(C.minuteOf(Date.now())), next: ctx.next?.title, done: tasks().filter(isDone).map(t => t.title), water: `${dayEvents('water').length} of ${goals().cups} cups`, streak: sum.streak } });
        r = { text: a.reply, acts: [AI_ACTS[a.action]].filter(Boolean) };
      } catch { r = fallback(ctx); }
      thinking = false;
    } else r = fallback(ctx);
  }
  push(r); go('coach');
}

/* ---------- actions ---------- */
const buy = (item, cost, name) => { if (sum.coins < cost) { toast(`${cost - sum.coins} more credits to go.`); return false; } add({ id: `buy-${item}`, k: 'buy', item, cost }); toast(`${name} is yours.`); return true; };
const using = (kind, id) => ({ [KIND[kind].key]: id, ...(kind === 'c' ? { fish: { ...st.settings.fish, [FISH[id].big ? 'big' : 'small']: id } } : {}) });
const ACT = {
  close, go: v => { close(); go(v); }, task: v => { close(); startTask(v); }, settings: settingsSheet, water: () => { close(); drink(); }, food: foodSheet, journal: journalSheet, face: faceSheet, camon: camOn, mirror: () => mirrorSheet(),
  unwater: () => { const w = dayEvents('water').at(-1); if (w) { add({ k: 'undo', ref: w.id }); render(); } }, undo: v => { add({ k: 'undo', ref: v }); render(); },
  walk: () => openOr('walk', { title: 'Go outside and walk', mins: [15, 30] }), clean: () => openOr('clean', { title: 'Clean your room', mins: [10, 20] }), focus: () => openOr('focus', { title: 'Focus round', mins: [25, 45, 60] }), workout: () => { const t = tasks().find(x => x.id === 'workout'); if (t && isDone(t)) return toast('You trained today. Muscle grows on rest, so eat and sleep.'); if (t) return startTask('workout'); openOr('workout', { title: 'Extra workout', mins: [15, 30] }); },
  breathe: () => startTimer({ task: 'breathe', title: 'Slow breathing', mins: 2 }), begin: v => startTimer(JSON.parse(v)),
  urge: panic, slip: () => { close(); triggerSheet('What set it off?', 'slip'); }, nudge: () => toast('Finish what is on your list. This one fills itself.'),
  slipped: v => { const first = !dayEvents('urge').some(e => e.res === 'slip'); add({ k: 'urge', res: 'slip', trigger: v, ...(first ? { xp: 5, coins: 5 } : {}) }); sheet('Logged. Moving on.', `<div class="stack"><p>Slipping once doesn't undo what you've built. Drink some water, then do one small thing.</p>${next() ? `<button class="btn go wide" data-a="task" data-v="${next().id}">${esc(next().title)}</button>` : ''}<button class="btn wide" data-a="journal">Empty my head</button></div>`); },
  trig: v => { const e = sum.ev.filter(x => x.k === 'urge').at(-1); if (e) { add({ k: 'undo', ref: e.id }, { ...e, id: e.id + '-t', trigger: v }); } close(); },
  quit: () => { st.timer = null; quiet(); lock?.release?.(); save(); drawTimer(); render(); }, still: () => { const t = st.timer; t.end += Date.now() - t.heldAt; t.held = null; t.check = checkIn(); save(); drawTimer(true); }, claimtimer: finishTimer,
  ate: v => ate(...FOODS[+v]), say, clearchat: () => { st.chat = []; save(); render(); }, guide: v => guideSheet(v),
  snap: () => { const v = $('#camwrap video'); if (v?.videoWidth) checkFace(v, v.videoWidth, v.videoHeight); },
  train: v => { const t = tasks().find(x => x.id === 'workout'), m = +v; if (t && isDone(t)) return toast('You trained today. Muscle grows on rest, so eat and sleep.'); startTimer(t && C.canStart(t, today(), Date.now()) ? { task: 'workout', title: t.title, mins: m } : { task: 'bonus-workout', title: 'Extra workout', mins: m, free: true }); },
  size: v => { if ((v === 'big') === !!FISH[creature()].big) return tank.tap(); const id = st.settings.fish?.[v]; setSettings({ creature: id && FISH[id] && owns('c', id) ? id : v === 'big' ? 'orca' : 'goldfish' }); plop(v === 'big' ? .5 : 1.3); render(); }, plan: planSheet, three: threeSheet, bonus: bonusSheet, trick: () => { tank.jump(); plop(.7); }, credits: () => go('shop'), bodytab: v => { bodyTab = v; render(); }, ranktab: v => { rankTab = v; if (v === 'scores') loadBoard(); render(); },
  bed: () => { const k = Object.keys(BEDS); bed = k[(k.indexOf(bed) + 1) % k.length]; setBed(bed); drawTimer(true); },
  rename: () => sheet('Name your fish', `<form data-f="petname" class="stack"><label class="f"><span>Name</span><input name="n" maxlength="16" required value="${esc(petName(creature()))}"></label><button class="btn go">Save name</button></form>`, true), animals: animalsSheet,
  treat: v => { const c = +v, id = creature(), was = stageOf(fed(id)); if (sum.coins < c) return; add({ k: 'treat', pet: id, cost: c }); burst(); const grew = stageOf(fed(id)) > was; toast(grew ? 'It grew!' : 'Fed.'); checks(); render(); tank.jump(); if (grew) chime(); },
  sel: v => { const [kind, id] = v.split(':'); sel = { kind, id }; plop(.8); const y = $('#view'); render(); y.scrollTo({ top: 0, behavior: 'smooth' }); }, shoptab: v => { shopTab = v; sel = TABS[v] ? { kind: TABS[v], id: inUse(TABS[v]) } : null; render(); $('#view').scrollTop = 0; },
  aim: v => { shopTab = 'creatures'; go('shop'); sel = { kind: 'c', id: v }; render(); }, useit: v => { const [kind, id] = v.split(':'); if (!owns(kind, id)) return; setSettings(using(kind, id)); burst(); render(); },
  boost: v => { const x = BOOSTS[v]; if (x.blocked() || sum.coins < x.cost) return; add({ k: v, cost: x.cost, ...(v === 'double' ? { until: Date.now() + 3600e3 } : {}) }); burst(); chime(); toast(v === 'double' ? 'Double credits. Go.' : 'Shield up.'); render(); },
  buyit: v => { const [kind, id] = v.split(':'), x = KIND[kind].all[id]; if (!buy(KIND[kind].pre + id, x.price, x.name)) return; setSettings(using(kind, id)); burst(); chime(); render(); tank.jump(); },
  redeem: v => { const x = rewards().find(q => q.id === v); if (!x || sum.coins < x.cost) return; add({ k: 'reward', name: x.name, cost: x.cost }); burst(); chime(); toast(`${x.name}. You earned it.`); render(); }, rmreward: v => { setSettings({ rewards: rewards().filter(x => x.id !== v) }); render(); },
  weigh: () => sheet('Weigh in', `<form data-f="weigh" class="stack"><label class="f"><span>Weight in pounds</span><input name="lb" type="number" step="0.1" min="60" max="500" inputmode="decimal" required></label><button class="btn go">Save weight</button></form>`),
  record: v => sheet(RECORDS[v][0], `<form data-f="record" data-id="${v}" class="stack"><p>${sum.records[v] ? `Your best is ${sum.records[v].n}. ` : ''}Go do it now with clean form, then type the number.</p><label class="f"><span>How many ${RECORDS[v][1]}?</span><input name="n" type="number" min="1" max="2000" inputmode="numeric" required></label><button class="btn go">Save record</button></form>`),
  rmtask: v => { setSettings({ schedule: st.settings.schedule.map(t => (t.id === v ? { ...t, hidden: true } : t)) }); settingsSheet(); toast('Removed.'); },
  ntfyon: () => { setSettings({ topic: `s27-${newCode(14).toLowerCase()}` }); settingsSheet(); }, ntfyoff: () => { setSettings({ topic: null }); settingsSheet(); toast('Phone reminders are off.'); }, ntfytest: async () => { try { await api('/api/ntfy-test', { topic: st.settings.topic }); toast('Sent. Check your phone.'); } catch (e) { toast(e.message); } },
  newlink: () => { st.link = newCode(16); save(); linkUp(); settingsSheet(); }, unlink: () => { st.link = null; save(); linkUp(); settingsSheet(); },
  link: () => sheet('Link to your PC', `<form data-f="link" class="stack"><p>On your PC, open Season 27, then Settings, then Link my iPhone. Keep it open and type the code here.</p>${!standalone && /iPhone|iPad/.test(navigator.userAgent) ? '<p><b>Add this page to your Home Screen first</b> (Share, then Add to Home Screen) and open it from there. Safari and the Home Screen app keep separate saves.</p>' : ''}<label class="f"><span>Code</span><input name="code" autocapitalize="characters" autocomplete="off" required placeholder="ABCD-EFGH-JKMN-PQRS"></label><button class="btn go">Link</button></form>`),
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ events: st.events, settings: st.settings })], { type: 'application/json' })); a.download = `season27-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
};
$('#view').addEventListener('scroll', () => $('#app').classList.toggle('scrolled', $('#view').scrollTop > 8), { passive: true });
// Tap the fish: it ducks under and pops back up. Tap it twice and it jumps.
document.addEventListener('pointerdown', e => { lastTap = { x: e.clientX, y: e.clientY }; });
document.addEventListener('dblclick', e => { if (e.target.closest('.tank,.timer .stage')) tank.jump(); });
document.addEventListener('click', e => {
  const s = e.target.closest('[data-seg]');
  if (s) {
    const k = s.dataset.seg, raw = s.dataset.v, v = /^\d$/.test(raw) ? +raw : raw;
    if (k === 'gearset') { setSettings({ profile: { ...st.settings.profile, gear: v } }); s.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === s)); return; }
    return;
  }
  if (!e.target.closest('button') && e.target.closest('.tank,.timer .stage')) { tank.tap(); plop(.7 + Math.random() * .4); }
  const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a]?.(b.dataset.v);
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, d = new FormData(f);
  ({
    petname: () => { const n = String(d.get('n')).trim(); if (n) setSettings({ names: { ...st.settings.names, [creature()]: n } }); close(); render(); toast(`Hi, ${n}.`); },
    chat: () => { const q = String(d.get('q')); f.reset(); document.activeElement.blur(); say(q); },
    food: () => { const [k, p] = String(d.get('size')).split(',').map(Number); ate(String(d.get('name')).trim(), k, p); },
    journal: () => { const text = String(d.get('text')), care = quickReply(text, {}); add({ k: 'note', text, step: String(d.get('step') || '') }); close(); const t = tasks().find(x => x.id === 'dump'); if (t && !isDone(t) && C.canStart(t, today(), Date.now())) claim(t); else toast('Saved. Let it go for now.'); if (care?.kind === 'care') { st.chat = [...st.chat, care].slice(-40); save(); go('coach'); } },
    weigh: () => { const lb = +d.get('lb'), old = weight(), first = sum.ev.find(x => x.k === 'weight'); add({ k: 'weight', lb }); close(); toast(lb > old ? `Up ${Math.round((lb - old) * 10) / 10} lb.` : 'Weight saved.'); if (first && lb < first.lb * .95) sheet('Quick heads up', '<div class="stack"><p>You are down more than 5% from where you started. If you are eating enough and still losing, tell a parent and see a doctor. It is worth a check.</p></div>'); },
    record: () => { const ex = f.dataset.id, n = +d.get('n'), old = sum.records[ex]?.n || 0, pays = n > old && !sum.ev.some(x => x.k === 'record' && x.ex === ex && x.d === today() && x.xp), r = pays ? earn(15, 'move') : { xp: 0, coins: 0 }; add({ k: 'record', ex, n, ...r }); close(); checks(); n > old ? celebrate(r, `New record: ${n}.`) : toast(`${n}. Your best is still ${old}.`); render(); },
    guide: () => guideSheet(f.dataset.id, d), face: () => facePlan(d), link: () => { const c = cleanCode(d.get('code')); if (c.length !== 16) return toast('The code is 16 letters and numbers.'); st.link = c; save(); linkUp(); close(); toast('Looking for your PC. Keep both open.'); },
    sched: () => { const schedule = st.settings.schedule.map(t => (t.hidden ? t : { ...t, time: C.fromInput(d.get('t:' + t.id)), off: C.fromInput(d.get('o:' + t.id)) })); setSettings({ schedule }); close(); toast('Times saved.'); },
    reward: () => { setSettings({ rewards: [...rewards(), { id: 'r' + newCode(6), name: String(d.get('name')).trim(), cost: Math.max(10, Math.min(5000, Math.round(+d.get('cost')))) }] }); document.activeElement.blur(); render(); toast('Added.'); },
    addtask: () => { const at = C.fromInput(d.get('time')), k = d.get('kind'), title = String(d.get('title')).trim(), mins = +k || 0; setSettings({ schedule: [...st.settings.schedule, { id: newId(title), title, kind: mins ? 'timer' : 'hold', time: at, off: at, xp: mins ? Math.max(8, mins) : 8, ...(mins ? { mins: [mins] } : {}) }] }); settingsSheet(); toast('Added.'); },
  })[f.dataset.f]?.();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.photo) photo(t).finally(() => { t.value = ''; });
  if ('face' in t.dataset && t.files[0]) createImageBitmap(t.files[0]).then(b => checkFace(b, b.width, b.height)).catch(() => toast('That photo would not open. Try a JPG or PNG.'));
  if (t.dataset.c === 'watch') setSettings({ watch: t.checked });
  if ('import' in t.dataset && t.files[0]) t.files[0].text().then(x => { const j = JSON.parse(x); if (!Array.isArray(j.events) || !j.settings?.schedule) throw 0; st.events = C.merge(st.events, j.events); st.settings = { ...j.settings, rev: Date.now() }; recount(); save(); close(); render(); toast('Backup loaded.'); }).catch(() => toast('That file is not a Season 27 backup.'));
});
// Hold buttons: 3 full seconds by touch, mouse or keyboard.
let holding = null;
const drop = () => { if (holding) { clearTimeout(holding.to); holding.b.classList.remove('on'); holding = null; } };
const grab = b => { drop(); b.classList.add('on'); holding = { b, to: setTimeout(() => { const { hold, v } = b.dataset; drop(); const t = tasks().find(x => x.id === v); close(); if (t && (hold === 'held' || hold === 'half')) claim(t, t.xp, hold === 'half'); }, 3000) }; };
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (b) grab(b); });
for (const n of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(n, drop);
document.addEventListener('keydown', e => { const b = e.target.closest?.('[data-hold]'); if (b && !e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); grab(b); } });
document.addEventListener('keyup', drop); document.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });

/* ---------- start ---------- */
async function pollPc() { try { const s = await api('/api/status'); pc = { on: true, ...s }; if (view === 'today' && !$('#sheet').open && !st.timer && !fighting && !isNew()) render(); } catch { pc = { on: false, ai: false, usage: null }; } }
(async () => {
  if (LOCAL) { try { const b = await api('/api/state'); if (b.settings) { st.events = C.merge(st.events, b.events || []); if ((b.settings.rev || 0) > (st.settings?.rev || 0)) st.settings = b.settings; recount(); save(); } } catch { /* helper has no save yet */ } await pollPc(); setInterval(pollPc, 60000); }
  if (st.timer?.task === 'urge') st.timer = null;
  render(); drawTimer(true); linkUp(); setTimeout(() => wolf().warm('hellwolf'), 2500); // so panic mode opens at once
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
