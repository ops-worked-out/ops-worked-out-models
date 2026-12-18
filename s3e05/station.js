// S3E05 goods-to-person picking: conveyor loop, nine stations, order totes. Synthetic DC-2 data.
// Everything is a pure function of time t on a 54 s cycle: one line every 18 s per station, three lines per order tote.
import { THREE, setup, setAniso, materials, box, cyl, beam, bake, rollers, boxes, rollerConveyor, rollerCurve, beltConveyor, fenceRun, fencePanel,
  shellGeometry, productMats, person, labeller, floor, floorHatch, floorLine, lamp, ctex, V, ease, lerp, mod, clamp01, trap, TAG_CSS } from '../assets/ow3d.js';

const wide = document.body.dataset.mode === 'bank';
const canvas = document.getElementById('clipc'), stage = document.getElementById('stage');
const { renderer, scene, cam, labelR, orbit, aniso } = setup({ canvas, background: 0xeef1f4, shadowBox: 15, sunPos: [-6, 15, 10] });
setAniso(aniso); stage.appendChild(labelR.domElement);
document.head.insertAdjacentHTML('beforeend', `<style>${TAG_CSS}</style>`);
const M = materials();

// ---------------------------------------------------------------- layout (metres; x along the row, +z towards the operators)
const N = 9, PX = 2.6, xs = (s) => (s - 4) * PX;
const xin = (s) => xs(s) - 0.78, xout = (s) => xs(s) - 0.08, xput = (s) => xs(s) + 0.55, xdst = (s) => xs(s) + 1.0;
const ZN = -1.75, ZF = -2.6, TOP = 0.9, XW = -12.2, XE = 12.0, V_LANE = 0.5, PERIOD = 2.0, LOOP = 54;
const Z_PRES = 0.25, Z_Q1 = -0.2, Z_Q2 = -0.65, Z_LANE0 = -1.1, Z_OP = 1.0;
const Z_PUT = 0.45, PUT_TOP = 0.78, Z_PIV = 0.15;
const Z_TAKE = -0.62, TAKE_TOP = 0.38, V_TAKE = 0.6, X_PACK = 13.0;
const CH_END = [-0.27, TAKE_TOP + 0.03], PHI = Math.atan2(PUT_TOP - CH_END[1], Z_PIV - CH_END[0]), CH_LEN = Math.hypot(PUT_TOP - CH_END[1], Z_PIV - CH_END[0]);
const TRAY = { L: 0.6, W: 0.4, H: 0.14 }, TOTE = { L: 0.4, W: 0.6, H: 0.3 };
const RTURN = (ZN - ZF) / 2, ZC = (ZN + ZF) / 2, FY = 1.9, FZ0 = -0.15, FZ1 = 0.62;

const S = new THREE.Group(), F = new THREE.Group(), DYN = new THREE.Group(); scene.add(S, F, DYN);
const RL = [];

// ---------------------------------------------------------------- floor
floor(scene, -16, 16, -5, 4.2, (g, X, Y, ppm, w, h) => {
  g.fillStyle = 'rgba(62,140,88,.16)'; g.fillRect(X(-12.2), Y(1.62), 25.4 * ppm, 1.06 * ppm);
  floorLine(g, X, Y, ppm, -12.2, 1.58, 13.2, 1.58); floorLine(g, X, Y, ppm, -12.2, 2.72, 13.2, 2.72);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `bold ${0.24 * ppm}px Inter, Arial`; g.textAlign = 'center';
  for (const x of [-7.8, 0, 7.8]) g.fillText('OPERATOR AISLE', X(x), Y(2.24));
  floorHatch(g, X, Y, ppm, w, h, XW - 0.15, -3.1, XW, -1.3);
  floorHatch(g, X, Y, ppm, w, h, X_PACK - 0.15, -1.1, X_PACK, -0.15);
});

