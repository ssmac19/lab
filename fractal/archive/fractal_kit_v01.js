// Fractal kit v01: one engine for the genre sheets and the gallery. Needs nothing else.
// K.make("deco.14.1") -> fractal, K.draw(ctx, q, x, y, size, seconds), K.svg(q), K.tick(list, time, dt, until).
// A genre is a rule for the shortest-path engine. Never draw a genre's shapes by hand.
const K = (() => { "use strict"; const PI = Math.PI;
// ================= the engine, from index_v13.html, plus: diag (45 degree steps), jit (points off the grid), deal (one line after the other) =================
const look = { fg: "#ffffff", bg: "#000000", transparent: false, bggrid: false, noiseView: false, mesh: false, wedge: false, marks: false, glow: false, labels: false, grid9: true, wedge9: true };
const LOOK0 = { ...look }, VIEW9 = { bggrid: "grid9", wedge: "wedge9" };      // grid paper and wedge are remembered for each view
let steady = false, spin = false, curl = 1;
// ================ from Fractal Sheet v11.1; v02 adds flat (Constant) to growths and waves, v03 adds P.curl ================
const DEFS = [
  { key: "sect",    label: "Sectors",        min: 2,    max: 32,  step: 1,     def: 6,    int: true, grp: "Shape" },
  { key: "seed",    label: "Seed",           min: 0,    max: 500, step: 1,     def: 71,   int: true, hide: true },
  { key: "trsh",    label: "Cull",           min: 0,    max: 1,   step: 0.005, def: 0.39, lim: t => [0, cullTop(t.G, t.P)] },
  { key: "cell",    label: "Cell size",      min: 0.012,max: 0.12,step: 0.001, def: 0.03 },
  { key: "startU",  label: "Start X",        min: -1,   max: 1,   step: 0.005, def: 0, lim: t => startLim(t.P)[0] },
  { key: "startV",  label: "Start Y",        min: -1,   max: 1,   step: 0.005, def: 0, lim: t => startLim(t.P)[1] },
  { key: "nscale",  label: "Noise size",     min: 0.1,  max: 4,   step: 0.01,  def: 1.59, grp: "Cost noise", to: v => Math.log(v / .1) / Math.log(40), from: x => .1 * Math.pow(40, x) },
  { key: "noffset", label: "Noise offset",   min: 0,    max: 20,  step: 0.01,  def: 3.7, hide: true },
  { key: "ninf",    label: "Noise weight",   min: 0,    max: 30,  step: 0.1,   def: 6, hide: true },
  { key: "nshift",  label: "Noise drift X",  min: -3,   max: 3,   step: 0.01,  def: 0, hide: true },
  { key: "grow",    label: "Grow",           min: 0,    max: 1,   step: 0.005, def: 1, grp: "Display" },
  { key: "tail",    label: "Tail",           min: 0,    max: 1,   step: 0.005, def: 0 },
  { key: "dir",     label: "Direction",      min: 0,    max: 1,   step: 1,     def: 0, int: true },
  { key: "fan",     label: "Sweep",          min: -1,   max: 1,   step: 0.01,  def: 0 },
  { key: "rot",     label: "Rotation",       min: -180, max: 180, step: 0.5,   def: 0 },
  { key: "zoom",    label: "Zoom",           min: 0.3,  max: 2,   step: 0.01,  def: 1 },
  { key: "width",   label: "Line width",     min: 0.3,  max: 5,   step: 0.05,  def: 1 },
];
// changing these only redraws; the rest rebuild the paths
const DISPLAY = new Set(["grow", "tail", "dir", "fan", "rot", "zoom", "width"]);
// changing these rebuilds the graph + shortest-path tree; trsh alone only re-picks the ends
const TREE_KEYS = ["sect", "seed", "cell", "startU", "startV", "nscale", "noffset", "ninf", "nshift", "diag", "jit"];
const PRESETS = [
  { sect: 4,  seed: 12,  cell: 0.034, trsh: 0.42, rot: 45 },
  { sect: 8,  seed: 71,  cell: 0.028, trsh: 0.39 },
  { sect: 2,  seed: 48,  cell: 0.03,  trsh: 0.5,  rot: 0 },
  { sect: 4,  seed: 203, cell: 0.026, trsh: 0.35, ninf: 9 },
  { sect: 8,  seed: 5,   cell: 0.04,  trsh: 0.3,  rot: 22.5 },
  { sect: 24, seed: 33,  cell: 0.02,  trsh: 0.22, nscale: 0.9 },
  { sect: 32, seed: 9,   cell: 0.016, trsh: 0.3 },
  { sect: 12, seed: 140, cell: 0.022, trsh: 0.28, ninf: 12 },
  { sect: 16, seed: 301, cell: 0.02,  trsh: 0.33, nscale: 0.6 },
];
// the highest cull that still leaves three branches
function cullTop(g, P) {
  if (!g) return 1; const seed = Math.round(P.seed), v = [];
  for (let i = 0; i < g.N; i++) if (g.onEdge[i] && i !== g.start) v.push(rand01(i, seed));
  v.sort((a, b) => b - a); return Math.max(0, Math.floor(((v[2] || 0) - 1e-4) / .005) * .005);
}
// how far the start point can move and still be inside the wedge
function startLim(P) {
  const h = Math.PI / Math.max(2, Math.round(P.sect)), S = Math.sin(h), C = Math.cos(h), rng = mulberry(Math.round(P.seed) * 9973 + 1);
  let u = rng(), v = rng(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
  const sx = -v * S, sy = u + v * C, y = clamp(sy + P.startV, 0, 1), left = y <= C && C > 1e-6 ? y * S / C : S * (1 - y) / (1 - C);
  return [[-left - sx, -sx], [-sy, 1 - sy]];
}
const freshAnim = d => ({ on: false, lo: d.min, hi: d.max, period: 8, wave: "sine", phase: 0 });
function makeTile(preset) {
  const P = {}, A = {};
  DEFS.forEach(d => { P[d.key] = preset && d.key in preset ? preset[d.key] : d.def; A[d.key] = freshAnim(d); });
  // B = base values of the keys a motion recipe animates, M = the recipe; intro/flash = timestamps
  return { P, A, G: null, dirty: true, B: null, M: null, intro: 0, flash: 0 };
}
const ring = i => Math.abs(i % 3 - 1) + Math.abs(Math.floor(i / 3) - 1);   // 0 centre, 1 edges, 2 corners
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------------- noise ----------------
function hash3(x, y, z, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return h >>> 0;
}
function worley3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let best = 1e9;
  for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = xi + dx, cy = yi + dy, cz = zi + dz;
    const h = hash3(cx, cy, cz, 0);
    const px = cx + (h & 1023) / 1023, py = cy + ((h >>> 10) & 1023) / 1023, pz = cz + ((h >>> 20) & 1023) / 1023;
    const d = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
function worleyFBM(x, y, z) {
  let sum = 0, amp = 1, norm = 0, f = 1;
  for (let o = 0; o < 3; o++) { sum += amp * worley3(x * f, y * f, z * f + o * 17.3); norm += amp; amp *= 0.5; f *= 2; }
  return sum / norm / 0.9;
}
function rand01(i, seed) { return hash3(i, seed, 911, 7) / 4294967296; }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------- geometry build (mirrors the SOP chain) ----------------
const treeKey = p => TREE_KEYS.map(k => k === "sect" ? Math.max(2, Math.round(p[k])) : k === "seed" ? Math.round(p[k]) : p[k]).join();
function buildTree(p, key) {
  const sect = Math.max(2, Math.round(p.sect));
  const h = Math.PI / sect;                                   // transform1: rz = (360/sect)/2
  const poly = [[0, 0], [0, 1], [-Math.sin(h), Math.cos(h)]];  // line + rotated copy + add -> polyfill wedge
  const s = p.cell;
  const xs = [], ys = [], adj = [], keyMap = new Map();
  const node = (x, y) => {
    const k = Math.round(x * 1e6) + "," + Math.round(y * 1e6);
    let id = keyMap.get(k);
    if (id === undefined) { id = xs.length; keyMap.set(k, id); xs.push(x); ys.push(y); adj.push([]); }
    return id;
  };
  const link = (a, b) => { if (a === b || adj[a].includes(b)) return; adj[a].push(b); adj[b].push(a); };
  const span = (axis, c) => {
    const hits = [];
    for (let i = 0; i < 3; i++) {
      const P0 = poly[i], P1 = poly[(i + 1) % 3];
      const a0 = P0[axis] - c, a1 = P1[axis] - c;
      if (a0 * a1 <= 0 && P0[axis] !== P1[axis]) { const t = a0 / (a0 - a1); hits.push(P0[1 - axis] + t * (P1[1 - axis] - P0[1 - axis])); }
    }
    if (hits.length < 2) return null;
    return [Math.min(...hits), Math.max(...hits)];
  };
  const runLine = (axis, c) => {                               // divide1 (brick): grid lines clipped to wedge
    const r = span(axis, c); if (!r || r[1] - r[0] < 1e-9) return;
    const vals = [r[0]];
    for (let i = Math.floor(r[0] / s) + 1; i * s < r[1] - 1e-7; i++) if (i * s > r[0] + 1e-7) vals.push(i * s);
    vals.push(r[1]);
    let prev = -1;
    for (const v of vals) { const id = axis === 1 ? node(v, c) : node(c, v); if (prev >= 0) link(prev, id); prev = id; }
  };
  for (let j = 1; j * s < 1 - 1e-7; j++) runLine(1, j * s);
  for (let i = -1; i * s > poly[2][0] + 1e-7; i--) runLine(0, i * s);
  poly.forEach(q => node(q[0], q[1]));
  const onEdge = new Uint8Array(xs.length);
  for (let e = 0; e < 3; e++) {
    const P0 = poly[e], P1 = poly[(e + 1) % 3];
    const dx = P1[0] - P0[0], dy = P1[1] - P0[1], L2 = dx * dx + dy * dy;
    const list = [];
    for (let i = 0; i < xs.length; i++) {
      const t = ((xs[i] - P0[0]) * dx + (ys[i] - P0[1]) * dy) / L2;
      if (t < -1e-6 || t > 1 + 1e-6) continue;
      const qx = P0[0] + t * dx - xs[i], qy = P0[1] + t * dy - ys[i];
      if (qx * qx + qy * qy < 1e-10) list.push([t, i]);
    }
    list.sort((a, b) => a[0] - b[0]);
    for (let k = 0; k < list.length; k++) { onEdge[list[k][1]] = 1; if (k) link(list[k - 1][1], list[k][1]); }
  }
  const N = xs.length;
  if (p.diag) { const at = (i, j) => keyMap.get(Math.round(i * s * 1e6) + "," + Math.round(j * s * 1e6)), I = Math.ceil(1 / s);
    const ok = (a, b) => a !== undefined && b !== undefined && !adj[a].includes(b);
    for (let i = -I; i < 0; i++) for (let j = 0; j < I; j++) { const a = at(i, j), b = at(i + 1, j + 1), c = at(i, j + 1), d = at(i + 1, j); if (p.diag > 0 && ok(a, b)) link(a, b); if (p.diag !== 1 && ok(c, d)) link(c, d); } }
  if (p.jit) for (let i = 0; i < N; i++) if (!onEdge[i]) { const u = hash3(i, 5, 77, 1) / 4294967296 - .5, v = hash3(i, 9, 31, 2) / 4294967296 - .5; xs[i] += u * p.jit * s; ys[i] += v * p.jit * s; }
  const mask = new Float32Array(N), f = 1 / p.nscale;            // attribnoise1 (worley fBm, remapped)
  for (let i = 0; i < N; i++) {
    const n = worleyFBM((xs[i] + p.nshift) * f + 13.1, ys[i] * f + 7.7, p.noffset * 0.5);
    mask[i] = Math.min(1, Math.max(0, (n - 0.1148) / (1 - 0.1148)));
  }
  const rng = mulberry(Math.round(p.seed) * 9973 + 1);          // scatter1 + attribwrangle1: start point
  let u = rng(), v = rng(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
  const sx = u * poly[1][0] + v * poly[2][0] + p.startU, sy = u * poly[1][1] + v * poly[2][1] + p.startV;
  let start = 0, bd = 1e9;
  for (let i = 0; i < N; i++) { const d = (xs[i] - sx) ** 2 + (ys[i] - sy) ** 2; if (d < bd) { bd = d; start = i; } }
  // findshortestpath1; plen = drawn length along the tree, used by Grow
  const dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), plen = new Float64Array(N);
  dist[start] = 0;
  const heap = [[0, start]];
  const push = it => { heap.push(it); let i = heap.length - 1;
    while (i > 0) { const pa = (i - 1) >> 1; if (heap[pa][0] <= heap[i][0]) break; [heap[pa], heap[i]] = [heap[i], heap[pa]]; i = pa; } };
  const pop = () => { const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; let i = 0;
      for (;;) { const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
    return top; };
  while (heap.length) {
    const [d, a] = pop(); if (d > dist[a]) continue;
    for (const b of adj[a]) {
      const len = Math.hypot(xs[a] - xs[b], ys[a] - ys[b]);
      const nd = d + len * (1 + p.ninf * 0.5 * (mask[a] + mask[b]));
      if (nd < dist[b]) { dist[b] = nd; prev[b] = a; plen[b] = plen[a] + len; push([nd, b]); }
    }
  }
  return { key, sect, xs, ys, adj, mask, start, onEdge, prev, plen, poly, N };
}
function build(p, old) {
  const key = treeKey(p);
  const T = old && old.key === key ? old : buildTree(p, key);
  const { N, onEdge, start, prev, plen, xs, ys } = T, seed = Math.round(p.seed);
  const ends = [];                                               // group2 (unshared) + attribwrangle2 cull
  for (let i = 0; i < N; i++) if (onEdge[i] && i !== start && rand01(i, seed) > p.trsh) ends.push(i);
  const used = new Set(), segs = []; let maxL = 0;
  for (const e of ends) {
    if (prev[e] >= 0 && plen[e] > maxL) maxL = plen[e];
    let c = e;
    while (prev[c] >= 0) { const a = prev[c], k = a < c ? a * N + c : c * N + a;
      if (used.has(k)) break; used.add(k); segs.push(a, c); c = a; }
  }
  const main = new Path2D(); let lastEnd = -1;
  for (let i = 0; i < segs.length; i += 2) {
    if (segs[i + 1] !== lastEnd) main.moveTo(xs[segs[i + 1]], ys[segs[i + 1]]);
    main.lineTo(xs[segs[i]], ys[segs[i]]); lastEnd = segs[i];
  }
  return Object.assign({}, T, { ends, segs, main, maxL: Math.max(maxL, 1e-6), gf: -1, gp: null });
}
// segments between tail and f (0..1 of the longest branch); dir 0 = from the start point to the tips, 1 = from the tips back
function eachSeg(g, f, cb, tail = 0, dir = 0) {
  const s = g.segs, L = g.plen, X = g.xs, Y = g.ys, M = g.maxL, all = f >= 1 && tail <= 0;
  const lo = dir ? M * (1 - f) : M * tail, hi = dir ? M * (1 - tail) : M * f;
  if (hi <= lo) return;
  for (let i = 0; i < s.length; i += 2) {
    const a = s[i], c = s[i + 1];
    if (all) { cb(X[a], Y[a], X[c], Y[c]); continue; }
    const la = L[a], lc = L[c]; if (la >= hi || lc <= lo) continue;
    const d = lc - la || 1, u = Math.max(0, (lo - la) / d), v = Math.min(1, (hi - la) / d);
    cb(X[a] + (X[c] - X[a]) * u, Y[a] + (Y[c] - Y[a]) * u, X[a] + (X[c] - X[a]) * v, Y[a] + (Y[c] - Y[a]) * v);
  }
}
function growPath(g, f, tail = 0, dir = 0) {
  if (f >= 1 && tail <= 0) return g.main;
  const key = f + "|" + tail + "|" + dir;
  if (g.gf === key) return g.gp;
  const p = new Path2D(); eachSeg(g, f, (x1, y1, x2, y2) => { p.moveTo(x1, y1); p.lineTo(x2, y2); }, tail, dir);
  g.gf = key; g.gp = p; return p;
}
// Sweep: each sector runs a little later than the one before. Above 0: from one side across to the other; below 0: around
function sweep(g, P, i, f) {
  let t = P.tail || 0; const a = Math.abs(P.fan || 0);
  if (a && (f < 1 || t > 0)) {
    const n = g.sect, j = P.fan < 0 && Math.round(P.seed) % 2 ? (n - i) % n : i, o = P.fan > 0 ? Math.min(i, n - i) / (n / 2) : j / n;
    f = clamp(f * (1 + a) - a * o, 0, 1); t = clamp(t * (1 + a) - a * o, 0, 1);
  }
  return [f, t];
}
function wedgePath(g, P, i, f) { const [a, b] = sweep(g, P, i, f); return growPath(g, a, b, P.dir || 0); }

// ---------------- grow: builds the design outward, holds, takes it back in, over and over ----------------
// branch: a stem comes first, side shoots split off it at their own moments, each uncurls from its fork (see plantAt)
// sprout, reach: see "live growth" below
// up = seconds until it stands still (the live ones settle a little after their ends arrive)
const GROW = { branch: { secs: 7.5, up: 7.5 }, sprout: { secs: 9, up: 10.4, live: true }, reach: { secs: 7, up: 8.4, live: true } };
const GHOLD = 1.4, GREST = 0.35;                  // seconds the finished design stands, and the empty pause before the next round
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
// ---- live growth: nothing is uncovered, the shortest paths are solved again while the tool's settings move ----
// solve(): same search as buildTree, on the same grid, from the centre, for any noise weight;
// pull 0..1 makes the design's own lines (R = parent list) the easier ground, so routes settle into the picture
function solve(g, start, ninf, R, pull) {
  const { xs, ys, adj, mask, N } = g, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
  const heap = [[0, start]]; dist[start] = 0;
  while (heap.length) {
    const top = heap[0], z = heap.pop();
    if (heap.length) { heap[0] = z; let i = 0; for (;;) { const l = 2 * i + 1; let m = i;
      if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1;
      if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
    const [d, a] = top; if (d > dist[a]) continue;
    for (const b of adj[a]) {
      const nd = d + Math.hypot(xs[a] - xs[b], ys[a] - ys[b]) * (1 + ninf * 0.5 * (mask[a] + mask[b])) * (R[a] === b || R[b] === a ? 1 - pull : 1);
      if (nd < dist[b]) { dist[b] = nd; prev[b] = a; let i = heap.push([nd, b]) - 1;
        while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }
    }
  }
  return prev;
}
function liveStart(t, mode) {
  const g = t.G, P = t.P, seed = Math.round(P.seed), s = P.cell;
  const S = { g, mode, prev: g.prev, key: "", lines: [], cells: new Map(), out: null, cull: P.trsh, ninf: P.ninf };
  for (let i = 0; i < g.N; i++) { const k = Math.round(g.xs[i] / s) + "," + Math.round(g.ys[i] / s); const l = S.cells.get(k); if (l) l.push(i); else S.cells.set(k, [i]); }
  // one line per kept end; sample distances are its real corners, so it lands exactly on the finished picture
  // the same drawn lines, read from the point nearest the centre instead of from the tool's start point
  const byNode = new Map(), nb = new Map(), R = new Int32Array(g.N).fill(-2), len = new Float64Array(g.N), rad = n => Math.hypot(g.xs[n], g.ys[n]);
  for (let i = 0; i < g.segs.length; i += 2) for (const [a, b] of [[g.segs[i], g.segs[i + 1]], [g.segs[i + 1], g.segs[i]]]) { if (!nb.has(a)) nb.set(a, []); nb.get(a).push(b); }
  let c0 = g.start; for (const n of nb.keys()) if (rad(n) < rad(c0)) c0 = n;
  S.root = c0; S.R = R; S.laid = new Uint8Array(g.N); S.laid[c0] = 1; R[c0] = -1;
  const walk = [c0]; for (let i = 0; i < walk.length; i++) for (const b of nb.get(walk[i]) || []) if (R[b] === -2) { R[b] = walk[i]; len[b] = len[walk[i]] + Math.hypot(g.xs[b] - g.xs[walk[i]], g.ys[b] - g.ys[walk[i]]); walk.push(b); }
  // every tip of that tree, the tool's own start point included
  const inner = new Set(walk.map(n => R[n])), ends = walk.filter(n => n !== c0 && !inner.has(n)).sort((a, b) => len[b] - len[a]);
  let far = 0;
  for (const e of ends) {
    const nodes = []; for (let c = e; c >= 0; c = R[c]) nodes.push(c); nodes.reverse();
    let j = nodes.length - 1; while (j > 0 && !byNode.has(nodes[j])) j--;
    const mom = byNode.size ? byNode.get(nodes[j]) : null;
    const L = { e, mom, from: mom ? len[nodes[j]] : 0, jx: g.xs[nodes[j]], jy: g.ys[nodes[j]], len: len[e], keep: rand01(e, seed), at: [], born: 0, alive: false, x: null };
    for (const n of nodes) L.at.push(len[n]);
    L.nodes = nodes;
    for (let k = nodes.length + 10; k > 0; k--) L.at.push(L.at[L.at.length - 1] + s);      // spare length for detours
    for (const n of nodes) if (!byNode.has(n)) byNode.set(n, L);
    far = Math.max(far, L.len); S.lines.push(L);
  }
  // birth: once the line it splits from has got that far; the cull threshold's own random order spreads them out
  for (const L of S.lines) {
    if (mode === "reach" && P.deal) { const x = g.xs[L.e], y = g.ys[L.e], r = Math.hypot(x, y), h = Math.PI / g.sect, a = Math.atan2(-x, y) / h, o = a < .002 || a > .998 ? 1 - r : Math.abs(a - .5) * 2; L.born = .62 * clamp(o, 0, 1) + (a > .5 ? .03 : 0); L.span = .3; continue; }
    if (mode === "reach") { L.born = 0.08 * L.keep; L.span = 0.92 - L.born; continue; }
    if (!L.mom) { L.born = 0; L.span = 0.4; continue; }
    const m = L.mom, pass = m.born + m.span * 0.7 * Math.max(0, (L.from - m.from) / Math.max(1e-6, m.len - m.from));
    L.born = pass + 0.03 + 0.2 * L.keep;
    L.span = 0.2 + 0.25 * (L.len - L.from) / far;
  }
  // stretch time so births and arrivals fill all of it evenly; order is kept, so no branch comes before its fork
  if (mode === "sprout") {
    const T = [0]; for (const L of S.lines) T.push(L.born, L.born + L.span); T.sort((a, b) => a - b);
    const last = T[T.length - 1], warp = x => 0.4 * x / last + 0.6 * T.indexOf(x) / (T.length - 1);
    for (const L of S.lines) { const a = warp(L.born), b = warp(L.born + L.span); L.span = Math.max(0.14 + 0.3 * (L.len - L.from) / far, b - a); L.born = L.mom ? Math.min(a, 1 - L.span) : 0; }   // long branches get more time
  }
  S.lines.sort((a, b) => a.born - b.born);
  return S;
}
function liveNear(S, x, y) {
  const g = S.g, s = g.cellSize, ci = Math.round(x / s), cj = Math.round(y / s); let best = -1, bd = 1e9;
  for (let r = 1; r < 4 && best < 0; r++) for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
    const l = S.cells.get(i + "," + j); if (l) for (const n of l) { const d = (g.xs[n] - x) ** 2 + (g.ys[n] - y) ** 2; if (d < bd) { bd = d; best = n; } } }
  return best < 0 ? g.start : best;
}
// where a branch's tip is heading: its general course from fork to end, corners averaged away; exact at w = 1
function liveCourse(g, L, w) {
  const d = L.from + (L.len - L.from) * w, h = 0.2 * (L.len - L.from) * Math.min(w, 1 - w) * 2, m = L.nodes.length; let x = 0, y = 0, j = 1;
  for (let i = -3; i <= 3; i++) {
    const at = clamp(d + h * i / 3, 0, L.len); while (j < m - 1 && L.at[j] < at) j++;
    const a = L.nodes[j - 1], b = L.nodes[j], u = clamp((at - L.at[j - 1]) / Math.max(1e-9, L.at[j] - L.at[j - 1]), 0, 1);
    x += g.xs[a] + (g.xs[b] - g.xs[a]) * u; y += g.ys[a] + (g.ys[b] - g.ys[a]) * u;
  }
  return [x / 7, y / 7];
}
function liveStep(t, dt) {         // dt already includes the Speed slider; returns true when at rest
  const g = t.G, P = t.P, go = t.gro, secs = GROW[go.mode].secs;
  g.cellSize = P.cell;
  if (!go.S || go.S.g !== g) { if (go.S) return true; go.S = liveStart(t, go.mode); }
  const S = go.S, f = clamp(go.t / secs, 0, 1), end = f >= 1;
  // the driven settings: noise weight rises from an even field, cull threshold falls (births), ends walk out
  const sx = g.xs[S.root], sy = g.ys[S.root];
  S.ninf = P.ninf * Math.round(smooth(f / 0.8) * 40) / 40;
  const pull = 0.97 * Math.round(smooth(f / 0.8) * 40) / 40;
  if (S.key !== pull) { S.key = pull; S.prev = solve(g, S.root, S.ninf, S.R, pull);
    if (f >= 0.8) S.R.forEach((p, n) => { if (p > -2) S.prev[n] = p; }); }
  const q = 1 - Math.exp(-dt * 7); let err = 0, cull = 1;
  for (const L of S.lines) {
    if (f < L.born) continue;
    if (!L.x && L.mom && S.mode === "sprout" && f < 0.88) {     // wait until the line it splits from has really reached the fork
      const m = L.mom; if (!m.x) continue;
      let k = 0; while (k < m.at.length - 1 && m.at[k] < L.from - 1e-9) k++;
      if (Math.hypot(m.x[k] - L.jx, m.y[k] - L.jy) > 0.05) continue;
      L.span = Math.max(0.12, Math.min(L.span, 1 - f)); L.born = Math.min(f, 0.88);
    }
    cull = Math.min(cull, L.keep);
    const n = L.at.length;
    if (!L.x) {                    // split: starts lying exactly on the line it comes from, up to the fork
      L.x = new Float64Array(n); L.y = new Float64Array(n); L.u = new Float64Array(n); L.v = new Float64Array(n);
      const m = L.mom && L.mom.x ? L.mom : null; let k = 0;
      if (m) while (k < m.at.length - 1 && m.at[k] < L.from - 1e-9) k++;
      for (let i = 0; i < n; i++) { const j = Math.min(i, k);
        L.x[i] = m ? m.x[j] : sx; L.y[i] = m ? m.y[j] : sy; L.u[i] = m ? m.u[j] : sx; L.v[i] = m ? m.v[j] : sy; }
    }
    // the end walks out from the fork to its place on the wedge edge; the solver decides the way there
    const w = smooth((f - L.born) / L.span);
    const [gx, gy] = S.mode === "sprout" ? liveCourse(g, L, w) : [sx + (g.xs[L.e] - sx) * w, sy + (g.ys[L.e] - sy) * w];
    // the way behind a tip sets once it has passed, so the next branches have something to split from
    if (S.mode === "sprout") { const d = L.from + (L.len - L.from) * w - (w < 1 ? 0.05 : 0); let i = L.set || 1; while (i < L.nodes.length && L.at[i] <= d + 1e-9) S.laid[L.nodes[i++]] = 1; L.set = i; }
    const X = [], Y = [];
    X.push(gx); Y.push(gy);
    const near = w >= 1 ? L.e : liveNear(S, gx, gy); for (let c = near; c >= 0; c = S.laid[c] || w >= 1 ? S.R[c] : S.prev[c]) { X.push(g.xs[c]); Y.push(g.ys[c]); }
    if (X.length > 2) { X.splice(1, 1); Y.splice(1, 1); }      // the end itself stands in for its nearest grid point
    let i = X.length - 1, d0 = 0, sl = Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
    for (let k = 0; k < n; k++) {
      while (i > 1 && d0 + sl < L.at[k] - 1e-9) { d0 += sl; i--; sl = Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); }
      const u = sl > 1e-9 ? Math.min(1, (L.at[k] - d0) / sl) : 1, x = X[i] + (X[i - 1] - X[i]) * u, y = Y[i] + (Y[i - 1] - Y[i]) * u;
      L.u[k] += (x - L.u[k]) * q; L.v[k] += (y - L.v[k]) * q;
      L.x[k] += (L.u[k] - L.x[k]) * q; L.y[k] += (L.v[k] - L.y[k]) * q;
      if (end) err = Math.max(err, Math.abs(x - L.x[k]), Math.abs(y - L.y[k]));
    }
  }
  S.cull = Math.max(P.trsh, cull); S.out = null;
  return end && err < 4e-4;
}
function liveSegs(S, cb) {         // lines that run together are drawn once
  const seen = new Set(), Q = 1200, B = 4096;
  for (const L of S.lines) { if (!L.x) continue;
    let pk = -1, px = 0, py = 0;
    for (let i = 0; i < L.x.length; i++) {
      const x = L.x[i], y = L.y[i], k = Math.round(x * Q + 2048) * B + Math.round(y * Q + 2048);
      if (k === pk) continue;
      if (pk >= 0) { const h = pk < k ? pk * 16777216 + k : k * 16777216 + pk; if (!seen.has(h)) { seen.add(h); cb(px, py, x, y); } }
      pk = k; px = x; py = y;
    } }
}
// The live growth runs once, in even steps, and is kept as a tape; the tape plays forward, backward and again.
// t.gro = { mode, t, rate }: t runs through one round: out, hold, back in, pause
const TAPE = 15;                                  // kept pictures per second, blended in between (the solver steps at twice that)
// flat = Constant: only the stretch where something moves, from the first shoots to the last ends landing
function growTop(go) { return go.flat ? { branch: 6.7, sprout: 8.7, reach: 7.1 }[go.mode] : GROW[go.mode].up; }
function growLow(go) { return go.flat ? { branch: .1, sprout: .5, reach: .9 }[go.mode] : 0; }
function growCycle(mode, flat) { const go = { mode, flat }; return flat ? 2 * (growTop(go) - growLow(go)) : 2 * GROW[mode].up + GHOLD + GREST; }
function growAt(go) {              // how far the growth has got, in its own seconds
  const lo = growLow(go), u = growTop(go) - lo, t = go.t, H = go.flat ? 0 : GHOLD;
  return lo + (t <= 0 ? 0 : t <= u ? t : t <= u + H ? u : Math.max(0, 2 * u + H - t));
}
function growTape(g, P, mode) {
  if (g.tape && g.tape.mode === mode) return g.tape;
  return g.tape = { mode, fr: [new Int16Array(0)], set: [[P.ninf, 1]], n: 0, done: false, lens: null, sim: { G: g, P: Object.assign({}, P), gro: { mode, t: 0, S: null } }, at: -1, view: null, out: null };
}
function tapeStep(T) {
  const h = 0.5 / TAPE, go = T.sim.gro, G = GROW[T.mode];
  go.t = Math.min(G.secs, go.t + h); liveStep(T.sim, h); T.n++;
  if (T.n % 2) return;
  const Ls = go.S.lines; if (!T.lens) T.lens = Ls.map(L => L.at.length);
  const f = new Int16Array(2 * T.lens.reduce((a, b) => a + b, 0)); let i = 0;
  for (const L of Ls) { if (!L.x) { f[i] = -32768; i += 2 * L.at.length; continue; } for (let k = 0; k < L.x.length; k++) { f[i++] = Math.round(L.x[k] * 16000); f[i++] = Math.round(L.y[k] * 16000); } }
  T.fr.push(f); T.set.push([go.S.ninf, go.S.cull]);
  if (T.n >= Math.round(2 * TAPE * G.up)) { T.done = true; T.sim = null; }
}
function tapeView(T, x) {          // the lines at moment x, as liveSegs() reads them
  if (T.at === x) return T.view;
  const p = Math.min(T.fr.length - 1, x * TAPE), i = Math.floor(p), u = p - i, a = T.fr[i], b = T.fr[Math.min(T.fr.length - 1, i + 1)], lines = [];
  if (a.length) { let j = 0; for (const n of T.lens) {
    if (a[j] === -32768) { j += 2 * n; continue; }
    const X = new Float64Array(n), Y = new Float64Array(n);
    for (let k = 0; k < n; k++, j += 2) { X[k] = (a[j] + (b[j] - a[j]) * u) / 16000; Y[k] = (a[j + 1] + (b[j + 1] - a[j + 1]) * u) / 16000; }
    lines.push({ x: X, y: Y }); } }
  T.at = x; T.out = null; return T.view = { lines, ninf: T.set[i][0], cull: T.set[i][1] };
}
// what to draw now; null = the finished design itself
function growDraw(g, P, go) {
  const x = growAt(go), G = GROW[go.mode]; if (x >= growTop(go) && !(go.flat && (!G.live || growTape(g, P, go.mode).fr.length - 1 >= x * TAPE))) return null;
  if (!G.live) return growOut(g, P, x / G.secs);
  const T = growTape(g, P, go.mode), V = tapeView(T, x);
  if (!T.out) { const p = new Path2D(); liveSegs(V, (a, b, c, d) => { p.moveTo(a, b); p.lineTo(c, d); }); T.out = { full: false, paths: [[p, 0.35 + 0.65 * smooth(x / G.secs * 2)]] }; }
  return T.out;
}
function growTick(g, P, go, h, until) {      // moves t on; never past what the tape holds. until = when to stop working ahead
  const G = GROW[go.mode], lo = growLow(go), u = growTop(go) - lo, H = go.flat ? 0 : GHOLD, C = growCycle(go.mode, go.flat); h *= go.rate || 1;
  if (go.wait > 0) { go.wait -= h; return; }
  let t = go.t + h;
  if (G.live && t > 0) {
    const T = growTape(g, P, go.mode);
    if (t < u) {
      for (let k = 0; k < 12 && !T.done && T.fr.length - 1 < (t + lo) * TAPE; k++) tapeStep(T);
      if (!T.done) t = Math.max(0, Math.min(t, (T.fr.length - 1) / TAPE - lo));
    } else if (!T.done) {
      do tapeStep(T); while (!T.done && performance.now() < until);
      if (!T.done) t = Math.min(t, u + H);     // the design stands until the way back is known
    }
  }
  go.t = t >= C ? t % C : t;
}
function growFull(g, P, go) { if (GROW[go.mode].live) { const T = growTape(g, P, go.mode); while (!T.done) tapeStep(T); } }
const growNew = (mode, t = 0, rate = 1) => ({ mode, t, rate });
const growHeld = go => { go.t = growTop(go) - growLow(go); };
// ---- branch: every line has a parent line, a moment it splits off and its own speed ----
function plant(g, P) {
  if (g.plant) return g.plant;
  g.cellSize = P.cell; const seed = Math.round(P.seed), bend = .5 + 1.1 * rand01(3, seed), late = .25 + .6 * rand01(4, seed), own = new Map(), deep = L => L.mom ? 1 + deep(L.mom) : 0;
  const Ls = liveStart({ G: g, P }, "reach").lines.map(L => { const j0 = L.mom ? Math.max(0, L.nodes.findIndex((n, i) => L.at[i] >= L.from - 1e-9)) : 0; const o = { L, j0, deep: deep(L), n: L.nodes.length, X: new Float64Array(L.nodes.length), Y: new Float64Array(L.nodes.length), A: new Float64Array(L.nodes.length) }; own.set(L, o); return o; });
  Ls.sort((a, b) => a.deep - b.deep || b.L.len - a.L.len);
  let last = 0;
  Ls.forEach((o, i) => { const L = o.L, m = o.mom = L.mom ? own.get(L.mom) : null, r = k => rand01(L.e * 7 + k, seed);
    o.len = L.len - L.from; o.soft = Math.min(.42, .06 + .7 * o.len); o.run = o.len + o.soft;
    o.curl = (r(1) < .5 ? -1 : 1) * (1.2 + 1.8 * r(2)) * bend;
    o.dur = (.35 + 1.1 * o.run) * (.7 + .8 * r(3));
    o.born = m ? m.born + m.dur * (1 - Math.pow(1 - Math.min(1, (L.from - m.L.from + .7 * m.soft) / m.run), 1 / 1.25)) + .04 + late * r(4) : 0;
    last = Math.max(last, o.born + o.dur); });
  // spread the splits over the whole time; the order stays, so no shoot comes before its fork
  const Q = Ls.slice().sort((a, b) => a.born - b.born), T = Q.map(o => o.born), top = Math.max(1e-6, T[T.length - 1]), sum = [0];
  for (const o of Q) sum.push(sum[sum.length - 1] + o.len + .02);
  const all = sum[sum.length - 1], even = x => { let i = 0; while (i < T.length - 1 && T[i + 1] <= x) i++; const u = i < T.length - 1 ? (x - T[i]) / Math.max(1e-9, T[i + 1] - T[i]) : 0; return .72 * (.3 * Math.min(1, x / top) + .7 * (sum[i] + u * (sum[i + 1] - sum[i])) / all); };
  for (const o of Ls) { const a = o.mom ? even(o.born) : 0; o.dur = Math.min(1 - a, Math.max(.24 + .14 * rand01(o.L.e, seed + 5), even(o.born + o.dur) - a)); o.born = a; }
  // stretching can put a split before its fork is there: move those (and what hangs on them) later
  for (const o of Ls) { const m = o.mom; if (!m) continue; const at = m.born + m.dur * (1 - Math.pow(1 - Math.min(1, (o.L.from - m.L.from + .5 * m.soft) / m.run), 1 / 1.25)); if (o.born < at) { o.born = Math.min(.9, at); o.dur = Math.min(o.dur, 1 - o.born); } }
  return g.plant = Ls;
}
// f 0..1; cb(x1, y1, x2, y2, age 0..1). Young ends are short and curled, and straighten into place as they age
function plantAt(g, P, f, cb) {
  for (const o of plant(g, P)) {
    const { L, X, Y, A, j0, n, mom } = o, w = (f - o.born) / o.dur; o.on = w > 0; if (!o.on) continue;
    const d = o.run * (1 - Math.pow(1 - Math.min(1, w), 1.25)), turn = mom ? mom.A[j0] : 0;
    X[j0] = mom ? mom.X[j0] : g.xs[L.nodes[j0]]; Y[j0] = mom ? mom.Y[j0] : g.ys[L.nodes[j0]]; A[j0] = turn;
    for (let j = j0 + 1; j < n; j++) {
      const a = L.nodes[j - 1], b = L.nodes[j], m = clamp((d - (L.at[j - 1] - L.from)) / o.soft, 0, 1), q = (1 - m) * (1 - m), t = turn * (1 - m) + o.curl * q * (P.curl ?? 1);
      const dx = (g.xs[b] - g.xs[a]) * m, dy = (g.ys[b] - g.ys[a]) * m, c = Math.cos(t), s = Math.sin(t);
      X[j] = X[j - 1] + dx * c - dy * s; Y[j] = Y[j - 1] + dx * s + dy * c; A[j] = t;
      if (m > 0) cb(X[j - 1], Y[j - 1], X[j], Y[j], m);
    }
  }
}
function growOut(g, P, f) {
  if (g.pf === f && g.pc === P.curl) return g.po;
  const B = 6, ps = [];
  plantAt(g, P, f, (a, b, c, d, m) => { const i = Math.min(B - 1, Math.floor(m * B)), p = ps[i] || (ps[i] = [new Path2D(), .35 + .65 * (i + 1) / B]); p[0].moveTo(a, b); p[0].lineTo(c, d); });
  g.pf = f; g.pc = P.curl; return g.po = { full: false, paths: ps.filter(Boolean) };
}

// ---------------- drawing ----------------
const INTRO_MS = 750, FLASH_MS = 1500;
function introF(t, now) {         // a new shape draws itself out from the centre
  if (!t.intro) return 1;
  const x = (now - t.intro) / INTRO_MS;
  if (x >= 1) { t.intro = 0; return 1; }
  return x <= 0 ? 0 : 1 - Math.pow(1 - x, 3);
}
// mode: 0 = export, 1 = on screen, 2 = on screen + selected (source wedge)
function under(c, g, P, k, R, look, first) {      // noise (source wedge only) and mesh, below the lines
  if (look.noiseView && first) { const r = Math.max(0.004, P.cell * 0.45);
    for (let n = 0; n < g.N; n++) { c.fillStyle = `rgba(255,120,60,${(g.mask[n] * 0.85).toFixed(3)})`; c.fillRect(g.xs[n] - r, g.ys[n] - r, 2 * r, 2 * r); } }
  if (look.mesh) {
    if (!g.meshP) { g.meshP = new Path2D(); for (let a = 0; a < g.N; a++) for (const b of g.adj[a]) if (b > a) { g.meshP.moveTo(g.xs[a], g.ys[a]); g.meshP.lineTo(g.xs[b], g.ys[b]); } }
    c.save(); c.strokeStyle = "rgba(120,160,180,0.25)"; c.lineWidth = 0.5 * k / R; c.stroke(g.meshP); c.restore(); }
}
function dots(c, g) {
  c.fillStyle = "#3dff8a"; c.beginPath(); c.arc(g.xs[g.start], g.ys[g.start], 0.014, 0, 7); c.fill();
  c.fillStyle = "#ff4060"; for (const e of g.ends) { c.beginPath(); c.arc(g.xs[e], g.ys[e], 0.008, 0, 7); c.fill(); }
}
function halo(c, k, lines) {       // lines(context) draws them three times as wide; blurred once, laid under the real ones
  const o = halo.cv || (halo.cv = document.createElement("canvas")), W = c.canvas.width, H = c.canvas.height; if (o.width !== W || o.height !== H) { o.width = W; o.height = H; }
  const x = o.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(c.getTransform()); lines(x);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = .6; c.filter = `blur(${3 * k}px)`; c.drawImage(o, 0, 0); c.restore();
}
function drawMandala(c, t, cx, cy, size, k, mode = 0) {
  const g = t.G, P = t.P; if (!g) return;
  const now = performance.now();
  const intro = mode ? introF(t, now) : 1;
  const go = t.gro && intro >= 1 ? growDraw(g, P, t.gro) : null;
  const path0 = wedgePath(g, P, 0, P.grow * intro);
  const hl = mode === 2 ? Math.max(0, 1 - (now - t.flash) / FLASH_MS) : -1;
  const R = 0.47 * size * P.zoom;
  c.save();
  c.translate(cx, cy); c.rotate(P.rot * Math.PI / 180); c.scale(R, -R);
  const step = 2 * Math.PI / g.sect;
  c.lineJoin = "round"; c.lineCap = "round";
  const strokeLines = list => {
    c.strokeStyle = look.fg;
    for (const [p, w] of list) {
      c.lineWidth = P.width * w * k / R;
      c.stroke(p);
    }
  };
  if (go && go.full) strokeLines(go.paths);
  for (let i = 0; i < g.sect; i++) for (let m = 0; m < 2; m++) {        // mode 3 = only the lines, for the glow
    c.save(); c.rotate(i * step); if (m) c.scale(-1, 1);                // mirror1 + copy1
    if (mode < 3) under(c, g, P, k, R, look, i === 0 && m === 0);
    if (go) { if (!go.full) strokeLines(go.paths); }
    else {
    const path = P.fan ? wedgePath(g, P, i, P.grow * intro) : path0;
    c.strokeStyle = look.fg; c.lineWidth = P.width * k / R;
    c.stroke(path);
    }
    if (hl >= 0 && i === 0 && m === 0) {                                // the one wedge everything is copied from
      c.save();
      c.strokeStyle = `rgba(111,214,255,${(0.22 + 0.5 * hl).toFixed(3)})`; c.lineWidth = 1 * k / R;
      c.setLineDash([0.018, 0.014]);
      c.beginPath(); c.moveTo(g.poly[0][0], g.poly[0][1]); c.lineTo(g.poly[1][0], g.poly[1][1]);
      c.lineTo(g.poly[2][0], g.poly[2][1]); c.closePath(); c.stroke();
      if (hl > 0 && !go) { c.setLineDash([]); c.globalAlpha = hl; c.strokeStyle = "#6fd6ff"; c.lineWidth = P.width * 1.6 * k / R; c.stroke(path0); }
      c.restore();
    }
    if (look.marks && mode < 3 && i === 0 && m === 0) dots(c, g);
    c.restore();
  }
  c.restore();
}
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// ================= shared line finders =================
const pick = n => { const z = mulberry(n * 7919 + 13); return [z, l => l[Math.floor(z() * l.length)]]; };
const plain = P => buildTree(Object.assign({ nshift: 0, startU: 0, startV: 0 }, P));
const rim = x => clamp(x, .03, .97);
const SAMP = 40;                                 // points across one wedge half
function ringNodes(g, ninf, ra, rb) {             // the grid points of the easiest way across, from radius ra on one side to rb on the other
  const h = PI / g.sect, S = Math.sin(h), C = Math.cos(h); let a = -1, b = -1, da = 9, db = 9;
  for (let i = 0; i < g.N; i++) if (g.onEdge[i]) { const x = g.xs[i], y = g.ys[i], r = Math.hypot(x, y);
    if (Math.abs(x) < 1e-6 && Math.abs(r - ra) < da) { da = Math.abs(r - ra); a = i; }
    if (Math.abs(x * C + y * S) < 1e-6 && Math.abs(r - rb) < db) { db = Math.abs(r - rb); b = i; } }
  const prev = solve(g, b, ninf, new Int32Array(g.N).fill(-2), 0), out = [];
  for (let c = a; c >= 0; c = prev[c]) { const r = Math.hypot(g.xs[c], g.ys[c]); out.push([r < 1e-6 ? 0 : Math.atan2(-g.xs[c], g.ys[c]), r]); }
  return out;
}
function ringLine(g, ninf, ra, rb, soft) {       // that way, as one smooth closed line
  const pts = ringNodes(g, ninf, ra, rb), F = pts.map(p => p[0]), R = pts.map(p => p[1]), h = PI / g.sect;
  const L = [0]; for (let i = 1; i < F.length; i++) L.push(L[i - 1] + Math.hypot(R[i] * Math.cos(F[i]) - R[i - 1] * Math.cos(F[i - 1]), R[i] * Math.sin(F[i]) - R[i - 1] * Math.sin(F[i - 1])));
  const f = [], r = []; let j = 1; for (let i = 0; i <= SAMP; i++) { const d = L[L.length - 1] * i / SAMP; while (j < L.length - 1 && L[j] < d) j++; const u = (d - L[j - 1]) / Math.max(1e-9, L[j] - L[j - 1]); f.push((F[j - 1] + (F[j] - F[j - 1]) * u) / h); r.push(R[j - 1] + (R[j] - R[j - 1]) * u); }
  // round the corners off; the line runs on into its own mirror image, so the joins stay smooth
  const at = i => { const P = 2 * SAMP, q = Math.floor(i / P), m = i - q * P; return m <= SAMP ? [f[m] + 2 * q, r[m]] : [2 - f[P - m] + 2 * q, r[P - m]]; };
  const w = Math.max(.01, soft * SAMP), n = Math.ceil(w * 2.5), out = [];
  for (let i = 0; i < 2 * SAMP; i++) { let x = 0, y = 0, s = 0; for (let k = -n; k <= n; k++) { const e = Math.exp(-k * k / (2 * w * w)), [p, q] = at(i + k); x += p * e; y += q * e; s += e; } out.push([x / s, y / s]); }
  return out;                                     // one petal: [angle in half petals, radius]
}

// the line across the wedge as an outline: [angle 0..1, radius], one radius per angle (the outer one). Corners stay sharp
function outline(g, ninf, ra, rb) {
  const h = PI / g.sect, out = []; let far = -1;
  for (const [f, r] of ringNodes(g, ninf, ra, rb)) { const u = +(f / h).toFixed(5); if (u > far) { out.push([u, r]); far = u; } else if (u === far && Math.abs(r - out[out.length - 1][1]) > 1e-4) out.push([far, r]); }
  return out;
}
function radiusAt(l, u, side, h) {               // side -1 / 1 = just before / just after that angle
  let j = 1; while (j < l.length - 1 && (l[j][0] < u || side > 0 && l[j][0] <= u)) j++; const a = l[j - 1], b = l[j]; if (b[0] === a[0]) return side > 0 ? b[1] : a[1];
  const A = [a[1] * Math.sin(a[0] * h), a[1] * Math.cos(a[0] * h)], d = [b[1] * Math.sin(b[0] * h) - A[0], b[1] * Math.cos(b[0] * h) - A[1]], s = Math.sin(u * h), k = Math.cos(u * h), q = s * d[1] - k * d[0];
  return Math.abs(q) < 1e-9 ? a[1] : (A[0] * d[1] - A[1] * d[0]) / q;
}

// ================= genres =================
const ROWS = ["few, bold", "medium", "many, fine"], KEEP = [.22, .42, .9], TW = [2.7, 1.45, .75];
const S = { sect: ["sect", "Arms", 2, 32, 1], lines: ["lines", "Lines", 6, 120, 1], keep: ["keep", "Lines", .05, 1, .01], width: ["width", "Weight", .3, 4, .05], turn: ["turn", "Turn", 0, 3, .25], wave: ["wave", "Wave", 0, 2, .05], soft: ["soft", "Roundness", .02, .3, .01], ninf: ["ninf", "Noise weight", 0, 30, .5], nscale: ["nscale", "Noise size", .2, 3, .05], cell: ["cell", "Grid size", .014, .09, .002], joints: ["joints", "Joints", 2, 10, 1], spin: ["spin", "Spin", -180, 180, 5] };
const TREESET = [S.sect, S.keep, S.width, S.cell, S.ninf, S.nscale, S.spin];
// ---- the engine's own trees: tech, cathedral, nature, and the first art deco and alien rules
const tree = (o) => Object.assign({ kind: "tree", lines: KEEP, width: TW, set: TREESET }, o);
// ---- guilloche: engine lines cut over and over, turned a little each time
const GUIL = { kind: "guil", name: "Guilloché", pick: [27, 61, 53], lines: [14, 26, 54], width: [1.9, 1.1, .6], set: [S.sect, S.lines, S.width, S.turn, S.wave, S.soft, S.ninf, S.nscale, S.spin],
  rule(n) { const [z, r] = pick(n), o = { sect: r([6, 8, 10, 12, 16, 20]), diag: 2, cell: .02, ninf: r([4, 8, 14, 22]), nscale: r([.35, .6, 1]), seed: Math.floor(z() * 9000) + 1, noffset: +(z() * 10).toFixed(2), soft: r([.06, .1, .16]) };
    const k = r([1, 2, 2, 3]); o.rings = []; for (let i = 0; i <= k; i++) { const m = .1 + .78 * i / k, a = r([.04, .09, .14, .2]) * (i ? 1 : .4), s = z() < .5 ? 1 : -1; o.rings.push([m, a * s]); } o.turns = []; for (let i = 0; i < k; i++) o.turns.push(r([.5, 1, 1, 1.5, 2, 3])); return Object.assign(o, { turn: 1, wave: 1 }); },
  build(q) { const P = q.P, g = plain(P), L = q.L = P.rings.map(([m, a]) => ringLine(g, P.ninf, rim(m + a * P.wave), rim(m - a * P.wave), P.soft)), top = Math.max(...L.flat().map(p => p[1])); for (const l of L) for (const p of l) p[1] /= top; q.sum = [0]; for (const t of P.turns) q.sum.push(q.sum[q.sum.length - 1] + t * P.turn); },
  up: 6.75,
  each(q, x, size, line) { const n = Math.round(q.P.lines) - 1, done = x >= 6.75, skip = size > 235 ? 2 : 4, s = q.P.sect, h = PI / s, N = q.L.length - 1;
    for (let i = 0; i <= n; i++) { const u = i / n, slide = smooth((x - (1 - u) * 1.8) / 1.2), y = x - 3.55, p = u * slide, w = smooth((y - (1 - u) * 1.76) / 1.44), z = size * (1 - .13 * smooth((x - 3) / .55) * (1 - smooth(y / 1.1)));
      const b = Math.min(N - 1, Math.floor(p * N)), t = p * N - b, A = q.L[b], B = q.L[b + 1], tw = 2 * (q.sum[b] + (q.sum[b + 1] - q.sum[b]) * t), same = Math.abs(tw - Math.round(tw)) < 1e-6;
      for (const hand of [1, -1]) { if (hand < 0 && (w <= 0 || i === 0 || done && same)) continue; const X = [], Y = []; for (let k = 0; k < A.length; k += skip) { const f = (A[k][0] + (B[k][0] - A[k][0]) * t + hand * w * tw) * h, r = (A[k][1] + (B[k][1] - A[k][1]) * t) * z; X.push(Math.sin(f) * r); Y.push(-Math.cos(f) * r); } around(X, Y, s, line); } } } };
function around(X, Y, s, line) { const n = X.length, U = new Float64Array(n * s), V = new Float64Array(n * s); for (let k = 0; k < s; k++) { const c = Math.cos(2 * PI * k / s), d = Math.sin(2 * PI * k / s); for (let i = 0; i < n; i++) { U[k * n + i] = X[i] * c - Y[i] * d; V[k * n + i] = X[i] * d + Y[i] * c; } } line(U, V, true); }
// ---- art deco: vents and bellows. Sharp engine outlines, repeated evenly from one to the next, with some bands left open. No turning, no rounding, no twigs
// motion: 1 the lines stack outward flat, farthest first. 2 pulled in a little. 3 they fold into shape in two clicks, like a hinge
const DECO = { kind: "deco", name: "Art deco", pick: [14, 19, 20], lines: [14, 28, 58], width: [2, 1.15, .6], set: [S.sect, S.lines, S.width, S.wave, S.cell, S.ninf, S.nscale, S.spin],
  rule(n) { const [z, r] = pick(n), o = { sect: r([2, 4, 4, 6, 8, 12]), diag: 2, cell: r([.05, .065, .08]), ninf: r([4, 8, 14, 22]), nscale: r([.35, .6, 1]), seed: Math.floor(z() * 9000) + 1, noffset: +(z() * 10).toFixed(2) };
    const k = r([2, 3, 3, 4]); o.rings = []; for (let i = 0; i <= k; i++) { const a = r([0, .05, .1, .16]) * (i ? 1 : .3), s = z() < .5 ? 1 : -1; o.rings.push([.08 + .8 * i / k, a * s]); } o.gaps = []; for (let i = 0; i < k; i++) o.gaps.push(r([0, 0, .25, .4])); return Object.assign(o, { wave: 1 }); },
  build(q) { const P = q.P, g = plain(P), h = PI / P.sect, L = P.rings.map(([m, a]) => outline(g, P.ninf, rim(m + a * P.wave), rim(m - a * P.wave))), top = Math.max(...L.flat().map(p => p[1])); for (const l of L) for (const p of l) p[1] /= top;
    q.bands = L.slice(1).map((B, b) => { const A = L[b], us = [...new Set([0, 1, ...A.map(p => p[0]), ...B.map(p => p[0])])].sort((a, b) => a - b), V = []; for (const u of us) for (const s of [-1, 1]) { if (u === 0 && s < 0 || u === 1 && s > 0) continue; const a = radiusAt(A, u, s, h), c = radiusAt(B, u, s, h), l = V[V.length - 1]; if (!l || Math.abs(l[0] - u) + Math.abs(l[1] - a) + Math.abs(l[2] - c) > 1e-6) V.push([u, a, c]); }
      const mean = i => V.reduce((s, v) => s + v[i], 0) / V.length; return { V, a: mean(1), c: mean(2), gap: P.gaps[b] }; }); },
  up: 5.2,
  each(q, x, size, line) { const P = q.P, h = PI / P.sect, N = q.bands.length, per = Math.max(2, Math.round(P.lines / N)), low = q.bands[0].a, in_ = smooth((x - 2.2) / .45), y = x - 2.65, z = size * (1 - .12 * in_ * (1 - smooth(y / 1)));
    q.bands.forEach((B, b) => { for (let k = 0; k <= per; k++) { if (k === 0 && b && !q.bands[b - 1].gap) continue; const t = k / per * (1 - B.gap), u = (b + t) / N, slide = smooth((x - (1 - u) * 1.3) / .9), flat = low + (B.a + (B.c - B.a) * t - low) * slide, d = (1 - u) * .35, fold = .5 * smooth((y - d) / .8) + .5 * smooth((y - 1.35 - d) / .8), X = [], Y = [], n = B.V.length;
      for (let i = 1 - n; i < n; i++) { if (i === n - 1 && B.V[n - 1][0] === 1) continue; const v = B.V[Math.abs(i)], r = (flat + (v[1] + (v[2] - v[1]) * t - flat) * fold) * z, f = (i < 0 ? -1 : 1) * v[0] * h; X.push(Math.sin(f) * r); Y.push(-Math.cos(f) * r); } around(X, Y, P.sect, line); } }); } };
// ---- alien: insects. Legs are engine paths from a spine to the rim, kept to a few joints; the legs between two of them are evenly blended, so they stand in rows
// motion: legs unfold one after the other from the head down, hinge by hinge; antennae uncurl; then one sucking pulse
const BUG = { kind: "bug", name: "Alien", pick: [32, 38, 43], lines: [16, 36, 84], width: [2, 1.15, .65], set: [S.lines, S.width, S.joints, S.cell, S.ninf, S.nscale, S.spin],
  rule(n) { const [z, r] = pick(n), o = { sect: 2, diag: 2, cell: .035, ninf: r([14, 22, 30]), nscale: r([.3, .5, .8]), seed: Math.floor(z() * 9000) + 1, noffset: +(z() * 10).toFixed(2), joints: r([4, 5, 6, 7]) };
    o.head = r([.3, .4, .5]); o.tail = -r([.25, .4, .55]); const K = r([4, 5, 6]); o.waist = r([.03, .05, .08]); o.legs = []; for (let i = 0; i < K; i++) o.legs.push([z(), z()]); o.gaps = []; for (let i = 0; i < K - 1; i++) o.gaps.push(r([0, 0, .35, .5])); return o; },
  build(q) { const P = q.P, J = Math.round(P.joints), K = P.legs.length, g = [plain(P), plain(Object.assign({}, P, { seed: P.seed + 1, noffset: P.noffset + 3 }))], near = (G, a, b) => { let k = 0, d = 9; for (let i = 0; i < G.N; i++) { const e = (G.xs[i] - a) ** 2 + (G.ys[i] - b) ** 2; if (e < d) { d = e; k = i; } } return k; };
    q.keys = P.legs.map(([a, c], i) => { const u = i / (K - 1), y = P.head + (P.tail - P.head) * u, up = y >= 0, G = g[up ? 0 : 1], v = .06 + .88 * u + (a - .5) * .12, to = clamp((up ? v : 1 - v) * 2, .05, 1), l = .62 + .5 * c;
      const prev = solve(G, near(G, -P.waist * Math.sin(PI * clamp(.15 + .75 * u, 0, 1)), Math.abs(y)), P.ninf, new Int32Array(G.N).fill(-2), 0), p = []; for (let n = near(G, -to * l, (1 - to) * l); n >= 0; n = prev[n]) p.push([G.xs[n], up ? G.ys[n] : -G.ys[n]]); p.reverse();
      const ix = [0, p.length - 1]; while (ix.length < Math.min(J, p.length)) { let m = -1, at = -1; for (let a = 1; a < ix.length; a++) { const A = p[ix[a - 1]], B = p[ix[a]], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1; for (let j = ix[a - 1] + 1; j < ix[a]; j++) { const t = Math.abs((p[j][0] - A[0]) * dy - (p[j][1] - A[1]) * dx) / L; if (t > m) { m = t; at = j; } } } if (at < 0) break; ix.push(at); ix.sort((a, b) => a - b); }
      const k = ix.map(i => p[i]); while (k.length < J) k.push(k[k.length - 1]); return k; });
    const all = q.keys.flat(), lo = Math.min(...all.map(p => p[1])), hi = Math.max(...all.map(p => p[1])); q.mid = (lo + hi) / 2; q.fit = 1 / Math.max(...all.map(p => Math.hypot(p[0], p[1] - q.mid))); },
  up: 5.3,
  each(q, x, size, line) { const P = q.P, K = q.keys.length, J = q.keys[0].length, per = Math.max(2, Math.round(P.lines / K)), v = clamp((x - 4.2) / 1.1, 0, 1), suck = 1 - .3 * Math.sin(PI * v) ** 2, R = size * q.fit;
    for (let b = 0; b < K - 1; b++) for (let k = 0; k <= per; k++) { if (k === 0 && b && !P.gaps[b - 1]) continue; const t = k / per * (1 - P.gaps[b]), u = (b + t) / (K - 1), w = clamp((x - u * 2.5) / 1.7, 0, 1); if (w <= 0) continue;
      const A = q.keys[b], B = q.keys[b + 1], X = new Float64Array(J), Y = new Float64Array(J), grow = smooth(w * 2.5); let turn = 0, px = A[0][0] + (B[0][0] - A[0][0]) * t, py = A[0][1] + (B[0][1] - A[0][1]) * t, ox = px, oy = py; X[0] = px; Y[0] = py;
      for (let j = 1; j < J; j++) { const nx = A[j][0] + (B[j][0] - A[j][0]) * t, ny = A[j][1] + (B[j][1] - A[j][1]) * t, open = smooth(w * (1 + .16 * (J - 2)) - .16 * (j - 1)); turn += (b === 0 ? 1.5 : j % 2 ? 2 : -2.6) * (1 - open); const c = Math.cos(turn), s = Math.sin(turn), dx = (nx - ox) * grow, dy = (ny - oy) * grow; px += dx * c - dy * s; py += dx * s + dy * c; X[j] = px; Y[j] = py; ox = nx; oy = ny; }
      for (const m of [1, -1]) line(X.map(a => a * m * suck * R), Y.map(a => -(a - q.mid) * R), false); } } };
const GENRES = {
  deco: DECO,
  tech: tree({ name: "Tech panels", mode: "reach", deal: 1, pick: [5, 15, 23], rule: r => ({ sect: r([2, 2, 3, 4, 6]), diag: 0, cell: r([.026, .03, .036]), ninf: r([3, 6, 9]), nscale: r([.8, 1.59, 2.5]) }) }),
  cath: tree({ name: "Cathedral", mode: "sprout", pick: [4, 7, 15], rule: r => ({ sect: r([12, 16, 20, 24]), diag: r([1, 2]), cell: r([.016, .02, .024]), ninf: r([6, 10, 14]), nscale: r([.5, .9, 1.59]) }) }),
  guil: GUIL,
  nature: tree({ name: "Nature", mode: "branch", curl: .6, root: 1, pick: [11, 0, 21], rule: r => ({ sect: r([3, 5, 6, 8]), diag: 2, jit: .85, cell: r([.02, .026]), ninf: r([8, 14, 22]), nscale: r([.35, .6, 1]) }) }),
  alien: BUG,
  // kept so fractals from the first sheets (genres_v02.html) can still be made
  deco2: tree({ old: 1, name: "First deco", mode: "reach", deal: 1, pick: [21, 20, 7], rule: r => ({ sect: r([2, 4, 8, 12, 16]), diag: 1, cell: r([.026, .03, .036]), ninf: r([2, 4, 6, 9]), nscale: r([.8, 1.59, 2.5]) }) }),
  alien2: tree({ old: 1, name: "First alien", mode: "sprout", pick: [5, 12, 22], rule: r => ({ sect: r([2, 3, 5, 6]), diag: r([-1, 1, 2]), jit: r([0, 0, .5]), cell: r([.02, .026]), ninf: r([14, 22, 30]), nscale: r([.3, .5, .8]) }) }),
  sheet: { old: 1, kind: "tree", name: "Fractal Sheet", set: [S.width, S.spin] },      // anything made in the Fractal Sheet, all its shape settings in the code
};
// ================= a fractal as text: genre.number.row~setting=value&... =================
const SHEETKEYS = ["sect", "seed", "trsh", "cell", "startU", "startV", "nscale", "noffset", "ninf", "nshift", "rot", "width", "diag", "jit", "deal", "curl"];
const sheetCode = (P, mode) => "sheet." + SHEETKEYS.filter(k => P[k]).map(k => k + "_" + +(+P[k]).toFixed(4)).join("_") + "." + ({ branch: 0, sprout: 1, reach: 2 }[mode] ?? 0);
function parse(code) {
  const m = /^([a-z0-9]+)\.([\w.-]+)\.(\d)(?:~([\w=.&-]+))?$/.exec(String(code).trim()); if (!m || !Object.hasOwn(GENRES, m[1])) return null; const g = GENRES[m[1]], ed = {}, c = { g: m[1], D: +m[3], ed };
  if (c.D > 2) return null;
  for (const p of (m[4] || "").split("&")) { const [k, v] = p.split("="), s = g.set.find(s => s[0] === k); if (s && v !== "" && isFinite(v)) ed[k] = clamp(+v, s[2], s[3]); }
  if (m[1] === "sheet") { const t = m[2].split("_"), P = {}; for (let i = 0; i + 1 < t.length; i += 2) if (SHEETKEYS.includes(t[i]) && isFinite(t[i + 1])) P[t[i]] = +t[i + 1]; if (!(P.sect >= 2 && P.sect <= 64 && P.cell >= .01)) return null; c.P = P; c.raw = m[2]; }
  else { if (!/^\d{1,7}$/.test(m[2])) return null; c.n = +m[2]; } return c;
}
const code = c => `${c.g}.${c.raw || c.n}.${c.D}` + (Object.keys(c.ed || {}).length ? "~" + GENRES[c.g].set.filter(s => s[0] in c.ed).map(s => s[0] + "=" + c.ed[s[0]]).join("&") : "");
const nameOf = c => c.g === "sheet" ? `Sheet ${c.P.sect} arms, seed ${c.P.seed || 0}` : `${GENRES[c.g].name} ${c.n}, ${ROWS[c.D]}`;
function make(c) {                               // c = parse(code)
  if (typeof c === "string") c = parse(c); if (!c) return null; const g = GENRES[c.g], q = { c, g, kind: g.kind, name: nameOf(c) };
  if (g.kind !== "tree") { q.P = Object.assign({ spin: 0 }, g.rule(c.n), { lines: g.lines[c.D], width: g.width[c.D] }, c.ed); g.build(q); return q; }
  let t;
  if (c.g === "sheet") { t = makeTile(c.P); Object.assign(t.P, c.P, { width: 1.2 }, c.ed); t.G = build(t.P, null); q.mode = ["branch", "sprout", "reach"][c.D]; }
  else { const [z, r] = pick(c.n), o = g.rule(r); o.seed = Math.floor(z() * 9000) + 1; o.noffset = +(z() * 10).toFixed(2); Object.assign(o, { keep: KEEP[c.D], width: TW[c.D] }, c.ed); t = makeTile(o); Object.assign(t.P, o, { deal: g.deal || 0, curl: g.curl ?? 1 }); q.mode = g.mode;
    if (g.root) { const h = PI / o.sect, z = mulberry(o.seed * 9973 + 1); let u = z(), v = z(); if (u + v > 1) { u = 1 - u; v = 1 - v; } t.P.startU = v * Math.sin(h); t.P.startV = .02 - u - v * Math.cos(h); }
    const T = buildTree(t.P, treeKey(t.P)), e = []; for (let i = 0; i < T.N; i++) if (T.onEdge[i] && i !== T.start) e.push(rand01(i, o.seed)); e.sort((a, b) => b - a); t.P.trsh = e[Math.min(e.length - 1, Math.max(4, Math.round(e.length * o.keep)))]; t.G = build(t.P, T); }
  t.gro = growNew(q.mode); t.dirty = false; q.t = t; q.P = t.P; q.P.spin = c.ed.spin || 0; return q;
}
// ================= time: grows, stands a moment, goes back a little faster =================
const HOLD = .7, BACK = 1.4, REST = .25, upOf = q => q.kind === "tree" ? growTop({ mode: q.mode }) : q.g.up, cycleOf = q => { const u = upOf(q); return u + HOLD + u / BACK + REST; };
const where = (q, t) => { const u = upOf(q); return t <= u ? t : t <= u + HOLD ? u : Math.max(0, u - (t - u - HOLD) * BACK); };
function ahead(list, until) {                    // the living trees are worked out before they play. Returns how many seconds are ready
  const live = list.filter(q => q.kind === "tree" && GROW[q.mode].live).map(q => growTape(q.t.G, q.t.P, q.mode)).filter(T => !T.done); if (!live.length) return Infinity;
  do { let m = null; for (const T of live) if (!T.done && (!m || T.fr.length < m.fr.length)) m = T; if (!m) return Infinity; tapeStep(m); } while (performance.now() < until);
  const left = live.filter(T => !T.done); return left.length ? Math.min(...left.map(T => (T.fr.length - 1) / TAPE)) : Infinity;
}
function tick(list, time, dt, until) {           // one clock for all; waits for the slowest
  const q = list[0]; if (!q) return time; const C = Math.max(...list.map(cycleOf)), up = Math.max(...list.map(upOf)), can = ahead(list, until); let n = time + dt;
  if (n < up) n = Math.max(Math.min(time, up), Math.min(n, can)); else if (can < Infinity && n > up + HOLD) n = up + HOLD; return n >= C ? n % C : n;
}
function draw(c, q, cx, cy, size, time, fg = "#fff") {      // time Infinity = finished
  const u = upOf(q), x = time === Infinity ? u : where(q, time), k = size / 450; c.save(); c.translate(cx, cy); if (q.P.spin) c.rotate(-q.P.spin * PI / 180 * (1 - smooth(x / u)));
  if (q.kind === "tree") { look.fg = fg; q.t.gro.t = x; if (x >= u) { const g = q.t.gro; q.t.gro = null; drawMandala(c, q.t, 0, 0, size, Math.max(k, .8 / q.P.width), 0); q.t.gro = g; } else drawMandala(c, q.t, 0, 0, size, Math.max(k, .8 / q.P.width), 0); }
  else { c.strokeStyle = fg; c.lineJoin = c.lineCap = "round"; c.lineWidth = Math.max(q.P.width * k, .5); q.g.each(q, x, .47 * size, (X, Y, shut) => { c.beginPath(); c.moveTo(X[0], Y[0]); for (let i = 1; i < X.length; i++) c.lineTo(X[i], Y[i]); if (shut) c.closePath(); c.stroke(); }); }
  c.restore();
}
function svg(q, mm = 130) {                      // pen plotter file: every line once, joined where it runs on
  const out = [], seen = new Set(), f = v => (mm / 2 + v).toFixed(2), R = .47 * mm; let line = [], last = "";
  const end = () => { if (line.length > 1) out.push(`<polyline points="${line.join(" ")}"/>`); line = []; last = ""; }, seg = (A, B) => { if (A === B) return; const k = A < B ? A + " " + B : B + " " + A; if (seen.has(k)) return end(); seen.add(k); if (A !== last) { end(); line = [A]; } line.push(B); last = B; };
  if (q.kind === "tree") { const g = q.t.G; for (let i = 0; i < g.sect; i++) for (const m of [1, -1]) { const a = i * 2 * PI / g.sect + (q.P.rot || 0) * PI / 180, c = Math.cos(a), s = Math.sin(a), at = n => { const x = g.xs[n] * m, y = g.ys[n]; return f((x * c + y * s) * R) + "," + f(-(y * c - x * s) * R); }; for (let k = 0; k < g.segs.length; k += 2) seg(at(g.segs[k + 1]), at(g.segs[k])); end(); } }
  else q.g.each(q, upOf(q), R + 200, (X, Y, shut) => { const z = R / (R + 200), P = Array.from(X, (x, i) => f(x * z) + "," + f(Y[i] * z)); for (let i = 1; i < P.length; i++) seg(P[i - 1], P[i]); if (shut) seg(P[P.length - 1], P[0]); end(); });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${mm}mm" height="${mm}mm" viewBox="0 0 ${mm} ${mm}"><g fill="none" stroke="#000" stroke-width="${(q.P.width * mm / 450).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${out.join("\n")}</g></svg>`;
}
const firstNine = PRESETS.map((p, i) => sheetCode(Object.assign({ ninf: 6, nscale: 1.59, noffset: 3.7 }, p), ["branch", "sprout", "reach"][(i % 3 + Math.floor(i / 3)) % 3]));
return { GENRES, ROWS, parse, code, nameOf, make, draw, svg, tick, upOf, cycleOf, sheetCode, firstNine, clamp };
})();
