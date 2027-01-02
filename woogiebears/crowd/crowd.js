// crowd.js : a crowd of woogies after an apple. herd.js moves them, this turns each one into a furry body and draws it all.
import * as THREE from 'three';
import { WoogieFur, LIGHTING, LAYER_FS } from './woogie_fur.js';
import { PRESETS } from './woogie_presets.js';
import { Eyes } from './woogie_eyes.js';
import { Herd, Ball } from './herd.js';
import { Floor } from './floor.js';

export const MAX = 20, N = 64, BOOMS = 6;   // BOOMS: how many can be in bits at once
// one coat for all (it is one system), each his own colours: [tail to head stops, or root to tip when along = 0]
const COATS = [
  { along: 0, s: [[0, '#6e4223'], [1, '#c99258']] }, { along: 1, s: [[0, '#1a1412'], [.3, '#1a1412'], [.36, '#c25f22'], [.62, '#c25f22'], [.68, '#1a1412'], [1, '#1a1412']] },
  { along: 1, s: [[0, '#2b1a4f'], [.35, '#c2356b'], [.7, '#f08a3c'], [1, '#ffc98a']] }, { along: 0, s: [[0, '#8d8271'], [1, '#efe4cd']] },
  { along: 0, s: [[0, '#4a1f12'], [1, '#b4552a']] }, { along: 1, s: [[0, '#0e3b3a'], [.5, '#2fa08a'], [1, '#d4f0cf']] }, { along: 0, s: [[0, '#2a2522'], [1, '#6a6059']] },
];
// one flat colour each, for the counter
const TINT = ['#a87441', '#c25f22', '#d9587a', '#d9cdb4', '#93431f', '#2fa08a', '#625a54'];
// what each of them is full of
const GOOP = ['#e39a1c', '#ff5a14', '#ff2f86', '#e6dcae', '#d8331a', '#18d69a', '#8a5cff'].map(h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); });
const MESH_VS = `precision highp float; in vec3 position,normal; in vec2 uv; uniform mat4 uM,uView,uProj; uniform vec3 uLR,uLU,uLD,uCen; uniform float uRb;
centroid out vec3 vW,vT,vCol; centroid out float vA,vX; flat out uint vId; flat out float vGloss; out vec2 vUv;
void main(){ vW=(uM*vec4(position,1.)).xyz; vT=mat3(uM)*normal; vUv=uv; vA=1.; vId=0u; vGloss=0.; vCol=vec3(0.);
#ifdef LIGHT
  vec3 q=vW-uCen; vX=-dot(q,uLD); gl_Position=vec4(dot(q,uLR)/uRb,dot(q,uLU)/uRb,clamp(vX/uRb,-1.,1.)*.9,1.);
#else
  vX=0.; gl_Position=uProj*uView*vec4(vW,1.);
#endif
}`;
const MESH_FS = `precision highp float; precision highp int; precision highp sampler2D;
` + LIGHTING + /* glsl */`
centroid in vec3 vW,vT; in vec2 vUv; uniform sampler2D tCol,tNor,tRou; out vec4 o;
void main(){ sd=uint(gl_FragCoord.x)*1597u+uint(gl_FragCoord.y)*51749u+uSeed*9277u; rnd();
  vec3 C=pow(texture(tCol,vUv).rgb,vec3(2.2)), N=normalize(vT), V=normalize(uEye-vW); float ro=clamp(texture(tRou,vUv).g,.12,1.);
  vec3 dp=dFdx(vW),dq=dFdy(vW); vec2 du=dFdx(vUv),dv=dFdy(vUv); vec3 a=cross(dq,N),b=cross(N,dp),T=a*du.x+b*dv.x,B=a*du.y+b*dv.y; float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); vec3 n=texture(tNor,vUv).xyz*2.-1.; N=normalize(T*m*n.x+B*m*n.y+N*n.z);
  vec3 s=vec3(0.); float al=ro*ro, k=al*.5;
  for(int i=0;i<4;i++){ vec3 L=uLDir[i],h=normalize(L+V); float nl=max(0.,dot(N,L)),nv=max(.03,dot(N,V)),nh=max(0.,dot(N,h)),d=nh*nh*(al*al-1.)+1., D=al*al/(3.1416*d*d), F=.04+.96*pow(1.-max(0.,dot(V,h)),5.), G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
    s+=(C*.3183+min(D*F*G,6.))*nl*uLCol[i]*exp(-min(crossed(i,vW+normalize(vT)*.02,.05),20.)*.6); }
  o=vec4(s,0.); }`;