// ---------------------------------------------------------------- loop: near lane east, east turn, far lane west
rollerConveyor(S, M, RL, XW, ZN, XE, ZN, 0.5, TOP);
rollerConveyor(S, M, RL, XW, ZF, XE, ZF, 0.5, TOP);
rollerCurve(S, M, RL, XE, ZC, RTURN, -Math.PI / 2, Math.PI / 2, 0.5, TOP, { pitch: 0.09 });
function tunnel(x0, x1, z0, z1, h) {
  for (const z of [z0, z1]) box(x1 - x0, h, 0.04, M.frame, (x0 + x1) / 2, h / 2, z, S);
  box(x1 - x0, 0.05, z1 - z0, M.frame, (x0 + x1) / 2, h, (z0 + z1) / 2, S);
  const xe = Math.abs(x0) > Math.abs(x1) ? x1 : x0;
  for (const z of [z0, z1]) box(0.06, h, 0.06, M.yellow, xe, h / 2, z, S); box(0.06, 0.06, z1 - z0, M.yellow, xe, h, (z0 + z1) / 2, S);
  const n = Math.round((z1 - z0) / 0.12); for (let i = 0; i < n; i++) box(0.016, h * 0.62, 0.1, M.dark, xe, h * 0.69, z0 + (i + 0.5) * (z1 - z0) / n, S, { cast: false });
}
tunnel(XW - 1.7, XW, -3.0, -1.35, 1.75);                                    // to and from the case buffer (S3E04)
// loop guard: mesh on all sides; at each station the lanes pass under a header panel
{
  const zg = -1.45, h = 2.0, gaps = [];
  for (let s = 0; s < N; s++) gaps.push([xin(s) - 0.4, xout(s) + 0.4]);
  let x = XW + 0.1;
  for (const [a, b] of gaps) { if (a - x > 0.3) fenceRun(F, M, x, zg, a, zg, { max: 1.5, h }); x = b; }
  fenceRun(F, M, x, zg, XE + 0.65, zg, { max: 1.5, h });
  fenceRun(F, M, XE + 0.65, zg, XE + 0.65, -2.95, { h }); fenceRun(F, M, XW + 0.1, -2.95, XE + 0.65, -2.95, { max: 1.6, h });
  for (const [a, b] of gaps) fencePanel(F, M, a, zg, b, zg, { y0: 1.3, y1: h });
  box(XE - XW, 0.008, 0.008, M.red, (XE + XW) / 2, 1.12, ZN + 0.27, S, { cast: false });  // pull-cord e-stop
  for (let x2 = XW + 1; x2 < XE; x2 += 4) { box(0.07, 0.1, 0.05, M.yellow, x2, 1.12, ZN + 0.27, S); }
}

