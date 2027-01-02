// floor.js : a black self-healing cutting mat (grid, numbers, pebbled vinyl, old healed cuts) and the goop that lands on it.
// Goop is a picture painted over the mat: colour x amount, amount. Splats and smears are stamped into it, and it slowly dries.
import * as THREE from 'three';
import { LIGHTING } from './woogie_fur.js?v=04';

export const HX = 9, HZ = 6.75;   // half the mat
const rnd = (() => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();

// red = printed ink, green = healed cuts (128 = flat), blue = dull worn patches
function print(W) {
  const H = W * .75, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), u = W / (HX * 2), X = x => (x + HX) * u, Y = z => (z + HZ) * u;
  const layer = (rgb, draw) => { const k = document.createElement('canvas'); k.width = W; k.height = H; const q = k.getContext('2d'); draw(q); g.globalCompositeOperation = 'lighter'; g.drawImage(k, 0, 0); };
  g.fillStyle = '#008000'; g.fillRect(0, 0, W, H);
  layer('r', q => { const L = (x0, z0, x1, z1, w, a) => { q.strokeStyle = `rgba(255,0,0,${a})`; q.lineWidth = w * u; q.beginPath(); q.moveTo(X(x0), Y(z0)); q.lineTo(X(x1), Y(z1)); q.stroke(); }, mx = HX - 1, mz = HZ - .75;
    for (let i = -mx * 2; i <= mx * 2; i++) { const x = i / 2, one = i % 2 === 0; L(x, -mz, x, mz, one ? .016 : .009, one ? .8 : .36); } for (let i = -mz * 2; i <= mz * 2; i++) { const z = i / 2, one = i % 2 === 0; L(-mx, z, mx, z, one ? .016 : .009, one ? .8 : .36); }
    for (let i = -mx * 8; i <= mx * 8; i++) for (const s of [-1, 1]) L(i / 8, s * mz, i / 8, s * (mz + (i % 4 ? .07 : .13)), .009, .8); for (let i = -mz * 8; i <= mz * 8; i++) for (const s of [-1, 1]) L(s * mx, i / 8, s * (mx + (i % 4 ? .07 : .13)), i / 8, .009, .8);
    L(-mx, -mz, mx, -mz, .03, .9); L(-mx, mz, mx, mz, .03, .9); L(-mx, -mz, -mx, mz, .03, .9); L(mx, -mz, mx, mz, .03, .9); L(-mx, mz, -mx + 2 * mz, -mz, .013, .55); L(-mx, mz, -mx + 2 * mz / Math.tan(Math.PI / 3), -mz, .013, .55); L(-mx, mz, mx, mz - 2 * mx * Math.tan(Math.PI / 6), .013, .55);
    q.fillStyle = 'rgba(255,0,0,.9)'; q.font = `600 ${.24 * u}px system-ui, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; for (let i = 0; i <= mx * 2; i++) for (const s of [-1, 1]) q.fillText(i, X(-mx + i), Y(s * (mz + .32))); for (let i = 0; i <= mz * 2; i++) for (const s of [-1, 1]) q.fillText(i, X(s * (mx + .36)), Y(mz - i));
    q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { q.globalAlpha = .25 * rnd(); q.beginPath(); q.ellipse(rnd() * W, rnd() * H, (.1 + .5 * rnd()) * u, (.03 + .2 * rnd()) * u, rnd() * 6, 0, 7); q.fill(); } });
  layer('g', q => { q.lineCap = 'round'; for (let i = 0; i < 210; i++) { const a = rnd() < .6 ? (rnd() < .5 ? 0 : Math.PI / 2) + (rnd() - .5) * .05 : rnd() * 3.14, l = (.3 + 3.4 * rnd() * rnd()) * u, x = rnd() * W, y = rnd() * H, dx = Math.cos(a) * l, dy = Math.sin(a) * l; q.strokeStyle = `rgba(0,${rnd() < .75 ? 120 : 60},0,${.25 + .75 * rnd()})`; q.lineWidth = Math.max(1, (.006 + .012 * rnd()) * u); q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + dx / 2 + (rnd() - .5) * l * .03, y + dy / 2 + (rnd() - .5) * l * .03, x + dx, y + dy); q.stroke(); } });
  layer('b', q => { for (let i = 0; i < 120; i++) { const x = rnd() * W, y = rnd() * H, r = (.3 + 1.6 * rnd()) * u, f = q.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(0,0,255,${.16 * rnd()})`); f.addColorStop(1, 'rgba(0,0,255,0)'); q.fillStyle = f; q.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  return c;
}
// pebbled vinyl as a tiling slope map
function pebble(n = 256) {
  const h = new Float32Array(n * n); for (let i = 0; i < 2600; i++) { const x = rnd() * n, y = rnd() * n, r = 2.2 + 3 * rnd(), a = .5 + .5 * rnd(); for (let j = -6; j <= 6; j++) for (let k = -6; k <= 6; k++) { const d = Math.hypot(j, k) / r; if (d < 1) { const q = ((Math.floor(y) + j + n) % n) * n + (Math.floor(x) + k + n) % n; h[q] = Math.max(h[q], a * (1 - d * d)); } } }
  const D = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = y * n + x, dx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]; D.set([128 - dx * 110, 128 - dy * 110, h[q] * 255, 255], q * 4); }
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const VS = `precision highp float; in vec3 position; uniform mat4 uView,uProj; out vec3 vW; void main(){ vW=position; gl_Position=uProj*uView*vec4(position,1.); }`;
const GGX = /* glsl */`float ggx(vec3 N,vec3 V,vec3 L,float ro){ vec3 h=normalize(L+V); float nl=max(0.,dot(N,L)),nv=max(.04,dot(N,V)),nh=max(0.,dot(N,h)),a=ro*ro,d=nh*nh*(a*a-1.)+1.,k=a*.5; return min(a*a/(3.1416*d*d)*(.04+.96*pow(1.-max(0.,dot(V,h)),5.))*.25/((nl*(1.-k)+k)*(nv*(1.-k)+k)),9.)*nl; }
// what a wet thing mirrors: a big soft light over a dark room
vec3 room(vec3 R){ float s=smoothstep(.62,.9,dot(R,normalize(vec3(.45,.75,.5))))*smoothstep(-.9,.2,sin(R.x*9.)*.0+.5); return vec3(.9,.95,1.)*(.04+.22*max(0.,R.y)+1.5*s); }`;
const FS = `precision highp float; precision highp int; precision highp sampler2D;
` + LIGHTING + GGX + /* glsl */`
in vec3 vW; out vec4 o; uniform sampler2D tMat,tPeb,tGoo; uniform float uSoft,uPool; uniform vec2 uHalf,uGooPx;
void main(){ sd=uint(gl_FragCoord.x)*1597u+uint(gl_FragCoord.y)*51749u+uSeed*9277u; rnd(); float r=length(vW.xz); vec2 uv=vW.xz/uHalf*.5+.5; vec3 V=normalize(uEye-vW);
  // rounded corner of the mat, then the dark table
  vec2 e=abs(vW.xz)-uHalf+.35; float edge=length(max(e,0.))+min(max(e.x,e.y),0.)-.35, aa=fwidth(edge)+.004, mat=1.-smoothstep(-aa,aa,edge), bev=smoothstep(-.06,0.,edge)*mat;
  vec4 m=texture(tMat,uv); vec3 pb=texture(tPeb,vW.xz*1.7).xyz; vec4 g=mat*texture(tGoo,uv); float T=g.a; vec3 gc=g.rgb/max(T,1e-3); { float hi=max(gc.r,max(gc.g,gc.b)),sa=(hi-min(gc.r,min(gc.g,gc.b)))/max(hi,1e-4); gc=max(vec3(0.),hi-(hi-gc)*clamp(.86/max(sa,.05),1.,2.6)); }   // two goops that meet stay colourful instead of going grey
  vec2 tx=vec2(.004)/uHalf*.5; float cut=(m.g-.502)*2.; vec2 cs=vec2(texture(tMat,uv+vec2(tx.x,0.)).g-texture(tMat,uv-vec2(tx.x,0.)).g,texture(tMat,uv+vec2(0.,tx.y)).g-texture(tMat,uv-vec2(0.,tx.y)).g);
  float thick=smoothstep(.12,.42,T), film=smoothstep(.01,.10,T); vec2 gs=vec2(texture(tGoo,uv+vec2(uGooPx.x,0.)).a-texture(tGoo,uv-vec2(uGooPx.x,0.)).a,texture(tGoo,uv+vec2(0.,uGooPx.y)).a-texture(tGoo,uv-vec2(0.,uGooPx.y)).a);
  vec2 sl=((pb.xy-.502)*-.9*(1.-.85*thick)*(1.-.3*film)-cs*1.3*(1.-thick))*mat; vec3 N=normalize(vec3(-sl.x-gs.x*2.2,1.,-sl.y-gs.y*2.2)); N=normalize(N+vec3(sign(vW.x)*step(0.,e.x),0.,sign(vW.z)*step(0.,e.y))*bev*.8);
  float ink=m.r*mat*(.82+.18*pb.z); vec3 C=mix(vec3(.004,.0042,.0045),vec3(.0052,.0056,.006)*(1.+m.b*1.5+max(cut,0.)*2.2)*(.8+.4*pb.z),mat); C=mix(C,vec3(.36,.40,.38),ink*.42);
  // goop: thin is a stain that darkens and shines, thick has its own colour
  C*=mix(1.,.6,film); C=mix(C,gc*.55,clamp(thick*.9+film*.16,0.,.95)); float ro=mix(mix(.66-.06*m.b,.55,ink),mix(.30,.13,thick),film); if(mat<.5) ro=.6;
  float turn=rnd()*6.2832,wide=uSoft*min(1.1,.10+.14*r); int taps=uSoft>.01?8:1; vec3 s=vec3(0.); float open=0.;
  for(int i=0;i<4;i++){ float lit=0.; vec3 sx=wide*uLRt[i],sy=wide*uLUp[i]; for(int j=0;j<taps;j++){ float a=turn+float(j)*2.39996,q=taps>1?sqrt((float(j)+.5)/8.):0.; lit+=exp(-min(crossed(i,vW+(sx*cos(a)+sy*sin(a))*q,0.),20.)*.75); } lit/=float(taps); open+=lit*.25;
    s+=(C*.3183*max(0.,dot(N,uLDir[i]))+ggx(N,V,uLDir[i],ro)*mix(.3,1.,film))*uLCol[i]*lit; }
  vec3 R=reflect(-V,N); R.y=abs(R.y); float fr=.04+.96*pow(1.-max(0.,dot(N,V)),5.); s+=room(R)*fr*film*mix(.5,1.5,thick)*open;
  s*=(.25+.75*exp(-r*r*uPool))*mix(.55*exp(-r*.12),1.,mat); o=vec4(s,0.); }`;
