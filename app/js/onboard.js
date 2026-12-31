// The first run. You choose an animal, and it rises out of the black liquid a little with every answer.
// By the time your plan is built, it is all the way out.
import { makeSchedule, fromInput, baseStats, STATS } from './core.js';
import { PETS } from './art.js';
const S = { step: 0, goals: [], back: [], why: [], enough: '', name: '', age: '', lost: 4, picks: null, busyDays: [1, 2, 3, 4, 5], workoutDays: [1, 3, 5], gear: 'none', wake: '06:30', wakeFree: '08:00', busyStart: '08:00', busyEnd: '15:00', weight: '', starter: 'fox' };
const GOALS = [['size', 'Get bigger'], ['face', 'Better skin and teeth'], ['sleep', 'Sleep right'], ['food', 'Eat enough'], ['urge', 'Beat urges'], ['calm', 'Quiet my head'], ['confident', 'Feel confident'], ['grades', 'Higher grades'], ['skill', 'Learn a skill'], ['room', 'Clean room'], ['money', 'Make money'], ['people', 'Be there for people']];
const BACK = [['phone', 'My phone'], ['habit', "A habit I can't quit"], ['routine', 'No routine'], ['quit', 'I start and never finish'], ['alone', 'Nobody holds me to it'], ['lost', "I don't know where to start"]];
const WHY = [['proud', 'Me, to be proud'], ['family', 'My family'], ['free', 'My freedom later'], ['prove', 'Everyone who doubted me'], ['big', 'Something big I want to do']];
// Always in the plan: getting up, meals and sleep. Everything here is a choice.
const HABITS = [['workout', 'Work out', '3 days a week', ['size', 'confident']], ['walk', 'Go outside and walk', 'Rest days', ['calm', 'urge']], ['water', 'Drink water', 'Every day', ['size', 'face']], ['shake', 'Night shake', 'Every day', ['size', 'food']], ['bed', 'Make your bed', 'Photo proof', ['room']], ['clean', 'Clean your room', '10 or 20 min', ['room', 'urge']], ['face', 'Wash your face', '1 min', ['face']], ['teeth', 'Brush your teeth', 'Twice a day', ['face']], ['shower', 'Take a shower', 'Every day', ['face', 'confident']], ['focus', 'Homework or a project', '25 to 60 min', ['grades', 'skill', 'money']], ['screens', 'Screens out of my room', 'Every night', ['urge', 'sleep']], ['dump', 'Empty your head', 'Every night', ['calm', 'sleep']],
  ['x-stretch', 'Stretch', '5 min', ['size']], ['x-sun', 'Get sunlight', '10 min', ['sleep', 'calm']], ['x-cold', 'Cold shower', 'Every morning', ['urge', 'confident']], ['x-read', 'Read', '20 min', ['grades', 'calm']], ['x-skill', 'Practice a skill', '30 min', ['skill', 'money']], ['x-pray', 'Pray or be still', '5 min', ['calm']], ['x-call', 'Talk to someone you love', 'Every day', ['people']]];
const extra = (id, at, off, w) => ({ 'x-stretch': ['Stretch', 'timer', w + 18, 8, [5]], 'x-sun': ['Get sunlight', 'timer', w + 20, 8, [10]], 'x-cold': ['Take a cold shower', 'hold', w + 15, 12], 'x-read': ['Read', 'timer', at - 75, 15, [20]], 'x-skill': ['Practice your skill', 'timer', at - 200, 20, [30]], 'x-pray': ['Pray or be still', 'timer', at - 30, 8, [5]], 'x-call': ['Talk to someone you love', 'hold', at - 150, 10] }[id]);
const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const lostDays = () => Math.round(S.lost * 365 / 24);