// ---------------------------------------------------------------- stations
const HMI = [], TILT = [], CHUTE_RL = [];
const toteShell = shellGeometry(TOTE.L, TOTE.W, TOTE.H, 0.012);
for (let s = 0; s < N; s++) {
  const x = xs(s);
  // source tray lanes: infeed (queue and presentation) and outfeed (back to the loop)
  rollerConveyor(S, M, RL, xin(s), -1.45, xin(s), 0.58, 0.68, TOP, { pitch: 0.09, guide: true });
  rollerConveyor(S, M, RL, xout(s), -1.45, xout(s), 0.58, 0.68, TOP, { pitch: 0.09, guide: true });
  for (const [xx, zz] of [[xin(s), ZN], [xout(s), ZN], [xin(s), Z_PRES], [xout(s), Z_PRES]]) for (const k of [-0.14, 0, 0.14]) box(0.62, 0.012, 0.03, M.black, xx, TOP + 0.003, zz + k, S, { cast: false });
  box(xout(s) - xin(s) + 0.74, 0.1, 0.035, M.yellow, (xin(s) + xout(s)) / 2, TOP + 0.04, 0.6, S);      // front stop rail
  // order tote: spur under the destacker, tilt table at the put position, chute to the takeaway
  rollerConveyor(S, M, RL, xput(s) + 0.24, Z_PUT, xdst(s) + 0.26, Z_PUT, 0.62, PUT_TOP, { pitch: 0.08, legs: 0.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.04, PUT_TOP + 1.0, 0.04, M.steel, xdst(s) + sx * 0.23, (PUT_TOP + 1.0) / 2, Z_PUT + sz * 0.35, S);
  for (const sz of [-1, 1]) box(0.5, 0.04, 0.04, M.steel, xdst(s), PUT_TOP + 1.0, Z_PUT + sz * 0.35, S);
  for (const sx of [-1, 1]) box(0.04, 0.04, 0.74, M.steel, xdst(s) + sx * 0.23, PUT_TOP + 0.36, Z_PUT, S);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(toteShell, M.blue); m.position.set(xdst(s), PUT_TOP + 0.35 + i * 0.06, Z_PUT); m.castShadow = true; S.add(m); }
  box(0.12, 0.2, 0.1, M.dark, xdst(s) + 0.3, PUT_TOP + 0.5, Z_PUT + 0.2, S);
  // tilt table pivots on its back edge
  const tg = new THREE.Group(); tg.position.set(xput(s), PUT_TOP, Z_PIV); tg.userData.keep = true; DYN.add(tg);
  box(0.46, 0.045, 0.62, M.ink, 0, -0.045, 0.3, tg); for (let i = 0; i < 6; i++) cyl(0.02, 0.02, 0.42, M.galv, 0, -0.02, 0.06 + i * 0.1, tg, 'x', 12);
  TILT.push(tg);
  for (const sx of [-1, 1]) { box(0.04, PUT_TOP - 0.07, 0.04, M.steel, xput(s) + sx * 0.2, (PUT_TOP - 0.07) / 2, Z_PIV + 0.02, S); box(0.04, PUT_TOP - 0.1, 0.04, M.steel, xput(s) + sx * 0.2, (PUT_TOP - 0.1) / 2, 0.72, S); }
  cyl(0.025, 0.025, 0.5, M.galv, xput(s), PUT_TOP - 0.06, Z_PIV, S, 'x', 14);
  cyl(0.022, 0.03, 0.42, M.motor, xput(s), PUT_TOP - 0.32, 0.6, S, 'y', 12);                                  // tilt cylinder
  for (const sx of [-1, 1]) beam(V(xput(s) + sx * 0.215, PUT_TOP - 0.03, Z_PIV), V(xput(s) + sx * 0.215, CH_END[1] - 0.03, CH_END[0]), 0.03, 0.06, M.ink, S);
  for (let d = 0.08; d < CH_LEN - 0.03; d += 0.085) CHUTE_RL.push([xput(s), PUT_TOP - d * Math.sin(PHI) - 0.024, Z_PIV - d * Math.cos(PHI), 0.4, 'x', 0.02]);
  for (const sx of [-1, 1]) box(0.035, CH_END[1] - 0.03, 0.035, M.steel, xput(s) + sx * 0.215, (CH_END[1] - 0.03) / 2, CH_END[0] + 0.02, S);
  // light frame: columns behind the lanes, cantilevers forward over the presentation and put positions
  for (const sx of [-1, 1]) {
    const px = x + sx * 1.25; box(0.06, FY, 0.06, M.frame, px, FY / 2, FZ0, S); box(0.14, 0.02, 0.14, M.ink, px, 0.01, FZ0, S);
    box(0.06, 0.06, FZ1 - FZ0, M.frame, px, FY, (FZ0 + FZ1) / 2, S);
  }
  box(2.56, 0.06, 0.06, M.frame, x, FY, FZ0, S); box(2.56, 0.06, 0.06, M.frame, x, FY, FZ1, S);
  for (const xx of [xin(s) - 0.28, xin(s) + 0.28, xput(s) - 0.16, xput(s) + 0.16]) box(0.018, FY - 1.52, 0.018, M.steel, xx, (FY + 1.52) / 2, FZ1 - 0.06, S);
  box(0.64, 0.06, 0.07, M.ink, xin(s), 1.5, FZ1 - 0.06, S);
  box(0.36, 0.06, 0.07, M.ink, xput(s), 1.5, FZ1 - 0.06, S);
  // HMI
  box(0.025, FY - 1.62, 0.025, M.frame, x - 0.15, (FY + 1.62) / 2, FZ1 - 0.04, S);
  const scr = new THREE.Group(); scr.position.set(x - 0.15, 1.5, FZ1 - 0.02); scr.rotation.x = -0.28; S.add(scr);
  box(0.34, 0.24, 0.04, M.ink, 0, 0, 0, scr, { round: 0.01 });
  const tex = ctex(256, 176, () => {}), sm = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  sm.position.z = 0.021; sm.userData.keep = true; scr.add(sm); HMI.push(tex);
  // e-stop post, anti-fatigue mat, divider guard between stations
  box(0.05, 1.0, 0.05, M.yellow, xput(s) + 0.42, 0.5, 0.9, S); box(0.09, 0.09, 0.07, M.yellow, xput(s) + 0.42, 1.04, 0.9, S); cyl(0.028, 0.032, 0.035, M.red, xput(s) + 0.42, 1.04, 0.95, S, 'z', 16);
  box(1.0, 0.015, 0.6, M.black, x - 0.2, 0.0075, Z_OP + 0.02, S, { cast: false });
  if (s > 0) fencePanel(F, M, x - PX / 2, -1.4, x - PX / 2, 0.56, { y0: 0.8, y1: 1.75 });
}
// takeaway to packing, low under the source lanes
const takeBelt = beltConveyor(S, DYN, M, xput(0) - 0.6, Z_TAKE, X_PACK + 0.6, Z_TAKE, 0.7, TAKE_TOP, { legs: 1.6 });
tunnel(X_PACK, X_PACK + 1.6, Z_TAKE - 0.55, Z_TAKE + 0.55, 1.2);
rollers(RL, M.galv, S); rollers(CHUTE_RL, M.galv, S);
bake(S); bake(F);

