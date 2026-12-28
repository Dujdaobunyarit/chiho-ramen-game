/* ตัวหลักของภาพ 3D: ตัววาด กล้อง และ window.K3 ที่ game.js เรียกใช้
   ถ้าเครื่องไม่มี WebGL หรือโหลดไฟล์นี้ไม่ได้ (เช่น เปิดไฟล์ตรง ๆ แบบ file://) เกมจะใช้ภาพ 2D เดิมต่อ */
import { THREE, SU, PI, V, lerp, clamp, grp } from './k3d-kit.js';
import { buildWorld, envScene } from './k3d-world.js';
import { init as initAct, STATE, ACT, ctx, Dc, setDish, clearDish, clearTmp, seat, tick as tickAct } from './k3d-act.js';

const K3 = { ok: false, station: '', top: false, still: false, onStation: null };
let renderer, scene, camera, W, canvas, raf = 0, run = null, host = null, aspect = 1.3, fresh = false;

/* มุมกล้องของแต่ละจุด  t: จุดที่มอง (พิกัดของสถานี)  r: รัศมีที่ต้องเห็นครบ  pitch: ก้มกี่องศา  p: ตำแหน่งกล้องตายตัว */
const VIEW = {
  soup: { st: 'soup', t: [0, .09, .02], r: .33, pitch: 48 },
  noodle: { st: 'noodle', t: [0, .12, .02], r: .38, pitch: 46 },
  ice: { st: 'noodle', t: [-.42, .12, .04], r: .3, pitch: 44 },
  fry: { st: 'fry', t: [0, .13, .02], r: .34, pitch: 46 },
  jar: { st: 'fry', t: [.43, .12, .08], r: .2, pitch: 26 },
  micro: { st: 'fry', t: [-.47, .11, -.08], r: .27, pitch: 14, yaw: 20 },
  grill: { st: 'grill', t: [0, .1, -.02], r: .4, pitch: 50 },
  drink: { st: 'drink', t: [0, .1, -.02], r: .36, pitch: 42 },
  fridge: { st: 'drink', t: [.62, .26, .02], r: .42, pitch: 12, yaw: -24 },
  glass: { st: 'drink', t: [0, .1, .19], r: .135, pitch: 9 },
  plate: { st: 'plate', t: [0, .045, 0], r: .19, pitch: 57 },
  top: { st: 'plate', t: [0, .04, 0], r: .172, pitch: 74 },
  pour: { st: 'plate', t: [.07, .11, 0], r: .3, pitch: 44 },
  pass: { st: 'pass', p: [0, 1.6, .28], t: [0, 1.25, 1.7], fov: 36 },
  hero: { st: 'hero', p: [3, 1.62, 10.2], t: [-.5, 1.5, 2.4], fov: 36 },
  door: { st: 'hero', p: [1.6, 1.6, 8.2], t: [-.2, 1.4, 1.6], fov: 40 },
};
const rig = { name: '', cur: null, a: null, b: null, path: null, t0: 0, ms: 0, lift: 0 };
function pose(name) {
  const v = VIEW[name === 'plate' && K3.top ? 'top' : name]; if (v.p) return { p: V(...v.p), t: V(...v.t), f: v.fov };
  const g = W.st[v.st].g, f = v.fov || 30, vf = f * PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * aspect), d = v.r / Math.sin(Math.min(vf, hf) / 2), a = v.pitch * PI / 180, y = (v.yaw || 0) * PI / 180, t = V(...v.t);
  return { p: g.localToWorld(V(Math.sin(y) * Math.cos(a), Math.sin(a), Math.cos(y) * Math.cos(a)).multiplyScalar(d).add(t)), t: g.localToWorld(t.clone()), f };
}
function go(name, ms = 620, via) {
  const to = pose(name), v = VIEW[name], far = rig.cur ? rig.cur.p.distanceTo(to.p) : 0;
  if (!rig.cur || !ms || K3.still) { rig.cur = to; rig.b = null; }
  else { rig.a = { p: rig.cur.p.clone(), t: rig.cur.t.clone(), f: rig.cur.f }; rig.b = to; rig.t0 = performance.now(); rig.path = via ? new THREE.CatmullRomCurve3([rig.a.p, via, to.p]) : null; rig.ms = via ? ms : ms * clamp(.6 + far * .35, .6, 1.8); rig.lift = via ? 0 : Math.min(.4, far * .15); }
  rig.name = name; rig.top = K3.top; if (v.st !== K3.station) { K3.station = v.st; K3.onStation?.(v.st); }
  W.light(v.p ? V(0, 1, 1.4) : W.st[v.st].g.localToWorld(V(0, .05, 0)), !!v.p);
}
function rigStep(now) {
  if (rig.b) { const k = clamp((now - rig.t0) / rig.ms), e = k * k * (3 - 2 * k), c = rig.cur; if (rig.path) rig.path.getPoint(e, c.p); else { c.p.lerpVectors(rig.a.p, rig.b.p, e); c.p.y += Math.sin(e * PI) * rig.lift; } c.t.lerpVectors(rig.a.t, rig.b.t, e); c.f = lerp(rig.a.f, rig.b.f, e); if (k >= 1) rig.b = null; }
  const c = rig.cur; if (!c) return; camera.position.copy(c.p); if (rig.name === 'hero' && !rig.b && !K3.still) camera.position.x += Math.sin(now / 4200) * .35;
  if (camera.fov !== c.f) { camera.fov = c.f; camera.updateProjectionMatrix(); } camera.lookAt(c.t);
}

