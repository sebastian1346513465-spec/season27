// The wolf you fight in panic mode, on a pool of black liquid that mirrors it and ripples.
export const WOLF = { name: 'Hell wolf', color: '#FF2D3F', kind: 'land', size: 150, mid: [7, 46, 12], low: -6, yaw: -.7, speed: .55, credit: ['Fubbi', '551f8788eb3f4b09b644ddf9b6f76db8'] };
const PETS = { hellwolf: WOLF };
const V = '../vendor/three.min.js';

// Shows the pool, the animal and its reflection. Same small set of controls everywhere: home, shop, timers, panic mode.
export function makePet(opts = {}) {
  const cv = document.createElement('canvas'); cv.className = 'pet'; cv.setAttribute('aria-hidden', 'true');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const want = { creature: opts.creature || 'hellwolf', stage: 1, energy: .25, finish: 'natural', breathe: false, scale: 1, rage: false, rise: 1 };
  let api = null, frames = 0, shown = null, up = 0; // up: 0 under the liquid, 1 fully out
  const out = {
    el: cv, set(o) { Object.assign(want, o); api?.wake(); }, warm: id => { api?.load(id); }, frames: () => frames, ready: () => shown === want.creature && up > want.rise - .02,
    poke: (x, y, p) => api?.poke(x, y, p), grab: () => api?.hold(true), drop: () => api?.hold(false), spin: (dx, dy, ms) => api?.spin(dx, dy, ms), trick: () => api?.trick(), quality: () => api?.quality() ?? 1,
  };
  import(V).then(T => { api = engine(T); }).catch(e => { console.error('Pets could not start', e); cv.classList.add('flat'); });
  return out;

  function engine(T) {
    const R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: !!opts.keep, powerPreference: 'high-performance' });
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.setClearColor(0, 0); R.localClippingEnabled = false;
    const world = new T.Scene(), flip = new T.Group(), spinner = new T.Group(), body = new T.Group(); world.add(flip); flip.add(spinner); spinner.add(body);
    const cam = new T.PerspectiveCamera(26, 1, .1, 60);

    /* a dark studio: long soft lights, so fur gets a rim and metal gets clean streaks */
    const box = new T.Scene(), lamp = (w, h, p, v, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(v), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); box.add(m); };
    lamp(40, 40, [0, -9, 0], .05); lamp(9, 5, [0, 9, 2], 7); lamp(2.2, 11, [-9, 2, 3], 8); lamp(1.6, 11, [9, 3, 1], 10); lamp(7, 1.2, [0, 1.5, 10], 1.6); lamp(12, 2, [0, 5, -9], 5); lamp(40, 40, [0, 12, 0], .22); lamp(40, 24, [0, 0, 14], .16);
    const pm = new T.PMREMGenerator(R); world.environment = pm.fromScene(box, .025).texture; pm.dispose();
    const key = new T.DirectionalLight(0xfff4e6, 2.5), left = new T.DirectionalLight(0xffffff, 3), right = new T.DirectionalLight(0xffffff, 3); key.position.set(1.5, 3.4, 4); left.position.set(-4, 2.2, -3); right.position.set(4, 1.6, -3.4); world.add(key, left, right);

    /* the pool */
    const RT = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 0 }), waves = Array.from({ length: 6 }, () => new T.Vector4(0, 0, -99, 0)); let wi = 0;
    const pool = new T.Mesh(new T.PlaneGeometry(9, 9), new T.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { S: { value: RT.texture }, Z: { value: new T.Vector2() }, t: { value: 0 }, W: { value: waves }, K: { value: new T.Color() }, E: { value: 0 } },
      vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform sampler2D S;uniform vec2 Z;uniform float t,E;uniform vec4 W[6];uniform vec3 K;varying vec3 p;
      vec3 tone(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 q=p.xz;float d=length(q*vec2(1.,1.12));vec2 g=vec2(cos(q.x*3.1+t*.9)+.6*cos(q.x*5.3-q.y*3.7+t*1.3),cos(q.y*3.7-t*.8)+.6*sin(q.y*6.1+q.x*2.9+t*1.1))*(.011+.012*E);
       float glow=0.;for(int i=0;i<6;i++){float a=t-W[i].z;if(a<0.||a>3.2)continue;vec2 v=q-W[i].xy;float r=length(v)+.001,f=r-a*1.05,e=exp(-f*f*16.)*exp(-a*1.35)*W[i].w;g+=v/r*cos(f*19.)*e*.42;glow+=e*max(0.,sin(f*19.));}
       vec3 n=normalize(vec3(-g.x,1.,-g.y)),eye=normalize(cameraPosition-p),r=reflect(-eye,n);
       vec2 u=gl_FragCoord.xy/Z+g*vec2(.16,.26);vec3 m=texture2D(S,u).rgb;m+=texture2D(S,u+vec2(.004,.006)).rgb+texture2D(S,u-vec2(.004,-.012)).rgb;m/=3.;
       float fr=.10+.90*pow(1.-max(dot(n,eye),0.),3.),streak=smoothstep(.10,.0,abs(r.x+.42))*smoothstep(.05,.5,r.y)+.7*smoothstep(.07,.0,abs(r.x-.5))*smoothstep(.05,.5,r.y);
       vec3 c=vec3(.006,.007,.010)+m*(.42+.5*fr)+vec3(.85,.9,1.)*streak*.10*fr+K*(glow*.55+.035*exp(-d*d*.9));c=tone(c*1.1);c=pow(c,vec3(1./2.2));
       float a=1.-smoothstep(1.02,1.92,d);a*=a*(3.-2.*a);gl_FragColor=vec4(c,a*.97);}` }));
    pool.rotation.x = -Math.PI / 2; pool.renderOrder = -1; world.add(pool);
    const above = new T.Plane(new T.Vector3(0, 1, 0), .004), below = new T.Plane(new T.Vector3(0, -1, 0), .004);
    const ripple = (x, z, a) => { waves[wi].set(x, z, clock, a); wi = (wi + 1) % 6; };

    /* models */
    const cache = new Map(), loader = new T.GLTFLoader();
    function load(id) {
      if (cache.has(id)) return cache.get(id); const slot = { ok: false }; cache.set(id, slot);
      loader.loadAsync(`pets/${id}.glb`).then(g => {
        const c = PETS[id], root = new T.Group(), inner = new T.Group(), k = 2 / c.size; inner.add(g.scene); root.add(inner); inner.scale.setScalar(k * (c.zoom || 1)); inner.position.set(-c.mid[0], c.kind === 'land' ? -c.low : -c.mid[1], -c.mid[2]).multiplyScalar(k * (c.zoom || 1)); root.rotation.y = c.yaw || 0; root.rotation.z = c.flip ? Math.PI : 0;
        const mats = []; g.scene.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; const one = m => { const n = m.clone(); if (c.dull) { n.metalness = Math.min(n.metalness, c.dull[0]); n.roughness = Math.max(n.roughness, c.dull[1]); } c.fix?.(n, T); n.envMapIntensity = c.env || .75; return n; }; const base = Array.isArray(o.material) ? o.material.map(one) : one(o.material); mats.push([o, base]); });
        const mix = new T.AnimationMixer(g.scene), clips = g.animations.map(a => { const x = mix.clipAction(a); if (c.sway) x.setLoop(T.LoopPingPong, Infinity); return x; }); const idle = clips[c.clip || 0]; idle?.play(); if (idle && c.from) idle.time = c.from;
        Object.assign(slot, { ok: true, root, mats, mix, clips, idle, now: idle, c, look: '' }); wake();
      }).catch(e => { console.error('Pet did not load', id, e); slot.bad = true; setTimeout(() => cache.delete(id), 8000); });
      return slot;
    }
    /* skins swap the material and keep the shape */
    const skin = { natural: null,
      mercury: { color: 0xdfe3ea, metalness: 1, roughness: .07 }, gold: { color: 0xffb53a, metalness: 1, roughness: .13 }, chrome: { color: 0x3a3d45, metalness: 1, roughness: .05 }, ruby: { color: 0xb00520, metalness: .55, roughness: .06, clearcoat: 1, clearcoatRoughness: .03, emissive: 0x3a0008 },
      obsidian: { color: 0x050507, metalness: .1, roughness: .05, clearcoat: 1, clearcoatRoughness: .02 }, pearl: { color: 0xb9aeb2, metalness: .15, roughness: .22, clearcoat: 1, clearcoatRoughness: .08, iridescence: 1, iridescenceIOR: 1.6, sheen: .4 }, glass: { color: 0x05070a, metalness: 0, roughness: .02, transparent: true, opacity: .5, clearcoat: 1, clearcoatRoughness: .01, side: 0, glass: true } };
    const made = {}; const mat = n => made[n] ||= (({ glass, ...o }) => { const m = new T.MeshPhysicalMaterial({ envMapIntensity: glass ? 2.4 : 1.25, ...o }); if (glass) m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float gf=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.2);outgoingLight+=vec3(.55,.72,1.)*gf*.55;diffuseColor.a=clamp(.16+gf*1.1+max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b)*.35,0.,1.);\n#include <opaque_fragment>'); }; return m; })(skin[n]);
    const dress = s => { if (s.look === want.finish) return; s.look = want.finish; for (const [o, base] of s.mats) o.material = skin[want.finish] ? mat(want.finish) : base; };

    /* motion */
    let last = 0, clock = opts.clock ?? 0, now = null, q = 1, slow = 0, awake = 0, held = false, yaw = opts.yaw || 0, yv = 0, pitch = 0, y = 0, vy = 0, squash = 0, sv = 0, roll = 0, rush = 0, lean = 0, tilt = 0, wasLow = false, step = 0; const cur = { size: .8, energy: .25, k: new T.Color(0xffffff) }, tmp = new T.Color();
    const wake = () => { awake = 0; }, SIZE = [.74, .87, 1];
    document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') lean = (e.clientX / innerWidth - .5) * .5; }, { passive: true });
    function resize() {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false; const k = Math.min(opts.keep ? 4 : 2, devicePixelRatio || 1) * q, W = Math.round(w * k), H = Math.round(h * k);
      if (cv.width !== W || cv.height !== H) { R.setPixelRatio(1); R.setSize(W, H, false); RT.setSize(Math.max(2, W >> 1), Math.max(2, H >> 1)); pool.material.uniforms.Z.value.set(W, H); cam.aspect = W / H; const f = Math.max(1, 1.02 / cam.aspect); cam.position.set(0, 1.75, 7.6 * f); cam.lookAt(0, .60, 0); cam.updateProjectionMatrix(); }
      return true;
    }
    function draw() {
      const hide = [pool]; hide.forEach(o => (o.visible = false)); flip.scale.y = -1; R.toneMapping = T.NoToneMapping; R.clippingPlanes = [below]; R.setRenderTarget(RT); R.clear(); R.render(world, cam);
      hide.forEach(o => (o.visible = true)); flip.scale.y = 1; R.toneMapping = T.ACESFilmicToneMapping; R.clippingPlanes = []; R.setRenderTarget(null); R.clippingPlanes = [above]; R.render(world, cam);
    }
    function frame(t) {
      requestAnimationFrame(frame); const gap = t - last; if (document.hidden || !cv.isConnected || gap < 15 || (still.matches && awake > 40)) return; last = t; if (!resize()) return; awake++; const dt = Math.min(.05, gap / 1000);
      if (!opts.keep && gap < 400) { slow += ((gap > 30 ? 1 : 0) - slow) * .04; if (slow > .6 && q > .5) { q *= .85; slow = .2; } }
      const ease = 1 - Math.exp(-dt * 3); if (!still.matches) clock += dt;
      // Changing animals: the old one sinks, the new one rises.
      const next = load(want.creature); if (next !== now) { if (now && !opts.keep) up = Math.max(0, up - dt * (next.ok ? 2.6 : 0)); else up = 0; if (up <= 0 && next.ok) { if (now) body.remove(now.root); now = next; shown = want.creature; body.add(now.root); y = vy = 0; ripple(0, .2, 1.2); if (opts.keep) up = 1; } }
      else { const k = still.matches ? 1 : dt * 1.15; up += Math.max(-k, Math.min(k, want.rise - up)); }
      if (!now) { draw(); return; } dress(now); const c = now.c, land = c.kind === 'land';
      cur.energy += (want.energy - cur.energy) * ease; cur.size += (SIZE[Math.max(0, Math.min(2, want.stage - 1))] * want.scale - cur.size) * (opts.keep ? 1 : ease); tmp.set(want.rage ? 0xff0a28 : c.color); cur.k.lerp(tmp, opts.keep ? 1 : ease);
      rush *= Math.exp(-dt * 1.4); now.mix.update(still.matches ? 0 : dt * (c.speed || 1) * (.8 + cur.energy * .5 + rush * (c.run || 1.2)));
      if (now.now !== now.idle && now.now && !now.now.isRunning()) { now.idle.reset().fadeIn(.4).play(); now.now.fadeOut(.4); now.now = now.idle; }
      // Land animals hop and splash down. Swimmers dip under and come back. Fliers swoop.
      if (land) { vy -= 15 * dt; y += vy * dt; if (y < 0) { if (vy < -1.4) { ripple(0, .1, Math.min(1.6, -vy * .32)); sv -= vy * .9; } y = 0; vy = 0; } } else { vy += (-y * 26 - vy * 3.1) * dt; y += vy * dt; }
      sv += (-squash * 190 - sv * 11) * dt; squash += sv * dt; roll += -roll * (1 - Math.exp(-dt * 2.4));
      if (!held) { yv *= Math.exp(-dt * 1.7); yaw += yv * dt; if (Math.abs(yv) < .8) yaw += (Math.round(yaw / 6.2832) * 6.2832 - yaw) * (1 - Math.exp(-dt * 1.3)); pitch += -pitch * (1 - Math.exp(-dt * 2.4)); }
      tilt += (lean - tilt) * ease; const rise = 1 - (1 - up) ** 3, br = want.breathe && !still.matches ? .74 + .32 * (.5 - .5 * Math.cos((Date.now() % 10000) / 10000 * Math.PI * 2)) : 1, s = Math.max(.02, cur.size * br), sq = Math.max(-.3, Math.min(.3, squash * .06)), float = land ? 0 : Math.sin(clock * 1.1) * .035;
      spinner.rotation.set(pitch, yaw + (opts.keep ? 0 : tilt + Math.sin(clock * .23) * .10), roll); body.scale.set(s * (1 + sq * .5), s * (1 - sq), s * (1 + sq * .5)); body.position.y = (rise - 1) * 2.3 + y + (land ? 0 : (c.height ?? .80) + float); if (c.still && !still.matches) body.rotation.z = Math.sin(clock * .8) * .012;
      if (!land && !opts.keep && c.kind === 'swim') { const low = body.position.y < .35 && up > .97; if (low !== wasLow) ripple(0, .1, 1.1); wasLow = low; } step += dt; if (step > (land ? 2.6 : 3.4) && up > want.rise - .1 && !still.matches) { step = 0; ripple((Math.random() - .5) * .6, .2 + Math.random() * .4, .22); }
      left.color.copy(cur.k).lerp(tmp.set(0xffffff), want.rage ? .05 : .45); right.color.copy(cur.k).lerp(tmp.set(0xffffff), want.rage ? 0 : .22); left.intensity = right.intensity = (want.rage ? 7 : 3.4) + cur.energy; key.intensity = want.rage ? .7 : (c.key || 2.5); key.color.set(want.rage ? 0xff5a60 : 0xfff4e6); world.environmentIntensity = want.rage ? .35 : 1;
      const u = pool.material.uniforms; u.t.value = clock; u.E.value = cur.energy; u.K.value.copy(cur.k); frames++; draw();
    }
    requestAnimationFrame(frame);
    const flat = (x, py) => { const b = cv.getBoundingClientRect(); return [((x - b.left) / b.width - .5) * 3.4 * cam.aspect, ((py - b.top) / b.height - .62) * 3]; };
    return { load, wake, quality: () => q,
      poke(x, py, p = 1) { wake(); const at = x == null ? [0, .2] : flat(x, py), kind = now?.c.kind; ripple(Math.max(-1.2, Math.min(1.2, at[0])), Math.max(-.6, Math.min(1.2, at[1])), .5 + p * .5); sv += 5 * p; rush = Math.min(1.6, rush + p * .9); if (want.rage) { vy = Math.max(vy, 1.3); yv += (at[0] > 0 ? -1 : 1) * 3.2; } else if (kind === 'land') { if (y < .05) vy = 2.5 + p * 1.1; } else vy += (kind === 'swim' ? -1 : 1) * p * 2.6; roll += (at[0] > 0 ? -1 : 1) * p * (kind === 'land' ? .07 : .22); },
      hold(v) { held = v; wake(); }, spin(dx, dy, ms) { const k = 7 / Math.min(cv.clientWidth, cv.clientHeight); yaw += dx * k; pitch = Math.max(-.25, Math.min(.5, pitch + dy * k * .35)); yv = yv * .6 + dx * k / Math.max(.008, ms / 1000) * .4; wake(); },
      trick() { if (!now) return; wake(); rush = 1; const o = now.clips.filter(a => a !== now.idle); if (!o.length || now.now !== now.idle) { now.c.kind === 'land' ? (vy = 4.4) : (vy = now.c.kind === 'swim' ? -5.5 : 4); if (now.c.kind !== 'land') yv += 11; return; } const a = o[Math.floor(Math.random() * o.length)]; a.reset().setLoop(T.LoopRepeat, 1).fadeIn(.3).play(); a.clampWhenFinished = true; now.idle.fadeOut(.3); now.now = a; } };
  }
}