// operators stand at their stations; the pick is shown by the lights, the item and its path
for (let s = 0; s < N; s++) { const p = person(M); p.position.set(xs(s) - 0.2, 0.015, Z_OP); p.rotation.y = Math.PI / 2; DYN.add(p); }

// ---------------------------------------------------------------- moving pieces
const trays = boxes(170, M.tray, DYN, shellGeometry(TRAY.L, TRAY.W, TRAY.H, 0.012, { compartments: [2, 2] }));
const totes = boxes(90, M.blue, DYN, toteShell);
const prods = [28, 205, 350, 140].map((h, i) => boxes(700, productMats(h, i + 3), DYN));
const ITEM = { sx: 0.055, sy: 0.09, sz: 0.085 };
const lights = [];
for (let s = 0; s < N; s++) {
  const fz = FZ1 - 0.06 + 0.036;
  const pick = [-0.15, 0.15].map((dx) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.034, 0.01), lamp(0x1ee3c4)); m.position.set(xin(s) + dx, 1.5, fz); DYN.add(m); return m; });
  const put = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.034, 0.01), lamp(0x3d8bff)); put.position.set(xput(s) - 0.05, 1.5, fz); DYN.add(put);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 18), lamp(0x1fb37a)); btn.rotation.x = Math.PI / 2; btn.position.set(xput(s) + 0.12, 1.5, fz + 0.005); DYN.add(btn);
  const spot = new THREE.Group(); spot.userData.keep = true; DYN.add(spot);
  for (const [w, d, x0, z0] of [[0.28, 0.014, 0, -0.088], [0.28, 0.014, 0, 0.088], [0.014, 0.19, -0.133, 0], [0.014, 0.19, 0.133, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.008, d), M.mint); b.position.set(x0, 0, z0); spot.add(b); }
  lights.push({ pick, put, btn, spot });
}
const beads = boxes(14 * N, M.mint, DYN, new THREE.SphereGeometry(0.017, 10, 8)); beads.im.castShadow = false;