/* ---------- วาด ---------- */
function draw(now) {
  if (run) { try { run.a.up(K3.hold ?? clamp((now - run.t0 - run.lead) / (run.ms - run.lead)), now); } catch (e) { console.warn('ท่า 3D มีปัญหา', e); run = null; } }
  rigStep(now); const t = now / 1000; for (const f of W.tick) f(t); tickAct(t); renderer.render(scene, camera);
}
function frame(now) { raf = 0; if (!K3.ok || !canvas.isConnected || document.hidden) return; draw(now); raf = requestAnimationFrame(frame); }
const wake = () => { if (!raf && K3.ok && canvas.isConnected && !document.hidden) raf = requestAnimationFrame(frame); };
function fit() {
  const w = host?.clientWidth, h = host?.clientHeight; if (!w || !h) return;
  const pr = Math.min(devicePixelRatio || 1, 2); if (renderer.getPixelRatio() !== pr) renderer.setPixelRatio(pr);
  const s = renderer.getSize(new THREE.Vector2()); if (s.x !== w || s.y !== h) renderer.setSize(w, h, false);
  if (Math.abs(aspect - w / h) > .001) { aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); if (rig.name) { const b = rig.b; go(rig.name, 0); if (b) rig.b = null; } }
  draw(performance.now());
}
function stop() { if (run) { try { run.a.end?.(); } catch (e) { console.warn(e); } run = null; } clearTmp(); }

try {
  canvas = document.createElement('canvas'); canvas.className = 'k3c'; canvas.setAttribute('aria-hidden', 'true');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#E9E4DA');
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene(), .03).texture; scene.environmentIntensity = .5; pm.dispose();
  camera = new THREE.PerspectiveCamera(30, aspect, .05, 40);
  W = buildWorld(scene); W.barHold = grp(); W.barHold.position.set(-.45, 1.08, 1.27); scene.add(W.barHold); initAct(W); scene.updateMatrixWorld(true);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); K3.ok = false; dispatchEvent(new Event('k3ready')); });
  K3.ok = true;
} catch (e) { console.warn('เปิดภาพ 3D ไม่ได้ ใช้ภาพ 2D แทน', e); }

