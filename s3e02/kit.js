// Shared page runtime for the S3E02 inbound automation models: renderer in <main>, camera presets, labels,
// the playback footer (play, step, speed, seek, clock, restart) and a looping cycle clock. Each page supplies a model.
import { setup, setAniso, materials, labeller, V, TAG_CSS } from '../assets/ow3d.js';

export function page({ dur, views, marks = [], fmt, sun = {} }) {
  const main = document.querySelector('main'), holder = document.getElementById('canvas-container');
  const ctx = setup({ background: 0xedf2f5, shadowBox: sun.box || 18, sunPos: sun.pos || [8, 20, 12] });
  const { renderer, scene, cam, labelR, orbit, aniso } = ctx;
  if (sun.target) ctx.sun.target.position.set(...sun.target);
  setAniso(aniso); holder.appendChild(renderer.domElement); main.appendChild(labelR.domElement);
  document.head.insertAdjacentHTML('beforeend', `<style>${TAG_CSS}.lbls{position:absolute;inset:0;z-index:8}main .tools button.on{background:#14354c;color:#fff;border-radius:8px}main .tools button#btn-estop.on{background:#bc302c}@media (max-width:740px){main nav{right:8px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}main nav button{flex:none}main .tools{top:52px}}</style>`);
  const M = materials(), lab = labeller(scene);
  const $ = (id) => document.getElementById(id);
  const st = { t: 0, play: true, speed: +(($('speed') || {}).value || 1), labels: true, view: 'overview', touched: false, dur, onTick: null, frozen: false };
  // camera presets
  function fit() { const w = main.clientWidth, h = main.clientHeight; renderer.setSize(w, h, false); labelR.setSize(w, h); cam.aspect = w / h; cam.fov = w / h < 1 ? 52 : 38; cam.updateProjectionMatrix(); orbit.update(); }
  function setView(v) {
    st.view = v; const [p, q] = (typeof views[v] === 'function' ? views[v]() : views[v]) || views.overview, por = main.clientWidth < main.clientHeight;
    const k = por ? 1.55 : 1, d = V(...p).sub(V(...q)).multiplyScalar(k); cam.position.copy(V(...q).add(d)); orbit.target.set(...q);
    document.querySelectorAll('nav [data-cam]').forEach((b) => b.classList.toggle('on', b.dataset.cam === v)); fit();
  }
  document.querySelectorAll('nav [data-cam]').forEach((b) => { b.onclick = () => { st.touched = false; setView(b.dataset.cam); }; });
  orbit.addEventListener('start', () => { st.touched = true; });
  new ResizeObserver(() => { if (st.touched) fit(); else setView(st.view); }).observe(main);
  // footer
  const playBtn = $('play'), setPlay = (on) => { st.play = on; if (playBtn) playBtn.textContent = on ? 'Ⅱ Pause' : '▶ Play'; };
  if (playBtn) playBtn.onclick = () => setPlay(!st.play);
  if ($('step')) $('step').onclick = () => { setPlay(false); const u = st.t % st.dur, ms = (typeof marks === 'function' ? marks() : marks).concat([st.dur]), nx = ms.find((m) => m > u + 0.02); st.t += (nx ?? st.dur) - u; };
  if ($('speed')) $('speed').onchange = () => { st.speed = +$('speed').value; };
  if ($('restart')) $('restart').onclick = () => { st.t = 0; setPlay(true); };
  if ($('seek')) $('seek').oninput = () => { const base = Math.floor(st.t / st.dur) * st.dur; st.t = base + +$('seek').value; setPlay(false); };
  for (const id of ['btn-labels', 'tags']) if ($(id)) { const b = $(id); b.classList.add('on'); b.onclick = () => { st.labels = !st.labels; b.classList.toggle('on', st.labels); }; }
  for (const id of ['btn-reset', 'reset']) if ($(id)) $(id).onclick = () => { st.touched = false; setView(st.view); };
  const clock = fmt || ((u, d) => `${u.toFixed(1).padStart(4, '0')}s / ${d.toFixed(1)}s`);
  let last = performance.now(), model = null;
  function render() {
    const u = st.t % st.dur;
    model.pose(st.t, u);
    orbit.update(); cam.updateMatrixWorld();
    const rects = [...document.querySelectorAll('main nav, main .tools, main .card, main .hint, main .manual-panel, main .ctrl-panel, main .rate-box, main .mode-badge')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
    const mr = main.getBoundingClientRect(), local = rects.map((r) => ({ left: r.left - mr.left - 6, right: r.right - mr.left + 6, top: r.top - mr.top - 6, bottom: r.bottom - mr.top + 6 }));
    lab.layout(cam, main.clientWidth, main.clientHeight, local, st.labels, model.labelDist || 60);
    if ($('seek') && document.activeElement !== $('seek')) $('seek').value = u;
    if ($('clock')) $('clock').textContent = clock(u, st.dur);
    model.ui && model.ui(st.t, u);
    renderer.render(scene, cam); labelR.render(scene, cam);
  }
  function frame(now) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    if (st.play && !document.hidden && !st.frozen) st.t += dt * st.speed;
    st.onTick && st.onTick(dt);
    render(); requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  return {
    ...ctx, M, lab, st, $, setView, setPlay,
    start(m) { model = m; if ($('seek')) $('seek').max = st.dur; setView('overview'); window.__m = { setT: (x) => { st.t = x; }, pause: () => setPlay(false), render, setView, cam, orbit, st, model: m, info: () => renderer.info.render }; requestAnimationFrame(frame); },
  };
}
