// Liquid-metal creatures (WebGL), liquid gauges and line icons.
export const CREATURES = {
  drop: { name: 'Drop', price: 0, on: 'water', perk: '+10% on water' },
  koi: { name: 'Koi', price: 300, on: 'food', perk: '+10% on meals' },
  jelly: { name: 'Jelly', price: 600, on: 'urge', perk: '+20% on beating urges' },
  manta: { name: 'Manta', price: 1000, on: 'focus', perk: '+15% on focus' },
  serpent: { name: 'Serpent', price: 1600, on: 'move', perk: '+15% on training' },
  shark: { name: 'Shark', price: 2000, on: 'move', perk: '+20% on training' },
  skull: { name: 'Skull', price: 2400, on: 'urge', perk: '+30% on beating urges' },
  dragon: { name: 'Dragon', price: 3000, on: 'all', perk: '+10% on everything' },
};
export const FINISHES = {
  mercury: { name: 'Mercury', price: 0, look: 0 }, glass: { name: 'Glass', price: 200, look: 1 }, obsidian: { name: 'Obsidian', price: 400, look: 2 },
  pearl: { name: 'Pearl', price: 600, look: 3 }, chrome: { name: 'Black chrome', price: 900, look: 4 },
  ruby: { name: 'Ruby', price: 1300, look: 0, tint: [1, .07, .13] }, gold: { name: 'Gold', price: 2200, look: 0, tint: [1, .66, .2] },
};
export const STAGES = [0, 250, 900];
export const stageOf = put => (put >= STAGES[2] ? 3 : put >= STAGES[1] ? 2 : 1);

