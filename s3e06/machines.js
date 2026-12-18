// S3E06 VLM, horizontal carousel and cube storage. Synthetic DC-2 data; sizes are teaching assumptions.
// Each machine is posed by pose(t), t from 0 to 1 over one retrieval cycle.
import { THREE, setup, setAniso, materials, box, cyl, beam, bake, boxes, fenceRun, fencePanel, lightCurtain, shellGeometry, cartonMats, productMats,
  person, labeller, floor, floorHatch, floorLine, lamp, ctex, hseg, V, lerp, clamp01, mergeGeometries, TAG_CSS } from '../assets/ow3d.js';

const mode = +document.body.dataset.mode;
const canvas = document.getElementById('clipc'), stage = document.getElementById('stage');
const { renderer, scene, cam, labelR, orbit, aniso } = setup({ canvas, background: 0xeef1f4, shadowBox: [8, 7, 7][mode], sunPos: [[8, 16, 9], [-5, 12, 9], [7, 15, 9]][mode] });
setAniso(aniso); stage.appendChild(labelR.domElement);
document.head.insertAdjacentHTML('beforeend', `<style>${TAG_CSS}</style>`);
const M = materials();
const E = (t, a, b) => { const u = clamp01((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const lab = labeller(scene);
const S = new THREE.Group(), DYN = new THREE.Group(); scene.add(S, DYN);
const whitePanel = M.white, bluePanel = M.blue;

function screen(g, x, y, z, ry = 0, text = 'TRAY 19') {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; g.add(grp);
  box(0.38, 0.28, 0.05, M.ink, 0, 0, 0, grp, { round: 0.012 });
  const t = ctex(256, 176, (c) => { c.fillStyle = '#0f1820'; c.fillRect(0, 0, 256, 176); c.fillStyle = '#1d2b38'; c.fillRect(0, 0, 256, 34); c.fillStyle = '#e6edf3'; c.font = 'bold 18px Arial'; c.fillText('DC-2 · SLOW MOVERS', 10, 24); c.fillStyle = '#1ee3c4'; c.font = 'bold 40px Arial'; c.fillText(text, 12, 96); c.fillStyle = '#9fb2c3'; c.font = '17px Arial'; c.fillText('Pick 1 · confirm', 12, 146); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.23), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.z = 0.026; m.userData.keep = true; grp.add(m);
  return grp;
}
function beacon(g, x, y, z) {                      // stack light: green over amber over red
  cyl(0.012, 0.012, 0.2, M.steel, x, y + 0.1, z, g, 'y', 10);
  const cols = [0xe5484d, 0xffc323, 0x1fb37a], L = [];
  cols.forEach((c, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 18), lamp(c)); m.position.set(x, y + 0.24 + i * 0.065, z); DYN.add(m); L.push(m); });
  box(0.075, 0.02, 0.075, M.dark, x, y + 0.42, z, g);
  return L;
}
const cartonGeoMats = cartonMats('#c49a6c', 21), cartonGeoMats2 = cartonMats('#b58a5f', 37);

// =================================================================== vertical lift module
function buildVLM() {
  const TW = 2.41, TD = 0.69, PITCH = 0.36, LEVEL = 18, Y0 = 0.97, ZF = 0.8, ZR = -0.8, ZO = 1.26, HTOP = 10.55;
  const yR = (i) => 0.29 + PITCH * i, yF = (i) => 1.59 + PITCH * i, HIGH = yR(LEVEL);
  floor(scene, -4, 4, -3, 5, (g, X, Y, ppm, w, h) => {
    g.fillStyle = 'rgba(62,140,88,.16)'; g.fillRect(X(-1.4), Y(1.6), 2.8 * ppm, 1.25 * ppm);
    floorLine(g, X, Y, ppm, -1.6, 1.55, -1.6, 3.0); floorLine(g, X, Y, ppm, 1.6, 1.55, 1.6, 3.0); floorLine(g, X, Y, ppm, -1.6, 3.0, 1.6, 3.0);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `bold ${0.16 * ppm}px Inter, Arial`; g.textAlign = 'center'; g.fillText('OPERATOR', X(0), Y(2.5));
  });
  // structure: columns, rear panel, top, base
  box(2.84, 0.2, 2.5, M.dark, 0, 0.1, 0, S);
  for (const x of [-1.31, 1.31]) {
    for (const z of [-1.18, -0.4, 0.4, 1.18]) box(0.09, 10.4, 0.075, M.grey, x, 5.3, z, S);
    box(0.1, 10.4, 0.17, M.blue, x, 5.3, 0, S);                     // lift guide column
    box(0.02, 10.0, 0.05, M.black, x + Math.sign(x) * 0.07, 5.3, -0.1, S); box(0.02, 10.0, 0.05, M.black, x + Math.sign(x) * 0.07, 5.3, 0.1, S); // toothed belts
    for (let y = 0.6; y < 10.4; y += 1.4) box(0.06, 0.05, 2.36, M.grey, x, y, 0, S);
  }
  box(2.78, 0.04, 2.44, M.white, 0, 10.5, 0, S);
  box(2.7, 10.3, 0.05, M.white, 0, 5.35, -1.218, S);
  for (let y = 1.2; y < 10.4; y += 1.2) box(2.7, 0.02, 0.012, M.steel, 0, y, -1.19, S, { cast: false });
  box(2.6, 0.18, 0.3, M.motor, 0, 10.36, 0, S); cyl(0.12, 0.12, 0.32, M.motor, 1.05, 10.36, 0.28, S, 'z', 18); box(0.3, 0.22, 0.22, M.orangeD, 1.05, 10.36, 0.48, S);
  cyl(0.04, 0.04, 2.7, M.steel, 0, 10.2, 0, S, 'x', 14);
  // tray ledges, both columns
  const ledge = boxes(110, M.black, S); ledge.begin();
  for (let i = 0; i < 25; i++) for (const [z, y] of [[ZR, yR(i)], [ZF, yF(i)]]) for (const a of [-1, 1]) ledge.put(a * 1.16, y - 0.024, z, 0, 0.13, 0.045, 0.7);
  ledge.end(); ledge.im.frustumCulled = true; ledge.im.computeBoundingSphere();
  // trays: steel pans with four bulky items each
  const panGeo = (() => { const g = shellGeometry(TW, TD, 0.065, 0.01, { ribs: false }); return g; })();
  const pans = boxes(50, M.galv, S, panGeo), ctn = boxes(160, cartonGeoMats, S), ctn2 = boxes(80, cartonGeoMats2, S), prd = [205, 350].map((h, i) => boxes(40, productMats(h, 9 + i), S));
  const fillTray = (sink, x0, y, z, seed) => {
    for (let j = 0; j < 4; j++) {
      const x = x0 - 0.865 + 0.576 * j, h = 0.17 + 0.025 * ((j + seed) % 4), kind = (j * 7 + seed * 3) % 5;
      const T = kind === 4 ? prd[(seed + j) % 2] : kind % 2 ? ctn2 : ctn;
      (sink || T).put(x, y + 0.01 + h / 2, z, 0, 0.52, h, kind === 4 ? 0.42 : 0.56);
    }
  };
  pans.begin(); ctn.begin(); ctn2.begin(); prd.forEach((p) => p.begin());
  for (let i = 0; i < 25; i++) for (const [z, y, rear] of [[ZR, yR(i), 1], [ZF, yF(i), 0]]) { if (rear && i === LEVEL) continue; pans.put(0, y, z); fillTray(null, 0, y, z, i * 2 + rear); }
  pans.end(); ctn.end(); ctn2.end(); prd.forEach((p) => p.end());
  for (const im of [pans, ctn, ctn2, ...prd]) { im.im.frustumCulled = true; im.im.computeBoundingSphere(); }
  // the requested tray (orange pan) and its items, in its own group
  const load = new THREE.Group(); load.userData.keep = true; DYN.add(load);
  const pan = new THREE.Mesh(panGeo, M.orange); pan.castShadow = pan.receiveShadow = true; load.add(pan);
  for (let j = 0; j < 4; j++) {
    const h = 0.17 + 0.025 * ((j + 36) % 4), m = new THREE.Mesh(new THREE.BoxGeometry(0.52, h, 0.56), j === 1 ? cartonGeoMats2 : cartonGeoMats);
    m.position.set(-0.865 + 0.576 * j, 0.01 + h / 2, 0); m.castShadow = true; load.add(m);
  }
  const lbl = box(0.2, 0.07, 0.006, M.white, -0.5, 0.035, TD / 2 + 0.004, load);
  // lift carriage with extractor
  const car = new THREE.Group(); car.userData.keep = true; DYN.add(car);
  box(2.49, 0.07, 0.74, M.ink, 0, -0.07, 0, car); for (const k of [-1, 1]) { box(0.08, 0.5, 0.74, M.orange, k * 1.215, 0.13, 0, car); box(0.18, 0.12, 0.3, M.motor, k * 1.12, -0.05, 0, car); }
  for (const k of [-1, 1]) box(2.3, 0.03, 0.03, M.steel, 0, -0.02, k * 0.33, car);
  cyl(0.05, 0.05, 0.16, M.motor, 0.9, -0.14, 0.25, car, 'y', 14);
  const hook = box(0.1, 0.08, 0.06, M.yellow, -1.0, 0.0, 0, DYN); hook.userData.keep = true;
  // access opening: counter, surround, light curtain, light bar, console, beacon
  box(2.74, 0.68, 0.16, M.white, 0, 0.54, 1.21, S); box(2.74, 0.06, 0.5, M.blue, 0, 0.9, 1.44, S);
  for (const k of [-1, 1]) box(0.1, 0.62, 0.42, M.white, k * 1.33, 1.24, 1.4, S);
  box(2.76, 0.12, 0.44, M.white, 0, 1.6, 1.4, S); box(2.76, 0.025, 0.02, M.blue, 0, 1.55, 1.625, S);
  for (const k of [-1, 1]) for (const z of [1.25, 1.55]) box(0.04, 0.04, 0.04, M.steel, k * 1.05, 0.93, z, S);
  const curtain = { L: [] };
  for (const k of [-1, 1]) { box(0.05, 0.6, 0.05, M.black, k * 1.25, 1.24, 1.61, S); box(0.022, 0.55, 0.012, M.red, k * 1.225, 1.24, 1.64, S, { cast: false }); }
  const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.012), lamp(0x1ee3c4)); ptr.position.set(-0.29, 1.535, 1.63); DYN.add(ptr);
  box(2.5, 0.04, 0.03, M.ink, 0, 1.535, 1.625, S);
  const con = new THREE.Group(); S.add(con); box(0.05, 0.5, 0.05, M.grey, 1.62, 1.25, 1.55, con); screen(con, 1.62, 1.55, 1.6, -0.35, 'TRAY 19');
  const bcn = beacon(S, 1.25, 1.66, 1.2);
  // cabinet shell (cabinet view only)
  const body = new THREE.Group(); scene.add(body);
  for (const k of [-1, 1]) { box(0.045, 10.3, 2.44, M.white, k * 1.385, 5.35, 0, body); for (let i = 0; i < 6; i++) box(0.012, 0.018, 2.44, M.steel, k * 1.41, 1.8 + 1.72 * i, 0, body, { cast: false }); }
  box(2.79, 8.85, 0.06, M.white, 0, 6.08, 1.22, body); box(2.79, 0.26, 0.04, M.blue, 0, 1.78, 1.25, body);
  for (let i = 0; i < 5; i++) box(2.79, 0.012, 0.012, M.steel, 0, 2.6 + i * 1.6, 1.255, body, { cast: false });
  bake(S); bake(car); bake(body);
  const op = person(M); op.position.set(-0.45, 0.015, 2.15); op.rotation.y = Math.PI / 2; DYN.add(op);
  lab.add('Rear tray column', V(0, 9.4, ZR - 0.2), 2); lab.add('Front tray column', V(0, 8.0, ZF + 0.3), 2);
  lab.add('Lift with tray extractor', V(1.2, 0, 0), 0); lab.add('Access opening', V(0, 1.75, 1.7), 1);
  lab.add('Light curtain', V(1.25, 1.1, 1.75), 3); lab.add('Position light', V(-0.75, 1.62, 1.7), 3); lab.add('Operator', V(-0.45, 1.95, 2.15), 3);
  const liftTag = lab.tags[2];
  return {
    dur: 14500, porK: [0.62, 1.5, 0.62],
    views: [[[15.6, 7.0, 13.2], [0, 5.25, 0.3]], [[3.5, 2.5, 4.8], [-0.05, 1.15, 0.85]], [[12.8, 6.8, 16.0], [0, 5.25, 0.4]]],
    onView(v) { body.visible = v === 2; lab.tags[0].on = lab.tags[1].on = lab.tags[2].on = v !== 2; },
    pose(t) {
      const y = Y0 + (HIGH - Y0) * (E(t, 0, 0.23) - E(t, 0.39, 0.72)), z = ZR * (1 - E(t, 0.24, 0.38)) + ZO * E(t, 0.73, 0.94);
      car.position.set(0, y, 0);
      const ty = t < 0.39 ? HIGH : y; load.position.set(0, ty, z);
      hook.position.set(-1.05, ty + 0.06, t < 0.24 ? 0 : t < 0.39 ? z - TD / 2 - 0.04 : t < 0.73 ? -TD / 2 - 0.04 : z - TD / 2 - 0.04);
      if (t >= 0.73) hook.position.z = Math.min(z - TD / 2 - 0.04, 0.4);
      liftTag.o.position.set(1.3, y + 0.45, 0);
      const done = t >= 0.94; ptr.material.emissiveIntensity = done ? 2.6 : 0;
      bcn[2].material.emissiveIntensity = done ? 2.2 : 0; bcn[1].material.emissiveIntensity = done ? 0 : 1.8; bcn[0].material.emissiveIntensity = 0;
    },
    status: (t) => t < 0.23 ? 'Lift rises' : t < 0.39 ? 'Tray extraction' : t < 0.72 ? 'Lift descends' : t < 0.94 ? 'Tray transfer' : 'Tray presented',
  };
}

