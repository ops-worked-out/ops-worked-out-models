// Ops, Worked Out: shared parts for the interactive models (three.js 0.170).
// Renderer and lighting, materials, geometry helpers, conveyors, guarding,
// light curtains, pallets, cases, totes, people and labels.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, CSS2DObject, mergeGeometries };

// ---------------------------------------------------------------- maths
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp01 = (u) => Math.max(0, Math.min(1, u));
export const ease = (u) => { u = clamp01(u); return u * u * u * (u * (u * 6 - 15) + 10); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const mod = (a, n) => ((a % n) + n) % n;
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// trapezoidal move: distance d at top speed v, acceleration a -> { T, s(t) }
export function trap(d, v, a) {
  const ta = v / a, da = 0.5 * a * ta * ta;
  if (d >= 2 * da) { const tc = (d - 2 * da) / v, T = 2 * ta + tc; return { T, s: (t) => t <= 0 ? 0 : t >= T ? d : t < ta ? 0.5 * a * t * t : t < ta + tc ? da + v * (t - ta) : d - 0.5 * a * (T - t) ** 2 }; }
  const tp = Math.sqrt(d / a), T = 2 * tp; return { T, s: (t) => t <= 0 ? 0 : t >= T ? d : t < tp ? 0.5 * a * t * t : d - 0.5 * a * (T - t) ** 2 };
}
// polyline path with arc-length lookup: pts = [[x, y, z], ...]
export function path(pts) {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const len = cum[cum.length - 1];
  return { len, at(s) {
    s = Math.max(0, Math.min(len, s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const u = (s - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]), a = pts[i - 1], b = pts[i];
    return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), z: lerp(a[2], b[2], u), dx: b[0] - a[0], dz: b[2] - a[2] };
  } };
}
export function arcPts(cx, y, cz, r, a0, a1, n = 16) { const p = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); p.push([cx + r * Math.cos(a), y, cz + r * Math.sin(a)]); } return p; }

export const isMobile = Math.min(innerWidth, innerHeight) < 700 || /Android|iPhone|iPad/i.test(navigator.userAgent);

// ---------------------------------------------------------------- renderer, camera, light
export function setup({ canvas = null, background = 0xeef1f4, shadowBox = 12, sunPos = [-7, 16, 11], fov = 36, exposure = 1.0, ortho = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvas || undefined, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.6 : 1.8));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(background);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.42;
  const cam = ortho ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 400) : new THREE.PerspectiveCamera(fov, 1, 0.05, 400);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa1a8, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(...sunPos); sun.castShadow = true;
  const sm = isMobile ? 2048 : 4096; sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -shadowBox, right: shadowBox, top: shadowBox, bottom: -shadowBox, near: 1, far: 60 });
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.022; sun.shadow.radius = 3; scene.add(sun, sun.target);
  const labelR = new CSS2DRenderer(); labelR.domElement.className = 'lbls';
  const orbit = new OrbitControls(cam, renderer.domElement);
  orbit.enableDamping = true; orbit.dampingFactor = 0.09; orbit.maxPolarAngle = 1.53;
  return { renderer, scene, cam, sun, labelR, orbit, aniso: renderer.capabilities.getMaxAnisotropy() };
}

