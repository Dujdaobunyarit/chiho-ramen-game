/* สถานะของแต่ละสถานี และท่าทำอาหารแบบ 3D
   ทุกท่าตรงกับฉาก 2D เดิมใน anim.js กับ apps.js ทีละขั้น คำบรรยายและเวลายังมาจากไฟล์เดิม ไฟล์นี้มีแต่การขยับของ */
import { THREE, SU, PI, TAU, rnd, lerp, clamp, V, TEX, mat, liquid, gloss, mesh, cyl, sph, grp, many, span } from './k3d-kit.js';
import { dish, loose, dispose } from './k3d-food.js';
import { PROP } from './k3d-world.js';

let W;
export const ctx = { S: null }, Dc = { cur: null };
const ez = t => t * t * (3 - 2 * t), seg = (k, a, b) => clamp((k - a) / (b - a)), sg = (k, a, b) => ez(seg(k, a, b));
/* ค่าตามคีย์เฟรม [[เวลา 0..1, ค่า, ค่า, ...], ...] */
const kf = (k, F) => { let i = 1; while (i < F.length - 1 && k > F[i][0]) i++; const a = F[i - 1], b = F[i], t = ez(clamp((k - a[0]) / ((b[0] - a[0]) || 1))); return a.slice(1).map((v, j) => lerp(v, b[j + 1], t)); };
const wob = (k, n, a) => Math.sin(k * TAU * n) * a;
const empty = g => { [...g.children].forEach(c => { c.removeFromParent(); dispose(c); }); };
const has = (pot, id) => pot.some(p => p.id === id), potN = (pot, id) => pot.find(p => p.id === id)?.n;
const food = (id, n, raw, k = 1) => { const o = loose(id, n, raw); o.scale.setScalar(SU * k); return o; };

/* ของชั่วคราวของท่าที่กำลังเล่น */
const tmp = [];
const T = (parent, o) => { parent.add(o); tmp.push(o); return o; };
export function clearTmp() { tmp.splice(0).forEach(o => { o.removeFromParent(); dispose(o); }); }

/* ---------- ไอน้ำ สายน้ำ และเม็ดที่ร่วง ---------- */
const steams = [];
function steam(parent, x, y, z, n = 5, w = .1, h = .24, size = .1) {
  const g = grp(), R = rnd(n * 7 + 1); g.position.set(x, y, z); g.userData.k = 0;
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.puff, transparent: true, depthWrite: false, opacity: 0 })); s.userData = { ph: R(), x: (R() - .5) * w, z: (R() - .5) * w, sp: .22 + R() * .14 }; s.renderOrder = 6; g.add(s); }
  g.userData.up = t => { const K = g.userData.k; g.visible = K > .01; if (!g.visible) return; for (const s of g.children) { const d = s.userData, u = (t * d.sp + d.ph) % 1; s.position.set(d.x * (1 + u), u * h, d.z * (1 + u)); s.material.opacity = Math.sin(u * PI) * .42 * Math.min(1, K); s.scale.setScalar(size * (.6 + u * 1.1) * (.8 + K * .3)); } };
  parent.add(g); steams.push(g); return g;
}
const stream = (c, r = .007) => { const o = cyl(r, r * .75, 1, liquid(c, { map: null }), 0, 0, 0, 8); o.castShadow = false; o.visible = false; return o; };
function rain(n, c, size = .004) {
  const o = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), mat(c, { roughness: .5 }), n), d = new THREE.Object3D(), R = rnd(n + 11), P = Array.from({ length: n }, () => [R(), R() - .5, R() - .5, .6 + R() * .8]);
  o.castShadow = false; o.frustumCulled = false;
  o.set = (k, a, y1, spread = .02) => { P.forEach(([ph, sx, sz, sc], i) => { const u = (k - ph * .6) / .4, on = k > 0 && k < 1 && u > 0 && u < 1; d.position.set(a.x + sx * spread * (.3 + u), lerp(a.y, y1, u * u), a.z + sz * spread * (.3 + u)); d.scale.setScalar(on ? size * sc : 1e-6); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.instanceMatrix.needsUpdate = true; };
  o.set(0, V(), 0); return o;
}
export function tick(t) { for (const s of steams) s.userData.up(t); if (ring.visible) { const k = 1 + Math.sin(t * 4.2) * .035; ring.scale.set(ring.userData.rx * k, ring.userData.ry * k, 1); } }

/* ---------- จานที่กำลังทำ ---------- */
export function setDish(holder, v, soup, dots, items) {
  const sig = JSON.stringify([v, soup, dots, items.map(p => [p.id, p.n, Math.round(p.x * 10), Math.round(p.y * 10), p.r || 0, p.u])]);
  if (Dc.cur && Dc.cur.sig === sig && Dc.cur.root.parent === holder) { const r = Dc.cur.root; r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); Dc.cur.parts.forEach(w => { w.visible = true; }); return Dc.cur; }
  clearDish(); const d = dish(v, soup, dots, items); d.sig = sig; holder.add(d.root); return Dc.cur = d;
}
/* ลูกค้าที่นั่งรอที่บาร์ (โหมดเปิดร้าน) หรือคนชิมตอนเสิร์ฟ */
export function seat(who) { if (ctx.who !== who) { ctx.who = who; ctx.g = W.setGuest(who || null); } return ctx.g; }
export function clearDish() { if (Dc.cur) { Dc.cur.root.removeFromParent(); dispose(Dc.cur.root); Dc.cur = null; } }
/* วงประบอกตำแหน่ง และวงรอบของที่เลือกอยู่ */
const ringM = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
const ring = grp(new THREE.Mesh(new THREE.CircleGeometry(1, 48), ringM('#FFB627', .22)), new THREE.Mesh(new THREE.RingGeometry(.9, 1.04, 48), ringM('#2C1810', .9)), new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48, 1), ringM('#FFB627', 1)));
const selR = grp(new THREE.Mesh(new THREE.RingGeometry(.94, 1, 48), ringM('#FFFFFF', .95)));
[ring, selR].forEach(g => { g.children.forEach((m, i) => { m.renderOrder = 20 + i; }); g.visible = false; });
function mark(g, D, hold, x, y, rx, ry) {
  hold.add(g); g.visible = true; g.userData.rx = rx * SU; g.userData.ry = ry * SU; g.scale.set(rx * SU, ry * SU, 1);
  if (D.ves.vert) { g.rotation.set(0, 0, 0); g.position.set((x - 50) * SU, (70 - y) * SU, .058); }
  else { g.rotation.set(-PI / 2, 0, 0); g.position.set((x - 50) * SU, (D.top + D.f.at(x, y) + 1.2) * SU, (y - 38) * SU); }
}

