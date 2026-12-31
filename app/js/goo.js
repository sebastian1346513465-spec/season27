// Every button is a body of liquid: a ring of springs around its edge that dents under your finger and ripples back.
const NS = 'http://www.w3.org/2000/svg', SEL = '.btn,.iconbtn,.x,.seg button,.foods button,.card,.tile,.quest,#pill';
const CLIP = '.card,.tile,.quest', bodies = new Map(), saved = new Map(), still = matchMedia('(prefers-reduced-motion: reduce)');
const PAD = 12; let clockT = 0, last = 0, running = false;
const defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.style.position = 'absolute'; defs.setAttribute('aria-hidden', 'true');
const grad = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2=".25" y2="1">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
defs.innerHTML = `<defs>${grad('g-metal', [[0, '#fff'], [.46, '#fff'], [.72, '#d9d9d9'], [.88, '#c4c4c4'], [1, '#fff']])}${grad('g-dark', [[0, '#3d3d3d'], [.3, '#222'], [.75, '#161616'], [1, '#343434']])}${grad('g-red', [[0, '#ff5a6e'], [.35, '#f0142f'], [.8, '#b4061d'], [1, '#ff3a52']])}${grad('g-rim', [[0, '#fff', .85], [.35, '#fff', .12], [.7, '#fff', .05], [1, '#fff', .5]])}</defs>`;
document.body.append(defs);

const keyOf = el => (el.dataset.a || el.dataset.m || el.dataset.seg || el.dataset.hold || el.id ? [el.id, el.dataset.a, el.dataset.m, el.dataset.seg, el.dataset.hold, el.dataset.v].join('|') : '');
const see = new IntersectionObserver(list => { for (const e of list) { const b = bodies.get(e.target); if (b) { b.on = e.isIntersecting; if (b.on) wake(); } } });
const size = new ResizeObserver(list => { for (const e of list) { const b = bodies.get(e.target); if (b) measure(b); } });

function measure(b) {
  const el = b.el, w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || (w === b.w && h === b.h)) return;
  const inset = !b.clip ? 0 : el.matches('.quest') ? 4 : 7, r = Math.min(b.clip ? 36 : el.matches('.foods button') ? 24 : 40, h / 2 - inset, w / 2 - inset), x0 = inset, y0 = inset, W = w - 2 * inset, H = h - 2 * inset;
  // Even points around a rounded box, with the way "out" at each one.
  const sx = W - 2 * r, sy = H - 2 * r, q = Math.PI * r / 2, L = 2 * (sx + sy) + 4 * q, n = Math.max(18, Math.min(56, Math.round(L / 13))), p = [];
  for (let i = 0; i < n; i++) {
    let s = i / n * L; const seg = [[sx, 0], [q, 1], [sy, 2], [q, 3], [sx, 4], [q, 5], [sy, 6], [q, 7]]; let k = 0; while (k < 7 && s > seg[k][0]) { s -= seg[k][0]; k++; }
    const arc = (cx, cy, a0) => { const a = a0 + s / (r || 1), nx = Math.cos(a), ny = Math.sin(a); return [cx + nx * r, cy + ny * r, nx, ny]; };
    p.push([() => [x0 + r + s, y0, 0, -1], () => arc(x0 + W - r, y0 + r, -Math.PI / 2), () => [x0 + W, y0 + r + s, 1, 0], () => arc(x0 + W - r, y0 + H - r, 0), () => [x0 + W - r - s, y0 + H, 0, 1], () => arc(x0 + r, y0 + H - r, Math.PI / 2), () => [x0, y0 + H - r - s, -1, 0], () => arc(x0 + r, y0 + r, Math.PI)][k]());
  }
  const old = b.d; Object.assign(b, { w, h, p, n, max: b.clip ? inset : Math.min(11, h * .17) }); b.d = old?.length === n ? old : new Float32Array(n); b.v = b.v?.length === n ? b.v : new Float32Array(n);
  if (b.svg) b.svg.setAttribute('viewBox', `${-PAD} ${-PAD} ${w + 2 * PAD} ${h + 2 * PAD}`);
  draw(b);
}
function draw(b) {
  const { p, d, n } = b, X = i => p[(i + n) % n][0] + p[(i + n) % n][2] * d[(i + n) % n], Y = i => p[(i + n) % n][1] + p[(i + n) % n][3] * d[(i + n) % n]; let s = `M${X(0).toFixed(1)} ${Y(0).toFixed(1)}`;
  for (let i = 0; i < n; i++) s += `C${(X(i) + (X(i + 1) - X(i - 1)) / 6).toFixed(1)} ${(Y(i) + (Y(i + 1) - Y(i - 1)) / 6).toFixed(1)} ${(X(i + 1) - (X(i + 2) - X(i)) / 6).toFixed(1)} ${(Y(i + 1) - (Y(i + 2) - Y(i)) / 6).toFixed(1)} ${X(i + 1).toFixed(1)} ${Y(i + 1).toFixed(1)}`;
  if (b.clip) b.el.style.clipPath = `path("${s}Z")`; else { b.a.setAttribute('d', s + 'Z'); b.b.setAttribute('d', s + 'Z'); const g = Math.sin(clockT * .7 + b.ph), w = b.w; b.s.setAttribute('d', `M${(w * (.16 + .05 * g)).toFixed(1)} ${(b.h * .2).toFixed(1)}Q${(w * (.3 + .07 * g)).toFixed(1)} ${(b.h * (.11 + .02 * g)).toFixed(1)} ${(w * (.44 + .09 * g)).toFixed(1)} ${(b.h * .19).toFixed(1)}`); }
}
function attach(el) {
  if (bodies.has(el)) return; const clip = el.matches(CLIP), k = keyOf(el), keep = saved.get(k), b = { el, clip, k, ph: Math.random() * 6, on: true, heat: 0, d: keep?.d, v: keep?.v, idle: el.matches('.go,.panicbtn,.big,.tile,.quest') ? 1 : 0 };
  if (keep) { b.heat = keep.heat; b.ph = keep.ph; }
  if (!clip) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'goo'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<path class="ga"/><path class="gb"/><path class="gs"/>'; el.prepend(s); [b.a, b.b, b.s] = s.children; b.svg = s; }
  el.classList.add('wet'); bodies.set(el, b); measure(b); see.observe(el); size.observe(el);
}
function scan() {
  for (const [el, b] of bodies) if (!el.isConnected) { if (b.k) saved.set(b.k, b); see.unobserve(el); size.unobserve(el); bodies.delete(el); }
  document.querySelectorAll(SEL).forEach(attach); if (saved.size > 300) saved.clear(); wake();
}
let queued = false; new MutationObserver(m => { if (queued || !m.some(x => [...x.addedNodes].some(n => n.nodeType === 1 && !n.matches('.goo,.drop')))) return; queued = true; queueMicrotask(() => { queued = false; scan(); }); }).observe(document.body, { childList: true, subtree: true });