// one stamp: round splat (kind 0), smear with hair streaks (kind 1)
const STAMP_VS = `precision highp float; in vec3 position; in vec4 aA,aB,aC; uniform vec2 uHalf; out vec2 vP; out vec4 vB; out vec2 vC; void main(){ vP=position.xy; vB=aB; vC=aC.zw; float c=cos(aC.x),s=sin(aC.x); vec2 q=position.xy*aA.zw; q=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+aA.xy; gl_Position=vec4(q/uHalf,0.,1.); }`;
const STAMP_FS = `precision highp float; in vec2 vP; in vec4 vB; in vec2 vC; out vec4 o;
float h(float x){ return fract(sin(x*127.1+vC.y*31.7)*43758.5); } float n(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h(i),h(i+1.),f); }
void main(){ float a; if(vC.x<.5){ float an=atan(vP.y,vP.x),lo=.5+.22*sin(an*3.+vC.y)+.16*sin(an*5.+vC.y*2.3)+.12*sin(an*8.+vC.y*4.1),r=length(vP)/(.6+.38*lo); a=1.-smoothstep(.15,1.,r); }
  else { float w=abs(vP.y); a=(1.-smoothstep(.55,1.,w))*(1.-smoothstep(.5,1.,abs(vP.x)))*(.25+.75*smoothstep(.3,.75,n(vP.y*13.)))*(.6+.4*n(vP.y*31.+7.)); }
  // 2: a brush that runs dry. Less goop = fewer streaks, not a thinner mix, so colours lie next to each other
  if(vC.x>1.5){ float e=mix(.62,.06,vB.a); a=smoothstep(e,e+.16,a)*(.30+.58*vB.a); } else a*=vB.a; o=vec4(vB.rgb*a,a); }`;
