// woogie_stage.js : canvas, camera, render loop, automatic quality. The page's panel talks to this.
import * as THREE from 'three';
import { WoogieFur, DEFAULTS } from './woogie_fur.js';
import { Rig } from './woogie_rig.js';
import { Eyes } from './woogie_eyes.js';
import { PRESETS, POSES } from './woogie_presets.js';

const D = Math.PI / 180;
export const HOME = { az: 14, el: 7, zoom: 1.15, ty: 1.36, tx: .25, wide: .45, fish: .2, macro: .35, track: 1 };
// zoom = how close, wide = near with a wide lens instead of far with a long one, fish = fisheye, macro = thin focus, track = keep the head in view
export const VIEWS = { Whole: HOME, 'Waist up': { ...HOME, zoom: 2.15, el: 5, wide: .55, fish: .22, macro: .5, track: .9 }, Close: { ...HOME, zoom: 2.9, wide: .6, fish: .25, macro: .5 }, Macro: { ...HOME, zoom: 4.2, wide: .75, fish: .3, macro: 1 }, Side: { ...HOME, zoom: 1.35, az: 78, wide: .4, track: .8 }, Low: { ...HOME, zoom: 2, az: -16, el: -2, wide: .9, fish: .3, track: .9 }, Above: { ...HOME, zoom: 2, el: 38, wide: .6, track: .8 }, 'Bug eye': { ...HOME, zoom: 2.3, el: 12, wide: 1, fish: .9, macro: .3 } };
export class Stage {
  constructor(holder, { still = 256 } = {}) {
    const small = Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer:coarse)').matches;
    this.holder = holder; this.still = still; this.inset = { right: 0, bottom: 0 };
    this.r = new THREE.WebGLRenderer({ powerPreference: 'high-performance', preserveDrawingBuffer: true }); holder.append(this.r.domElement);
    this.maxRatio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75); this.maxPixels = small ? 1.1e6 : 3.2e6;
    this.fur = new WoogieFur(this.r, { maxHairs: small ? 120000 : 260000, lightMap: small ? 640 : 1024 });
    this.small = small; this.quality = small ? .45 : 1; this.motionLod = 1; this.passes = 2; this.fps = 0; this.busy = 0;
    this.cam = new THREE.PerspectiveCamera(28, 1, .05, 60); this.view = { ...HOME }; this.home = { ...HOME }; this.dz = this.dv = 0; this.preset = 'Shaggy'; this.pose = 'Stand';
    this.s = { ...DEFAULTS, ...PRESETS.Shaggy }; this.fur.set(this.s);
    this.rig = new Rig(); this.eyes = new Eyes(this.fur); this.ptr = null; this.setPose('Stand'); this._orbit();
    new ResizeObserver(() => this.resize()).observe(holder); this.resize();
    let last = 0; const tick = now => { requestAnimationFrame(tick); const dt = now - last; const rest = this.rest = !this.ptr && now > (this.calm || 0) + 8000; if (this.lost || small && dt < 13 || rest && dt < 29) return; /* phones: 60 a second is plenty, and cooler */ last = now; this._frame(now, dt); }; requestAnimationFrame(tick);
    // phones drop the picture when the browser is in the background: load again, settings are saved
    this.r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); this.r.domElement.addEventListener('webglcontextrestored', () => location.reload());
  }
  setPreset(name) { this.preset = name; this.set({ ...DEFAULTS, ...PRESETS[name] }); }
  set(part) { const r = this.s.radius; Object.assign(this.s, part); if (this.rig) this.rig.radius = this.s.radius; this.fur.set(this.s); this.touch(); }
  setLight(name) { this.light = name; this.fur.setLight(name); this.touch(0); }
  setPose(name) { this.pose = name; this.rig.radius = this.s.radius; this.rig.setPose(POSES[name], name === 'Stand'); this.eyes.first = true; this.pushed = false; this.touch(); }
  setEyes(part) { this.eyes.set(part); this.touch(0); }
  setRig(part) { Object.assign(this.rig.s, part); this.fur.U.uBreath.value = this.rig.s.breathe; this.fur.U.uWind.value = this.rig.s.wind; }
  setView(v) { Object.assign(this.view, v); this.home = { ...this.view }; this.touch(); }   // at once, and this is home now
  setShot(v) { this.home = { ...HOME, ...v }; this.held = 0; }                              // glide there
  nudge(v) {                                                                                // by hand: only so far from home, then it drifts back
    const h = this.home, V = this.view, lim = (x, a, b) => Math.min(b, Math.max(a, x)); Object.assign(V, v);
    V.az = lim(V.az, h.az - 75, h.az + 75); V.el = lim(V.el, -2, Math.max(40, h.el + 15)); V.zoom = lim(V.zoom, Math.max(.7, h.zoom * .5), Math.min(6, h.zoom * 2.2)); this.held = performance.now() + 2200; this.touch();
  }
  // poke him where the pointer is. Returns false when it missed
  poke(x, y) {
    const o = this.cam.position, d = this._ray({ x, y }), J = this.rig.p, R = this.s.radius + this.s.length * .6; let best = 1e9, at = -1, off = null;
    for (let i = 0; i < J.length; i++) { const p = new THREE.Vector3(...J[i]), al = p.clone().sub(o).dot(d), side = p.clone().sub(o.clone().addScaledVector(d, al)), m = side.length(); if (m < R && al - Math.sqrt(R * R - m * m) < best) { best = al - Math.sqrt(R * R - m * m); at = i; off = side; } }
    if (at < 0 || !this.rig.s.poke) return false;
    const push = d.multiplyScalar(.75).addScaledVector(off, 1.1 / R); if (at < J.length * .6) push.y *= .3; push.normalize(); this.rig.poke(at / (J.length - 1), push.toArray());
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.dv += 5.2 * this.rig.s.dolly * Math.min(1.3, this.rig.s.poke); this.eyes.b0 = this.eyes.t - .03; this.eyes.next = Math.max(this.eyes.next, this.eyes.t + .5); return true;
  }
  _drift(now, sec) {
    for (let n = 0; n < 4; n++) { const h = sec / 4, om = 5.6; this.dv = (this.dv - this.dz * om * om * h) / (1 + .62 * om * h); this.dz += this.dv * h; } if (Math.abs(this.dz) + Math.abs(this.dv) < 1e-3) this.dz = this.dv = 0;
    const V = this.view, h = this.home, k = 1 - Math.exp(-sec * 1.9); if (this.down || now < (this.held || 0)) return;
    for (const n in h) { const d = h[n] - V[n]; V[n] = Math.abs(d) < 1e-4 ? h[n] : V[n] + d * k; }
  }
  setInset(right, bottom) { this.inset = { right, bottom }; this.resize(); }  // part of the canvas the panel covers
  touch(ms = 140) { this.busy = performance.now() + ms; this.fur.samples = 0; }
  resize() { const w = this.holder.clientWidth || 1, h = this.holder.clientHeight || 1; this.r.setPixelRatio(Math.min(this.maxRatio, Math.sqrt(this.maxPixels / (w * h)))); this.r.setSize(w, h); this.cam.aspect = w / h; const { right, bottom } = this.inset; this.cam.setViewOffset(w, h, right / 2, bottom / 2, w, h); this.touch(0); }
  _place() {
    // dolly zoom: the camera pulls back while the lens tightens (then the other way), so he keeps his size and the perspective breathes
    const V = this.view, v = this.dz ? { ...V, wide: Math.min(1.5, Math.max(0, V.wide - this.dz)), zoom: V.zoom * (1 - .1 * this.dz), fish: Math.min(1, Math.max(0, V.fish - .5 * this.dz)) } : V, w = this.cam.aspect * this.holder.clientHeight - this.inset.right, h = this.holder.clientHeight - this.inset.bottom, crawl = this.pose === 'Crawl', up = crawl ? 0 : this.rig.on;
    const fit = Math.max(this.holder.clientHeight / h * (crawl ? .8 : 1), this.holder.clientHeight / Math.max(w, 60) * (crawl ? 1.2 : .86));
    const d = 8.5 * (1 + .2 * up + (crawl ? .6 * this.rig.on : 0)) * fit / v.zoom, t = new THREE.Vector3(crawl ? .45 * this.rig.on : v.tx * (1 - .8 * up), crawl ? v.ty - .55 + .4 * this.rig.on : v.ty + .22 * up, 0), e = v.el * D, a = v.az * D;
    // the closer, the more the camera looks at his face instead of his middle
    const near01 = Math.min(1, Math.max(0, (v.zoom - 1.2) / .4)), tr = v.track * near01 * near01 * (3 - 2 * near01), tip = this.rig.tip; t.lerp(new THREE.Vector3(tip[0] + this.eyes.F.x * .2, tip[1] + .12, tip[2] + this.eyes.F.z * .2), tr);
    const was = this.target ||= t.clone(); this.panned = was.distanceTo(t); if (this.panned > 1e-4) was.lerp(t, this.jump ? 1 : .07); this.panned *= .07; t.copy(was); this.jump = false;
    // camera lock: never inside the fur, under the floor or behind the paper wall. Nearer or further than that is done by the lens.
    const dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), J = this.fur.jTex.image.data, s = this.s, keep = s.radius + s.length * (1 + Math.max(0, s.headFluff, s.tailFluff)) * .8 + .22;
    let near = 0; for (let i = 0; i < 64; i += 3) { const x = J[i * 4] - t.x, y = J[i * 4 + 1] - t.y, z = J[i * 4 + 2] - t.z, al = x * dir.x + y * dir.y + z * dir.z, off = x * x + y * y + z * z - al * al; if (off < keep * keep) near = Math.max(near, al + Math.sqrt(keep * keep - off)); }
    near = this.nearWas = Math.max(near, (this.nearWas || 0) - .01);   // lets go slowly, so the lens doesn't pump while he moves
    const at = Math.min(9.5, Math.max(near, d / (1 + 2.2 * v.wide)));
    this.cam.position.copy(dir).multiplyScalar(at).add(t); this.cam.position.y = Math.max(.25, this.cam.position.y);
    this.cam.fov = 2 * Math.atan(Math.tan(14 * D) * d / at * (1 + .75 * v.fish * .6)) / D;
    const f = this.fur, W = this.holder.clientWidth, Hh = this.holder.clientHeight; f.U.uFish.value = v.fish * .6; f.U.uFishC.value.set(.5 - this.inset.right / 2 / W, .5 + this.inset.bottom / 2 / Hh);
    f.lens = .004 + .05 * v.macro * v.macro * Math.min(1, at / 4); f.focus = (this.focus ||= new THREE.Vector3()); const E = f.U.uEyeP.value; if (this.eyes.s.eyes && tr > .05) f.focus.set((E[0].x + E[1].x) / 2, (E[0].y + E[1].y) / 2, (E[0].z + E[1].z) / 2).addScaledVector(dir, E[0].w * .7); else f.focus = null; this.cam.lookAt(t); this.cam.updateProjectionMatrix();
    // he stands on the bottom edge of the picture (or of what the panel leaves free): shift the lens, like a view camera, until his feet are there
    this.cam.updateMatrixWorld(); const foot = new THREE.Vector3(0, .02, 0).addScaledVector(dir, s.radius * .5).setY(0).project(this.cam), cy = f.U.uFishC.value.y * 2 - 1, want = -.94 + 2 * this.inset.bottom / Hh, as = this.cam.aspect, k0 = f.U.uFish.value, qy = want - cy, src = cy + qy * (1 + k0 * Math.min(qy * qy / (as * as + 1), 1.6)) / (1 + k0);
    if (foot.y > src) { this.cam.projectionMatrix.elements[9] += foot.y - src; this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert(); }
  }
  // the pointer as a point in space: on a sheet in front of him that faces the camera
  // the straight line from the camera through a spot on the screen (-1..1), fisheye undone
  _ray(q) {
    const u = this.fur.U, as = this.cam.aspect, cx = u.uFishC.value.x * 2 - 1, cy = u.uFishC.value.y * 2 - 1, qx = (q.x - cx) * as, qy = q.y - cy, k0 = u.uFish.value, m = (1 + k0 * Math.min((qx * qx + qy * qy) / (as * as + 1), 1.6)) / (1 + k0);
    return new THREE.Vector3(cx + (q.x - cx) * m, cy + (q.y - cy) * m, .5).unproject(this.cam).sub(this.cam.position).normalize();
  }
  _goal(now) {
    const q = this.ptr; if (!q || now > q.until) return null;
    const c = new THREE.Vector3(0, 1.35, 0), ray = this._ray(q), n = this.cam.getWorldDirection(new THREE.Vector3());
    c.addScaledVector(n, -1.5); const k = Math.max(.7, c.clone().sub(this.cam.position).dot(n)) / Math.max(.1, ray.dot(n)), g = this.cam.position.clone().addScaledVector(ray, k), off = g.clone().sub(c); if (off.length() > 2.6) g.copy(c).add(off.setLength(2.6)); g.y = Math.max(.2, g.y); return g.toArray();
  }
  _frame(now, dt) {
    const sec = Math.min(dt, 60) / 1000, cam = now < this.busy, rig = this.rig; this._drift(now, sec); this._place();
    const cp = this.cam.position, lp = this.lastCam ||= { p: cp.clone(), f: this.cam.fov }; this.panned = Math.max(this.panned, cp.distanceTo(lp.p) * .6 + Math.abs(this.cam.fov - lp.f) * .03); lp.p.copy(cp); lp.f = this.cam.fov;
    const goal = rig.goal = rig.s.follow ? this._goal(now) : null, went = rig.step(sec), alive = this.eyes.update(rig, rig.s.follow ? rig.g : null, this.cam, sec), R = rig.s;
    const sways = went > 2e-5 || this.panned > 2e-4 || R.breathe > 0 || R.wind > 0; this.fur.U.uTime.value += sec;
    if (sways || !this.pushed || alive === 2) { this.fur.setJoints(rig.joints(), rig.L); this.pushed = true; }
    const eyesLive = alive > 0; if (!cam && !sways && !eyesLive && this.fur.samples >= this.still) return;
    if (dt > 0 && dt < 500) this.fps = this.fps * .9 + .1 * 1000 / dt;
    const busy = cam || sways;
    if (this.ptr && now > this.ptr.until) this.ptr = null; if (this.ptr || cam || this.dv) this.calm = now;   // alone for 8 s: 30 frames a second (see tick)
    if (busy && dt < 500 && !this.rest) {                                          // keep it smooth while he moves: first fewer passes, then fewer hairs
      this.slow = (this.slow || 16) * .8 + .2 * dt;
      if (this.slow > 30) { if (this.passes > 1) this.passes--; else this.motionLod = Math.max(.22, this.motionLod * .97); this.slow = 24; }
      else if (this.slow < 18.5) { if (this.motionLod < 1) this.motionLod = Math.min(1, this.motionLod * 1.01); else if (Math.random() < .02) this.passes = Math.min(4, this.passes + 1); }
    } else this.stillPasses = Math.max(1, Math.min(8, (this.stillPasses || 2) + (dt > 45 ? -1 : dt < 22 ? 1 : 0)));
    // how long the picture may remember: about a pixel of travel
    const px = (went + (this.panned || 0)) * this.holder.clientHeight / (2 * Math.tan(this.cam.fov * D / 2) * this.cam.position.distanceTo(this.fur.U.uCen.value)) + (sways ? .02 : 0), passes = busy ? this.passes : eyesLive && this.fur.samples > 200 ? 2 : this.stillPasses;
    const window = cam ? passes : Math.min(alive === 2 ? passes * 2.6 : Infinity, sways ? Math.min(90, passes * .9 / px) : eyesLive ? 90 : Infinity);
    this.fur.render(this.cam, { passes, moving: cam, window, lod: this.quality * (busy ? this.motionLod : 1) });
    this.onframe?.({ fps: this.fps, hairs: this.fur.drawn, samples: this.fur.samples, still: this.still, moving: busy || eyesLive, window, passes });
  }
  // mouse: he follows it, drag turns, wheel zooms. Touch: one finger leads him, two turn and zoom. Follow off: one finger turns.
  _orbit() {
    const c = this.r.domElement, P = new Map(); let was = null, pen = -1e9; for (const n of ['contextmenu', 'gesturestart', 'dragstart', 'selectstart']) c.addEventListener(n, e => e.preventDefault()); c.style.touchAction = 'none'; c.style.display = 'block';
    const lead = (e, ms) => { const b = c.getBoundingClientRect(); this.ptr = { x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2, until: performance.now() + ms }; };
    const turn = (dx, dy) => this.nudge({ az: this.view.az - dx * .35, el: this.view.el + dy * .25 });
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); 
      if (e.pointerType === 'touch' && pen > performance.now() - 700) return; /* a palm resting beside the pen */ if (e.pointerType === 'pen') { pen = performance.now(); P.clear(); }
      P.set(e.pointerId, [e.clientX, e.clientY]); this.down = P.size; was = null; if (e.pointerType !== 'mouse' && P.size === 1) lead(e, 1e9); });
    c.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (e.pointerType === 'pen') pen = performance.now(); if (e.pointerType !== 'touch' && !o) return lead(e, 6000); /* mouse, or a pen hovering */ if (!o) return;
      const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size === 2) { const [a, b] = [...P.values()], n = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; if (was) { turn(n[0] - was[0], n[1] - was[1]); this._zoom(n[2] / was[2]); } was = n; return; }
      if (e.pointerType !== 'mouse' && this.rig.s.follow && !(e.pointerType === 'pen' && e.buttons & 2)) lead(e, 1e9); else turn(dx, dy); });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { P.delete(e.pointerId); this.down = P.size; was = null; if (this.ptr && e.pointerType !== 'mouse') this.ptr.until = performance.now() + 2500; });
    // a tap or click that stays put is a poke
    let tap = null; c.addEventListener('pointerdown', e => { tap = P.size === 1 && !e.button ? [e.pointerId, e.clientX, e.clientY, performance.now()] : null; });
    c.addEventListener('pointerup', e => { if (!tap || tap[0] !== e.pointerId || Math.hypot(e.clientX - tap[1], e.clientY - tap[2]) > 10 || performance.now() - tap[3] > 400) return; const b = c.getBoundingClientRect(); this.poke((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); });
    c.addEventListener('wheel', e => { e.preventDefault(); this._zoom(Math.exp(-e.deltaY * .0011)); }, { passive: false });
  }
  _zoom(k) { this.onview?.(); this.nudge({ zoom: this.view.zoom * k }); }
}
