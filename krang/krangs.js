// Krang field: tiled, skinned Krangs that groove on a beat (same loose, mirrored arm
// language as the mech body in "Krang Parties") and point their tentacles at the cursor,
// or at any element tagged as an "attention thing", getting mad when you look away.
//
//   import { createKrangField } from './krangs.js';
//   const field = await createKrangField({ container: document.body, bpm: 112 });
//   <button data-attention>look at me</button>   // or class="attentionThing"

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

const DEBUG = typeof location !== 'undefined' ? Object.fromEntries(new URLSearchParams(location.search)) : {};

// ---------- rig ----------
const CHAINS = {
  // +x in model space = Krang's left = viewer's right
  L: { bones: ['lef_shoulder', 'Joint_2', 'Joint_3'], tip: 'Joint_4', side: 1 },
  R: { bones: ['right_clav', 'Joint_1', 'Joint_2_2'], tip: 'Joint_3_2', side: -1 },
};
const CCD_WEIGHTS = [0.3, 0.7, 0.9];   // stiff shoulder, loose tip
const CCD_ITERS = 2;
const JOINT_LIMITS = [0.85, 1.1, 1.2];  // rad from bind pose; past this the skin tears / pinches
const FOLLOW_RATES = [16, 10, 6];       // per-bone follow-through: the tip drags behind

// Face landmarks measured by raycasting the sculpt (GLB scene units, bind pose)
const MOUTH = { x: -5, yTop: -21.5, yMid: -27, yBot: -33, zBack: 53, zTeeth: 80, halfW: 50, jaw: 17 };
const EYES = [{ side: -1, x: -33, y: -1 }, { side: 1, x: 33, y: -1 }];
const EYE_R = 10, EYE_Z = 93;

// ---------- helpers ----------
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _m4 = new THREE.Matrix4();
const IDENTITY = new THREE.Quaternion();
const { lerp, clamp } = THREE.MathUtils;
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const damp = (cur, goal, rate, dt) => lerp(cur, goal, 1 - Math.exp(-rate * dt));
const TAU = Math.PI * 2;

function rotateBoneWorld(bone, dq) {
  bone.getWorldQuaternion(_q2);
  bone.parent.getWorldQuaternion(_q3).invert();
  bone.quaternion.copy(_q3.multiply(_q1.copy(dq).multiply(_q2)));
  bone.updateMatrixWorld(true);
}

/** Damped CCD so the tip points at `target`; every joint is clamped near its bind pose. */
function solveChain(arm, target, pole) {
  const { bones, tip, rest } = arm;
  const dq = new THREE.Quaternion();
  const clampJoint = (i) => {
    if (DEBUG.nolimit) return;
    const b = bones[i], ang = b.quaternion.angleTo(rest[i]), lim = JOINT_LIMITS[i];
    if (ang > lim) { _q3.copy(b.quaternion); b.quaternion.copy(rest[i]).slerp(_q3, lim / ang); b.updateMatrixWorld(true); }
  };
  // 1) even curl: split the chain's turn across all joints (a smooth arc, like a tentacle)
  for (let i = 0; i < bones.length; i++) {
    bones[0].getWorldPosition(_v1);
    tip.getWorldPosition(_v2).sub(_v1).normalize();
    _v3.copy(target).sub(_v1).normalize();
    dq.setFromUnitVectors(_v2, _v3);
    rotateBoneWorld(bones[i], dq.copy(IDENTITY.clone().slerp(dq, 1 / (bones.length - i))));
    clampJoint(i);
  }
  // 2) CCD refine
  for (let it = 0; it < CCD_ITERS; it++) {
    for (let i = bones.length - 1; i >= 0; i--) {
      const b = bones[i];
      b.getWorldPosition(_v1);
      tip.getWorldPosition(_v2).sub(_v1).normalize();
      _v3.copy(target).sub(_v1).normalize();
      dq.setFromUnitVectors(_v2, _v3);
      dq.copy(IDENTITY.clone().slerp(dq, CCD_WEIGHTS[i]));
      rotateBoneWorld(b, dq);
      clampJoint(i);
    }
  }
  // 3) pole vector (like the FBX rig's lef_shoulder_Pole): spin the whole chain about the
  //    shoulder->tip line so the elbow bends toward the pole, never back through the face.
  if (pole && !DEBUG.nopole) {
    const s = bones[0].getWorldPosition(new THREE.Vector3());
    const axis = tip.getWorldPosition(new THREE.Vector3()).sub(s).normalize();
    const elbow = bones[1].getWorldPosition(new THREE.Vector3()).add(bones[2].getWorldPosition(_v3)).multiplyScalar(0.5).sub(s);
    const want = _v2.copy(pole).sub(s);
    elbow.addScaledVector(axis, -elbow.dot(axis));
    want.addScaledVector(axis, -want.dot(axis));
    if (elbow.lengthSq() > 1e-6 && want.lengthSq() > 1e-6) {
      elbow.normalize(); want.normalize();
      const ang = Math.atan2(_v1.crossVectors(elbow, want).dot(axis), elbow.dot(want));
      rotateBoneWorld(bones[0], dq.setFromAxisAngle(axis, ang));
    }
  }
}

/**
 * Split the single skinned mesh into a rigid body + separately skinned arms, so reaching
 * never drags the brain's skin. Returns the arm mesh and a socket (centre, radius) per side.
 */
function splitArms(brain) {
  const g = brain.geometry, sk = brain.skeleton;
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const chainOf = (name) => (CHAINS.L.bones.includes(name) || name === CHAINS.L.tip ? 1 : CHAINS.R.bones.includes(name) || name === CHAINS.R.tip ? -1 : 0);
  const boneSide = sk.bones.map((b) => chainOf(b.name));
  const rootOf = { 1: sk.bones.findIndex((b) => b.name === CHAINS.L.bones[0]), [-1]: sk.bones.findIndex((b) => b.name === CHAINS.R.bones[0]) };
  const core = sk.bones.findIndex((b) => b.name === 'core');
  const n = si.count, armW = new Float32Array(n), side = new Int8Array(n);
  for (let v = 0; v < n; v++) for (let k = 0; k < 4; k++) {
    const bs = boneSide[si.getComponent(v, k)];
    if (bs) { armW[v] += sw.getComponent(v, k); side[v] = bs; }
  }
  const idx = g.index.array, bodyIdx = [], armIdx = [];
  const inArm = new Uint8Array(n), inBody = new Uint8Array(n);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    if ((armW[a] + armW[b] + armW[c]) / 3 > 0.5) { armIdx.push(a, b, c); inArm[a] = inArm[b] = inArm[c] = 1; }
    else { bodyIdx.push(a, b, c); inBody[a] = inBody[b] = inBody[c] = 1; }
  }
  // body: rigid on the core bone
  const bodyGeo = g.clone(); bodyGeo.setIndex(bodyIdx);
  const bi = new Uint16Array(n * 4), bw = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) { bi[v * 4] = core; bw[v * 4] = 1; }
  bodyGeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bi, 4));
  bodyGeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(bw, 4));
  // arms: keep arm weights; whatever pulled toward the body moves onto that arm's root bone
  const armGeo = g.clone(); armGeo.setIndex(armIdx);
  const ai = new Uint16Array(n * 4), aw = new Float32Array(n * 4);
  const p = new THREE.Vector3();
  for (let v = 0; v < n; v++) {
    let sd = side[v];
    if (!sd) { brain.getVertexPosition(v, p); sd = p.x > 0 ? 1 : -1; }
    let rest = 0, j = 0;
    for (let k = 0; k < 4; k++) {
      const b = si.getComponent(v, k), w = sw.getComponent(v, k);
      if (boneSide[b] && w > 0) { ai[v * 4 + j] = b; aw[v * 4 + j] = w; j++; } else rest += w;
    }
    if (rest > 0 && j < 4) { ai[v * 4 + j] = rootOf[sd]; aw[v * 4 + j] = rest; }
  }
  armGeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ai, 4));
  armGeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(aw, 4));
  // sockets: the seam ring (verts shared by both pieces), per side, in the brain's parent space
  const sockets = {};
  for (const sd of [1, -1]) {
    const pts = [];
    for (let v = 0; v < n; v++) if (inArm[v] && inBody[v] && side[v] === sd) pts.push(brain.getVertexPosition(v, new THREE.Vector3()).applyMatrix4(brain.matrixWorld));
    if (!pts.length) continue;
    const c = pts.reduce((a, q) => a.add(q), new THREE.Vector3()).divideScalar(pts.length);
    const r = pts.reduce((a, q) => a + q.distanceTo(c), 0) / pts.length;
    sockets[sd] = { center: c, radius: r };
  }
  brain.geometry = bodyGeo;
  const arms = new THREE.SkinnedMesh(armGeo, brain.material);
  arms.name = 'arms';
  arms.frustumCulled = false;
  arms.position.copy(brain.position); arms.quaternion.copy(brain.quaternion); arms.scale.copy(brain.scale);
  brain.parent.add(arms);
  arms.bind(sk, brain.bindMatrix);
  return { arms, sockets };
}