const DRY_FS = `precision highp float; uniform float uKeep; out vec4 o; void main(){ o=vec4(0.,0.,0.,1.-uKeep); }`;
// drops in the air
const DROP_VS = `precision highp float; in vec3 position; uniform mat4 uView,uProj; uniform vec4 uD[40]; uniform vec3 uDC[40]; uniform vec3 uLR,uLU,uLD,uCen; uniform float uRb; centroid out vec3 vW,vT,vCol; centroid out float vA,vX; flat out uint vId; flat out float vGloss;
void main(){ vec4 d=uD[gl_InstanceID]; vT=position; vW=d.xyz+position*d.w; vCol=uDC[gl_InstanceID]; vA=1.; vId=0u; vGloss=1.; vX=0.; gl_Position=uProj*uView*vec4(vW,1.); }`;
const DROP_FS = `precision highp float; precision highp int; precision highp sampler2D;
` + LIGHTING + GGX + `centroid in vec3 vW,vT,vCol; out vec4 o; void main(){ sd=uint(gl_FragCoord.x)*1597u+uint(gl_FragCoord.y)*51749u+uSeed*9277u; rnd(); vec3 N=normalize(vT),V=normalize(uEye-vW),s=vec3(0.); for(int i=0;i<4;i++) s+=(vCol*.2*(.35+.65*max(0.,dot(N,uLDir[i])))+ggx(N,V,uLDir[i],.15))*uLCol[i]*exp(-min(crossed(i,vW+N*.03,.05),20.)*.5); vec3 R=reflect(-V,N); s+=room(R)*(.04+.96*pow(1.-max(0.,dot(N,V)),5.)); o=vec4(s,0.); }`;

