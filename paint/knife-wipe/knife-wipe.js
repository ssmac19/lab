// Knife wipe v01: a thick paint sweep covers the page, the page swaps, a second scrape clears it.
//   KnifeWipe.go(() => showNextPage())   same document
//   KnifeWipe.leave('/next.html')        real page load; the next page needs this script in its <head> too
//   KnifeWipe.set({ color:'#e23a16', cover:.35, clear:.5, thick:1, streaks:1, dir:'auto' })
// The knife is worked out once, lane by lane, when the page opens (no video or pictures to download), then only drawn.
(() => { 'use strict';
const DEF = { color: '#e23a16', cover: .4, clear: .55, thick: 1, streaks: 1, dir: 'auto', seed: 1 }, KEY = 'knifewipe';
const P = { ...DEF }; let cv, gl, pr, u, W = 0, H = 0, D = 1, dir = 'right', dead = false, busy = false, stale = true, range = [0, 0], plate, took = 0;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, frame = () => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(x => { clearTimeout(t); r(x); }); });
const TILT = .16, BOW = .07;
const VS = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2D;out vec4 o;
uniform sampler2D M,Z;uniform vec2 size,len;uniform vec3 col;uniform float dpr,F,U,thick,fade;uniform int mode,dir;
float n(vec2 p){return texture(Z,p/64.).x;}
float lump(vec2 p){float v=2.*n(p)-1.;return sqrt(v*v+.012);} // rounded tops, soft creases
// height in px, and how far inside the paint this spot is in px (0 or less = bare page)
vec2 at(vec2 p){
 vec2 q=dir==0?p:dir==1?vec2(size.x-p.x,p.y):dir==2?vec2(p.y,p.x):vec2(size.y-p.y,p.x);float c=q.y/len.y-.5,d=q.x+${TILT}*len.y*c-${BOW}*len.y*4.*c*c-F;
 vec4 m=texture(M,q/len);float coat=m.x*U*.034*thick;
 float big=U*(mode==0?.30:.24+.2*clamp(F/len.x,0.,1.))*(.55+.45*thick);
 float lobe=.38+.5*n(vec2(q.y/U*6.,F/U*1.8))+.36*lump(vec2(q.y/U*13.+9.,F/U*3.2))+.1*lump(vec2(q.y/U*37.,F/U*6.));
 float B=big*lobe,k=d/B,h,in_;
 float turn=F/U*9.,fold=lump(vec2(q.y/U*9.+d/U*10.,d/U*17.-turn)),fine=lump(vec2(q.y/U*30.-d/U*16.+5.,d/U*27.-turn));
 float kk=clamp(k,0.,1.),roll=B*.40*sqrt(1.-kk*kk)*(.6+.62*fold+.2*fine)*smoothstep(-5.,1.,d);
 if(mode==0){in_=d>0.?B-d:99.;h=d>0.?roll*smoothstep(0.,3.,in_):coat+roll;}
 else if(d>-1.){in_=99.;h=d<B?max(coat,coat*.6+roll):coat;}
 else{float r=m.y+d/fade;in_=r*26.;h=clamp(r*1.6,0.,1.)*U*.007*(.5+m.x)*thick+roll*step(-.001,r);}
 return vec2(h,in_);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;vec2 a=at(p);const float e=1.25;
 vec2 ld=normalize(vec2(-.62,-.78));float sh=0.;for(int i=1;i<5;i++){float r=float(i*i)*U*.0055+1.;vec2 b=at(p+ld*r);sh=max(sh,smoothstep(0.,U*.03,(b.y>0.?b.x:0.)-max(a.y>0.?a.x:0.,0.)-r*.55)*(1.15-.2*float(i)));}
 float cov=smoothstep(0.,1.4/min(dpr,1.4),a.y);if(cov<=0.){o=vec4(0.,0.,0.,sh*.42);return;}
 vec2 g=vec2(at(p+vec2(e,0)).x-at(p-vec2(e,0)).x,at(p+vec2(0,e)).x-at(p-vec2(0,e)).x)/(2.*e);
 vec3 N=normalize(vec3(-g*.95,1.)),L=normalize(vec3(ld,1.05)),Hv=normalize(L+vec3(0,0,1));float nl=max((dot(N,L)+.22)/1.22,0.),nh=max(dot(N,Hv),0.);
 vec3 x=col*(vec3(1.,.97,.92)*1.62*nl*mix(1.,.38,sh)+vec3(.5,.57,.7)*.22*max(dot(N,normalize(vec3(.6,.7,.5))),0.)+.2);
 x+=(pow(nh,90.)*.75+pow(nh,16.)*.035)*(1.-.8*sh)+.05*pow(1.-N.z,3.);
 x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);x=pow(clamp(x,0.,1.),vec3(1./2.2));o=vec4(x*cov,cov+(1.-cov)*sh*.42);}`;
function init() {
  if (cv || dead) return; cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;z-index:2147480000;pointer-events:none;visibility:hidden';
  gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) { dead = true; return; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; cv.style.visibility = 'hidden'; });
  pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.error('Knife wipe: ' + gl.getShaderInfoLog(x)); dead = true; return; } gl.attachShader(pr, x); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error('Knife wipe: ' + gl.getProgramInfoLog(pr)); dead = true; return; } gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
  u = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(pr, k) }); document.documentElement.append(cv);
  // soft noise, tileable
  const N = 256, z = new Uint8Array(N * N), r = rnd(77), G = Float32Array.from({ length: 4096 }, r), s = t => t * t * (3 - 2 * t); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / 4, Y = y / 4, i = X | 0, j = Y | 0, a = s(X - i), b = s(Y - j), q = (m, n) => G[(n & 63) * 64 + (m & 63)]; z[y * N + x] = 255 * ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b); }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); tex(1, gl.R8, N, N, gl.RED, gl.UNSIGNED_BYTE, z, gl.REPEAT); gl.uniform1i(u.Z, 1); gl.uniform1i(u.M, 0);
}
function tex(i, f, w, h, a, b, d, wrap) { gl.activeTexture(gl.TEXTURE0 + i); const t = tex[i] ??= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, a, b, d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
const rnd = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// The knife itself: every lane remembers its nicks and slowly changes as the blade travels.
function cut() {
  const t0 = performance.now(), r = rnd(P.seed * 7919), [A, C] = along(), nx = 512, ny = Math.min(1200, Math.max(256, Math.round(C / 1.2))), m = new Float32Array(nx * ny * 2);
  // [lane width in px, how fast it changes, strength]: broad pressure, ridges, bristle-fine scratches
  const layers = [[C / 5, .012, .34], [C / 15, .02, .42], [17, .028, .24], [5, .04, .075]].map(([w, k, amp]) => { const n = Math.max(4, Math.ceil(C / w) + 3); return { n, k, up: 1.6 / Math.sqrt(k), amp, a: new Float32Array(n), v: new Float32Array(n), at: Float32Array.from({ length: ny }, (_, j) => j / ny * (n - 2)) }; });
  const travel = L => { for (let q = 0; q < L.n; q++) { L.a[q] += L.k * (L.up * (r() * 2 - 1) - L.a[q]); L.v[q] += L.k * (L.a[q] - L.v[q]); } }, soft = new Float32Array(ny); for (const L of layers) for (let i = 0; i < 250; i++) travel(L);
  for (let i = 0; i < nx; i++) { soft.fill(0);
    for (const L of layers) { travel(L); for (let j = 0; j < ny; j++) { const f = L.at[j], q = f | 0, t = f - q, s = t * t * (3 - 2 * t); soft[j] += L.amp * (L.v[q] * (1 - s) + L.v[q + 1] * s); } }
    for (let j = 0; j < ny; j++) { const v = soft[j], o = (j * nx + i) * 2; m[o] = Math.max(.1, .7 + v * 1.05); m[o + 1] = P.streaks <= 0 ? 0 : Math.max(0, Math.min(1, (v + .42 * P.streaks - .3) * 1.3)); } }
  tex(0, gl.RG16F, nx, ny, gl.RG, gl.FLOAT, m, gl.CLAMP_TO_EDGE); stale = false; took = performance.now() - t0;
}
const along = () => dir === 'right' || dir === 'left' ? [W, H] : [H, W];
function size() {
  const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight, d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h))), want = P.dir === 'auto' ? (h > w ? 'up' : 'right') : P.dir;
  if (w === W && h === H && d === D && want === dir && !stale) return; W = w; H = h; D = d; dir = want; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cut();
}
const hex = c => [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2);
// k: 0 to 1 covers, 1 to 2 clears
function draw(k) {
  init(); if (dead) return false; size(); const [A, C] = along(), U = Math.min(W, H, 1100), lo = -(TILT * .5 + BOW) * C, hi = A + TILT * .5 * C + 8, fade = U * 1.1, roll = U * .62 * (.55 + .45 * P.thick), m = k < 1 ? 0 : 1, F = m ? lo - roll + (k - 1) * (hi + fade - lo + roll) : lo - roll + k * (hi - lo + roll);
  if (k <= 0 || k >= 2) { cv.style.visibility = 'hidden'; return true; }
  gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u.size, W, cv.height / D); gl.uniform2f(u.len, A, C); gl.uniform3fv(u.col, hex(P.color)); gl.uniform1f(u.dpr, D); gl.uniform1f(u.F, F); gl.uniform1f(u.U, U); gl.uniform1f(u.thick, P.thick); gl.uniform1f(u.fade, fade); gl.uniform1i(u.mode, m); gl.uniform1i(u.dir, { right: 0, left: 1, down: 2, up: 3 }[dir]);
  gl.drawArrays(gl.TRIANGLES, 0, 3); cv.style.visibility = 'visible'; return true;
}
const speeds = { cover: t => t ** 1.45, clear: t => 1 - (1 - t) ** 1.9 }, stats = [];
async function play(part) { const base = part === 'clear' ? 1 : 0, s = P[part]; let t = 0, last = await frame(); draw(base + 1e-4); while (t < s) { const now = await frame() ?? performance.now(), d = now - (last ?? now); last = now; stats.push(d); t += Math.min(d, 50) / 1000; draw(base + (part === 'cover' ? .9999 : 1) * speeds[part](Math.min(t / s, 1))); if (dead) return; } }
async function go(swap) {
  if (busy) return false; stats.length = 0; if (calm()) { await swap(); return true; } busy = true; stats.length = 0; init();
  try { if (!dead) { await play('cover'); draw(1); } await swap(); if (!dead) { await frame(); await frame(); await play('clear'); draw(2); } } finally { if (cv) cv.style.visibility = 'hidden'; busy = false; } return true;
}
const put = v => { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch {} };
async function leave(url) { if (busy) return; if (calm()) { location.href = url; return; } busy = true; init(); if (!dead) { await play('cover'); draw(1); await frame(); put({ ...P, at: Date.now() }); } location.href = url; setTimeout(() => { if (cv) cv.style.visibility = 'hidden'; put(); busy = false; }, 6000); }
// arriving from leave(): a flat plate in the paint colour hides the new page until the paint itself is drawn
(async () => { let s; try { s = JSON.parse(sessionStorage.getItem(KEY)); } catch {} put(); if (!s || Date.now() - s.at > 15000 || calm()) return; delete s.at; Object.assign(P, s); busy = true;
  plate = document.createElement('div'); plate.style.cssText = 'position:fixed;inset:0;height:100lvh;z-index:2147479999;background:' + P.color; document.documentElement.append(plate);
  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r)); try { draw(1); await Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 400))]); await frame(); await frame(); plate.remove(); if (!dead) { await play('clear'); draw(2); } } finally { plate.remove(); busy = false; } })();
addEventListener('pageshow', e => { if (e.persisted) { busy = false; put(); if (cv) cv.style.visibility = 'hidden'; } });
// get ready while nothing is happening, so the first tap doesn't stall
const warm = () => { if (busy || calm()) return; init(); if (dead) return; draw(.5); draw(0); }; if (document.readyState === 'complete') setTimeout(warm, 50); else addEventListener('load', () => setTimeout(warm, 50));
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!busy && cv && !dead) size(); }, 250); });
window.KnifeWipe = { go, leave, draw, P, DEF, stats, set(o) { Object.assign(P, o); if (['streaks', 'seed'].some(k => k in o)) stale = true; }, get busy() { return busy; }, get dead() { return dead; }, get took() { return took; }, get canvas() { return cv; }, get gl() { return gl; } };
})();
