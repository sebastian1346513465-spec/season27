// Every sound is made on the spot, so there is nothing to download.
let ac = null, bed = null, noise = null;
export const audio = () => { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); return ac; };
const tone = (type, from, to, vol, len, at = 0) => { try { const a = audio(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(from, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len * .7); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + .02); } catch { /* sound is optional */ } };
export const plop = (r = 1) => tone('sine', 230 * r, 720 * r, .13, .15);
export const chime = () => [523, 659, 784].forEach((f, i) => tone('triangle', f, 0, .22, .5, i * .16));
export const zap = (kind, n = 0) => (kind === 'win' ? chime() : kind === 'tick' ? plop(1.7) : tone('triangle', 190 + n * 26, 48, .32, .17));
// Quiet backgrounds for focus and sleep: shaped noise that slowly swells.
export const BEDS = { off: 'Sound off', rain: 'Rain', sea: 'Ocean', fire: 'Fire', deep: 'Deep hum' };
const SHAPE = { rain: ['highpass', 900, .10, 0, 0], sea: ['lowpass', 520, .34, .09, .22], fire: ['bandpass', 240, .30, .7, .10], deep: ['lowpass', 110, .55, .05, .12] };
export function setBed(id) {
  if (bed) { const { g, s, l } = bed; bed = null; try { g.gain.setTargetAtTime(0, ac.currentTime, .3); setTimeout(() => { s.stop(); l.stop(); }, 1500); } catch { /* already stopped */ } }
  const x = SHAPE[id]; if (!x) return;
  try {
    const a = audio(); if (!noise) { noise = a.createBuffer(1, a.sampleRate * 6, a.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + .04 * w) / 1.04; d[i] = w * .35 + b * 2.2; } const n = 4000; for (let i = 0; i < n; i++) { const k = i / n; d[d.length - n + i] = d[d.length - n + i] * (1 - k) + d[i] * k; } }
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain(); s.buffer = noise; s.loop = true; s.loopStart = 4000 / a.sampleRate; f.type = x[0]; f.frequency.value = x[1]; g.gain.value = 0; g.gain.setTargetAtTime(x[2], a.currentTime, .8); l.frequency.value = x[3] || .01; lg.gain.value = x[4]; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(a.destination); s.start(); l.start(); bed = { g, s, l };
  } catch { /* sound is optional */ }
}
