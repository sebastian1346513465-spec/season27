// First open: one screen, then you are on your dashboard. Everything here can be changed later in settings.
import { makeSchedule, fromInput, toInput, baseStats } from './core.js';
const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function onboard({ el, esc, done, linkPc, fish, old }) {
  const p = old?.profile || {}, S = { creature: 'goldfish', name: p.name || '', age: p.age || '', weight: p.weight || '', wake: toInput(p.wake || 390), start: toInput(p.busyStart || 480), end: toInput(p.busyEnd || 900), busy: p.busyDays || [1, 2, 3, 4, 5], train: p.workoutDays?.length ? p.workoutDays : [1, 3, 5] };
  const field = (k, label, type, more = '') => `<label class="f"><span>${label}</span><input data-k="${k}" type="${type}" value="${esc(S[k])}" ${more}></label>`;
  const days = (g, label) => `<fieldset><legend>${label}</legend><div class="days">${DAYS.map((d, i) => `<button type="button" class="opt" data-day="${g}" data-v="${i}" aria-pressed="${S[g].includes(i)}" aria-label="${FULL[i]}">${d}</button>`).join('')}</div></fieldset>`;
  el.innerHTML = `<div class="setup"><div class="tile tank"></div><form class="stack" id="setup"><div class="row spread"><h1>Set up your day</h1><div class="duo" role="group" aria-label="Your fish">${[['goldfish', 'Small fish'], ['orca', 'Big fish']].map(([k, l]) => `<button type="button" data-fish="${k}" aria-pressed="${S.creature === k}">${l}</button>`).join('')}</div></div>
    ${field('name', 'First name', 'text', 'maxlength="20" autocomplete="given-name" required')}
    <div class="two">${field('age', 'Age (13 or older)', 'number', 'min="13" max="99" inputmode="numeric" required')}${field('weight', 'Weight in pounds', 'number', 'min="60" max="500" step="0.1" inputmode="decimal" required')}</div>
    <div class="three">${field('wake', 'Wake up', 'time', 'required')}${field('start', 'School starts', 'time', 'required')}${field('end', 'School ends', 'time', 'required')}</div>
    ${days('busy', 'School or work days')}${days('train', 'Training days')}
    <button class="btn go big">Open my dashboard</button>${linkPc ? '<button type="button" class="link mid" data-a="link">I already set this up on my PC</button>' : ''}</form></div>`;
  el.oninput = e => { const k = e.target.dataset.k; if (k) S[k] = e.target.value; };
  el.onclick = e => {
    const f = e.target.closest('[data-fish]'), d = e.target.closest('[data-day]');
    if (f) { S.creature = f.dataset.fish; el.querySelectorAll('[data-fish]').forEach(b => b.setAttribute('aria-pressed', b === f)); fish(S.creature); }
    if (d) { const g = d.dataset.day, v = +d.dataset.v; S[g] = S[g].includes(v) ? S[g].filter(x => x !== v) : [...S[g], v].sort(); d.setAttribute('aria-pressed', S[g].includes(v)); }
  };
  el.querySelector('#setup').onsubmit = e => {
    e.preventDefault(); e.stopPropagation(); el.oninput = el.onclick = null; const wake = Math.min(720, Math.max(270, fromInput(S.wake) ?? 390)), start = fromInput(S.start) ?? 480, end = fromInput(S.end) ?? 900;
    const profile = { gear: 'none', goals: [], ...p, name: S.name.trim(), age: +S.age, wake, wakeFree: Math.min(720, wake + 90), sleepHours: +S.age >= 18 ? 8 : 9, busyDays: S.busy, busyStart: start, busyEnd: end <= start ? start + 420 : end, workoutDays: S.train, weight: +S.weight };
    done({ profile, schedule: makeSchedule(profile), why: old?.why || [], creature: S.creature, base: baseStats({}) });
  };
  return {};
}