function restoreBindPose(mesh) {
  const sk = mesh.skeleton, order = [];
  const visit = (b) => { order.push(b); b.children.forEach((c) => c.isBone && visit(c)); };
  sk.bones.filter((b) => !b.parent.isBone).forEach(visit);
  const w = new THREE.Matrix4(), l = new THREE.Matrix4();
  for (const b of order) {
    w.copy(mesh.bindMatrix).multiply(_m4.copy(sk.boneInverses[sk.bones.indexOf(b)]).invert());
    b.parent.updateMatrixWorld(true);
    l.copy(b.parent.matrixWorld).invert().multiply(w);
    l.decompose(b.position, b.quaternion, b.scale);
    b.updateMatrixWorld(true);
  }
}

function gradientMap(steps) {
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((s, i) => data.set([s, s, s, 255], i * 4));
  const t = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

/** Brain shader patch: lower-lip jaw (after skinning) + procedural wet veins. */
function patchBrain(mat, uniforms) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uOpen; uniform mat4 uLocalToRef; uniform mat3 uRefToLocal; uniform vec4 uMouth; uniform vec2 uJaw;
        varying vec3 vRef;`)
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        {
          vec3 rp = (uLocalToRef * vec4(transformed, 1.0)).xyz;
          vRef = rp;
          float w = smoothstep(uMouth.y + 1.0, uMouth.y - 4.0, rp.y)
                  * (1.0 - smoothstep(uMouth.y - 12.0, uMouth.y - 55.0, rp.y))
                  * (1.0 - smoothstep(uMouth.w * 0.75, uMouth.w * 1.35, abs(rp.x - uMouth.x)))
                  * smoothstep(uJaw.x - 12.0, uJaw.x + 6.0, rp.z);
          transformed += uRefToLocal * vec3(0.0, -uOpen * uJaw.y, uOpen * 3.0) * w;
        }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec4 uVein; varying vec3 vRef;
        float kHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float kNoise(vec3 x) {
          vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(kHash(i), kHash(i + vec3(1,0,0)), f.x), mix(kHash(i + vec3(0,1,0)), kHash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(kHash(i + vec3(0,0,1)), kHash(i + vec3(1,0,1)), f.x), mix(kHash(i + vec3(0,1,1)), kHash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float n = kNoise(vRef * 0.045) + 0.5 * kNoise(vRef * 0.11 + 7.3);
          float vein = 1.0 - smoothstep(0.0, 0.045, abs(n - 0.75));
          diffuseColor.rgb = mix(diffuseColor.rgb, uVein.rgb, vein * uVein.a);
        }`);
  };
  mat.customProgramCacheKey = () => 'krangBrain';
}

/** Reflection environment = the Krang Parties set: pink sky, hot magenta horizon, orange ground. */
function partyEnvironment() {
  const env = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir;
      void main(){
        float y = vDir.y;
        vec3 sky = vec3(1.0, 0.72, 0.86), mid = vec3(1.0, 0.24, 0.56), ground = vec3(1.0, 0.48, 0.18);
        vec3 c = y > 0.0 ? mix(mid, sky, smoothstep(0.0, 0.7, y)) : mix(mid, ground, smoothstep(0.0, 0.4, -y));
        c += vec3(1.0, 0.95, 0.9) * 2.5 * pow(max(dot(vDir, normalize(vec3(-0.4, 0.7, 1.0))), 0.0), 40.0); // key highlight
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat));
  return env;
}

/**
 * Background focus lines: wavy spokes converging on the target, dashes flowing inward,
 * pulsing on the beat, with a clear zone around the target so it stays readable.
 */
function makeFlowLines() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,   // sits far behind; the Krangs occlude it
    uniforms: {
      uTarget: { value: new THREE.Vector2() }, uClear: { value: 120 }, uTime: { value: 0 }, uBeat: { value: 0 },
      uStrength: { value: 0 }, uColor: { value: new THREE.Color('#ffd6ec') }, uAlpha: { value: 0.4 },
      uCount: { value: 34 }, uWiggle: { value: 1 }, uWidth: { value: 1 },
    },
    vertexShader: 'varying vec2 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xy; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec2 uTarget; uniform float uClear, uTime, uBeat, uStrength, uAlpha, uCount, uWiggle, uWidth; uniform vec3 uColor;
      varying vec2 vW;
      void main() {
        vec2 p = vW - uTarget;
        float r = length(p);
        float a = atan(p.y, p.x);
        float lr = log(r + 1.0);
        // wiggle: the spoke angle bends with distance and time -> wavy lines that still converge
        float w = (0.045 * sin(lr * 4.0 - uTime * 1.6 + a * 3.0) + 0.015 * sin(lr * 9.0 + uTime * 2.3)) * uWiggle;
        float N = floor(uCount);
        float s = fract((a + w) / 6.2831853 * N);
        float beat = pow(1.0 - fract(uBeat), 3.0);                 // flash on each beat
        float width = (0.16 + 0.08 * beat) * uWidth;
        float line = smoothstep(width, width * 0.4, abs(s - 0.5) * 2.0 * 0.5);
        // dashes flowing inward along the spokes
        float dash = smoothstep(0.25, 0.55, fract(lr * 3.2 + uTime * 0.9 + floor((a + w) / 6.2831853 * N) * 0.37));
        float fade = smoothstep(uClear, uClear * 2.2, r) * (1.0 - smoothstep(1400.0, 2600.0, r) * 0.6);
        float alpha = line * mix(0.55, 1.0, dash) * fade * uStrength * uAlpha * (0.8 + 0.35 * beat);
        gl_FragColor = vec4(uColor, alpha);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.name = 'flowLines';
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  mat.userData.outlineParameters = { visible: false };
  return mesh;
}

// ---------- tweakable look ----------
// Everything here can be overridden per field: createKrangField({ look: {...} }), field.setLook({...}),
// or (site embed) a JSON data-look attribute on the container.
export const DEFAULT_LOOK = {
  brain: '#a688d4',         // Krang skin colour
  toonBands: 4,             // Cartoon: number of shading bands (2..6)
  toonShadow: 90,           // Cartoon: darkest band brightness (0 black .. 255 no shadow)
  outline: 3.2,             // Cartoon: outline thickness
  outlineColor: '#1a0820',  // Cartoon: outline colour
  lineColor: null,          // focus lines colour (null = the style's default)
  lineAlpha: null,          // focus lines opacity 0..1 (null = default)
  lineCount: 34,            // number of focus lines
  lineWiggle: 1,            // how wavy the lines are (0 = straight)
  lineWidth: 1,             // line thickness multiplier
  lineSpeed: 1,             // flow speed multiplier
  infect: false,            // Krangs start black & white; colour spreads Krang-to-Krang like an infection
  infectRecover: 'fade',    // 'fade' = colour drains back after a while, 'stay' = stays coloured
  infectSpread: 0.8,        // chance (0..1) each neighbour catches it
  infectHold: 5,            // seconds a Krang stays coloured before fading (fade mode)
};
const toonSteps = (n, dark) => { const k = Math.max(2, Math.round(n)); return Array.from({ length: k }, (_, i) => Math.round(lerp(dark, 255, i / (k - 1)))); };

// ---------- render styles ----------
const LAVENDER = new THREE.Color('#a688d4');
const MAD = new THREE.Color('#d2346a');
const YUCK = new THREE.Color('#9aa878');   // sickly, for rude mode
const BLUSH = new THREE.Color('#ff86c4');  // love