export function onboard({ el, icon, esc, hero, done, linkPc, blip, old }) {
  if (old) { const p = old.profile || {}, t = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; Object.assign(S, { weight: p.weight || '', gear: p.gear || S.gear, busyDays: p.busyDays || S.busyDays, workoutDays: p.workoutDays?.length ? p.workoutDays : S.workoutDays, wake: p.wake ? t(p.wake) : S.wake, wakeFree: p.wakeFree ? t(p.wakeFree) : S.wakeFree }); }
  const opt = (g, v, label, kind = 'multi') => { const on = Array.isArray(S[g]) ? S[g].includes(v) : S[g] === v; return `<button type="button" class="opt" data-o="${kind}" data-g="${g}" data-v="${v}" aria-pressed="${on}">${label}</button>`; };
  const chips = (g, l, kind) => `<div class="chips">${l.map(x => opt(g, x[0], x[1], kind)).join('')}</div>`;
  const days = g => `<div class="days">${DAYS.map((d, i) => `<button type="button" class="opt" data-o="multi" data-g="${g}" data-v="${i}" aria-pressed="${S[g].includes(i)}" aria-label="${FULL[i]}">${d}</button>`).join('')}</div>`;
  const field = (k, label, type, more = '') => `<label class="f"><span>${label}</span><input data-k="${k}" type="${type}" value="${esc(S[k])}" ${more}></label>`;
  const say = (h, p = '') => `<div class="ask"><h1>${h}</h1>${p ? `<p class="soft">${p}</p>` : ''}</div>`;
  const drain = () => `<div class="drain" style="--v:${(1 - S.lost / 24).toFixed(3)}"><i class="fill"><b></b><b></b></i><span class="gone"><strong>${lostDays()}</strong> days of 2027 drained</span><span class="left"><strong>${365 - lostDays()}</strong> left to use</span></div>`;
  const STEPS = [
    { big: true, hero: 'dragon', next: 'Begin', html: () => say('2027 is yours to lose', 'A strict daily plan, a real clock, and something alive that grows when you follow through.') },
    { big: true, next: 'Bring it to life', html: () => `${say('Who are you raising?', 'It rises as you answer.')}${chips('starter', Object.entries(PETS).filter(([, c]) => c.starter).map(([k, c]) => [k, c.name]), 'pick')}` },
    { need: () => S.name.trim() && +S.age >= 13 && +S.age < 100, html: () => `${say('What should it call you?')}<div class="two wide1">${field('name', 'First name', 'text', 'maxlength="20" autocomplete="given-name"')}${field('age', 'Age', 'number', 'min="13" max="99" inputmode="numeric"')}</div><p class="soft sm">Age sets your sleep. You need to be 13 or older.</p>` },
    { need: () => S.goals.length, html: () => `${say('What do you want this year?', 'Tap everything that fits.')}${chips('goals', GOALS)}` },
    { need: () => S.back.length, html: () => `${say("What keeps stopping you?", 'This never leaves your devices.')}${chips('back', BACK)}` },
    { need: () => S.why.length, html: () => `${say('Who is it for?', 'It reminds you on bad days.')}${chips('why', WHY)}` },
    { html: () => `${say('How much of your day leaks away?', 'Scrolling, gaming, bad habits.')}<div id="drain">${drain()}</div><input type="range" min="1" max="10" step="1" value="${S.lost}" data-k="lost" aria-label="Hours a day" style="--p:${(S.lost - 1) / 9 * 100}%"><p class="mid" id="lost-t">${S.lost} ${S.lost === 1 ? 'hour' : 'hours'} a day</p>` },
    { need: () => S.enough, html: () => `${say('Most nights, did you do enough?')}${chips('enough', [['most', 'Yes'], ['some', 'Sometimes'], ['rare', 'Rarely'], ['never', 'Never']], 'one')}` },
    { enter: () => { S.picks ||= HABITS.filter(([id, , , g]) => ['bed', 'teeth', 'water', 'workout', 'walk', 'dump'].includes(id) || g.some(x => S.goals.includes(x) && !/^x-/.test(id)) || (/^x-/.test(id) && g.filter(x => S.goals.includes(x)).length > 1)).map(h => h[0]); }, html: () => `${say('Here is your day', 'Built from your answers. Tap to add or drop. Meals and sleep are always in.')}${chips('picks', HABITS)}` },
    { need: () => fromInput(S.wake) != null && fromInput(S.wakeFree) != null, html: () => `${say('When do you get up?', `Bedtime lands ${+S.age >= 18 ? 8 : 9} hours before.`)}<div class="two">${field('wake', 'School or work days', 'time')}${field('wakeFree', 'Free days', 'time')}</div><section class="stack"><h2>School or work days</h2>${days('busyDays')}${S.busyDays.length ? `<div class="two">${field('busyStart', 'Starts', 'time')}${field('busyEnd', 'Ends', 'time')}</div>` : ''}</section>` },
    { need: () => +S.weight >= 60 && +S.weight <= 500 && (!S.picks.includes('workout') || S.workoutDays.length), html: () => `${say('Your body', 'Sets your food, water and training.')}${field('weight', 'Weight in pounds', 'number', 'min="60" max="500" step="0.1" inputmode="decimal"')}${S.picks.includes('workout') ? `<section class="stack"><h2>Training days</h2>${days('workoutDays')}</section>${chips('gear', [['none', 'No gear'], ['dumbbells', 'Dumbbells'], ['gym', 'A gym']], 'pick')}` : ''}` },
    { commit: true, html: () => { const b = baseStats(S); return `${say(`${esc(S.name.trim())}, you start at ${b.all}`, 'Out of 99. It only moves when you do real things.')}<div class="meters">${STATS.map(([k, l]) => `<div><span>${l}</span><b>${b[k]}</b><i class="pips" style="--p:${b[k]}%"></i></div>`).join('')}</div>`; } },
  ];
  const cur = () => STEPS[S.step], ready = () => !cur().need || !!cur().need();
  const foot = () => { const b = el.querySelector('.obfoot .btn'); if (b) b.disabled = !ready(); };
  function render(dir = 1) {
    const s = cur(), n = STEPS.length - 1; s.enter?.(); hero(s.hero || S.starter, S.step === 0 ? 1 : .3 + .7 * Math.max(0, S.step - 1) / (n - 1), !!s.big);
    el.innerHTML = `<div class="ob" style="--dir:${dir}"><div class="obtop">${S.step ? `<button type="button" class="iconbtn" data-o="back" aria-label="Back">${icon('back')}</button>` : ''}<span class="sr" role="progressbar" aria-label="Setup" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(S.step / n * 100)}"></span></div>
      <div class="obbody" id="obbody">${s.html()}</div>
      <div class="obfoot">${s.commit ? '<button type="button" class="btn go big wide hold" data-commit><i></i><span>Hold to start your year</span></button>' : `<button type="button" class="btn go big wide" data-o="next">${s.next || 'Next'}</button>`}${S.step === 0 && linkPc ? '<button type="button" class="link" data-a="link">I already set this up on my PC</button>' : ''}</div></div>`;
    foot();
  }
  function move(d) { if (d > 0 && !ready()) return; S.step = Math.max(0, Math.min(STEPS.length - 1, S.step + d)); render(d); document.querySelector('#view').scrollTop = 0; }
  el.onclick = e => {
    const b = e.target.closest('[data-o]'); if (!b) return; const { o, g, v } = b.dataset; blip();
    if (o === 'next') return move(1); if (o === 'back') return move(-1);
    const val = /^\d$/.test(v) ? +v : v; if (o === 'multi') { S[g] = S[g].includes(val) ? S[g].filter(x => x !== val) : [...S[g], val].sort(); b.setAttribute('aria-pressed', S[g].includes(val)); if (g === 'busyDays' && S[g].length < 2) { render(0); } return foot(); }
    S[g] = val; b.parentElement.querySelectorAll(`[data-g="${g}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); foot(); if (g === 'starter') hero(v, .3, true); if (o === 'one') setTimeout(() => move(1), 320);
  };
  el.oninput = e => { const k = e.target.dataset.k; if (!k) return; S[k] = k === 'lost' ? +e.target.value : e.target.value; if (k === 'lost') { const d = el.querySelector('.drain'); d.style.setProperty('--v', (1 - S.lost / 24).toFixed(3)); d.querySelector('.gone strong').textContent = lostDays(); d.querySelector('.left strong').textContent = 365 - lostDays(); el.querySelector('#lost-t').textContent = `${S.lost} ${S.lost === 1 ? 'hour' : 'hours'} a day`; e.target.style.setProperty('--p', `${(S.lost - 1) / 9 * 100}%`); } foot(); };
  el.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); move(1); } };
  // Hold two seconds to commit.
  let to; const stop = () => { clearTimeout(to); el.querySelector('[data-commit]')?.classList.remove('on'); }, start = b => { if (b.disabled) return; stop(); b.classList.add('on'); to = setTimeout(finish, 2000); };
  el.onpointerdown = e => { const b = e.target.closest('[data-commit]'); if (b) start(b); }; window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop); el.addEventListener('keydown', e => { if (e.target.matches('[data-commit]') && !e.repeat && /^( |Enter)$/.test(e.key)) { e.preventDefault(); start(e.target); } }); el.addEventListener('keyup', stop);
  function finish() {
    el.onclick = el.oninput = el.onkeydown = el.onpointerdown = null; const has = id => S.picks.includes(id), clamp = (v, d) => Math.min(720, Math.max(270, v ?? d));
    const profile = { name: S.name.trim(), age: +S.age, goals: S.goals, wake: clamp(fromInput(S.wake), 390), wakeFree: clamp(fromInput(S.wakeFree), 480), sleepHours: +S.age >= 18 ? 8 : 9, busyDays: S.busyDays, busyStart: fromInput(S.busyStart) ?? 480, busyEnd: fromInput(S.busyEnd) ?? 900, workoutDays: has('workout') ? S.workoutDays : [], weight: +S.weight, gear: S.gear };
    if (profile.busyEnd <= profile.busyStart) profile.busyEnd = profile.busyStart + 420;
    const list = makeSchedule(profile), bed = list.find(t => t.id === 'sleep'), choice = new Set(HABITS.map(h => h[0]).concat('teeth2'));
    for (const t of list) if (choice.has(t.id) && !has(t.id === 'teeth2' ? 'teeth' : t.id)) t.hidden = true;
    for (const id of S.picks.filter(x => x.startsWith('x-'))) { const [title, kind, time, xp, mins] = extra(id, bed.time, 0, profile.wake), [, , off] = extra(id, bed.off, 0, profile.wakeFree); list.push({ id, title, kind, time, off, xp, ...(mins ? { mins } : {}) }); }
    done({ profile, schedule: list.sort((a, b) => a.time - b.time), why: S.why, creature: S.starter, base: baseStats(S), lost: S.lost });
  }
  render(); return { render };
}