const PROXY = `precision highp float; centroid in float vX; out vec4 o; void main(){ o=vec4(10.-vX); }`;

export class Crowd {
  constructor(holder, { count = 12 } = {}) {
    this.holder = holder; const small = this.small = Math.min(innerWidth, innerHeight) < 560 || matchMedia('(pointer:coarse)').matches;
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' }); holder.append(r.domElement);
    this._make(r, small); this.booms = []; this.due = 0;
    this.herd = new Herd({ ...this.herdOptions, count }); this.ball = new Ball(); this.apple = null; this.cam = new THREE.PerspectiveCamera(30, 1, .1, 60); this.mid = new THREE.Vector3(0, .4, 0); this.passes = 2; this.lod = 1; this.slow = 17; this.ptr = null; this.auto = 0;
    this._bodies(); this._pointer(); new ResizeObserver(() => this.resize()).observe(holder); this.resize(); this._apple();
    r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.onlost?.(); }); r.domElement.addEventListener('webglcontextrestored', () => location.reload());
    let last = performance.now(); const tick = now => { requestAnimationFrame(tick); const dt = now - last; if (this.lost || small && dt < 13) return; last = now; this.frame(dt); }; requestAnimationFrame(tick);
  }
  // what another animal replaces: _make (fur, colours, floor), herdOptions, _each (one guy, every frame), _bodies, _apple (the prize), setCount
  _make(r, small) {
    this.fur = new WoogieFur(r, { maxHairs: small ? 130000 : 400000, lightMap: small ? 768 : 1280, bodies: MAX + BOOMS }); this.full = small ? 110000 : 340000;
    this.fur.set({ ...PRESETS.Shaggy, hairs: this.full, grad: 1, gradRoot: .45, gradMix: .04, length: .5, thickness: 1.7, headFluff: .12, droop: .34, stand: .85, clumpSize: .17, curl: .2, frizz: .35, flyaway: .03 }); this.fur.lens = 0;
    this.fur.setBack('Black'); this.fur.U.uPool.value = .035; this.eyes = new Eyes(this.fur); this.eyes.set({ eyeSize: .2, blink: 9, fringe: .05 });
    COATS.forEach((c, k) => this.fur._ramp(k, { gradStops: c.s, gradAlong: c.along })); this.floor = new Floor(this.fur, small);
  }
  // ---- how many. alive = the ones that stay, plus drops still waiting for room. onchange(alive) after every change
  get alive() { return this.herd.guys.reduce((n, g) => n + (g.fuse == null && !g.next), 0) + this.due; }
  coats() { return this.herd.guys.filter(g => g.fuse == null && !g.next).map(g => TINT[g.i % COATS.length]); }
  // one falls in from above. false = it is full
  drop() { if (this.alive >= MAX) return false; this.due++; this.onchange?.(this.alive); return true; }
  // this one goes, or any one. false = he is the last
  popOne(g) { const L = this.herd.guys.filter(g => g.fuse == null && !g.next); if (L.length < 2) { if (!g) g = L[0]; if (g) g.no = 1; return false; } (g || L[Math.floor(Math.random() * L.length)]).fuse = 0; this.onchange?.(this.alive); return true; }
  // more: they fall in. Fewer: they go pop, one after the other
  setCount(n) {
    n = Math.min(MAX, Math.max(1, n)); let d = n - this.alive; for (const g of this.herd.guys) if (d > 0 && g.next) { g.next = false; d--; } if (d > 0) this.due += d; while (d < 0 && this.due) { this.due--; d++; }
    const L = this.herd.guys.filter(g => g.fuse == null && !g.next); for (; d < 0; d++) L.splice(Math.floor(Math.random() * L.length), 1)[0].next = true; this.onchange?.(this.alive); }
  _burst(g) {
    const B = g.body; if (this.booms.length >= BOOMS) this.booms.shift(); this.herd.remove(g); const s = g.size, T = (N - 1) * 3, m = N >> 1, x = B.P[m * 3] * s, z = B.P[m * 3 + 2] * s, col = GOOP[g.i % COATS.length];
    const E = [0, 1].map(i => ({ p: new THREE.Vector3(B.P[T] * s, (B.P[T + 1] + .1) * s, B.P[T + 2] * s), v: new THREE.Vector3((i ? 1 : -1) * (.8 + Math.random()) + Math.random() - .5, 4 + 2 * Math.random(), .6 + 1.6 * Math.random()), q: new THREE.Quaternion() }));
    this.booms.push({ t: 1e-3, B, size: s, coat: g.i % COATS.length, E, x, z }); this.floor.splat(x, z, s, col); this.herd.blast(x, z); this.ball.vx += (this.ball.x - x) * 1.5; this.ball.vz += (this.ball.z - z) * 1.5; }
  _bodies() { const n = this.herd.guys.length + this.booms.length; if (n === this.n) return; this.n = n; const each = Math.min(45000, this.full / n); this.fur.s.hairs = each * n; this.fur.s.thickness = Math.min(2.1, 1.7 * Math.sqrt(28000 / each));   // few guys: finer hair
    this.fur.bodies = n; this.fur.sBody.children[0].geometry.instanceCount = n; for (const s of [this.fur.extra.main, this.fur.extra.light]) s.children[0].geometry.instanceCount = 2 * n; }
  async _apple() {
    const at = f => new URL('./apple/' + f, import.meta.url).href, bin = await (await fetch(at('food_apple_01.bin'))).arrayBuffer(), n = 4019, g = new THREE.BufferGeometry(), U = this.fur.U;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin, 0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(bin, 48228, n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, 96456, n * 2), 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, 128608, 21036), 1));
    const tex = f => new THREE.TextureLoader().loadAsync(at(f)).then(t => { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }), [c, no, ro] = await Promise.all(['diff.jpg', 'nor_gl.jpg', 'rough.jpg'].map(tex)), own = this.appleM = { uM: { value: new THREE.Matrix4() } }, F = this.fur, L = { defines: { LIGHT: 1 } }, two = { side: THREE.DoubleSide };
    F.props.push({ on: true, main: F.scene(g, F.mat(MESH_VS, MESH_FS, two, { ...own, tCol: { value: c }, tNor: { value: no }, tRou: { value: ro } })), proxy: F.scene(g, F.mat(MESH_VS, PROXY, { ...L, ...two }, own)), light: F.scene(g, F.mat(MESH_VS, LAYER_FS, { ...F.add, ...L, ...two }, { ...own, uSolid: { value: 8 } })) }); this.apple = true;
  }
  resize() { const w = this.holder.clientWidth || 1, h = this.holder.clientHeight || 1, cap = this.small ? 1.0e6 : 3.2e6; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(cap / (w * h)))); this.r.setSize(w, h); this.cam.aspect = w / h;
    this.setView(this.view); }
  // High: way out and above, more floor to run on. Low: down among them
  setView(name = 'High') { this.view = name; const w = this.holder.clientWidth || 1, h = this.holder.clientHeight || 1, o = this.herd.o, tall = Math.min(1, Math.max(0, (w / h - .5) / .8)), hi = name === 'High';
    o.arenaX = hi ? 3.3 + 3.5 * tall : 2.1 + 1.9 * tall; o.arenaZ = hi ? 6 - 1.6 * tall : 3.7 - .9 * tall; this.fur.U.uPool.value = hi ? .016 : .035; }
  _ray(x, y) { const o = this.cam.position, d = new THREE.Vector3(x, y, .5).unproject(this.cam).sub(o).normalize(), k = d.y < -.02 ? (this.ball.r - o.y) / d.y : 30; return [o.x + d.x * k, o.z + d.z * k]; }
  // who is under the finger: a chain of balls along each body, the nearest to the camera wins. slack = px a finger may miss by. 'ball' = the apple
  pick(x, y, slack = 0) {
    const w = this.holder.clientWidth, h = this.holder.clientHeight, o = this.cam.position, d = new THREE.Vector3(x / w * 2 - 1, 1 - y / h * 2, .5).unproject(this.cam).sub(o).normalize(), v = new THREE.Vector3(), px = 2 * Math.tan(this.cam.fov * Math.PI / 360) / h; let hit = null, best = 1e9, near = null, miss = slack;
    const ball = (who, X, Y, Z, r) => { v.set(X, Y, Z).sub(o); const t = v.dot(d), off = Math.sqrt(Math.max(0, v.lengthSq() - t * t)); if (off < r) { const q = t - Math.sqrt(r * r - off * off); if (q < best) { best = q; hit = who; } } else { const m = (off - r) / (px * t); if (m < miss && who !== 'ball') { miss = m; near = who; } } };
    for (const g of this.herd.guys) if (g.body && g.fuse == null && !g.next) { const P = g.body.P, s = g.size, r = (this.fur.s.radius + this.fur.s.length * .35) * s; for (let i = 0; i < N; i += 4) ball(g, P[i * 3] * s, P[i * 3 + 1] * s, P[i * 3 + 2] * s, r); }
    ball('ball', this.ball.x, this.ball.y, this.ball.z, this.ball.r); return hit || near; }
  // a tap on somebody: he goes. Anywhere else: the apple hops. What counts is what was under the finger when it came down
  _tap(who) { if (!who || who === 'ball') this.ball.toss(); else if (!this.popOne(who)) this.onlast?.(); }
  _pointer() { const c = this.r.domElement; c.style.cssText = 'display:block;touch-action:none'; for (const n of ['contextmenu', 'dragstart', 'selectstart', 'gesturestart']) c.addEventListener(n, e => e.preventDefault()); let tap = null;
    const at = (e, ms) => { const b = c.getBoundingClientRect(); this.ptr = { x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2, until: performance.now() + ms }; }, who = (e, px) => { const b = c.getBoundingClientRect(); return this.pick(e.clientX - b.left, e.clientY - b.top, px); };
    c.addEventListener('pointerdown', e => { if (!e.isPrimary) { tap = null; return; } try { c.setPointerCapture(e.pointerId); } catch {} const g = who(e, e.pointerType === 'mouse' ? 3 : 16); tap = { x: e.clientX, y: e.clientY, t: performance.now(), g }; if (!g || g === 'ball') at(e, 1e9); });   // the apple does not run to a finger that taps a guy
    c.addEventListener('pointermove', e => { if (!e.isPrimary) return; if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) >= 10) tap.far = true; if (!tap || tap.far || !tap.g || tap.g === 'ball') at(e, e.buttons ? 1e9 : 3500); if (e.pointerType === 'mouse' && !e.buttons) { const g = who(e, 3); c.style.cursor = g && g !== 'ball' ? 'pointer' : ''; } });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { if (!e.isPrimary) return; if (n === 'pointerup' && tap && !tap.far && performance.now() - tap.t < 600) this._tap(tap.g); tap = null; if (this.ptr) this.ptr.until = performance.now() + 1500; }); }
  // floor points -> a body that arches as it bunches up and lifts its head, N points evenly along it, at size 1
  _body(g, b, sec) {
    const K = g.P.length, s = g.size, B = g.body ||= { wet: new Float32Array(N), load: new Float32Array(K), soak: new Float32Array(K), last: null, P: new Float32Array(N * 3), Q: null, V: new Float32Array(N * 3), F: new Float32Array(N * 3), G: new Float32Array(N * 3), raw: new Float32Array(N * 3), len: new Float32Array(N), lift: 1 }, L = this.herd.o.length, span = g.span / s, R = this.fur.s.radius;
    const dh = .68 * span, hump = Math.min(1.0, 2 * dh / Math.PI * Math.sqrt(Math.max(0, .68 * L / dh - 1)) * 1.15), up = this.ball.y > this.ball.r * 2 ? 1.25 : 1, t = this.t * (1.3 + g.seed) + g.i * 3; B.lift += ((.62 + .2 * Math.sin(t) + .3 * g.near * Math.abs(Math.sin(t * 3.1))) * up - B.lift) * Math.min(1, sec * 7);
    const air = (g.y || 0) / s; if (g.hit) { B.sq = g.hit; B.sv = 0; g.hit = 0; } B.sv = (B.sv || 0) + (-(B.sq || 0) * 190 - (B.sv || 0) * 11) * Math.min(sec, .03); B.sq = (B.sq || 0) + B.sv * Math.min(sec, .03); const sq = Math.max(-.5, B.sq);   // flat when he lands, then up again
    const at = (k, c) => g.P[Math.min(K - 1, Math.max(0, k))][c] / s;
    for (let i = 0; i < N; i++) { const u = i / (N - 1), x = (1 - u) * (K - 1), k = Math.min(K - 2, Math.floor(x)), f = x - k, o = i * 3, h = (c, d) => { const p = at(k - 1, c), q = at(k, c), r = at(k + 1, c), v = at(k + 2, c); return d ? .5 * ((r - p) + 2 * (2 * p - 5 * q + 4 * r - v) * f + 3 * (3 * q - 3 * r + v - p) * f * f) : .5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - v) * f * f + (3 * q - 3 * r + v - p) * f * f * f); };
      const w = u < .68 ? Math.sin(Math.PI * u / .68) ** 2 : 0, e = Math.min(1, Math.max(0, (u - .6) / .34)), nk = e * e * (3 - 2 * e); B.raw[o] = h(0); B.raw[o + 2] = h(1); B.raw[o + 1] = R * .98 + (hump * w + B.lift * nk - .1 * Math.max(0, (u - .93) / .07)) * (1 - .75 * sq) + air * (1 + .05 * Math.sin(u * 5 + t * 6));
      let dx = -h(0, 1), dz = -h(1, 1); const l = Math.hypot(dx, dz) || 1; B.F[o] = dz / l; B.F[o + 1] = 0; B.F[o + 2] = -dx / l; B.len[i] = i ? B.len[i - 1] + Math.hypot(B.raw[o] - B.raw[o - 3], B.raw[o + 1] - B.raw[o - 2], B.raw[o + 2] - B.raw[o - 1]) : 0; }
    for (let i = 0, j = 0; i < N; i++) { const d = B.len[N - 1] * i / (N - 1); while (j < N - 2 && B.len[j + 1] < d) j++; const f = (d - B.len[j]) / (B.len[j + 1] - B.len[j] || 1); for (let c = 0; c < 3; c++) B.P[i * 3 + c] = B.raw[j * 3 + c] + (B.raw[j * 3 + 3 + c] - B.raw[j * 3 + c]) * f; }
    // the fur hangs on a loose spring behind the body
    if (!B.Q) B.Q = B.P.slice(); const n = Math.max(1, Math.ceil(sec * 120)), h = sec / n, om = 15; for (let q = 0; q < n; q++) for (let i = 0; i < N * 3; i++) { B.V[i] = (B.V[i] + (B.P[i] - B.Q[i]) * om * om * h) / (1 + .7 * om * h); B.Q[i] += B.V[i] * h; }
    for (let i = 0; i < N; i++) { const o = i * 3, x = B.P[o] - B.Q[o], y = B.P[o + 1] - B.Q[o + 1], z = B.P[o + 2] - B.Q[o + 2], m = Math.hypot(x, y, z) * .5, k = .5 * (m > .4 ? .4 / m : 1); B.G[o] = x * k; B.G[o + 1] = y * k; B.G[o + 2] = z * k; }
    for (let i = 0; i < N; i++) { const x = (1 - i / (N - 1)) * (K - 1), k = Math.min(K - 2, Math.floor(x)); B.wet[i] = Math.min(1, B.soak[k] + (B.soak[k + 1] - B.soak[k]) * (x - k)); }
    this.fur.setBody(b, B.P, B.F, B.G, s * (g.swell || 1), 0, g.i % COATS.length, B.wet); return B;
  }
  // bellies pick goop up, push it aside and drag it along
  _tracks(g) {
    const B = g.body, K = g.P.length, F = this.floor; if (!B || g.y > 0) return; B.last ||= g.P.map(p => [...p]); B.col ||= new THREE.Vector3();
    for (let k = 1; k < K - 1; k += 2) { const p = g.P[k], q = B.last[k], dx = p[0] - q[0], dz = p[1] - q[1], d = Math.hypot(dx, dz), here = F.at(p[0], p[1]);
      if (here > .3) { const w = Math.min(1, (here - .25) * .12); B.load[k] += (1 - B.load[k]) * w; for (const j of [k - 1, k, k + 1]) B.soak[j] += (1 - B.soak[j]) * w; const c = this._near(p); if (c) B.col.lerp(c, w * (B.col.lengthSq() ? .5 : 1 / w)); } for (const j of [k, k + 1]) B.soak[j] *= .9994; if (d < .05) continue;
      const turn = Math.atan2(dz, dx), wide = .3 * g.size; if (here > .3) F.put(p[0], p[1], d * 1.4, wide, turn, B.col, .10, 1, true); if (B.load[k] > .03) { F.put(p[0] - dx / 2, p[1] - dz / 2, d * 1.1 + .03, wide, turn, B.col, .8 * B.load[k], 1); B.load[k] *= Math.exp(-d * .09); } B.last[k] = [...p]; }
  }
  _near(p) { let b = null, m = 9; for (const c of this.pools ||= []) { const d = Math.hypot(c.x - p[0], c.z - p[1]); if (d < m) { m = d; b = c.col; } } return b; }
  // what is left of one: fur in the air (the shader does that), eyes bouncing off
  _boom(o, b, sec, box) {
    o.t += sec; this.fur.setBody(b, o.B.P, o.B.F, null, o.size, o.t, o.coat); const R = this.eyes.s.eyeSize * (o.t > 9 ? Math.max(0, 1 - (o.t - 9) / 1.5) : 1), v = new THREE.Vector3();
    o.E.forEach((e, i) => { const r = this.eyes.s.eyeSize * o.size, h = Math.min(sec, .03); e.v.y -= 13 * h; e.p.addScaledVector(e.v, h); if (e.p.y < r) { e.p.y = r; e.v.y = e.v.y < -.6 ? -e.v.y * .55 : 0; e.v.x *= .8 ** (h * 60 / 12); e.v.z *= .8 ** (h * 60 / 12); const w = Math.hypot(e.v.x, e.v.z); if (w > .02) e.q.premultiply(new THREE.Quaternion().setFromAxisAngle(v.set(e.v.z / w, 0, -e.v.x / w), w * h / r)).normalize(); } else e.q.premultiply(new THREE.Quaternion().setFromAxisAngle(v.set(.6, .2, i ? .7 : -.7).normalize(), h * 6)).normalize();
      for (const g of this.herd.guys) for (const u of g.P) { const x = e.p.x - u[0], z = e.p.z - u[1], l = Math.hypot(x, z) || 1e-3, q = .36 * g.size + r; if (l < q && e.p.y < .7) { e.v.x += x / l * (q - l) * 6; e.v.z += z / l * (q - l) * 6; e.p.x += x / l * (q - l) * .5; e.p.z += z / l * (q - l) * .5; } } if (e.v.length() > 7) e.v.setLength(7);
      this.eyes.loose(b, i, v.copy(e.p).divideScalar(o.size).clone(), R, e.q); box.expandByPoint(e.p); });
    const far = o.t < 13 ? 1.6 : 0; box.expandByPoint(v.set(o.x - far, 0, o.z - far)); box.expandByPoint(v.set(o.x + far, o.t < 2 ? 1.6 : .2, o.z + far));
  }
  _each(g, b, sec, box) {
    const v = new THREE.Vector3(), ball = this.ball, B = this._body(g, b, sec), s = g.size, T = (N - 1) * 3, e = T - 9; for (let i = 0; i < N; i += 7) box.expandByPoint(v.set(B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]).multiplyScalar(s)); box.expandByPoint(v.set(B.P[T], B.P[T + 1], B.P[T + 2]).multiplyScalar(s));
      const a = v.set(B.P[T] - B.P[e], (B.P[T + 1] - B.P[e + 1]) * .3, B.P[T + 2] - B.P[e + 2]).normalize(); this.eyes.each(b, { tip: [B.P[T], B.P[T + 1], B.P[T + 2]], aim: a.toArray(), s: { follow: 1 } }, [ball.x / s, ball.y / s, ball.z / s], { position: this.cam.position.clone().divideScalar(s) }, sec, g); this._tracks(g);
      // the ball his face is in: centre halfway between the eyes, wide enough for both
      const [p, q] = [this.fur.U.uEyeP.value[2 * b], this.fur.U.uEyeP.value[2 * b + 1]], A = g.P[0], D = g.P[1], hx = A[0] - D[0], hz = A[1] - D[1], hl = Math.hypot(hx, hz) || 1, cx = (p.x + q.x) / 2 * s - A[0], cz = (p.z + q.z) / 2 * s - A[1], k = Math.min(1, sec * 12), h = g.head ||= { f: 0, s: 0, r: 0 };
      h.f += ((cx * hx + cz * hz) / hl - h.f) * k; h.s += ((cz * hx - cx * hz) / hl - h.s) * k; h.r += ((Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) / 2 + Math.max(p.w, q.w)) * s - h.r) * k; 
  }
  sim(sec) {
    this.t = (this.t || 0) + sec; const now = performance.now(), G = this.herd.guys, ball = this.ball; if (this.ptr && now > this.ptr.until) this.ptr = null;
    ball.step(sec, this.ptr ? this._ray(this.ptr.x, this.ptr.y) : null, this.herd); this.herd.step(sec, ball);
    // about to go: he swells up first. Waiting ones go in turn, a tapped one right away
    while (this.due && G.length < MAX) { this.due--; this.herd.drop(this.view === 'High' ? 4.2 : 3.2, ball); }
    if (!G.some(g => g.queued)) { const g = G.find(g => g.next && g.body); if (g) { g.next = false; g.queued = true; g.fuse = 0; } }
    for (const g of [...G]) { if (g.fuse != null && g.body) { g.fuse += sec; g.swell = 1 + .35 * Math.min(1, g.fuse / .16) ** 2; if (g.fuse > .16) this._burst(g); } else if (g.no) { g.no = Math.max(0, g.no - sec * 2); g.swell = 1 + .12 * g.no * Math.sin(g.no * 19); } }
    this.booms = this.booms.filter(o => o.t < 13.2); this.pools = (this.pools || []).filter(p => (p.t += sec) < 120); for (const o of this.booms) if (!o.pool) { o.pool = true; this.pools.push({ x: o.x, z: o.z, col: GOOP[o.coat], t: 0 }); } this._bodies();
    const box = this.box ||= new THREE.Box3(), v = new THREE.Vector3(); box.makeEmpty(); box.expandByPoint(v.set(ball.x, ball.y, ball.z)); this._view(sec);
    G.forEach((g, b) => this._each(g, b, sec, box));
    this.booms.forEach((o, k) => this._boom(o, G.length + k, sec, box)); this.floor.step(sec);
    this.fur.crowdDone(this.bone || this.herd.o.length, box); if (this.apple) this._prize(); }
  _prize() {
    const ball = this.ball, v = new THREE.Vector3(), k = ball.r * 2 / .0975, m = this.appleM.uM.value; m.compose(v.set(ball.x, ball.y, ball.z), new THREE.Quaternion(...ball.q), new THREE.Vector3(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(0, -.043, 0));
  }
  // eye height, a little above them, and it drifts after the apple
  _view(sec) { const c = this.cam, a = c.aspect, b = this.ball, o = this.herd.o, k = this.mid.userData ? 1 - Math.exp(-sec * 1.1) : 1; this.mid.userData = 1; this.mid.lerp(new THREE.Vector3(b.x * .3, .5, b.z * .12 + .15), k); const hi = this.view === 'High', e1 = hi ? (a < 1 ? 58 : 50) : a < 1 ? 31 : 23, d1 = hi ? (a < 1 ? 19 : 17) : a < 1 ? 9.6 : 7.8, kk = this.camD ? 1 - Math.exp(-sec * 2.2) : 1; this.camD = (this.camD || 0) + (d1 - (this.camD || 0)) * kk; this.camE = (this.camE || 0) + (e1 - (this.camE || 0)) * kk; const d = this.camD, el = this.camE * Math.PI / 180;   // never further: the wall starts behind it
    const f1 = Math.max(30, 2 * Math.atan((o.arenaX + (a < 1 ? .75 : .35)) / (d1 * a) * .92) * 180 / Math.PI); this.camF = this.camF ? this.camF + (f1 - this.camF) * kk : f1; c.fov = this.camF; c.position.set(this.mid.x * .4, this.mid.y + d * Math.sin(el), this.mid.z + d * Math.cos(el)); c.lookAt(this.mid); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  frame(dt) {
    if (dt < 400) { this.slow += (dt - this.slow) * .08; if (this.slow > 25 && (this.hold = (this.hold || 0) + 1) > 12) { this.hold = 0; if (this.passes > 1) this.passes--; else this.lod = Math.max(.3, this.lod * .9); } else if (this.slow < 17.8 && Math.random() < .012) { if (this.lod < 1) this.lod = Math.min(1, this.lod * 1.06); else this.passes = Math.min(4, this.passes + 1); } }
    this.sim(Math.min(dt, 50) / 1000); this.fur.render(this.cam, { passes: this.passes, window: this.passes, lod: this.lod }); this.fps = 1000 / this.slow;
  }
}