// =================================================================== horizontal carousel
function buildCarousel() {
  const H2 = 2.42, R = 1.23, L = 4 * H2 + 2 * Math.PI * R, NC = 24, PITCH = L / NC, LV = 6, LEVEL = 2;
  function point(d) {                                // centreline position and heading of a carrier at path distance d
    d = ((d % L) + L) % L;
    if (d < 2 * H2) return [d - H2, R, 0];
    d -= 2 * H2; if (d < Math.PI * R) return [H2 + R * Math.sin(d / R), R * Math.cos(d / R), d / R];
    d -= Math.PI * R; if (d < 2 * H2) return [H2 - d, -R, Math.PI];
    const a = (d - 2 * H2) / R + Math.PI; return [-H2 + R * Math.sin(a), R * Math.cos(a), a];
  }
  floor(scene, -6, 6, -3.5, 5, (g, X, Y, ppm) => {
    g.fillStyle = 'rgba(62,140,88,.16)'; g.fillRect(X(-0.9), Y(2.05), 1.8 * ppm, 1.2 * ppm);
    floorLine(g, X, Y, ppm, -4.2, 1.98, -0.75, 1.98); floorLine(g, X, Y, ppm, 0.75, 1.98, 4.2, 1.98);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `bold ${0.15 * ppm}px Inter, Arial`; g.textAlign = 'center'; g.fillText('PICK FACE', X(0), Y(2.95));
  });
  // overhead track and bottom guide along the loop
  const pts = []; for (let i = 0; i <= 160; i++) { const [x, z] = point(i * L / 160); pts.push([x, z]); }
  for (let i = 0; i < 160; i++) { hseg(S, pts[i], pts[i + 1], 2.42, 0.14, 0.1, M.grey); hseg(S, pts[i], pts[i + 1], 0.06, 0.12, 0.06, M.dark); }
  // portal frames carry the track
  for (const x of [-3.9, -1.3, 1.3, 3.9]) for (const z of [-1.75, 1.75]) { box(0.1, 2.6, 0.1, M.grey, x, 1.3, z, S); box(0.22, 0.02, 0.22, M.dark, x, 0.01, z, S); }
  for (const x of [-3.9, -1.3, 1.3, 3.9]) box(0.1, 0.1, 3.6, M.grey, x, 2.6, 0, S);
  for (const z of [-1.75, 1.75]) box(7.9, 0.12, 0.1, M.grey, 0, 2.62, z, S);
  for (const x of [-3.9, -1.3, 1.3, 3.9]) for (const z of [-R, R]) box(0.05, 0.16, 0.05, M.steel, x, 2.52, z, S);
  // drive at the west end
  box(0.5, 0.35, 0.4, M.motor, -H2 - 0.2, 2.82, 0, S); cyl(0.11, 0.11, 0.36, M.motor, -H2 - 0.2, 2.82, 0.38, S, 'z', 16); cyl(0.35, 0.35, 0.06, M.steel, -H2, 2.55, 0, S, 'y', 28);
  box(0.6, 0.5, 0.35, M.ink, -4.4, 1.6, -1.2, S); box(0.5, 0.35, 0.01, M.screen, -4.4, 1.65, -1.02, S, { cast: false });
  // guarding: mesh all round, pick window at the front centre
  const gx = 4.15, gz = 2.0;
  fenceRun(S, M, -gx, -gz, gx, -gz, { max: 1.4, h: 2.3 }); fenceRun(S, M, -gx, gz, -gx, -gz, { h: 2.3 }); fenceRun(S, M, gx, -gz, gx, gz, { h: 2.3 });
  fenceRun(S, M, -gx, gz, -0.62, gz, { max: 1.4, h: 2.3 }); fenceRun(S, M, 0.62, gz, gx, gz, { max: 1.4, h: 2.3 });
  fencePanel(S, M, -0.62, gz, 0.62, gz, { y0: 0.09, y1: 0.42 }); fencePanel(S, M, -0.62, gz, 0.62, gz, { y0: 2.15, y1: 2.3 });
  box(1.24, 0.05, 0.3, M.yellow, 0, 0.44, gz + 0.12, S);
  const lc = lightCurtain(S, DYN, M, -0.58, gz + 0.06, 0.58, gz + 0.06, 2.1);
  // pick light tree with one lamp per level
  box(0.07, 2.2, 0.07, M.ink, 0.72, 1.1, gz + 0.1, S);
  const lampY = (i) => 0.19 + i * 0.347 + 0.16;
  const tree = []; for (let i = 0; i < LV; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.03), lamp(0x1ee3c4)); m.position.set(0.72, lampY(i), gz + 0.15); DYN.add(m); tree.push(m); }
  box(0.05, 1.4, 0.05, M.grey, -0.95, 0.7, gz + 0.25, S); screen(S, -0.95, 1.5, gz + 0.3, 0.2, 'BIN 3 · 2');
  const bcn = beacon(S, 0.72, 2.2, gz + 0.1);
  // carriers: hanger, uprights, six wire shelves with bins; carrier 0 holds the requested items
  const binGeo = shellGeometry(0.4, 0.59, 0.29, 0.01), carriers = [];
  for (let j = 0; j < NC; j++) {
    const g = new THREE.Group(); g.userData.keep = true;
    box(0.36, 0.08, 0.2, M.dark, 0, 2.3, 0, g); cyl(0.04, 0.04, 0.12, M.black, 0, 2.38, 0, g, 'y', 12);
    for (const k of [-1, 1]) for (const zz of [-0.29, 0.29]) box(0.028, 2.14, 0.03, M.steel, k * 0.22, 1.23, zz, g);
    box(0.08, 0.06, 0.08, M.black, 0, 0.12, 0, g);
    for (let i = 0; i < LV; i++) {
      const y = 0.19 + i * 0.347; box(0.46, 0.025, 0.63, M.galv, 0, y, 0, g);
      const bm = new THREE.Mesh(binGeo, j === 0 ? M.orange : (j + i) % 3 ? M.blue : M.blueD); bm.position.set(0, y + 0.013, 0); bm.castShadow = true; g.add(bm);
      for (const [dx, dz, c] of [[-0.09, -0.12, (i + j) % 4], [0.09, 0.1, (i * 3 + j) % 4]]) { const pm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.16), PM[c]); pm.position.set(dx, y + 0.09, dz); g.add(pm); }
      if (j === 0) box(0.2, 0.07, 0.008, M.white, -0.06, y + 0.15, 0.3, g);
    }
    bake(g); DYN.add(g); carriers.push(g);
  }
  bake(S);
  const spot = new THREE.Group(); DYN.add(spot);
  for (const [w, h, x0, y0] of [[0.46, 0.014, 0, 0], [0.46, 0.014, 0, 0.32], [0.014, 0.32, -0.23, 0.16], [0.014, 0.32, 0.23, 0.16]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.01), M.mint); b.position.set(x0, y0, 0); spot.add(b); }
  const op = person(M); op.position.set(-0.32, 0.015, 2.7); op.rotation.y = Math.PI / 2; DYN.add(op);
  lab.add('Carrier · six bin levels', V(0, 2.55, R + 0.3), 1); lab.add('Overhead track and drive', V(-H2 - 0.2, 3.05, 0), 2);
  lab.add('Pick face', V(0, 2.25, gz + 0.1), 0); lab.add('Pick light', V(0.72, 0.15, gz + 0.2), 3); lab.add('Guard', V(3.0, 2.35, gz), 3); lab.add('Operator', V(-0.32, 1.95, 2.7), 3);
  const carTag = lab.tags[0];
  return {
    dur: 9000, porK: [1.9, 1.5],
    views: [[[4.6, 5.4, 8.2], [0, 1.0, 0.25]], [[1.75, 2.05, 4.6], [-0.1, 1.15, 1.25]]],
    pose(t) {
      const sh = 6 * PITCH * (1 - E(t, 0.04, 0.85));
      carriers.forEach((g, i) => { const [x, z, a] = point(H2 + i * PITCH - sh); g.position.set(x, 0, z); g.rotation.y = a; });
      const [cx, cz] = point(H2 - sh); carTag.o.position.set(cx, 2.55, cz + 0.3);
      const done = t >= 0.85; tree.forEach((m, i) => { m.material.emissiveIntensity = done && i === LEVEL ? 2.8 : 0; });
      spot.visible = done; spot.position.set(0, 0.19 + LEVEL * 0.347 + 0.005, R + 0.32);
      lc.set(false); bcn[2].material.emissiveIntensity = done ? 2.2 : 0; bcn[1].material.emissiveIntensity = done ? 0 : 1.8;
    },
    status: (t) => t < 0.85 ? 'Carrier indexing' : 'Carrier aligned',
  };
}
const PM = [28, 205, 350, 140].map((h, i) => productMats(h, i + 3));