const STYLES = {
  // matches the Krang Parties render: wet lavender, amber eyes, hot pink / orange light
  video: {
    outline: false,
    vein: new THREE.Vector4(0.72, 0.86, 0.95, 0.3),
    lines: { color: '#ffe6f3', alpha: 0.55 },
    make(look) {
      return {
        brain: new THREE.MeshPhysicalMaterial({
          color: look.brain, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.08,
          sheen: 0.6, sheenColor: new THREE.Color('#ff9ad6'), sheenRoughness: 0.5,
        }),
        eye: new THREE.MeshPhysicalMaterial({ color: '#efe2cf', roughness: 0.15, clearcoat: 1 }),
        iris: new THREE.MeshPhysicalMaterial({ color: '#d88418', roughness: 0.2, clearcoat: 1, emissive: '#3a1800' }),
        pupil: new THREE.MeshPhysicalMaterial({ color: '#0a0505', roughness: 0.05, clearcoat: 1 }),
        tooth: new THREE.MeshPhysicalMaterial({ color: '#d9c48e', roughness: 0.35, clearcoat: 0.6 }),
        mouth: new THREE.MeshStandardMaterial({ color: '#16060e', roughness: 0.8 }),
      };
    },
    lights(scene, renderer) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(partyEnvironment(), 0.02).texture;
      scene.environmentIntensity = 0.55;
      scene.add(new THREE.HemisphereLight('#ffc4e4', '#ff6a2c', 0.55));
      const key = new THREE.DirectionalLight('#ffe4c8', 1.7); key.position.set(-0.4, 0.7, 1);
      const rim = new THREE.DirectionalLight('#ff3fa6', 3.2); rim.position.set(0.8, 0.35, -0.6);
      const fill = new THREE.DirectionalLight('#a8dcff', 0.5); fill.position.set(1, -0.3, 0.5);
      scene.add(key, rim, fill);
    },
  },
  // flat graphic version of the same palette
  toon: {
    outline: true,
    vein: new THREE.Vector4(0.42, 0.3, 0.62, 0.35),
    lines: { color: '#ff5fa8', alpha: 0.45 },
    make(look) {
      const g = gradientMap(toonSteps(look.toonBands, look.toonShadow));
      return {
        brain: Object.assign(new THREE.MeshToonMaterial({ color: look.brain, gradientMap: g }), {
          userData: { outlineParameters: { thickness: look.outline / 1000, color: new THREE.Color(look.outlineColor).toArray() } },
        }),
        eye: new THREE.MeshToonMaterial({ color: '#fff4e2', gradientMap: g }),
        iris: new THREE.MeshToonMaterial({ color: '#e58f1c', gradientMap: g }),
        pupil: new THREE.MeshBasicMaterial({ color: '#1a0b12' }),
        tooth: new THREE.MeshToonMaterial({ color: '#fff3cc', gradientMap: g }),
        mouth: new THREE.MeshBasicMaterial({ color: '#2a0d22' }),
      };
    },
    lights(scene) {
      scene.add(new THREE.HemisphereLight('#ffffff', '#ff8fb0', 1.3));
      const d = new THREE.DirectionalLight('#fff1e0', 2.1); d.position.set(-0.6, 1, 0.9);
      scene.add(d);
    },
  },
};

// ---------- template (loaded once, cloned per Krang) ----------
async function buildTemplate(url) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const model = gltf.scene;
  model.updateMatrixWorld(true);

  let brain = null;
  const teeth = [], oldEyes = [];
  model.traverse((o) => {
    if (o.isSkinnedMesh) brain = o;
    else if (o.isMesh && /eye/i.test(o.name)) oldEyes.push(o);
    else if (o.isMesh && /^Cone/i.test(o.name)) teeth.push(o);
  });
  brain.name = 'brain';
  brain.frustumCulled = false;
  if (DEBUG.renorm) brain.geometry.computeVertexNormals();
  // The file is saved in the FBX "goal" pose (hands on face, torn mesh) -> back to bind pose.
  restoreBindPose(brain);
  model.updateMatrixWorld(true);
  const localToRef = brain.matrixWorld.clone();

  // arms become their own pieces; a ball socket at each shoulder hides the seam
  const { sockets } = DEBUG.nosplit ? { sockets: {} } : splitArms(brain);
  for (const [sd, so] of Object.entries(sockets)) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(so.radius * 1.15, 24, 16));
    ball.name = 'socket'; ball.userData.side = +sd;
    ball.position.copy(so.center);
    model.add(ball);
  }

  brain.computeBoundingBox();
  const box = brain.boundingBox.clone().applyMatrix4(brain.matrixWorld);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  // eyes: sit in the sculpted sockets (like the video), amber iris, heavy lids
  oldEyes.forEach((e) => e.removeFromParent());
  for (const E of EYES) {
    const r = EYE_R;
    const rig = new THREE.Group();
    rig.name = 'eyeRig_' + (E.side > 0 ? 'L' : 'R');
    rig.position.set(E.x, E.y, EYE_Z);
    const ball = new THREE.Group(); ball.name = 'ball';
    const white = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18)); white.name = 'eye';
    const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.6, 24, 14)); iris.name = 'iris';
    iris.scale.z = 0.35; iris.position.z = r * 0.83;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.28, 16, 10)); pupil.name = 'pupil';
    pupil.scale.z = 0.3; pupil.position.z = r * 0.99;
    ball.add(white, iris, pupil);
    const lidGeo = () => new THREE.SphereGeometry(r * 1.12, 28, 10, 0, TAU, 0, Math.PI / 2);
    const lid = new THREE.Mesh(lidGeo()); lid.name = 'lid'; lid.rotation.order = 'ZYX';
    const lower = new THREE.Mesh(lidGeo()); lower.name = 'lid'; lower.rotation.set(Math.PI + 0.35, 0, 0);
    rig.add(ball, lid, lower);
    model.add(rig);
  }

  // mouth: the sculpt has a recessed slot; a shader jaw drops the lower lip,
  // a dark interior fills the gap, and the cone teeth (moved in from the brow) line it.
  const M = MOUTH;
  const interiorGeo = new THREE.SphereGeometry(1, 28, 12);
  interiorGeo.translate(0, -1, 0);
  const interior = new THREE.Mesh(interiorGeo); interior.name = 'mouth';
  interior.position.set(M.x, M.yTop + 1, M.zBack + 8);
  interior.scale.set(M.halfW * 0.92, 6, 8);
  model.add(interior);
  const upper = new THREE.Group(); upper.name = 'upperTeeth';
  const lower = new THREE.Group(); lower.name = 'lowerTeeth';
  model.add(upper, lower);
  const tx = teeth.map((t) => t.getWorldPosition(new THREE.Vector3()).x);
  const txMid = (Math.min(...tx) + Math.max(...tx)) / 2;
  teeth.forEach((t, i) => {
    const s = t.getWorldScale(new THREE.Vector3());
    const geo = t.geometry.clone().applyMatrix4(new THREE.Matrix4().makeScale(s.x, s.y, s.z));
    geo.computeBoundingBox();
    const h = geo.boundingBox.max.y - geo.boundingBox.min.y;
    const x = M.x + (tx[i] - txMid) * 2.1;
    const up = new THREE.Mesh(geo); up.name = 'tooth';
    up.rotation.z = Math.PI; up.scale.setScalar(0.9);
    up.position.set(x, M.yTop - h * 0.45, M.zTeeth);
    upper.add(up);
    if (i % 2 === 0) {
      const lo = new THREE.Mesh(geo); lo.name = 'tooth';
      lo.scale.setScalar(0.85);
      lo.position.set(x + 4, h * 0.4, M.zTeeth - 2);
      lower.add(lo);
    }
    t.removeFromParent();
  });
  lower.position.y = M.yBot;

  const holder = new THREE.Group();
  model.position.copy(center).multiplyScalar(-1);
  holder.add(model);
  return { holder, unit: 1 / size.x, localToRef };
}

