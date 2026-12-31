// Panic mode: the urge is a red liquid enemy with 100 health. Punch it, out-think it, or sweat it out.
// Falling-block play and short exercise are both used because studies found they weaken cravings.
const TIPS = ['Stand up.', 'Open the door.', 'Drink cold water.', 'Go where people are.', 'It peaks, then it fades.', 'Lights on.', 'Cold water on your face.', 'You are winning.'];
const SHAPES = ['....1111........', '.1..111.........', '11..11..........', '1...111.........', '..1.111.........', '.11.11..........', '11...11.........'];
const RED = '#FF1F3D', PACE = .56; // health per second you can take off, at most

export function openPanic({ root, liquid, mine, from, sound, onWin, onSlip, onLeave, leaveIcon }) {
  let hp = 100, dealt = 0, mode = 'punch', raf = 0, over = false, reps = 0, lastRep = 0, hits = 0, lines = 0;
  const used = new Set(), t0 = performance.now(); let last = t0, active = 0;
  root.innerHTML = `<div class="panic" role="dialog" aria-label="Panic mode">
    <div class="ptop"><button class="x" data-leave aria-label="Leave">${leaveIcon}</button><div class="tube red" style="--v:.999"><i></i><span>The urge</span><span class="hp">100</span></div><p class="tip">${TIPS[0]}</p></div>
    <div class="arena"><div class="stage"></div><canvas class="blocks" hidden tabindex="0" aria-label="Falling blocks. Arrow keys move and turn, or swipe and tap."></canvas><button class="reps" hidden><strong>0</strong><span>Push-ups: phone on the floor, tap it with your nose.<br>Squats: tap after each one, or hit space.</span></button></div>
    <div class="pbot"><div class="seg tabs" role="group" aria-label="How to fight">${[['punch', 'Punch it'], ['stack', 'Blocks'], ['move', 'Sweat']].map(([k, l]) => `<button data-m="${k}" aria-pressed="${k === 'punch'}">${l}</button>`).join('')}</div><button class="link" data-slip>I slipped</button></div></div>`;
  root.hidden = false; const $ = s => root.querySelector(s), stage = $('.stage'), cv = $('.blocks'), rep = $('.reps');
  stage.prepend(liquid.el); liquid.set({ creature: 'skull', look: 0, tint: [1, .05, .11], stage: 3, energy: 1, number: false, breathe: false, scale: 1.08 });
  root.firstChild.style.setProperty('--x', `${from.x}px`); root.firstChild.style.setProperty('--y', `${from.y}px`);

  // Damage is capped by time, so mashing cannot finish it in under about three minutes.
  const room = () => active * PACE + 5 - dealt;
  function hurt(n) {
    if (over) return; const d = Math.min(n, Math.max(0, room())); used.add(mode); if (d <= 0) return;
    dealt += d; hp = Math.max(0, 100 - dealt); show(); if (hp <= 0) win();
  }
  function show() { $('.tube').style.setProperty('--v', (hp / 100).toFixed(3)); $('.hp').textContent = Math.ceil(hp); liquid.set({ energy: .25 + hp / 100 * .75, scale: .42 + hp / 100 * .63 }); }
  function splash(x, y, n = 5) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < n; i++) { const d = document.createElement('i'), z = 6 + Math.random() * 16, a = Math.random() * 6.28, r = 60 + Math.random() * 130; d.className = 'drop red'; d.style.cssText = `width:${z}px;height:${z}px`; document.body.append(d); d.animate([{ transform: `translate(${x}px,${y}px) scale(1)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * r}px,${y + Math.sin(a) * r + 70}px) scale(.1)`, opacity: .9 }], { duration: 480 + Math.random() * 260, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => d.remove(); }
  }
  stage.addEventListener('pointerdown', e => { if (mode !== 'punch') return; e.stopPropagation(); hits++; liquid.poke(e.clientX, e.clientY, .5); splash(e.clientX, e.clientY); sound('punch', hits % 6); navigator.vibrate?.(18); hurt(1.1); stage.animate([{ transform: `translate(${(Math.random() - .5) * 18}px,${(Math.random() - .5) * 14}px) scale(.96)` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' }); });
  const doRep = () => { const now = performance.now(); if (now - lastRep < 750) return; lastRep = now; reps++; rep.querySelector('strong').textContent = reps; sound('punch', reps % 6); hurt(4); rep.animate([{ background: '#5a0a16' }, { background: '#17070a' }], { duration: 400 }); if (reps % 10 === 0) sound('win'); };
  rep.addEventListener('pointerdown', e => { e.preventDefault(); doRep(); });

  /* falling blocks */
  const W = 9, H = 14, g = cv.getContext('2d'); let board = Array.from({ length: H }, () => Array(W).fill(0)), piece, drop = 0, flash = [], acc = 0;
  const cells = p => { const out = []; for (let i = 0; i < 16; i++) if (p.s[i] === '1') out.push([p.x + i % 4, p.y + (i >> 2)]); return out; };
  const fits = p => cells(p).every(([x, y]) => x >= 0 && x < W && y < H && (y < 0 || !board[y][x]));
  const fresh = () => { piece = { s: SHAPES[Math.floor(Math.random() * SHAPES.length)], x: 3, y: -1 }; if (!fits(piece)) { board = board.map((r, y) => (y < H / 2 + 2 ? Array(W).fill(0) : r)); piece.y = -1; } };
  const turn = s => { const n = s[1] === '1' && s.startsWith('11..11') ? 2 : s.startsWith('....1111') || s.includes('1111') || /^(..1.){4}$/.test(s) ? 4 : 3; if (n === 2) return s; const o = Array(16).fill('.'); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o[x * 4 + (n - 1 - y)] = s[y * 4 + x]; return o.join(''); };
  const shift = dx => { const p = { ...piece, x: piece.x + dx }; if (fits(p)) { piece = p; sound('tick'); } };
  const spin = () => { const s = turn(piece.s); for (const k of [0, -1, 1, -2, 2]) { const p = { ...piece, s, x: piece.x + k }; if (fits(p)) { piece = p; sound('tick'); return; } } };
  function fall(hard) {
    do { const p = { ...piece, y: piece.y + 1 }; if (fits(p)) piece = p; else { land(); return; } } while (hard);
  }
  function land() {
    for (const [x, y] of cells(piece)) if (y >= 0) board[y][x] = 1;
    const full = board.map((r, y) => (r.every(Boolean) ? y : -1)).filter(y => y >= 0);
    if (full.length) { lines += full.length; flash = full.map(y => [y, 1]); board = board.filter((_, y) => !full.includes(y)); while (board.length < H) board.unshift(Array(W).fill(0)); sound('win'); const b = cv.getBoundingClientRect(); splash(b.left + b.width / 2, b.top + b.height * full[0] / H, 14); hurt(9 * full.length); } else { sound('punch', 1); hurt(2.2); }
    fresh();
  }
  function paint() {
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!w) return; if (cv.width !== Math.round(w * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
    const s = cv.width / W; g.clearRect(0, 0, cv.width, cv.height);
    // Neighbouring cells join up so the pile looks poured, not stacked.
    const blob = (list, color) => { const set = new Set(list.map(([x, y]) => x + ',' + y)), r = s * .36, m = s * .05; g.fillStyle = color; for (const [x, y] of list) { g.beginPath(); g.roundRect(x * s + m, y * s + m, s - 2 * m, s - 2 * m, r); g.fill(); if (set.has(x + 1 + ',' + y)) g.fillRect((x + .5) * s, y * s + m, s, s - 2 * m); if (set.has(x + ',' + (y + 1))) g.fillRect(x * s + m, (y + .5) * s, s - 2 * m, s); if (set.has(x + 1 + ',' + y) && set.has(x + ',' + (y + 1)) && set.has(x + 1 + ',' + (y + 1))) g.fillRect((x + .5) * s, (y + .5) * s, s, s); } };
    const pile = []; board.forEach((r, y) => r.forEach((c, x) => c && pile.push([x, y]))); blob(pile, '#fff');
    let gh = { ...piece }; while (fits({ ...gh, y: gh.y + 1 })) gh.y++; blob(cells(gh), '#4d0a17'); blob(cells(piece), RED);
    for (const f of flash) { g.fillStyle = `rgba(255,255,255,${f[1]})`; g.fillRect(0, f[0] * s, cv.width, s); f[1] -= .06; } flash = flash.filter(f => f[1] > 0);
  }
  fresh();
  let sw = null;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); sw = { x: e.clientX, y: e.clientY, moved: false, t: performance.now() }; });
  cv.addEventListener('pointermove', e => { if (!sw) return; const s = cv.clientWidth / W, dx = e.clientX - sw.x, dy = e.clientY - sw.y; if (Math.abs(dx) > s * .8) { shift(Math.sign(dx)); sw.x += Math.sign(dx) * s * .8; sw.moved = true; } else if (dy > s) { fall(); sw.y += s; sw.moved = true; sw.down = (sw.down || 0) + 1; } });
  cv.addEventListener('pointerup', e => { if (!sw) return; if (!sw.moved) spin(); else if (sw.down > 2 && performance.now() - sw.t < 230) fall(true); sw = null; });
  const key = e => {
    if (e.target.closest?.('.seg,.link') && (e.key === ' ' || e.key === 'Enter')) return;
    if (mode === 'stack') { const f = { ArrowLeft: () => shift(-1), ArrowRight: () => shift(1), ArrowUp: spin, ArrowDown: () => fall(), ' ': () => fall(true) }[e.key]; if (f) { e.preventDefault(); f(); } }
    else if (e.key === ' ' && !e.repeat) { e.preventDefault(); if (mode === 'move') doRep(); else { const b = stage.getBoundingClientRect(); stage.dispatchEvent(new PointerEvent('pointerdown', { clientX: b.left + b.width * (.35 + Math.random() * .3), clientY: b.top + b.height * (.35 + Math.random() * .3), bubbles: false })); } }
  };
  document.addEventListener('keydown', key);
  root.onclick = e => {
    const m = e.target.closest('[data-m]'); if (m) { mode = m.dataset.m; root.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b === m)); stage.classList.toggle('mini', mode !== 'punch'); cv.hidden = mode !== 'stack'; rep.hidden = mode !== 'move'; if (mode === 'stack') cv.focus({ preventScroll: true }); sound('tick'); }
    if (e.target.closest('[data-slip]')) { stop(); onSlip(); }
    if (e.target.closest('[data-leave]')) { stop(); onLeave(); }
    const w = e.target.closest('[data-done]'); if (w) { stop(); onWin({ used: used.size, seconds: Math.round(active), hits, reps, lines }); }
  };
  function win() {
    over = true; sound('win'); setTimeout(() => sound('win'), 260); const b = stage.getBoundingClientRect(); splash(b.left + b.width / 2, b.top + b.height / 2, 34);
    liquid.set({ ...mine, energy: .3, scale: 1 }); stage.classList.remove('mini'); cv.hidden = rep.hidden = true; root.firstChild.classList.add('won');
    const bits = [hits && `${hits} hits`, lines && `${lines} lines`, reps && `${reps} reps`].filter(Boolean).join(', '), m = Math.floor(active / 60), s = Math.round(active % 60);
    $('.pbot').innerHTML = `<h1>You beat it.</h1><p class="soft">${m}:${String(s).padStart(2, '0')}${bits ? `. ${bits}.` : ''}</p><p class="soft">Now change rooms before you sit back down.</p><button class="btn go big wide" data-done>Collect credits</button>`; $('[data-done]').focus();
  }
  function stop() { over = true; cancelAnimationFrame(raf); clearInterval(tips); document.removeEventListener('keydown', key); root.onclick = null; root.hidden = true; root.innerHTML = ''; liquid.set({ ...mine, scale: 1 }); }
  let ti = 0; const tips = setInterval(() => { if (!over) $('.tip').textContent = TIPS[++ti % TIPS.length]; }, 9000);
  const loop = now => {
    raf = requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; if (over) return; active += dt; hurtPassive(dt);
    if (mode === 'stack') { acc += dt; const speed = Math.max(.28, .72 - active / 600); if (acc > speed) { acc = 0; fall(); } paint(); }
  };
  // Just staying here wears it down too, slowly.
  let quiet = 0; const hurtPassive = dt => { quiet += dt; if (quiet > 1) { quiet = 0; const m = mode; const had = used.has(m); hurt(.12); if (!had) used.delete(m); } };
  raf = requestAnimationFrame(loop);
}

// Particle backdrops for the creature.
export const SCENES = { dust: { name: 'Dust', price: 0 }, stars: { name: 'Stars', price: 150 }, rain: { name: 'Rain', price: 250 }, snow: { name: 'Snow', price: 350 }, warp: { name: 'Warp', price: 500 } };
export function makeScene() {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'backdrop'; cv.setAttribute('aria-hidden', 'true'); let mode = 'dust', last = 0, t = 0; const still = matchMedia('(prefers-reduced-motion: reduce)');
  const P = Array.from({ length: 130 }, () => ({ x: Math.random(), y: Math.random(), z: .2 + Math.random() * .8, a: Math.random() * 6.28 }));
  const N = { dust: 34, stars: 130, rain: 95, snow: 80, warp: 120 }; let drawn = '';
  const frame = now => {
    requestAnimationFrame(frame); if (document.hidden || !cv.isConnected || now - last < 32) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || (still.matches && drawn === mode + w)) return; drawn = mode + w;
    const dt = Math.min(.06, (now - last) / 1000); last = now; t += dt; const k = Math.min(1.5, devicePixelRatio || 1); if (cv.width !== Math.round(w * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); } if (cv.height !== Math.round(h * k)) cv.height = Math.round(h * k);
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round';
    for (const p of P.slice(0, N[mode])) {
      if (mode === 'warp') { p.z -= dt * .34; if (p.z < .03) { p.z = 1; p.x = Math.random(); p.y = Math.random(); } const q = 1 / p.z, x = w / 2 + (p.x - .5) * w * q * .6, y = h / 2 + (p.y - .5) * h * q * .6, q2 = 1 / (p.z + .035); g.globalAlpha = Math.min(.8, (1 - p.z) * .9); g.lineWidth = Math.min(2.2, .5 * q); g.beginPath(); g.moveTo(x, y); g.lineTo(w / 2 + (p.x - .5) * w * q2 * .6, h / 2 + (p.y - .5) * h * q2 * .6); g.stroke(); continue; }
      if (mode === 'rain') { p.y += dt * (1.1 + p.z); if (p.y > 1.05) { p.y = -.08; p.x = Math.random(); } g.globalAlpha = .12 + p.z * .28; g.lineWidth = p.z * 1.3; g.beginPath(); g.moveTo(p.x * w, p.y * h); g.lineTo(p.x * w - 2, p.y * h + 12 + p.z * 20); g.stroke(); continue; }
      if (mode === 'snow') { p.y += dt * .07 * (.5 + p.z); p.x += Math.sin(t + p.a) * dt * .018; if (p.y > 1.03) p.y = -.03; } else if (mode === 'dust') { p.y -= dt * .012 * p.z; p.x += Math.sin(t * .3 + p.a) * dt * .006; if (p.y < -.02) p.y = 1.02; }
      g.globalAlpha = mode === 'stars' ? (.25 + .6 * p.z) * (.55 + .45 * Math.sin(t * 1.4 + p.a * 3)) : mode === 'snow' ? .2 + p.z * .6 : .08 + p.z * .22; g.beginPath(); g.arc(p.x * w, p.y * h, mode === 'snow' ? .8 + p.z * 2.4 : .5 + p.z * 1.1, 0, 6.3); g.fill();
    }
    g.globalAlpha = 1;
  };
  requestAnimationFrame(frame); return { el: cv, set(m) { mode = N[m] ? m : 'dust'; } };
}
