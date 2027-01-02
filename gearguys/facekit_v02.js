// FACE KIT v02: hand-drawn faces from layered PSDs. Replacement drawings, not a bending rig: you draw every pose, code picks one and moves the loose parts.
// Nothing in here knows about Gear Guys. Any three.js page can use it: art -> buildSet -> patchMaterial -> setLayers(each frame, from plain numbers).
//   art = { kind, w, h, layers: {name: canvas}, height: {name: canvas}, rough: {name: canvas}, normal: {name: canvas} }   see FACE-TEMPLATE.md for the layer names
const AG = 'https://cdn.jsdelivr.net/npm/ag-psd@34.4.6/+esm';
export const KINDS = {
  eye: { w: 1024, h: 1024, pose: 'lids_', poses: ['wide', 'open', 'sleepy', 'nearly', 'shut'], parts: ['white', 'pupil', 'shine', 'blush', 'sweat'], show: 'sleepy' },
  mouth: { w: 1536, h: 1024, pose: 'lips_', poses: ['shut', 'smirk', 'small', 'oh', 'grin'], parts: ['inside', 'tongue', 'gum_bottom', 'sockets_bottom', 'gum_top', 'sockets_top'], show: 'oh' },
};
const WET = new Set(['white', 'shine', 'tongue', 'gum_top', 'gum_bottom', 'sockets_top', 'sockets_bottom']); // shiny unless a rough layer says otherwise
const ALWAYS = n => /^(lids_|lips_|blush$|sweat$)/.test(n);  // these are read even when hidden; hiding any other layer switches it off
export const names = K => [...K.parts, ...K.poses.map(p => K.pose + p)];
const clean = s => (s || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
export const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------------- PSD in and out ----------------
export async function readArt(buffer) {
  if (new DataView(buffer).getUint32(0) !== 0x38425053) throw new Error('that is not a PSD file');
  const { readPsd } = await import(AG), psd = readPsd(buffer, { skipCompositeImageData: true, skipThumbnail: true });
  const flat = (node, x) => { if (node.children) { for (const c of node.children) if (!c.hidden) flat(c, x); } else if (node.canvas) { x.globalAlpha = node.opacity ?? 1; x.drawImage(node.canvas, node.left || 0, node.top || 0); x.globalAlpha = 1; } };
  const art = { w: psd.width, h: psd.height, layers: {}, height: {}, rough: {}, normal: {} }, all = new Set([...names(KINDS.eye), ...names(KINDS.mouth)]), other = [];
  const walk = (list, into, depth) => { for (const n of list || []) { const id = clean(n.name);
    if (n.children && ['height', 'rough', 'normal'].includes(id)) { walk(n.children, art[id], 1); continue; }
    if (all.has(id)) { if (n.hidden && (depth || !ALWAYS(id))) continue; const c = sheet(psd.width, psd.height); flat({ ...n, hidden: false }, c.getContext('2d')); into[id] = c; }
    else if (n.children) walk(n.children, into, depth); else if (!/^guide/.test(id)) other.push(n.name); } };
  walk(psd.children, art.layers, 0);
  const has = K => K.poses.some(p => art.layers[K.pose + p]); art.kind = has(KINDS.eye) ? 'eye' : has(KINDS.mouth) ? 'mouth' : null; art.other = other;
  if (!art.kind) throw new Error('No layers called lids_… or lips_… in this file');
  return art;
}
export async function writeTemplate(art, guide) {
  const { writePsd } = await import(AG), K = KINDS[art.kind], full = sheet(art.w, art.h), fx = full.getContext('2d'), blank = () => sheet(art.w, art.h);
  const children = names(K).map(name => { const canvas = art.layers[name] || blank(), hidden = name.startsWith(K.pose) ? name !== K.pose + K.show : ['blush', 'sweat'].includes(name); if (!hidden) fx.drawImage(canvas, 0, 0); return { name, canvas, hidden }; });
  const group = id => ({ name: id, hidden: true, opened: false, children: Object.entries(art[id]).map(([name, canvas]) => ({ name, canvas })) });
  children.push(group('height'), group('rough')); if (guide) children.push({ name: 'guide (ignored)', canvas: guide });
  return new Blob([writePsd({ width: art.w, height: art.h, children, canvas: full }, { generateThumbnail: false })], { type: 'image/vnd.adobe.photoshop' });
}

// ---------------- layers -> two texture stacks: colour, and surface (bumps, wetness, and the eye or mouth hole) ----------------
export function buildSet(THREE, art, width) {
  const K = KINDS[art.kind], W = width, H = Math.round(W * K.h / K.w), w = W >> 1, h = H >> 1, list = names(K).filter(n => art.layers[n]), D = list.length, col = new Uint8Array(W * H * 4 * D), sur = new Uint8Array(w * h * 4 * D), warn = [], index = {};
  const big = sheet(W, H), bx = big.getContext('2d', { willReadFrequently: true }), small = sheet(w, h), sx = small.getContext('2d', { willReadFrequently: true });
  const grab = (x, src, a, b, back) => { x.clearRect(0, 0, a, b); if (back) { x.fillStyle = back; x.fillRect(0, 0, a, b); } x.drawImage(src, 0, 0, a, b); return x.getImageData(0, 0, a, b).data; };
  list.forEach((name, z) => { index[name] = z;
    const c = grab(bx, art.layers[name], W, H); let o = z * W * H * 4; for (let i = 0; i < c.length; i += 4, o += 4) { const a = c[i + 3]; col[o] = c[i] * a / 255; col[o + 1] = c[i + 1] * a / 255; col[o + 2] = c[i + 2] * a / 255; col[o + 3] = a; }
    const base = z * w * h * 4, n = w * h, rough = art.rough[name] && grab(sx, art.rough[name], w, h, '#999').slice(), dry = WET.has(name) ? 46 : 158;
    for (let i = 0; i < n; i++) { const q = base + i * 4; sur[q] = sur[q + 1] = 128; sur[q + 2] = rough ? rough[i * 4] : dry; }
    if (art.normal[name]) { const d = grab(sx, art.normal[name], w, h, '#8080ff'); for (let i = 0; i < n; i++) { sur[base + i * 4] = d[i * 4]; sur[base + i * 4 + 1] = d[i * 4 + 1]; } }
    else if (art.height[name]) { const d = grab(sx, art.height[name], w, h, '#808080'), e = new Float32Array(n), g = w * .05 / 255;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) v += d[(Math.min(h - 1, Math.max(0, y + j)) * w + Math.min(w - 1, Math.max(0, x + i))) * 4]; e[y * w + x] = v / 9; }
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, a = (e[i - 1] - e[i + 1]) * g, b = (e[i + w] - e[i - w]) * g, l = Math.sqrt(a * a + b * b + 1); sur[base + i * 4] = 127.5 + 127.5 * a / l; sur[base + i * 4 + 1] = 127.5 + 127.5 * b / l; } }
    if (name.startsWith(K.pose)) { // the hole: see-through area that is closed all round. Loose parts only show inside it
      const d = grab(sx, art.layers[name], w, h), out = new Uint8Array(n), st = []; const go = i => { if (!out[i] && d[i * 4 + 3] < 128) { out[i] = 1; st.push(i); } };
      for (let x = 0; x < w; x++) { go(x); go(n - 1 - x); } for (let y = 0; y < h; y++) { go(y * w); go(y * w + w - 1); }
      while (st.length) { const i = st.pop(), x = i % w; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i < n - w) go(i + w); }
      let size = 0; for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; if (out[i] || d[i * 4 + 3] >= 128) continue; size++; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) sur[base + (i + b * w + a) * 4 + 3] = 255; }
      if (size < n * .0008 && !/shut|smirk/.test(name)) warn.push(name + ' has no closed hole'); }
  });
  for (const p of K.poses) if (!(K.pose + p in index)) { const i = K.poses.indexOf(p), near = [...K.poses].sort((a, b) => Math.abs(K.poses.indexOf(a) - i) - Math.abs(K.poses.indexOf(b) - i)).find(q => art.layers[K.pose + q]); index[K.pose + p] = index[K.pose + near]; warn.push(`no ${K.pose + p}, using ${near}`); }
  const tex = (data, a, b) => { const t = new THREE.DataArrayTexture(data, a, b, D); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return { kind: art.kind, index, warn, colour: tex(col, W, H), surface: tex(sur, w, h), dispose() { this.colour.dispose(); this.surface.dispose(); } };
}

