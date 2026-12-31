// Every fish: price, perk, and how it hangs in the water. len: body length. neck: how much of it shows, from the nose.
// tilt: how far the nose points up. mouth: where the mouth sits between belly and back. credit: author and page of the model.
const SK = 'https://sketchfab.com/3d-models/';
export const FISH = {
  goldfish: { name: 'Goldfish', price: 0, on: 'food', perk: '+10% on meals', len: 3.1, neck: .34, tilt: .75, mouth: .42, credit: ['somitsu', 'df9a7c57c2b34d5a818f360e679b576a'] },
  redfin: { name: 'Red-fin', price: 400, on: 'focus', perk: '+10% on focus', len: 3.7, neck: .30, tilt: .75, mouth: .45, credit: ['somitsu', 'd0be1a7dd54143fab579d63e4f7cd4db'] },
  moor: { name: 'Black moor', price: 700, on: 'urge', perk: '+20% on beating urges', len: 3.1, neck: .34, tilt: .75, mouth: .42, credit: ['somitsu', 'e8f3238186914ce5bee41f5518a4b6ff'] },
  betta: { name: 'Betta', price: 1100, on: 'water', perk: '+20% on water', len: 3.2, neck: .34, tilt: .7, mouth: .5, hide: /^Cube/, credit: ['BlueMesh', 'f4eeb7f50ad24873842bd954ad27d23b'] },
  orca: { name: 'Orca', big: true, price: 0, on: 'move', perk: '+10% on training', len: 5.5, neck: .30, tilt: 1, mouth: .35, credit: ['Abner Wu', '63b680d7e58f463a9868ed7bf163094a'] },
  blacktip: { name: 'Blacktip shark', big: true, price: 900, on: 'focus', perk: '+20% on focus', len: 7, neck: .25, tilt: .8, mouth: .4, face: Math.PI / 2, credit: ['DigitalLife3D', '3bdfcf9c47134d4b9dc9888963622be9'] },
  shark: { name: 'Hammerhead', big: true, price: 1500, on: 'move', perk: '+20% on training', len: 6.5, neck: .24, tilt: .8, mouth: .3, credit: ['DigitalLife3D', '77d52f2b0e084fe7bcefbc86b920f080'] },
  whale: { name: 'Right whale', big: true, price: 2400, on: 'all', perk: '+10% on everything', len: 6.5, neck: .28, tilt: .9, mouth: .5, credit: ['DigitalLife3D', '3bddfdfafc6c43758df9b94bc9e0fe9e'] },
};
export const pageOf = p => SK + p.credit[1];
// Pets from older versions become a fish, so an old save still opens.
export const oldPet = id => (/^(koi|manta|dolphin|serpent|whale)$/.test(id) ? 'orca' : 'goldfish');
export const STAGES = [0, 250, 900];
export const stageOf = put => (put >= STAGES[2] ? 3 : put >= STAGES[1] ? 2 : 1);

// Arc = this score. Notch = where your best day stood at this same minute.
export function ring(value, mark) {
  const r = 96, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value)), a = mark == null ? 0 : Math.min(1, mark) * 360 - 90;
  return `<svg class="ring" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="${r}" fill="none" stroke="#fff" stroke-opacity=".14"/><circle class="arc" cx="100" cy="100" r="${r}" fill="none" stroke="var(--a)" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="${(c * v).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 100 100)" ${v ? '' : 'opacity="0"'}/>${mark == null ? '' : `<circle cx="96" cy="0" r="2.6" transform="translate(100 100) rotate(${a.toFixed(1)})" fill="#000" stroke="var(--a)" stroke-width="1.2"/>`}</svg>`;
}
const pct = v => Math.max(0, Math.min(1, v || 0));
// Liquid that sloshes: a tube fills sideways, a tank fills upward.
export const tube = (v, left, right = '') => `<div class="tube" style="--v:${pct(v).toFixed(3)}"><i></i><span>${left}</span><span>${right}</span></div>`;
export const tank = (v, big, small) => `<i class="fill" style="--v:${pct(v).toFixed(3)}"><b></b><b></b></i><span class="tl"><strong>${big}</strong>${small}</span>`;
const I = {
  back: '<path d="M14.5 5.5L8 12l6.500 6.500"/>',
  drop: '<path d="M12 3.5c3.5 4.2 5.800 7 5.800 10.2a5.800 5.800 0 0 1-11.600 0c0-3.200 2.300-6 5.800-10.200z"/>', sound: '<path d="M5 10v4M8.500 7v10M12 4v16M15.500 8v8M19 10.500v3"/>', cup: '<path d="M6.500 4h11l-1.300 15.500h-8.400zM7.300 11h9.400"/>',
  today: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', coach: '<path d="M4 5.5h16v11h-9l-4 3.5v-3.5H4z"/>', body: '<path d="M3 9.5v5M6 7v10M18 7v10M21 9.5v5M6 12h12"/>',
  shop: '<path d="M5 9h14l-1.200 11H6.200zM8.500 9V7.500a3.500 3.500 0 0 1 7 0V9"/>', rank: '<path d="M4 20v-7h5v7M9.5 20V5h5v15M15 20v-10h5v10M3 20h18"/>',
  panic: '<path d="M13.5 3L6 13.5h5.5L10.5 21 18 10.5h-5.5z"/>', shield: '<path d="M12 3.5l7 2.7v5.3c0 4.3-2.9 7.4-7 9-4.1-1.6-7-4.7-7-9V6.2z"/>',
  gear: '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.5"/><circle cx="8" cy="16" r="2.5"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', lock: '<rect x="5.5" y="11" width="13" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', plus: '<path d="M12 5v14M5 12h14"/>',
};
export const icon = (n, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