// ---------------------------------------------------------------- timeline (pure functions of t)
// Tray k leaves the buffer at 2k s and goes to station k mod 9. Times below are seconds after it diverts.
const P = { q2: 2.2, toQ1: [18, 19.2], toPres: [36, 37.2], lightOn: 37.8, move: [44, 46], putOn: 46.2, confirm: [49.4, 50.5], toOut: [51, 52.2], outRun: [52.2, 54.4], merge: [54.4, 55.4] };
const DIV = trap(Z_Q2 - ZN, 0.9, 3.0);                               // right-angle transfer: quick start so the next tray clears
const divertT = (k) => PERIOD * k + (xin(mod(k, N)) - XW) / V_LANE;
function turnPos(x0, d) {
  const a = XE - x0, b = Math.PI * RTURN;
  if (d < a) return { x: x0 + d, z: ZN };
  if (d < a + b) { const th = (d - a) / RTURN; return { x: XE + RTURN * Math.sin(th), z: ZN - RTURN * (1 - Math.cos(th)), ry: th }; }
  const x = XE - (d - a - b); return x < XW - 1.6 ? null : { x, z: ZF };
}
function trayAt(k, t) {
  const s = mod(k, N), tIn = PERIOD * k; if (t < tIn) return null;
  const u = t - divertT(k), R = (a, b, u0, u1) => lerp(a, b, ease((u - u0) / (u1 - u0)));
  if (u < 0) return { x: XW + V_LANE * (t - tIn), z: ZN, s, ph: 'lane' };
  if (u < P.q2) return { x: xin(s), z: ZN + DIV.s(u), s, ph: 'in' };
  if (u < P.toQ1[0]) return { x: xin(s), z: Z_Q2, s, ph: 'q' };
  if (u < P.toQ1[1]) return { x: xin(s), z: R(Z_Q2, Z_Q1, ...P.toQ1), s, ph: 'q' };
  if (u < P.toPres[0]) return { x: xin(s), z: Z_Q1, s, ph: 'q' };
  if (u < P.toPres[1]) return { x: xin(s), z: R(Z_Q1, Z_PRES, ...P.toPres), s, ph: 'pres', u };
  if (u < P.toOut[0]) return { x: xin(s), z: Z_PRES, s, ph: 'pres', u };
  if (u < P.toOut[1]) return { x: R(xin(s), xout(s), ...P.toOut), z: Z_PRES, s, ph: 'back', u };
  if (u < P.outRun[1]) return { x: xout(s), z: R(Z_PRES, Z_LANE0, ...P.outRun), s, ph: 'back' };
  if (u < P.merge[1]) return { x: xout(s), z: R(Z_LANE0, ZN, ...P.merge), s, ph: 'back' };
  const q = turnPos(xout(s), V_LANE * (u - P.merge[1])); return q && { ...q, s, ph: 'back' };
}
// Order totes: three lines a tote. OFF staggers the stations so totes leave at different times.
const OFF = [0, 1, 2, 0, 1, 2, 0, 1, 2];
const lineIdx = (k) => Math.floor(k / N) + OFF[mod(k, N)];          // running line count at that station
const slotOf = (k) => mod(lineIdx(k), 3), toteOf = (k) => Math.floor(lineIdx(k) / 3);
const kOf = (s, line) => (line - OFF[s]) * N + s;
const toteRelease = (s, j) => divertT(kOf(s, 3 * j + 2)) + P.confirm[1] + 0.4;
const TA = 0.9, TB = 1.0, TC = 0.5;                                 // tilt, slide, land
function tiltAngle(s, t) {                                           // tilt table angle at time t
  const j = Math.floor((t - toteRelease(s, 0)) / LOOP), tr = toteRelease(s, j), u = t - tr;
  if (u < 0) return 0; if (u < TA) return PHI * ease(u / TA); if (u < TA + TB) return PHI; if (u < 2 * TA + TB) return PHI * (1 - ease((u - TA - TB) / TA)); return 0;
}
function totePos(s, j, t) {
  const tr = toteRelease(s, j), tp = toteRelease(s, j - 1);
  if (t < tp + 0.5) return null;
  if (t < tp + 1.3) return { x: xdst(s), y: lerp(PUT_TOP + 0.35, PUT_TOP, ease((t - tp - 0.5) / 0.8)), z: Z_PUT, rx: 0 };
  if (t < tp + 3.3) return { x: xdst(s), y: PUT_TOP, z: Z_PUT, rx: 0 };
  if (t < tp + 4.9) return { x: lerp(xdst(s), xput(s), ease((t - tp - 3.3) / 1.6)), y: PUT_TOP, z: Z_PUT, rx: 0 };
  if (t < tr) return { x: xput(s), y: PUT_TOP, z: Z_PUT, rx: 0 };
  const u = t - tr, c = Math.cos(PHI), sn = Math.sin(PHI);
  if (u < TA) { const a = PHI * ease(u / TA); return { x: xput(s), y: PUT_TOP + 0.3 * Math.sin(a), z: Z_PIV + 0.3 * Math.cos(a), rx: -a }; }
  if (u < TA + TB) { const d = CH_LEN * ((u - TA) / TB) ** 2, r = 0.3 - d; return { x: xput(s), y: PUT_TOP + r * sn, z: Z_PIV + r * c, rx: -PHI }; }
  const r0 = 0.3 - CH_LEN, y0 = PUT_TOP + r0 * sn, z0 = Z_PIV + r0 * c;
  if (u < TA + TB + TC) { const e = ease((u - TA - TB) / TC); return { x: xput(s), y: lerp(y0, TAKE_TOP, e), z: lerp(z0, Z_TAKE, e), rx: -PHI * (1 - e) }; }
  const x = xput(s) + V_TAKE * (u - TA - TB - TC); return x > X_PACK + 0.5 ? null : { x, y: TAKE_TOP, z: Z_TAKE, rx: 0 };
}
const comp = (c) => [c % 2 ? 0.15 : -0.15, c > 1 ? 0.1 : -0.1];
function putItem(c, x, y, z, rx = 0, dx = 0, dy = 0, dz = 0) {
  const cy = Math.cos(rx), sy = Math.sin(rx);
  prods[c].put(x + dx, y + dy * cy - dz * sy, z + dy * sy + dz * cy, 0, ITEM.sx, ITEM.sy, ITEM.sz, rx);
}
function presented(s, t) {                                           // tray at the presentation position (or the one indexing in)
  const kMax = Math.floor(t / PERIOD);
  for (let k = kMax; k > kMax - 60; k--) { if (mod(k, N) !== s) continue; const u = t - divertT(k); if (u >= P.toPres[0] && u < P.toPres[0] + 18) return k; }
  return null;
}