// ---------------------------------------------------------------- textures
let ANISO = 8;
export function setAniso(a) { ANISO = a; }
export function ctex(w, h, draw, { rep = false, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.ctx = g; return t;
}
export function kraft(g, w, h, seed, base = '#c49a6c') {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,60,30' : '240,210,165'},${0.035 + r() * 0.05})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  g.strokeStyle = 'rgba(80,50,20,.18)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
}
// six materials for a BoxGeometry carton: +x/-x ends, +y/-y top, +z/-z sides
export function cartonMats(base = '#c49a6c', seed = 11) {
  const tape = 'rgba(214,180,128,0.95)';
  const top = ctex(512, 256, (g, w, h) => { kraft(g, w, h, seed, base); g.fillStyle = tape; g.fillRect(0, h / 2 - 22, w, 44); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, h / 2 - 22, w, 6); });
  const end = ctex(256, 256, (g, w, h) => { kraft(g, w, h, seed + 1, base); g.fillStyle = tape; g.fillRect(w / 2 - 26, 0, 52, h * 0.3); });
  const side = ctex(512, 256, (g, w, h) => {
    kraft(g, w, h, seed + 2, base);
    g.fillStyle = '#f7f5ef'; g.fillRect(w * 0.58, h * 0.26, w * 0.34, h * 0.5); g.fillStyle = '#222';
    for (let i = 0, x = w * 0.61; x < w * 0.89; i++) { const bw = (i * 7) % 3 + 1; g.fillRect(x, h * 0.5, bw * 1.6, h * 0.2); x += bw * 1.6 + 2.4; }
    g.fillRect(w * 0.61, h * 0.32, w * 0.2, 6); g.fillStyle = 'rgba(60,40,20,.55)'; g.font = 'bold 34px Arial'; g.fillText('↑↑', w * 0.1, h * 0.55);
  });
  return [end, end, top, top, side, side].map((t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.82 }));
}
// retail product packs (for each picks): coloured printed boxes
export function productMats(hue, seed = 3) {
  const t = ctex(256, 256, (g, w, h) => {
    const r = rng(seed); g.fillStyle = `hsl(${hue},55%,52%)`; g.fillRect(0, 0, w, h);
    g.fillStyle = `hsl(${hue},60%,34%)`; g.fillRect(0, h * 0.62, w, h * 0.38);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(w * 0.12, h * 0.16, w * 0.76, h * 0.26);
    g.fillStyle = `hsl(${hue},45%,30%)`; for (let i = 0; i < 3; i++) g.fillRect(w * 0.18, h * (0.21 + i * 0.065), w * (0.3 + r() * 0.35), h * 0.035);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w * 0.75, h * 0.8, w * 0.1, 0, 7); g.fill();
  });
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
}
export const meshTex = () => ctex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.fillRect(i * 32, 0, 3, h); g.fillRect(0, i * 32, w, 3); } }, { rep: true, srgb: false });
export const beltTex = (col = '#3c4855') => ctex(128, 256, (g, w, h) => { const r = rng(5); g.fillStyle = col; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = `rgba(0,0,0,${0.16 + r() * 0.08})`; g.fillRect(0, y, w, 2); } }, { rep: true });
export const hazardTex = () => ctex(128, 128, (g, w, h) => { g.fillStyle = '#ffc323'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 32, 0); g.lineTo(i * 64 + 160, h); g.lineTo(i * 64 + 128, h); g.closePath(); g.fill(); } }, { rep: true });

