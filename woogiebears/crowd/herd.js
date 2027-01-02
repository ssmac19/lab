// herd.js : who goes where. No drawing, no fur, no three.js: a crowd of soft bodies on a flat floor, and the thing they are after.
// Woogies and the Rustle Truffles bulldogs share this file. Each project only turns a guy's floor points into its own body.
//
// const herd = new Herd({ count: 12 }), ball = new Ball();
// every frame: ball.step(dt, pull, herd); herd.step(dt, ball);
// guy.head = { f, s, r }: optional ball around the face, filled in by the project: how far ahead of point 0, how far to the side, radius.
//   Woogies: its centre is halfway between the two eyes and it is just wide enough to hold both, so nobody gets an eye buried.
// then read per guy: P (floor points [x, z], 0 = head), size, span (floor length now), arch 0..1 (how bunched up), swapT 0..1 (head on its way through, 0 = not), flip (his head is at the other end of the body he was born with), speed, near 0..1, seed
export const HERD = {
  count: 12, points: 9, size: [.46, .68],   // size: smallest and biggest, as a share of a full size guy
  length: 2.5, girth: .76,                  // body length and how wide he is to his neighbours, at size 1
  gait: 'inch',                             // inch: bunch up, then reach. run: keep his length and bounce (for anything with legs)
  stride: .42, pace: 2.3, turn: 75,         // share of the length he gains a step, steps a second, degrees he can bend his neck
  surround: 1,                              // how much they spread out around the thing, 0 = all straight at it
  swap: 0, swapAt: 115, stiff: .02,          // swap: seconds to send his head through his body and out the other end, instead of turning round, when the thing is more than swapAt degrees off. 0 = he turns
  heads: 1,                                 // the head gets its own ball, see guy.head. 0 = off
  keen: 1, arenaX: 4, arenaZ: 2.8,        // 0 = could not care less. Floor they stay on
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), H = 1 / 120;
const rand = s => { const x = Math.sin(s * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

export class Herd {
  constructor(o = {}) { this.o = { ...HERD, ...o }; this.guys = []; this.born = 0; this.t = 0; this.acc = 0; this.count(this.o.count); }
  count(n) {
    const o = this.o; this.guys.length = Math.min(this.guys.length, n);   // fewer: gone at once. To see one off properly use remove()
    while (this.guys.length < n) { const i = this.born++ % 1000;
      const size = o.size[0] + (o.size[1] - o.size[0]) * rand(i + 1), a = i * 2.39996 + .5, r = Math.sqrt((i % n + .6) / Math.max(n, 6)), x = Math.cos(a) * r * o.arenaX * .8, z = Math.sin(a) * r * o.arenaZ * .8, d = rand(i + 31) * 6.283, L = o.length * size / (o.points - 1);
      this.guys.push({ i, kick: [0, 0], size, seed: rand(i + 77), phase: rand(i + 5), arch: 0, span: o.length * size, speed: 0, near: 0, yaw: d, P: Array.from({ length: o.points }, (_, k) => [x - Math.cos(d) * L * k, z - Math.sin(d) * L * k]) });
    }
  }
  // one more, let go at height y (guy.y, 0 = on the floor). He lands where there is most room
  drop(y = 4, tg) {
    this.count(this.guys.length + 1); const o = this.o, g = this.guys[this.guys.length - 1], K = o.points, L = o.length * g.size / (K - 1); let best = -9;
    for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * .8, d = Math.random() * 6.283, half = L * (K - 1) / 2, x = Math.cos(a) * r * o.arenaX + Math.cos(d) * half, z = Math.sin(a) * r * o.arenaZ + Math.sin(d) * half, P = Array.from({ length: K }, (_, k) => [x - Math.cos(d) * L * k, z - Math.sin(d) * L * k]);
      let room = tg ? Math.min(...P.map(p => Math.hypot(p[0] - tg.x, p[1] - tg.z))) - .3 : 9; for (const q of this.guys) if (q !== g) for (const u of q.P) for (const p of P) room = Math.min(room, Math.hypot(p[0] - u[0], p[1] - u[1]) - o.girth * .5 * (g.size + q.size));
      for (const p of P) if (Math.hypot(p[0] / o.arenaX, p[1] / o.arenaZ) > 1) room -= .5; if (room > best) { best = room; g.P = P; g.yaw = d; } }
    g.y = y; g.vy = -1; return g;
  }
  remove(g) { const k = this.guys.indexOf(g); if (k >= 0) this.guys.splice(k, 1); return g; }
  // a bang at x, z: everybody near slides away
  blast(x, z, power = 5, reach = 2.6) { for (const g of this.guys) { const m = g.P[g.P.length >> 1], dx = m[0] - x, dz = m[1] - z, l = Math.hypot(dx, dz) || .1, f = power * Math.max(0, 1 - l / reach); g.kick[0] += dx / l * f; g.kick[1] += dz / l * f; } }
  step(dt, target) { this.acc = Math.min(this.acc + dt, .06); while (this.acc >= H) { this._tick(target); this.acc -= H; } }
  _tick(tg) {
    const o = this.o, G = this.guys, K = o.points; this.t += H;
    for (const g of G) {
      // each comes at it from his own side, so they end up around it instead of in a heap behind it
      const A = g.P[0], B = g.P[1], fx = tg.x - A[0], fz = tg.z - A[1], far = Math.hypot(fx, fz), side = g.i * 2.39996 + this.t * .07, off = o.surround * clamp((far - .5) * .6, 0, 1.3), dx = fx + Math.cos(side) * off, dz = fz + Math.sin(side) * off, R = o.girth * g.size * .5, gap = far - R - tg.r;
      g.near += ((gap < .25 ? 1 : 0) - g.near) * H * 5;
      // straight for it, with a slow wander so they don't march in a line
      let want = Math.atan2(dz, dx) + .55 * Math.sin(this.t * (.5 + g.seed) + g.i * 2.1) * clamp(gap / 2, 0, 1), now = Math.atan2(A[1] - B[1], A[0] - B[0]), d = Math.atan2(Math.sin(want - now), Math.cos(want - now)), m = o.turn * Math.PI / 180;
      g.yaw = now + clamp(d, -m, m);
      if (o.swap) { g.rest = (g.rest ?? 1) - H;
        if (g.swapT) { g.swapT += H / o.swap; if (g.swapT >= 1) { g.swapT = 0; g.flip = !g.flip; g.P.reverse(); g.rest = 1.2 + g.seed; g.yaw = Math.atan2(g.P[0][1] - g.P[1][1], g.P[0][0] - g.P[1][0]); g.head = null; } }
        else { g.fed = Math.abs(Math.atan2(fz, fx) - now); if (g.fed > Math.PI) g.fed = 6.2832 - g.fed; g.itch = g.fed > o.swapAt * Math.PI / 180 && gap > .1 ? (g.itch || 0) + H : 0; if (g.itch > .25 && g.rest < 0) { g.swapT = 1e-4; g.itch = 0; } } }
      if (g.y > 0 || g.vy) { g.vy -= 17 * H; g.y += g.vy * H; if (g.y <= 0) { g.y = 0; g.hit = Math.max(g.hit || 0, Math.min(1, -g.vy / 9)); g.vy = g.vy < -3 ? -g.vy * .28 : 0; } }
      const go = (g.swapT || g.y > 0 ? 0 : 1) * o.keen * (gap > 0 ? clamp(.45 + gap * .4, 0, 1.25) : .35) * (.8 + .4 * g.seed); g.phase += H * o.pace * go;
      const p = g.phase % 1, was = g.span, full = o.length * g.size; let wh, wt;
      if (o.gait === 'inch') { g.arch = .5 - .5 * Math.cos(p * 6.2832); g.span = full * (1 - o.stride * g.arch); wh = p < .5 ? .04 : 1; wt = p < .5 ? 1 : .04; }   // bunching up: the head holds the floor. Reaching: the tail does
      else { g.arch = Math.abs(Math.sin(p * 6.2832)); g.span = full; wh = 1; wt = 1; }
      const push = o.gait === 'inch' ? Math.max(0, g.span - was) * 1.02 : full * o.stride * o.pace * go * H, x0 = A[0], z0 = A[1];
      if (gap > -.05 || o.gait === 'inch') { A[0] += Math.cos(g.yaw) * push; A[1] += Math.sin(g.yaw) * push; }
      const L = g.span / (K - 1);
      for (let it = 0; it < 4; it++) for (let k = 0; k < K - 1; k++) { const a = g.P[k], b = g.P[k + 1], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez) || 1e-6, wa = wh + (wt - wh) * k / (K - 1), wb = wh + (wt - wh) * (k + 1) / (K - 1), c = (l - L) / l / (wa + wb); a[0] += ex * c * wa; a[1] += ez * c * wa; b[0] -= ex * c * wb; b[1] -= ez * c * wb; }
      // stiff enough not to fold up
      for (let k = 1; k < K - 1; k++) { const a = g.P[k - 1], b = g.P[k], c = g.P[k + 1]; b[0] += ((a[0] + c[0]) / 2 - b[0]) * o.stiff; b[1] += ((a[1] + c[1]) / 2 - b[1]) * o.stiff; }
      if (Math.abs(g.kick[0]) + Math.abs(g.kick[1]) > .01) { for (const u of g.P) { u[0] += g.kick[0] * H; u[1] += g.kick[1] * H; } g.kick[0] *= .965; g.kick[1] *= .965; }
      g.speed += (Math.hypot(A[0] - x0, A[1] - z0) / H - g.speed) * H * 6;
    }
    // shove: nobody walks through anybody
    for (let a = 0; a < G.length; a++) for (let b = a + 1; b < G.length; b++) { const p = G[a], q = G[b], R = o.girth * .5 * (p.size + q.size), mid = K >> 1, reach = (p.span + q.span) / 2 + R + .1; if (Math.hypot(p.P[mid][0] - q.P[mid][0], p.P[mid][1] - q.P[mid][1]) > reach) continue;
      for (const u of p.P) for (const v of q.P) { const x = v[0] - u[0], z = v[1] - u[1], l = Math.hypot(x, z) || 1e-4; if (l < R) { const f = (R - l) / l * .16; u[0] -= x * f; u[1] -= z * f; v[0] += x * f; v[1] += z * f; } } }
    if (o.heads) {
      const at = g => { const A = g.P[0], B = g.P[1], x = A[0] - B[0], z = A[1] - B[1], l = Math.hypot(x, z) || 1, e = g.head; return [A[0] + (x * e.f - z * e.s) / l, A[1] + (z * e.f + x * e.s) / l]; };
      const nudge = (g, x, z) => { for (let k = 0; k < 3; k++) { const w = 1 - k * .3; g.P[k][0] += x * w; g.P[k][1] += z * w; } };
      for (const p of G) if (p.head) for (const q of G) { if (q === p) continue; const c = at(p), far = Math.hypot(q.P[K >> 1][0] - c[0], q.P[K >> 1][1] - c[1]); if (far > q.span / 2 + p.head.r + o.girth * q.size + .3) continue;
        for (const v of q.P) { const R = p.head.r + o.girth * .5 * q.size, x = c[0] - v[0], z = c[1] - v[1], l = Math.hypot(x, z) || 1e-4; if (l < R) { const f = (R - l) / l * .12; nudge(p, x * f, z * f); v[0] -= x * f; v[1] -= z * f; } }
        if (q.head && q.i > p.i) { const d = at(q), R = p.head.r + q.head.r, x = c[0] - d[0], z = c[1] - d[1], l = Math.hypot(x, z) || 1e-4; if (l < R) { const f = (R - l) / l * .2; nudge(p, x * f, z * f); nudge(q, -x * f, -z * f); } } }
      if (tg.y < tg.r * 2.5) for (const g of G) if (g.head) { const c = at(g), R = g.head.r + tg.r * .95, x = c[0] - tg.x, z = c[1] - tg.z, l = Math.hypot(x, z) || 1e-4; if (l < R) nudge(g, x / l * (R - l) * .3, z / l * (R - l) * .3); }
    }
    for (const g of G) { const R = o.girth * .5 * g.size + tg.r * .9; for (const u of g.P) {
      if (tg.y < tg.r * 2) { const x = u[0] - tg.x, z = u[1] - tg.z, l = Math.hypot(x, z) || 1e-4; if (l < R) { u[0] += x / l * (R - l) * .3; u[1] += z / l * (R - l) * .3; } }
      const e = Math.hypot(u[0] / o.arenaX, u[1] / o.arenaZ); if (e > 1) { u[0] += (u[0] / e - u[0]) * .05; u[1] += (u[1] / e - u[1]) * .05; } } }
  }
}

