// Paint that is part of the page, moved by scrolling. v01
//   <canvas data-paint="lay" data-dir="down">     a knife lays a stroke and runs dry
//   <canvas data-paint="scrape" data-dir="right"> paint sits on something and a knife scrapes it clean
// Each canvas is placed in the page like a picture, so the browser scrolls the paint together with what it sits on.
// Only the blade's position is worked out from the scroll. Settings: PaintScroll.set({ color, thick, follow, drag, stays, seed })
(() => { 'use strict';
const DEF = { color: '#1f3fd6', thick: 1, follow: .6, drag: .12, stays: false, seed: 3 }, P = { ...DEF }, all = [], TILT = .16, BOW = .07, stats = [];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const VS = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2D;out vec4 o;
uniform sampler2D M,Z;uniform vec2 size,len,run;uniform vec3 col;uniform float dpr,F,U,hw,thick,bend;uniform int scrape,dir;
float n(vec2 p){return texture(Z,p/64.).x;}
float lump(vec2 p){float v=2.*n(p)-1.;return sqrt(v*v+.012);}
// height in px, and how far inside the paint this spot is in px (0 or less = bare page)
vec2 at(vec2 p){
 vec2 q=dir==0?p:dir==1?vec2(size.x-p.x,p.y):dir==2?vec2(p.y,p.x):vec2(size.y-p.y,p.x);
 float l=q.y-len.y*.5-bend*sin(q.x/len.x*5.4+.4),c=l/(2.*hw),d=q.x+${TILT}*2.*hw*c-${BOW}*8.*hw*c*c-F,go=clamp((F-run.x)/(run.y-run.x),0.,1.);
 vec4 m=texture(M,vec2(q.x/len.x,c+.5));float s=sign(l),coat=m.x*U*.034*thick;
 float ragS=n(vec2(q.x/U*7.,s*11.+20.))*.10+n(vec2(q.x/U*19.,s*7.+40.))*.025,side=hw*(1.-2.*ragS)-abs(l);
 float ragE=U*(.20*n(vec2(l/U*11.,3.))+.09*n(vec2(l/U*43.,9.)));
 // the roll of paint in front of the blade
 float vol=scrape==1?.08+.36*sqrt(go):.34*(1.-.62*go*go);vol*=smoothstep(0.,.03,go);
 float e=c/.53,round_=sqrt(max(1.-e*e*e*e,0.)),lobe=.38+.5*n(vec2(l/U*6.+7.,F/U*1.8))+.36*lump(vec2(l/U*13.+9.,F/U*3.2))+.1*lump(vec2(l/U*37.,F/U*6.));
 float B=max(U*vol*(.55+.45*thick)*lobe*round_,.001),kk=clamp(d/B,0.,1.),turn=F/U*9.;
 float fold=lump(vec2(l/U*9.+d/U*10.,d/U*17.-turn)),fine=lump(vec2(l/U*30.-d/U*16.+5.,d/U*27.-turn));
 float roll=B*.42*sqrt(1.-kk*kk)*(.6+.62*fold+.2*fine)*smoothstep(-5.,1.,d),inRoll=d>0.?min(B-d,U*.02+B):-9.;if(abs(c)>.53)inRoll=-9.;
 float lip=U*.045*thick*(.5+n(vec2(q.x/U*16.,s*5.+31.)))*exp(-pow((side-U*.022)/(U*.022),2.)),h=0.,in_=-9.;
 if(scrape==0){
  if(d<=0.){float t=(q.x-run.x)/(run.y-run.x),dry=smoothstep(.5,1.02,t)*1.25-.25,keep=(m.x-dry)*U*.09;in_=min(min(side,q.x-run.x-ragE*.9),max(keep,(U*.05-side)*step(0.,side)*(1.-t)*2.));h=coat+lip*(1.15-t)+roll*step(.5,round_);}
 }else{
  float box=min(min(side,q.x-run.x-ragE*.5),run.y-ragE*.6-q.x);bool blade=abs(c)<.455+.03*n(vec2(q.x/U*9.,s*3.+50.));
  if(d>0.||!blade){in_=box;h=coat+lip;if(!blade)h+=U*.03*thick*exp(-pow((abs(c)-.49)*30.,2.))*step(d,0.)*(.4+m.x);}
  else{in_=min(box,(m.y-.42)*U*.12);h=coat*.28;}
 }
 h*=smoothstep(0.,U*(scrape==1?.05:.014),in_);
 if(inRoll>0.){h=max(h,h*.6+roll*smoothstep(0.,3.,inRoll));in_=max(in_,inRoll);}
 return vec2(h,in_);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;vec2 a=at(p);const float e=1.25;
 vec2 ld=normalize(vec2(-.62,-.78));float sh=0.;for(int i=1;i<5;i++){float r=float(i*i)*U*.0055+1.;vec2 b=at(p+ld*r);sh=max(sh,smoothstep(0.,U*.03,(b.y>0.?b.x:0.)-max(a.y>0.?a.x:0.,0.)-r*.55)*(1.15-.2*float(i)));}
 float cov=smoothstep(0.,1.4/min(dpr,1.4),a.y);if(cov<=0.){o=vec4(0.,0.,0.,sh*.42);return;}
 vec2 g=vec2(at(p+vec2(e,0)).x-at(p-vec2(e,0)).x,at(p+vec2(0,e)).x-at(p-vec2(0,e)).x)/(2.*e);
 vec3 N=normalize(vec3(-g*.95,1.)),L=normalize(vec3(ld,1.05)),Hv=normalize(L+vec3(0,0,1));float nl=max((dot(N,L)+.22)/1.22,0.),nh=max(dot(N,Hv),0.);
 vec3 x=col*(vec3(1.,.97,.92)*1.62*nl*mix(1.,.38,sh)+vec3(.5,.57,.7)*.22*max(dot(N,normalize(vec3(.6,.7,.5))),0.)+.2);
 x+=(pow(nh,90.)*.75+pow(nh,16.)*.035)*(1.-.8*sh)+.05*pow(1.-N.z,3.);
 x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);x=pow(clamp(x,0.,1.),vec3(1./2.2));o=vec4(x*cov,cov+(1.-cov)*sh*.42);}`;
const rnd = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let noise; function makeNoise() { const N = 256, z = new Uint8Array(N * N), r = rnd(77), G = Float32Array.from({ length: 4096 }, r), s = t => t * t * (3 - 2 * t); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / 4, Y = y / 4, i = X | 0, j = Y | 0, a = s(X - i), b = s(Y - j), q = (m, n) => G[(n & 63) * 64 + (m & 63)]; z[y * N + x] = 255 * ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b); } return noise = z; }
// the knife's streaks: every lane remembers its nicks and slowly changes as the blade travels
function streaks(A, C, seed) {
  const r = rnd(seed * 7919), nx = 512, ny = Math.min(900, Math.max(160, Math.round(C / 1.2))), m = new Float32Array(nx * ny * 2), pace = Math.min(3, Math.max(.6, A / 1400));
  const layers = [[C / 5, .012, .34], [C / 15, .02, .42], [17, .028, .24], [5, .04, .075]].map(([w, k0, amp]) => { const k = k0 * pace, n = Math.max(4, Math.ceil(C / w) + 3); return { n, k, up: 1.6 / Math.sqrt(k), amp, a: new Float32Array(n), v: new Float32Array(n), at: Float32Array.from({ length: ny }, (_, j) => j / ny * (n - 2)) }; });
  const travel = L => { for (let q = 0; q < L.n; q++) { L.a[q] += L.k * (L.up * (r() * 2 - 1) - L.a[q]); L.v[q] += L.k * (L.a[q] - L.v[q]); } }, soft = new Float32Array(ny); for (const L of layers) for (let i = 0; i < 250; i++) travel(L);
  for (let i = 0; i < nx; i++) { soft.fill(0); for (const L of layers) { travel(L); for (let j = 0; j < ny; j++) { const f = L.at[j], q = f | 0, t = f - q, s = t * t * (3 - 2 * t); soft[j] += L.amp * (L.v[q] * (1 - s) + L.v[q + 1] * s); } }
    for (let j = 0; j < ny; j++) { const v = soft[j], o = (j * nx + i) * 2; m[o] = Math.max(.1, .7 + v * 1.05); m[o + 1] = Math.max(0, Math.min(1, (v + .1) * 1.3)); } }
  return { nx, ny, m };
}
function stroke(cv, i) {
  const s = { cv, i, W: 0, H: 0, F: null, shown: null, max: 0, dead: false, kind: cv.dataset.paint, dir: cv.dataset.dir || 'down' }; cv.setAttribute('aria-hidden', 'true');
  // the picture is kept between draws, so only the part around the blade has to be painted again
  const gl = s.gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true }); if (!gl) { s.dead = true; s.size = s.draw = () => {}; return s; }
  s.start = () => { const pr = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) { console.error('Paint: ' + gl.getShaderInfoLog(x)); s.dead = true; } gl.attachShader(pr, x); } gl.linkProgram(pr); if (s.dead) return; gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray()); s.t = [];
    s.u = {}; for (let k = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); k < n; k++) { const a = gl.getActiveUniform(pr, k).name; s.u[a] = gl.getUniformLocation(pr, a); } gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); s.tex(1, gl.R8, 256, 256, gl.RED, gl.UNSIGNED_BYTE, noise || makeNoise(), gl.REPEAT); gl.uniform1i(s.u.Z, 1); gl.uniform1i(s.u.M, 0); };
  s.tex = (i, f, w, h, a, b, d, wrap) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, s.t[i] ??= gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, a, b, d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  s.size = force => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || s.dead || !force && w === s.W && h === s.H) return; s.W = w; s.H = h; const D = s.D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.6e6 / (w * h)), 4096 / Math.max(w, h)); cv.width = Math.round(w * D); cv.height = Math.round(h * D);
    const side = s.dir === 'right' || s.dir === 'left', A = s.A = side ? w : h, C = s.C = side ? h : w; s.hw = C * (s.kind === 'scrape' ? .43 : .36); s.U = Math.min(2 * s.hw, 620); s.bend = s.kind === 'scrape' ? 0 : C * .06; s.a = s.kind === 'scrape' ? s.U * .12 : s.U * .1; s.b = A - s.U * (s.kind === 'scrape' ? .34 : .3);
    const { nx, ny, m } = streaks(A, 2 * s.hw, P.seed + i * 13); s.tex(0, gl.RG16F, nx, ny, gl.RG, gl.FLOAT, m, gl.CLAMP_TO_EDGE); s.shown = null; };
  // where the scroll wants the blade, in px along the stroke
  s.want = () => { const r = cv.getBoundingClientRect(), v = innerHeight, lo = s.a - s.U * .05, hi = s.b, end = Math.max(0, document.documentElement.scrollHeight - v), mix = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t)); let F;
    if (s.dir === 'down') { const top = r.top + scrollY + lo; F = mix(Math.min(top + s.U * .25, v * P.follow), v * P.follow, scrollY / (v * .6)) - r.top; } // pulled along at one height on the screen, starting near its own top
    else { const mid = r.top + r.height / 2, last = mid - Math.max(0, end - scrollY), to = Math.max(v * (.68 - P.follow * .5), last + v * .03), from = Math.max(v * (1.22 - P.follow * .5), to + v * .4); F = lo + (hi - lo) * (from - mid) / (from - to); } // always finishes before the page ends
    return Math.max(lo, Math.min(hi, F)); };
  s.draw = (F, whole) => { if (s.dead || gl.isContextLost()) return; const u = s.u, D = s.D, all_ = whole || s.shown === null, c = [1, 3, 5].map(i => (parseInt(P.color.slice(i, i + 2), 16) / 255) ** 2.2); if (!all_ && F === s.shown) return;
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u.size, s.W, cv.height / D); gl.uniform2f(u.len, s.A, s.C); gl.uniform2f(u.run, s.a, s.b); gl.uniform3fv(u.col, c); gl.uniform1f(u.dpr, D); gl.uniform1f(u.F, F); gl.uniform1f(u.U, s.U); gl.uniform1f(u.hw, s.hw); gl.uniform1f(u.thick, P.thick); gl.uniform1f(u.bend, s.bend); gl.uniform1i(u.scrape, s.kind === 'scrape' ? 1 : 0); gl.uniform1i(u.dir, { right: 0, left: 1, down: 2, up: 3 }[s.dir]);
    if (all_) gl.disable(gl.SCISSOR_TEST); else { const lo = Math.floor((Math.min(F, s.shown) - s.hw * .2 - s.U * .12 - 8) * D), hi = Math.ceil((Math.max(F, s.shown) + s.hw * .75 + s.U * (.62 * (.55 + .45 * P.thick) + .12) + 8) * D), n = hi - lo; gl.enable(gl.SCISSOR_TEST); s.dir === 'right' ? gl.scissor(lo, 0, n, cv.height) : s.dir === 'left' ? gl.scissor(cv.width - hi, 0, n, cv.height) : s.dir === 'down' ? gl.scissor(0, cv.height - hi, cv.width, n) : gl.scissor(0, lo, cv.width, n); }
    gl.drawArrays(gl.TRIANGLES, 0, 3); s.shown = F; };
  cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { s.start(); s.size(true); wake(); }); s.start(); return s;
}
let on = false, last = 0;
function tick(now) { const dt = Math.min(now - last, 50) || 16; if (last && stats.push(now - last) > 600) stats.shift(); last = now; let busy = false;
  for (const s of all) { if (s.dead || !s.W) continue; let w = s.want(); if (P.stays) w = s.max = Math.max(s.max, w); else s.max = w; if (s.F === null || calm.matches) s.F = w; const r = s.cv.getBoundingClientRect(), near = r.bottom > -200 && r.top < innerHeight + 200; s.F = near && P.drag > 0 ? s.F + (w - s.F) * (1 - Math.exp(-dt / 1000 / P.drag)) : w; if (Math.abs(w - s.F) < .3) s.F = w; else busy = true; if (near || s.shown === null) s.draw(s.F); }
  if (busy) requestAnimationFrame(tick); else { on = false; last = 0; } }
const wake = () => { if (!on) { on = true; last = 0; requestAnimationFrame(tick); } };
function begin() { document.querySelectorAll('canvas[data-paint]').forEach((c, i) => all.push(stroke(c, i))); const ro = new ResizeObserver(() => { all.forEach(s => s.size()); wake(); }); all.forEach(s => { s.size(); ro.observe(s.cv); }); document.documentElement.classList.toggle('nopaint', all.some(s => s.dead)); addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); addEventListener('pageshow', wake); wake(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin); else begin();
window.PaintScroll = { P, DEF, all, stats, wake, set(o) { Object.assign(P, o); if ('stays' in o) all.forEach(s => s.max = 0); all.forEach(s => { if ('seed' in o) s.size(true); s.shown = null; }); wake(); } };
})();
