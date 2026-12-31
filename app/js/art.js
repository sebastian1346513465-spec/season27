// Every animal: price, perk, colour (the whole app takes the colour of the one you use), and how its model sits on the pool.
// size: how much of the model fills the view. mid, low: its centre and feet in model units. credit: author and page of the model.
const SK = 'https://sketchfab.com/3d-models/';
export const PETS = {
  fox: { name: 'Fox', price: 300, on: 'food', perk: '+10% on meals', starter: true, color: '#FF7A2E', kind: 'land', size: 200, mid: [10, 66, 2], low: -3, yaw: -.75, from: 9.6, sway: true, credit: ['Alexei Ostapenko', '4e37c303f8a241aaa2511bd9f3019273'] },
  turtle: { name: 'Sea turtle', price: 300, on: 'water', perk: '+10% on water', starter: true, color: '#2FD3A0', kind: 'swim', size: 2.3, mid: [0, .1, .25], yaw: -.6, credit: ['DigitalLife3D', 'c90a930f8b2a4cc8bc516742a0df01d9'] },
  owl: { name: 'Snowy owl', price: 300, on: 'focus', perk: '+10% on focus', starter: true, color: '#8FB4FF', kind: 'fly', size: 2.3, mid: [0, .14, 0], yaw: -.35, credit: ['Lilly!', '745c105544784b9a80bbec49cccd1580'] },
  shiba: { name: 'Shiba', price: 500, on: 'move', perk: '+10% on training', color: '#FFB057', kind: 'land', size: 86, mid: [0, 43, 12], low: 0, yaw: -.5, clip: 4, credit: ['quander', '9abfce885a834399b2c3ccaed51cd474'] },
  butterfly: { name: 'Blue butterfly', price: 600, on: 'urge', perk: '+20% on beating urges', color: '#2FA8FF', kind: 'fly', size: 2, mid: [0, .9, -.1], yaw: -.6, credit: ['Kianga', '1684014e89534311b149b165828c23dc'] },
  hummer: { name: 'Hummingbird', price: 700, on: 'food', perk: '+20% on meals', color: '#1FD6C8', kind: 'fly', size: .47, mid: [0, .04, .19], yaw: -.6, credit: ['TadenStar', '4e6d591f6e50493aa5e31355084fc4e8'] },
  crow: { name: 'Crow', price: 900, on: 'focus', perk: '+15% on focus', color: '#8C7BFF', kind: 'land', size: 51.48, mid: [0, -44, 14], low: -64.5, yaw: -.8, from: 5, sway: true, credit: ['Alexei Ostapenko', 'd5a9b0df4da3493688b63ce42c8a83e2'] },
  dolphin: { name: 'Dolphin', price: 1200, on: 'water', perk: '+20% on water', color: '#5FB8FF', kind: 'swim', size: 1.75, mid: [0, 0, -.5], yaw: -.95, credit: ['DigitalLife3D', '2ec20f15b08c4c2fb16e4df5d837b893'] },
  jelly: { name: 'Crystal jelly', fix: m => m.color?.set('#B99BFF'), price: 1400, on: 'urge', perk: '+30% on beating urges', color: '#B48CFF', kind: 'fly', height: .72, size: 9.4, mid: [-.5, -3.9, .3], credit: ['n-', '38ac0d91213d447eb3366f615298ce8f'] },
  shark: { name: 'Hammerhead', price: 1800, on: 'move', perk: '+15% on training', color: '#6FA0C8', kind: 'swim', size: 2.5, mid: [0, -.27, -.67], yaw: -.9, credit: ['DigitalLife3D', '77d52f2b0e084fe7bcefbc86b920f080'] },
  orca: { name: 'Orca', price: 2000, on: 'water', perk: '+25% on water', color: '#E3ECFF', kind: 'swim', size: 660, mid: [0, 40, -455], yaw: -.85, credit: ['Abner Wu', '63b680d7e58f463a9868ed7bf163094a'] },
  whale: { name: 'Right whale', price: 2200, on: 'water', perk: '+30% on water', color: '#4F8DFF', kind: 'swim', size: 8.2, mid: [0, -.1, -.34], yaw: -.95, credit: ['DigitalLife3D', '3bddfdfafc6c43758df9b94bc9e0fe9e'] },
  jaguar: { name: 'Jaguar', price: 2600, on: 'move', perk: '+20% on training', color: '#FFB52E', kind: 'land', size: 1.14, mid: [0, .4, .07], low: -.01, yaw: -.75, from: 3, credit: ['Ear.Rodriguez', '91c61c329d2a4668816f81f08dfcd492'] },
  stag: { name: 'Ghost stag', price: 2800, on: 'focus', perk: '+20% on focus', color: '#7FF3FF', kind: 'land', size: 690, mid: [0, 341, 80], low: 0, yaw: -.7, still: true, credit: ['HenryBoadle', '2ce5ec0844114576a247b1de2011e0c7'] },
  wolf: { name: 'Alpha wolf', price: 2400, on: 'focus', perk: '+20% on focus', color: '#A9B7CC', kind: 'land', size: 980, mid: [0, 460, -60], low: -8, yaw: -.8, clip: 1, dull: [0, .6], credit: ['PrinceAli', 'eabfb1220f3d4c4c88f3216bcf3d3bd0'] },
  trex: { name: 'T-rex', price: 3200, on: 'move', perk: '+25% on training', color: '#9BD24A', kind: 'land', size: 235, mid: [0, 64, -10], low: -1, yaw: -.8, from: 11.5, credit: ['artStevenz', '512712b314404760a860389ebd0ce78a'] },
  dragon: { name: 'Dragon', price: 4000, on: 'all', perk: '+10% on everything', color: '#FF4B2B', kind: 'fly', height: .55, size: 5, mid: [0, 2.6, -.4], yaw: -.5, credit: ['LasquetiSpice', 'eca98cf6cd084c1596cecf716e110c29'] },
  hellwolf: { name: 'Hell wolf', price: 0, tame: 10, on: 'urge', perk: '+50% on beating urges', color: '#FF2D3F', kind: 'land', size: 150, mid: [7, 46, 12], low: -6, yaw: -.7, speed: .55, credit: ['Fubbi', '551f8788eb3f4b09b644ddf9b6f76db8'] },
};
export const pageOf = p => SK + p.credit[1];
// Animals from older versions of the app become the closest new one, so nothing bought is lost.
export const OLD = { koi: 'fox', drop: 'turtle', octopus: 'hummer', manta: 'dolphin', eagle: 'owl', serpent: 'whale', skull: 'crow', panther: 'jaguar' };
export const FINISHES = {
  natural: { name: 'Natural', price: 0 }, glass: { name: 'Glass', price: 300 }, obsidian: { name: 'Obsidian', price: 400 }, pearl: { name: 'Pearl', price: 600 }, mercury: { name: 'Mercury', price: 800 },
  chrome: { name: 'Black chrome', price: 900 }, ruby: { name: 'Ruby', price: 1300 }, gold: { name: 'Gold', price: 2200 },
};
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