// =================================================================== cube storage
function buildCube() {
  const dx = 0.46154, dz = 0.65, H = 5.51, NX = 10, NZ = 10, NL = 16, SRC = 3, ROW = 4;
  const X = (i) => (i - 4.5) * dx, Z = (j) => (j - 4.5) * dz, by = (k) => 0.115 + k * 0.33;
  const PX = X(11), PZ = Z(ROW), TOPB = by(15), LOWB = by(14), UP = H + 0.074, PORT_Y = 1.0;
  floor(scene, -5, 6.5, -5, 5, (g, Xf, Yf, ppm, w, h) => {
    g.fillStyle = 'rgba(62,140,88,.16)'; g.fillRect(Xf(3.35), Yf(PZ - 0.7), 1.2 * ppm, 1.4 * ppm);
    floorHatch(g, Xf, Yf, ppm, w, h, -2.75, -3.7, 2.75, -3.55); floorHatch(g, Xf, Yf, ppm, w, h, -2.75, 3.55, 2.75, 3.7);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `bold ${0.14 * ppm}px Inter, Arial`; g.textAlign = 'center'; g.fillText('PORT', Xf(3.95), Yf(PZ + 0.62));
  });
  // bins: 1,600 in 100 columns, 16 high; the two at the top of the source column move
  const bodyG = new THREE.BoxGeometry(0.4, 0.27, 0.594); bodyG.translate(0, 0.135, 0);
  const rimG = new THREE.BoxGeometry(0.42, 0.03, 0.61); rimG.translate(0, 0.28, 0);
  const binGeo = mergeGeometries([bodyG.toNonIndexed(), rimG.toNonIndexed()], false);
  const bins = new THREE.InstancedMesh(binGeo, std2(), NX * NZ * NL); bins.castShadow = bins.receiveShadow = true;
  const mtx = new THREE.Matrix4(), col = new THREE.Color(); let n = 0;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) for (let k = 0; k < NL; k++) {
    if (i === SRC && j === ROW && k >= 14) continue;
    mtx.makeTranslation(X(i), by(k), Z(j)); bins.setMatrixAt(n, mtx); bins.setColorAt(n, col.set((i + j + k) % 3 ? 0x6d8296 : 0x586c80)); n++;
  }
  bins.count = n; S.add(bins);
  // aluminium grid: uprights at every cell corner, top rails both ways, base frame
  const up = boxes(140, M.alu, S); up.begin();
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) up.put(X(i - 0.5), H / 2, Z(j - 0.5), 0, 0.03, H, 0.03);
  up.end();
  for (let i = 0; i <= NX; i++) { box(0.05, 0.08, dz * NZ + 0.05, M.steel, X(i - 0.5), H, 0, S); box(0.05, 0.05, dz * NZ, M.grey, X(i - 0.5), 0.03, 0, S); }
  for (let j = 0; j <= NZ; j++) { box(dx * NX + 0.05, 0.08, 0.05, M.galv, 0, H - 0.005, Z(j - 0.5), S); box(dx * NX, 0.05, 0.05, M.grey, 0, 0.03, Z(j - 0.5), S); }
  // rails out to the port column
  for (const k of [-1, 1]) box(dx * 2.05, 0.08, 0.05, M.galv, X(10.5), H - 0.005, PZ + k * dz / 2, S);
  box(0.05, 0.08, dz, M.steel, X(11.5), H, PZ, S); box(0.05, 0.08, dz, M.steel, X(10.5), H, PZ, S);
  for (const k of [-1, 1]) for (const x of [X(10.5), X(11.5)]) box(0.05, H, 0.05, M.alu, x, H / 2, PZ + k * dz / 2, S);
  // port: enclosed shaft down to a waist-high workstation facing +x
  box(0.5, H - 1.75, 0.02, M.white, PX, 1.75 + (H - 1.75) / 2, PZ - 0.33, S);
  const poly = new THREE.Mesh(new THREE.BoxGeometry(0.5, H - 1.75, 0.012), new THREE.MeshStandardMaterial({ color: 0xcfe3ee, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false }));
  poly.position.set(PX, 1.75 + (H - 1.75) / 2, PZ + 0.33); poly.userData.keep = true; S.add(poly);
  for (let y = 2.2; y < H; y += 0.9) box(0.5, 0.03, 0.03, M.white, PX, y, PZ + 0.335, S);
  box(0.02, H - 1.75, 0.66, M.white, PX - 0.26, 1.75 + (H - 1.75) / 2, PZ, S); box(0.02, H - 1.75, 0.66, M.white, PX + 0.26, 1.75 + (H - 1.75) / 2, PZ, S);
  box(0.66, 0.95, 0.8, M.ink, PX + 0.05, 0.475, PZ, S); box(0.7, 0.04, 0.84, M.blue, PX + 0.05, 0.97, PZ, S);
  for (const k of [-1, 1]) { box(0.6, 0.8, 0.03, M.white, PX + 0.05, 1.37, PZ + k * 0.41, S); box(0.05, 0.75, 0.05, M.yellow, PX + 0.33, 1.37, PZ + k * 0.4, S); }
  box(0.02, 0.5, 0.012, M.red, PX + 0.35, 1.37, PZ - 0.38, S, { cast: false }); box(0.02, 0.5, 0.012, M.red, PX + 0.35, 1.37, PZ + 0.38, S, { cast: false });
  box(0.08, 0.06, 0.84, M.white, PX + 0.34, 1.78, PZ, S); for (const k of [-1, 1]) box(0.66, 0.04, 0.1, M.white, PX + 0.05, 1.78, PZ + k * 0.37, S);   // frame round the shaft opening
  screen(S, PX + 0.42, 1.95, PZ + 0.3, Math.PI / 2 - 0.3, 'BIN 0412');
  const bcn = beacon(S, PX + 0.3, 1.8, PZ - 0.32);
  // perimeter guard: people stay outside the grid
  const gx = 2.57, gz = 3.62;
  fenceRun(S, M, -gx, -gz, gx, -gz, { max: 1.5 }); fenceRun(S, M, -gx, gz, gx, gz, { max: 1.5 }); fenceRun(S, M, -gx, -gz, -gx, gz, { max: 1.5 });
  fenceRun(S, M, gx, -gz, gx, gz, { max: 1.5 });
  box(0.3, 0.4, 0.2, M.yellow, -gx - 0.18, 1.2, 1.5, S); box(0.08, 0.08, 0.04, M.red, -gx - 0.18, 1.25, 1.62, S);       // gate lock and isolator
  bake(S);
  // robots: body, coloured lid, wheels, lifting gripper on four tapes
  function robot(lid) {
    const g = new THREE.Group(), grip = new THREE.Group(), tapes = [];
    box(0.42, 0.34, 0.6, M.white, 0, 0.27, 0, g, { round: 0.03 }); box(0.43, 0.05, 0.61, lid, 0, 0.46, 0, g, { round: 0.02 });
    box(0.3, 0.03, 0.44, M.dark, 0, 0.5, 0, g); box(0.07, 0.015, 0.1, M.green, 0.12, 0.52, 0.18, g);
    for (const a of [-1, 1]) for (const k of [-1, 1]) { cyl(0.04, 0.04, 0.025, M.black, a * 0.2, 0.045, k * 0.24, g, 'x', 14); box(0.03, 0.04, 0.05, M.dark, a * 0.19, 0.1, k * 0.24, g); }
    box(0.39, 0.035, 0.57, M.grey, 0, 0, 0, grip); for (const a of [-1, 1]) for (const k of [-1, 1]) box(0.03, 0.05, 0.03, M.yellow, a * 0.18, -0.03, k * 0.27, grip);
    for (const a of [-1, 1]) for (const k of [-1, 1]) { const tp = box(0.006, 1, 0.02, M.black, a * 0.15, 0, k * 0.21, DYN, { cast: false }); tapes.push(tp); }
    bake(g); bake(grip); DYN.add(g, grip);
    return { g, grip, tapes };
  }
  const binMesh = (c) => { const m = new THREE.Mesh(binGeo, c); m.castShadow = true; m.userData.keep = true; DYN.add(m); return m; };
  const rA = robot(M.blue), rB = robot(M.orange), rC = robot(M.blue), rD = robot(M.blue);
  const binA = binMesh(new THREE.MeshStandardMaterial({ color: 0x68829e, roughness: 0.6 })), binB = binMesh(M.orange);
  const place = (r, x, z, gy) => {                    // robot at (x, z) on the grid top; gripper at height gy (its underside)
    r.g.position.set(x, H, z); r.grip.position.set(x, gy + 0.018, z);
    r.tapes.forEach((tp, i) => { const top = H + 0.43, len = Math.max(0.01, top - gy - 0.03); tp.scale.y = len; tp.position.set(x + (i < 2 ? -0.15 : 0.15), gy + 0.03 + len / 2, z + (i % 2 ? 0.21 : -0.21)); });
  };
  place(rC, X(7), Z(1), H + 0.4); place(rD, X(1), Z(8), H + 0.4);
  const op = person(M); op.position.set(PX + 0.95, 0.015, PZ - 0.2); op.rotation.y = Math.PI; DYN.add(op);
  lab.add('Grid · 100 columns, 16 bins high', V(-2.4, H + 0.5, -3.0), 1);
  lab.add('Robot holds the top bin', V(0, 0, 0), 0); lab.add('Robot with the requested bin', V(0, 0, 0), 0);
  lab.add('Port', V(PX, 2.15, PZ), 0); lab.add('Perimeter guard', V(0.6, 2.15, gz), 3); lab.add('Operator', V(PX + 0.95, 1.95, PZ), 3);
  const tA = lab.tags[1], tB = lab.tags[2];
  return {
    dur: 18500, porK: [1.5, 1.4, 1.5],
    views: [[[9.2, 8.6, 9.2], [0.4, 2.7, 0]], [[3.8, 9.4, 5.8], [0.3, 5.4, -0.3]], [[6.2, 3.4, 4.4], [3.0, 2.0, -0.35]]],
    pose(t) {
      const xs = X(SRC);
      // robot A digs the top bin out of the source column and holds it three cells away
      const a = xs - 3 * dx * E(t, 0.165, 0.296), ya = TOPB + (UP - TOPB) * E(t, 0.083, 0.16);
      place(rA, a, PZ, ya + 0.3 + (UP - TOPB) * (1 - E(t, 0, 0.077)) * (t < 0.083 ? 1 : 0));
      binA.position.set(a, ya, PZ);
      // robot C works another row, so the grid is never idle
      place(rC, lerp(X(7), X(2), 0.5 - 0.5 * Math.cos(t * Math.PI * 2)), Z(1), H + 0.4);
      // robot B collects the requested bin and lowers it down the port shaft
      const b = X(8) + (xs - X(8)) * E(t, 0.293, 0.426) + (PX - xs) * E(t, 0.595, 0.78);
      const yb = LOWB + (UP - LOWB) * E(t, 0.51, 0.59) - (UP - PORT_Y) * E(t, 0.785, 0.972);
      place(rB, b, PZ, (t < 0.51 ? LOWB : yb) + 0.3 + (UP - LOWB) * (1 - E(t, 0.427, 0.505)) * (t < 0.51 ? 1 : 0));
      binB.position.set(t < 0.51 ? xs : b, yb, PZ);
      tA.o.position.set(a, H + 0.95, PZ - 0.35); tB.o.position.set(b, H + 0.95, PZ + 0.35);
      const done = t >= 0.972; bcn[2].material.emissiveIntensity = done ? 2.2 : 0; bcn[1].material.emissiveIntensity = done ? 0 : 1.8;
    },
    status: (t) => t < 0.29 ? 'Lift the top bin' : t < 0.51 ? 'Position the second robot' : t < 0.595 ? 'Raise the requested bin' : t < 0.78 ? 'Transfer to port' : 'Lower to port',
  };
}
function std2() { return new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.05 }); }