function draw(t) {
  trays.begin(); totes.begin(); prods.forEach((p) => p.begin());
  beads.begin();
  for (const L of lights) { L.pick.forEach((m) => { m.material.emissiveIntensity = 0; }); L.put.material.emissiveIntensity = 0; L.btn.material.emissiveIntensity = 0.12; L.spot.visible = false; }
  const kMax = Math.floor(t / PERIOD);
  for (let k = kMax - 95; k <= kMax; k++) {
    const p = trayAt(k, t); if (!p) continue;
    trays.put(p.x, TOP, p.z, p.ry || 0);
    const c = mod(k, 4), L = lights[p.s], u = p.u ?? -1;
    const taken = p.ph === 'back' || (p.ph === 'pres' && u >= P.move[0]);
    const cr = Math.cos(p.ry || 0), sr = Math.sin(p.ry || 0);
    for (let cc = 0; cc < 4; cc++) { const [cx, cz] = comp(cc); for (let i = 0; i < 3; i++) { if (cc === c && i === 2 && taken) continue; const lx = cx + (i - 1) * 0.07; prods[cc].put(p.x + lx * cr + cz * sr, TOP + 0.012 + ITEM.sy / 2, p.z - lx * sr + cz * cr, p.ry || 0, ITEM.sx, ITEM.sy, ITEM.sz); } }
    if (p.ph === 'pres') {
      if (u >= P.lightOn && u < P.move[1]) { L.pick[c % 2].material.emissiveIntensity = 2.6; const [cx, cz] = comp(c); L.spot.position.set(p.x + cx, TOP + 0.146, p.z + cz); L.spot.visible = true; }
      if (u >= P.move[0] && u < P.move[1]) {
        const e = ease((u - P.move[0]) / (P.move[1] - P.move[0])), [cx, cz] = comp(c), sl = slotOf(k);
        const a = V(p.x + cx + 0.07, TOP + 0.06, p.z + cz), b = V(xput(p.s) + (sl - 1) * 0.11, PUT_TOP + 0.06, Z_PUT + (sl % 2 ? 0.1 : -0.1)), H = 0.32;
        const at = (f) => { const q = a.clone().lerp(b, f); q.y += Math.sin(f * Math.PI) * H; return q; };
        const q = at(e); putItem(c, q.x, q.y, q.z);
        for (let i = 1; i < 14; i++) { const f = i / 14; if (f > e - 0.03) break; const qq = at(f); beads.put(qq.x, qq.y, qq.z); }
      }
      if (u >= P.putOn && u < P.confirm[1]) L.put.material.emissiveIntensity = 2.4;
      if (u >= P.confirm[0] && u < P.confirm[1]) L.btn.material.emissiveIntensity = 2.8;
    }
  }
  beads.end();
  for (let s = 0; s < N; s++) {
    TILT[s].rotation.x = -tiltAngle(s, t);
    const jNow = Math.floor((t - toteRelease(s, 0)) / LOOP) + 1;
    for (let j = jNow - 5; j <= jNow + 1; j++) {
      const q = totePos(s, j, t); if (!q) continue;
      totes.put(q.x, q.y, q.z, 0, 1, 1, 1, q.rx);
      for (let sl = 0; sl < 3; sl++) {
        const k = kOf(s, 3 * j + sl); if (t < divertT(k) + P.move[1]) continue;
        putItem(mod(k, 4), q.x, q.y, q.z, q.rx, (sl - 1) * 0.11, 0.012 + ITEM.sy / 2, sl % 2 ? 0.1 : -0.1);
      }
    }
  }
  trays.end(); totes.end(); prods.forEach((p) => p.end());
  takeBelt.material.map.offset.x = -((V_TAKE * t / 0.5) % 1);
}
function drawHMI(t) {
  for (let s = 0; s < N; s++) {
    const g = HMI[s].userData.ctx, k = presented(s, t), u = k == null ? 0 : t - divertT(k);
    g.fillStyle = '#0f1820'; g.fillRect(0, 0, 256, 176); g.fillStyle = '#1d2b38'; g.fillRect(0, 0, 256, 34);
    g.fillStyle = '#e6edf3'; g.font = 'bold 18px Arial'; g.fillText(`STATION ${s + 1}`, 10, 24);
    let msg = 'TRAY IN', col = '#9fb2c3';
    if (k != null && u >= P.lightOn && u < P.putOn) { msg = 'PICK 1'; col = '#1ee3c4'; } else if (k != null && u >= P.putOn && u < P.confirm[1]) { msg = 'PUT 1'; col = '#5aa2ff'; } else if (k != null && u >= P.confirm[1]) { msg = 'DONE'; col = '#1fb37a'; }
    g.fillStyle = col; g.font = 'bold 44px Arial'; g.fillText(msg, 12, 96);
    g.fillStyle = '#9fb2c3'; g.font = '17px Arial'; g.fillText(`Order tote · line ${k == null ? 1 : slotOf(k) + 1} of 3`, 12, 146);
    HMI[s].needsUpdate = true;
  }
}

