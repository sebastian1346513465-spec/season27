// Liquid glass. The look is CSS; this adds the two parts CSS cannot do: the edge bends what is behind it, and it moves under your finger.
const SEL = '.btn,.iconbtn,.x,.seg button,.foods button,.card,.quest,.opt,.cap,.chip,#nav,#pill', LENS = '.btn,.iconbtn,.x,.seg button,.cap,.chip,.opt,#nav';
const lens = !!(navigator.userAgentData?.brands || []).some(b => b.brand === 'Chromium') && CSS.supports('backdrop-filter', 'url(#a)');
const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute'; document.body.append(svg);
const made = new Map();
// A map of which way light leaves the rounded edge. Red moves it sideways, green up and down, grey leaves it alone.
function bend(w, h, r) {
  const key = `${w}x${h}x${r}`; if (made.has(key)) return made.get(key);
  const k = w * h > 60000 ? .5 : 1, W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data, edge = Math.min(22, h * .42, w * .42), hw = w / 2, hh = h / 2;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const px = (i + .5) / k - hw, py = (j + .5) / k - hh, qx = Math.abs(px) - hw + r, qy = Math.abs(py) - hh + r, ox = Math.max(qx, 0), oy = Math.max(qy, 0), l = Math.hypot(ox, oy), depth = r - l - Math.min(Math.max(qx, qy), 0);
    let nx = 0, ny = 0; if (l > .01) { nx = ox / l; ny = oy / l; } else if (qx > qy) nx = 1; else ny = 1; nx *= Math.sign(px); ny *= Math.sign(py);
    const s = Math.max(0, 1 - depth / edge), m = 1 - Math.sqrt(Math.max(0, 1 - s * s)), a = (j * W + i) * 4; d[a] = 128 - nx * m * 127; d[a + 1] = 128 - ny * m * 127; d[a + 2] = 128; d[a + 3] = 255;
  }
  x.putImageData(im, 0, 0); const id = `lg${made.size}`, f = document.createElementNS(NS, 'filter');
  for (const [a, v] of Object.entries({ id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(a, v);
  f.innerHTML = `<feGaussianBlur in="SourceGraphic" stdDeviation="${w * h > 40000 ? 5 : 2.2}" result="b"/><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="b" in2="m" scale="${Math.round(edge * 3.1)}" xChannelSelector="R" yChannelSelector="G" result="o"/><feColorMatrix in="o" type="saturate" values="1.5"/>`;
  svg.append(f); if (made.size > 160) { const [old, oid] = made.entries().next().value; made.delete(old); document.getElementById(oid)?.remove(); } made.set(key, id); return id;
}
const fit = el => { const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || el._s === `${w},${h}`) return; el._s = `${w},${h}`; const r = Math.min(h / 2, w / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0); el.style.backdropFilter = `url(#${bend(w, h, Math.round(r))})`; };
if (lens) {
  const size = new ResizeObserver(l => l.forEach(e => fit(e.target))), seen = new WeakSet(); let due = false;
  const scan = () => { due = false; document.querySelectorAll(LENS).forEach(e => { if (!seen.has(e)) { seen.add(e); fit(e); size.observe(e); } }); };
  new MutationObserver(() => { if (!due) { due = true; queueMicrotask(scan); } }).observe(document.body, { childList: true, subtree: true }); scan();
}
/* touch: the glass lights up where you press, leans toward your finger and springs back */
let held = null, x0 = 0, y0 = 0;
const light = (el, e) => { const b = el.getBoundingClientRect(); el.style.setProperty('--mx', `${e.clientX - b.left}px`); el.style.setProperty('--my', `${e.clientY - b.top}px`); };
document.addEventListener('pointerdown', e => { const el = e.target.closest?.(SEL); if (!el || el.disabled || el.matches('#nav')) return; held = el; x0 = e.clientX; y0 = e.clientY; light(el, e); el.classList.add('dn'); }, true);
document.addEventListener('pointermove', e => {
  if (held) { const dx = e.clientX - x0, dy = e.clientY - y0, s = v => Math.sign(v) * 9 * (1 - Math.exp(-Math.abs(v) / 60)); held.style.setProperty('--tx', `${s(dx)}px`); held.style.setProperty('--ty', `${s(dy)}px`); held.style.setProperty('--sx', 1 + Math.abs(s(dx)) * .004 - Math.abs(s(dy)) * .002); held.style.setProperty('--sy', 1 + Math.abs(s(dy)) * .006 - Math.abs(s(dx)) * .002); light(held, e); return; }
  if (e.pointerType === 'mouse') { const el = e.target.closest?.(SEL); if (el && !el.matches('#nav')) light(el, e); }
}, true);
const up = () => { if (!held) return; for (const p of ['--tx', '--ty', '--sx', '--sy']) held.style.removeProperty(p); held.classList.remove('dn'); held = null; };
for (const t of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(t, up, true);