// =================================================================== page
const mach = [buildVLM, buildCarousel, buildCube][mode]();
const $ = (id) => document.getElementById(id);
let t = 0, play = true, slow = false, view = 0, labelsOn = true, last = performance.now(), touched = false;
function reset() {
  const a = stage.clientWidth / stage.clientHeight, [p, q] = mach.views[view], k = a < 1 ? mach.porK[view] : 1;
  const d = V(...p).sub(V(...q)).multiplyScalar(k); cam.position.copy(V(...q).add(d)); orbit.target.set(...q);
  mach.onView && mach.onView(view); fit();
}
function fit() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); labelR.setSize(w, h); cam.aspect = w / h; cam.fov = w / h < 1 ? 50 : 36; cam.updateProjectionMatrix(); orbit.update(); }
orbit.minDistance = 1.2; orbit.maxDistance = 40;
function run(b) { play = b; $('play').textContent = b ? 'Pause' : t >= 1 ? 'Replay' : 'Play'; }
function render() {
  mach.pose(t); orbit.update(); cam.updateMatrixWorld();
  lab.layout(cam, stage.clientWidth, stage.clientHeight, null, labelsOn, 60);
  $('status').textContent = mach.status(t); if (document.activeElement !== $('seek')) $('seek').value = t;
  renderer.render(scene, cam); labelR.render(scene, cam);
}
function frame(now) {
  const dt = Math.min(100, now - last); last = now;
  if (play && !document.hidden) { t = Math.min(1, t + dt / mach.dur * (slow ? 0.4 : 1)); if (t >= 1) run(false); }
  render(); requestAnimationFrame(frame);
}
$('play').onclick = () => { if (t >= 1) t = 0; run(!play); };
$('restart').onclick = () => { t = 0; run(true); };
$('reset').onclick = () => { touched = false; reset(); };
$('views').onchange = () => { view = +$('views').value; touched = false; reset(); };
$('speed').onclick = () => { slow = !slow; $('speed').textContent = slow ? 'Normal speed' : 'Slow motion'; };
$('seek').oninput = () => { t = +$('seek').value; run(false); };
$('labels').onclick = () => { labelsOn = !labelsOn; $('labels').textContent = labelsOn ? 'Labels on' : 'Labels off'; };
orbit.addEventListener('start', () => { touched = true; });
new ResizeObserver(() => { if (touched) fit(); else reset(); }).observe(stage);
document.addEventListener('visibilitychange', () => { last = performance.now(); });
reset();
window.__m = { setT: (x) => { t = x; }, pause: () => run(false), render, setView: (v) => { view = v; $('views').value = v; reset(); }, cam, orbit, info: () => renderer.info.render };
requestAnimationFrame(frame);
