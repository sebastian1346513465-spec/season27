// Direct phone <-> PC link. A public broker only introduces the two devices.
// Everything sent is also encrypted here with a key made from the link code.
const te = new TextEncoder(), td = new TextDecoder();
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => ABC[b % ABC.length]).join('');
export const cleanCode = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

async function derive(code) {
  const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('season27-link'), iterations: 250000 }, base, 384));
  return { room: [...bits.slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join(''), key: await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
export function digest(events) {
  const out = {};
  for (const e of events) { let h = 5381; for (const ch of e.id) h = (h * 33 ^ ch.charCodeAt(0)) >>> 0; out[e.d] = ((out[e.d] || 0) + h) >>> 0; }
  return out;
}
export function startSync({ code, role, state, onEvents, onSettings, onRpc, onStatus }) {
  let peer, conn, k, stopped = false, timer, status = 'off', chain = Promise.resolve();
  const waits = new Map(), set = s => { if (s !== status) { status = s; onStatus(s); } };
  const send = msg => (chain = chain.then(async () => {
    if (!conn?.open) return;
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, te.encode(JSON.stringify(msg))));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); conn.send(out);
  }).catch(() => {}));
  const sendEvents = list => { for (let i = 0; i < list.length; i += 300) send({ t: 'events', list: list.slice(i, i + 300) }); };
  const hello = () => send({ t: 'hello', days: digest(state().events), settings: state().settings });
  async function receive(data) {
    let m;
    try { const b = new Uint8Array(data); m = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k.key, b.slice(12)))); } catch { return; }
    set('on');
    if (m.t === 'hello') { const mine = digest(state().events); sendEvents(state().events.filter(e => mine[e.d] !== m.days?.[e.d])); onSettings(m.settings); }
    if (m.t === 'events' && Array.isArray(m.list)) onEvents(m.list);
    if (m.t === 'settings') onSettings(m.settings);
    if (m.t === 'ask') { let body, ok = true; try { body = await onRpc(m.path, m.body); } catch (e) { ok = false; body = String(e.message || e); } send({ t: 'answer', id: m.id, ok, body }); }
    if (m.t === 'answer' && waits.has(m.id)) { const w = waits.get(m.id); waits.delete(m.id); clearTimeout(w.to); m.ok ? w.res(m.body) : w.rej(new Error(m.body)); }
  }
  function attach(c) {
    if (conn && conn !== c) conn.close();
    conn = c;
    c.on('open', hello); c.on('data', receive);
    c.on('close', () => { if (conn === c) { conn = null; set('waiting'); } }); c.on('error', () => {});
  }
  function dial() {
    if (stopped || !k) return;
    if (!peer || peer.destroyed) {
      peer = new window.Peer(`s27-${k.room}-${role}`, { debug: 0 });
      peer.on('open', dial); peer.on('connection', attach); peer.on('error', () => { if (!conn?.open) set('waiting'); });
      return;
    }
    if (peer.disconnected) { peer.reconnect(); return; }
    if (role === 'ph' && !conn?.open && peer.open) attach(peer.connect(`s27-${k.room}-pc`, { reliable: true }));
  }
  const wake = () => { if (document.visibilityState === 'visible') dial(); };
  set('waiting');
  derive(code).then(d => { k = d; dial(); timer = setInterval(wake, 15000); document.addEventListener('visibilitychange', wake); });
  return {
    push: sendEvents, settings: s => send({ t: 'settings', settings: s }), get status() { return status; },
    rpc: (path, body) => new Promise((res, rej) => {
      if (!conn?.open) return rej(new Error('Your PC is not connected.'));
      const id = newCode(10); waits.set(id, { res, rej, to: setTimeout(() => { waits.delete(id); rej(new Error('Your PC took too long.')); }, 130000) }); send({ t: 'ask', id, path, body });
    }),
    stop() { stopped = true; clearInterval(timer); document.removeEventListener('visibilitychange', wake); peer?.destroy(); set('off'); },
  };
}
