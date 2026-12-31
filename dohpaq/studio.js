// studio.js · light + material studio for Steve's three.js pages · v2 (2026-12-24: normal maps, picture skies; v1 is in _v1)
// Master copy: E:\webExperiments\studio\studio.js. Copy it (and studio-tex.js) next to a page; fix bugs here, then re-copy. How to use it: README.md there.
// Plain script on purpose: pages that load it also work when double-clicked, with no server.
(() => {
const TAU = Math.PI * 2, clone = o => JSON.parse(JSON.stringify(o)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TEX = window.StudioTex || {};
const SKIES = { 'Plain room': null, 'Soft studio': 'studio_small_08', 'Big window': 'brown_photostudio_02', 'Overcast': 'kloofendal_overcast_puresky', 'Clear sky': 'kloofendal_43d_clear_puresky', 'Sunset': 'venice_sunset', ...(window.StudioSkies || {}), 'My sky': '' }; // name = Poly Haven sky, data: = a picture
const SURF = ['None', 'Paper', 'Clay', 'Gesso', 'Smudge', 'Felt']; for (const n in TEX) if (!SURF.includes(n)) SURF.push(n); SURF.push('My picture');

const BASE = {
  rough: .72, coat: 0, coatRough: .3, sheen: .35, metal: 0, see: 0, tint: .5, skinSize: .55, skin: .3, pores: .6, lumps: .3,
  tex: 'None', texSize: 2.2, texCol: 1, texBump: 0, texOwn: 0, picCol: '', picBump: '', picNorm: '', fibre: 0, fibreSize: 2.9,
  flat: 0, line: 0, lineWob: .5, lineCol: '#141014', misreg: 0, speck: 0,
  floor: '#f6cdbd', floorRough: 1, floorTex: 'None', floorSize: 2.2, floorCol: 1, floorBump: .3, floorOwn: 0, floorPic: '', floorFibre: 0,
  sky: 'Clear sky', skyPic: '', skyTurn: 0, fill: .55, sunCol: '#ffffff', sunDir: 215, sunHigh: 42, sun: 2.6, sunSoft: 14, shade: .8,
  rim: 0, rimCol: '#ffd9b0', rimDir: 40, rimHigh: 20,
  tone: 'Film', expo: .9, ao: .9, vig: .55, grain: .035,
};
// [key, label] = colour · [key, label, min, max] = slider · [key, label, [..]] = list · [key, label, 'pic'] = your own picture
const ROWS = {
  Surface: [['rough', 'Matte', .02, 1], ['coat', 'Gloss coat', 0, 1], ['coatRough', 'Gloss blur', 0, 1], ['sheen', 'Softness', 0, 1], ['metal', 'Metal', 0, 1], ['see', 'See-through', 0, 1], ['tint', 'Tint depth', .05, 2],
    ['skin', 'Skin creases', 0, 1.5], ['skinSize', 'Skin scale', .2, 2.5], ['pores', 'Tiny bumps', 0, 1.5], ['lumps', 'Hand lumps', 0, 1]],
  Texture: [['tex', 'Texture', SURF], ['texSize', 'Size', .1, 6], ['texCol', 'Colour marks', 0, 4], ['texBump', 'Bump', 0, 2], ['picCol', 'My picture', 'pic'], ['picBump', 'My bump map', 'pic'], ['picNorm', 'My normal map', 'pic'], ['texOwn', 'Own colours', 0, 1], ['fibre', 'Paper fibres', 0, 1], ['fibreSize', 'Fibre size', .5, 6]],
  Print: [['flat', 'Flat colour', 0, 1], ['line', 'Outline', 0, .15], ['lineWob', 'Wobbly line', 0, 1], ['lineCol', 'Line colour'], ['misreg', 'Misprint', 0, .12], ['speck', 'Ink speckle', 0, 1]],
  Floor: [['floor', 'Colour'], ['floorRough', 'Matte', .05, 1], ['floorTex', 'Texture', SURF], ['floorSize', 'Size', .1, 8], ['floorCol', 'Colour marks', 0, 4], ['floorBump', 'Bump', 0, 2], ['floorPic', 'My picture', 'pic'], ['floorOwn', 'Own colours', 0, 1], ['floorFibre', 'Paper fibres', 0, 1]],
  Light: [['sun', 'Main light', 0, 6], ['sunCol', 'Main colour'], ['sunDir', 'Direction', 0, 360], ['sunHigh', 'Height', 8, 88], ['sunSoft', 'Shadow blur', 1, 25], ['shade', 'Shadow dark', 0, 1],
    ['rim', 'Back light', 0, 8], ['rimCol', 'Back colour'], ['rimDir', 'Back direction', 0, 360], ['rimHigh', 'Back height', 2, 80],
    ['sky', 'Sky', 'SKIES'], ['skyPic', 'My sky picture', 'pic'], ['fill', 'Sky strength', 0, 2], ['skyTurn', 'Turn sky', 0, 360]],
  Finish: [['tone', 'Film look', ['Film', 'Soft film', 'Neutral', 'None']], ['expo', 'Exposure', .3, 2], ['ao', 'Contact shade', 0, 1.5], ['vig', 'Dark corners', 0, 1.5], ['grain', 'Grain', 0, .15]],
};

// ---------------- shader ----------------
const GLSL = `
uniform float uSize, uSkin, uPores, uLumps, uTexOn, uTexSize, uTexCol, uTexBump, uTexOwn, uTexMean, uTexNrm, uFibre, uFibreSize, uFlat, uLine, uWob, uReg, uSpeck;
uniform vec3 uLineCol, uPaper; uniform sampler2D uTexC, uTexB, uTexN, uFib;
vec2 h22(vec2 p){ vec3 a = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); a += dot(a, a.yzx + 33.33); return fract((a.xx + a.yz) * a.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h22(i).x, h22(i + vec2(1, 0)).x, f.x), mix(h22(i + vec2(0, 1)).x, h22(i + vec2(1, 1)).x, f.x), f.y); }
float cells(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = g + .15 + .7 * h22(i + g) - f; float d = dot(o, o); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  float e = sqrt(b) - sqrt(a); return smoothstep(0., .42, e) * (1. - .3 * a); }
// xy = slope, z = height; each layer fades out before it gets smaller than a pixel, so zooming in keeps revealing the next one
vec3 skinLayer(vec2 p, float fq, float px){ float w = 1. - smoothstep(.22, .6, px * fq); if (w <= 0.) return vec3(0., 0., .8);
  vec2 q = p * fq + .35 * vec2(vn(p * fq * .4), vn(p * fq * .4 + 9.)); float c = cells(q), e = .06;
  return vec3((cells(q + vec2(e, 0)) - c) / e * w, (cells(q + vec2(0, e)) - c) / e * w, mix(.8, c, w)); }
vec3 bumpLayer(vec2 p, float fq, float px){ float w = 1. - smoothstep(.25, .7, px * fq); if (w <= 0.) return vec3(0., 0., .5);
  vec2 q = p * fq; float c = vn(q), e = .08; return vec3((vn(q + vec2(e, 0)) - c) / e * w, (vn(q + vec2(0, e)) - c) / e * w, mix(.5, c, w)); }
`;
const FRAG = `#include <color_fragment>
#ifdef ST_OBJ
  vec3 an = abs(vObjN), ox = dFdx(vObj), oy = dFdy(vObj); vec2 sk, dX, dY; float vTens = 0., vEdge = 1e3;
  if (an.x > an.y && an.x > an.z) { sk = vObj.zy; dX = ox.zy; dY = oy.zy; } else if (an.y > an.z) { sk = vObj.xz; dX = ox.xz; dY = oy.xz; } else { sk = vObj.xy; dX = ox.xy; dY = oy.xy; }
#else
  vec2 sk = vSkin, dX = dFdx(vSkin), dY = dFdy(vSkin);
#endif
  float px = length(abs(dX) + abs(dY)), ten = clamp(vTens, 0., 1.), ease = 1. - .65 * ten, cav = 0.; vec2 slope = vec2(0.);
  if (uLumps > 0.) slope += bumpLayer(sk, 3.4, px).xy * uLumps * .22;
  if (uSkin > 0.) { vec3 L1 = skinLayer(sk, 21. / uSize, px), L2 = skinLayer(sk + 4.7, 74. / uSize, px); slope += ease * uSkin * (L1.xy * .16 + L2.xy * .15); cav = uSkin * ((1. - L1.z) * .3 + (1. - L2.z) * .3) * ease; }
  if (uPores > 0.) slope += ease * uPores * (bumpLayer(sk, 260. / uSize, px).xy * .5 + bumpLayer(sk + 2.3, 900. / uSize, px).xy * .4);
  if (uTexOn > 0.) { vec2 tu = sk / uTexSize + .37, ta = dX / uTexSize, tb = dY / uTexSize; vec3 tc = textureGrad(uTexC, tu, ta, tb).rgb;
    float mk = dot(tc, vec3(.333)) - uTexMean;
    diffuseColor.rgb = mix(diffuseColor.rgb * max(.1, 1. + mk * uTexCol) + max(mk, 0.) * uTexCol * .045, tc, uTexOwn);
    if (uTexBump > 0. && uTexNrm > 0.) { vec3 nn = textureGrad(uTexN, tu, ta, tb).rgb * 2. - 1.; slope -= uTexBump * nn.xy / max(nn.z, .2); } // purple map, green = up
    else if (uTexBump > 0.) { float e = max(1.5 / 1024., length(ta) * .7), h0 = textureGrad(uTexB, tu, ta, tb).r;
      slope += uTexBump * .011 / uTexSize / e * vec2(textureGrad(uTexB, tu + vec2(e, 0), ta, tb).r - h0, textureGrad(uTexB, tu + vec2(0, e), ta, tb).r - h0); } }
  if (uFibre > 0.) { vec4 fl = textureGrad(uFib, sk / uFibreSize, dX / uFibreSize, dY / uFibreSize); diffuseColor.rgb = mix(diffuseColor.rgb, fl.rgb, fl.a * uFibre); }
  if (uSpeck > 0.) { float sp = vn(sk * 85.) * .6 + vn(sk * 190.) * .4; diffuseColor.rgb = mix(diffuseColor.rgb, uPaper, uSpeck * .9 * smoothstep(.66, .8, sp) * (1. - smoothstep(.3, 1.2, px * 85.))); }
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * diffuseColor.rgb * .75, clamp(cav, 0., .8));
  diffuseColor.rgb = mix(diffuseColor.rgb, sqrt(diffuseColor.rgb), .32 * ten * (1. - uFlat));
  if (uLine > 0. || uReg > 0.) { float aa = fwidth(vEdge) + 1e-4, ln = uLine * (1. + uWob * 1.5 * (vn(sk * 4. + 3.) + .5 * vn(sk * 11.) - .75)), gap = uReg * max(0., dot(normalize(sk + 1e-4), vec2(-.8, .6)));
    diffuseColor.rgb = mix(diffuseColor.rgb, uPaper, 1. - smoothstep(ln + gap - aa, ln + gap + aa, vEdge));
    if (uLine > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, uLineCol, 1. - smoothstep(ln - aa, ln + aa, vEdge)); }`;

function noiseTex(THREE, size, draw, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ================= Studio.open =================
// o = { id, THREE, RGBELoader, RoomEnvironment, renderer, scene, presets: { Name: {...} }, base: {your own defaults}, sections: { Name: rows | 'Surface' },
//       keep: [keys a preset never changes], open: [sections open at start], swatches: [{...}], onChange(keys, P), mount: element }
function open(o) {
  const { THREE, renderer, scene } = o, LS = 'studio:' + (o.id || location.pathname);
  const DEF = { ...BASE, ...(o.base || {}) }, P = { ...DEF }, keep = o.keep || [];
  const presets = Object.fromEntries(Object.entries(o.presets || { Default: {} }).map(([n, v]) => [n, { ...DEF, ...v }]));
  let store = {}; try { store = JSON.parse(localStorage.getItem(LS)) || {}; } catch {}
  store.saved ||= {}; store.work = {}; delete store.cur;   // only looks saved with the Save button are kept between visits
  if (o.importOld) try { const old = JSON.parse(localStorage.getItem(o.importOld)) || {}; for (const n in old) if (!store.saved[n] && !presets[n]) store.saved[n] = old[n]; } catch {}
  let cur = store.cur in presets || store.cur in store.saved ? store.cur : Object.keys(presets)[0];
  const S = { P, presets, SKIES, get current() { return cur; } };

  // ---- textures ----
  const loader = new THREE.TextureLoader(), cache = {};
  const load = (src, srgb, mirror) => { const k = src + srgb; if (!cache[k]) { const t = cache[k] = loader.load(src); t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; } return cache[k]; }; // the scans don't tile, so they're mirrored to hide the joins
  let seed = 194; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const blank = noiseTex(THREE, 4, (g, s) => { g.fillStyle = '#808080'; g.fillRect(0, 0, s, s); });
  const felt = noiseTex(THREE, 512, (g, s) => { g.fillStyle = '#808080'; g.fillRect(0, 0, s, s); for (let i = 0; i < 9000; i++) { g.strokeStyle = R() < .5 ? 'rgba(190,190,190,.35)' : 'rgba(60,60,60,.35)'; g.lineWidth = .8; const x = R() * s, y = R() * s, a = R() * TAU, l = 3 + R() * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
  const fibres = noiseTex(THREE, 1024, (g, s) => { for (let i = 0; i < 510; i++) { g.save(); g.translate(R() * s, R() * s); g.rotate(R() * TAU); g.strokeStyle = ['#ffdf9b', '#fff6df', '#863456', '#314475', '#ff6948'][i % 5]; g.globalAlpha = .25 + R() * .53; g.lineWidth = .65 + R() * 1.45; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(6, R() * 9 - 4, 5 + R() * 19, R() * 6 - 3); g.stroke(); g.restore(); } }, true);
  function surface(n, pic, bump, norm) { // → [colour map, bump map, average brightness, on, normal map]
    if (n === 'Felt') return [felt, felt, .5, 1];
    if (n === 'My picture') return pic || bump || norm ? [pic ? load(pic, true) : blank, bump || pic ? load(bump || pic, false) : blank, pic ? .4 : .5, 1, norm && load(norm, false)] : [blank, blank, .5, 0];
    const t = TEX[n]; if (t?.n) return [t.c ? load(t.c, false) : blank, blank, t.mean, 1, load(t.n, false)]; return t ? [load(t.c, false, true), load(t.b || t.c, false, true), t.mean, 1] : [blank, blank, .5, 0];
  }
  const uni = () => Object.fromEntries(Object.entries({ uSize: 1, uSkin: 0, uPores: 0, uLumps: 0, uTexOn: 0, uTexSize: 1, uTexCol: 0, uTexBump: 0, uTexOwn: 0, uTexMean: .5, uTexNrm: 0, uFibre: 0, uFibreSize: 2.9, uFlat: 0, uLine: 0, uWob: 0, uReg: 0, uSpeck: 0,
    uLineCol: new THREE.Color(), uPaper: new THREE.Color(), uTexC: blank, uTexB: blank, uTexN: blank, uFib: fibres }).map(([k, v]) => [k, { value: v }]));
  const uBody = uni(), uFloor = uni(), mats = [];

  function wire(m, U, obj) { // adds the studio's surface detail to a normal three.js material
    m.customProgramCacheKey = () => 'studio' + (obj ? 1 : 0);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); const D = obj ? '#define ST_OBJ\nvarying vec3 vObj, vObjN;\n' : 'varying vec2 vSkin; varying float vTens, vEdge;\n';
      s.vertexShader = D + (obj ? '' : 'attribute vec2 aSkin; attribute float aTens, aEdge;\n') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (obj ? 'vObj = position; vObjN = normal;' : 'vSkin = aSkin; vTens = aTens; vEdge = aEdge;'));
      s.fragmentShader = D + GLSL + s.fragmentShader.replace('#include <color_fragment>', FRAG)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + cav * .25 - .22 * ten, .02, 1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);
            normal = normalize(abs(dt) * normal - sign(dt) * (dot(slope, dX) * r1 + dot(slope, dY) * r2)); }`)
        .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb, uFlat);\n#include <opaque_fragment>');
    };
    return m;
  }
  // a material that follows the sliders. colourKey = which colour setting it uses. detail:'object' works on any model; 'attributes' needs aSkin/aTens/aEdge on the geometry
  S.material = (colourKey, detail = 'object') => { const m = wire(new THREE.MeshPhysicalMaterial({ sheenRoughness: .6, specularIntensity: .55, ior: 1.42 }), uBody, detail === 'object'); mats.push([m, colourKey]); dress(m, colourKey); return m; };
  S.forget = m => { const i = mats.findIndex(q => q[0] === m); if (i >= 0) mats.splice(i, 1); m.dispose(); };
  const white = new THREE.Color('#fff');
  function dress(m, key) {
    m.color.set(P[key]); m.roughness = P.rough; m.metalness = P.metal; m.clearcoat = P.coat; m.clearcoatRoughness = P.coatRough; m.sheen = P.sheen; m.sheenColor.set(P[key]).lerp(white, .55);
    m.transmission = P.see; m.thickness = .5; m.attenuationColor.set(P[key]); m.attenuationDistance = P.tint; m.specularIntensity = P.see > 0 || P.coat > 0 ? .9 : .55;
  }

  // ---- floor + lights ----
  const floorMat = wire(new THREE.MeshStandardMaterial(), uFloor, true);
  if (o.floor !== false) { const f = S.floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), floorMat); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f); }
  const pmrem = new THREE.PMREMGenerator(renderer), room = pmrem.fromScene(new o.RoomEnvironment(), .04).texture, skyTex = { 'Plain room': room }; let shown = '';
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, .3), sun = S.sun = new THREE.DirectionalLight(), rim = S.rim = new THREE.DirectionalLight();
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.blurSamples = 24; sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { near: 1, far: 20 }); scene.add(hemi, sun, sun.target, rim, rim.target);
  scene.background = new THREE.Color();
  function addSky(n, t) { t.mapping = THREE.EquirectangularReflectionMapping; skyTex[n] = pmrem.fromEquirectangular(t).texture; t.dispose(); if (shown === n) scene.environment = skyTex[n]; }
  // an ordinary picture has no real brightness above white, so its lightest parts are pushed up to act like lamps
  async function picSky(u) {
    const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 1024, 512);
    const d = g.getImageData(0, 0, 1024, 512).data, f = new Float32Array(d.length);
    for (let i = 0; i < d.length; i += 4) { const r = (d[i] / 255) ** 2.2, q = (d[i + 1] / 255) ** 2.2, b = (d[i + 2] / 255) ** 2.2, k = 1 + 9 * Math.max(r, q, b) ** 5; f[i] = r * k; f[i + 1] = q * k; f[i + 2] = b * k; f[i + 3] = 1; }
    const t = new THREE.DataTexture(f, 1024, 512, THREE.RGBAFormat, THREE.FloatType); t.flipY = true; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  let mySky = '';
  function useSky() {
    if (P.skyPic !== mySky) { mySky = P.skyPic; skyTex['My sky']?.dispose(); delete skyTex['My sky']; if (shown === 'My sky') shown = ''; }
    const n = P.sky === 'My sky' && !P.skyPic ? 'Plain room' : P.sky in SKIES || skyTex[P.sky] ? P.sky : 'Plain room'; if (shown === n) return; shown = n; if (skyTex[n]) { scene.environment = skyTex[n]; return; } scene.environment ||= room;
    const u = n === 'My sky' ? P.skyPic : SKIES[n] || '';
    (u.startsWith('data:') ? picSky(u) : new o.RGBELoader().loadAsync(`https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/${u}_1k.hdr`)).then(t => { if (n !== 'My sky' || u === P.skyPic) addSky(n, t); }).catch(() => { note("Couldn't load that sky, using the plain room"); if (shown === n) scene.environment = room; });
  }
  const TONE = { Film: THREE.ACESFilmicToneMapping, 'Soft film': THREE.AgXToneMapping, Neutral: THREE.NeutralToneMapping, None: THREE.LinearToneMapping };
  const aimed = new THREE.Vector3(); let ext = 5;
  // call when the view moves: where the lights point, and how wide an area needs shadows (small = sharp close-up shadows)
  S.aim = (target, size = 5) => { aimed.copy(target); size = clamp(size, .8, 40);
    if (Math.abs(size - ext) > .01 || !S.aim.on) { S.aim.on = 1; ext = size; const c = sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.updateProjectionMatrix(); }
    for (const [l, d, h] of [[sun, P.sunDir, P.sunHigh], [rim, P.rimDir, P.rimHigh]]) { const a = d * TAU / 360, e = h * TAU / 360; l.target.position.copy(target); l.position.set(target.x + 9 * Math.cos(e) * Math.cos(a), target.y + 9 * Math.sin(e), target.z + 9 * Math.cos(e) * Math.sin(a)); } };
  function apply() {
    const put = (U, v) => { for (const k in v) U[k].value = v[k]; }, s = surface(P.tex, P.picCol, P.picBump, P.picNorm), f = surface(P.floorTex, P.floorPic, '');
    put(uBody, { uSize: P.skinSize, uSkin: P.skin, uPores: P.pores, uLumps: P.lumps, uTexC: s[0], uTexB: s[1], uTexMean: s[2], uTexOn: s[3], uTexN: s[4] || blank, uTexNrm: s[4] ? 1 : 0, uTexSize: P.texSize, uTexCol: P.texCol, uTexBump: P.texBump, uTexOwn: P.tex === 'My picture' ? P.texOwn : 0, uFibre: P.fibre, uFibreSize: P.fibreSize, uFlat: P.flat, uLine: P.line, uWob: P.lineWob, uReg: P.misreg, uSpeck: P.speck });
    uBody.uLineCol.value.set(P.lineCol); uBody.uPaper.value.set(P.floor);
    put(uFloor, { uTexC: f[0], uTexB: f[1], uTexMean: f[2], uTexOn: f[3], uTexN: f[4] || blank, uTexNrm: f[4] ? 1 : 0, uTexSize: P.floorSize, uTexCol: P.floorCol, uTexBump: P.floorBump, uTexOwn: P.floorTex === 'My picture' ? P.floorOwn : 0, uFibre: P.floorFibre, uFlat: P.flat });
    for (const [m, k] of mats) dress(m, k);
    floorMat.color.set(P.floor); floorMat.roughness = P.floorRough; scene.background.set(P.floor);
    useSky(); scene.environmentRotation.y = P.skyTurn * TAU / 360; scene.environmentIntensity = P.fill; hemi.intensity = P.fill * .4;
    sun.intensity = P.sun; sun.color.set(P.sunCol); sun.shadow.radius = P.sunSoft; sun.shadow.intensity = P.shade; rim.intensity = P.rim; rim.color.set(P.rimCol); rim.visible = P.rim > 0;
    renderer.toneMapping = TONE[P.tone] ?? THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = P.expo; S.aim(aimed, ext);
  }

  // ---------------- panel ----------------
  const css = document.createElement('style'); css.textContent = CSS; document.head.append(css);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const panel = S.panel = el('aside', 'st'); panel.setAttribute('aria-label', 'Studio');
  panel.innerHTML = `<div class="st-l"><select data-a="list" aria-label="Look"></select><button data-a="undo" title="Undo the last change (Ctrl+Z)">Undo</button><button data-a="reset" title="Put this look back to how it was made or saved">Reset</button></div>
   <div class="st-l"><input data-a="name" placeholder="Name this look" aria-label="Look name"><button data-a="save" class="hot">Save look</button><button data-a="del">Remove</button></div>
   <div class="st-l"><button data-a="get">Download</button><label class="st-btn">Open file<input data-a="open" type="file" accept=".json,.hdr" hidden></label><span class="st-n" role="status"></span></div><div class="st-r"></div>`;
  (o.mount || document.body).append(panel); const $ = a => panel.querySelector(`[data-a=${a}]`), rowsEl = panel.querySelector('.st-r'), noteEl = panel.querySelector('.st-n');
  const note = S.note = t => { noteEl.textContent = t; clearTimeout(note.t); note.t = setTimeout(() => noteEl.textContent = '', 3200); };
  const sync = [], secKeys = {}, looks = () => ({ ...presets, ...store.saved }), full = n => ({ ...DEF, ...(looks()[n] || {}) });

  let hist = [], histT = 0, saveT = 0;
  const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { const base = full(cur), d = {}; for (const k in P) if (!keep.includes(k) && P[k] !== base[k]) d[k] = P[k]; if (Object.keys(d).length) store.work[cur] = d; else delete store.work[cur]; store.cur = cur; write(); }, 300); };
  const write = () => { try { localStorage.setItem(LS, JSON.stringify(store)); return true; } catch { note('Too big for this browser to keep. Use Download.'); return false; } };
  const remember = () => { const now = performance.now(); if (now - histT > 500) { hist.push([cur, { ...P }]); if (hist.length > 60) hist.shift(); } histT = now; };
  const fire = keys => { apply(); sync.forEach(f => f()); o.onChange?.(keys, P); };
  S.set = (k, v, quiet) => { if (!quiet) remember(); P[k] = v; fire([k]); if (!quiet) persist(); };
  S.use = n => { // your unsaved tweaks to each look are kept when you switch away and back
    if (!looks()[n]) return; flush(); const isPreset = n in presets && !(n in store.saved), v = { ...full(n), ...(store.work[n] || {}) }; cur = n; for (const k in DEF) if (!(isPreset && keep.includes(k))) P[k] = v[k]; hist = []; store.cur = n; write(); list(); fire(Object.keys(DEF)); };
  const flush = () => { clearTimeout(saveT); const base = full(cur), d = {}; for (const k in P) if (!keep.includes(k) && P[k] !== base[k]) d[k] = P[k]; if (Object.keys(d).length) store.work[cur] = d; else delete store.work[cur]; };
  S.undo = () => { const h = hist.pop(); if (!h) return note('Nothing to undo'); Object.assign(P, h[1]); histT = 0; fire(Object.keys(DEF)); persist(); };
  function list() { const s = $('list'); s.innerHTML = ''; const a = el('optgroup'), b = el('optgroup'); a.label = 'Built in'; b.label = 'Saved by you'; for (const n in presets) a.append(new Option(n, n)); for (const n in store.saved) b.append(new Option(n, n)); s.append(a); if (b.children.length) s.append(b); s.value = cur; $('name').value = cur in store.saved ? cur : ''; panel.querySelectorAll('.st-from').forEach(fillFrom); }
  const fillFrom = s => { s.innerHTML = ''; s.add(new Option('copy from…', '')); for (const n in looks()) s.add(new Option(n, n)); };
  $('list').onchange = e => S.use(e.target.value); $('undo').onclick = S.undo;
  $('reset').onclick = () => { remember(); histT = 0; const v = full(cur); for (const k in DEF) if (!keep.includes(k)) P[k] = v[k]; fire(Object.keys(DEF)); persist(); note('Back to the original. Undo brings your changes back.'); };
  $('save').onclick = () => { const n = $('name').value.trim() || cur + ' ' + (Object.keys(store.saved).length + 1); if (n in presets) return note('That name is built in. Pick another.'); store.saved[n] = { ...P }; if (!write()) { delete store.saved[n]; return; } delete store.work[cur]; delete store.work[n]; cur = n; store.cur = n; write(); list(); note('Saved in this browser'); };
  $('del').onclick = () => { if (!(cur in store.saved)) return note("Built-in looks can't be removed"); const n = cur; if ($('del').dataset.sure !== n) { $('del').dataset.sure = n; $('del').textContent = 'Sure?'; setTimeout(() => { $('del').dataset.sure = ''; $('del').textContent = 'Remove'; }, 2500); return; } delete store.saved[n]; delete store.work[n]; cur = Object.keys(presets)[0]; const v = full(cur); for (const k in DEF) P[k] = v[k]; write(); list(); fire(Object.keys(DEF)); note('Removed ' + n); };
  $('get').onclick = () => { const n = ($('name').value.trim() || cur).replace(/[^\w -]/g, ''), a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ name: n, ...P }, null, 1)], { type: 'application/json' })); a.download = n + '.look.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  $('open').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (/\.hdr$/i.test(f.name)) { const u = URL.createObjectURL(f), n = f.name.replace(/\.hdr$/i, ''); try { addSky(n, await new o.RGBELoader().loadAsync(u)); SKIES[n] ??= null; build(); S.set('sky', n); note('Sky added until you reload'); } catch { note("That .hdr didn't open"); } URL.revokeObjectURL(u); return; }
    try { const j = JSON.parse(await f.text()); remember(); histT = 0; for (const k in DEF) P[k] = typeof j[k] === typeof DEF[k] ? j[k] : DEF[k]; fire(Object.keys(DEF)); persist(); $('name').value = j.name || f.name.replace(/(\.look)?\.json$/, ''); note('Loaded. Save look to keep it here.'); } catch { note("That file isn't a look"); } };

  const shrink = (file, jpg) => new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const w = i.naturalWidth || 512, h = i.naturalHeight || 512, q = /svg/.test(file.type) ? 1024 / Math.max(w, h) : Math.min(1, 1024 / Math.max(w, h)), c = el('canvas'); c.width = Math.max(1, Math.round(w * q)); c.height = Math.max(1, Math.round(h * q)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(jpg || /jpe?g/.test(file.type) ? c.toDataURL('image/jpeg', .9) : c.toDataURL('image/png')); }; i.onerror = no; i.src = u; });
  const openSecs = new Set(o.open || ['Surface', 'Light']);
  function build() {
    rowsEl.innerHTML = ''; sync.length = 0;
    for (const [name, def] of Object.entries(o.sections || ROWS)) {
      const rows = def === true || typeof def === 'string' ? ROWS[def === true ? name : def] : def, sec = el('details'), sm = el('summary', '', name), from = el('select', 'st-from'); sec.open = openSecs.has(name); sec.ontoggle = () => sec.open ? openSecs.add(name) : openSecs.delete(name);
      secKeys[name] = rows.map(q => q[0]); from.title = `Take only the ${name.toLowerCase()} settings from another look`; from.setAttribute('aria-label', from.title); from.onclick = e => e.stopPropagation(); fillFrom(from);
      from.onchange = () => { const n = from.value; from.value = ''; if (!n) return; remember(); histT = 0; const v = { ...full(n), ...(store.work[n] || {}) }; for (const k of secKeys[name]) P[k] = v[k]; fire(secKeys[name]); persist(); note(`${name} copied from ${n}`); };
      sm.append(from); sec.append(sm); rowsEl.append(sec);
      if (name === (o.swatchIn || 'Colour') && o.swatches) { const w = el('div', 'st-sw'); for (const q of o.swatches) { const b = el('button'); b.title = 'Colour set'; b.setAttribute('aria-label', 'Colour set'); for (const c of Object.values(q)) { const i = el('i'); i.style.background = c; b.append(i); } b.onclick = () => { remember(); histT = 0; Object.assign(P, q); fire(Object.keys(q)); persist(); }; w.append(b); } sec.append(w); }
      for (const [key, label, lo, hi] of rows) {
        const row = el('div', 'st-row'), lab = el('span', '', label); row.append(lab); sec.append(row);
        if (lo === undefined) { const c = el('input'), t = el('input'); c.type = 'color'; t.type = 'text'; t.className = 'st-num'; c.setAttribute('aria-label', label); t.setAttribute('aria-label', label + ' code'); row.append(c, t); c.oninput = () => S.set(key, c.value); t.onchange = () => { if (/^#[0-9a-f]{6}$/i.test(t.value)) S.set(key, t.value); else t.value = P[key]; }; sync.push(() => { c.value = P[key]; if (document.activeElement !== t) t.value = P[key]; }); }
        else if (Array.isArray(lo) || lo === 'SKIES') { const s = el('select'); s.setAttribute('aria-label', label); for (const n of lo === 'SKIES' ? Object.keys(SKIES) : lo) s.add(new Option(n, n)); row.append(s); row.classList.add('wide'); s.onchange = () => { remember(); const b = key === 'tex' ? 'texBump' : key === 'floorTex' ? 'floorBump' : ''; if (b && TEX[s.value]?.n && !P[b]) P[b] = 1; S.set(key, s.value); }; sync.push(() => { s.value = P[key]; }); }
        else if (lo === 'pic') { const l = el('label', 'st-btn', 'Choose…'), i = el('input'), x = el('button', '', 'Clear'), im = el('img'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true; l.append(i); im.alt = ''; const w = el('div', 'st-pic'); w.append(im, l, x); row.append(w); row.classList.add('wide');
          const take = async f => { if (!f) return; try { const d = await shrink(f, key === 'picNorm' || key === 'skyPic'); remember(); if (key.startsWith('pic')) P.tex = 'My picture'; if (/picBump|picNorm/.test(key) && !P.texBump) P.texBump = 1; if (key === 'skyPic') P.sky = 'My sky'; if (key === 'floorPic') P.floorTex = 'My picture'; S.set(key, d); note('Added ' + f.name); } catch { note("That picture didn't open"); } };
          i.onchange = () => { take(i.files[0]); i.value = ''; }; x.onclick = () => S.set(key, ''); row.ondragover = e => e.preventDefault(); row.ondrop = e => { e.preventDefault(); take(e.dataTransfer.files[0]); }; sync.push(() => { im.hidden = x.hidden = !P[key]; if (P[key]) im.src = P[key]; }); }
        else { const r = el('input'), n = el('input'), span = hi - lo, st = span > 100 ? 1 : span > 8 ? .1 : span > .4 ? .01 : .001, dp = st === 1 ? 0 : st === .1 ? 1 : st === .01 ? 2 : 3; r.type = 'range'; n.type = 'number'; n.className = 'st-num'; for (const q of [r, n]) { q.min = lo; q.max = hi; q.step = st; q.setAttribute('aria-label', label); } r.step = 'any'; row.append(r, n);
          r.onkeydown = e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!d) return; e.preventDefault(); S.set(key, clamp(+(P[key] + d * st * (e.shiftKey ? 10 : 1)).toFixed(4), lo, hi)); };
          r.oninput = () => S.set(key, +(+r.value).toFixed(4)); n.oninput = () => { if (n.value !== '' && isFinite(+n.value)) S.set(key, clamp(+n.value, lo, hi)); }; n.onblur = () => { n.value = (+P[key]).toFixed(dp); };
          lab.title = 'Double-click to reset'; lab.ondblclick = () => S.set(key, full(cur)[key]); sync.push(() => { r.value = P[key]; if (document.activeElement !== n) n.value = (+P[key]).toFixed(dp); }); }
      }
    }
    sync.forEach(f => f());
  }
  for (const ev of ['pointerdown', 'wheel']) panel.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !(e.target.tagName === 'INPUT' && /text|number/.test(e.target.type))) { e.preventDefault(); S.undo(); } });
  Object.assign(P, full(cur), store.work[cur] || {}); build(); list(); apply();
  return S;
}

const CSS = `
.st{display:flex;flex-direction:column;gap:6px;font-size:14px;color:var(--ink,#222)}
.st *{box-sizing:border-box}
.st button,.st-btn{display:inline-flex;align-items:center;font:inherit;font-size:14px;font-weight:600;min-height:34px;min-width:0;padding:0 11px;border:0;border-radius:999px;background:var(--st-btn,#0000000f);color:inherit;cursor:pointer;white-space:nowrap}
.st button.hot{background:var(--hot,#ef476f);color:#fff}
.st-l{display:flex;gap:6px;align-items:center}
.st-l select,.st-l input{flex:1;min-width:0;height:34px;font:inherit}
.st select,.st input[type=text],.st input[type=number],.st-l input{border:1px solid var(--st-line,#0002);border-radius:9px;padding:0 7px;background:var(--st-field,#fff);color:inherit}
.st option,.st optgroup{background:var(--st-field,#fff);color:var(--ink,#222)}
.st-n{flex:1;font-size:12px;line-height:1.1}
.st-r{overflow:auto;flex:1;overscroll-behavior:contain;padding-right:4px}
.st summary{font-weight:700;padding:6px 2px;cursor:pointer}
.st .st-from{float:right;font:inherit;font-size:12px;font-weight:400;width:94px;height:24px;opacity:.6;padding:0 3px}
.st-row{display:grid;grid-template-columns:96px 1fr 62px;gap:8px;align-items:center;min-height:32px}
.st-row.wide{grid-template-columns:96px 1fr}
.st-row input[type=range]{width:100%;min-width:0;accent-color:var(--st-slide,var(--hot,#ef476f))}
.st-row select{font:inherit;height:28px;min-width:0}
.st-row input[type=color]{width:100%;height:26px;border:0;padding:0;background:none;cursor:pointer}
.st .st-num{width:62px;height:26px;font:inherit;font-size:12px;padding:0 4px;font-variant-numeric:tabular-nums}
.st-pic{display:flex;gap:6px;align-items:center}.st-pic img{width:30px;height:30px;object-fit:contain;border-radius:6px;background:var(--st-btn,#0001)}
.st-pic [hidden]{display:none}
.st-sw{display:flex;gap:4px;flex-wrap:wrap;padding:2px 0 6px}.st .st-sw button{padding:0 8px;gap:0}.st-sw i{width:16px;height:16px;border-radius:50%;margin-left:-4px;border:1px solid #fff8}.st-sw i:first-child{margin:0}
`;
window.Studio = { open, ROWS, BASE, SKIES, version: 2 };
})();