// ---------------------------------------------------------------- materials
export const std = (color, rough = 0.5, metal = 0.1, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...x });
export const lamp = (c) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.28), emissive: c, emissiveIntensity: 0, roughness: 0.3 });
export function materials() {
  return {
    orange: std(0xf07c1b, 0.38, 0.12), orangeD: std(0xcf6310, 0.42, 0.12), motor: std(0x2a2f36, 0.42, 0.55),
    black: std(0x17191c, 0.62, 0.05), rubber: std(0x1c1d20, 0.85, 0), steel: std(0xa9b1ba, 0.32, 0.85), galv: std(0xc3cad1, 0.34, 0.8), alu: std(0xd2d7dc, 0.28, 0.8),
    frame: std(0xc9ced3, 0.5, 0.35), ink: std(0x223143, 0.55, 0.3), dark: std(0x2c343d, 0.55, 0.4), grey: std(0x8a939c, 0.45, 0.5),
    yellow: std(0xffc323, 0.5, 0.12), red: std(0xe5484d, 0.45, 0.1), green: std(0x1fb37a, 0.5, 0.1), blue: std(0x2f6fd6, 0.5, 0.05), blueD: std(0x2458ad, 0.5, 0.05),
    tray: std(0x4a5663, 0.62, 0.05), trayLight: std(0x5d6a78, 0.6, 0.05), foam: std(0x2b2d31, 0.95, 0), white: std(0xf1f2f2, 0.5, 0.05),
    belt: std(0xffffff, 0.75, 0, { map: beltTex() }), mesh: std(0x8e9ba5, 0.55, 0.3, { alphaMap: meshTex(), transparent: true, alphaTest: 0.02, side: THREE.DoubleSide }),
    hazard: std(0xffffff, 0.55, 0.1, { map: hazardTex() }), glass: std(0x1b2a38, 0.08, 0.2), light: std(0xf7fafb, 0.3, 0, { emissive: 0xffffff, emissiveIntensity: 0.6 }),
    skin: std(0xc9a38a, 0.7, 0), hivis: std(0xd8e14a, 0.6, 0), navy: std(0x2a3442, 0.7, 0), mint: new THREE.MeshBasicMaterial({ color: 0x1ee3c4 }), screen: std(0x0f1820, 0.3, 0.1),
  };
}

// ---------------------------------------------------------------- geometry helpers
export const _up = V(0, 1, 0); const _v = V();
export function box(w, h, d, mat, x = 0, y = 0, z = 0, parent, o = {}) {
  const m = new THREE.Mesh(o.round ? new RoundedBoxGeometry(w, h, d, 2, o.round) : new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx;
  m.castShadow = o.cast ?? true; m.receiveShadow = true; if (parent) parent.add(m); return m;
}
export function cyl(r1, r2, h, mat, x = 0, y = 0, z = 0, parent, axis = 'y', seg = 20) {
  const g = new THREE.CylinderGeometry(r1, r2, h, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m;
}
export function beam(a, b, w, d, mat, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, a.distanceTo(b), d), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_up, _v.copy(b).sub(a).normalize());
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
export function stretch(mesh, a, b) { mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.quaternion.setFromUnitVectors(_up, _v.copy(b).sub(a).normalize()); mesh.scale.set(mesh.userData.r, a.distanceTo(b), mesh.userData.r); }
// merge static meshes by material: few draw calls
export function bake(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map(), kill = [];
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep || Array.isArray(o.material)) return;
    const key = o.material.uuid + (o.castShadow ? 'c' : '');
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups(); g.applyMatrix4(o.matrixWorld);
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, geos: [] });
    buckets.get(key).geos.push(g); kill.push(o);
  });
  kill.forEach((o) => o.parent.remove(o));
  for (const b of buckets.values()) { const m = new THREE.Mesh(mergeGeometries(b.geos, false), b.mat); m.castShadow = b.cast; m.receiveShadow = true; group.add(m); }
}
// instanced rollers: list of [x, y, z, length, axis('x'|'z'), radius]
export function rollers(list, mat, parent) {
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 14), mat, Math.max(1, list.length));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = V(), s = V(), e = new THREE.Euler();
  list.forEach((r, i) => { const rad = r[5] ?? 0.03; e.set(r[4] === 'z' ? Math.PI / 2 : 0, r[6] || 0, r[4] === 'x' ? Math.PI / 2 : 0, 'YXZ'); q.setFromEuler(e); p.set(r[0], r[1], r[2]); s.set(rad, r[3], rad); m.compose(p, q, s); im.setMatrixAt(i, m); });
  im.count = list.length; im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}
// instanced boxes for many moving items; set(i, x, y, z, ry, sx, sy, sz)
export function boxes(n, mat, parent, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; parent.add(im);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = V(), s = V(), e = new THREE.Euler();
  let k = 0;
  return {
    im, begin() { k = 0; },
    put(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0) { if (k >= n) return; e.set(rx, ry, 0, 'YXZ'); q.setFromEuler(e); p.set(x, y, z); s.set(sx, sy, sz); m.compose(p, q, s); im.setMatrixAt(k++, m); },
    end() { im.count = k; im.instanceMatrix.needsUpdate = true; },
  };
}