// ---------------- the material: stacks the layers on the graphics card, so a changing face costs no repaint ----------------
const MAX = 10;
export function patchMaterial(THREE) {
  const U = { fkC: { value: null }, fkS: { value: null }, fkL: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, fkM: { value: Array.from({ length: MAX }, () => new THREE.Vector2()) }, fkN: { value: 0 }, fkHole: { value: 0 }, fkMove: { value: new THREE.Vector4(0, 0, 1, 1) }, fkLit: { value: 1 }, fkDepth: { value: 1 }, fkSkin: { value: new THREE.Color() }, fkMelt: { value: 1 } };
  const m = new THREE.MeshStandardMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60 }); m.userData.U = U;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec2 vFk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFk = vec2(uv.x, 1. - uv.y);').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = projectionMatrix * (mvPosition + vec4(0., 0., .06, 0.)); gl_Position.z = q.z / q.w * gl_Position.w; }'); // sits just above the skin, so a crease never pokes through a drawing
    s.fragmentShader = `varying vec2 vFk; uniform highp sampler2DArray fkC, fkS; uniform vec4 fkL[${MAX}], fkMove; uniform vec2 fkM[${MAX}]; uniform int fkN; uniform float fkHole, fkLit, fkDepth, fkMelt; uniform vec3 fkSkin;
      vec3 fkLin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }\n` + s.fragmentShader
      .replace('#include <map_fragment>', `vec2 fkP = (vFk - .5 - fkMove.xy) / fkMove.zw + .5; float fkIn = texture(fkS, vec3(fkP, fkHole)).a; vec4 fkA = vec4(0.); vec3 fkB = vec3(.5, .5, .6); float fkW = 0., fkK = 0.; vec3 fkSL = fkLin(fkSkin); const vec3 fkY = vec3(.2126, .7152, .0722);
        for (int i = 0; i < ${MAX}; i++) { vec4 L = fkL[i]; vec2 q = (fkP - .5 - L.yz) / L.w + .5; vec4 c = texture(fkC, vec3(q, L.x)); vec3 e = texture(fkS, vec3(q, L.x)).rgb; c *= i < fkN ? fkM[i].x * mix(1., fkIn, max(0., fkM[i].y)) : 0.; fkB = mix(fkB, e, c.a); float keep = 1. - c.a;
          vec3 u = c.rgb / max(c.a, .01); float sk = fkM[i].y < -.5 ? fkMelt * (1. - smoothstep(.2, .36, distance(normalize(u + .002), normalize(fkSkin + .002)))) : 0., w = c.a * sk; // paint in the body's own hue = skin: only its light and shade are used, over the real skin
          fkW = w + fkW * keep; fkK = w * dot(fkLin(u), fkY) / max(.01, dot(fkSL, fkY)) + fkK * keep; fkA = c * (1. - sk) + fkA * keep; }
        if (fkA.a + fkW < .004) discard; diffuseColor = vec4(mix(fkLin(fkA.rgb / max(fkA.a, .004)), fkSL, fkW / (fkW + fkA.a)), 1.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(.08, fkB.b);')
      .replace('#include <normal_fragment_maps>', `{ vec3 p0 = dFdx(-vViewPosition), p1 = dFdy(-vViewPosition); vec2 u0 = dFdx(vFk), u1 = dFdy(vFk); vec3 T = cross(p1, normal) * u0.x + cross(normal, p0) * u1.x, V = cross(p1, normal) * u0.y + cross(normal, p0) * u1.y; float q = max(dot(T, T), dot(V, V)); q = q == 0. ? 0. : inversesqrt(q) * faceDirection;
        vec2 b = (fkB.xy * 2. - 1.) * fkDepth; normal = normalize(T * q * b.x - V * q * b.y + normal); }`)
      .replace('#include <opaque_fragment>', `outgoingLight -= totalSpecular * smoothstep(.15, .6, fkB.b); outgoingLight = mix(diffuseColor.rgb, outgoingLight, fkLit);
        float fkR = 1.;
        #if NUM_DIR_LIGHTS > 0
          fkR = (.4 + max(0., dot(normal, directionalLights[0].direction))) / (.4 + max(0., dot(normalize(vNormal), directionalLights[0].direction)));
        #endif
        fkR = mix(1., mix(1., fkR, fkLit) * fkK / max(fkW, .001), min(1., fkW / max(.001, 1. - fkA.a)));
        outgoingLight = outgoingLight * (fkA.a + (1. - fkA.a) * clamp(fkR - 1., 0., .8)); diffuseColor.a = 1. - (1. - fkA.a) * min(1., fkR);
        #include <opaque_fragment>`).replace('#include <premultiplied_alpha_fragment>', ''); };
  m.customProgramCacheKey = () => 'facekit2'; return m;
}
// rows = [layer name, dx, dy, scale, opacity, 1 = only inside the hole, -1 = may melt into the skin]; dx and dy are parts of the picture, right and down
export function setLayers(m, set, pose, rows) {
  const U = m.userData.U; U.fkC.value = set.colour; U.fkS.value = set.surface; U.fkHole.value = set.index[pose]; let n = 0;
  for (const [name, dx = 0, dy = 0, scale = 1, op = 1, inside = 0] of rows) { const z = set.index[name]; if (z === undefined || op < .01 || n >= MAX) continue; U.fkL.value[n].set(z, dx, dy, scale); U.fkM.value[n++].set(op, inside); } U.fkN.value = n;
}
export const eyeRows = (pose, d) => [['white', 0, 0, 1, 1, 1], ['pupil', d.x, d.y, d.big, 1, 1], ['shine', 0, 0, 1, 1, 1], ['lids_' + pose, 0, 0, 1, 1, -1], ['blush', 0, 0, 1, d.blush], ['sweat', 0, 0, 1, d.sweat]];
export const mouthRows = (pose, jaw) => { const t = (1 - jaw) * .03, b = (jaw - 1) * .2; // the top stays put, the jaw does the moving
  return [['inside', 0, 0, 1, 1, 1], ['tongue', 0, b * .5, 1, 1, 1], ['gum_bottom', 0, b, 1, 1, 1], ['sockets_bottom', 0, b, 1, 1, 1], ['gum_top', 0, t, 1, 1, 1], ['sockets_top', 0, t, 1, 1, 1], ['lips_' + pose, 0, 0, 1, 1, -1]]; };