// Push the edge in near a point (power > 0) or pull it out (power < 0).
export function press(el, x, y, power) {
  const b = bodies.get(el); if (!b?.p || still.matches) return; const r = el.getBoundingClientRect(), px = x - r.left, py = y - r.top, reach = Math.max(34, Math.min(b.w, b.h) * .85);
  b.p.forEach((q, i) => { const f = Math.exp(-(((q[0] - px) ** 2 + (q[1] - py) ** 2) / (reach * reach))); b.v[i] -= f * power * b.max * 26; if (power > .5) b.v[i] += (1 - f) * power * b.max * 7; }); b.heat = 1; wake();
}
export function kick(el, power = 1) { const b = bodies.get(el); if (!b?.p || still.matches) return; for (let i = 0; i < b.n; i++) b.v[i] += Math.sin(i / b.n * Math.PI * 6 + b.ph) * b.max * 14 * power; b.heat = 1; wake(); }
let hot = null;
document.addEventListener('pointerdown', e => { const el = e.target.closest?.(SEL); if (el && !el.disabled) { hot = el; press(el, e.clientX, e.clientY, 1); } }, true);
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, e => { if (hot) { const el = hot; hot = null; press(el, e.clientX, e.clientY, -.7); } }, true);
document.addEventListener('pointermove', e => { const el = e.target.closest?.(SEL); if (el && !el.disabled && (e.pointerType === 'mouse' || e.buttons)) press(el, e.clientX, e.clientY, Math.min(.16, Math.hypot(e.movementX, e.movementY) * .012) * (e.buttons ? 1 : -1)); }, true);

function step(now) {
  const gap = now - last; if (gap < 15) return requestAnimationFrame(step); last = now; const dt = Math.min(.033, gap / 1000); clockT += dt; let busy = false;
  if (!document.hidden) for (const b of bodies.values()) {
    if (!b.on || !b.p) continue; if (b.heat < .02 && !b.idle) continue; busy = true;
    // Two short steps keep the springs stable at low frame rates.
    for (let z = 0; z < 2; z++) for (let i = 0, h = dt / 2; i < b.n; i++) { const l = b.d[(i + b.n - 1) % b.n], r = b.d[(i + 1) % b.n], u = b.idle ? (Math.sin(i / b.n * 18.85 + clockT * 1.5 + b.ph) + .7 * Math.sin(i / b.n * 31.4 - clockT * 1.1)) * b.max * .13 : 0; b.v[i] += ((u - b.d[i]) * 210 + (l + r - 2 * b.d[i]) * 620 - b.v[i] * 7.5) * h; }
    let e = 0; for (let i = 0; i < b.n; i++) { b.d[i] = Math.max(-b.max * 1.5, Math.min(b.max, b.d[i] + b.v[i] * dt)); e = Math.max(e, Math.abs(b.d[i]) / b.max, Math.abs(b.v[i]) / b.max / 12); }
    b.heat = e; draw(b);
  }
  if (busy) requestAnimationFrame(step); else running = false;
}
function wake() { if (!running && !still.matches) { running = true; last = performance.now(); requestAnimationFrame(step); } }
document.addEventListener('visibilitychange', wake);
scan();
