// The weather behind the whole app. A shader paints the sky; a second canvas drops rain, snow and embers that land on the real buttons and cards.
export const SCENES = {
  dust: { name: 'Smoke', price: 0 }, stars: { name: 'Stars', price: 150 }, rain: { name: 'Rain', price: 250 }, snow: { name: 'Snow', price: 350 },
  fire: { name: 'Fire', price: 400 }, aurora: { name: 'Aurora', price: 450 }, warp: { name: 'Warp', price: 500 },
};
const HEAD = `precision highp float;uniform vec2 R;uniform float T;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){return vec2(h2(p),h2(p+17.7));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float dith(){return (h2(gl_FragCoord.xy)-.5)/200.;}
vec3 stars(vec2 u,float s,float thr){vec2 g=u*s,id=floor(g),f=fract(g)-.5;vec2 r=h22(id);float m=h2(id+3.1);if(m<thr)return vec3(0.);
  float b=(m-thr)/(1.-thr);b=.12+1.5*pow(b,7.);vec2 q=f-(r-.5)*.7;float px=s/min(R.x,R.y);float d=length(q);float z=max(px*1.15,.010+.020*b);
  float tw=.72+.28*sin(T*(1.+3.*r.x)+r.y*50.);float c=exp(-d*d/(z*z))*b*tw+.035*b*b*exp(-d*9.);return c*mix(vec3(1.,.80,.62),vec3(.68,.80,1.),r.x);}
`;
const SKY = {
  dust: `vec3 sky(vec2 u){float t=T*.045;vec2 p=u*1.25;vec2 q=vec2(fbm(p+t),fbm(p+vec2(5.2,1.3)-t));vec2 r=vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*1.4),fbm(p+3.*q+vec2(8.3,2.8)-t));float f=fbm(p+3.2*r);
    float l=pow(f,2.4)*1.5+.35*pow(length(q)*.8,5.);vec3 c=mix(vec3(.003,.004,.006),vec3(.115,.128,.158),l);return c+vec3(.04,.03,.02)*pow(r.x,4.);}`,
  stars: `vec3 sky(vec2 u){float a=.62+T*.0025;vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*(u+vec2(.0,.35));
    float w=p.y+.10*sin(p.x*1.7)+.12*(fbm(p*2.)-.5);float band=exp(-w*w*9.);float cl=fbm(p*vec2(2.4,3.4)+4.),du=fbm(p*vec2(3.,5.2)+11.);
    float dust=smoothstep(.42,.72,du)*exp(-w*w*32.);vec3 c=vec3(.006,.009,.020)+vec3(.012,.016,.034)*(1.-abs(u.y)*.4);
    c+=band*pow(cl,2.)*vec3(.44,.42,.52)*1.1*(1.-.88*dust);c+=exp(-w*w*46.)*pow(cl,3.)*vec3(.85,.62,.42)*.9*(1.-.9*dust);c+=band*smoothstep(.6,.8,fbm(p*5.+2.))*vec3(.26,.06,.14)*.5;
    float k=(1.-.8*dust);c+=stars(p,9.,.55)*1.3;c+=stars(p+3.3,21.,.45)*.8*k;c+=stars(p+7.7,46.,.35-.2*band)*(.45+.6*band)*k;c+=stars(p+1.9,90.,.42-.35*band)*(.22+.7*band)*k;
    float n=floor(T/7.),f=fract(T/7.)*7.;if(f<.8&&h1(n)>.35){vec2 o=vec2(h1(n+.3)*1.6-.8,.35+h1(n+.7)*.9),d=normalize(vec2(h1(n+.9)-.5,-.42));vec2 q=u-o-d*f*2.1;float al=dot(q,d),ac=dot(q,vec2(-d.y,d.x));c+=vec3(.9,.95,1.)*exp(-ac*ac*90000.)*smoothstep(-.42,0.,al)*step(al,0.)*smoothstep(.8,.3,f);}
    return c;}`,
  // Blurred street lights through wet glass. Drops bend the view behind them.
  rain: `vec3 city(vec2 u,float b){vec3 c=mix(vec3(.030,.040,.060),vec3(.055,.075,.105),smoothstep(-1.2,1.6,u.y)*.8+.2*fbm(u*1.4+T*.01));
      for(int i=0;i<16;i++){float f=float(i);vec2 p=vec2(h1(f+1.)*3.4-1.7,-.75+h1(f+31.)*1.25);float z=.07+.15*h1(f+61.);vec3 k=h1(f+91.)<.45?vec3(1.,.56,.22):h1(f+91.)<.7?vec3(1.,.16,.14):h1(f+91.)<.88?vec3(.35,.70,1.):vec3(.9,.95,1.);
        float d=length((u-p)*vec2(1.,1.));float o=smoothstep(z,z*(1.-b),d)*(.62+.38*smoothstep(z*.45,z,d));c+=k*o*.23*(.8+.2*sin(T*.7+f*4.));
        vec2 r=u-vec2(p.x,-1.55-(p.y+.75)*.5);r.x+=.03*sin(u.y*40.+T*2.+f);c+=k*exp(-r.x*r.x/(z*z)*1.4)*exp(-r.y*r.y*2.4)*.10;}
      return c;}
    vec3 drops(vec2 u,float s,float t){vec2 g=u*vec2(s,s*.42);float col=floor(g.x);g.y+=t*(.35+.35*h1(col+s))+h1(col*3.1+s)*9.;vec2 id=vec2(col,floor(g.y)),f=fract(g)-vec2(.5,0.);vec2 r=h22(id+s);if(r.x<.45)return vec3(0.);
      float y=.18+.64*fract(r.y+0.),x=(r.x-.72)*.8+.07*sin(u.y*17.+r.y*20.);vec2 q=(f-vec2(x,y))*vec2(1.,2.38);float z=.10+.12*r.y;float d=length(q*vec2(1.,q.y>0.?.72:1.));float m=smoothstep(z,z*.72,d);
      float tr=smoothstep(z*.62,z*.2,abs(f.x-x))*smoothstep(y,y+.05,f.y)*smoothstep(y+.75,y+.05,f.y);return vec3(q/z*m+vec2((f.x-x)/z,0.)*tr*.35,max(m,tr*.35));}
    vec3 bead(vec2 u,float s){vec2 g=u*s,id=floor(g),f=fract(g)-.5;vec2 r=h22(id+s);float life=fract(r.x*7.+T*.03*(.5+r.y));float z=(.10+.24*r.y*r.y)*smoothstep(0.,.1,life)*smoothstep(1.,.8,life)*step(.35,r.x);vec2 q=f-(r-.5)*.5;float m=smoothstep(z,z*.7,length(q));return vec3(q/max(z,.01)*m,m);}
    vec3 sky(vec2 u){vec3 a=drops(u,5.,T*.55)+drops(u+4.7,8.5,T*.42)*.8+bead(u,17.)+bead(u+2.3,31.)*.8;vec2 n=a.xy;vec3 c=city(u,.35);vec3 l=city(vec2(u.x,u.y)-n*.62,.6);float m=clamp(a.z,0.,1.);
      c=mix(c*.86,l*1.05,m);c+=m*(.16*smoothstep(.35,.95,-n.x*.5+n.y*.85)-.05*smoothstep(.3,1.,-n.y));return c;}`,
  snow: `float pine(vec2 u,float s,float o,float h){float x=u.x*s+o,id=floor(x);float r=h2(vec2(id,o)),f=fract(x)-.5+(r-.5)*.3;float top=h+(.16+.24*r)*2.2/s*1.5;float y=top-u.y;if(y<0.)return 0.;float w=y*s*.30*(.62+.38*fract(y*s*1.7+r))+.004;w*=1.+.25*ns(u*s*18.);return smoothstep(.02,-.02,abs(f)-min(w,.52));}
    vec3 sky(vec2 u){vec2 mo=vec2(.42,1.02);float d=length(u-mo);vec3 c=mix(vec3(.085,.115,.175),vec3(.018,.030,.065),smoothstep(-.7,1.5,u.y));c+=vec3(.36,.42,.54)*exp(-d*2.1)*.55;c+=vec3(.95,.97,1.)*smoothstep(.108,.100,d)*(.82+.18*fbm(u*13.));
      c+=stars(u,26.,.72)*.5*smoothstep(.2,1.,u.y)*smoothstep(.2,.6,d);c=mix(c,vec3(.17,.21,.30),.35*smoothstep(.45,.75,fbm(u*vec2(1.2,2.6)+T*.012)));
      float b;b=max(pine(u,9.,3.,-.52),pine(u,12.,8.,-.55));c=mix(c,vec3(.085,.110,.160),b);float g=-.52+.05*sin(u.x*2.1+1.);c=mix(c,mix(vec3(.20,.25,.34),vec3(.12,.15,.22),fbm(u*4.)),smoothstep(.0,-.02,u.y-g));
      b=pine(u,5.,1.,-.84);c=mix(c,vec3(.040,.055,.088)+vec3(.10,.12,.16)*smoothstep(.45,.75,ns(u*vec2(24.,44.))),b);g=-.84+.06*sin(u.x*1.6+4.);c=mix(c,mix(vec3(.33,.40,.52),vec3(.16,.20,.30),fbm(u*3.+5.)*.8+.35*(g-u.y)),smoothstep(.0,-.015,u.y-g));return c;}`,
  fire: `vec3 sky(vec2 u){float a=R.y/min(R.x,R.y);float y=(u.y+a)/(2.*a);vec2 p=vec2(u.x*1.7,y*2.9);float t=T*.95;p.x+=.22*(fbm(vec2(u.x*2.,y*4.-t*1.3))-.5)*(1.+2.*y);
      float n=fbm(vec2(p.x*1.6,p.y*1.15-t*1.55)),m=fbm(vec2(p.x*3.6+3.,p.y*2.1-t*2.5));float s=n*.72+m*.40;float h=.40+.15*sin(u.x*2.2+1.)+.10*ns(vec2(u.x*2.,t*.6));float k=s-y/h*.62-.10;k=smoothstep(.0,.52,k);
      vec3 c=vec3(1.45*pow(k,.85),.86*pow(k,2.1),.62*pow(k,5.));c+=vec3(.20,.055,.012)*exp(-y*2.7)*(.85+.15*sin(T*7.+sin(T*3.1)*2.));c+=vec3(.045,.028,.022)*fbm(vec2(u.x*1.3,y*2.-t*.35));return c*.62;}`,
  aurora: `vec3 sky(vec2 u){vec3 c=mix(vec3(.010,.030,.045),vec3(.004,.008,.024),smoothstep(-1.,1.5,u.y));c+=stars(u,18.,.6)*.8+stars(u+5.,42.,.5)*.4;
      for(int i=0;i<4;i++){float f=float(i),t=T*(.05+.012*f);float x=u.x*(1.+.12*f)+f*2.7;float b=-.10+.26*f+.30*sin(x*1.3+t*2.+f)+.24*(fbm(vec2(x*1.1+t,f*4.))-.5);float d=u.y-b;
        float ray=.42+.95*pow(ns(vec2(x*15.+3.*fbm(vec2(x*2.,t*2.)),t*5.+f)),1.6)*(.6+.4*ns(vec2(x*46.,t*9.)));float g=smoothstep(-.07,.05,d)*exp(-max(d,0.)*(2.5+.5*f));float on=smoothstep(.30,.68,fbm(vec2(x*.8-t*1.5,f*7.+t)));
        c+=mix(vec3(.10,.95,.52),vec3(.46,.20,.90),smoothstep(.05,.75,d))*g*ray*on*.55;}
      float m=-.92+.20*fbm(vec2(u.x*2.4,3.))+.06*ns(vec2(u.x*14.,1.));c=mix(c,vec3(.006,.010,.014),smoothstep(.01,-.01,u.y-m));return c;}`,
  warp: `vec3 sky(vec2 u){float r=length(u)+.0001,a=atan(u.y,u.x)/6.28318;vec3 c=vec3(.004,.007,.018)+vec3(.05,.10,.24)*exp(-r*2.4);c+=vec3(.05,.07,.16)*pow(fbm(vec2(a*0.+.35/r+T*1.1,3.+2.*sin(a*6.28318))),3.)*exp(-r*.7)*1.4;
      for(int i=0;i<4;i++){float f=float(i),n=70.+f*56.;float x=a*n+f*.37;float id=floor(x);id=mod(id+n,n);float q=fract(x)-.5;vec2 k=h22(vec2(id,f));float sp=.55+.9*k.x;float z=fract(k.y+T*sp*.42);float R0=.05+1.9*z*z*z,len=.05+.62*z*z;
        float al=smoothstep(R0-len,R0,r)*smoothstep(R0+.012,R0,r);float w=abs(q)/n*6.28318*r;float wd=.0011+.0050*z*z;float s=exp(-w*w/(wd*wd))*al*step(.30,k.x)*smoothstep(0.,.18,z);vec3 col=mix(vec3(.50,.70,1.),vec3(1.,.95,.9),k.y*k.y);c+=col*s*(.5+1.5*z);}
      return c;}`,
};
const FOOT = `void main(){vec2 u=(gl_FragCoord.xy*2.-R)/min(R.x,R.y);vec3 c=sky(u);c=c/(1.+max(c-.6,0.)*.55);gl_FragColor=vec4(pow(max(c,0.),vec3(.92))+dith(),1.);}`;
// Sharp skies need pixels, soft ones do not.
const RES = { dust: .4, stars: 1, rain: .8, snow: .8, fire: .5, aurora: .6, warp: 1 };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const LAND = '.btn,.card,.quest,.opt,.ball,.seg button,.foods button,.tube,.drain,#nav';
const nameOf = el => [el.id, el.className.split?.(' ')[0], el.dataset.a, el.dataset.v, el.dataset.seg].join('|');

