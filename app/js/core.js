// Pure rules shared by the app and the PC helper. No DOM, no storage.
const HOUR = 3600e3;
export const ROLLOVER = 4; // a day ends at 4am, so late nights count for the day they belong to

const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const noon = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };

export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  if (d.getHours() < ROLLOVER) d.setDate(d.getDate() - 1);
  return keyOf(d);
}
export function addDays(key, n) { const d = noon(key); d.setDate(d.getDate() + n); return keyOf(d); }
export const weekday = key => noon(key).getDay();
export const weekKey = key => addDays(key, -((weekday(key) + 6) % 7));
export function minuteOf(ts) {
  const d = new Date(ts), h = d.getHours();
  return (h < ROLLOVER ? h + 24 : h) * 60 + d.getMinutes();
}
export function timeAt(key, mins) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, Math.floor(mins / 60), mins % 60).getTime();
}
export function clock(mins) {
  const h = Math.floor(mins / 60) % 24, m = mins % 60;
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`;
}
export const toInput = mins => `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`;
export function fromInput(s) {
  const m = /^(\d\d):(\d\d)/.exec(s || '');
  if (!m) return null;
  const v = +m[1] * 60 + +m[2];
  return v < ROLLOVER * 60 ? v + 1440 : v;
}
export function seasonDay(key) {
  return Math.round((noon(key) - noon('2027-01-01')) / (24 * HOUR)) + 1;
}

/* ---------- schedule ---------- */
// time = school/work days, off = free days, null = not that kind of day.
export function makeSchedule(p) {
  const w = p.wake, wf = p.wakeFree;
  const bed = w + 1440 - Math.max(8, p.sleepHours) * 60;
  // free-night bedtime follows the next free morning
  const bedF = Math.max(bed, Math.min(bed + 60, wf + 1440 - Math.max(8, p.sleepHours) * 60));
  const busy = p.busyDays.length > 0;
  const end = busy ? p.busyEnd : 14 * 60;
  const lunch = busy ? Math.min(Math.max(12 * 60, p.busyStart + 60), p.busyEnd) : 12 * 60 + 30;
  const t = (id, title, kind, time, off, xp, extra = {}) => ({ id, title, kind, time, off, xp, ...extra });
  const last = (offset, base) => base - offset;
  return [
    t('up', 'Get out of bed', 'hold', w, wf, 15, { window: 30 }),
    t('bed', 'Make your bed', 'photo', w + 5, wf + 5, 10),
    t('water', 'Drink a big glass of water', 'water', w + 8, wf + 8, 5),
    t('face', 'Wash your face', 'timer', w + 10, wf + 10, 8, { mins: [1] }),
    t('teeth', 'Brush your teeth', 'timer', w + 13, wf + 13, 10, { mins: [2] }),
    t('breakfast', 'Eat breakfast', 'food', w + 25, wf + 30, 12),
    t('lunch', 'Eat lunch', 'food', lunch, 12 * 60 + 30, 12),
    t('snack', 'Eat a big snack', 'food', end + 15, 15 * 60, 10),
    t('workout', 'Work out', 'timer', end + 60, 16 * 60, 30, { mins: [15, 30, 45, 60], days: p.workoutDays, move: true }),
    t('walk', 'Go outside and walk', 'timer', end + 60, 16 * 60, 20, { mins: [15, 30], notDays: p.workoutDays, move: true }),
    t('shower', 'Take a shower', 'hold', end + 125, 17 * 60 + 5, 10),
    t('focus', 'Homework or your own project', 'timer', Math.min(end + 145, bed - 210), 17 * 60 + 30, 25, { mins: [25, 45, 60] }),
    t('dinner', 'Eat dinner', 'food', Math.min(end + 215, bed - 180), 18 * 60 + 45, 12),
    t('clean', 'Clean your room', 'timer', last(120, bed), last(120, bedF), 15, { mins: [10, 20] }),
    t('shake', 'Last snack or a shake', 'food', last(90, bed), last(90, bedF), 10),
    t('teeth2', 'Brush and floss', 'timer', last(50, bed), last(50, bedF), 10, { mins: [2] }),
    t('screens', 'Put your screens outside your room', 'hold', last(40, bed), last(40, bedF), 15),
    t('dump', 'Empty your head on paper', 'journal', last(35, bed), last(35, bedF), 10),
    t('sleep', 'Lights out', 'hold', bed, bedF, 15, { window: 30 }),
  ].sort((a, b) => a.time - b.time);
}

export function tasksFor(settings, key) {
  const wd = weekday(key), busy = settings.profile.busyDays.includes(wd);
  return settings.schedule
    .filter(t => !t.hidden && !(t.days && !t.days.includes(wd)) && !(t.notDays && t.notDays.includes(wd)))
    .map(t => ({ ...t, at: busy ? t.time : t.off }))
    .filter(t => t.at != null)
    .sort((a, b) => a.at - b.at);
}
export function statusOf(task, key, now, done) {
  if (done) return 'done';
  const today = dayKey(now);
  if (key !== today) return key < today ? 'missed' : 'later';
  const m = minuteOf(now), win = task.window || 120;
  if (m < task.at - 20) return 'later';
  if (m <= task.at + win) return 'now';
  // After that it pays half for a while, then it is gone. Nobody gets out of bed at 6pm for points.
  return m <= task.at + win + (task.window ? 30 : 180) ? 'late' : 'missed';
}
// How early a task can be started. Working out early is fine, "lights out" at noon is not.
export function canStart(task, key, now) {
  if (key !== dayKey(now)) return false;
  const early = task.move || task.id === 'focus' || task.id === 'clean' ? 720 : task.kind === 'food' ? 75 : 20;
  return minuteOf(now) >= task.at - early && statusOf(task, key, now, false) !== 'missed';
}
export function pickNow(tasks, key, now, isDone) {
  const open = tasks.filter(t => !isDone(t));
  const of = s => open.filter(t => statusOf(t, key, now, false) === s);
  return of('now')[0] || of('later')[0] || of('late').at(-1) || null;
}

/* ---------- event log ---------- */
export function merge(a, b) {
  const map = new Map(a.map(e => [e.id, e]));
  for (const e of b) if (validEvent(e) && !map.has(e.id)) map.set(e.id, e);
  return [...map.values()].sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1));
}
export function validEvent(e) {
  return !!e && typeof e.id === 'string' && e.id.length < 80 && Number.isFinite(e.t)
    && /^\d{4}-\d\d-\d\d$/.test(e.d) && typeof e.k === 'string'
    && ['xp', 'coins', 'cost'].every(f => e[f] === undefined || (Number.isFinite(e[f]) && e[f] >= 0 && e[f] <= 5000));
}
export function live(events) {
  const gone = new Set(events.filter(e => e.k === 'undo').map(e => e.ref));
  return events.filter(e => e.k !== 'undo' && !gone.has(e.id));
}

// On-time tasks in a row today. A late or missed one resets it.
export function comboOf(tasks, ev, key, now) {
  const done = new Map(ev.filter(e => e.k === 'done' && e.d === key).map(e => [e.task, e]));
  let n = 0;
  for (const t of tasks) { const e = done.get(t.id); if (e) n = e.late ? 0 : n + 1; else if (['late', 'missed'].includes(statusOf(t, key, now, false))) n = 0; }
  return n;
}

// Three small goals a day: one for the body, one for work, one for the head. Same date, same three, on every device.
const QUESTS = [
  [['water', 'Drink 6 cups', 6, 'water'], ['meals', 'Eat 4 times', 4, 'food'], ['move', 'Move 20 minutes', 20, 'walk']],
  [['focus', 'Focus 25 minutes', 25, 'focus'], ['score', 'Score 120 points', 120, ''], ['clean', 'Clean 10 minutes', 10, 'clean']],
  [['breathe', 'Breathe 2 minutes', 1, 'breathe'], ['ontime', '8 tasks on time', 8, ''], ['mind', 'Empty your head', 1, 'journal']],
];
export const QUEST_PRIZE = 60;
export function questsFor(key, ev) {
  const n = seasonDay(key) + 3e3, day = ev.filter(e => e.d === key), mins = on => day.reduce((a, e) => a + (e.on === on ? e.mins || 0 : 0), 0), count = k => day.filter(e => e.k === k).length;
  const at = { water: () => count('water'), meals: () => count('food'), move: () => mins('move'), focus: () => mins('focus'), clean: () => mins('clean'), score: () => day.reduce((a, e) => a + (e.xp || 0), 0), breathe: () => count('breathe'), ontime: () => day.filter(e => e.k === 'done' && !e.late).length, mind: () => count('note') };
  return QUESTS.map((g, i) => { const [id, title, need, act] = g[(n + Math.floor(n / 3) * i) % 3], have = Math.min(need, at[id]()); return { id, title, need, act, have, done: have >= need }; });
}

/* ---------- your four stats ---------- */
export const STATS = [['body', 'Body'], ['focus', 'Focus'], ['discipline', 'Discipline'], ['calm', 'Calm']];
const mean = o => ({ ...o, all: Math.round(STATS.reduce((n, [k]) => n + o[k], 0) / 4) });
// Starting numbers out of the setup answers: fewer lost hours and fewer blockers start you higher.
export function baseStats({ lost = 4, back = [], enough = 'some', goals = [] }) {
  const has = x => back.includes(x) ? 1 : 0, e = { most: 10, some: 4, rare: -2, never: -6 }[enough] ?? 0, fix = v => Math.round(Math.max(18, Math.min(70, v)));
  return mean({ body: fix(48 + e - (goals.includes('size') ? 6 : 0) - (goals.includes('sleep') ? 4 : 0) - (goals.includes('food') ? 4 : 0)), focus: fix(58 + e - lost * 2.4 - has('phone') * 6 - (goals.includes('grades') ? 4 : 0)), discipline: fix(50 + e - has('routine') * 8 - has('quit') * 7 - has('habit') * 4), calm: fix(52 + e - has('habit') * 6 - has('lost') * 4 - (goals.includes('calm') ? 7 : 0)) });
}
const PACE = { body: 1100, focus: 130, discipline: 1300, calm: 260 }; // real actions it takes to close most of the gap to 99
export function statCounts(ev) {
  const n = { body: 0, focus: 0, discipline: 0, calm: 0 };
  for (const e of ev) {
    if (e.k === 'food' || e.k === 'water') n.body++; if (e.on === 'move') n.body += 6; if (e.on === 'focus') n.focus++;
    if (e.k === 'done' && !e.late) n.discipline++; if (e.k === 'breathe' || e.k === 'note') n.calm++; if (e.k === 'urge' && e.res === 'won') n.calm += 2;
  }
  return n;
}
export const statsOf = (base, n) => mean(Object.fromEntries(STATS.map(([k]) => [k, Math.round(base[k] + (99 - base[k]) * (1 - Math.exp(-n[k] / PACE[k])))])));

/* ---------- trophies ---------- */
export const TROPHY_PRIZE = 50;
const n = (ev, k, f = () => true) => ev.filter(e => e.k === k && f(e)).length;
const TROPHIES = [
  ['first', 'First step', 'Finish one task', 1, s => n(s.ev, 'done')], ['clear', 'Clean sweep', 'Clear a whole day', 1, s => s.cleared.size],
  ['week', 'Seven', 'Reach a 7 day streak', 7, s => s.longest], ['month', 'Thirty', 'Reach a 30 day streak', 30, s => s.longest], ['hundred', 'One hundred', 'Reach a 100 day streak', 100, s => s.longest],
  ['urge1', 'Stood up to it', 'Win panic mode once', 1, s => n(s.ev, 'urge', e => e.res === 'won')], ['urge25', 'In charge', 'Win panic mode 25 times', 25, s => n(s.ev, 'urge', e => e.res === 'won')],
  ['lift10', 'Warmed up', 'Train 10 times', 10, s => n(s.ev, 'done', e => e.task === 'workout')], ['lift100', 'Built', 'Train 100 times', 100, s => n(s.ev, 'done', e => e.task === 'workout')],
  ['water', 'Deep well', 'Drink 250 cups', 250, s => n(s.ev, 'water')], ['meals', 'Fed', 'Log 200 meals', 200, s => n(s.ev, 'food')],
  ['focus', 'Locked', 'Focus for 20 hours', 20, s => Math.floor(s.ev.reduce((a, e) => a + (e.on === 'focus' ? e.mins || 0 : 0), 0) / 60)], ['mind', 'Clear head', 'Empty your head 30 times', 30, s => n(s.ev, 'note')],
  ['pets', 'Keeper', 'Own 5 animals', 5, s => [...s.owned].filter(x => !/^(fin|sc)-/.test(x)).length], ['grown', 'Full size', 'Grow an animal all the way', 900, s => Math.max(0, ...Object.values(s.pets))],
  ['best', 'Big day', 'Score 400 in one day', 400, s => Math.max(0, ...Object.values(s.days))],
];
export const trophiesOf = s => TROPHIES.map(([id, name, text, need, f]) => { const have = Math.min(need, f(s)); return { id, name, text, need, have, done: have >= need }; });

export const DAY_TARGET = 200;
export function levelOf(xp) {
  let level = 1, need = 200, left = xp;
  while (left >= need) { left -= need; level++; need = 200 + (level - 1) * 60; }
  return { level, into: left, need };
}

export function summarize(events, now = Date.now()) {
  const ev = live(events), today = dayKey(now), week = weekKey(today);
  const days = {}, weeks = {}, pets = {}, owned = new Set(), records = {}, cleared = new Set(), bosses = new Set(), shields = [];
  let coins = 0, xp = 0;
  for (const e of ev) {
    coins += (e.coins || 0) - (e.cost || 0);
    if (e.xp) {
      xp += e.xp;
      days[e.d] = (days[e.d] || 0) + e.xp;
      const wk = weekKey(e.d); weeks[wk] = (weeks[wk] || 0) + e.xp;
    }
    if (e.k === 'shield') shields.push(e.d);
    if (e.k === 'buy') owned.add(e.item);
    if (e.k === 'treat') pets[e.pet] = (pets[e.pet] || 0) + e.cost;
    if (e.k === 'record' && e.n > (records[e.ex]?.n || 0)) records[e.ex] = { n: e.n, d: e.d };
    if (e.k === 'clear') cleared.add(e.d);
    if (e.k === 'boss') bosses.add(e.week);
  }
  const past = Object.entries(days).filter(([d]) => d !== today).sort((a, b) => b[1] - a[1]);
  const best = past[0] ? { d: past[0][0], xp: past[0][1] } : null;
  const s = streaks(cleared, today, shields);
  return {
    ev, coins: Math.max(0, Math.floor(coins)), xp, days, weeks, pets, owned, records, cleared, bosses,
    today: days[today] || 0, best, streak: s.current, longest: s.longest, shields: s.shields, double: ev.reduce((n, e) => (e.k === 'double' && e.until > now && e.t <= now + 60e3 ? Math.max(n, e.until) : n), 0), ...levelOf(xp),
    bestWeek: Math.max(0, ...Object.values(weeks)), week, weekXp: weeks[week] || 0,
    lastWeekXp: weeks[addDays(week, -7)] || 0,
  };
}

// One missed day in any 7 is forgiven. After that a streak shield, bought before the miss, takes the hit.
export function streaks(cleared, today, shields = []) {
  const keys = [...cleared].sort(), bag = [...shields].sort();
  if (!keys.length) return { current: 0, longest: 0, shields: bag.length };
  let run = 0, longest = 0, lastMiss = null;
  for (let k = keys[0]; k <= today; k = addDays(k, 1)) {
    if (cleared.has(k)) run++;
    else if (k !== today && run) {
      if (lastMiss === null || addDays(lastMiss, 7) <= k) lastMiss = k;
      else if (bag[0] <= k) bag.shift();
      else { run = 0; lastMiss = null; }
    }
    longest = Math.max(longest, run);
  }
  return { current: run, longest, shields: bag.length };
}

export function ghostScore(ev, best, now) {
  if (!best) return 0;
  const m = minuteOf(now);
  return ev.reduce((n, e) => n + (e.d === best.d && e.xp && minuteOf(e.t) <= m ? e.xp : 0), 0);
}

export function reward(xp, { late = false, streak = 0, perk = 0, double = false } = {}) {
  const base = Math.round(late ? xp / 2 : xp);
  return { xp: base, coins: Math.round(base * (1 + Math.min(streak, 10) * 0.05 + perk) * (double ? 2 : 1)) };
}
export function timerXp(task, mins) {
  if (task.move) return Math.round(mins * 2);
  if (task.id === 'focus' || task.free) return Math.round(mins * 1.2);
  return task.xp;
}
export function isCleared(tasks, isDone) {
  return tasks.length > 0 && tasks.filter(isDone).length / tasks.length >= 0.7;
}

// Beat last week by 5%, inside sane limits.
export function bossFor(week, lastWeekXp) {
  return { hp: Math.min(2200, Math.max(700, Math.round(lastWeekXp * 1.05 / 10) * 10)), prize: 150 };
}

/* ---------- body numbers ---------- */
export function targets(profile, weightLb, workoutToday) {
  const kg = weightLb / 2.2046;
  const cups = Math.min(12, Math.max(6, Math.round(kg * 35 / 237)) + (workoutToday ? 2 : 0));
  const kcal = Math.round((kg * 45 + 350) / 50) * 50;
  return { cups, kcal, protein: Math.round(kg * 1.6 / 5) * 5 };
}

/* ---------- reminders ---------- */
// The hour urges show up most, once there are at least 3 in the same two-hour stretch.
export function riskHour(events) {
  const n = {};
  for (const e of live(events)) if (e.k === 'urge') { const h = Math.floor(minuteOf(e.t) / 120) * 2; n[h] = (n[h] || 0) + 1; }
  const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return top && top[1] >= 3 ? +top[0] : null;
}
export function reminders(state, key, now = Date.now()) {
  const done = new Set(live(state.events).filter(e => e.k === 'done' && e.d === key).map(e => e.task));
  const groups = [];
  for (const t of tasksFor(state.settings, key)) {
    if (done.has(t.id)) continue;
    const g = groups.at(-1);
    if (g && t.at - g.at <= 15) g.items.push(t); else groups.push({ at: t.at, items: [t] });
  }
  const out = groups.map(g => ({
    id: `${key}-${g.items[0].id}`, at: timeAt(key, g.at), title: g.items[0].title,
    body: g.items.length > 1 ? `Then: ${g.items.slice(1).map(t => t.title.toLowerCase()).join(', ')}.` : 'Open Season 27 to score it.',
  }));
  const risk = riskHour(state.events);
  if (risk != null) out.push({ id: `${key}-move`, at: timeAt(key, risk * 60), title: 'Change rooms for ten minutes', body: 'Get water, step outside, or talk to someone.' });
  return out.filter(r => r.at > now).sort((a, b) => a.at - b.at);
}