// ---------------------------------------------------------------- labels
const lab = labeller(DYN), F4 = 4, x4 = xs(F4);
if (wide) {
  lab.add('Case buffer (S3E04)', V(XW + 0.4, 2.35, -2.2), 0);
  lab.add('Conveyor loop', V(-5.2, 1.3, ZF), 1);
  lab.add('Station queue', V(xin(2), 1.4, Z_Q2), 2);
  lab.add('Operator', V(xs(6) - 0.2, 2.0, Z_OP), 2);
  lab.add('Order tote', V(xput(3), 1.4, Z_PUT), 3);
  lab.add('Takeaway to packing', V(X_PACK + 0.8, 1.45, Z_TAKE), 1);
  lab.add('Guarded loop', V(2.6, 2.2, -1.45), 3);
} else {
  lab.add('Source tray', V(xin(F4) - 0.15, 1.2, Z_PRES), 0);
  lab.add('Pick light', V(xin(F4) - 0.2, 1.62, FZ1), 1);
  lab.add('Order tote', V(xput(F4), 1.18, Z_PUT + 0.2), 0);
  lab.add('Put light and confirm', V(xput(F4) + 0.1, 1.62, FZ1), 1);
  lab.add('Tote destacker', V(xdst(F4), 1.95, Z_PUT), 2);
  lab.add('Queue', V(xin(F4), 1.2, Z_Q2), 2);
  lab.add('Back to the loop', V(xout(F4), 1.2, -0.75), 2);
  lab.add('Tote chute', V(xput(F4) + 0.25, 0.55, -0.05), 3);
  lab.add('Takeaway to packing', V(x4 + 1.62, 0.6, Z_TAKE), 3);
  lab.add('Operator', V(x4 - 0.2, 1.95, Z_OP), 3);
}