const MAXS = 320, GX = 120, GZ = 90;
export class Floor {
  constructor(fur, small) {
    this.fur = fur; const r = this.r = fur.r, v = value => ({ value }), W = small ? 2048 : 4096, gw = small ? 1024 : 1536; this.grid = new Float32Array(GX * GZ); this.stamps = []; this.drops = []; this.soon = []; this.t = 0;
    const t = new THREE.CanvasTexture(print(Math.min(W, r.capabilities.maxTextureSize))); t.flipY = false; t.anisotropy = Math.min(16, r.capabilities.getMaxAnisotropy()); t.colorSpace = THREE.NoColorSpace;
    this.rt = new THREE.WebGLRenderTarget(gw, gw * .75, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }); this.half = new THREE.Vector2(HX, HZ);
    const sp = [], si = [], prof = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 17, 22, 30]; prof.forEach((q, i) => { for (let j = 0; j <= 64; j++) { const a = j / 64 * 6.2832; sp.push(q * Math.cos(a), 0, q * Math.sin(a)); if (i < prof.length - 1 && j < 64) { const k = i * 65 + j; si.push(k, k + 1, k + 65, k + 65, k + 1, k + 66); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sp), 3)); g.setIndex(si);
    fur.floor = fur.scene(g, fur.mat(VS, FS, { side: THREE.DoubleSide }, { tMat: v(t), tPeb: v(pebble()), tGoo: v(this.rt.texture), uHalf: v(this.half), uGooPx: v(new THREE.Vector2(1.5 / gw, 1.5 / (gw * .75))) }));
    const q = this.q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); for (const n of ['aA', 'aB', 'aC']) q.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(MAXS * 4), 4).setUsage(THREE.DynamicDrawUsage));
    const over = (src, dst) => ({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: src, blendDst: dst });
    this.sPut = fur.scene(q, fur.mat(STAMP_VS, STAMP_FS, over(THREE.OneFactor, THREE.OneMinusSrcAlphaFactor), { uHalf: v(this.half) })); this.sCut = fur.scene(q, fur.mat(STAMP_VS, STAMP_FS, over(THREE.ZeroFactor, THREE.OneMinusSrcAlphaFactor), { uHalf: v(this.half) }));
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.keep = v(1); this.sDry = fur.scene(tri, fur.mat('precision highp float; in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }', DRY_FS, over(THREE.ZeroFactor, THREE.OneMinusSrcAlphaFactor), { uKeep: this.keep }));
    const s = new THREE.SphereGeometry(1, 14, 10), dg = this.dg = new THREE.InstancedBufferGeometry(); dg.setAttribute('position', s.getAttribute('position')); dg.setIndex(s.index); dg.instanceCount = 0; this.uD = v(Array.from({ length: 40 }, () => new THREE.Vector4())); this.uDC = v(Array.from({ length: 40 }, () => new THREE.Vector3()));
    this.prop = { on: false, main: fur.scene(dg, fur.mat(DROP_VS, DROP_FS, {}, { uD: this.uD, uDC: this.uDC })), light: new THREE.Scene() }; fur.props.push(this.prop); const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.setRenderTarget(old);
  }
  _cell(x, z) { const i = Math.floor((x / HX * .5 + .5) * GX), j = Math.floor((z / HZ * .5 + .5) * GZ); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : j * GX + i; }
  at(x, z) { const k = this._cell(x, z); return k < 0 ? 0 : this.grid[k]; }
  wipe() { const r = this.r, old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.setRenderTarget(old); this.grid.fill(0); this.stamps.length = this.soon.length = 0; }
  // cut: take goop away instead
  put(x, z, sx, sz, turn, col, amount, kind = 0, cut = false) {
    this.stamps.push({ x, z, sx, sz, turn, col, amount, kind, cut, seed: Math.random() * 50 }); const R = Math.max(sx, sz) * .75, s = HX * 2 / GX;
    for (let a = -R; a <= R; a += s) for (let b = -R; b <= R; b += s) if (a * a + b * b <= R * R) { const k = this._cell(x + a, z + b); if (k >= 0) this.grid[k] = cut ? this.grid[k] * (1 - amount) : Math.max(this.grid[k], Math.min(1, this.grid[k] + amount * (kind ? .15 : .8))); }
  }
  // somebody went pop here
  splat(x, z, size, col) {
    for (let i = 0; i < 7; i++) { const a = Math.random() * 6.28, d = i ? size * (.5 + 1.0 * Math.random()) : 0, R = size * (i ? .6 + .7 * Math.random() : 1.7); this.soon.push({ t: this.t + .05 + i * .05, x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, R, col, a: .8 }); }
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, v = 1 + 4.5 * Math.random(); this.drops.push({ x, y: size * .8, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2 + 5 * Math.random(), r: size * (.06 + .15 * Math.random() ** 2), col }); } this.drops.splice(0, Math.max(0, this.drops.length - 40));
  }
  step(dt) {
    this.t += dt; const r = this.r; this.soon = this.soon.filter(s => s.t > this.t || (this.put(s.x, s.z, s.R, s.R, 0, s.col, s.a), false));
    this.drops = this.drops.filter(d => { d.vy -= 15 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y > d.r * .5) return true; const v = Math.hypot(d.vx, d.vz), R = d.r * 2.1; this.put(d.x, d.z, R * (1 + v * .22), R, Math.atan2(d.vz, d.vx), d.col, .8); return false; });
    this.prop.on = this.drops.length > 0; this.dg.instanceCount = this.drops.length; this.drops.forEach((d, i) => { this.uD.value[i].set(d.x, d.y, d.z, d.r); this.uDC.value[i].copy(d.col); });
    this.wait = (this.wait || 0) + dt; const dry = this.wait > .4, old = r.getRenderTarget(); if (dry) { this.keep.value = Math.pow(.5, this.wait / 150); for (let i = 0; i < this.grid.length; i++) this.grid[i] *= this.keep.value; this.wait = 0; }
    if (!dry && !this.stamps.length) return; r.setRenderTarget(this.rt); if (dry) r.render(this.sDry, this.fur.cam);
    for (const cut of [true, false]) { const S = this.stamps.filter(s => s.cut === cut).slice(-MAXS); if (!S.length) continue; const [A, B, C] = ['aA', 'aB', 'aC'].map(n => this.q.getAttribute(n)); S.forEach((s, i) => { A.array.set([s.x, s.z, s.sx, s.sz], i * 4); B.array.set([s.col.x, s.col.y, s.col.z, s.amount], i * 4); C.array.set([s.turn, 0, s.kind, s.seed], i * 4); }); A.needsUpdate = B.needsUpdate = C.needsUpdate = true; this.q.instanceCount = S.length; r.render(cut ? this.sCut : this.sPut, this.fur.cam); }
    this.stamps.length = 0; r.setRenderTarget(old);
  }
}
