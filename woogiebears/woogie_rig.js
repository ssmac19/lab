// woogie_rig.js : one curve that leans toward a goal. Plain numbers, no drawing, fixed time step.
// Order: goal -> aim x falloff(u) -> bend limit -> delay -> spring -> idle. Out: joints {p,n,u,lag} for woogie_fur.js.
export const RIG_DEFAULTS = {
  follow: 1, strength: .85, falloff: 1.1, reach: .35, delay: .25, stiffness: 2.2, damping: .45, bendLimit: 24,
  wiggle: .25, wiggleSpeed: .5, breathe: .3, furLag: .6, wind: 0, poke: 1, dolly: .6,
};
const N = 24, H = 1 / 120, HIST = 150;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class Rig {
  constructor() { this.s = { ...RIG_DEFAULTS }; this.t = 0; this.acc = 0; this.radius = .4; this.goal = null; this.g = [.3, 1.6, 2.4]; this.look = this.g; this.next = 0; this.stir = 1; this.hist = Array(HIST).fill(this.g); this.on = 1; this.b = [0, 0, 0]; this.bv = [0, 0, 0]; this.at = .6; this.sq = this.sv = 0; }
  // a poke: u = where on the body (0 tail, 1 head), dir = which way it pushes. He gives way, then bobs until it dies down
  poke(u, dir) { const k = this.s.poke, c = len(this.bv); this.at = clamp(u, .2, 1); for (let q = 0; q < 3; q++) this.bv[q] += dir[q] * k * (c > 14 ? 3 : 9.5); this.sv -= 2.6 * k; this.stir = 1;
    for (let i = 0; i < N - 1; i++) { const w = this._reach((i + 1) / (N - 1)) * 2.4 * k; for (let q = 0; q < 3; q++) this.v[i][q] += dir[q] * w; } }
  _reach(u) { const x = clamp(u / Math.max(.3, this.at), 0, 1); return x * x * (3 - 2 * x); }
  // pts: a drawn pose. lean: what it does instead when following (Stand only: perk up and face you)
  setPose(pts, lean) {
    const c = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 16; k++) { const P = j => pts[clamp(j, 0, pts.length - 1)], f = k / 16, a = P(i - 1), b = P(i), d = P(i + 1), e = P(i + 2); c.push([0, 1, 2].map(q => .5 * (2 * b[q] + (d[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * f * f + (3 * b[q] - 3 * d[q] + e[q] - a[q]) * f * f * f))); } c.push(pts.at(-1));
    const l = [0]; for (let i = 1; i < c.length; i++) l.push(l[i - 1] + len(add(c[i], c[i - 1], -1))); this.L = l.at(-1);
    const at = s => { let i = 1; while (i < l.length - 1 && l[i] < s) i++; return mix(c[i - 1], c[i], clamp((s - l[i - 1]) / (l[i] - l[i - 1] || 1), 0, 1)); };
    const P = Array.from({ length: N }, (_, i) => at(this.L * i / (N - 1))); this.root = P[0]; this.seg = this.L / (N - 1);
    this.pose = P.slice(1).map((p, i) => norm(add(p, P[i], -1)));
    this.lean = lean ? this.pose.map((_, i) => { const a = -.22 + 1.5 * Math.pow((i + 1) / (N - 1), 1.7); return norm([Math.sin(a) * .3, Math.cos(a), Math.sin(a)]); }) : this.pose;
    const rest = this.s.follow ? this.lean : this.pose; this.d = rest.map(x => [...x]); this.v = rest.map(() => [0, 0, 0]); this._place(); this.q = this.p.map(x => [...x]); this.qv = this.p.map(() => [0, 0, 0]);
  }
  _place() { const fl = this.radius * .98, P = [[this.root[0], Math.max(this.root[1], fl), this.root[2]]]; for (let i = 0; i < N - 1; i++) { let q = add(P[i], this.d[i], this.seg * (1 + this.sq)); if (q[1] < fl) { q[1] = fl; this.d[i] = norm(add(q, P[i], -1)); q = add(P[i], this.d[i], this.seg * (1 + this.sq)); } P.push(q); } this.p = P; }
  // returns the furthest any joint moved
  step(dt) {
    const old = this.p; this.acc = Math.min(this.acc + dt, .05); let n = 0; while (this.acc >= H) { this._tick(); this.acc -= H; n++; }
    if (!n) return this.moved || 0; let m = 0; for (let i = 0; i < N; i++) m = Math.max(m, len(add(this.p[i], old[i], -1))); return this.moved = m;
  }
  _tick() {
    const s = this.s, t = this.t += H; this.on += ((s.follow ? 1 : 0) - this.on) * H * 4;
    // nobody there: look somewhere, hold still a while, look somewhere else
    if (!this.goal && t > this.next) { const r = Math.random; this.look = [-1.5 + 3.4 * r(), .9 + 1.7 * r(), 1.7 + 1.1 * r()]; this.next = t + 3.5 + 4 * r(); }
    const goal = this.goal || this.look, rush = Math.min(1, len(add(goal, this.g, -1)) * 3);
    this.stir += (rush - this.stir) * H * (rush > this.stir ? 6 : .9);   // restless while something happens, then he settles
    this.g = mix(this.g, goal, 1 - Math.exp(-H * (this.goal ? 11 : 3))); this.hist.unshift(this.g); this.hist.pop();
    // the bob: a loose spring of its own, so he bobs however stiff he is set
    { const om = 11.5, z = .13; for (let q = 0; q < 3; q++) { this.bv[q] = (this.bv[q] - this.b[q] * om * om * H) / (1 + 2 * z * om * H); this.b[q] += this.bv[q] * H; } const o2 = 19; this.sv = (this.sv - this.sq * o2 * o2 * H) / (1 + .3 * o2 * H); this.sq = clamp(this.sq + this.sv * H, -.22, .18); }
    const wt = t * s.wiggleSpeed * 2.6, fall = s.falloff * (1 - .7 * s.reach), cosMax = Math.cos(s.bendLimit * Math.PI / 180), sinMax = Math.sin(s.bendLimit * Math.PI / 180);
    for (let i = 0; i < N - 1; i++) {
      const u = (i + 1) / (N - 1); let r = norm(mix(this.pose[i], this.lean[i], this.on));
      const w = s.wiggle * .5 * u * this.stir; r = norm(add(r, [Math.sin(wt - u * 4) + .4 * Math.sin(wt * 1.7 + 2), .25 * Math.sin(wt * 1.3 - u * 3), .7 * Math.sin(wt * .8 - u * 3.4 + 1)], w * .5));
      const g = this.hist[Math.min(HIST - 1, Math.round(s.delay * (1 - u) * 110))], to = add(g, this.p[i], -1), far = len(to);
      const k = this.on * s.strength * Math.pow(u, fall) * clamp((far - .15) / .7, 0, 1), T = norm(add(mix(r, norm(to), Math.min(.97, k)), this.b, this._reach(u)));
      const om = 6.2832 * s.stiffness * (1.25 - .45 * u), kk = om * om, c = 2 * s.damping * om, d = this.d[i], v = this.v[i];
      for (let q = 0; q < 3; q++) v[q] = (v[q] + (T[q] - d[q]) * kk * H) / (1 + c * H);
      let e = norm(add(d, v, H)); const b = i ? this.d[i - 1] : [0, 1, 0], ca = dot(e, b);
      if (i && ca < cosMax) { const side = norm(add(e, b, -ca)); e = norm(add(b.map(x => x * cosMax), side, sinMax)); for (let q = 0; q < 3; q++) v[q] *= .9; }
      const a = dot(v, e); for (let q = 0; q < 3; q++) v[q] -= e[q] * a; this.d[i] = e;
    }
    this._place();
    for (let i = 0; i < N; i++) for (let q = 0; q < 3; q++) { const om = 15; this.qv[i][q] = (this.qv[i][q] + (this.p[i][q] - this.q[i][q]) * om * om * H) / (1 + .7 * om * H); this.q[i][q] += this.qv[i][q] * H; }
  }
  joints() {  // frames carried along the curve, so the fur never spins
    const P = this.p, out = []; let T0 = this.d[0], n = norm(add([0, 0, 1], T0, -T0[2]));
    for (let i = 0; i < N; i++) { const T = norm(add(this.d[Math.min(i, N - 2)], this.d[Math.max(i - 1, 0)])), v1 = add(T, T0), c = 1 + dot(T, T0); if (i && c > 1e-4) n = add(add(n, v1, -dot(n, T) / c), [0, 0, 0]); n = norm(add(n, T, -dot(n, T))); T0 = T;
      const l = add(P[i], this.q[i], -1).map(x => x * this.s.furLag), m = len(l); out.push({ p: P[i], n, u: i / (N - 1), lag: m > .45 ? l.map(x => x * .45 / m) : l }); }
    return out;
  }
  get tip() { return this.p[N - 1]; } get aim() { return this.d[N - 2]; }
}
