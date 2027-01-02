// Any .hdr panorama (Radiance RGBE, 2:1) as light and backdrop. Plain numbers in, no three.js.
// loadHDR(url) -> { w, h, data (Float32 RGBA, linear, brightness evened out), sample(x, y) -> { dir, col } }
export async function loadHDR(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const B = new Uint8Array(await r.arrayBuffer()); let p = 0;
  const line = () => { let s = ''; while (p < B.length && B[p] !== 10) s += String.fromCharCode(B[p++]); p++; return s; };
  while (line().trim() !== '');
  const m = line().match(/-Y (\d+) \+X (\d+)/); if (!m) throw new Error('Not a standard .hdr file');
  const h = +m[1], w = +m[2], out = new Float32Array(w * h * 4), row = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) {
    if (w > 7 && w < 32768 && B[p] === 2 && B[p + 1] === 2 && B[p + 2] < 128) { p += 4;
      for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = B[p++]; if (n > 128) { n -= 128; const v = B[p++]; while (n--) row[x++ * 4 + c] = v; } else while (n--) row[x++ * 4 + c] = B[p++]; }
    } else for (let x = 0; x < w * 4; x++) row[x] = B[p++];
    for (let x = 0; x < w; x++) { const e = row[x * 4 + 3], f = e ? Math.pow(2, e - 136) : 0, o = (y * w + x) * 4; for (let c = 0; c < 3; c++) out[o + c] = row[x * 4 + c] * f; out[o + 3] = 1; }
  }
  // coarse copy for picking light directions: bright places are picked more often, so a few picks are enough
  const gw = 128, gh = 64, G = new Float32Array(gw * gh * 3), cdf = new Float64Array(gw * gh + 1), lum = (a, o) => a[o] * .2126 + a[o + 1] * .7152 + a[o + 2] * .0722;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const x0 = x * w / gw | 0, x1 = Math.max(x0 + 1, (x + 1) * w / gw | 0), y0 = y * h / gh | 0, y1 = Math.max(y0 + 1, (y + 1) * h / gh | 0), o = (y * gw + x) * 3; let n = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const q = (j * w + i) * 4; G[o] += out[q]; G[o + 1] += out[q + 1]; G[o + 2] += out[q + 2]; n++; } G[o] /= n; G[o + 1] /= n; G[o + 2] /= n; }
  const sa = y => 2 * Math.PI / gw * (Math.cos(y / gh * Math.PI) - Math.cos((y + 1) / gh * Math.PI)); let sum = 0;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const o = (y * gw + x) * 3; sum += (lum(G, o) + 1e-5) * sa(y); cdf[y * gw + x + 1] = sum; }
  const even = 11 / sum; for (let i = 0; i < out.length; i++) if (i % 4 !== 3) out[i] = Math.min(6e4, out[i] * even); for (let i = 0; i < G.length; i++) G[i] *= even;
  const sample = (a, b) => { const t = a * sum; let lo = 0, hi = gw * gh; while (hi - lo > 1) { const k = lo + hi >> 1; cdf[k] <= t ? lo = k : hi = k; }
    const x = lo % gw, y = lo / gw | 0, f = (t - cdf[lo]) / Math.max(1e-9, cdf[lo + 1] - cdf[lo]), th = (y + b) / gh * Math.PI, ph = ((x + f) / gw - .5) * 2 * Math.PI, o = lo * 3, pdf = (cdf[lo + 1] - cdf[lo]) / sum / sa(y);
    return { dir: [Math.sin(ph) * Math.sin(th), Math.cos(th), -Math.cos(ph) * Math.sin(th)], col: [G[o] / pdf, G[o + 1] / pdf, G[o + 2] / pdf] }; };
  return { w, h, data: out, sample };
}