// ---------------------------------------------------------------- conveyors
// straight roller conveyor between (x0,z0) and (x1,z1) on the floor plane, top at 'top'
export function rollerConveyor(G, M, rl, x0, z0, x1, z1, w, top, { pitch = 0.1, legs = 1.4, r = 0.025, frame = M.ink, guide = false } = {}) {
  const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0), g = new THREE.Group();
  g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = -ang; G.add(g);
  const fy = top - r - 0.055;
  for (const s of [-1, 1]) { box(len, 0.11, 0.04, frame, 0, fy, s * (w / 2 + 0.02), g); if (guide) box(len - 0.1, 0.035, 0.012, M.galv, 0, top + 0.05, s * (w / 2 - 0.005), g); }
  const n = Math.max(2, Math.round(len / legs) + 1);
  for (let i = 0; i < n; i++) { const u = -len / 2 + 0.08 + (len - 0.16) * i / (n - 1); for (const s of [-1, 1]) { box(0.045, fy - 0.06, 0.045, M.steel, u, (fy - 0.06) / 2, s * (w / 2 - 0.02), g); box(0.1, 0.02, 0.09, frame, u, 0.01, s * (w / 2 - 0.02), g); } box(0.035, 0.035, w, frame, u, 0.18, 0, g); }
  const c = Math.cos(ang), s = Math.sin(ang);
  for (let u = -len / 2 + pitch / 2; u < len / 2; u += pitch) rl.push([(x0 + x1) / 2 + u * c, top - r, (z0 + z1) / 2 + u * s, w - 0.02, 'z', r, -ang]);
  return g;
}
// curved roller section (quarter or half turn) centred at (cx, cz), mid radius R, angles a0..a1
export function rollerCurve(G, M, rl, cx, cz, R, a0, a1, w, top, { pitch = 0.1, r = 0.025, frame = M.ink } = {}) {
  const fy = top - r - 0.055, n = Math.max(6, Math.round(Math.abs(a1 - a0) * R / pitch));
  for (const s of [-1, 1]) {
    const rr = R + s * (w / 2 + 0.02), seg = Math.max(8, Math.round(Math.abs(a1 - a0) * rr / 0.12));
    for (let i = 0; i < seg; i++) { const aa = lerp(a0, a1, i / seg), ab = lerp(a0, a1, (i + 1) / seg); hseg(G, [cx + rr * Math.cos(aa), cz + rr * Math.sin(aa)], [cx + rr * Math.cos(ab), cz + rr * Math.sin(ab)], fy, 0.04, 0.11, frame); }
  }
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, (i + 0.5) / (n + 1)); rl.push([cx + R * Math.cos(a), top - r, cz + R * Math.sin(a), w - 0.02, 'z', r, -(a + Math.PI / 2)]); }
  for (let i = 0; i < 3; i++) { const a = lerp(a0, a1, (i + 0.5) / 3); for (const s of [-1, 1]) { const rr = R + s * (w / 2 - 0.02); box(0.045, fy - 0.06, 0.045, M.steel, cx + rr * Math.cos(a), (fy - 0.06) / 2, cz + rr * Math.sin(a), G); } }
}
export function hseg(G, a, b, y, w, h, mat) {           // horizontal bar between two floor points at height y
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), m = box(len, h, w, mat, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, G);
  m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); return m;
}
// belt conveyor with scrolling texture; returns the belt mesh (animate map.offset.x)
export function beltConveyor(G, DYN, M, x0, z0, x1, z1, w, top, { legs = 1.3, beltMat = null } = {}) {
  const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0), g = new THREE.Group();
  g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = -ang; G.add(g);
  for (const s of [-1, 1]) box(len, 0.12, 0.04, M.ink, 0, top - 0.06, s * (w / 2 + 0.02), g);
  box(len, 0.02, w, M.black, 0, top - 0.08, 0, g);
  for (const u of [-len / 2, len / 2]) cyl(0.05, 0.05, w, M.galv, u, top - 0.05, 0, g, 'z');
  const n = Math.max(2, Math.round(len / legs) + 1);
  for (let i = 0; i < n; i++) { const u = -len / 2 + 0.1 + (len - 0.2) * i / (n - 1); for (const s of [-1, 1]) { box(0.045, top - 0.12, 0.045, M.steel, u, (top - 0.12) / 2, s * (w / 2 - 0.02), g); box(0.1, 0.02, 0.09, M.ink, u, 0.01, s * (w / 2 - 0.02), g); } }
  const geo = new THREE.PlaneGeometry(len, w - 0.02); geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 0.5, uv.getY(i));
  const mat = beltMat || new THREE.MeshStandardMaterial({ map: beltTex(), roughness: 0.75 });
  const m = new THREE.Mesh(geo, mat); m.position.set((x0 + x1) / 2, top, (z0 + z1) / 2); m.rotation.y = -ang; m.receiveShadow = true; DYN.add(m);
  return m;
}