// ---------- rubber-hose arm ----------
// A fleshy tube rebuilt every frame along a cubic bezier:
//  - roots inside the body and leaves along the body's surface normal (blends into the shoulder)
//  - the hand end trails on a laggier spring, so moves whip through S-curves
//  - a travelling wave ripples along it, the same motion as the background focus lines
//  - lumpy radius + recomputed normals so it reads as flesh, not plastic
const HOSE_SEG = 28, HOSE_RAD = 12;
class HoseArm {
  constructor(seed = 0) {
    const n = (HOSE_SEG + 1) * (HOSE_RAD + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < HOSE_SEG; i++) for (let j = 0; j < HOSE_RAD; j++) {
      const a = i * (HOSE_RAD + 1) + j, b = a + HOSE_RAD + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);   // outward-facing winding
    }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g);
    this.mesh.name = 'hose';
    this.mesh.frustumCulled = false;
    this.hand = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14));
    this.hand.name = 'hand';
    this.seed = seed * 13.7 + 1.3;
    this.c2 = null; this.c2Vel = new THREE.Vector3();
    this.c1 = new THREE.Vector3(); this._p = new THREE.Vector3(); this._t = new THREE.Vector3();
    this._n = new THREE.Vector3(); this._b = new THREE.Vector3(); this._w = new THREE.Vector3();
  }
  set material(m) { this.mesh.material = m; this.hand.material = m; }
  set visible(v) { this.mesh.visible = v; this.hand.visible = false; }   // pointer tips: no ball hand
  reset() { this.c2 = null; this.c2Vel.set(0, 0, 0); }

  /**
   * sh: socket centre, out: unit outward normal of the body at the socket, tip: hand target,
   * pole: elbow hint (all in the parent's space). L0 rest length, r0 shoulder radius.
   */
  update(sh, out, tip, pole, L0, r0, dt, wave, t, breathe = 0) {
    // squash & stretch: rest length breathes with the beat, radius compensates (keeps volume)
    const Lb = L0 * (1 + 0.14 * breathe);
    r0 *= 1 / Math.sqrt(1 + 0.14 * breathe);
    L0 = Lb;
    const chord = tip.clone().sub(sh);
    let d = chord.length();
    if (d > L0 * 1.4) { chord.setLength(L0 * 1.4); tip = sh.clone().add(chord); d = L0 * 1.4; }   // less stringy
    const dir = chord.clone().divideScalar(d || 1);
    const bend = pole.clone().sub(sh);
    bend.addScaledVector(dir, -bend.dot(dir)).normalize();
    const slack = d < L0 ? Math.sqrt(L0 * L0 - d * d) * 0.5 : L0 * 0.05;   // squashed -> bows out

    // start buried in the body, then leave along the surface normal
    const p0 = sh.clone().addScaledVector(out, -r0 * 1.1);
    const c1 = this.c1.copy(sh).addScaledVector(out, L0 * 0.45).addScaledVector(bend, slack * 0.6);
    // the hand-side handle trails on its own under-damped spring -> S-curves and whip
    const c2Goal = tip.clone().addScaledVector(dir, -L0 * 0.35).addScaledVector(bend, slack * 0.6);
    if (!this.c2) this.c2 = c2Goal.clone();
    const k = 9;
    this.c2Vel.addScaledVector(c2Goal.sub(this.c2), k * k * dt).multiplyScalar(Math.exp(-k * 0.55 * dt));
    this.c2.addScaledVector(this.c2Vel, dt);
    const c2 = this.c2;

    const thin = 1 / Math.sqrt(Math.max(0.6, d / L0));                      // stretch thins it
    const pos = this.mesh.geometry.attributes.position.array;
    const ref = Math.abs(dir.z) > 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
    let v = 0, rTip = r0;
    for (let i = 0; i <= HOSE_SEG; i++) {
      const u = i / HOSE_SEG, iu = 1 - u;
      const b0 = iu * iu * iu, b1 = 3 * iu * iu * u, b2 = 3 * iu * u * u, b3 = u * u * u;
      const P = this._p.set(0, 0, 0).addScaledVector(p0, b0).addScaledVector(c1, b1).addScaledVector(c2, b2).addScaledVector(tip, b3);
      const T = this._t.set(0, 0, 0)
        .addScaledVector(c1.clone().sub(p0), 3 * iu * iu)
        .addScaledVector(c2.clone().sub(c1), 6 * iu * u)
        .addScaledVector(tip.clone().sub(c2), 3 * u * u).normalize();
      const N = this._n.crossVectors(T, ref).normalize();
      const B = this._b.crossVectors(T, N);
      // travelling wave, like the background lines: zero at the root, strongest mid-arm
      const env = Math.sin(Math.PI * u);   // still at the root, zero at the tip so the point stays on target
      // one clean wave flowing shoulder -> tip (kin to the background lines, not a copy)
      const w = Math.sin(u * 7.5 - t * 3.4 + this.seed) * env * L0 * 0.16 * wave;
      P.addScaledVector(N, w);
      // fat shoulder flaring into the body, tapering to a slim wrist
      // taper, a little knuckle, then a sharp pointer tip
      const taper = lerp(1, 0.45, Math.pow(u, 0.8)) * (1 + 0.3 * Math.exp(-(((u - 0.8) / 0.06) ** 2))) * (1 - 0.94 * THREE.MathUtils.smoothstep(u, 0.82, 1));
      const flare = 1 + 0.55 * Math.exp(-u * 9);
      const r = r0 * taper * flare * thin;
      if (i === HOSE_SEG) rTip = r;
      for (let j = 0; j <= HOSE_RAD; j++) {
        const th = (j / HOSE_RAD) * TAU, cx = Math.cos(th), cy = Math.sin(th);
        // lumps: fleshy bumps that slide slowly along the arm
        const lump = 1 + 0.11 * Math.sin(u * 23 + th * 3 + this.seed + t * 0.6) * Math.sin(u * 11 - th * 2 + this.seed * 3);
        const rr = r * (j === HOSE_RAD ? 1 + 0.11 * Math.sin(u * 23 + this.seed + t * 0.6) * Math.sin(u * 11 + this.seed * 3) : lump);
        const nx = N.x * cx + B.x * cy, ny = N.y * cx + B.y * cy, nz = N.z * cx + B.z * cy;
        pos[v] = P.x + nx * rr; pos[v + 1] = P.y + ny * rr; pos[v + 2] = P.z + nz * rr;
        v += 3;
      }
    }
    const geo = this.mesh.geometry;
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    // weld the normal seam where the ring wraps around
    const nor = geo.attributes.normal.array;
    for (let i = 0; i <= HOSE_SEG; i++) {
      const a = i * (HOSE_RAD + 1) * 3, b = a + HOSE_RAD * 3;
      for (let q = 0; q < 3; q++) { const m = (nor[a + q] + nor[b + q]) * 0.5; nor[a + q] = nor[b + q] = m; }
    }
    geo.attributes.normal.needsUpdate = true;
    this.hand.position.copy(tip);
    this.hand.scale.setScalar(Math.max(rTip * 1.9, r0 * 0.75));
  }
}

// ---------- one Krang ----------
class Krang {
  constructor(template, mats, style, index) {
    this.root = new THREE.Group();
    this.bob = new THREE.Group();
    this.root.add(this.bob);
    this.model = skeletonClone(template.holder);
    this.unit = template.unit;
    this.bob.add(this.model);
    this.rand = mulberry(index * 9973 + 17);
    this.phase = this.rand() * 100;
    this.beatOffset = (this.rand() - 0.5) * 0.12;   // tiny human looseness, still on the beat
    this.angerThreshold = this.rand() * 0.55;
    this.blinkT = this.rand() * 4;
    this.saccadeT = 0;
    this.idleLook = new THREE.Vector3();

    const g = (n) => this.model.getObjectByName(n);
    this.brain = g('brain');
    this.arms = Object.values(CHAINS).map((c) => ({
      side: c.side,
      bones: c.bones.map(g), tip: g(c.tip),
      rest: c.bones.map((n) => g(n).quaternion.clone()),
      restPos: g(c.bones[0]).position.clone(),
      cur: c.bones.map((n) => g(n).quaternion.clone()),
      pos: null, vel: new THREE.Vector3(),
    }));
    this.eyes = ['L', 'R'].map((s) => {
      const rig = g('eyeRig_' + s);
      return { side: s === 'L' ? 1 : -1, ball: rig.getObjectByName('ball'), lid: rig.children[1], look: new THREE.Vector3() };
    });
    this.mouth = g('mouth');
    this.lower = g('lowerTeeth');
    // anchor each arm's base to its shoulder socket (the bone pivot sits above the seam)
    this.model.updateMatrixWorld(true);
    this.model.traverse((o) => {
      if (o.name !== 'socket') return;
      const a = this.arms.find((x) => x.side === o.userData.side);
      if (a) { a.socket = o; a.socketLocal = a.bones[0].worldToLocal(o.getWorldPosition(new THREE.Vector3())); }
    });
    this.state = { mad: 0, happy: 0, rude: 0, love: 0, sleep: 0, mouth: 0.2, open: 0.5, pupil: 1, energy: 1 };
    // rubber-hose arms (default) live in the root's space; the skinned mesh arms stay as an option
    this.meshArms = this.model.getObjectByName('arms');
    for (const a of this.arms) { a.hose = new HoseArm(index * 2 + (a.side > 0 ? 1 : 0)); this.root.add(a.hose.mesh, a.hose.hand); }
    this.armStyle = 'hose';
    this.uniforms = {
      uOpen: { value: 0 },
      uLocalToRef: { value: template.localToRef },
      uRefToLocal: { value: new THREE.Matrix3().setFromMatrix4(template.localToRef.clone().invert()) },
      uMouth: { value: new THREE.Vector4(MOUTH.x, MOUTH.yMid, 0, MOUTH.halfW) },
      uJaw: { value: new THREE.Vector2(MOUTH.zBack, MOUTH.jaw) },
      uVein: { value: new THREE.Vector4() },
    };
    this.setMaterials(mats, style);
    this.setArmStyle('hose');
  }