const HEAD = `precision highp float;
uniform vec2 R,Q; uniform vec3 C; uniform float T,S,E,L,B,N,P;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,.0001);}
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(ra,rb,h);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;
// Each creature is its own distance function, compiled only when it is needed.
const MAPS = {
  drop: `float body(vec3 p){float t=T*.5,w=.040+E*.055;
    float d=length(p*vec3(1.,1.+.05*sin(t*1.7),1.))-.66;
    d+=w*(sin(p.x*2.7+t*1.9)*sin(p.y*2.4-t*1.4)+.6*sin(p.z*3.1+t*1.2+p.y*1.7));
    for(int i=0;i<3;i++){float f=float(i);if(f>S+.5)break;float a=t*(.55+.13*f)+f*2.3;float r=.74+.15*sin(t*.8+f*1.9);
      d=smin(d,length(p-vec3(cos(a)*r,sin(a*1.13+f)*r,sin(a)*.45))-(.105+.03*f),.40);}
    return d*.86;}`,
  koi: `float body(vec3 p){float t=T*(1.5+E);p.xy*=rot(-.42);p.yz*=rot(-.62);p.x-=.1;
    float k=smoothstep(.55,-1.1,p.x);p.z+=sin(p.x*2.6+t*2.)*.20*k;
    float d=ell(p-vec3(.12,0.,0.),vec3(.74,.27,.24));
    d=smin(d,ell(p-vec3(.55,-.01,0.),vec3(.34,.20,.20)),.16);
    d=smin(d,cap(p,vec3(-.45,0.,0.),vec3(-.80,0.,0.),.13,.055),.16);
    vec3 q=p-vec3(-.80,0.,0.);q.y=abs(q.y);q.xy*=rot(.62);d=smin(d,ell(q-vec3(-.27,0.,.03*sin(t*2.+1.)),vec3(.34,.125,.03)),.09);
    vec3 g=p-vec3(.02,.26,0.);g.xy*=rot(.35);d=smin(d,ell(g,vec3(.30,.16,.03)),.10);
    vec3 f=p-vec3(.34,-.12,0.);f.z=abs(f.z)-.16;f.yz*=rot(-.9+.22*sin(t*1.6));f.xy*=rot(-.5);d=smin(d,ell(f-vec3(-.14,0.,.18),vec3(.13,.03,.25)),.08);
    vec3 h=p-vec3(.86,-.05,0.);h.z=abs(h.z)-.07;d=smin(d,cap(h,vec3(0.),vec3(.03,-.13,.07),.022,.010),.05);
    vec3 e=p-vec3(.70,.07,0.);e.z=abs(e.z)-.135;d=min(d,length(e)-.042);
    return d*.72;}`,
  jelly: `float body(vec3 p){float t=T*(1.1+E*.8),u=.5+.5*sin(t*2.);p.xy*=rot(.16*sin(t*.5));p.y-=.24+.05*u;
    float o=.60-.07*u;vec3 q=p;float d=ell(q,vec3(o,.52+.06*u,o));
    d=max(d,-ell(q-vec3(0.,-.20,0.),vec3(o*.86,.46,o*.86)));
    float a=atan(p.z,p.x),r=length(p.xz);d=max(d,-(p.y+.13+.035*sin(a*8.)));d-=.035;
    float s=6.2831/8.,c=mod(a+s*.5,s)-s*.5;vec2 m=vec2(cos(c),sin(c))*r;float y=clamp(-p.y,0.,1.35);
    float w=.40+.10*sin(y*4.-t*2.2)*y-.10*y;float v=length(vec2(m.x-w,m.y+.07*sin(y*5.-t*2.)))-(.034*(1.-y*.62));
    v=max(v,p.y+.08);v=max(v,-p.y-1.30);d=smin(d,v,.09);
    float x=length(p.xz-vec2(.07*sin(p.y*6.+t*2.),.07*cos(p.y*5.+t*2.)))-(.085+.03*sin(p.y*14.+t*3.))*smoothstep(-1.02,-.4,p.y);
    x=max(x,p.y-.2);d=smin(d,x,.12);return d*.62;}`,
  manta: `float body(vec3 p){float t=T*(1.2+E*.8);p.xy*=rot(.20*sin(t*.35)+.12);p.yz*=rot(-.98);p.z-=.10;
    float x=abs(p.x);p.y-=(.34*sin(t*1.5-x*1.7)*x*x*1.05);
    float lead=.36-x*.42+.10*x*x,trail=-.46+x*.62-.12*x*x;float mid=(lead+trail)*.5,hw=max((lead-trail)*.5,.012);
    float th=.16*exp(-x*x*7.)+.052*(1.-x*.72);
    vec2 g=vec2(p.y/max(th,.01),(p.z-mid)/hw);float d=(length(g)-1.)*min(max(th,.01),hw)*.78;
    d=max(d,x-1.12);
    d=smin(d,ell(p-vec3(0.,.02,-.02),vec3(.21,.14,.46)),.14);
    vec3 h=vec3(x-.17,p.y+.01,p.z-.40);d=smin(d,cap(h,vec3(0.),vec3(-.02,-.03,.22),.052,.026),.07);
    float z=clamp(-(p.z+.42),0.,.95);d=smin(d,max(length(vec2(p.x-.12*sin(z*4.-t*2.)*z,p.y))-(.036-.027*z),max(p.z+.36,-p.z-1.34)),.07);
    return d*.60;}`,
  serpent: `float body(vec3 p){float t=T*(1.+E*.9);p.xy*=rot(.32);p.xz*=rot(.25*sin(t*.3));
    float x=clamp(p.x,-1.10,.74),k=5.1,m=.33*smoothstep(1.0,.35,x)*smoothstep(-1.35,-.75,x)+.03;
    float a=x*k-t*1.7;vec2 c=vec2(sin(a),cos(a))*m;
    float r=.145*smoothstep(-1.22,-.25,x)+.012;float d=length(vec3(p.x-x,p.yz-c))-r;d*=.60;
    float A=.74*k-t*1.7;vec3 h=p-vec3(.80,vec2(sin(A),cos(A))*(.33*smoothstep(1.0,.35,.74)+.03));
    float q=ell(h-vec3(.09,.015,0.),vec3(.25,.125,.165));q=smin(q,ell(h-vec3(.25,-.02,0.),vec3(.14,.075,.10)),.07);
    vec3 e=h-vec3(.16,.09,0.);e.z=abs(e.z)-.095;q=min(q,length(e)-.034);
    float g=.02*sin(T*9.);q=smin(q,cap(h,vec3(.36,-.03,0.),vec3(.52,-.05+g,0.),.012,.007),.02);
    return smin(d,q*.8,.10);}`,
  shark: `float body(vec3 p){float t=T*(1.3+E);p.xy*=rot(.16+.05*sin(t*.6));p.xz*=rot(.55+.12*sin(t*.35));p.x-=.10;
    float k=smoothstep(.45,-1.1,p.x);p.z+=sin(p.x*2.2+t*2.2)*.17*k;
    float d=ell(p-vec3(.10,0.,0.),vec3(.86,.245,.215));d=smin(d,cap(p,vec3(-.35,.01,0.),vec3(-.92,.03,0.),.125,.035),.16);
    d=smin(d,ell(p-vec3(.76,.035,0.),vec3(.26,.095,.13)),.10);
    vec3 f=p-vec3(-.06,.20,0.);f.x+=f.y*.62;d=smin(d,max(ell(f,vec3(.21,.42,.026)),-f.y-.06),.05);
    vec3 b=p-vec3(-.66,.07,0.);b.x+=b.y*.6;d=smin(d,ell(b,vec3(.07,.12,.016)),.04);
    vec3 u=p-vec3(-.94,.03,0.);float up=step(0.,u.y);u.x+=abs(u.y)*mix(.42,.62,up);d=smin(d,ell(u-vec3(0.,.10,0.),vec3(.105,.40,.022)),.05);
    vec3 g=p-vec3(.24,-.10,0.);g.z=abs(g.z)-.13;g.yz*=rot(-.62+.07*sin(t));g.x+=g.z*.75;d=smin(d,ell(g-vec3(0.,0.,.25),vec3(.12,.024,.34)),.05);
    vec3 m=p-vec3(.70,-.115,0.);m.y+=m.x*.25;d=max(d,-(length(m*vec3(.62,2.6,.8))-.115)*.38);
    for(int i=0;i<4;i++){float a=float(i);vec3 q=p-vec3(.33-a*.055,.0,0.);q.z=abs(q.z)-.212;q.x+=q.y*.2;d=max(d,-(ell(q,vec3(.011,.085,.05))));}
    vec3 e=p-vec3(.72,.075,0.);e.z=abs(e.z)-.118;d=min(d,length(e)-.027);
    return d*.60;}`,
  skull: `float body(vec3 p){float t=T*.7;p.xz*=rot(.34*sin(t*.55));p.yz*=rot(-.06+.07*sin(t*.8));p.y-=.04+.02*sin(t*1.3);
    float jaw=.055+.05*E*(.5+.5*sin(T*3.2));vec3 a=vec3(abs(p.x),p.yz);
    float d=ell(p-vec3(0.,.24,-.07),vec3(.60,.54,.64));
    d=smin(d,ell(a-vec3(.27,-.08,.36),vec3(.20,.15,.17)),.12);
    d=smin(d,ell(p-vec3(0.,-.17,.32),vec3(.27,.20,.23)),.10);
    d=smin(d,cap(a,vec3(.08,.17,.55),vec3(.36,.19,.40),.055,.05),.07);
    vec3 e=a-vec3(.225,.055,.52);e.xy*=rot(-.22);d=-smin(-d,ell(e,vec3(.155,.128,.24)),.045);
    vec3 n=p-vec3(0.,-.10,.56);n.x=abs(n.x)-.028;n.xy*=rot(.34);d=-smin(-d,ell(n,vec3(.042,.088,.14)),.025);
    vec3 h=a-vec3(.62,.12,.12);d=-smin(-d,ell(h,vec3(.10,.17,.20)),.10);
    float w=.062,id=clamp(floor(p.x/w)+.5,-3.5,3.5)*w;float z=.50-id*id*1.5;
    d=smin(d,ell(p-vec3(id,-.335,z),vec3(.031,.062,.042)),.018);
    float y=-.44-jaw;float m=ell(p-vec3(0.,y-.13,.27),vec3(.245,.105,.245));m=smin(m,cap(a,vec3(.20,y-.12,.26),vec3(.37,-.17,.02),.075,.055),.08);
    m=smin(m,ell(p-vec3(id,y-.015,z-.02),vec3(.029,.058,.040)),.018);m=max(m,-ell(p-vec3(0.,y+.02,.10),vec3(.17,.13,.30)));
    d=min(d,m);
    for(int i=0;i<3;i++){float q=float(i);if(E<.45)break;float u=fract(T*.30+q*.37);d=smin(d,length(p-vec3(.34*sin(q*2.6+1.),-.50-u*.75,.22))-.062*(1.-u),.10);}
    return d*.70;}`,
  dragon: `float body(vec3 p){float t=T*(1.+E*.7);p/=.90;p.y+=.20;p.xy*=rot(.20);p.xz*=rot(.42+.12*sin(t*.3));p.y+=.06*sin(t*1.6);
    float x=clamp(p.x,-1.22,.52);float m=.05+.20*smoothstep(-.1,-1.,x);
    float cy=.05*sin(x*3.+t)+m*sin(x*4.6+t*1.5)+.42*smoothstep(.12,.58,x),cz=m*cos(x*4.2+t*1.5);
    float r=.21*exp(-pow((x+.02)*2.1,2.))+.10*smoothstep(-1.25,-.1,x)*smoothstep(.95,.1,x)+.030;
    float d=(length(vec3(p.x-x,p.y-cy,p.z-cz))-r)*.66;
    float sx=p.x*8.5;float id=floor(sx+.5);id=clamp(id,-9.,3.);vec3 s=vec3((sx-id)/8.5,p.y-cy-r*.86,p.z-cz);d=smin(d,cap(s,vec3(0.),vec3(-.045,.105,0.),.030,.004),.04);
    vec3 h=p-vec3(.60,.05*sin(1.56+t)+.44,0.);h.xy*=rot(-.12);
    float q=ell(h-vec3(.06,.03,0.),vec3(.20,.13,.125));q=smin(q,cap(h,vec3(.12,0.,0.),vec3(.40,-.035,0.),.088,.052),.07);
    q=smin(q,cap(h,vec3(.06,-.09,0.),vec3(.32,-.15-.03*sin(t*1.3),0.),.050,.026),.04);
    vec3 n=vec3(h.xy,abs(h.z));q=smin(q,cap(n,vec3(-.02,.10,.07),vec3(-.24,.24,.15),.042,.022),.04);q=smin(q,cap(n,vec3(-.24,.24,.15),vec3(-.40,.42,.14),.023,.004),.03);
    q=min(q,length(n-vec3(.17,.085,.085))-.030);d=smin(d,q,.10);
    vec3 w=p-vec3(-.02,.13,0.);w.z=abs(w.z);float f=.95+.40*sin(t*1.9);w.yz*=rot(f);
    float z=clamp(w.z,0.,1.12),v=z/1.12;float le=.15+.16*sin(v*3.14)-.62*v*v,te=mix(-.40,-.56,v)+.085*abs(sin(v*9.42));
    float y=w.y-.13*sin(v*3.14);float g=max(abs(y)-.013*(1.25-v),max(w.x-le,te-w.x));g=max(g,max(w.z-1.12,.02-w.z))-.010;
    float b=length(vec3(y,w.x-le,w.z-z))-mix(.044,.012,v);g=smin(g,b*.8,.04);
    for(int i=0;i<2;i++){float q=.333+.333*float(i);g=smin(g,cap(vec3(w.x,y,w.z),vec3(.08,0.,.12),vec3(mix(-.40,-.56,q),0.,q*1.12),.017,.006),.03);}
    return smin(d,g*.62,.08);}`,
};
const TAIL = `
float map(vec3 p){p/=B;float d=body(p);
  if(P>.001){float q=length(p.xy-Q);d+=P*.042*sin(q*17.-T*15.)*exp(-q*3.2);}
  return d*B;}