// ---------------------------------------------------------------- guarding
export function fencePanel(G, M, x0, z0, x1, z1, { y0 = 0.09, y1 = 2.0, framed = M.grey } = {}) {
  const len = Math.hypot(x1 - x0, z1 - z0), grp = new THREE.Group();
  grp.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); grp.rotation.y = -Math.atan2(z1 - z0, x1 - x0); G.add(grp);
  const h = y1 - y0, w = len - 0.06;
  box(w, 0.03, 0.035, framed, 0, y0, 0, grp); box(w, 0.03, 0.035, framed, 0, y1, 0, grp);
  for (const s of [-1, 1]) box(0.034, h, 0.034, framed, s * w / 2, (y0 + y1) / 2, 0, grp);
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 0.2, uv.getY(i) * h / 0.2);
  const m = new THREE.Mesh(g, M.mesh); m.position.y = (y0 + y1) / 2; m.castShadow = false; grp.add(m);
  return grp;
}
export function fencePost(G, M, x, z, h = 2.1) { box(0.065, h, 0.065, M.yellow, x, h / 2, z, G); box(0.07, 0.016, 0.07, M.dark, x, h + 0.008, z, G); box(0.14, 0.06, 0.14, M.steel, x, 0.03, z, G); }
export function fenceRun(G, M, x0, z0, x1, z1, { max = 1.5, h = 2.0 } = {}) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(len / max));
  for (let i = 0; i <= n; i++) fencePost(G, M, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, h + 0.1);
  for (let i = 0; i < n; i++) fencePanel(G, M, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n, { y1: h });
}
export function lightCurtain(S, DYN, M, x0, z0, x1, z1, h) {
  for (const [x, z] of [[x0, z0], [x1, z1]]) { box(0.06, h, 0.06, M.ink, x, h / 2, z, S); box(0.018, h - 0.15, 0.026, M.black, x, h / 2, z, S); box(0.14, 0.03, 0.14, M.steel, x, 0.015, z, S); }
  const pts = []; for (let y = 0.17; y < h - 0.08; y += 0.095) pts.push(x0, y, z0, x1, y, z1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xff3029, transparent: true, opacity: 0.3, depthWrite: false })); DYN.add(lines);
  const mute = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 14), lamp(0xffffff)); mute.position.set(x0, h + 0.05, z0); DYN.add(mute);
  return { set(muted) { lines.visible = !muted; mute.material.emissiveIntensity = muted ? 2.4 : 0; } };
}