  setMaterials(m, style) {
    this.uniforms.uVein.value.copy(style.vein);
    this.brainMat = m.brain.clone();
    this.brainMat.side = THREE.DoubleSide;
    patchBrain(this.brainMat, this.uniforms);
    this.lidMat = m.brain.clone(); this.lidMat.side = THREE.DoubleSide;
    this.irisMat = m.iris.clone(); this.irisBase = m.iris.color.clone();
    this.brain.material = this.brainMat;
    const arms = this.model.getObjectByName('arms'); if (arms) arms.material = this.brainMat;
    // arms share the brain's skin (veins included) so they read as one body; jaw disabled for them
    this.hoseMat = m.brain.clone(); this.hoseMat.side = THREE.DoubleSide;
    patchBrain(this.hoseMat, { ...this.uniforms, uOpen: { value: 0 } });
    for (const a of this.arms) if (a.hose) a.hose.material = this.hoseMat;
    this.model.traverse((o) => {
      if (!o.isMesh || o === this.brain) return;
      if (o.name === 'arms') return;
      if (o.name === 'lid' || o.name === 'socket') o.material = this.lidMat;
      else if (o.name === 'iris') o.material = this.irisMat;
      else if (m[o.name]) o.material = m[o.name];
    });
    m.mouth.userData.outlineParameters = { visible: false };
    m.pupil.userData.outlineParameters = { visible: false };
    m.iris.userData.outlineParameters = { visible: false };
    m.tooth.userData.outlineParameters = { thickness: 0.0015 };
  }

  setArmStyle(style) {
    this.armStyle = style;
    const hose = style === 'hose';
    if (this.meshArms) this.meshArms.visible = !hose;
    for (const a of this.arms) { a.hose.visible = hose; a.hose.reset(); }
  }

  place(x, y, z, cell, packing) {
    this.packing = packing;
    this.root.position.set(x, y, z);
    this.cell = cell;
    this.model.scale.setScalar(cell * this.packing * this.unit);
    this.arms.forEach((a) => (a.pos = null));
  }

