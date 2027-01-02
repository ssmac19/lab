// worms.js : how woogies move. Takes the herd (who wants to go where, dropping in, blasts) and gives each one a real spine:
// fixed length segments, a limit on every bend, a limit on how fast he can turn, and all of that repaired AFTER the shoving.
// The bulldogs keep using ../herd.js as it is.
import { Herd, Ball } from './herd.js?v=04';
export { Ball };
export const WORM = {
  lay: .86,            // how much of his length lies flat on the floor at full stretch. The rest is in the neck and the arch
  bend: 25,            // most degrees between two segments. 8 segments, so a full U turn needs seven of them
  steer: 48,           // most degrees his nose points away from his neck
  spin: 3.4, ease: 7,  // most radians a second he turns, and how softly he starts and stops turning
  whip: 5.5,           // most radians a second any part of him swings, whoever pushes
  shove: .018,         // most a push can move him in one tick
  headPush: .3,        // how hard a head and somebody else's back push apart
  self: .84,           // head keeps this share of his girth away from his own tail
};
const H = 1 / 120, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Worms extends Herd {
  constructor(o = {}) { super({ ...WORM, ...o }); }
  // whole ticks that always add up to the frame. Left over time made one frame move twice as far as the next
  step(dt, target) { dt = Math.min(dt, .06); const n = Math.max(1, Math.round(dt / H)), h = dt / n; for (let i = 0; i < n; i++) this._tick(target, h); }
  _tick(tg, h = H) {
    const o = this.o, G = this.guys, K = o.points; this.t += h;
    for (const g of G) {
      const A = g.P[0], B = g.P[1], x0 = A[0], z0 = A[1]; g.A ??= Array.from({ length: K - 1 }, (_, k) => Math.atan2(g.P[k][1] - g.P[k + 1][1], g.P[k][0] - g.P[k + 1][0])); g.C ??= Array.from({ length: K }, () => [0, 0]); g.yv ??= 0;
      // each comes at it from his own side, so they end up around it instead of in a heap behind it
      const fx = tg.x - A[0], fz = tg.z - A[1], far = Math.hypot(fx, fz), side = g.i * 2.39996 + this.t * .07, off = o.surround * clamp((far - .5) * .6, 0, 1.3), dx = fx + Math.cos(side) * off, dz = fz + Math.sin(side) * off, R = o.girth * g.size * .5, gap = far - R - tg.r;
      g.near += ((gap < .25 ? 1 : 0) - g.near) * h * 5;
      const neck = g.A[0], want = Math.atan2(dz, dx) + .5 * Math.sin(this.t * (.5 + g.seed) + g.i * 2.1) * clamp(gap / 2, 0, 1);
      // swap (bulldogs): too far round to turn, so his head goes through him and out the other end
      if (o.swap) { g.rest = (g.rest ?? 1) - h;
        if (g.swapT) { g.swapT += h / o.swap; if (g.swapT >= 1) { g.swapT = 0; g.flip = !g.flip; g.P.reverse(); g.A = g.A.reverse().map(a => wrap(a + Math.PI)); g.yaw = g.A[0]; g.yv = 0; g.turn = 0; g.rest = 1.2 + g.seed; g.head = null; continue; } }
        else { g.fed = Math.abs(wrap(Math.atan2(fz, fx) - neck)); g.itch = g.fed > o.swapAt * D && gap > .1 ? (g.itch || 0) + h : 0; if (g.itch > .25 && g.rest < 0) { g.swapT = 1e-4; g.itch = 0; } } }
      // right behind him: pick a side and stay with it
      let e = wrap(want - g.yaw); if (Math.abs(e) > 2.3) { g.turn ||= Math.sign(e) || 1; if (Math.sign(e) !== g.turn) e += g.turn * 6.2832; } else g.turn = 0;
      g.yv += (clamp(e * 5, -o.spin, o.spin) - g.yv) * (1 - Math.exp(-h * o.ease)); g.yaw = wrap(g.yaw + g.yv * h);
      const rel = wrap(g.yaw - neck), m = o.steer * D; if (Math.abs(rel) > m) g.yaw = neck + Math.sign(rel) * m;
      if (g.y > 0 || g.vy) { g.vy -= 17 * h; g.y += g.vy * h; if (g.y <= 0) { g.y = 0; g.hit = Math.max(g.hit || 0, Math.min(1, -g.vy / 9)); g.vy = g.vy < -3 ? -g.vy * .28 : 0; } }
      // bunching up: the head holds the floor. Reaching: the tail does. Facing away he still goes, in a curve
      const go = (g.swapT || g.y > 0 ? 0 : 1) * o.keen * (gap > 0 ? clamp(.45 + gap * .4, 0, 1.25) : .35) * (.8 + .4 * g.seed); g.go = (g.go ?? go) + (go - (g.go ?? go)) * Math.min(1, h * 5); g.phase += h * o.pace * g.go;
      // run: he keeps his length and every point follows the one in front
      if (o.gait === 'run') { const full = o.length * g.size, push = gap > -.05 ? full * o.stride * o.pace * g.go * h : 0; g.span = full; g.arch = Math.abs(Math.sin(g.phase * 6.2832)); for (let k = K - 1; k >= 0; k--) { const a = k ? g.A[k - 1] : g.yaw; g.P[k][0] += Math.cos(a) * push; g.P[k][1] += Math.sin(a) * push; } }
      const inch = o.gait !== 'run', p = g.phase % 1, was = g.span, full = o.length * g.size * o.lay; if (inch) { g.arch = .5 - .5 * Math.cos(p * 6.2832); g.span = full * (1 - o.stride * g.arch); } const reach = p >= .5, push = Math.max(0, g.span - was);
      if (inch && reach) { A[0] += Math.cos(g.yaw) * push; A[1] += Math.sin(g.yaw) * push; }
      if (Math.abs(g.kick[0]) + Math.abs(g.kick[1]) > .01) { for (const u of g.P) { u[0] += g.kick[0] * h; u[1] += g.kick[1] * h; } const k = Math.pow(.965, h / H); g.kick[0] *= k; g.kick[1] *= k; }
      this._solve(g, !inch || reach ? 1 : .04, inch && reach ? .04 : 1);
      g.speed += (Math.hypot(A[0] - x0, A[1] - z0) / h - g.speed) * h * 6;
    }
    // like grains: every point is a ball with its own pscale = body + the part of the fur that doesn't squash. The ends are a bit thinner
    for (const g of G) { const r = o.girth * g.size * .5; g.R ??= []; for (let k = 0; k < K; k++) g.R[k] = r * (k === 0 || k === K - 1 ? .9 : 1); }
    // shoving: everybody writes down where he is being pushed, then all move together
    for (const g of G) for (const c of g.C) c[0] = c[1] = 0;
    const add = (g, k, x, z) => { const c = g.C[k]; c[0] += x; c[1] += z; };
    for (let a = 0; a < G.length; a++) for (let b = a + 1; b < G.length; b++) { const p = G[a], q = G[b], R = o.girth * .5 * (p.size + q.size), mid = K >> 1, reach = (p.span + q.span) / 2 + R + .1; if (Math.hypot(p.P[mid][0] - q.P[mid][0], p.P[mid][1] - q.P[mid][1]) > reach) continue;
      for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { const u = p.P[i], v = q.P[j], x = v[0] - u[0], z = v[1] - u[1], l = Math.hypot(x, z) || 1e-4, R = p.R[i] + q.R[j]; if (l < R) { const f = (R - l) / l * .16; add(p, i, -x * f, -z * f); add(q, j, x * f, z * f); } } }
    const at = g => { const A = g.P[0], c = Math.cos(g.A[0]), s = Math.sin(g.A[0]), e = g.head; return [A[0] + c * e.f - s * e.s, A[1] + s * e.f + c * e.s]; }, nudge = (g, x, z) => { for (let k = 0; k < 4; k++) add(g, k, x * (1 - k * .22), z * (1 - k * .22)); };
    if (o.heads) for (const p of G) if (p.head) { const c = at(p);
      for (const q of G) { if (q === p || Math.hypot(q.P[K >> 1][0] - c[0], q.P[K >> 1][1] - c[1]) > q.span / 2 + p.head.r + o.girth * q.size + .3) continue;
        for (let k = 0; k < K; k++) { const v = q.P[k], R = p.head.r + q.R[k], x = c[0] - v[0], z = c[1] - v[1], l = Math.hypot(x, z) || 1e-4; if (l < R) { const f = (R - l) / l * o.headPush; nudge(p, x * f, z * f); add(q, k, -x * f, -z * f); } }
        if (q.head && q.i > p.i) { const d = at(q), R = p.head.r + q.head.r, x = c[0] - d[0], z = c[1] - d[1], l = Math.hypot(x, z) || 1e-4; if (l < R) { const f = (R - l) / l * .3; nudge(p, x * f, z * f); nudge(q, -x * f, -z * f); } } }
      // his own tail counts too
      for (let k = 5; k < K; k++) { const v = p.P[k], R = p.head.r + o.girth * .5 * p.size * o.self, x = c[0] - v[0], z = c[1] - v[1], l = Math.hypot(x, z) || 1e-4; if (l < R) { const f = (R - l) / l * .12; nudge(p, x * f, z * f); add(p, k, -x * f, -z * f); } }
      if (tg.y < tg.r * 2.5) { const R = p.head.r + tg.r * .95, x = c[0] - tg.x, z = c[1] - tg.z, l = Math.hypot(x, z) || 1e-4; if (l < R) nudge(p, x / l * (R - l) * .3, z / l * (R - l) * .3); } }
    for (const g of G) { const R = o.girth * .5 * g.size + tg.r * .9, C = g.C, P = g.P;
      P.forEach((u, k) => { if (tg.y < tg.r * 2) { const x = u[0] - tg.x, z = u[1] - tg.z, l = Math.hypot(x, z) || 1e-4; if (l < R) add(g, k, x / l * (R - l) * .3, z / l * (R - l) * .3); }
        const e = Math.hypot(u[0] / o.arenaX, u[1] / o.arenaZ); if (e > 1) add(g, k, (u[0] / e - u[0]) * .05, (u[1] / e - u[1]) * .05); });
      // a push spreads along the body, and there is only so much of it at once
      for (let k = 0; k < K; k++) { const a = C[Math.max(0, k - 1)], b = C[k], c = C[Math.min(K - 1, k + 1)], x = (a[0] + 2 * b[0] + c[0]) / 4, z = (a[1] + 2 * b[1] + c[1]) / 4, l = Math.hypot(x, z), f = Math.min(1, o.shove * h / H / (l || 1)); P[k][0] += x * f; P[k][1] += z * f; }
      this._spine(g, h); }
  }
  // soft part: pull the segments to length and open up what is bent too far, the free end moves most
  _solve(g, wh, wt) {
    const o = this.o, K = o.points, P = g.P, L = g.span / (K - 1), two = 2 * L * Math.cos(o.bend * D / 2), w = k => wh + (wt - wh) * k / (K - 1), pull = (i, j, want, k, min) => { const a = P[i], b = P[j], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1e-6; if (min && l >= want) return; const wa = w(i), wb = w(j), c = (l - want) / l / (wa + wb) * k; a[0] += x * c * wa; a[1] += z * c * wa; b[0] -= x * c * wb; b[1] -= z * c * wb; };
    for (let it = 0; it < 5; it++) { for (let k = 0; k < K - 1; k++) pull(k, k + 1, L, 1); for (let k = 0; k < K - 2; k++) pull(k, k + 2, two, .5, true); }
    for (let k = 1; k < K - 1; k++) { const a = P[k - 1], b = P[k], c = P[k + 1]; b[0] += ((a[0] + c[0]) / 2 - b[0]) * o.stiff; b[1] += ((a[1] + c[1]) / 2 - b[1]) * o.stiff; }
  }
  // hard part: lay the spine out again from the middle. Exact lengths, no bend over the limit, nothing swings faster than whip
  _spine(g, h) {
    const o = this.o, K = o.points, P = g.P, A = g.A, n = K - 1, L = g.span / n, b = o.bend * D, r = o.whip * h, mid = n >> 1, N = new Array(n); let x = 0, z = 0;
    for (let k = 0; k < n; k++) { const t = Math.atan2(P[k][1] - P[k + 1][1], P[k][0] - P[k + 1][0]); N[k] = A[k] + clamp(wrap(t - A[k]), -r, r); }
    for (let k = mid - 1; k >= 0; k--) N[k] = N[k + 1] + clamp(wrap(N[k] - N[k + 1]), -b, b); for (let k = mid + 1; k < n; k++) N[k] = N[k - 1] + clamp(wrap(N[k] - N[k - 1]), -b, b);
    const Q = P.map(p => [p[0], p[1]]); for (let k = mid; k > 0; k--) { P[k - 1][0] = P[k][0] + Math.cos(N[k - 1]) * L; P[k - 1][1] = P[k][1] + Math.sin(N[k - 1]) * L; } for (let k = mid; k < n; k++) { P[k + 1][0] = P[k][0] - Math.cos(N[k]) * L; P[k + 1][1] = P[k][1] - Math.sin(N[k]) * L; }
    for (let k = 0; k < K; k++) { x += Q[k][0] - P[k][0]; z += Q[k][1] - P[k][1]; } for (const p of P) { p[0] += x / K; p[1] += z / K; } for (let k = 0; k < n; k++) A[k] = wrap(N[k]);
  }
  drop(y, tg) { const g = super.drop(y, tg); g.A = null; g.A = undefined; return g; }
}
