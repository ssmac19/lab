// woogie_eyes.js : two balls drawn as flat toon circles, after the eyes on Steve's toon apple.
// The outline wobbles like Houdini's Mountain SOP. Fur is combed away from them in woogie_fur.js (uEyeP, uEyeD).
import * as THREE from 'three';
import { COMMON, LAYER_FS } from './woogie_fur.js?v=04';

export const EYE_DEFAULTS = {
  eyes: 1, eyeSize: .17, eyeSpacing: 30, eyeHeight: 20, eyeSink: .1, eyeMismatch: 0, fringe: .1,
  wobble: .06, wobbleSize: 1.5, wobbleSpeed: .6,
  pupil: .74, pupilTall: 1.1, glint: .36, glint2: .17, glintTurn: 0, outline: 0,
  look: .75, crossEye: 0, blink: 11, swing: 0, eyeWhite: '#ffffff', eyePupil: '#000000',
};
const NOISE = /* glsl */`
float vh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(vh(i),vh(i+vec3(1,0,0)),f.x),mix(vh(i+vec3(0,1,0)),vh(i+vec3(1,1,0)),f.x),f.y),mix(mix(vh(i+vec3(0,0,1)),vh(i+vec3(1,0,1)),f.x),mix(vh(i+vec3(0,1,1)),vh(i+vec3(1,1,1)),f.x),f.y),f.z)*2.-1.; }
float mountain(vec3 p){ return vn(p)*.82+vn(p*1.9+5.)*.18; }`;
const VS = COMMON + NOISE + /* glsl */`
in vec3 position; uniform mat4 uView,uProj; uniform vec3 uLR,uLU,uLD,uCen; uniform float uRb;
uniform float uWob,uWobSize,uWobT;
centroid out vec3 vW,vT,vCol; centroid out float vA,vX; flat out uint vId; flat out float vGloss; centroid out vec3 vN; flat out vec3 vLX,vLY,vLZ; flat out float vLid; flat out vec4 vLidC; centroid out float vUp;
void main(){ int i=gl_InstanceID; gB=i/2; gS=jt(0.,0).w; vec4 eP=EYE(0,i),eX=EYE(2,i); vec3 C=eP.xyz,X=eX.xyz,Y=EYE(3,i).xyz,Z=EYE(1,i).xyz; float lid=vLid=eX.w; vLidC=vec4(EYE(4,i).w,EYE(5,i).w,EYE(6,i).w,EYE(3,i).w); if(vLidC.a>.5) lid=0.; vLX=EYE(4,i).xyz; vLY=EYE(5,i).xyz; vLZ=EYE(6,i).xyz;
  float m=1.+uWob*mountain(position*uWobSize+vec3(float(i)*7.3,0.,uWobT));
  vec3 q=position*m; q.y=q.y*mix(1.,.09,lid)+lid*-.12*(1.-q.x*q.x);
  vN=X*position.x+Y*position.y+Z*position.z; vUp=position.y; vW=C+eP.w*(X*q.x+Y*q.y+Z*q.z*mix(1.,.9,lid)); vW*=gS;
  vT=vN; vA=1.; vId=uint(i); vGloss=0.; vCol=vec3(0.);
#ifdef LIGHT
  vec3 k=vW-uCen; vX=-dot(k,uLD); gl_Position=vec4(dot(k,uLR)/uRb,dot(k,uLU)/uRb,0.,1.);
#else
  vX=0.; gl_Position=uProj*uView*vec4(vW,1.);
#endif
}`;
// flat ink: alpha carries plain white, which skips the lighting and the film look
const FS = `precision highp float; precision highp int;` + NOISE + /* glsl */`
centroid in vec3 vW,vT,vCol; centroid in float vA,vX; flat in uint vId; flat in float vGloss; centroid in vec3 vN;
flat in vec3 vLX,vLY,vLZ; flat in float vLid; flat in vec4 vLidC; centroid in float vUp; uniform vec3 uWhite,uPupilC,uEye; uniform float uPupil,uTall,uGl,uGl2,uGlT,uOut,uWob,uWobSize,uWobT; out vec4 o;
void main(){ int i=int(vId); vec3 n=normalize(vN); vec2 p=vec2(dot(n,vLX),dot(n,vLY)); float z=dot(n,vLZ); if(z<0.) p=normalize(p+1e-6)*(2.-length(p));
  float w=1.+uWob*.8*mountain(vec3(normalize(p+1e-5)*uWobSize*.8,uWobT*1.2+float(i)*3.+9.));
  vec2 k=p/(uPupil*w*vec2(1.,uTall)); float c=cos(uGlT),s=sin(uGlT); vec2 g=mat2(c,s,-s,c)*k; 
  bool pup=dot(k,k)<1.; bool hi=length((g-vec2(.34,.43))*vec2(1.,1.06))<uGl*w||length(g-vec2(-.34,-.14))<uGl2*w;
  float rim=sqrt(max(0.,1.-pow(dot(n,normalize(uEye-vW)),2.)));
  vec3 col=pup?(hi?vec3(1.):uPupilC):uWhite; if(rim>1.-uOut*.5) col=uPupilC; if(vLidC.a>.5){ if(vLid>.001){ float hi=mix(1.1,-.28,vLid), lo=mix(-1.1,-.34,vLid); if(vUp>hi||vUp<lo) col=vLidC.rgb; if(abs(vUp-hi)<.055) col=vLidC.rgb*.25; } } else if(vLid>.7) col=uPupilC;
  float a=min(col.r,min(col.g,col.b)); o=vec4(pow(col-a,vec3(2.2))*1.8,a); }`;