// ---------------------------------------------------------------- loads
export function palletGeometry() {                 // 1.2 x 1.0 blue plastic pallet, origin at bottom centre
  const parts = [], add = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(g.toNonIndexed()); };
  for (const v of [-0.44, 0, 0.44]) { add(1.2, 0.03, 0.12, 0, 0.015, v); for (const u of [-0.52, 0, 0.52]) add(0.14, 0.09, 0.12, u, 0.075, v); }
  for (const v of [-0.43, -0.215, 0, 0.215, 0.43]) add(1.2, 0.03, 0.14, 0, 0.135, v);
  return mergeGeometries(parts, false);
}
// plastic tray / tote shell geometry, origin at bottom centre; L along x, W along z
export function shellGeometry(L, W, H, t = 0.012, { ribs = true, compartments = null } = {}) {
  const parts = [], add = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(g.toNonIndexed()); };
  add(L, t, W, 0, t / 2, 0);
  add(L, H, t, 0, H / 2, W / 2 - t / 2); add(L, H, t, 0, H / 2, -W / 2 + t / 2);
  add(t, H, W, L / 2 - t / 2, H / 2, 0); add(t, H, W, -L / 2 + t / 2, H / 2, 0);
  add(L + 0.01, 0.02, t * 2.2, 0, H - 0.01, W / 2); add(L + 0.01, 0.02, t * 2.2, 0, H - 0.01, -W / 2);
  add(t * 2.2, 0.02, W + 0.01, L / 2, H - 0.01, 0); add(t * 2.2, 0.02, W + 0.01, -L / 2, H - 0.01, 0);
  if (ribs) for (const u of [-0.25, 0, 0.25]) { add(0.012, H * 0.7, 0.006, u * L, H * 0.42, W / 2 + 0.004); add(0.012, H * 0.7, 0.006, u * L, H * 0.42, -W / 2 - 0.004); }
  if (compartments) { const [nx, nz] = compartments; for (let i = 1; i < nx; i++) add(0.008, H * 0.85, W - 2 * t, -L / 2 + L * i / nx, H * 0.43, 0); for (let j = 1; j < nz; j++) add(L - 2 * t, H * 0.85, 0.008, 0, H * 0.43, -W / 2 + W * j / nz); }
  return mergeGeometries(parts, false);
}

// ---------------------------------------------------------------- people (stand and walk only)
export function person(M, { vest = M.hivis, helmet = false } = {}) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { box(0.13, 0.82, 0.14, M.navy, 0, 0.47, s * 0.09, g, { round: 0.04 }); box(0.26, 0.08, 0.12, M.black, 0.05, 0.04, s * 0.09, g, { round: 0.03 }); }
  box(0.24, 0.2, 0.36, M.navy, 0, 0.92, 0, g, { round: 0.06 });
  box(0.25, 0.52, 0.4, vest, 0, 1.25, 0, g, { round: 0.09 });
  for (const s of [-1, 1]) { box(0.1, 0.5, 0.1, vest, 0.02, 1.22, s * 0.25, g, { round: 0.04 }); box(0.08, 0.09, 0.08, M.skin, 0.03, 0.93, s * 0.25, g, { round: 0.03 }); }
  cyl(0.05, 0.055, 0.08, M.skin, 0, 1.55, 0, g, 'y', 12);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), M.skin); head.position.set(0, 1.68, 0); head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), helmet ? M.white : M.dark); hair.position.set(-0.01, 1.69, 0); hair.castShadow = true; g.add(hair);
  return g;                                        // faces +x
}

