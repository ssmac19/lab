// body.js : floor points -> the body you see. Plain numbers. A spine of N points evenly along a curve that always has the same length:
// he arches as he bunches up, and lifts his neck. The sideways direction is read at the same place as each point, then squared up.
export const N = 64;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function makeBody(K) { return { wet: new Float32Array(N), load: new Float32Array(K), soak: new Float32Array(K), last: null, P: new Float32Array(N * 3), Q: null, V: new Float32Array(N * 3), F: new Float32Array(N * 3), G: new Float32Array(N * 3), lift: .6, hump: .5, arch: new Float32Array(N), nod: new Float32Array(N) }; }
// s: his size. R: how thick. L: his length. t: his own clock. up: looks up at something in the air
export function shapeBody(B, g, { s, R, L, t, up = 1, sec }) {
  const K = g.P.length, ease = (k, to, r) => B[k] += (to - B[k]) * (1 - Math.exp(-sec * r)), air = (g.y || 0) / s;
  ease('lift', (.60 + .12 * Math.sin(t) + .16 * g.near * Math.sin(t * 3.1)) * up, 6);
  if (g.hit) { B.sq = g.hit; B.sv = 0; g.hit = 0; } { const h = Math.min(sec, .03); B.sv = (B.sv || 0) + (-(B.sq || 0) * 190 - (B.sv || 0) * 11) * h; B.sq = (B.sq || 0) + B.sv * h; } const sq = Math.max(-.5, B.sq);   // flat when he lands, then up again
  // he is drawn by slope: walk along him and turn up and down. Two smooth swings make the arch, one the neck. His length can't change that way,
  // and the arch is never sharper than it has to be. Only the size of the swing is looked for: the one that puts his head above point 0
  const at = (k, c) => g.P[clamp(k, 0, K - 1)][c] / s, ds = L / (N - 1), floor = g.span / s, { arch, nod } = B, neck = Math.min(1.35, B.lift * 2.15 / (.42 * L));
  if (!B.ready) { B.ready = true; for (let i = 0; i < N - 1; i++) { const u = (i + .5) / (N - 1); arch[i] = u < .68 ? Math.sin(Math.PI * 2 * u / .68) : 0; nod[i] = u > .58 ? Math.sin(Math.PI * (u - .58) / .42) ** 2 : 0; } }
  const along = a => { let x = 0; for (let i = 0; i < N - 1; i++) x += Math.cos(a * arch[i] + neck * nod[i]); return x * ds; };
  let lo = 0, hi = 2.2; if (along(0) <= floor) hi = 0; else for (let q = 0; q < 12; q++) { const m = (lo + hi) / 2; if (along(m) > floor) lo = m; else hi = m; } B.hump = (lo + hi) / 2;
  const flat = 1 - .75 * sq, total = along(B.hump); let d = 0, y = 0;
  for (let i = 0; i < N; i++) { const x = (1 - d / total) * (K - 1), k = clamp(Math.floor(x), 0, K - 2), f = x - k, o = i * 3, u = i / (N - 1), D = [0, 0];
    for (let c = 0; c < 2; c++) { const p = k ? at(k - 1, c) : 2 * at(0, c) - at(1, c), q = at(k, c), r = at(k + 1, c), v = k < K - 2 ? at(k + 2, c) : 2 * at(K - 1, c) - at(K - 2, c);
      B.P[o + c * 2] = .5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - v) * f * f + (3 * q - 3 * r + v - p) * f * f * f); D[c] = -.5 * ((r - p) + 2 * (2 * p - 5 * q + 4 * r - v) * f + 3 * (3 * q - 3 * r + v - p) * f * f); }
    B.P[o + 1] = R * .98 + Math.max(0, y) * flat + air * (1 + .05 * Math.sin(u * 5 + t * 6)); const l = Math.hypot(...D) || 1; B.F[o] = D[1] / l; B.F[o + 1] = 0; B.F[o + 2] = -D[0] / l;
    if (i < N - 1) { const th = B.hump * arch[i] + neck * nod[i]; d += Math.cos(th) * ds; y += Math.sin(th) * ds; } }
  for (let i = 0; i < N; i++) { const o = i * 3, a = Math.min(i + 1, N - 1) * 3, b = Math.max(i - 1, 0) * 3, F = B.F; let x = B.P[a] - B.P[b], Y = B.P[a + 1] - B.P[b + 1], z = B.P[a + 2] - B.P[b + 2], l = Math.hypot(x, Y, z) || 1; x /= l; Y /= l; z /= l; const d = F[o] * x + F[o + 1] * Y + F[o + 2] * z; F[o] -= x * d; F[o + 1] -= Y * d; F[o + 2] -= z * d; l = Math.hypot(F[o], F[o + 1], F[o + 2]) || 1; F[o] /= l; F[o + 1] /= l; F[o + 2] /= l; }
  // the fur hangs on a loose spring behind the body
  B.Q ||= B.P.slice(); const n = Math.max(1, Math.round(sec * 120)), h = sec / n, om = 15; for (let q = 0; q < n; q++) for (let i = 0; i < N * 3; i++) { B.V[i] = (B.V[i] + (B.P[i] - B.Q[i]) * om * om * h) / (1 + .7 * om * h); B.Q[i] += B.V[i] * h; }
  for (let i = 0; i < N; i++) { const o = i * 3, x = B.P[o] - B.Q[o], Y = B.P[o + 1] - B.Q[o + 1], z = B.P[o + 2] - B.Q[o + 2], m = Math.hypot(x, Y, z) * .5, k = .5 * (m > .4 ? .4 / m : 1); B.G[o] = x * k; B.G[o + 1] = Y * k; B.G[o + 2] = z * k; }
  for (let i = 0; i < N; i++) { const x = (1 - i / (N - 1)) * (K - 1), k = Math.min(K - 2, Math.floor(x)); B.wet[i] = Math.min(1, B.soak[k] + (B.soak[k + 1] - B.soak[k]) * (x - k)); }
  return B;
}