export class Eyes {
  constructor(fur) {
    this.fur = fur; this.s = { ...EYE_DEFAULTS }; this.t = 0; this.next = 2; this.b = 0; const V = () => Array.from({ length: 2 * fur.bodies }, () => new THREE.Vector3()), v = value => ({ value });
    this.u = { uEX: v(V()), uEY: v(V()), uLX: v(V()), uLY: v(V()), uLZ: v(V()), uLid: v(new Array(2 * fur.bodies).fill(0)), uWob: v(0), uWobSize: v(1), uWobT: v(0), uWhite: v(new THREE.Vector3(1, 1, 1)), uPupilC: v(new THREE.Vector3()), uPupil: v(.7), uTall: v(1), uGl: v(0), uGl2: v(0), uGlT: v(0), uOut: v(0) };
    const s = new THREE.SphereGeometry(1, fur.bodies > 1 ? 32 : 64, fur.bodies > 1 ? 20 : 40), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', s.getAttribute('position')); g.setIndex(s.index); g.instanceCount = 2 * fur.bodies;
    fur.extra = { main: fur.scene(g, fur.mat(VS, FS, {}, this.u)), light: fur.scene(g, fur.mat(VS, LAYER_FS, { ...fur.add, defines: { LIGHT: 1 } }, { ...this.u, uSolid: v(5) })), on: false, u: this.u };
    this.F = new THREE.Vector3(0, 0, 1); this.up = new THREE.Vector3(0, 1, 0); this.L = [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 1)]; this.first = true; this.set({});
  }
  set(p) { Object.assign(this.s, p); const s = this.s, u = this.u, c = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    this.fur.U.uTrim.value = 1 - s.fringe;
    u.uWhite.value.set(...c(s.eyeWhite)); u.uPupilC.value.set(...c(s.eyePupil)); u.uWob.value = s.wobble; u.uWobSize.value = s.wobbleSize; u.uPupil.value = s.pupil; u.uTall.value = s.pupilTall; u.uGl.value = s.glint; u.uGl2.value = s.glint2; u.uGlT.value = s.glintTurn * Math.PI / 180; u.uOut.value = s.outline; this.fur.extra.on = !!s.eyes; this.fur.dirty = true; if (!s.eyes) for (const e of this.fur.U.uEyeP.value) e.w = 0; }
  // a crowd: one Eyes draws them all, and keeps a little state for each
  each(b, rig, goal, cam, dt, who) { const S = { [b]: who.eyes }, k = ['t', 'next', 'b0', 'lidWas', 'F', 'up', 'L', 'first']; if (!S[b]) S[b] = who.eyes = { t: 0, next: 1 + 5 * Math.random(), F: new THREE.Vector3(0, 0, 1), up: new THREE.Vector3(0, 1, 0), L: [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 1)], first: true };
    for (const n of k) this[n] = S[b][n]; this.b = b; const w = this.u.uWobT.value; this.update(rig, goal, cam, dt); if (b) this.u.uWobT.value = w; for (const n of k) S[b][n] = this[n]; }
  // an eye that came off: a ball at C (size 1 units), radius R, turned by quaternion q
  loose(b, i, C, R, q) { const j = 2 * b + i, u = this.u, X = new THREE.Vector3(1, 0, 0).applyQuaternion(q), Y = new THREE.Vector3(0, 1, 0).applyQuaternion(q), Z = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    this.fur.U.uEyeP.value[j].set(C.x, C.y, C.z, R); this.fur.U.uEyeD.value[j].set(Z.x, Z.y, Z.z, 0); for (const [k, v] of [['uEX', X], ['uEY', Y], ['uLX', X], ['uLY', Y], ['uLZ', Z]]) u[k].value[j].copy(v); u.uLid.value[j] = 0; }
  // call after the rig moved. Returns how lively the eyes are: 0 still, 1 wobbling, 2 blinking or looking around
  update(rig, goal, cam, dt) {
    const s = this.s, u = this.u, fur = this.fur, D = Math.PI / 180; if (!s.eyes) return 0;
    this.t += dt; u.uWobT.value += dt * s.wobbleSpeed; const ease = this.first ? 1 : 1 - Math.exp(-dt * 7);
    const P = new THREE.Vector3(...rig.tip), T = new THREE.Vector3(...rig.aim), cd = cam.position.clone().sub(P).setY(0).normalize(); if (!rig.s.follow) cd.set(.3, 0, 1).normalize();
    const k = .22 + .38 * (1 - Math.max(0, T.dot(cd))), W = T.clone();
    // swing (crowd): turn the face toward the lens by an angle that fades out again when he walks away. The mix below it flips over when the two point opposite ways
    if (s.swing) { const a = Math.atan2(T.z * cd.x - T.x * cd.z, T.x * cd.x + T.z * cd.z); W.applyAxisAngle(this.up0 ||= new THREE.Vector3(0, 1, 0), s.swing * Math.sin(a)); } else W.multiplyScalar(1 - k).addScaledVector(cd, k).normalize();
    this.F.lerp(W, ease).normalize();
    const F = this.F, up = new THREE.Vector3(0, 1, 0).addScaledVector(this.up, .2); up.addScaledVector(F, -F.dot(up)).normalize(); this.up.copy(up); const X = new THREE.Vector3().crossVectors(up, F);
    const fs = fur.s, head = fs.radius * .88, coat = fs.length * (1 + fs.headFluff) * (.3 + .3 * fs.stand / (1 + fs.droop)); let live = s.wobble * s.wobbleSpeed > 0 ? 1 : 0;
    if (s.blink > 0 && this.t > this.next) { this.b0 = this.t; this.next = this.t + 60 / s.blink * (.4 + 1.2 * Math.random()); if (Math.random() < .2) this.next = this.t + .32; }
    const bt = this.b0 === undefined ? 9 : this.t - this.b0, lid = bt < .07 ? bt / .07 : bt < .11 ? 1 : bt < .24 ? 1 - (bt - .11) / .13 : 0; if (lid || this.lidWas) live = 2; this.lidWas = lid; u.uLid.value[2 * this.b] = u.uLid.value[2 * this.b + 1] = lid;
    for (let i = 0; i < 2; i++) { const m = i ? 1 : -1, R = s.eyeSize * (1 + s.eyeMismatch * (i ? .45 : -.3)), a = m * s.eyeSpacing * D, h = (s.eyeHeight + (i ? 9 : -6) * s.eyeMismatch) * D;
      const e = F.clone().multiplyScalar(Math.cos(a) * Math.cos(h)).addScaledVector(X, Math.sin(a) * Math.cos(h)).addScaledVector(up, Math.sin(h));
      const C = P.clone().addScaledVector(e, head + coat - s.eyeSink * R * 1.5), o = e.clone().lerp(F, .45).normalize();
      const j = 2 * this.b + i; fur.U.uEyeP.value[j].set(C.x, C.y, C.z, R); fur.U.uEyeD.value[j].set(o.x, o.y, o.z, 0);
      const Y = up.clone().addScaledVector(o, -o.dot(up)).normalize(); u.uEY.value[j].copy(Y); u.uEX.value[j].crossVectors(Y, o);
      const at = goal ? new THREE.Vector3(...goal).sub(C).normalize() : o, L = o.clone().lerp(at, s.look).normalize(), c = L.dot(o); if (c < .8) L.addScaledVector(o, -c).normalize().multiplyScalar(.6).addScaledVector(o, .8).normalize();
      if (s.crossEye) L.applyAxisAngle(up, -m * s.crossEye * D); if (this.L[i].distanceTo(L) > .004) live = Math.max(live, 2);
      this.L[i].lerp(L, this.first ? 1 : 1 - Math.exp(-dt * 16)).normalize(); const Z = this.L[i], y = up.clone().addScaledVector(Z, -Z.dot(up)).normalize(); u.uLZ.value[j].copy(Z); u.uLY.value[j].copy(y); u.uLX.value[j].crossVectors(y, Z); }
    this.first = false; return live;
  }
}