  update(t, dt, ctx) {
    const c = this.cell, S = this.state;
    const me = this.root.position;
    const tt = t + this.phase;
    const b = ctx.beat + this.beatOffset;          // beat clock (1.0 = one beat)

    // ---- mood ----
    const att = ctx.attention ? nearest(ctx.attention, me) : null;
    const madGoal = att ? smooth(this.angerThreshold, this.angerThreshold + 0.25, ctx.anger) : 0;
    S.mad = damp(S.mad, madGoal, 6, dt);
    S.happy = damp(S.happy, att ? 1 - madGoal : 0, 5, dt);
    S.rude = damp(S.rude, ctx.rude ? 1 : 0, 4, dt);
    S.love = damp(S.love, ctx.love && att ? 1 : 0, 3, dt);
    S.sleep = damp(S.sleep, ctx.sleepy ? 1 : 0, 0.8, dt);
    // surprise ripples outward from a click
    let sur = 0;
    if (ctx.click) {
      const local = t - ctx.click.t - Math.hypot(me.x - ctx.click.x, me.y - ctx.click.y) / 1400;
      if (local > 0 && local < 2) sur = local < 0.08 ? local / 0.08 : Math.exp(-(local - 0.08) * 2.4);
    }
    if (this.held) sur = Math.max(sur, 0.75);   // anchor mode: picked up -> "whoa", arms fling up
    const awake = 1 - S.rude;
    const mad = S.mad * awake, happy = S.happy * awake, rude = S.rude, love = S.love * awake, sleep = S.sleep * awake * (1 - sur);
    const grooving = !att && ctx.cursorIdle;          // nobody around: enjoying his mood
    S.energy = damp(S.energy, (grooving ? 1 : att ? lerp(1.35, 0.35, mad) : 0.6) * (1 + love * 0.6) * (1 - sleep * 0.85), 3, dt);
    const E = S.energy;

    // ---- body: bounce on the beat, side-to-side over two beats (the mech's weight shift) ----
    const cursor = ctx.cursor;
    const focus = att ? (mad > 0.5 ? cursor : att) : cursor;
    const dx = clamp((focus.x - me.x) / (c * 4), -1, 1), dy = clamp((focus.y - me.y) / (c * 4), -1, 1);
    const look = grooving ? 0 : 1;
    const shake = Math.sin(TAU * b) * 0.25 * mad;    // "no no no" on the beat
    // rude: turn the face away from what it's pointing at, chin up
    this.bob.rotation.y = damp(this.bob.rotation.y, lerp(Math.sin(Math.PI * b * 0.5) * 0.14 * E + dx * 0.4 * look + shake, -Math.sign(dx || 1) * 0.22, rude), 7, dt);
    this.bob.rotation.x = damp(this.bob.rotation.x, -dy * 0.28 * look * (1 - sleep) + Math.cos(TAU * b) * 0.05 * E + sleep * (0.18 + 0.08 * Math.sin(tt * 0.7)) - sur * 0.15, 9, dt);
    const toward = att ? (att.x > me.x ? 1 : -1) : 0;   // mad: lean in toward the thing
    this.bob.rotation.z = damp(this.bob.rotation.z, Math.sin(Math.PI * b) * 0.1 * E - toward * 0.18 * mad, 9, dt);
    const pop = this.sickAt != null ? Math.max(0, 1 - (t - this.sickAt) / 0.35) : 0;
    this.bob.position.y = (Math.abs(Math.sin(Math.PI * b)) - 0.6) * c * 0.05 * E + sur * c * 0.16 + Math.sin(pop * Math.PI) * c * 0.08;
    this.bob.position.x = Math.sin(Math.PI * b) * c * 0.025 * E;
    this.root.updateMatrixWorld(true);

    // ---- arms ----
    const pointArm = att ? (att.x > me.x ? 1 : -1) : 0;
    for (const a of this.arms) {
      a.bones.forEach((bn, i) => bn.quaternion.copy(a.rest[i]));
      a.bones[0].position.copy(a.restPos);
      a.bones[0].updateMatrixWorld(true);
      const hoseMode = this.armStyle === 'hose' && a.socket;
      const sh = hoseMode ? a.socket.getWorldPosition(new THREE.Vector3()) : a.bones[0].getWorldPosition(new THREE.Vector3());
      // groove pose: stubs out to the side, forearms swinging up/down in alternation
      const swing = Math.sin(Math.PI * b + (a.side > 0 ? 0 : Math.PI));
      const groove = _v3.set(a.side * c * 0.36, c * (0.04 + 0.28 * swing), c * 0.28);
      const goal = new THREE.Vector3();
      const cross = clamp(((pointArm || Math.sign(cursor.x - me.x)) * -a.side + 1) / 2, 0, 1);
      const zf = me.z + c * (0.9 + 1.6 * cross);     // reach in front of the body when crossing it

      if (!att) {
        if (grooving) goal.copy(sh).add(groove);
        else goal.set(cursor.x, cursor.y, zf).addScaledVector(groove, 0.12);
      } else {
        // short choppy points at the thing: snap out on the beat, ease back; arms alternate.
        // mad = double time and harder ("over THERE! over THERE!")
        const rate = 1 + mad + love;
        const ph = b * rate + (a.side > 0 ? 0 : 0.5);
        const f = ph - Math.floor(ph);
        const env = f < 0.08 ? f / 0.08 : Math.exp(-(f - 0.08) * (5 + 4 * mad));
        const reach = lerp(0.35, 1, env) * c * (0.75 + 0.25 * mad);
        const dir = _v1.copy(att).sub(sh); dir.z = 0; dir.normalize();
        goal.copy(sh).addScaledVector(dir, reach);
        goal.z = me.z + c * 0.8;                                    // the thing floats in front of the Krangs
        goal.addScaledVector(groove, 0.25 * (1 - env) * (1 - mad)); // relax back into the groove between points
      }
      if (sleep > 0.5) goal.copy(sh).add(_v1.set(a.side * c * 0.15, -c * 0.45, c * 0.2));   // droop
      if (sur > 0.3) goal.copy(sh).add(_v1.set(a.side * c * 0.3, c * 0.6, c * 0.45));       // fling up
      if (rude > 0.5) {
        if (a.side > 0) {
          // pumping fist in front of the body, double time
          goal.set(me.x + c * 0.05, me.y - c * 0.22 + Math.sin(TAU * b * 2) * c * 0.14, me.z + c * 1.4);
        } else {
          // dismissive flick outward every two beats ("ugh, whatever")
          const ph = b * 0.5, f = ph - Math.floor(ph);
          const flick = f < 0.1 ? f / 0.1 : Math.exp(-(f - 0.1) * 6);
          goal.copy(sh).add(_v1.set(a.side * c * (0.35 + 0.35 * flick), c * (0.1 + 0.3 * flick), c * 0.3));
        }
      }
      _v1.copy(goal).sub(sh);
      if (_v1.length() < c * 0.3) goal.copy(sh).add(_v1.setLength(c * 0.3));

      // slightly under-damped spring on the target: weight + a little overshoot
      if (!a.pos) a.pos = goal.clone();
      const k = rude > 0.5 ? 30 : att ? 22 : 13;   // snappier spring when pointing / gesturing
      _v1.copy(goal).sub(a.pos).multiplyScalar(k * k * dt);
      a.vel.add(_v1).multiplyScalar(Math.exp(-k * 1.25 * dt));
      a.pos.addScaledVector(a.vel, dt);

      // pole: out to the side, a little down and back (same spot as the FBX rig's pole)
      const pole = _v2.copy(sh).add(_v1.set(a.side * c, -c * 0.25, -c * 0.35));
      if (hoseMode) {
        const L0 = c * 0.42, r0 = a.socket.geometry.parameters.radius * a.socket.getWorldScale(_v1).x * 1.15;
        const breathe = Math.sin(TAU * b + (a.side > 0 ? 0 : Math.PI));   // arms alternate squash / stretch on the beat
        const body = this.bob.getWorldPosition(new THREE.Vector3());
        const out = sh.clone().sub(body); out.z *= 0.3; out.normalize();     // mostly sideways off the brain
        a.hose.update(sh.clone().sub(me), out, a.pos.clone().sub(me), pole.clone().sub(me), L0, r0, dt, grooving ? 1 : 0.6, tt, breathe);
        continue;
      }
      if (!DEBUG.noik) solveChain(a, a.pos, pole.clone());
      // follow-through: each joint eases toward the solve, tips last (floppy wrist)
      a.bones.forEach((bn, i) => {
        a.cur[i].slerp(bn.quaternion, 1 - Math.exp(-FOLLOW_RATES[i] * (att ? 1.8 : 1) * dt));
        bn.quaternion.copy(a.cur[i]);
      });
      a.bones[0].updateMatrixWorld(true);
      if (a.socket) {   // keep the arm's base seated in its socket
        const want = a.socket.getWorldPosition(new THREE.Vector3());
        const have = a.bones[0].localToWorld(a.socketLocal.clone());
        const bw = a.bones[0].getWorldPosition(new THREE.Vector3()).add(want.sub(have));
        a.bones[0].position.copy(a.bones[0].parent.worldToLocal(bw));
        a.bones[0].updateMatrixWorld(true);
      }
    }

    // ---- eyes: heavy, blissed lids by default ----
    this.saccadeT -= dt;
    if (this.saccadeT < 0) {
      this.saccadeT = 1.2 + this.rand() * 2.5;
      this.idleLook.set(me.x + (this.rand() - 0.5) * c * 5, me.y + (this.rand() - 0.4) * c * 3, 0);
    }
    // rude: eyes rolled up and away
    const lookAt = rude > 0.5 ? _v3.set(me.x - Math.sign(dx || 1) * c * 3, me.y + c * 2.5, 0) : grooving ? this.idleLook : focus;
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkT = 2.5 + this.rand() * 4; S.blinkStart = t; }
    const bk = S.blinkStart != null ? clamp(1 - Math.abs((t - S.blinkStart) / 0.13 - 1), 0, 1) : 0;
    const lidGoal = grooving ? 0.38 + 0.08 * Math.sin(Math.PI * b * 0.25) : 0.55;
    let openGoal = lerp(lerp(lerp(lerp(lidGoal, 0.85, happy), 0.95, love), 0.42, mad), 0.36, rude);
    openGoal = lerp(lerp(openGoal, 0.06, sleep), 1.2, sur);
    S.open = damp(S.open, openGoal, sur > 0.1 ? 25 : 6, dt);
    S.pupil = damp(S.pupil, (1 + happy * 0.25 + love * 0.5 - mad * 0.3) * (1 - sur * 0.4), 8, dt);
    for (const e of this.eyes) {
      e.look.lerp(_v1.set(lookAt.x, lookAt.y, me.z + c * 2.5), 1 - Math.exp(-10 * dt));
      e.ball.lookAt(e.look);
      e.ball.children[2].scale.set(S.pupil, S.pupil, 0.3);
      const open = S.open * (1 - bk);
      // lid edge sits at elevation -rotation.x above the eye's centre line
      e.lid.rotation.x = lerp(0.5, -0.95, open);
      e.lid.rotation.z = e.side * -0.45 * mad + e.side * 0.12 * happy + e.side * 0.25 * rude;
    }

    // ---- mouth: lazy slack grin that breathes with the beat ----
    const hum = Math.max(0, Math.sin(tt * 2.3) * Math.sin(tt * 0.9 + 1)) * 0.3;
    let mGoal = 0.2 + 0.12 * Math.abs(Math.sin(Math.PI * b)) * E + hum;
    mGoal = lerp(mGoal, 0.7 + 0.25 * Math.abs(Math.sin(Math.PI * b)), happy);
    mGoal = lerp(mGoal, 0.04 + 0.06 * Math.abs(Math.sin(tt * 30)), mad);
    mGoal = lerp(mGoal, 0.14, rude);   // tight 'yuck' grimace
    mGoal = lerp(mGoal, 0.85 + 0.15 * Math.abs(Math.sin(Math.PI * b * 2)), love);   // giddy
    mGoal = lerp(mGoal, 0.45, sleep);  // slack
    mGoal = lerp(mGoal, 1.05, sur);    // the O of surprise
    S.mouth = damp(S.mouth, mGoal, 12, dt);
    const open = clamp(S.mouth, 0, 1.2);
    this.uniforms.uOpen.value = open;
    this.mouth.scale.set(MOUTH.halfW * 0.92, (MOUTH.yTop + 1 - (MOUTH.yBot - open * MOUTH.jaw)) / 2, 8);
    this.lower.position.y = MOUTH.yBot - open * MOUTH.jaw;

    // ---- tint ----
    // infection: muted (greyscale) until this Krang catches the colour
    this.colorAmt = damp(this.colorAmt ?? 1, ctx.infectOn ? (this.sick ? 1 : 0) : 1, this.sick ? 10 : 1.6, dt);
    const ca = this.colorAmt, bc = ctx.brainColor, lum = bc.r * 0.3 + bc.g * 0.59 + bc.b * 0.11;
    this.brainMat.color.setRGB(lum, lum, lum).lerp(bc, ca)
      .lerp(MAD, mad * 0.6 * ca).lerp(YUCK, rude * 0.4 * ca).lerp(BLUSH, love * 0.35 * ca);
    this.lidMat.color.copy(this.brainMat.color);
    const il = this.irisBase.r * 0.3 + this.irisBase.g * 0.59 + this.irisBase.b * 0.11;
    this.irisMat.color.setRGB(il, il, il).lerp(this.irisBase, ca);
    if (this.hoseMat) this.hoseMat.color.copy(this.brainMat.color);
  }
}

