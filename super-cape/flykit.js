// flykit: the night-city look shared by Super Cape and Sky Writer. Master copy: E:/webExperiments/super cape/flykit.js
// Fly.night(x, {...}) draws the world, Fly.jet / Fly.hero / Fly.cape / Fly.ribbon draw the flyers. Everything is plain canvas 2D.
window.Fly = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, loop = (v, m) => ((v % m) + m) % m;
  const hash = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const fade = (h, a) => `rgba(${rgb(h).join()},${a})`;
  const poly = (x, p, fill) => { x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } };
  // sky: top to bottom. haze = glow at the horizon, dark = nearest shapes, rim = edge light, lit = windows
  const THEMES = {
    blue: { name: 'Blue moon', sky: ['#071127', '#0d2c58', '#1a5a96'], haze: '#2f8fd0', dark: '#050c1c', cloud: '#2f74b0', rim: '#46c8ff', lit: '#38dcff', disc: { x: .8, y: .2, r: .1, c: '#5fd8f2' } },
    pink: { name: 'Pink sunset', sky: ['#1a1240', '#54207a', '#c22f7c'], haze: '#ff5a86', dark: '#170d33', cloud: '#e0447f', rim: '#ff7fc0', lit: '#ff6f94', disc: { x: .66, y: .84, r: .15, c: '#ff7186' } },
    green: { name: 'Green storm', sky: ['#06231f', '#0b4f42', '#219a6a'], haze: '#45d68c', dark: '#041713', cloud: '#2fb57c', rim: '#6dffc0', lit: '#5cffc4', mesa: 1 },
    gold: { name: 'Gold city', sky: ['#0a1626', '#12304a', '#2b5a78'], haze: '#4f86a0', dark: '#060c16', cloud: '#3c6c8c', rim: '#ffc45a', lit: '#ffc766', neon: '#22d8f5', water: 1 },
  };
  function wisp(x, cx, cy, w, s) { // a flat, torn shard of cloud
    const n = 7, top = [], bot = [];
    for (let i = 0; i <= n; i++) { const k = i / n, b = Math.sin(k * Math.PI), px = cx + (k - .5) * w, tilt = -(k - .5) * w * .16; top.push(px + hash(s + i) * w * .05, cy + tilt - b * w * (.03 + .06 * hash(s + i * 3))); bot.unshift(px - hash(s + i * 5) * w * .07, cy + tilt + b * w * (.01 + .035 * hash(s + i * 7))); }
    poly(x, top.concat(bot)); x.fill(); // bot already runs right to left
  }
  function tower(x, cx, y0, w, h, s, T, k) { // slanted roof, a lower shoulder, a mast, and light slots; k = how near (0..1)
    const l = cx - w / 2, r = cx + w / 2, cut = w * (.25 + .5 * hash(s + 1)), flip = hash(s + 2) > .5, t = y0 - h;
    poly(x, flip ? [l, y0, l, t + cut, r, t, r, y0] : [l, y0, l, t, r, t + cut, r, y0]); x.fill();
    const sw = w * (.45 + .4 * hash(s + 3)), sh = h * (.45 + .3 * hash(s + 4)), sx = hash(s + 5) > .5 ? r : l - sw; x.fillRect(sx - 1, y0 - sh, sw + 2, sh);
    if (hash(s + 6) > .45) { const mx = flip ? r - w * .16 : l + w * .1; poly(x, [mx, t + 4, mx + w * .03, t - h * .22, mx + w * .07, t + 4]); x.fill(); }
    if (k <= 0) return; const body = x.fillStyle;
    const g = hash(s + 7); x.fillStyle = fade(T.lit, .85 * k);
    if (g > .15) { const gx = l + w * (.22 + .4 * hash(s + 8)), gw = Math.max(2, w * (.07 + .16 * hash(s + 9))), gt = t + cut + h * .06, gh = h * (.3 + .4 * hash(s + 10)); x.fillRect(gx, gt, gw, gh); x.fillStyle = fade(T.lit, .16 * k); x.fillRect(gx - gw * .8, gt, gw * 2.6, gh); if (T.neon && g > .75) { x.fillStyle = T.neon; x.fillRect(r - w * .14, t + cut, Math.max(1.5, w * .05), h * .5); } }
    if (g < .7) { x.fillStyle = fade(T.lit, .6 * k); for (let i = 0; i < 4; i++) if (hash(s + 20 + i) > .4) x.fillRect(sx + sw * .2, y0 - sh * (.85 - i * .2), sw * .6, Math.max(2, sh * .06)); }
    const q = x.createLinearGradient(0, y0 - h * .22, 0, y0); q.addColorStop(0, fade(T.lit, 0)); q.addColorStop(1, fade(T.lit, .3 * k)); x.fillStyle = q; x.fillRect(l, y0 - h * .22, w, h * .22);
    x.fillStyle = body;
  }
  // o: W, H, gy = ground line, camX, camY 0..1 (how high the flyer is), t, theme, calm = fewer near shapes
  function night(x, o) {
    const { W, H, gy, t } = o, T = THEMES[o.theme] || THEMES.blue, camX = o.camX || 0, camY = o.camY || 0, big = clamp(H / 800, .55, 1.3), hz = d => gy + camY * d;
    let g = x.createLinearGradient(0, 0, 0, gy); T.sky.forEach((c, i) => g.addColorStop([0, .55, 1][i], c)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const m = Math.min(W * 1.4, H), D = T.disc;
    if (D) { const cx = W * D.x, cy = gy * D.y + camY * 10, r = m * D.r; g = x.createRadialGradient(cx, cy, r * .8, cx, cy, r * 3.4); g.addColorStop(0, fade(D.c, .34)); g.addColorStop(1, fade(D.c, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = D.c; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
    else { g = x.createRadialGradient(W * .5, gy * .45, 10, W * .5, gy * .45, m * .8); g.addColorStop(0, fade(T.haze, .3)); g.addColorStop(1, fade(T.haze, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    const span = W + 700; for (let i = 0; i < 9; i++) { const p = .02 + .05 * hash(i + 3), w = (260 + 420 * hash(i + 60)) * big; x.fillStyle = fade(i % 3 ? T.cloud : T.sky[0], i % 3 ? .2 + .16 * hash(i) : .3); wisp(x, loop(hash(i + 40) * span - camX * p - t * 5 * (p * 20), span) - 350, gy * (.1 + .78 * hash(i + 80)) + camY * 22, w, i * 31); }
    const haze = (h, a) => { const q = x.createLinearGradient(0, gy - h, 0, gy); q.addColorStop(0, fade(T.haze, 0)); q.addColorStop(1, fade(T.haze, a)); x.fillStyle = q; x.fillRect(0, gy - h, W, h); };
    const row = (p, d, step, h0, w0, col, k, seed) => { const off = camX * p, y0 = hz(d) + 2; const q = x.createLinearGradient(0, y0 - h0, 0, y0); q.addColorStop(0, col[0]); q.addColorStop(1, col[1]);
      for (let i = Math.floor(off / step) - 2; i * step - off < W + step * 2; i++) { const s = i * 13 + seed, a = hash(s); if (a < .18) continue; x.fillStyle = q; tower(x, i * step - off + hash(s + 11) * step * .6, y0, w0 * (.6 + .8 * hash(s + 12)), h0 * (.22 + .78 * a * a), s, T, k); } };
    const c1 = mix(T.sky[2], T.sky[0], .35), c2 = mix(T.sky[1], T.dark, .55), c3 = T.dark;
    haze(300 * big, .35);
    if (T.mesa) { const off = camX * .03, y0 = hz(12), st = 420 * big; x.fillStyle = fade(mix(T.sky[1], T.dark, .15), .75); for (let i = Math.floor(off / st) - 1; i * st - off < W + st; i++) { const l = i * st - off, h = (70 + 150 * hash(i + 9)) * big; poly(x, [l - 40, y0, l + 40 * big, y0 - h * .7, l + 70 * big, y0 - h, l + st * .7, y0 - h * 1.04, l + st * .78, y0 - h * .6, l + st * 1.05, y0 - h * .45, l + st * 1.2, y0]); x.fill(); } }
    row(.045, 14, 62 * big, 190 * big, 26 * big, [c1, mix(c1, T.haze, .5)], 0, 100);
    haze(170 * big, .3);
    if (T.neon) { // the raised loop road
      const r = 210 * big, cx = loop(W * .72 + r * 10 - camX * .07, W + r * 11.5) - r * 10, cy = gy * .42 + camY * 20; x.lineCap = 'butt';
      const arc = (lw, c, dy) => { x.lineWidth = lw; x.strokeStyle = c; x.beginPath(); x.moveTo(cx + r * 10, cy - r * .98 + dy); x.lineTo(cx + r * 2.3, cy - r * .8 + dy); x.bezierCurveTo(cx + r * .6, cy - r * .8 + dy, cx - r * 1.1, cy - r * .1 + dy, cx - r * .55, cy + r * .42 + dy); x.bezierCurveTo(cx - r * .2, cy + r * .78 + dy, cx + r * .6, cy + r * .9 + dy, cx + r * 2.3, cy + r * 1.02 + dy); x.lineTo(cx + r * 10, cy + r * 1.6 + dy); x.stroke(); };
      arc(20 * big, mix(T.sky[1], T.dark, .5), 5); arc(3.5 * big, T.neon, -4); arc(12 * big, fade(T.neon, .12), -4); }
    row(.13, 24, 128 * big, 330 * big, 46 * big, [c2, mix(c2, T.haze, .35)], .9, 500);
    haze(90 * big, .32);
    { // near: a raised road on legs, slabs with big glowing panels
      const off = camX * .3, y0 = hz(30) + 3, st = 520 * big, q = x.createLinearGradient(0, y0 - 130 * big, 0, y0); q.addColorStop(0, c3); q.addColorStop(1, mix(c3, T.haze, .12));
      for (let i = Math.floor(off / st) - 1; i * st - off < W + st; i++) { const l = i * st - off + hash(i + 4) * 90, u = big * (.75 + .5 * hash(i + 77)); x.fillStyle = q;
        const kind = [0, 1, 2, 3, 1, 0, 3, 2][loop(i, 8)], P = p => p.map((v, j) => j % 2 ? y0 - v * u : l + v * u), edge = p => { p = P(p); x.lineWidth = 2; x.strokeStyle = fade(T.rim, .55); x.beginPath(); for (let j = 0; j < p.length; j += 2) x.lineTo(p[j], p[j + 1]); x.stroke(); };
        if (kind === 1) { for (let j = 0; j < 5; j++) x.fillRect(l + (30 + j * 62) * u, y0 - (52 + j * 8) * u, 13 * u, 90 * u); poly(x, P([-30, 44, 320, 92, 336, 78, -30, 30]), q); edge([-30, 44, 320, 92]); }        // raised road
        else if (kind === 2) { poly(x, P([0, 0, 14, 128, 34, 150, 44, 0]), q); poly(x, P([150, 0, 158, 96, 176, 112, 188, 0]), q); poly(x, P([10, 70, 180, 54, 180, 44, 10, 58]), q); edge([14, 128, 34, 150]); edge([158, 96, 176, 112]); edge([44, 67, 154, 56]); poly(x, P([22, 20, 24, 118, 30, 124, 32, 20]), fade(T.lit, .7)); } // gate
        else if (kind === 3) { poly(x, P([0, 0, 0, 62, 96, 88, 96, 46, 230, 24, 230, 0]), q); edge([0, 62, 96, 88]); edge([96, 46, 230, 24]); for (let j = 0; j < 4; j++) poly(x, P([112 + j * 28, 10, 112 + j * 28, 34 - j * 4, 128 + j * 28, 31 - j * 4, 128 + j * 28, 10]), fade(T.lit, .75 - j * .13)); poly(x, P([14, 12, 14, 50, 24, 53, 24, 12]), fade(T.lit, .45)); } // low hall
        else { poly(x, P([0, 0, 20, 40, 190, 104, 206, 96, 206, 0]), q); poly(x, P([46, 8, 158, 78, 128, 8]), fade(T.lit, .8)); poly(x, P([146, 8, 178, 80, 184, 8]), fade(T.lit, .5)); edge([20, 40, 190, 104]); } } }
    if (T.water) { g = x.createLinearGradient(0, gy, 0, H); g.addColorStop(0, mix(T.sky[2], T.dark, .55)); g.addColorStop(1, T.dark); x.fillStyle = g; x.fillRect(0, gy, W, H - gy + 1);
      const off = camX * .3, st = 34; for (let i = Math.floor(off / st) - 1; i * st - off < W + st; i++) { const a = hash(i + 300); if (a < .45) continue; const cx = i * st - off, w = 6 + 16 * hash(i + 310), c = hash(i + 320) > .8 ? T.neon : T.lit; for (let j = 0; j < 4; j++) { x.fillStyle = fade(c, (.55 - j * .12) * a); x.fillRect(cx + Math.sin(t * 2 + i + j * 1.7) * 3, gy + 5 + j * 12, w * (1 - j * .12), 7); } } x.fillStyle = fade(T.rim, .5); x.fillRect(0, gy, W, 1.5); }
    else { x.fillStyle = T.dark; x.fillRect(0, gy, W, H - gy + 1); const off = loop(camX * .5, 90); x.fillStyle = fade(T.rim, .22); for (let i = -90 - off; i < W; i += 90) x.fillRect(i, gy + 17, 44, 3); x.fillStyle = fade(T.rim, .4); x.fillRect(0, gy, W, 1.5); }
    return T;
  }
  // A swept fighter pointing right, centred on (0,0), about 95 long. c = {a body, b shade, rim, glow}. bank 0..1 = how much wing shows. burn = flame length
  function jet(x, c, { bank = .8, burn = 1, t = 0, hat = false } = {}) {
    x.lineJoin = 'round'; x.lineCap = 'round'; const w = bank;
    for (const [fy, k] of [[-2.5, .85], [3, 1]]) { const l = (16 + 26 * burn) * k * (1 + .12 * Math.sin(t * 60 + fy)); for (const [q, r, col] of [[1, 4.6, fade(c.glow, .45)], [.66, 3.2, c.glow], [.34, 1.9, '#ffffff']]) { x.fillStyle = col; x.beginPath(); x.moveTo(-40, fy - r); x.quadraticCurveTo(-40 - l * q * .5, fy - r, -40 - l * q, fy); x.quadraticCurveTo(-40 - l * q * .5, fy + r, -40, fy + r); x.fill(); } }
    const part = (p, f) => { poly(x, p, f); x.lineWidth = 1.6; x.strokeStyle = c.rim; x.stroke(); };
    part([8, -4, -16, -4 - 20 * w, -25, -4 - 20 * w, -14, -4], c.b);                          // far wing
    part([-24, -5, -38, -22, -47, -23, -41, -4], c.a);                                       // fin
    x.beginPath(); x.moveTo(50, 1.5); x.bezierCurveTo(38, -5, 24, -9, 8, -9.5); x.lineTo(-30, -7); x.lineTo(-42, -5.5); x.lineTo(-42, 6); x.lineTo(-24, 8); x.bezierCurveTo(6, 10, 34, 7, 50, 1.5); x.closePath(); x.fillStyle = c.a; x.fill(); x.stroke();
    poly(x, [40, 3.5, 6, 3.5, -40, 1, -41, 5.5, -24, 7.4, 8, 8.4], c.b);                       // belly shade
    x.beginPath(); x.moveTo(29, -6.2); x.bezierCurveTo(22, -14.5, 10, -15, 2, -9.4); x.closePath(); x.fillStyle = c.glow; x.fill(); x.stroke(); // canopy
    part([14, 2, -18, 2 + 25 * w, -31, 2 + 25 * w, -20, 2], c.a);                              // near wing
    part([-26, 2, -42, 2 + 12 * w, -50, 2 + 12 * w, -41, 1], c.b);                             // tailplane
    x.lineWidth = 2.2; x.strokeStyle = c.glow; x.beginPath(); x.moveTo(-19, 1 + 22 * w); x.lineTo(-28, 1 + 22 * w); x.stroke();
    if (hat) { x.save(); x.translate(13, -14); x.rotate(-.12); x.lineWidth = 1.6; x.strokeStyle = '#3a0a10'; const f = Math.sin(t * 11) * 2; x.beginPath(); x.moveTo(-8, 0); x.quadraticCurveTo(-7, -13, -20, -9 + f); x.quadraticCurveTo(-2, -20, 8, 0); x.closePath(); x.fillStyle = '#e02b34'; x.fill(); x.stroke(); x.lineWidth = 5; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(-8, 0); x.lineTo(8, 0); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-20, -9 + f, 3.4, 0, TAU); x.fill(); x.restore(); }
  }
  // A flying figure in silhouette, pointing right, about 70 long
  function hero(x, c, { t = 0 } = {}) {
    x.lineJoin = 'round'; x.lineCap = 'round'; x.lineWidth = 1.6; x.strokeStyle = c.rim; x.fillStyle = c.a;
    const S = p => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) x.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); x.closePath(); };
    for (const paint of ['stroke', 'fill']) { // all the edges first, then all the fills: only the outer edge stays lit
      x.lineWidth = 3.4; const P = () => x[paint]();
      S([-4, 1, -18, -1, -38, 1, -42, 2, -37, 5, -20, 9, -2, 7]); P(); S([-4, -3, -20, -5, -40, -5, -45, -4, -40, -.5, -20, 4, -2, 4]); P();   // legs
      S([-8, -4, 4, -11, 15, -7, 20, -2, 12, 5, 2, 9, -8, 5]); P(); S([10, 0, 24, -2, 38, 0, 42, 2, 36, 5, 22, 6, 10, 6]); P();                 // body, arm
      if (!c.hat) { S([14, -10, 4, -16, -2, -15, 8, -20, 18, -17]); P(); }                                                                       // swept crest
      x.beginPath(); x.ellipse(20, -10.5, 7.6, 7, .1, 0, TAU); P();
    }
    x.strokeStyle = c.glow; x.lineWidth = 2.4; x.beginPath(); x.moveTo(22.5, -10.5); x.lineTo(26, -10); x.stroke(); x.fillStyle = c.glow; poly(x, [4, -4, 12, -3, 7, 2]); x.fill();
    if (c.hat) { const f = Math.sin(t * 11) * 2; x.beginPath(); x.moveTo(13, -14); x.quadraticCurveTo(10, -24, -5, -19 + f); x.quadraticCurveTo(14, -31, 26, -15); x.closePath(); x.fillStyle = '#e02b34'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(13, -14.5); x.lineTo(26, -15.5); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-5, -19 + f, 3.2, 0, TAU); x.fill(); }
  }
  // Cape from a chain of points (first = shoulder): widens, ends in torn points, one lit edge
  function cape(x, pts, c, { w = 22, t = 0, amp = 3, side = 1 } = {}) {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)]; let tx = q.x - p.x, ty = q.y - p.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const k = i / (n - 1), b = Math.sin(t * 13 - i * .8) * amp * k, h = 3 + w * Math.pow(k, .75), cx = pts[i].x - ty * b, cy = pts[i].y + tx * b; L.push([cx - ty * h, cy + tx * h, tx, ty]); R.push([cx + ty * h, cy - tx * h, tx, ty]); }
    const a = L[n - 1], b = R[n - 1], m = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], out = (k, d) => { const p = m(k); return [p[0] + a[2] * d, p[1] + a[3] * d]; };
    x.beginPath(); x.moveTo(L[0][0], L[0][1]); for (let i = 1; i < n; i++) x.lineTo(L[i][0], L[i][1]);
    x.lineTo(...out(0, w * 1.1)); x.quadraticCurveTo(...out(.2, -w * .1), ...out(.4, w * .55)); x.quadraticCurveTo(...out(.55, -w * .35), ...out(.72, w * .5)); x.quadraticCurveTo(...out(.85, -w * .1), ...out(1, w * 1.5));
    for (let i = n - 1; i >= 0; i--) x.lineTo(R[i][0], R[i][1]); x.closePath(); x.fillStyle = c.a; x.fill(); x.lineJoin = 'round'; x.lineWidth = 1.5; x.strokeStyle = c.rim; x.stroke();
    x.lineWidth = 1.4; x.strokeStyle = fade(c.rim, .25); for (const k of [.35, .68]) { x.beginPath(); for (let i = 1; i < n; i++) x.lineTo(L[i][0] + (R[i][0] - L[i][0]) * k, L[i][1] + (R[i][1] - L[i][1]) * k); x.stroke(); }
    const E = side > 0 ? R : L; x.lineCap = 'round'; x.lineWidth = 3.4; x.strokeStyle = c.rim; x.beginPath(); for (const p of E) x.lineTo(p[0], p[1]); x.stroke();
  }
  // Tapered streak through points, oldest first
  function ribbon(x, pts, col, w) {
    if (pts.length < 3) return; const A = [], B = [], n = pts.length;
    for (let i = 0; i < n; i++) { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], l = Math.hypot(q.x - p.x, q.y - p.y) || 1, h = w * i / n, nx = -(q.y - p.y) / l * h, ny = (q.x - p.x) / l * h; A.push(pts[i].x + nx, pts[i].y + ny); B.push([pts[i].x - nx, pts[i].y - ny]); }
    poly(x, A.concat(B.reverse().flat()), col);
  }
  return { THEMES, night, jet, hero, cape, ribbon, mix, fade, hash, clamp, loop };
})();