// what they are after: rolls, hops, gets bumped by heads. pull = [x, z] where a finger or cursor wants it, or null
export class Ball {
  constructor({ r = .3, x = 1.5, z = 1 } = {}) { Object.assign(this, { r, x, z, y: r, vx: 0, vz: 0, vy: 0, q: [0, 0, 0, 1], t: 0 }); }
  toss(up = 4.4) { if (this.y < this.r * 1.3) { this.vy = up; this.vx *= 1.3; this.vz *= 1.3; } }
  step(dt, pull, herd) {
    dt = Math.min(dt, .05); const n = Math.ceil(dt / H), h = dt / n, o = herd.o;
    for (let i = 0; i < n; i++) {
      this.t += h; const t = this.t, aim = pull || [Math.sin(t * .62) * o.arenaX * .68, Math.sin(t * .93 + .6) * o.arenaZ * .62], k = pull ? 30 : 7, c = pull ? 8.5 : 3.6;
      this.vx += ((aim[0] - this.x) * k - this.vx * c) * h; this.vz += ((aim[1] - this.z) * k - this.vz * c) * h;
      const v = Math.hypot(this.vx, this.vz), top = pull ? 9 : 2.6; if (v > top) { this.vx *= top / v; this.vz *= top / v; }
      for (const g of herd.guys) { const A = g.P[0], x = this.x - A[0], z = this.z - A[1], l = Math.hypot(x, z) || 1e-4, R = herd.o.girth * g.size * .5 + this.r; if (l < R && this.y < this.r * 2.5) { const s = (R - l) * 60; this.vx += x / l * s * h * 6; this.vz += z / l * s * h * 6; } }
      const mx = this.vx * h, mz = this.vz * h; this.x += mx; this.z += mz; const e = Math.hypot(this.x / o.arenaX, this.z / o.arenaZ); if (e > .92) { this.x *= .92 / e; this.z *= .92 / e; }
      this.vy -= 15 * h; this.y += this.vy * h; if (this.y < this.r) { this.y = this.r; this.vy = this.vy < -1 ? -this.vy * .45 : 0; }
      // roll about the sideways axis
      const a = Math.hypot(mx, mz) / this.r; if (a > 1e-6) { const s = Math.sin(a / 2) / (a * this.r), ax = mz * s, az = -mx * s, w = Math.cos(a / 2), [x, y, z, u] = this.q, r = [w * x + ax * u - az * y, w * y + az * x - ax * z, w * z + az * u + ax * y, w * u - ax * x - az * z], l = Math.hypot(...r); this.q = r.map(k => k / l); }
    }
  }
}