/* ---------- สถานะของแต่ละสถานี (ภาพนิ่งตามขั้นที่ทำมาแล้ว) ---------- */
function soupColor(pot) {
  let c = null; const last = pot.filter(p => /soup$|^b[A-Z]|curry$/.test(p.id)); if (last.length) c = ING[last.at(-1).id]?.c;
  if (has(pot, 'chilipaste')) c = '#EFA436'; if (has(pot, 'curry')) c = '#824612'; if (has(pot, 'tysoup')) c = '#CB4A1B';
  return pot.length ? c || '#F4E9C6' : null;
}
function soupBits(pot) {
  const g = W.st.soup.bits, R = rnd(5), Y = .0315; empty(g);
  const spot = (n, r, cols, z, o) => { const m = many(new THREE.CircleGeometry(1, 10), mat('#fff', { roughness: .2, transparent: o < 1, opacity: o }), n, (i, d) => { const a = R() * TAU, q = Math.sqrt(R()) * r; d.position.set(Math.cos(a) * q, Y + i * 2e-5, Math.sin(a) * q); d.rotation.x = -PI / 2; d.scale.setScalar(z * (.5 + R())); return cols[i % cols.length]; }); m.castShadow = false; g.add(m); };
  for (const p of pot) {
    if (p.id === 'negi' || p.id === 'coriSoup') { const f = food(p.id, p.n, false, p.id === 'negi' ? 1 : 1.25); f.position.set(p.id === 'negi' ? -.02 : .03, Y, p.id === 'negi' ? -.015 : .01); g.add(f); }
    else if (/shichimi|chil|redpow/.test(p.id)) spot(40, .085, ['#B3200E', '#5E1206'], .0022, 1);
    else if (/lard|oil/.test(p.id)) spot(14, .08, ['#FFF2B0'], .006, .55);
    else if (p.id === 'milk') { const m = mesh(new THREE.TorusGeometry(.045, .006, 4, 30, 4.2), mat('#FFE9D6', { roughness: .3, transparent: true, opacity: .8 })); m.rotation.x = -PI / 2; m.scale.z = .15; m.position.set(.01, Y + .001, 0); m.castShadow = false; g.add(m); }
  }
}
const oilMat = gloss('#E2AC4A', { transparent: true, opacity: .85, roughness: .08 });
function oilLines(g, n) { const L = []; for (let i = 0; i < n; i++) { const l = mesh(new THREE.BoxGeometry(.012, .0016, .27), oilMat, (i - (n - 1) / 2) * .065, 0, 0); l.castShadow = false; g.add(l); L.push(l); } return L; }
export const STATE = {
  /* คืนของทุกสถานีกลับที่เดิม */
  reset() {
    const s = W.st; s.soup.pan.position.copy(s.soup.home); s.soup.pan.rotation.set(0, 0, 0); s.soup.heat(0); s.soup.bub.userData.k = 0;
    s.noodle.tb.visible = s.noodle.bowl.visible = false; s.noodle.bub.userData.k = .5; s.noodle.steam.userData.k = .3;
    s.fry.fb.position.set(0, s.fry.up, 0); s.fry.bub.userData.k = 0; s.fry.steam.userData.k = 0; s.fry.glowM.emissiveIntensity = 0; s.fry.jar.position.copy(s.fry.jarHome); s.fry.jar.rotation.set(0, 0, 0); s.fry.lid.visible = true; s.fry.lid.position.y = .184;
    s.grill.lid.rotation.set(0, 0, 0); s.grill.on.emissiveIntensity = 0;
    s.drink.bowl.position.copy(s.drink.bowlHome); s.drink.bowl.rotation.set(0, 0, 0); s.drink.pit.position.copy(s.drink.pitHome); s.drink.pit.rotation.set(0, 0, 0); s.drink.jug.position.copy(s.drink.jugHome); s.drink.jug.rotation.set(0, PI, 0); s.drink.jug.userData.fill(.9); s.drink.door.rotation.y = 0;
    s.soup.liq.visible = false; s.soup.steam.userData.k = 0; empty(s.soup.bits); empty(s.grill.food); empty(s.grill.oilG); s.grill.pud.visible = false; s.grill.lid.position.copy(s.grill.rest); s.grill.setT('ปิดอยู่'); s.grill.knob.rotation.y = 2.1; s.grill.steam.userData.k = 0;
    empty(s.fry.food); empty(s.fry.jf); empty(s.fry.mf); s.drink.water.visible = s.drink.pow.visible = false; s.drink.pit.userData.fill(0);
    s.plate.steam.userData.k = 0; W.passSteam.userData.k = W.heroSteam.userData.k = 0; ring.visible = selR.visible = false; if (ctx.g) { ctx.g.userData.setMood(1); ctx.g.position.y = 0; }
  },
  soup(pot) { const s = W.st.soup, c = soupColor(pot); s.liq.visible = !!c; s.liq.scale.setScalar(1); s.liq.position.y = .03; if (c) s.lm.color.set(c); s.steam.userData.k = c ? .3 : 0; soupBits(pot); },
  grill(pot) {
    const s = W.st.grill, t = potN(pot, 'gtemp'), n = potN(pot, 'rGyoza'), done = has(pot, 'gwater2'), cover = has(pot, 'glid') && !done;
    s.setT(t ? t + ' °C' : 'ปิดอยู่'); s.knob.rotation.y = t ? -1.9 : 2.1; empty(s.oilG); empty(s.food);
    if (has(pot, 'sesoil')) oilLines(s.oilG, potN(pot, 'sesoil')); if (n) s.food.add(food('rGyoza', n, !done));
    s.pud.visible = has(pot, 'gwater') && !done; s.pud.material.opacity = .45; s.pud.scale.set(1.15, .8, 1); s.lid.position.copy(cover ? s.onP : s.rest); s.steam.userData.k = n ? .45 : 0;
  },
  tea(pot, full) {
    const s = W.st.drink, st = full || has(pot, 'tstore'), cold = st && !full && potN(pot, 'tstore') < 3;
    s.water.visible = has(pot, 'twater') && !st; s.water.scale.setScalar(1); s.wm.color.set(has(pot, 'whisk') ? '#9FAE2A' : '#D6EEF4'); s.pow.visible = has(pot, 'tpow') && !has(pot, 'whisk') && !st; s.pow.scale.setScalar(1);
    s.pit.userData.fill(st ? 1 : 0); if (cold) s.pit.position.copy(s.inFridge);
    return cold ? 'fridge' : 'drink';
  },
  fry(pot, d) {
    const s = W.st.fry, m = d.main[0], n = potN(pot, m), fried = has(pot, 'fry'), jar = has(pot, 'fsalt'), dn = fried && !has(pot, 'drain');
    empty(s.food); empty(s.jf); empty(s.mf); s.fb.position.y = dn ? s.down : s.up; s.bub.userData.k = dn ? .8 : 0; s.steam.userData.k = dn ? .6 : 0;
    if (n && !jar) s.food.add(food(m, n, !fried)); if (jar) { const f = food(d.main[1], n, false, .8); f.position.y = .012; s.jf.add(f); }
    return jar ? 'jar' : 'fry';
  },
  /* จานบนโต๊ะจัดจาน หรือแก้วที่สถานีเครื่องดื่ม */
  plate(S, o = {}) {
    const d = DISH[S.id], free = S.mode === 'free', glass = !free && d.v === 'glass', hold = glass ? W.st.drink.hold : W.st.plate.hold;
    const D = setDish(hold, free ? 'white' : d.v, free ? S.soup.c : d.soup, free ? S.soup.d : d.dots, S.items);
    if (glass) STATE.tea([], true); W.st.plate.steam.userData.k = (free || d.soup) && !glass ? .5 : 0;
    if (o.ring) mark(ring, D, hold, o.ring.x, o.ring.y, o.ring.rx, o.ring.ry);
    const p = o.sel != null && S.items.find(q => q.u === o.sel); if (p) { const i = ING[p.id], r = Math.min(16, (i.v || 12) * .85); mark(selR, D, hold, p.x, p.y, i.rx || r, i.ry || r); }
    return glass ? 'glass' : 'plate';
  },
};