vec3 nor(vec3 p){vec2 e=vec2(1.,-1.)*.0016;return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float box(vec2 p,vec2 b,float s){vec2 q=abs(p)-b;return 1.-smoothstep(-s,s,length(max(q,0.))+min(max(q.x,q.y),0.));}
// A photo studio: big overhead softbox, tall strip light, dark horizon, glowing floor.
float env(vec3 r){
  float y=r.y+.10*sin(r.x*2.1+.6)+.05*sin(r.z*3.3+T*.15);
  float c=.05+.62*smoothstep(.02,.95,y);
  c+=.50*smoothstep(-.10,-.42,y)*smoothstep(-1.15,-.45,y);
  c+=.10*smoothstep(.55,1.,sin(r.x*4.+r.y*5.)*.5+.5);
  vec2 k=r.xy/(1.15+r.z);
  c+=1.55*box(k-vec2(-.22,.62),vec2(.34,.12),.05);
  c+=1.10*box((k-vec2(.66,.02))*rot(.12),vec2(.045,.46),.03);
  c+=.55*box((k-vec2(-.80,-.05))*rot(-.10),vec2(.03,.34),.03);
  return c;}
float tone(float c){c=max(c,0.);return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
vec4 shade(vec2 u,float px){
  vec3 o=vec3(0.,0.,4.2),d=normalize(vec3(u*1.12,-4.2));float t=2.7,h=1.,near=1.,nt=t;vec3 p;bool hit=false;
  for(int i=0;i<88;i++){p=o+d*t;h=map(p);float s=h/t;if(s<near){near=s;nt=t;}if(h<.0009*t){hit=true;break;}t+=h;if(t>5.8)break;}
  float a=hit?1.:1.-smoothstep(0.,px*.42,near);if(a<=.003)return vec4(0.);
  if(!hit)p=o+d*nt;
  vec3 n=nor(p),r=reflect(d,n);float v=max(dot(n,-d),0.),f=pow(1.-v,4.);
  float ao=clamp(.35+map(p+n*.16)/.16*.65,0.,1.);ao*=clamp(.5+map(p+n*.36)/.36*.5,0.,1.);
  float s=0.,q=.05;for(int i=0;i<9;i++){float g=map(p+n*.02+r*q);if(g<.004){s=1.;break;}q+=max(g,.03);if(q>1.5)break;}
  float e=env(r);if(s>.5){vec3 p2=p+n*.02+r*q;e=mix(e*.5,env(reflect(r,nor(p2)))*.7,.45);}
  float c;
  if(L<.5)c=e*(.86+.6*f)+.10*f;
  else if(L<1.5)c=.75*pow(1.-v,2.2)+e*(.10+.9*f)+.30*env(refract(d,n,.72))*v;
  else if(L<2.5)c=pow(e,1.9)*.85+.35*f;
  else if(L<3.5)c=.20+.52*(.5+.5*dot(n,normalize(vec3(-.3,.8,.6))))+.20*smoothstep(.7,1.5,e)+.25*f;
  else {float w=.5+.5*sin(e*11.+n.x*2.);c=.08+.75*w*e*e+.45*f;}
  c*=mix(.30,1.,ao);
  if(N>.5&&!(L>2.5&&L<3.5))c*=mix(.30,1.,smoothstep(.10,.52,length(u*vec2(.72,1.2))));
  return vec4(vec3(tone(pow(max(c,0.),1.22)*1.55))*a,a);}
void main(){float m=min(R.x,R.y),px=2./m;vec2 u=(gl_FragCoord.xy*2.-R)/m;vec4 o=shade(u,px);float k=o.a>.001?o.r/o.a:0.;o.rgb*=mix(C,vec3(1.),pow(k,5.)*.75);gl_FragColor=o;}`;

export function makeLiquid(opts = {}) {
  const cv = document.createElement('canvas'); cv.className = 'liquid'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: !!opts.keep });
  const want = { creature: opts.creature || 'drop', stage: 1, energy: .25, look: 0, breathe: false, number: true, tint: [1, 1, 1], scale: 1 }, cur = { stage: 1, energy: .25, scale: 1, tint: [1, 1, 1] };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  if (!gl) { cv.classList.add('flat'); return { el: cv, set() {}, poke() {}, warm: () => true, frames: () => 0, ready: () => true }; }
  let progs = {}, buf, dead = false; const par = gl.getExtension('KHR_parallel_shader_compile');
  // Shaders build in the background. Until one is ready the old creature stays on screen.
  const program = name => {
    let g = progs[name];
    if (!g) { const pr = gl.createProgram(); g = progs[name] = { pr }; for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, HEAD + MAPS[name] + TAIL]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); } gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); }
    if (g.U || g.bad) return g;
    if (par && !gl.getProgramParameter(g.pr, par.COMPLETION_STATUS_KHR)) return null;
    if (!gl.getProgramParameter(g.pr, gl.LINK_STATUS)) { console.error('Liquid shader', name, gl.getProgramInfoLog(g.pr), ...gl.getAttachedShaders(g.pr).map(x => gl.getShaderInfoLog(x))); g.bad = true; } else g.U = Object.fromEntries(['R', 'Q', 'C', 'T', 'S', 'E', 'L', 'B', 'N', 'P'].map(k => [k, gl.getUniformLocation(g.pr, k)]));
    return g;
  };
  const init = () => { progs = {}; dead = false; buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };
  init();
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; }); cv.addEventListener('webglcontextrestored', init);
  let last = 0, clock = opts.clock ?? 20, once = 0, poke = 0, at = [0, 0], shown = opts.creature || 'drop', swap = opts.keep ? 1 : .05, q = opts.quality || 1, slow = 0, count = 0;
  const frame = now => {
    requestAnimationFrame(frame);
    const gap = now - last;
    if (dead || document.hidden || !cv.isConnected || gap < 15 || (still.matches && once > 12)) return;
    const dt = Math.min(.05, gap / 1000), w = cv.clientWidth, h = cv.clientHeight; last = now; once++;
    if (!w || !h) return;
    // Drop resolution on slow devices, creep back up on fast ones.
    if (!opts.quality && gap < 400) { slow += ((gap > 30 ? 1 : 0) - slow) * .05; if (slow > .6 && q > .45) { q *= .82; slow = .3; } }
    const k = Math.min(opts.quality ? 4 : 2, devicePixelRatio || 1) * q, cap = (opts.max || 900) / Math.max(w, h), W = Math.round(w * Math.min(k, cap)), H = Math.round(h * Math.min(k, cap));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
    const ease = 1 - Math.exp(-dt * 2.4); cur.stage += (want.stage - cur.stage) * ease; cur.energy += (want.energy - cur.energy) * ease;
    if (!still.matches) clock += dt * (.7 + cur.energy * .6);
    poke *= Math.exp(-dt * 2.2);
    // Changing creature melts the old one down and pours the new one out.
    const nextUp = want.creature === shown ? null : program(want.creature);
    if (nextUp) { swap -= dt * 4; if (swap <= .05 || still.matches) { shown = nextUp.bad ? 'drop' : want.creature; if (nextUp.bad) want.creature = 'drop'; poke = .8; } }
    const g = program(shown); if (!g) { once = 0; return; } if (g.bad) { if (shown !== 'drop') { shown = want.creature = 'drop'; return; } cv.classList.add('flat'); dead = true; return; }
    if (want.creature === shown || !nextUp) swap = still.matches ? 1 : Math.min(1, swap + dt * 2.6);
    count++; cur.scale += (want.scale - cur.scale) * ease; cur.tint = cur.tint.map((x, i) => x + (want.tint[i] - x) * Math.min(1, ease * 1.6));
    const pop = swap >= 1 ? 1 : swap * swap * (3 - 2 * swap), br = want.breathe && !still.matches ? .78 + .34 * (.5 - .5 * Math.cos((Date.now() % 10000) / 10000 * Math.PI * 2)) : 1, size = [.86, .95, 1.04][Math.round(cur.stage) - 1] || .86;
    gl.useProgram(g.pr); gl.uniform3f(g.U.C, ...(still.matches || opts.keep ? want.tint : cur.tint)); gl.uniform2f(g.U.R, W, H); gl.uniform2f(g.U.Q, at[0], at[1]); gl.uniform1f(g.U.T, clock); gl.uniform1f(g.U.S, cur.stage); gl.uniform1f(g.U.E, cur.energy); gl.uniform1f(g.U.L, want.look); gl.uniform1f(g.U.B, Math.max(.06, size * pop * br * (still.matches ? want.scale : cur.scale))); gl.uniform1f(g.U.N, want.number ? 1 : 0); gl.uniform1f(g.U.P, poke < .004 ? 0 : poke);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  requestAnimationFrame(frame);
  return { el: cv, set(o) { Object.assign(want, o); once = 0; }, warm: name => !dead && !!program(name), frames: () => count, ready: () => count > 0 && shown === want.creature, quality: () => q,
    poke(x, y, power = 1) { if (x != null) { const b = cv.getBoundingClientRect(), m = Math.min(b.width, b.height) / 2; at = [(x - b.left - b.width / 2) / m * 1.05, -(y - b.top - b.height / 2) / m * 1.05]; } else at = [0, 0]; poke = Math.min(1.3, poke + power); once = 0; } };
}

// Arc = this score. Notch = where your best day stood at this same minute.
export function ring(value, mark) {
  const r = 96, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value)), a = mark == null ? 0 : Math.min(1, mark) * 360 - 90;
  return `<svg class="ring" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="${r}" fill="none" stroke="#fff" stroke-opacity=".14"/><circle class="arc" cx="100" cy="100" r="${r}" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="${(c * v).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 100 100)" ${v ? '' : 'opacity="0"'}/>${mark == null ? '' : `<circle cx="96" cy="0" r="2.6" transform="translate(100 100) rotate(${a.toFixed(1)})" fill="#000" stroke="#fff" stroke-width="1.2"/>`}</svg>`;
}
const pct = v => Math.max(0, Math.min(1, v || 0));
// Liquid that sloshes: a tube fills sideways, a tank fills upward.
export const tube = (v, left, right = '') => `<div class="tube" style="--v:${pct(v).toFixed(3)}"><i></i><span>${left}</span><span>${right}</span></div>`;
export const tank = (v, big, small) => `<i class="fill" style="--v:${pct(v).toFixed(3)}"><b></b><b></b></i><span class="tl"><strong>${big}</strong>${small}</span>`;
const I = {
  today: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', coach: '<path d="M4 5.5h16v11h-9l-4 3.5v-3.5H4z"/>', body: '<path d="M3 9.5v5M6 7v10M18 7v10M21 9.5v5M6 12h12"/>',
  shop: '<path d="M12 3.5c3.5 4.2 5.8 7 5.8 10.2a5.8 5.8 0 0 1-11.6 0c0-3.2 2.3-6 5.8-10.2z"/>', rank: '<path d="M4 20v-7h5v7M9.5 20V5h5v15M15 20v-10h5v10M3 20h18"/>',
  panic: '<path d="M13.5 3L6 13.5h5.5L10.5 21 18 10.5h-5.5z"/>', shield: '<path d="M12 3.5l7 2.7v5.3c0 4.3-2.9 7.4-7 9-4.1-1.6-7-4.7-7-9V6.2z"/>',
  gear: '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.5"/><circle cx="8" cy="16" r="2.5"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', lock: '<rect x="5.5" y="11" width="13" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', plus: '<path d="M12 5v14M5 12h14"/>',
};
export const icon = (n, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