// ---------------------------------------------------------------- camera, UI, loop
const $ = (id) => document.getElementById(id);
const T0 = 400;                                                       // start in steady state
let simT = T0, playing = true, labelsOn = true, last = performance.now();
function reset() {
  const a = stage.clientWidth / stage.clientHeight, por = a < 1;
  const [p, q] = wide ? (por ? [[-14.5, 9.6, 8.2], [-1.2, 0.2, -0.9]] : [[-2.0, 12.6, 18.2], [0.9, 0.0, -0.9]])
    : (por ? [[x4 - 1.9, 4.9, 4.9], [x4 - 0.05, 0.8, -0.1]] : [[x4 - 1.25, 3.75, 3.45], [x4 - 0.02, 0.85, -0.08]]);
  cam.position.set(...p); orbit.target.set(...q); fit();
}
function fit() {
  const w = stage.clientWidth, h = stage.clientHeight, a = w / h; renderer.setSize(w, h, false); labelR.setSize(w, h);
  cam.aspect = a; cam.fov = a < 1 ? 52 : 36; cam.updateProjectionMatrix(); orbit.update();
}
orbit.minDistance = wide ? 4 : 1.0; orbit.maxDistance = wide ? 48 : 14;
function status(t) {
  if (wide) return 'Nine stations · trays loop from the case buffer · order totes to packing';
  const k = presented(F4, t); if (k == null) return 'Bring · next tray indexing in';
  const u = t - divertT(k), sl = slotOf(k) + 1;
  if (u < P.lightOn) return `Bring · source tray at waist height · line ${sl} of 3`;
  if (u < P.putOn) return `Pick · the light shows the item · line ${sl} of 3`;
  if (u < P.confirm[1]) return `Put and confirm · into the order tote · line ${sl} of 3`;
  return sl === 3 ? 'Return · tray back to the loop · full tote to packing' : 'Return · tray rides the loop back to the buffer';
}
let lastHMI = -9;
function render() {
  draw(simT);
  if (Math.abs(simT - lastHMI) > 0.2) { drawHMI(simT); lastHMI = simT; }
  orbit.update(); cam.updateMatrixWorld();
  lab.layout(cam, stage.clientWidth, stage.clientHeight, null, labelsOn, wide ? 70 : 9);
  $('status').textContent = status(simT);
  if (document.activeElement !== $('seek')) $('seek').value = mod(simT - T0, LOOP);
  renderer.render(scene, cam); labelR.render(scene, cam);
}
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (playing && !document.hidden) simT += dt;
  render(); requestAnimationFrame(frame);
}
$('seek').max = LOOP;
$('play').onclick = () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; };
$('restart').onclick = () => { simT = T0; playing = true; $('play').textContent = 'Pause'; };
$('seek').oninput = () => { simT = T0 + LOOP * Math.floor((simT - T0) / LOOP) + (+$('seek').value); playing = false; $('play').textContent = 'Play'; };
$('reset').onclick = () => { touched = false; reset(); };
$('labels').onclick = () => { labelsOn = !labelsOn; $('labels').textContent = labelsOn ? 'Labels on' : 'Labels off'; };
let touched = false; orbit.addEventListener('start', () => { touched = true; });
new ResizeObserver(() => { if (touched) fit(); else reset(); }).observe(stage);
document.addEventListener('visibilitychange', () => { last = performance.now(); });
reset();
window.__m = { setT: (t) => { simT = t; }, pause: () => { playing = false; }, render, trayAt, totePos, toteRelease, tiltAngle, divertT, presented, slotOf,
  info: () => renderer.info.render, cam, orbit, P, N, xs, xin, xout, xput, xdst, LOOP, T0, PHI, CH_LEN, CH_END, consts: { ZN, ZF, XW, XE, TOP, PUT_TOP, Z_PUT, Z_TAKE, TAKE_TOP, X_PACK, V_TAKE, Z_PRES, Z_Q1, Z_Q2 } };
requestAnimationFrame(frame);