function nearest(list, p) {
  let best = null, bd = Infinity;
  for (const a of list) { const d = (a.x - p.x) ** 2 + (a.y - p.y) ** 2; if (d < bd) { bd = d; best = a; } }
  return best;
}

function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- the field ----------
export async function createKrangField({
  container = document.body,
  modelUrl = new URL('./models/krang_hi.glb', import.meta.url).href,
  cell = 200,
  style = 'video',
  bpm = 112,
  attentionSelector = '[data-attention], .attentionThing',
  nearPx = 110,
  maxKrangs = 120,
  lines = true,     // background focus lines converging on the attention thing
  arms = 'hose',    // 'hose' (smooth rubber-hose tubes) or 'mesh' (the original skinned arms)
  look: lookIn = {}, // see DEFAULT_LOOK
  packing = 0.85,   // Krang width as a fraction of the grid cell (0.6 airy .. 0.95 crammed)
  // Free placement instead of the grid: a CSS selector or () => Element[]. One Krang per element,
  // centred on it and as wide as it, re-read every frame (move the elements, the Krangs follow).
  // Per element: data-krang-held = "picked up" pose, data-krang-z = stacking (higher = in front).
  anchors = null,
} = {}) {
  let showLines = lines;
  const look = { ...DEFAULT_LOOK, ...lookIn };
  const brainColor = new THREE.Color(look.brain);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  Object.assign(canvas.style, { position: container === document.body ? 'fixed' : 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: container === document.body ? '0' : '-1' });
  if (container !== document.body) {
    // own stacking context: the canvas paints above the container's background but below its content
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    container.style.isolation = 'isolate';
  }
  container.prepend(canvas);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 10000);
  camera.position.z = 5000;
  const outline = new OutlineEffect(renderer, { defaultThickness: 0.0032, defaultColor: [0.1, 0.03, 0.12] });
  const template = await buildTemplate(modelUrl);

  let scene, mats, styleName;
  let krangs = [];
  const cursor = new THREE.Vector3(), lastMove = { t: -1e9 };
  let anger = 0, attentionEls = [], forcedAttention = null, rude = false, armStyle = arms;
  let click = null, loveT = 0, mood = '';
  let W = 1, H = 1, rect = { left: 0, top: 0 };

  const flow = makeFlowLines();
  const flowTarget = new THREE.Vector2(), flowGoal = new THREE.Vector2();
  let flowStrength = 0;
  function buildScene(name) {
    styleName = name;
    scene = new THREE.Scene();
    STYLES[name].lights(scene, renderer);
    if (showLines) {
      const fu = flow.material.uniforms;
      fu.uColor.value.set(look.lineColor || STYLES[name].lines.color);
      fu.uAlpha.value = look.lineAlpha ?? STYLES[name].lines.alpha;
      fu.uCount.value = look.lineCount; fu.uWiggle.value = look.lineWiggle; fu.uWidth.value = look.lineWidth;
      scene.add(flow);
    }
    mats = STYLES[name].make(look);
    brainColor.set(look.brain);
    krangs.forEach((k) => { k.setMaterials(mats, STYLES[name]); scene.add(k.root); });
  }

  function layout() {
    const r = container === document.body ? { width: innerWidth, height: innerHeight, left: 0, top: 0 } : container.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height; rect = r;
    renderer.setSize(W, H, false);
    flow.scale.set(W, H, 1); flow.position.set(0, 0, -4000);
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 });
    camera.updateProjectionMatrix();
    if (anchors) { syncAnchors(0); return; }
    // always fill the whole canvas: if the grid would need more than maxKrangs, grow the cell
    // until it fits (never truncate rows, which used to leave the bottom of the screen empty)
    const rowFrac = lerp(0.8, 0.62, (packing - 0.6) / 0.35);   // tighter packing squeezes rows too
    let cl = cell, cols, rows;
    for (let guard = 0; guard < 40; guard++) {
      cols = Math.ceil(W / cl) + 1; rows = Math.ceil(H / (cl * rowFrac)) + 1;
      if (cols * rows <= maxKrangs) break;
      cl *= 1.06;
    }
    const rowH = cl * rowFrac;
    const spots = [];
    for (let r2 = 0; r2 < rows; r2++)
      for (let c2 = 0; c2 < cols; c2++)   // lower rows sit in front
        spots.push([(c2 - (cols - 1) / 2) * cl + (r2 % 2 ? cl / 2 : 0) - cl / 4, ((rows - 1) / 2 - r2) * rowH, r2 * cl * 0.7]);
    while (krangs.length < spots.length) { const k = new Krang(template, mats, STYLES[styleName], krangs.length); k.setArmStyle(armStyle); krangs.push(k); scene.add(k.root); }
    while (krangs.length > spots.length) scene.remove(krangs.pop().root);
    krangs.forEach((k, i) => k.place(spots[i][0], spots[i][1], spots[i][2], cl, packing));
    // infection neighbours: everyone within ~1.4 cells
    for (const k of krangs) {
      k.neighbors = krangs.filter((o) => o !== k && Math.hypot(o.root.position.x - k.root.position.x, o.root.position.y - k.root.position.y) < cl * 1.4);
    }
  }

  /** Anchor mode: one Krang per element, following it around; tilts with sideways speed. */
  function syncAnchors(dt) {
    const els = typeof anchors === 'function' ? anchors() : [...document.querySelectorAll(anchors)];
    while (krangs.length < els.length) { const k = new Krang(template, mats, STYLES[styleName], krangs.length); k.setArmStyle(armStyle); krangs.push(k); scene.add(k.root); }
    while (krangs.length > els.length) scene.remove(krangs.pop().root);
    els.forEach((el, i) => {
      const k = krangs[i], r = el.getBoundingClientRect();
      const p = toWorld(r.left + r.width / 2, r.top + r.height / 2, _v1);
      const z = (+el.dataset.krangZ || i) * 300;
      if (k.cell !== r.width) k.place(p.x, p.y, z, r.width, 1);
      const vx = dt > 0 ? (p.x - k.root.position.x) / dt : 0;
      k.root.position.set(p.x, p.y, z);
      if (dt > 0) k.model.rotation.z = damp(k.model.rotation.z, clamp(-vx * 0.0005, -0.45, 0.45), 7, dt);
      k.held = el.hasAttribute('data-krang-held');
    });
    for (const k of krangs) {
      k.neighbors = krangs.filter((o) => o !== k && Math.hypot(o.root.position.x - k.root.position.x, o.root.position.y - k.root.position.y) < k.cell * 1.4);
    }
  }

  const isBody = container === document.body;
  const toWorld = (x, y, out = new THREE.Vector3()) => out.set(x - rect.left - W / 2, H / 2 - (y - rect.top), 0);
  /** Embedded: the container moves when the page scrolls, so re-read its box every frame. */
  function trackContainer() {
    if (isBody) return;
    const r = container.getBoundingClientRect();
    if (Math.abs(r.width - W) > 0.5 || Math.abs(r.height - H) > 0.5) layout();
    rect = r;
    if (lastMove.x != null) toWorld(lastMove.x, lastMove.y, cursor);   // same pointer, new page position
  }

  function onMove(e) {
    const p = e.touches ? e.touches[0] : e;
    toWorld(p.clientX, p.clientY, cursor);
    lastMove.t = performance.now();
    lastMove.x = p.clientX; lastMove.y = p.clientY;
  }
  addEventListener('pointermove', onMove, { passive: true });
  const onDown = (e) => { onMove(e); click = { cx: e.clientX, cy: e.clientY, t: clock.elapsedTime }; clickInfect = true; };
  addEventListener('pointerdown', onDown, { passive: true });
  addEventListener('touchmove', onMove, { passive: true });
  addEventListener('resize', layout);
  const resizeObs = isBody ? null : new ResizeObserver(() => layout());
  resizeObs?.observe(container);

  // Only animate while visible: scrolled out of view or tab hidden = fully paused (no GPU/CPU)
  let inView = true, frames = 0;
  const io = isBody ? null : new IntersectionObserver(([e]) => { inView = e.isIntersecting; updateRunning(); }, { rootMargin: '100px' });
  io?.observe(container);
  const onVis = () => updateRunning();
  document.addEventListener('visibilitychange', onVis);

  let scanT = 0;
  let lastRects = [];
  const clearPx = () => (lastRects[0] ? Math.hypot(lastRects[0].width, lastRects[0].height) * 0.55 : 120);
  function scanAttention(dt) {
    scanT -= dt;
    if (scanT <= 0) { scanT = 0.25; attentionEls = forcedAttention ? [forcedAttention] : [...document.querySelectorAll(attentionSelector)]; }
    const pts = [], rects = [];
    for (const el of attentionEls) {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      pts.push(toWorld(r.left + r.width / 2, r.top + r.height / 2));
      rects.push(r);
    }
    let far = Infinity;   // cursor distance (px) to the nearest attention thing
    for (const r of rects) {
      const ddx = Math.max(r.left - lastMove.x, 0, lastMove.x - r.right);
      const ddy = Math.max(r.top - lastMove.y, 0, lastMove.y - r.bottom);
      far = Math.min(far, Math.hypot(ddx, ddy));
    }
    if (lastMove.x == null) far = 0;
    lastRects = rects;
    return { pts: pts.length ? pts : null, far };
  }

  // ---- infection: colour chain-reacts Krang to Krang ----
  let clickInfect = false;
  function catchIt(k, t) {
    if (k.sick || (k.immuneUntil && t < k.immuneUntil)) return;
    k.sick = true; k.sickAt = t; k.pending = null;
    k.holdFor = look.infectHold * (0.7 + Math.random() * 0.6);
    for (const n of k.neighbors || []) {
      if (n.sick || n.pending != null || (n.immuneUntil && t < n.immuneUntil)) continue;
      if (Math.random() < look.infectSpread) n.pending = t + 0.12 + Math.random() * 0.14;
    }
  }
  function stepInfection(t, idle) {
    const r = krangs[0] ? krangs[0].cell * 0.45 : 60;
    for (const k of krangs) {
      // the cursor touching a Krang (only while it's actually moving), or a click near one, infects it
      const near = Math.hypot(k.root.position.x - cursor.x, k.root.position.y - cursor.y) < r;
      if (near && (!idle || clickInfect)) catchIt(k, t);
      if (k.pending != null && t >= k.pending) { k.pending = null; catchIt(k, t); }
      if (k.sick && look.infectRecover === 'fade' && t - k.sickAt > k.holdFor) { k.sick = false; k.immuneUntil = t + 2.5; }
    }
    clickInfect = false;
  }

  buildScene(style);
  if (DEBUG.debug) window.__kf = { get krangs() { return krangs; }, get scene() { return scene; }, camera, template, solveChain, THREE };
  layout();

  const clock = new THREE.Clock();
  let raf = 0, beat = 0, running = false, lineClock = 0;
  function updateRunning() {
    const should = inView && !document.hidden;
    if (should && !running) { running = true; clock.getDelta(); raf = requestAnimationFrame(frame); }
    else if (!should && running) { running = false; cancelAnimationFrame(raf); }
  }
  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    frames++;
    trackContainer();
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (anchors) syncAnchors(dt);
    beat += dt * bpm / 60;
    const { pts, far } = scanAttention(dt);
    const idleCursor = performance.now() - lastMove.t > 2500;
    const straying = pts && far > nearPx && !idleCursor;   // an idle cursor isn't looking away
    anger = clamp(anger + (straying ? dt * 0.7 : -dt * 1.6), 0, 1.2);
    if (DEBUG.anger) anger = +DEBUG.anger;
    const idleFor = (performance.now() - lastMove.t) / 1000;
    loveT = pts && far === 0 && !idleCursor ? loveT + dt : 0;            // hovering on the thing
    const love = loveT > 1.0, sleepy = idleFor > 12 && lastMove.t > 0;
    const clickW = click && t - click.t < 3 ? { ...toWorld(click.cx, click.cy), t: click.t } : null;
    const ctx = { cursor, attention: pts, anger, beat, cursorIdle: idleCursor, rude, love, sleepy, click: clickW, brainColor };
    mood = rude ? '🤢 ugh' : clickW && t - clickW.t < 1.2 ? '😲 whoa' : love ? '😍 love' : pts && anger > 0.4 ? '😠 over THERE'
      : sleepy ? '😴 sleepy' : pts ? '🙂 happy' : idleCursor ? '🎶 grooving' : '👉 pointing';
    // focus lines converge on the attention thing, else on the cursor (fading out when idle)
    if (pts) { flowGoal.set(pts[0].x, pts[0].y); flow.material.uniforms.uClear.value = clearPx(); }
    else { flowGoal.set(cursor.x, cursor.y); flow.material.uniforms.uClear.value = 60; }
    flowTarget.lerp(flowGoal, 1 - Math.exp(-8 * dt));
    flowStrength = damp(flowStrength, pts ? 1 + 0.4 * clamp(anger, 0, 1) : idleCursor ? 0.25 : 0.7, 3, dt);
    const fu = flow.material.uniforms;
    fu.uTarget.value.copy(flowTarget); lineClock += dt * look.lineSpeed * (1 + clamp(anger, 0, 1)); fu.uTime.value = lineClock; fu.uBeat.value = beat; fu.uStrength.value = flowStrength;
    if (look.infect) stepInfection(t, idleCursor);
    ctx.infectOn = look.infect;
    for (const k of krangs) k.update(t, dt, ctx);
    if (STYLES[styleName].outline) outline.render(scene, camera); else renderer.render(scene, camera);
  }
  updateRunning();

  return {
    get style() { return styleName; },
    get anger() { return anger; },
    get count() { return krangs.length; },
    get bpm() { return bpm; },
    /** false while scrolled out of view or the tab is hidden */
    get running() { return running; },
    get frames() { return frames; },
    setStyle(name) { if (STYLES[name] && name !== styleName) buildScene(name); },
    setCell(px) { cell = px; layout(); },
    setPacking(v) { packing = v; layout(); },
    /** Rude mode: pumping fist, dismissive flick, yuck face (the 'you removed the watermark' animation). */
    setRude(on) { rude = !!on; },
    /** Current mood as emoji + word, e.g. '😍 love'. */
    get mood() { return mood; },
    /** 'hose' (rubber-hose tubes) or 'mesh' (original skinned arms) */
    setArms(style) { armStyle = style; krangs.forEach((k) => k.setArmStyle(style)); },
    /** Current look settings (a copy). */
    /** Start an outbreak at the Krang nearest this page point (clientX/Y), or everywhere if omitted. */
    infect(x, y) {
      if (x == null) { krangs.forEach((k) => catchIt(k, clock.elapsedTime)); return; }
      const p = toWorld(x, y); let best = null, bd = Infinity;
      for (const k of krangs) { const d = Math.hypot(k.root.position.x - p.x, k.root.position.y - p.y); if (d < bd) { bd = d; best = k; } }
      if (best) catchIt(best, clock.elapsedTime);
    },
    get look() { return { ...look }; },
    /** Change any DEFAULT_LOOK settings live, e.g. setLook({ brain: '#9f7fe0', lineCount: 20 }). */
    setLook(partial) { Object.assign(look, partial); buildScene(styleName); },
    setLines(on) { showLines = on; if (on) scene.add(flow); else scene.remove(flow); },
    setBpm(v) { bpm = v; },
    /** Line the groove up with music: call on a known downbeat. */
    syncBeat() { beat = Math.round(beat); },
    /** Force a specific element as the attention thing (null = back to selector scan). */
    setAttention(el) { forcedAttention = el || null; scanT = 0; },
    dispose() {
      running = false; cancelAnimationFrame(raf);
      removeEventListener('pointermove', onMove); removeEventListener('touchmove', onMove); removeEventListener('resize', layout); removeEventListener('pointerdown', onDown);
      document.removeEventListener('visibilitychange', onVis); io?.disconnect(); resizeObs?.disconnect();
      renderer.dispose(); canvas.remove();
    },
  };
}