// ---------------------------------------------------------------- labels
// tags avoid one another and a screen rectangle (the panel); call layout() each frame after the camera moves
export function labeller(parent) {
  const tags = [];
  return {
    tags,
    add(name, pos, prio = 1) { const el = document.createElement('div'); el.className = 'tag'; el.style.top = '0'; el.style.left = '0'; el.textContent = name; const o = new CSS2DObject(el); o.position.copy(pos); parent.add(o); const t = { o, el, prio, name, on: true }; tags.push(t); return t; },
    layout(cam, W, H, avoid = null, on = true, maxDist = 1e9) {
      const used = [], p = V();
      for (const t of tags.slice().sort((a, b) => a.prio - b.prio)) {
        if (!on || !t.on) { t.o.visible = false; continue; }
        p.copy(t.o.position); t.o.parent.localToWorld(p); const d = p.distanceTo(cam.position); p.project(cam);
        const x = (p.x + 1) * W / 2, y = (1 - p.y) * H / 2, w = (t.w = t.el.offsetWidth || t.w || t.el.textContent.length * 7.5 + 24), h = 22;   // a hidden tag measures 0: keep its last width
        let ok = p.z < 1 && d < maxDist && x > w / 2 && x < W - w / 2 && y > 12 && y < H - 12;
        if (ok && avoid) for (const a of (Array.isArray(avoid) ? avoid : [avoid])) if (a && x + w / 2 > a.left && x - w / 2 < a.right && y + h > a.top && y - h < a.bottom) { ok = false; break; }
        if (ok) for (const q of used) if (Math.abs(q.x - x) < (q.w + w) / 2 + 4 && Math.abs(q.y - y) < h + 3) { ok = false; break; }
        t.o.visible = ok; if (ok) used.push({ x, y, w });
      }
    },
  };
}
export const TAG_CSS = `.lbls{position:absolute;inset:0;pointer-events:none;z-index:1}.lbls .tag{font:600 11.5px Inter,system-ui,sans-serif;color:#193653;background:#ffffffee;border:1px solid #acbac7;border-radius:8px;padding:3px 8px;white-space:nowrap;box-shadow:0 2px 6px #263f5614;transform:translateY(-14px)}@media(max-width:720px){.lbls .tag{font-size:10px;padding:2px 6px}}`;

// floor slab with a canvas texture drawn by draw(g, X, Y, ppm, w, h)
export function floor(scene, x0, x1, z0, z1, draw, { base = '#e3e6e9', ppm = isMobile ? 40 : 56 } = {}) {
  const tex = ctex(Math.round((x1 - x0) * ppm), Math.round((z1 - z0) * ppm), (g, w, h) => {
    const X = (x) => (x - x0) * ppm, Y = (z) => (z - z0) * ppm, r = rng(3);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h / 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '90,100,110'},${r() * 0.045})`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let x = Math.ceil(x0); x <= x1; x++) { g.fillStyle = 'rgba(70,80,90,.07)'; g.fillRect(X(x), 0, 1, h); }
    for (let z = Math.ceil(z0); z <= z1; z++) { g.fillStyle = 'rgba(70,80,90,.07)'; g.fillRect(0, Y(z), w, 1); }
    if (draw) draw(g, X, Y, ppm, w, h);
  });
  const b = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), std(new THREE.Color(base).getHex(), 0.9, 0)); b.rotation.x = -Math.PI / 2; b.position.y = -0.004; b.receiveShadow = true; scene.add(b);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  s.rotation.x = -Math.PI / 2; s.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); s.receiveShadow = true; scene.add(s);
}
export function floorHatch(g, X, Y, ppm, w, h, x0, z0, x1, z1) {
  g.save(); g.beginPath(); g.rect(X(x0), Y(z0), (x1 - x0) * ppm, (z1 - z0) * ppm); g.clip(); g.fillStyle = '#ffc323'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1b1b1b'; const s = 0.2 * ppm; for (let k = -h; k < w + h; k += 2 * s) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + s, 0); g.lineTo(k + s + h, h); g.lineTo(k + h, h); g.closePath(); g.fill(); } g.restore();
}
export function floorLine(g, X, Y, ppm, x0, z0, x1, z1, wd = 0.08, col = '#f0b51c') { g.strokeStyle = col; g.lineWidth = wd * ppm; g.beginPath(); g.moveTo(X(x0), Y(z0)); g.lineTo(X(x1), Y(z1)); g.stroke(); }