export function makeScene() {
  const back = document.createElement('canvas'), front = document.createElement('canvas'), g = front.getContext('2d'); back.className = 'sky'; front.className = 'sky'; for (const c of [back, front]) c.setAttribute('aria-hidden', 'true');
  const el = document.createElement('div'); el.className = 'weather'; el.append(back, front);
  let gl = back.getContext('webgl', { alpha: false, antialias: false }), par = gl?.getExtension('KHR_parallel_shader_compile'), progs = {}, mode = 'dust', shown = '', last = 0, t = Math.random() * 200, W = 0, H = 0, q = 1, slow = 0, fade = 1, paused = false, frames = 0;
  const setup = () => { progs = {}; const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };
  if (gl) setup(); back.addEventListener('webglcontextlost', e => e.preventDefault()); back.addEventListener('webglcontextrestored', setup);
  const program = n => {
    let p = progs[n]; if (!p) { const pr = gl.createProgram(); p = progs[n] = { pr }; for (const [ty, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, HEAD + SKY[n] + FOOT]]) { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); } gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); }
    if (p.U || p.bad) return p; if (par && !gl.getProgramParameter(p.pr, par.COMPLETION_STATUS_KHR)) return null;
    if (!gl.getProgramParameter(p.pr, gl.LINK_STATUS)) { console.error('Scene shader', n, ...gl.getAttachedShaders(p.pr).map(x => gl.getShaderInfoLog(x))); p.bad = true; } else p.U = { R: gl.getUniformLocation(p.pr, 'R'), T: gl.getUniformLocation(p.pr, 'T') }; return p;
  };
  /* things that fall */
  let bits = [], spl = [], piles = new Map(), ground = [], lands = [], tick = 0; const BIN = 5;
  const soft = [0, .35, .7].map(b => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.75 - b, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); return c; });
  const ember = document.createElement('canvas'); ember.width = ember.height = 32; { const x = ember.getContext('2d'), r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff6d8'); r.addColorStop(.14, '#ffc466'); r.addColorStop(.32, 'rgba(255,110,24,.5)'); r.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); }
  const make = (m, any) => {
    const z = Math.random(), x = Math.random() * (W + 80) - 40;
    if (m === 'rain') return { z, x: x + 40, y: any ? Math.random() * H : -60 - Math.random() * 200, v: 900 + 900 * z };
    if (m === 'snow') return { z: z * z, x, y: any ? Math.random() * H : -20, v: 28 + 62 * z * z, a: Math.random() * 6.3, w: .5 + Math.random() };
    return { z, x: Math.random() * W, y: any ? H * (.4 + Math.random() * .6) : H + 10, v: 40 + 130 * z, a: Math.random() * 6.3, l: 1, d: .16 + Math.random() * .3 };
  };
  // Where rain and snow can land: the top edges of whatever is on screen, corners included.
  function look() {
    lands = []; for (const e of document.querySelectorAll(LAND)) { if (e.closest('dialog,#fight') || (e.matches('.tube') && e.closest('.quest,.goal'))) continue; const b = e.getBoundingClientRect(); if (b.width < 30 || b.bottom < 0 || b.top > H) continue; const n = nameOf(e), r = Math.min(b.height / 2, parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0); let p = piles.get(n); const c = Math.ceil(b.width / BIN) + 1; if (!p || p.h.length !== c) { p = { h: new Float32Array(c), b: new Float32Array(c) }; for (let i = 0; i < c; i++) { const x = Math.min(i * BIN, b.width), k = x < r ? r - x : x > b.width - r ? x - b.width + r : 0; p.b[i] = r - Math.sqrt(Math.max(0, r * r - k * k)); } piles.set(n, p); } lands.push({ x: b.left, y: b.top, w: b.width, p, e }); }
    if (piles.size > 200) piles = new Map(lands.map(l => [nameOf(l.e), l.p])); const c = Math.ceil(W / BIN) + 2; if (ground.length !== c) ground = new Float32Array(c);
  }
  const hit = (x, y0, y1) => { for (const l of lands) if (x > l.x && x < l.x + l.w) { const i = Math.round((x - l.x) / BIN), top = l.y + l.p.b[i] - l.p.h[i]; if (l.p.b[i] < 16 && y0 <= top + 1 && y1 >= top) return [l, i, top]; } return null; };
  const heap = (h, i, a, max) => { if (h[i] < max) h[i] += a; };
  // Loose snow slides until the slope is gentle.
  const settle = (h, base) => { for (let i = 1; i < h.length; i++) { const a = h[i - 1] - (base ? base[i - 1] : 0), b = h[i] - (base ? base[i] : 0), d = a - b; if (Math.abs(d) > 2.6) { const m = (Math.abs(d) - 2.6) * .22; if (d > 0) { const k = Math.min(m, h[i - 1]); h[i - 1] -= k; h[i] += k; } else { const k = Math.min(m, h[i]); h[i] -= k; h[i - 1] += k; } } } if (base) { h[0] *= .9; h[h.length - 1] *= .9; } };
  const drift = (h, X, Y) => { g.beginPath(); let on = false, s = 0; const end = i => { if (on) { for (let j = i - 1; j >= s; j--) g.lineTo(X(j), Y(j, 0) + 2); g.closePath(); on = false; } }; for (let i = 0; i < h.length; i++) { if (h[i] > .5) { if (!on) { on = true; s = i; g.moveTo(X(i), Y(i, 0)); } const k = Math.min(h.length - 1, i + 1); g.quadraticCurveTo(X(i), Y(i, h[i]), (X(i) + X(k)) / 2, (Y(i, h[i]) + Y(k, h[k])) / 2); } else end(i); } end(h.length); };
  function shake(e) { const l = lands.find(q => q.e === e || q.e.contains(e)); if (!l || mode !== 'snow') return; const b = l.e.getBoundingClientRect(); l.p.h.forEach((v, i) => { if (v > 2) { for (let k = 0; k < Math.min(3, v / 4); k++) spl.push({ x: b.left + i * BIN, y: b.top + l.p.b[i] - v * Math.random(), vx: (Math.random() - .5) * 110, vy: -40 - Math.random() * 90, l: 1, s: 1 + Math.random() * 1.8, w: true }); l.p.h[i] = v * .15; } }); }
  document.addEventListener('pointerdown', e => shake(e.target), true);

  function weather(dt) {
    const k = Math.min(1.5, devicePixelRatio || 1), cw = Math.round(W * k), ch = Math.round(H * k); if (front.width !== cw || front.height !== ch) { front.width = cw; front.height = ch; } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    if (!['rain', 'snow', 'fire'].includes(mode)) return; const area = Math.min(2.6, W * H / 330000), want = Math.round({ rain: 150, snow: 240, fire: 46 }[mode] * area * (still.matches ? .3 : 1)); while (bits.length < want) bits.push(make(mode, true)); bits.length = want;
    if (tick++ % 3 === 0) look(); g.lineCap = 'round';
    if (mode === 'rain') {
      const wind = 70; for (const p of bits) { const y0 = p.y, len = 14 + 34 * p.z * p.z; p.y += p.v * dt; p.x -= wind * dt * (.5 + p.z); let end = null; if (p.z > .35) { const c = hit(p.x, y0, p.y); if (c) end = c[2]; } if (end == null && p.y > H - 2) end = H - 2;
        if (end != null) { if (p.z > .35) { const n = 2 + (p.z > .7 ? 2 : 0); for (let i = 0; i < n; i++) spl.push({ x: p.x, y: end - 1, vx: (Math.random() - .5) * 150, vy: -50 - Math.random() * 130 * p.z, l: 1, s: .5 + p.z * .7 }); spl.push({ x: p.x, y: end, r: 1, l: 1, s: p.z }); } Object.assign(p, make('rain')); continue; } if (p.y > H + 60) { Object.assign(p, make('rain')); continue; }
        const gr = g.createLinearGradient(p.x + len * .07, p.y - len, p.x, p.y); gr.addColorStop(0, 'rgba(190,210,235,0)'); gr.addColorStop(1, `rgba(214,228,246,${(.10 + .38 * p.z * p.z).toFixed(3)})`); g.strokeStyle = gr; g.lineWidth = .5 + 1.1 * p.z * p.z; g.beginPath(); g.moveTo(p.x + len * .07, p.y - len); g.lineTo(p.x, p.y); g.stroke(); }
    } else if (mode === 'snow') {
      const gust = 16 * Math.sin(t * .23) + 9 * Math.sin(t * .61); for (const p of bits) { const y0 = p.y; p.y += p.v * dt; p.x += (gust * (.4 + p.z) + Math.sin(t * p.w + p.a) * 15) * dt; const c = hit(p.x, y0, p.y); if (c) { heap(c[0].p.h, c[1], 1.5 + p.z * 2.4, 17); Object.assign(p, make('snow')); continue; }
        const gi = Math.max(0, Math.min(ground.length - 1, Math.round(p.x / BIN))); if (p.y > H - ground[gi]) { heap(ground, gi, 1.4 + p.z * 2, 46); Object.assign(p, make('snow')); continue; } if (p.x < -50) p.x = W + 40; if (p.x > W + 50) p.x = -40;
        const s = 1.6 + p.z * 5.4, im = soft[p.z > .72 ? 2 : p.z > .3 ? 1 : 0]; g.globalAlpha = p.z > .72 ? .55 : .4 + p.z * .75; g.drawImage(im, p.x - s, p.y - s, s * 2, s * 2); }
      g.globalAlpha = 1; settle(ground); const gr = g.createLinearGradient(0, H - 48, 0, H); gr.addColorStop(0, '#f4f8ff'); gr.addColorStop(1, '#a9b9d2'); g.fillStyle = gr; drift(ground, i => i * BIN, (i, h) => H - h);  g.fill();
      for (const l of lands) { settle(l.p.h, l.p.b); drift(l.p.h, i => Math.min(l.x + l.w, l.x + i * BIN), (i, h) => l.y + l.p.b[i] - h); const s = g.createLinearGradient(0, l.y - 14, 0, l.y + 8); s.addColorStop(0, '#ffffff'); s.addColorStop(1, '#b9c8df'); g.fillStyle = s; g.fill(); }
    } else { g.globalCompositeOperation = 'lighter'; for (const p of bits) { p.l -= p.d * dt; p.y -= p.v * dt; p.x += (Math.sin(t * 2.2 + p.a + p.y * .012) * 38 + Math.sin(t * .5) * 10) * dt; if (p.l <= 0 || p.y < -10) { Object.assign(p, make('fire')); continue; } const s = (2.5 + 7 * p.z) * (.5 + .5 * p.l); g.globalAlpha = Math.min(1, p.l * 1.6) * (.65 + .35 * Math.sin(t * 13 + p.a * 9)); g.drawImage(ember, p.x - s, p.y - s, s * 2, s * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    spl = spl.filter(s => (s.l -= dt * (s.w ? 1.3 : s.r ? 4.5 : 2.6)) > 0); for (const s of spl) { if (s.r) { g.strokeStyle = `rgba(214,228,246,${s.l * .4 * s.s})`; g.lineWidth = .8; g.beginPath(); g.ellipse(s.x, s.y, (1 - s.l) * 9 * s.s + 1, (1 - s.l) * 2.6 * s.s + .4, 0, 0, 6.3); g.stroke(); continue; } s.vy += (s.w ? 260 : 620) * dt; s.x += s.vx * dt; s.y += s.vy * dt; g.fillStyle = s.w ? `rgba(255,255,255,${s.l})` : `rgba(214,228,246,${s.l * .75})`; g.beginPath(); g.arc(s.x, s.y, s.s, 0, 6.3); g.fill(); } if (spl.length > 500) spl.length = 500;
  }
  const frame = now => {
    requestAnimationFrame(frame); const gap = now - last; if (document.hidden || paused || !el.isConnected || gap < (mode === 'dust' || mode === 'aurora' ? 32 : 15) || (still.matches && shown === mode && gap < 1e4)) return; last = now; const dt = Math.min(.05, gap / 1000); t += dt; W = innerWidth; H = innerHeight; frames++;
    if (gap < 400) { slow += ((gap > 34 ? 1 : 0) - slow) * .04; if (slow > .6 && q > .4) { q *= .8; slow = .2; } }
    if (gl && !gl.isContextLost()) {
      const nx = program(mode); if (nx && shown !== mode) { fade -= dt * 4; if (fade <= 0 || !shown) { shown = mode; fade = shown ? Math.max(0, fade) : 0; bits = []; spl = []; if (mode !== 'snow') { ground = []; piles.clear(); } } } else fade = Math.min(1, fade + dt * 2);
      const p = shown && program(shown); if (p?.U) { const k = Math.min(1.5, devicePixelRatio || 1) * RES[shown] * q, w = Math.round(W * k), h = Math.round(H * k); if (back.width !== w || back.height !== h) { back.width = w; back.height = h; gl.viewport(0, 0, w, h); } gl.useProgram(p.pr); gl.uniform2f(p.U.R, w, h); gl.uniform1f(p.U.T, t); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      el.style.opacity = fade.toFixed(2);
    } else shown = mode;
    if (shown === mode) weather(dt);
  };
  requestAnimationFrame(frame);
  return { el, set(m) { mode = SKY[m] ? m : 'dust'; }, pause(v) { paused = v; }, ready: () => shown === mode && fade >= 1, quality: () => q, frames: () => frames };
}