const ro = new ResizeObserver(fit);
document.addEventListener('visibilitychange', wake);
Object.assign(K3, {
  /* ย้ายจอ 3D ไปอยู่ในกล่อง el */
  mount(el) { if (!K3.ok || !el) return false; if (canvas.parentNode !== el) { el.prepend(canvas); ro.disconnect(); ro.observe(el); } host = el; fit(); wake(); return true; },
  enter() { fresh = true; },
  /* จัดฉากให้ตรงกับสถานะของเกม  o.ring: วงประ { x, y, rx, ry }  o.sel: ชิ้นที่เลือกอยู่ */
  sync(S, o = {}) {
    if (!K3.ok) return; stop(); ctx.S = S; STATE.reset(); seat(S.mode === 'shop' ? S.guest : null);
    const d = DISH[S.id], cook = S.stage === 'cook'; let v;
    if (!cook) v = STATE.plate(S, o);
    else { clearDish(); if (!d.app) { STATE.soup(S.pot); v = 'soup'; } else if (d.app === 'grill') { STATE.grill(S.pot); v = 'grill'; } else v = d.app === 'tea' ? STATE.tea(S.pot) : STATE.fry(S.pot, d); }
    if (fresh) { fresh = false; rig.cur = pose('door'); rig.b = null; go(v, 2000, V(.9, 1.42, 1.3)); }
    else if (rig.name !== v || rig.top !== K3.top) go(v);
    wake();
  },
  /* เล่นท่า คืนเวลาที่ใช้ (ms) */
  act(name, args = [], ms) {
    if (!K3.ok) return 0; stop(); let a; try { a = ACT[name]?.(...args); } catch (e) { console.warn('ท่า 3D มีปัญหา', name, e); } if (!a) return 0;
    const moved = !!a.v && a.v !== rig.name; if (moved) go(a.v, 560); ms = ms || a.ms || 1000;
    const t0 = performance.now(); run = { a, t0, ms, lead: moved && !K3.still ? Math.min(360, ms * .25) : 0 }; a.up(0, t0); wake(); return ms;
  },
  cancel: stop,
  view(name, ms) { go(name, ms); wake(); },
  /* จุดที่นิ้วชี้อยู่ บนพิกัดเดียวกับภาพ 2D (x, y) และ k = กี่พิกเซลต่อ 1 หน่วย */
  pick(e) {
    const D = Dc.cur, miss = { x: -999, y: -999, k: 1 }; if (!D || !canvas.isConnected) return miss;
    const r = setRay(e), hold = D.root.parent, y0 = D.ves.vert ? .1 : D.top * SU; hold.updateWorldMatrix(true, false);
    const a = hold.localToWorld(V(0, y0, 0)).project(camera), b = hold.localToWorld(V(SU * 10, y0, 0)).project(camera); miss.k = Math.hypot((a.x - b.x) * r.width / 2, (a.y - b.y) * r.height / 2) / 10;
    if (D.ves.vert) { pl.setFromNormalAndCoplanarPoint(V(0, 0, 1).transformDirection(hold.matrixWorld), hold.localToWorld(V())); if (!ray.ray.intersectPlane(pl, hp)) return miss; hold.worldToLocal(hp); return { x: hp.x / SU + 50, y: 70 - hp.y / SU, k: miss.k }; }
    /* ไล่ตามรังสีจากบนลงล่าง หาจุดแรกที่รังสีแตะผิวของในจาน ของที่วางซ้อนบนของสูง (เช่น สาหร่ายบนลูกทาโกะยากิ) จะได้ไม่เพี้ยน */
    const base = hold.localToWorld(V()).y, o = ray.ray.origin, dir = ray.ray.direction; if (dir.y > -1e-4) return miss;
    const gap = t => { hp.copy(dir).multiplyScalar(t).add(o); const wy = hp.y; hold.worldToLocal(hp); return (wy - base) / SU - D.top - D.f.at(hp.x / SU + 50, hp.z / SU + 38); };
    const tA = (base + (D.top + 45) * SU - o.y) / dir.y, tB = (base + (D.top - 1) * SU - o.y) / dir.y, N = 60; let lo = tA, hi = tB;
    for (let i = 1; i <= N; i++) { const t = tA + (tB - tA) * i / N; if (gap(t) <= 0) { hi = t; break; } lo = t; }
    for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (gap(m) > 0) lo = m; else hi = m; }
    gap(hi); return { x: hp.x / SU + 50, y: hp.z / SU + 38, k: miss.k };
  },
  /* ของชิ้นที่นิ้วแตะโดน คืน u ของชิ้นนั้น */
  hit(e) { const D = Dc.cur; if (!D || !canvas.isConnected) return null; setRay(e); for (const h of ray.intersectObject(D.inner, true)) for (let o = h.object; o && o !== D.inner; o = o.parent) if (o.userData.u != null) return o.userData.u; return null; },
  dim(u, on) { const w = Dc.cur?.parts.get(u); if (w) w.visible = !on; },
  /* กลับด้านของ pick: จุด (x, y) บนจานอยู่ตรงไหนของจอ */
  spot(x, y) { const D = Dc.cur; if (!D || !canvas.isConnected) return null; const hold = D.root.parent, r = canvas.getBoundingClientRect(), p = D.ves.vert ? V((x - 50) * SU, (70 - y) * SU, 0) : V((x - 50) * SU, (D.top + D.f.at(x, y)) * SU, (y - 38) * SU); hold.updateWorldMatrix(true, false); camera.updateMatrixWorld(); hold.localToWorld(p).project(camera); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; },
  /* ภาพหน้าร้านบนหน้าแรก */
  hero(el) { if (!K3.mount(el)) return; stop(); ctx.S = null; STATE.reset(); seat(null); const d = DISH.shoyu; setDish(W.barHold, d.v, d.soup, d.dots, standard('shoyu', 2)); W.heroSteam.userData.k = .55; rig.cur = null; go('hero', 0); draw(performance.now()); },
  /* ไว้ลองดูจานมาตรฐานของแต่ละเมนู */
  demo(id, n = 1, stage = 'top', pot = []) { K3.sync({ id, mode: 'train', stage, pot, pork: n, items: stage === 'top' ? standard(id, n).map((p, i) => ({ ...p, u: i + 1 })) : [] }); },
});
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pl = new THREE.Plane(), hp = V();
function setRay(e) { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera); return r; }
K3.VIEW = VIEW; K3.dbg = { W, scene, renderer, camera, THREE }; window.K3 = K3; dispatchEvent(new Event('k3ready'));