/* ---------- ท่าทำอาหาร: คืน { v: มุมกล้อง, ms: เวลาปกติ, up(k 0..1, เวลา ms), end() } ---------- */
const TUBS = ['#F2DE8E', '#7A3E14', '#FBF0D8', '#FFF3C4', '#A92A14'], TS = .68;
function fryer(part, id, n) {
  const s = W.st.fry, a = food(id, n, true), b = food(id, n, false); empty(s.food); s.food.add(a, b);
  const end = () => { s.bub.userData.k = 0; s.steam.userData.k = 0; };
  if (!part) return { v: 'fry', ms: 2700, up(k, t) { const y = kf(k, [[0, s.up], [.1, s.up + .05], [.26, s.down], [1, s.down]])[0], dn = sg(k, .2, .3); s.fb.position.set(k > .26 ? Math.sin(t * .04) * .0012 : 0, y, 0); a.visible = k < .6; b.visible = !a.visible; s.bub.userData.k = dn; s.steam.userData.k = dn * .8; }, end };
  const dr = T(s.g, rain(30, '#FFE08A', .0035));
  return { v: 'fry', ms: 1700, up(k) { a.visible = false; b.visible = true; const y = kf(k, [[0, s.down], [.2, s.up + .06], [.36, s.up + .02], [.52, s.up + .06], [.68, s.up + .02], [.84, s.up + .06], [1, s.up + .04]])[0]; s.fb.position.set(0, y, 0); dr.set(seg(k, .15, 1), V(0, y, 0), .12, .2); s.bub.userData.k = .3 * (1 - k); s.steam.userData.k = .3; }, end };
}
function ladleRun(s, c, P, Y, z) {
  const L = T(s.g, PROP.ladle(c)), st = T(s.g, stream(c, .008)); L.rotation.y = PI;
  return (k, a, b) => { const [x, y, r] = kf(k, P); L.position.set(x, y, z); L.rotation.z = r; const on = k > a && k < b; st.visible = on; if (on) { const p = V(x + .046 * Math.cos(r), y - .046 * Math.sin(r), z); span(st, p, V(p.x + .01, Y, z)); } L.userData.liq.visible = k < b - .04; };
}
export const ACT = {
  /* เทส่วนผสมลงหม้อซุป */
  potAdd(id, n) {
    const s = W.st.soup, S = ctx.S, i = ING[id], kind = i.s, c = i.c || '#FFFDF6', was = soupColor(S.pot), now = soupColor([...S.pot, { id }]), c0 = new THREE.Color(was || now), c1 = new THREE.Color(now), Y = s.home.y + .03, Z = s.home.z;
    const fill = k => { s.liq.visible = !!was || k > .45; s.lm.color.lerpColors(c0, c1, sg(k, .45, .85)); if (!was) { const u = sg(k, .45, .9); s.liq.scale.setScalar(.35 + .65 * u); s.liq.position.y = .012 + .018 * u; } s.steam.userData.k = .3; };
    if (kind === 'ladle') { const run = ladleRun(s, c, [[0, -.42, .3, 0], [.28, -.07, .22, 0], [.42, -.07, .2, 1.2], [.76, -.07, .2, 1.35], [1, -.3, .34, 0]], Y, Z); return { v: 'soup', ms: 1050, up(k) { run(k, .4, .8); fill(k); } }; }
    if (kind === 'tub') { const ti = TUBS.indexOf(c), tx = -.2 + (ti < 0 ? 2 : ti) * .112, sp = T(s.g, PROP.spoon(c)), bl = T(s.g, sph(.02, mat(c, { roughness: .5 })));
      return { v: 'soup', ms: 1050, up(k) { const [x, y, z, r] = kf(k, [[0, tx, .13, -.19, 0], [.14, tx, .2, -.19, 0], [.36, .055, .2, Z, 0], [.5, .055, .2, Z, 1.25], [.72, .055, .2, Z, 1.25], [1, .3, .3, -.1, 0]]); sp.position.set(x, y, z); sp.rotation.z = r; const u = seg(k, .5, .72); sp.userData.blob.visible = k < .5; bl.visible = u > 0 && u < 1; bl.position.set(.04, lerp(.18, Y, u * u), Z); bl.scale.setScalar(1 + u * .5); fill(k); } }; }
    if (kind === 'bottle') { const b = T(s.g, PROP.bottle(c)), dr = T(s.g, rain(Math.max(2, Math.round(n) * 2), c, .0055));
      return { v: 'soup', ms: 1050, up(k) { const [x, y, z, r] = kf(k, [[0, .42, .2, -.12, 0], [.28, .1, .27, Z, 2.2], [.74, .1, .27, Z, 2.35], [1, .42, .3, -.12, 0]]); b.position.set(x, y, z); b.rotation.z = r; dr.set(seg(k, .3, .8), V(x - .16 * Math.sin(r), y + .16 * Math.cos(r), z), Y, .012); fill(k); } }; }
    if (kind === 'shaker') { const b = T(s.g, PROP.shaker(c)), dr = T(s.g, rain(9 * clamp(Math.round(n), 1, 3), /^#(FFFFFF|DDE6EA)$/.test(c) ? '#FFFFFF' : c, .0028));
      return { v: 'soup', ms: 1050, up(k) { const [x, y, z, r] = kf(k, [[0, .44, .16, .14, 0], [.28, .08, .25, Z, 2.3], [.74, .08, .25, Z, 2.3], [1, .44, .22, .14, 0]]), sh = k > .3 && k < .72 ? wob(seg(k, .3, .72), 3, .012) : 0; b.position.set(x + sh * .5, y + sh, z); b.rotation.z = r; dr.set(seg(k, .32, .82), V(x - .09 * Math.sin(r), y + .09 * Math.cos(r), z), Y, .03); fill(k); } }; }
    if (kind === 'milk') { const b = T(s.g, PROP.milk()), st = T(s.g, stream('#FFFFFF', .005));
      return { v: 'soup', ms: 1050, up(k) { const [x, y, z, r] = kf(k, [[0, .4, .16, .2, 0], [.28, .11, .25, Z, 1.75], [.74, .11, .25, Z, 1.95], [1, .4, .24, .2, 0]]); b.position.set(x, y, z); b.rotation.z = r; const on = k > .34 && k < .76; st.visible = on; if (on) { const p = V(x - .15 * Math.sin(r), y + .15 * Math.cos(r), z); span(st, p, V(p.x - .006, Y, z)); } fill(k); } }; }
    const f = T(s.g, food(id, n, false, kind === 'negi' ? 1 : 1.25));
    return { v: 'soup', ms: 800, up(k) { const u = sg(k, 0, .75); f.position.set(lerp(.1, 0, u), lerp(.34, Y + .002, u * u), lerp(-.06, Z, u)); f.rotation.set(0, (1 - u) * 2.5, (1 - u) * 1.2); fill(k); } };
  },
  boil(lv) { const s = W.st.soup; return { v: 'soup', ms: 1500, up(k, t) { s.heat(lv); s.bub.userData.k = lv / 3; s.steam.userData.k = .35 + lv * .22; if (lv === 3) s.pan.position.set(s.home.x + Math.sin(t * .045) * .0012, s.home.y, s.home.z + Math.cos(t * .05) * .001); }, end() { s.heat(0); s.bub.userData.k = 0; s.pan.position.copy(s.home); } }; },
  warmBowl() { const s = W.st.noodle, b = s.bowl; return { v: 'noodle', ms: 1900, up(k) { b.visible = true; const [y, r] = kf(k, [[0, .5, .5], [.28, .1, 0], [.76, .1, 0], [1, .52, -.4]]); b.position.set(0, y + (k > .28 && k < .76 ? Math.sin(k * 40) * .003 : 0), .05); b.rotation.x = r; s.bub.userData.k = 1; s.steam.userData.k = .8; }, end() { b.visible = false; s.bub.userData.k = .5; s.steam.userData.k = .3; } }; },
  /* 0 ลวกเส้น 1 แช่น้ำเย็น 2 สะเด็ดน้ำ */
  noodle(i, cold) {
    const s = W.st.noodle, tb = s.tb, n = food(cold ? 'coldnoodle' : 'noodle', 1, false, cold ? .68 : .9), bx = i && cold ? -.53 : 0, bz = i && cold ? .04 : .05; empty(s.nest); s.nest.add(n);
    const end = () => { tb.visible = false; s.bub.userData.k = .5; s.steam.userData.k = .3; };
    if (i === 0) { const st = T(s.g, PROP.sticks()); return { v: 'noodle', ms: 2500, up(k) { tb.visible = true; tb.position.set(0, lerp(.5, .15, sg(k, 0, .2)), .05); tb.rotation.set(0, 0, 0); s.nest.rotation.y = k * 3.5; const a = k * TAU * 2.2, q = sg(k, .2, .3) * (1 - sg(k, .92, 1)); st.position.set(Math.cos(a) * .022, lerp(.42, .075, q), .05 + Math.sin(a) * .018); st.rotation.set(.25, 0, -.3); s.bub.userData.k = 1; s.steam.userData.k = .9; }, end }; }
    if (i === 1) return { v: 'ice', ms: 1900, up(k) { tb.visible = true; tb.position.set(bx, lerp(.5, .13, sg(k, 0, .22)), bz); s.nest.rotation.y = -k * 2.4; tb.rotation.set(0, wob(k, 2, .25), 0); }, end };
    const dr = T(s.g, rain(26, '#EAF8FA', .004));
    return { v: cold ? 'ice' : 'noodle', ms: 1200, up(k) { tb.visible = true; const y = kf(k, [[0, .15], [.2, .36], [.36, .31], [.52, .36], [.68, .31], [.84, .36], [1, .4]])[0]; tb.position.set(bx, y, bz); tb.rotation.set(0, 0, 0); dr.set(seg(k, .15, 1), V(bx, y - .115, bz), .11, .07); }, end };
  },
  /* เทซุปจากหม้อลงชาม */
  pour(d) {
    const s = W.st.plate, D = setDish(s.hold, d.v, d.soup, d.dots, []), liq = D.ves.liq, dt = D.ves.dots, pan = T(s.g, PROP.pan(d.soup)), st = T(s.g, stream(d.soup, .009)), Y0 = D.top * SU;
    return { v: 'pour', ms: 1900, up(k) { const [x, y, r] = kf(k, [[0, .5, .36, 0], [.2, .19, .23, .55], [.8, .19, .21, 1], [1, .52, .38, 0]]), u = sg(k, .25, .96); pan.position.set(x, y, 0); pan.rotation.z = r;
      liq.visible = u > 0; liq.scale.set(.3 + .7 * u, .3 + .7 * u, 1); liq.position.y = -11 * (1 - u); if (dt) dt.visible = k > .9;
      const on = k > .22 && k < .8; st.visible = on; if (on) { const a = V(x - .124 * Math.cos(r) - .093 * Math.sin(r), y - .124 * Math.sin(r) + .093 * Math.cos(r), 0); span(st, a, V(a.x - .012, Y0 + liq.position.y * SU, 0)); }
      pan.userData.liq.scale.setScalar(1 - .85 * sg(k, .22, .8)); s.steam.userData.k = u * .6; },
    end() { liq.visible = true; liq.scale.set(1, 1, 1); liq.position.y = 0; if (dt) dt.visible = true; } };
  },
  /* ทอดไก่คาราอาเกะของข้าวแกงกะหรี่ */
  kfry(i) { return fryer(i, 'karaage', ctx.S.items.find(p => p.id === 'karaage')?.n || 3); },
  /* ท็อปปิ้งลงชาม: คีบ โรย บีบ ตัก หรือริน */
  topAdd(p) {
    const D = Dc.cur, w = D?.parts.get(p.u); if (!w) return null;
    const id = p.id, glass = D.ves.vert, hold = glass ? W.st.drink.hold : W.st.plate.hold, v = glass ? 'glass' : 'plate', base = w.position.clone(), X = (p.x - 50) * SU, Z = glass ? 0 : (p.y - 38) * SU, Y = glass ? (70 - p.y) * SU : (D.top + D.f.at(p.x, p.y)) * SU;
    const off = (dx, dy, dz, s = 1, sy = s) => { w.position.set(base.x + dx, base.y + dy, base.z + dz); w.scale.set(Math.max(.001, s), Math.max(.001, sy), Math.max(.001, s)); }, end = () => { w.position.copy(base); w.scale.set(1, 1, 1); w.rotation.y = glass ? 0 : -(p.r || 0) * PI / 180; };
    if (SHAKE[id]) { const b = T(hold, PROP.shaker(SHAKE[id])), dr = T(hold, rain(22, SHAKE[id], .0022)); b.scale.setScalar(TS);
      return { v, ms: 1000, up(k) { const sh = wob(seg(k, .15, .85), 3, .008); b.position.set(X + .046 + sh * .4, Y + .096 + sh + (1 - sg(k, 0, .15)) * .1 + sg(k, .85, 1) * .1, Z); b.rotation.z = 2.3; dr.set(seg(k, .18, .9), V(X - .004, Y + .05, Z), Y, .03); off(0, 0, 0, sg(k, .3, .9)); }, end }; }
    if (SQUEEZE[id]) { const b = T(hold, PROP.bottle(SQUEEZE[id]));
      return { v, ms: 1000, up(k) { const a = sg(k, 0, .25) * (1 - sg(k, .75, 1)); b.position.set(X + .102 * TS + (1 - a) * .12, Y + .127 * TS + (1 - a) * .1, Z); b.rotation.z = 2.45; b.scale.set(TS * (1 - .1 * Math.sin(seg(k, .25, .75) * PI)), TS, TS); off(0, 0, 0, kf(k, [[0, 0], [.28, 0], [.72, 1.08], [1, 1]])[0]); }, end }; }
    if (id === 'curryTop') { const L = T(hold, PROP.ladle(ING.curry.c)); L.rotation.y = PI;
      return { v, ms: 1300, up(k) { const u = sg(k, .18, .84); L.position.set(X + lerp(-.11, .11, u) - .04, Y + .11 + (1 - sg(k, 0, .18)) * .1 + sg(k, .84, 1) * .12, Z); L.rotation.z = 1.2 * sg(k, .05, .2) * (1 - sg(k, .84, 1)); w.scale.set(Math.max(.001, u), 1, 1); w.position.x = base.x - 37 * (1 - u); }, end }; }
    if (/noodle/.test(id)) { const st = T(hold, PROP.sticks());
      return { v, ms: 1300, up(k) { const [dy, sx, sy, ry] = kf(k, [[0, 34, .8, 1.25, 0], [.32, 0, 1.06, .94, 0], [.55, 0, .9, 1, -.45], [.78, 0, 1, .92, .28], [1, 0, 1, 1, 0]]), o = kf(k, [[0, .02, .11, 0], [.32, .005, .012, 0], [.55, -.025, .016, .006], [.78, .022, .018, -.004], [.9, .03, .03, 0], [1, .16, .2, -.1]]); off(0, dy, 0, sx, sy); w.rotation.y = ry; st.position.set(X + o[0], Y + o[1], Z + o[2]); st.rotation.set(.3, 0, -.35); }, end }; }
    if (DRAWN[id]) { let tube; w.traverse(o => { if (o.userData.path) tube = o; }); const b = T(hold, PROP.bottle(DRAWN[id])), n = tube.geometry.index.count, P = tube.userData.path; b.scale.setScalar(TS);
      return { v, ms: 1200, up(k) { const u = seg(k, .2, .85), q = u * (P.length - 1), i0 = Math.min(P.length - 2, Math.floor(q)), pt = P[i0].clone().lerp(P[i0 + 1], q - i0); tube.geometry.setDrawRange(0, Math.floor(n * u / 6) * 6); b.rotation.z = 2.75; b.position.set(X + pt.x * SU + .061 * TS, (D.top + pt.y) * SU + .15 * TS + (1 - sg(k, 0, .2)) * .08 + sg(k, .85, 1) * .12, Z + pt.z * SU); }, end() { tube.geometry.setDrawRange(0, Infinity); end(); } }; }
    if (id === 'tea') { let tm; w.traverse(o => { if (o.userData.fill) tm = o; }); const [a, b] = tm.userData.fill, s = W.st.drink, st = T(hold, stream('#A9B52C', .006)), h = s.pitHome;
      return { v, ms: 1500, up(k) { const u = sg(k, .15, .85), [x, y, z, r] = kf(k, [[0, h.x, 0, h.z, 0], [.15, .215, .28, .19, 1.05], [.85, .215, .28, .19, 1.3], [1, h.x, 0, h.z, 0]]); tm.scale.y = Math.max(.001, u); tm.position.y = a * (1 - u); s.pit.position.set(x, y, z); s.pit.rotation.z = r; s.pit.userData.fill(1 - .12 * u);
        const on = k > .14 && k < .86; st.visible = on; if (on) { const lx = x - .062 * Math.cos(r) - .2 * Math.sin(r), ly = y - .062 * Math.sin(r) + .2 * Math.cos(r); span(st, V(lx, ly, 0), V(lx - .004, (a + (b - a) * u) * SU, 0)); } },
      end() { tm.scale.y = 1; tm.position.y = 0; s.pit.position.copy(h); s.pit.rotation.z = 0; s.pit.userData.fill(1); } }; }
    if (SLIDE.includes(id)) return { v, ms: 700, up(k) { const [dy, s, sy] = kf(k, [[0, 34, .8, .8], [.6, -.6, 1.06, .9], [.8, 0, .98, 1.03], [1, 0, 1, 1]]); off(0, dy, 0, s, sy); }, end };
    const st = T(hold, PROP.sticks());
    return { v, ms: 900, up(k) { const [dx, dy, dz, s] = kf(k, [[0, 30, 38, -26, 1.1], [.5, 0, 3, 0, 1.1], [.64, 0, 0, 0, .95], [.8, 0, 0, 0, 1], [1, 0, 0, 0, 1]]), away = sg(k, .62, 1); off(dx, dy, dz, s); st.position.set(X + dx * SU + away * .12, Y + dy * SU + .004 + away * .16, Z + dz * SU - away * .08); st.rotation.set(.3, 0, -.35); }, end };
  },
  /* ยกไปเสิร์ฟที่บาร์ ลูกค้าคีบกิน */
  serve(who, good, noodles, warm) {
    const D = Dc.cur; if (!D) return null; const from = D.root.parent, g = seat(who), top = 1.08 + D.top * SU + .012, mouth = V(0, 1.355, 1.83);
    W.scene.add(D.root); D.root.rotation.y = PI; ring.visible = selR.visible = false;
    const st = noodles < 0 ? null : T(W.scene, PROP.sticks()), bite = noodles < 0 ? null : T(W.scene, noodles ? grp(...[-.006, 0, .006].map((x, i) => cyl(.0022, .0022, .1, mat('#F3D888', { roughness: .45 }), x, -.05 - i * .004, i * .003, 6))) : sph(.012, mat('#C97A2A', { roughness: .7 })));
    const hearts = good > 1 ? [[-.34, .22], [.3, .3], [.42, .06], [-.44, .02]].map(b => { const h = T(W.scene, PROP.heart()); h.userData.b = b; return h; }) : [];
    return { v: 'pass', ms: 2700, up(k) {
      D.root.position.set(kf(k, [[0, .95], [.2, -.03], [.23, 0], [1, 0]])[0], 1.08, 1.27);
      if (st) { const u = seg(k, .26, .63), q = kf(u, [[0, 0], [.2, 0], [.75, 1], [1, 1.04]])[0], on = u > 0 && u < 1, p = V(0, top, 1.27).lerp(mouth, q); p.y += Math.sin(q * PI) * .05; st.visible = on; bite.visible = on && u > .12 && u < .93; st.position.copy(p); st.rotation.set(.75, 0, .5); bite.position.copy(p); }
      if (k > .61 && g.userData.mood !== good) g.userData.setMood(good); g.position.y = k > .63 && k < .91 ? Math.abs(Math.sin((k - .63) / .14 * PI)) * .02 : 0;
      hearts.forEach((h, i) => { const u = seg(k, .56 + i * .05, .98 + i * .005); h.visible = u > 0; h.position.set(h.userData.b[0], 1.5 + h.userData.b[1] + u * .12, 1.7); h.scale.setScalar(.09 * Math.min(1, u * 5)); h.material.opacity = 1 - sg(u, .75, 1) * .5; });
      W.passSteam.userData.k = warm && k > .2 ? .55 : 0; W.st.plate.steam.userData.k = 0; },
    end() { from.add(D.root); D.root.position.set(0, 0, 0); D.root.rotation.y = 0; W.passSteam.userData.k = 0; } };
  },
  /* ---------- เตาย่างเกี๊ยวซ่า ---------- */
  gtemp(n) { const s = W.st.grill; s.setT(n + ' °C'); return { v: 'grill', ms: 1900, up(k) { s.knob.rotation.y = lerp(2.1, -1.9, sg(k, 0, .42)); s.on.emissiveIntensity = k < .8 ? 2.6 : 2.6 * (1 - sg(k, .8, 1)) + .1; s.steam.userData.k = .25 * k; }, end() { s.on.emissiveIntensity = 0; } }; },
  sesoil(n) { const s = W.st.grill; empty(s.oilG); const L = oilLines(s.oilG, n), b = T(s.g, PROP.bottle(ING.sesoil.c)), t0 = .12, per = (1 - t0 - .06) / n;
    return { v: 'grill', ms: 500 + n * 260, up(k) { L.forEach((l, i) => { const u = seg(k, t0 + i * per, t0 + (i + .92) * per); l.visible = u > 0; l.scale.z = Math.max(.001, u); l.position.z = -.135 + .135 * u; });
      const i = clamp(Math.floor((k - t0) / per), 0, n - 1), u = seg(k, t0 + i * per, t0 + (i + .92) * per); b.rotation.z = 2.75; b.position.set(L[i].position.x + .061, .113 + .158 + sg(k, .94, 1) * .15, -.175 + .27 * u); } }; },
  rGyoza(n) { const s = W.st.grill, f = food('rGyoza', n, true); empty(s.food); s.food.add(f); const P = f.children[0].children, ys = P.map(m => m.position.y);
    return { v: 'grill', ms: 700 + n * 150, up(k) { P.forEach((m, i) => { const u = sg(k, i * .7 / n, i * .7 / n + .22); m.visible = u > 0; m.position.y = ys[i] + (1 - u) * 14; }); s.steam.userData.k = .3 + .4 * k; } }; },
  gwater() { const s = W.st.grill, run = ladleRun(s, '#BFE3EE', [[0, -.5, .3, 0], [.35, -.14, .25, 1.1], [.7, -.04, .24, 1.3], [1, -.5, .36, 0]], .114, -.04);
    return { v: 'grill', ms: 1500, up(k) { run(k, .33, .72); const q = .4 + .6 * sg(k, .3, .9); s.pud.visible = k > .3; s.pud.material.opacity = .45 * sg(k, .3, .9); s.pud.scale.set(1.15 * q, .8 * q, 1); s.steam.userData.k = .4 + .6 * sg(k, .3, .6); } }; },
  glid() { const s = W.st.grill, a = s.rest, b = s.onP; return { v: 'grill', ms: 2300, up(k) { const u = sg(k, 0, .24); s.lid.position.set(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + Math.sin(u * PI) * .16 + (k > .3 ? Math.abs(Math.sin(k * 26)) * .0025 : 0), lerp(a.z, b.z, u)); s.pud.visible = true; s.steam.userData.k = .6; } }; },
  /* 0 เปิดฝาเติมน้ำ 1 ครอบฝาต่อ 2 เปิดฝา สุกแล้ว */
  gwater2(i) {
    const s = W.st.grill, a = s.onP;
    if (i === 0) { const run = ladleRun(s, '#8FCFE2', [[0, -.5, .32, 0], [.18, -.5, .32, 0], [.42, -.14, .25, 1.15], [.64, -.04, .24, 1.3], [.8, -.5, .36, 0], [1, -.5, .36, 0]], .114, -.04);
      return { v: 'grill', ms: 1700, up(k) { const u = sg(k, 0, .22) * (1 - sg(k, .8, 1)); s.lid.position.set(lerp(a.x, .34, u), a.y + u * .22, lerp(a.z, .06, u)); s.lid.rotation.z = -u * .5; run(k, .4, .66); s.pud.visible = true; s.steam.userData.k = .9; }, end() { s.lid.rotation.z = 0; } }; }
    if (i === 1) return { v: 'grill', ms: 1700, up(k) { s.lid.position.set(a.x, a.y + Math.abs(Math.sin(k * 30)) * .002, a.z); s.steam.userData.k = .7; } };
    empty(s.food); s.food.add(food('rGyoza', potN(ctx.S.pot, 'rGyoza'), false)); s.pud.visible = false;
    return { v: 'grill', ms: 1200, up(k) { const u = sg(k, 0, .5); s.lid.position.set(lerp(a.x, s.rest.x, u), lerp(a.y, s.rest.y, u) + Math.sin(u * PI) * .2, lerp(a.z, s.rest.z, u)); s.steam.userData.k = 1 - .4 * k; } };
  },
  /* ---------- หม้อทอด ---------- */
  micro() { const s = W.st.fry; empty(s.mf); s.mf.add(cyl(.085, .085, .006, mat('#F4F8FA', { roughness: .1, transparent: true, opacity: .6 }), 0, .003, 0, 28), food('rTako', 5, true, .5)); s.mf.children[1].position.y = .006;
    return { v: 'micro', ms: 2100, up(k, t) { s.mf.rotation.y = k * 5; s.glowM.emissiveIntensity = 1.5 + Math.sin(t * .018) * .5; }, end() { s.glowM.emissiveIntensity = 0; empty(s.mf); } }; },
  raw(id, n) { const s = W.st.fry, f = food(id, n, true); empty(s.food); s.food.add(f); s.fb.position.set(0, s.up, 0); return { v: 'fry', ms: 1000, up(k) { f.position.y = kf(k, [[0, .4], [.6, -.004], [.8, .006], [1, 0]])[0]; } }; },
  fry() { const S = ctx.S, m = DISH[S.id].main[0]; return fryer(0, m, potN(S.pot, m)); },
  drain() { const S = ctx.S, m = DISH[S.id].main[0]; return fryer(1, m, potN(S.pot, m)); },
  /* 0 เทลงกระปุก 1 ใส่เกลือ 2 ปิดฝาเขย่า */
  fsalt(i, n) {
    const s = W.st.fry, S = ctx.S, d = DISH[S.id], f = food(d.main[1], potN(S.pot, d.main[0]), false, .8), H = s.jarHome; empty(s.food); empty(s.jf); f.position.y = .012; s.jf.add(f); s.lid.visible = i === 2;
    if (i === 0) return { v: 'jar', ms: 900, up(k) { f.position.y = .012 + (1 - sg(k, 0, .7)) * .3; } };
    if (i === 1) { const b = T(s.g, PROP.shaker('#DDE6EA')), dr = T(s.g, rain(18, '#FFFFFF', .0024)); return { v: 'jar', ms: 420 * n + 400, up(k) { b.position.set(H.x + .055, .37 + wob(k, n, .014), H.z); b.rotation.z = 2.3; dr.set((k * n) % 1, V(H.x - .012, .31, H.z), .07, .05); } }; }
    return { v: 'jar', ms: 1500, up(k) { const q = seg(k, .14, .94), a = q > 0 && q < 1 ? 1 : 0; s.lid.position.y = .184 + (1 - sg(k, 0, .12)) * .2; s.jar.position.set(H.x + wob(q, 5, .018) * a, a * .05 + Math.abs(wob(q, 5, .03)) * a, H.z); s.jar.rotation.z = wob(q, 5, .12) * a; f.rotation.y = q * 9; }, end() { s.jar.position.copy(H); s.jar.rotation.z = 0; } };
  },
  /* ---------- ชาเขียว ---------- */
  twater() { const s = W.st.drink, j = s.jug, h = s.jugHome, st = T(s.g, stream('#CFEAF2', .008)), K = 1.15;
    return { v: 'drink', ms: 1700, up(k) { const [x, y, z, r] = kf(k, [[0, h.x, 0, h.z, 0], [.22, -.28, .2, 0, 1], [.8, -.28, .2, 0, 1.35], [1, h.x, 0, h.z, 0]]), u = sg(k, .25, .9); j.position.set(x, y, z); j.rotation.z = r; j.userData.fill(.9 - .45 * u);
      const on = k > .22 && k < .8; st.visible = on; if (on) { const a = V(x + K * (.062 * Math.cos(r) + .2 * Math.sin(r)), y + K * (-.062 * Math.sin(r) + .2 * Math.cos(r)), z); span(st, a, V(a.x + .008, .084, z)); }
      s.water.visible = u > 0; s.water.scale.setScalar(.3 + .7 * u); s.wm.color.set('#D6EEF4'); }, end() { j.position.copy(h); j.rotation.z = 0; } }; },
  tpow() { const s = W.st.drink, sp = T(s.g, PROP.spoon('#8AA32B')), dr = T(s.g, rain(24, '#8AA32B', .003));
    return { v: 'drink', ms: 1300, up(k) { const [x, y, z, r] = kf(k, [[0, .27, .14, .15, 0], [.3, -.01, .2, 0, 0], [.42, -.01, .2, 0, 1.2], [.75, -.01, .2, 0, 1.3], [1, .27, .24, .15, 0]]); sp.position.set(x, y, z); sp.rotation.z = r; sp.userData.blob.visible = k < .45; dr.set(seg(k, .4, .85), V(x - .02, y - .02, z), .088, .03); s.pow.visible = k > .45; s.pow.scale.setScalar(Math.max(.01, sg(k, .45, .95))); s.water.visible = true; } }; },
  whisk() { const s = W.st.drink, w = T(s.g, PROP.whisk()), c0 = new THREE.Color('#D6EEF4'), c1 = new THREE.Color('#9FAE2A'), bx = s.bowlHome.x;
    return { v: 'drink', ms: 2100, up(k) { const a = k * TAU * 4, q = sg(k, 0, .1) * (1 - sg(k, .92, 1)); w.position.set(bx + Math.cos(a) * .06 * q, .05 + (1 - q) * .2, Math.sin(a) * .05 * q); w.rotation.set(Math.sin(a) * .2, 0, Math.cos(a) * .2 - .15); s.wm.color.lerpColors(c0, c1, sg(k, .1, .85)); s.pow.scale.setScalar(Math.max(.01, 1 - sg(k, .05, .5))); s.pow.visible = k < .5; s.water.visible = true; } }; },
  /* 0 เทใส่เหยือก 1 เก็บเข้าตู้เย็น หรือวางหน้าเคาน์เตอร์ */
  tstore(i, n) {
    const s = W.st.drink, h = s.pitHome, bh = s.bowlHome;
    if (i === 0) { const st = T(s.g, stream('#A9B52C', .008)); s.wm.color.set('#9FAE2A');
      return { v: 'drink', ms: 1300, up(k) { const u = sg(k, 0, .25) * (1 - sg(k, .85, 1)), f = sg(k, .25, .85); s.bowl.position.set(bh.x + u * (h.x - .177 - bh.x), u * .315, u * h.z); s.bowl.rotation.z = -u; s.water.visible = f < .98; s.water.scale.setScalar(1 - .7 * f); s.pit.userData.fill(f);
        const on = k > .24 && k < .86; st.visible = on; if (on) span(st, V(h.x, .23, h.z), V(h.x, .012 + .17 * f, h.z)); }, end() { s.bowl.position.copy(bh); s.bowl.rotation.z = 0; s.water.visible = false; } }; }
    const cold = n < 3, to = cold ? s.inFridge : V(h.x - .1, 0, h.z - .2), mid = cold ? V(.56, .27, .22) : V(h.x - .05, .1, h.z - .1); s.pit.userData.fill(1);
    return { v: cold ? 'fridge' : 'drink', ms: 1500, up(k) { const u = sg(k, .12, .7), a = h.clone().lerp(mid, Math.min(1, u * 2)), p = u < .5 ? a : mid.clone().lerp(to, u * 2 - 1); s.pit.position.copy(p); if (cold) s.door.rotation.y = -1.9 * sg(k, 0, .2) * (1 - sg(k, .78, 1)); }, end() { s.door.rotation.y = 0; } };
  },
};

export function init(world) {
  W = world; const s = W.st;
  s.soup.steam = steam(s.soup.pan, 0, .1, 0, 6, .12, .3, .11); s.noodle.steam = steam(s.noodle.g, 0, .14, 0, 7, .3, .34, .13); s.fry.steam = steam(s.fry.g, 0, .16, 0, 6, .2, .3, .11);
  s.grill.steam = steam(s.grill.g, 0, .14, -.04, 8, .32, .32, .13); s.plate.steam = steam(s.plate.g, 0, .08, 0, 5, .09, .2, .08); W.passSteam = steam(W.scene, 0, 1.16, 1.27, 5, .09, .2, .08); W.heroSteam = steam(W.scene, -.45, 1.16, 1.27, 5, .09, .22, .085);
}
