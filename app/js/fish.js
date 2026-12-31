// Fish that poke their heads out of black water. You only ever see the top of them, unless they jump.
import { FISH } from './art.js';
const V = '../vendor/three.min.js';

export function makeFish(opts = {}) {
  const cv = document.createElement('canvas'); cv.className = 'fish'; cv.setAttribute('aria-hidden', 'true');
  const still = matchMedia('(prefers-reduced-motion: reduce)'), want = { id: opts.id || 'goldfish', stage: 1, level: .4, breathe: false, energy: .3 };
  let api = null, frames = 0, shown = null;
  import(V).then(T => { api = engine(T); }).catch(e => { console.error('The water could not start', e); cv.classList.add('flat'); });
  return { el: cv, set: o => { Object.assign(want, o); }, tap: () => api?.tap(), jump: () => api?.jump(), frames: () => frames, ready: () => shown === want.id && api.up() > .97 };

  function engine(T) {
    const R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: !!opts.keep, powerPreference: 'high-performance' });
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.setClearColor(0, 0);
    const world = new T.Scene(), flip = new T.Group(), body = new T.Group(); world.add(flip); flip.add(body); const cam = new T.PerspectiveCamera(24, 1, .1, 80);

    /* light: a soft window from above, cool rims from behind */
    const box = new T.Scene(), lamp = (w, h, p, v, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(v), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); box.add(m); };
    lamp(40, 40, [0, -9, 0], .06, 0x3a7fc0); lamp(10, 6, [0, 9, 3], 6); lamp(2.4, 11, [-9, 2, 3], 7); lamp(1.6, 11, [9, 3, 1], 8); lamp(40, 40, [0, 13, 0], .3); lamp(40, 24, [0, 0, 14], .25);
    const pm = new T.PMREMGenerator(R); world.environment = pm.fromScene(box, .03).texture; pm.dispose();
    const key = new T.DirectionalLight(0xfff2e2, 2.7), l = new T.DirectionalLight(0x9fd0ff, 3), r = new T.DirectionalLight(0x9fd0ff, 2.4); key.position.set(1.6, 3.6, 4); l.position.set(-4, 2, -3); r.position.set(4, 1.6, -3); world.add(key, l, r);

    /* the water */
    const RT = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), W = Array.from({ length: 6 }, () => new T.Vector4(0, 0, -99, 0)); let wi = 0, clock = opts.clock ?? 0;
    const sea = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { S: { value: RT.texture }, Z: { value: new T.Vector2() }, t: { value: 0 }, W: { value: W }, A: { value: 1 } },
      vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform sampler2D S;uniform vec2 Z;uniform float t;uniform vec4 W[6];varying vec3 p;
      vec3 tone(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 q=p.xz;float far=length(p-cameraPosition),d=length(q);
       vec2 g=(vec2(cos(q.x*2.1+q.y*.9+t*.9)+.6*cos(q.x*4.3-q.y*3.1+t*1.3)+.35*cos(q.x*8.7+q.y*5.1-t*1.7),cos(q.y*2.7-q.x*.7-t*.8)+.6*sin(q.y*5.1+q.x*2.3+t*1.1)+.35*sin(q.y*9.3-q.x*4.1+t*1.9)))*.030;
       float glow=0.;for(int i=0;i<6;i++){float a=t-W[i].z;if(a<0.||a>4.)continue;vec2 v=q-W[i].xy;float r=length(v)+.001,f=r-a*1.15,e=exp(-f*f*9.)*exp(-a*1.05)*W[i].w;g+=v/r*cos(f*14.)*e*.40;glow+=e*max(0.,sin(f*14.));}
       vec3 n=normalize(vec3(-g.x,1.,-g.y)),eye=normalize(cameraPosition-p),r=reflect(-eye,n);
       vec2 u=gl_FragCoord.xy/Z+g*vec2(.10,.20);vec4 m=texture2D(S,u);
       float fr=.05+.95*pow(1.-max(dot(n,eye),0.),4.),sky=smoothstep(.02,.75,r.y),win=smoothstep(.34,.0,abs(r.x+.30))*smoothstep(.12,.55,r.y)*smoothstep(.95,.6,r.y);
       vec3 deep=mix(vec3(.002,.006,.013),vec3(.006,.050,.105),exp(-d*.62));
       vec3 c=deep+vec3(.06,.17,.30)*fr*sky*.55+vec3(.55,.80,1.)*win*fr*.42+m.rgb*(.30+.6*fr)+vec3(.30,.66,1.)*glow*.34;
       c=pow(tone(c*1.15),vec3(1./2.2));gl_FragColor=vec4(c,smoothstep(26.,10.,far)*.96);}` }));
    sea.rotation.x = -Math.PI / 2; sea.renderOrder = -1; world.add(sea);
    const above = new T.Plane(new T.Vector3(0, 1, 0), .01), below = new T.Plane(new T.Vector3(0, -1, 0), .01), ripple = (x, z, a) => { W[wi].set(x, z, clock, a); wi = (wi + 1) % 6; };
    // Drops thrown up when it breaks the surface.
    const N = 46, dots = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshPhysicalMaterial({ color: 0xbfe2ff, roughness: .05, metalness: 0, envMapIntensity: 2, transparent: true, opacity: .85 }), N), drops = Array.from({ length: N }, () => ({ y: -9, v: [0, 0, 0], p: [0, -9, 0], s: 0 })), M = new T.Matrix4(); dots.frustumCulled = false; flip.add(dots);
    let di = 0; const splash = (n, k) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, o = drops[di = (di + 1) % N], s = .5 + Math.random(); o.p = [Math.cos(a) * .3 * k, .02, Math.sin(a) * .3 * k]; o.v = [Math.cos(a) * s * .75 * k, (1.5 + Math.random() * 1.9) * Math.sqrt(k), Math.sin(a) * s * .75 * k]; o.s = (.007 + Math.random() ** 3 * .028) * Math.sqrt(k); } };

    /* models: every one is turned nose up and hung from the point where its head ends */
    const cache = new Map(), loader = new T.GLTFLoader();
    function load(id) {
      if (cache.has(id)) return cache.get(id); const s = { ok: false }; cache.set(id, s);
      loader.loadAsync(`pets/${id}.glb`).then(g => {
        const c = FISH[id], tilt = new T.Group(), hang = new T.Group(), root = new T.Group(); tilt.add(g.scene); hang.add(tilt); root.add(hang);
        g.scene.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; if (c.hide?.test(o.name)) o.visible = false; for (const m of [o.material].flat()) { m.envMapIntensity = .8; if (m.transmission) { m.transmission = 0; } m.roughness = Math.min(m.roughness, c.wet ?? .42); } });
        g.scene.rotation.y = c.face || 0; const mix = new T.AnimationMixer(g.scene); if (g.animations[0]) mix.clipAction(g.animations[0]).play(); mix.update(0); root.updateMatrixWorld(true);
        const b = new T.Box3(); g.scene.traverse(o => { if (o.isMesh && o.visible) b.union(new T.Box3().setFromObject(o, true)); });
        const len = b.max.z - b.min.z, k = c.len / len; g.scene.position.set(-(b.min.x + b.max.x) / 2, -(b.min.y + (b.max.y - b.min.y) * c.mouth), -(b.max.z - len * c.neck)); tilt.scale.setScalar(k); hang.rotation.x = -c.tilt;
        Object.assign(s, { ok: true, root, hang, mix, c });
      }).catch(e => { console.error('Fish did not load', id, e); setTimeout(() => cache.delete(id), 8000); });
      return s;
    }

    /* motion */
    let last = 0, now = null, up = 0, dir = 1, q = 1, slow = 0, look = 0, turn = 0, y = 0, vy = 0, air = 0, spin = 0, was = false, lift = .4, size = 1, nap = 5, step = 0;
    document.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); if (b.width) look = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / 500)); }, { passive: true });
    function resize() {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false; const k = Math.min(opts.keep ? 4 : 2, devicePixelRatio || 1) * q, X = Math.round(w * k), Y = Math.round(h * k);
      if (cv.width !== X || cv.height !== Y) { R.setPixelRatio(1); R.setSize(X, Y, false); RT.setSize(Math.max(2, X >> 1), Math.max(2, Y >> 1)); sea.material.uniforms.Z.value.set(X, Y); cam.aspect = X / Y; }
      return true;
    }
    function frame(t) {
      requestAnimationFrame(frame); const gap = t - last; if (document.hidden || !cv.isConnected || gap < 15 || (still.matches && gap < 400)) return; last = t; if (!resize()) return; const dt = still.matches ? 0 : Math.min(.05, gap / 1000), ease = opts.keep || still.matches ? 1 : 1 - Math.exp(-dt * 2.6);
      if (!opts.keep && gap < 400) { slow += ((gap > 30 ? 1 : 0) - slow) * .04; if (slow > .6 && q > .5) { q *= .85; slow = .2; } } clock += dt;
      // The more you drink, the higher the water sits in the window.
      lift += (want.level - lift) * ease; const f = Math.max(1, .82 / cam.aspect); cam.position.set(0, 1.45, 8.2 * f); cam.lookAt(0, .95 - lift * 1.15, 0); cam.updateProjectionMatrix();
      const next = load(want.id); if (next !== now) { up = opts.keep ? 0 : Math.max(0, up - dt * 2.4); if (up <= 0 && next.ok) { if (now) body.remove(now.root); now = next; shown = want.id; body.add(now.root); if (opts.keep || still.matches) up = 1; } } else if (dir > 0 && up < 1) { up = still.matches ? 1 : Math.min(1, up + dt * 1.5); } else if (dir < 0) { up -= dt * 3.2; if (up <= 0) { up = 0; dir = 1; } }
      if (now) {
        const c = now.c, big = c.big; now.mix.update(dt * (big ? .8 : 1) * (.7 + want.energy)); size += ([.8, .9, 1][Math.max(0, Math.min(2, want.stage - 1))] - size) * ease;
        if (air > 0) { vy -= 9.5 * dt; y += vy * dt; air = Math.max(0, air - dt); if (y < 0 && vy < 0) { y = 0; vy = 0; air = 0; splash(24, big ? 2.2 : 1.1); ripple(0, 0, 1.5); up = .15; dir = 1; } }
        const e = up * up * (3 - 2 * up), hot = up > .45; if (hot !== was && !opts.keep) { ripple(0, .05, hot ? .9 : .7); if (hot) splash(8, big ? 1.7 : .8); } was = hot;
        const slowB = big ? .75 : 1.25, bob = Math.sin(clock * slowB) * (big ? .05 : .035) + Math.sin(clock * slowB * 2.3) * .012, br = want.breathe ? -.34 + .5 * (.5 - .5 * Math.cos((Date.now() % 10000) / 10000 * Math.PI * 2)) : 0;
        turn += (look * .55 + Math.sin(clock * .31) * .22 - turn) * ease; const arc = air > 0 ? Math.max(-1, Math.min(1, -vy / 4)) : 0; spin += (arc - spin) * Math.min(1, dt * 7);
        now.root.position.y = (e - 1) * (big ? 2.4 : 1.5) + (bob + br) * (up > .9 ? 1 : 0) + (c.up || 0) + y; now.root.rotation.set(spin * 1.5, (opts.yaw ?? c.yaw ?? .5) + turn, Math.sin(clock * .7) * .04); now.root.scale.setScalar(size);
        nap -= dt; if (nap < 0 && up >= 1 && !air && !want.breathe && !opts.keep) { nap = 9 + Math.random() * 9; dir = -1; }
        step += dt; if (step > 1.7 && up > .9) { step = 0; ripple(0, .05, .30); }
      }
      drops.forEach((o, i) => { if (o.s) { o.v[1] -= 7 * dt; for (let j = 0; j < 3; j++) o.p[j] += o.v[j] * dt; if (o.p[1] < 0) o.s = 0; } M.makeScale(o.s, o.s, o.s).setPosition(o.p[0], o.s ? o.p[1] : -9, o.p[2]); dots.setMatrixAt(i, M); }); dots.instanceMatrix.needsUpdate = true;
      sea.material.uniforms.t.value = clock; frames++;
      sea.visible = false; flip.scale.y = -1; R.toneMapping = T.NoToneMapping; R.clippingPlanes = [below]; R.setRenderTarget(RT); R.clear(); R.render(world, cam);
      sea.visible = true; flip.scale.y = 1; R.toneMapping = T.ACESFilmicToneMapping; R.setRenderTarget(null); R.clippingPlanes = [above]; R.render(world, cam);
    }
    requestAnimationFrame(frame);
    return { up: () => up, tap() { if (air || !now) return; nap = 10; up >= .9 ? (dir = -1) : ripple(0, 0, .8); }, jump() { if (!now || air || still.matches) return; nap = 12; dir = 1; up = 1; vy = now.c.big ? 4.2 : 4.4; air = 3; splash(18, now.c.big ? 2 : 1); ripple(0, 0, 1.3); } };
  }
}
