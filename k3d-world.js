/* ร้านและครัว 3D: ห้องครัวด้านหลัง เคาน์เตอร์บาร์ โซนลูกค้า และสถานีทำอาหารทั้ง 7 จุด
   วาดตามรูปร้านจริง: ไม้สีอ่อน ผนังครีม ผ้าม่านขาว チホウ โคมกลม ระแนงไม้ แผนที่ 8 ภูมิภาค
   ผังสถานีเป็นแบบที่เกมจัดเอง ยังไม่ได้เทียบกับผังครัวของสาขาจริง */
import { THREE, SU, PI, TAU, rnd, V, tex, mat, glow, gloss, liquid, M, wood, mesh, box, cyl, sph, grp, at, lathe, disc, rbox, many, label, plane, span, TEX } from './k3d-kit.js';
import { logoTexture, loose } from './k3d-food.js';

const DS = m => { const c = m.clone(); c.side = THREE.DoubleSide; return c; };
const steelDS = DS(M.steel), chromeDS = DS(M.chrome), whiteDS = DS(M.white);
const noShadow = o => { o.traverse(x => { x.castShadow = false; }); return o; };
const txt = (t, w, h, o = {}) => { const m = new THREE.MeshBasicMaterial({ map: label(t, { w: o.pw || 256, h: o.ph || 128, size: o.size || 80, color: o.color || '#2B2320', bg: o.bg, font: o.font }), transparent: !o.bg, toneMapped: false }); return plane(w, h, m); };
const TH = '700 SIZEpx "Noto Sans Thai",system-ui,sans-serif';
const slats = (w, h, m = M.oak, gap = .05, d = .03) => { const n = Math.floor(w / gap); return many(new THREE.BoxGeometry(.02, h, d), m, n, (i, o) => { o.position.set(-w / 2 + gap / 2 + i * gap, 0, 0); }); };

/* ---------- อุปกรณ์ที่ใช้ซ้ำ ---------- */
export const PROP = {
  ladle(color = '#EAD79A') { const cup = mesh(new THREE.SphereGeometry(.046, 20, 10, 0, TAU, PI / 2, PI / 2), chromeDS), l = disc(.043, liquid(color), -.006, 24), h = cyl(.005, .005, .27, M.chrome, .075, .125, 0, 8); h.rotation.z = -.52; const g = grp(cup, l, h); g.userData.liq = l; return g; },
  spoon(color) { const cup = mesh(new THREE.SphereGeometry(.024, 16, 8, 0, TAU, PI / 2, PI / 2), chromeDS), b = sph(.021, mat(color, { roughness: .5 }), 0, .002, 0, 14, 10), h = cyl(.004, .004, .15, M.chrome, .05, .06, 0, 8); h.rotation.z = -.62; b.scale.y = .8; const g = grp(cup, b, h); g.userData.blob = b; return g; },
  bottle(color) { const g = grp(cyl(.026, .028, .11, new THREE.MeshPhysicalMaterial({ color, roughness: .3, transparent: true, opacity: .9 }), 0, .055, 0, 18), cyl(.027, .027, .012, M.white, 0, .116, 0, 18), cyl(.004, .014, .04, M.white, 0, .14, 0, 12)); return g; },
  shaker(color) { return grp(cyl(.024, .026, .07, mat(color, { roughness: .55 }), 0, .035, 0, 18), mesh(new THREE.SphereGeometry(.025, 16, 8, 0, TAU, 0, PI / 2), M.chrome, 0, .07, 0)); },
  milk() { const m = mat('#F8FBFF', { roughness: .5 }); const top = mesh(new THREE.CylinderGeometry(.004, .042, .03, 4), m, 0, .135, 0); top.rotation.y = PI / 4; return grp(box(.06, .12, .06, m, 0, .06, 0), box(.062, .04, .062, mat('#3D7DC4'), 0, .06, 0), top); },
  sticks() { const m = mat('#7A2E1C', { roughness: .45 }), a = cyl(.0025, .0042, .25, m, 0, .125, 0, 8), b = a.clone(); a.rotation.z = .045; a.position.x = -.006; b.rotation.z = -.045; b.position.x = .006; const g = grp(a, b); return g; },
  tub(color, t) { const g = grp(lathe([[0, 0], [.043, 0], [.05, .075], [.0465, .075], [.04, .008], [0, .008]], whiteDS, 24), disc(.044, mat(color, { roughness: .6 }), .06, 24)); if (t) g.add(mesh(new THREE.CylinderGeometry(.0492, .0452, .034, 14, 1, true, -.75, 1.5), new THREE.MeshBasicMaterial({ map: label(t, { w: 192, h: 88, size: 50, color: '#fff', bg: '#2B2320', font: TH }), toneMapped: false }), 0, .04, 0)); return g; },
  whisk() { const g = grp(cyl(.008, .009, .1, M.oakV, 0, .17, 0, 10)); for (let i = 0; i < 4; i++) { const t = mesh(new THREE.TorusGeometry(.03, .0018, 5, 20), M.chrome, 0, .07, 0); t.scale.set(1, 1.9, 1); t.rotation.y = i * PI / 4; g.add(t); } return g; },
  pitcher(color, fill = 1) { const g = grp(), gl = lathe([[0, 0], [.055, 0], [.062, .2], [.058, .2], [.051, .008], [0, .008]], M.glass, 28), hd = mesh(new THREE.TorusGeometry(.045, .007, 6, 16, PI), M.glass, .062, .11, 0), lq = cyl(.056, .05, .17, new THREE.MeshPhysicalMaterial({ color, roughness: .1, transparent: true, opacity: .85 }), 0, .095, 0, 24); hd.rotation.z = -PI / 2; gl.renderOrder = 3; lq.renderOrder = 1; lq.scale.y = fill; lq.position.y = .01 + .085 * fill; g.add(gl, hd, lq); g.userData.liq = lq; g.userData.fill = f => { lq.visible = f > .01; lq.scale.y = Math.max(.01, f); lq.position.y = .01 + .085 * f; }; return noShadow(g); },
  /* หม้อด้ามต้มซุป */
  pan(c = '#F4E9C6') { const g = grp(lathe([[0, 0], [.106, 0], [.116, .012], [.12, .088], [.124, .092], [.117, .093], [.112, .016], [0, .01]], steelDS, 40)), hd = cyl(.012, .014, .2, M.black, .215, .096, 0, 12), lm = liquid(c), liq = disc(.111, lm, .03, 40); hd.rotation.z = PI / 2 - .1; liq.receiveShadow = true; g.add(hd, box(.03, .012, .03, M.steelD, .125, .088, 0), liq); g.userData = { liq, lm }; return g; },
  /* กระชอนลวกเส้น */
  tebo() { const g = grp(cyl(.058, .046, .115, M.netMat, 0, -.0575, 0, 20, true), disc(.046, M.netMat, -.114, 16)), rim = mesh(new THREE.TorusGeometry(.058, .004, 6, 24), M.chrome), h = cyl(.006, .006, .24, M.black, 0, .1, -.1, 8); rim.rotation.x = PI / 2; h.rotation.x = -.75; g.add(rim, h); return g; },
  heart() { return new THREE.Sprite(new THREE.SpriteMaterial({ map: PROP.heartT ||= tex(64, 64, (c) => { c.translate(32, 34); c.scale(5.6, 5.6); c.fillStyle = '#E2452A'; c.strokeStyle = '#fff'; c.lineWidth = .7; const p = new Path2D('M0 3.4C-4.6 .2 -3.6 -3.4 -1.4 -3.2C-.4 -3.1 0 -2.2 0 -1.8C0 -2.2 .4 -3.1 1.4 -3.2C3.6 -3.4 4.6 .2 0 3.4Z'); c.fill(p); c.stroke(p); }), transparent: true, depthWrite: false })); },
};

/* ---------- คน: ลูกค้า 6 แบบจาก GUESTS และเชฟ ---------- */
const MOUTH = [0, 1, 2].map(m => tex(64, 44, (c) => { c.lineCap = 'round'; c.strokeStyle = '#5A2A18'; c.lineWidth = 5; if (m > 1) { c.fillStyle = '#8E2A1C'; c.beginPath(); c.moveTo(8, 10); c.quadraticCurveTo(32, 52, 56, 10); c.closePath(); c.fill(); c.fillStyle = '#F08A7A'; c.beginPath(); c.ellipse(32, 28, 10, 6, 0, 0, TAU); c.fill(); } else { c.beginPath(); if (m) { c.moveTo(12, 14); c.quadraticCurveTo(32, 36, 52, 14); } else { c.moveTo(12, 30); c.quadraticCurveTo(32, 10, 52, 30); } c.stroke(); } }));
export function person3(o = {}) {
  const { skin = '#F7CFA8', hair = '#3A2318', style = 0, shirt = o.uni ? '#B9A07A' : '#5E8FA3', hat, glass } = o, g = grp(), sk = mat(skin, { roughness: .62 }), hr = mat(hair, { roughness: .8 });
  const body = mesh(new THREE.CapsuleGeometry(.17, .24, 6, 16), mat(shirt, { roughness: .85 }), 0, 1.0, 0); body.scale.set(1.3, 1, .82);
  const head = grp(); head.position.set(0, 1.45, 0); const skull = sph(.125, sk, 0, 0, 0, 26, 18); skull.scale.set(1, 1.07, .98);
  const cap = mesh(new THREE.SphereGeometry(.133, 26, 12, 0, TAU, 0, PI * .55), hr, 0, .012, -.014); cap.rotation.x = -.3;
  head.add(skull, cap, sph(.03, sk, -.122, -.012, 0, 10, 8), sph(.03, sk, .122, -.012, 0, 10, 8));
  if (style === 1) { const l = mesh(new THREE.CapsuleGeometry(.118, .17, 4, 14), hr, 0, -.1, -.045); l.scale.set(1.12, 1, .72); head.add(l); }
  if (style === 2) head.add(sph(.058, hr, 0, .165, -.02, 14, 10));
  if (style === 3) for (let i = 0; i < 7; i++) { const c = mesh(new THREE.ConeGeometry(.04, .09, 8), hr, Math.sin(i * .9 - 2.7) * .085, .125 + Math.cos(i * .9 - 2.7) * .02, -.01 + (i % 2) * .04); c.rotation.z = -(i * .9 - 2.7) * .5; head.add(c); }
  const em = mat('#2E1A10', { roughness: .25 }), eyes = grp();
  for (const s of [-1, 1]) { const e = sph(.017, em, s * .046, .012, .111, 12, 10); e.scale.set(1, 1.35, .6); const hl = sph(.0055, glow('#fff', 1), s * .046 + .006, .022, .121, 6, 6), bl = mesh(new THREE.CircleGeometry(.024, 16), new THREE.MeshBasicMaterial({ color: '#F08A6C', transparent: true, opacity: .45 }), s * .074, -.04, .1005); bl.rotation.y = s * .62; bl.castShadow = false; eyes.add(e, hl); head.add(bl); }
  const mouth = plane(.068, .047, new THREE.MeshBasicMaterial({ map: MOUTH[1], transparent: true }), 0, -.056, .1215); mouth.rotation.x = .18; head.add(eyes, mouth);
  if (glass) { const gm = mat('#2E1A10', { roughness: .4 }); for (const s of [-1, 1]) head.add(mesh(new THREE.TorusGeometry(.033, .004, 6, 20), gm, s * .046, .012, .118)); head.add(box(.03, .005, .005, gm, 0, .014, .122)); }
  if (hat) { head.add(cyl(.132, .13, .05, M.white, 0, .072, -.004, 24, true), sph(.015, mat('#B4532A'), 0, .074, .129, 10, 8), box(.05, .035, .012, M.white, .135, .07, -.02)); }
  g.add(body, cyl(.05, .056, .09, sk, 0, 1.3, 0, 14), head);
  /* ชุดพนักงาน: โลโก้ที่อกซ้าย ผ้ากันเปื้อนเอว ผ้าคาดผมผูกโบ */
  if (o.uni) { const ap = mat('#3B2116', { roughness: .85 }), wb = cyl(.178, .178, .11, ap, 0, .83, 0, 24, true), sk2 = cyl(.184, .2, .34, ap, 0, .61, 0, 24), lg = plane(.085, .0363, PROP.chestM ||= new THREE.MeshBasicMaterial({ map: logoTexture(), transparent: true, toneMapped: false }), .085, 1.135, .134);
    wb.scale.set(1.3, 1, .82); sk2.scale.set(1.3, 1, .82); lg.rotation.y = .28; g.add(wb, sk2, lg, cyl(.052, .058, .016, mat('#AE9168', { roughness: .85 }), 0, 1.262, 0, 16));
    /* แขนเสื้อสั้นกับแขน ห้อยข้างลำตัว มือวางหน้าผ้ากันเปื้อน */
    for (const sx of [-1, 1]) { const tee = body.material, sh = V(sx * .2, 1.195, 0), sl = V(sx * .252, 1.06, .014), elb = V(sx * .264, .99, .024), hd = V(sx * .232, .845, .092);
      const arm = grp(sph(.064, tee, sh.x, sh.y, sh.z, 14, 10), span(cyl(.055, .064, 1, tee, 0, 0, 0, 14), sh, sl), span(cyl(.042, .042, 1, sk, 0, 0, 0, 12), sl, elb), sph(.042, sk, elb.x, elb.y, elb.z, 12, 8), span(cyl(.038, .042, 1, sk, 0, 0, 0, 12), elb, hd), sph(.046, sk, hd.x, hd.y, hd.z, 12, 10));
      arm.children.forEach(m => { m.receiveShadow = false; }); g.add(arm); } }
  if (o.band) { const bm = mat('#3B2116', { roughness: .8 }), b = mesh(new THREE.TorusGeometry(.129, .017, 8, 24, PI), bm, 0, .012, 0), bow = grp(sph(.017, bm, 0, 0, 0, 10, 8)); b.rotation.x = .32; b.scale.z = 1.5;
    for (const sx of [-1, 1]) { const l = sph(1, bm, sx * .04, .026, 0, 12, 8); l.scale.set(.046, .027, .015); l.rotation.z = sx * .62; bow.add(l); } bow.position.set(.01, .152, .046); bow.rotation.x = -.25; head.add(b, bow, sph(.05, hr, 0, .0, -.128, 12, 10)); }
  g.userData = { head, eyes, mood: 1, setMood(m) { mouth.material.map = MOUTH[m]; mouth.material.needsUpdate = true; this.mood = m; } };
  return g;
}

/* ---------- ร้าน ---------- */
export function buildWorld(scene) {
  const W = { st: {}, tick: [], scene }, add = o => { scene.add(o); return o; };
  const flr = (w, d, m, x, z, y = 0) => { const o = plane(w, d, m, x, y, z); o.rotation.x = -PI / 2; o.receiveShadow = true; return add(o); };
  const wall = (w, h, m, x, y, z, ry) => { const o = plane(w, h, m, x, y, z); o.rotation.y = ry; o.receiveShadow = true; return add(o); };
  /* พื้น ผนัง เพดาน */
  flr(7.2, 3.6, M.floor, 0, -.2); flr(7.2, 4.8, M.plank, 0, 3.9); flr(22, 12, mat('#D9D6CF', { roughness: .45 }), 0, 12.2);
  wall(7.2, 3, M.tile, 0, 1.5, -2, 0); wall(3.6, 3, M.tile, -3.6, 1.5, -.2, PI / 2); wall(3.6, 3, M.tile, 3.6, 1.5, -.2, -PI / 2);
  wall(4.8, 3, M.cream, -3.6, 1.5, 3.9, PI / 2); wall(4.8, 3, M.cream, 3.6, 1.5, 3.9, -PI / 2);
  const ceil = plane(7.2, 8.4, M.white, 0, 3, 2.2); ceil.rotation.x = PI / 2; add(ceil);
  for (const [x, z] of [[-2, 2.6], [0, 2.6], [2, 2.6], [-2, 4.6], [0, 4.6], [2, 4.6], [-1.5, -.6], [1.5, -.6]]) { const d = disc(.09, glow('#FFF4D6', 2.2), 2.995, 16); d.rotation.x = PI / 2; d.position.set(x, 2.995, z); add(d); }

  /* ---------- แนวเตาด้านหลัง ---------- */
  const hl = add(grp()); hl.position.set(0, 0, -1.625);
  hl.add(box(5.2, .8, .73, M.steelD, 0, .4, 0), box(5.26, .06, .79, M.steel, 0, .83, 0), box(5.2, .1, .7, M.black, 0, .05, .0));
  for (let i = 0; i < 6; i++) { hl.add(box(.012, .6, .012, M.iron, -2.6 + i * 1.04, .45, .368)); if (i < 5) hl.add(box(.16, .015, .02, M.chrome, -2.08 + i * 1.04, .7, .375)); }
  hl.add(box(4.9, .03, .28, M.steel, 0, 1.55, -.22)); for (const o of [box(5.0, .4, .86, M.steel, 0, 2.25, .02), box(5.04, .05, .9, M.steelD, 0, 2.04, .02)]) { o.castShadow = false; hl.add(o); }
  for (let i = 0; i < 5; i++) hl.add(box(.03, .3, .03, M.steelD, -2.2 + i * 1.1, 1.7, -.34));
  /* ของบนชั้น: ชามซ้อน กล่อง ถัง */
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) hl.add(at(lathe([[0, 0], [.04, 0], [.1, .055], [.104, .06], [.096, .058], [.04, .008], [0, .008]], M.china, 20), -1.9 + i * .26, 1.566 + k * .022, -.22));
  for (let i = 0; i < 5; i++) hl.add(rbox(.2, .13, .2, .02, mat(['#F3EEE3', '#E9E4D8', '#DDE6EA'][i % 3], { roughness: .5 }), .2 + i * .26, 1.632, -.22));
  for (let i = 0; i < 3; i++) hl.add(cyl(.085, .085, .2, M.steel, 1.7 + i * .22, 1.666, -.22, 20));
  /* ใบออเดอร์ */
  hl.add(box(1.4, .02, .02, M.chrome, 0, 1.92, .44)); for (let i = 0; i < 5; i++) hl.add(at(plane(.09, .16, mat('#FFFDF4', { roughness: .9, side: THREE.DoubleSide })), -.5 + i * .25, 1.83, .44, (i % 2 ? .1 : -.08)));

  const station = (x, z, ry, parent = scene) => { const g = grp(); g.position.set(x, .86, z); g.rotation.y = ry; parent.add(g); return g; };
  const frame = (g, w, d, h, ow, od, m = M.steel) => { const sx = (w - ow) / 2, sz = (d - od) / 2; g.add(box(sx, h, d, m, -(w - sx) / 2, h / 2, 0), box(sx, h, d, m, (w - sx) / 2, h / 2, 0), box(ow, h, sz, m, 0, h / 2, -(d - sz) / 2), box(ow, h, sz, m, 0, h / 2, (d - sz) / 2), box(ow, .01, od, M.steelD, 0, .005, 0)); };
  const bubbles = (n, rx, rz, size, c = '#fff') => { const R = rnd(n + 3), seeds = Array.from({ length: n }, () => [R() * TAU, Math.sqrt(R()), R() * 9, .6 + R() * .8]), o = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: c, roughness: .1, transparent: true, opacity: .55 }), n), d = new THREE.Object3D(); o.castShadow = false; o.userData = { k: 0, seeds, up(t) { o.visible = this.k > .01; if (!o.visible) return; seeds.forEach(([a, q, ph, sp], i) => { const u = ((t * sp * (1.2 + this.k)) + ph) % 1, s = size * (.4 + .9 * Math.sin(u * PI)) * (.5 + this.k * .5); d.position.set(Math.cos(a + Math.floor(t * sp + ph)) * q * rx, s * .2, Math.sin(a + Math.floor(t * sp + ph) * 1.7) * q * rz); d.scale.set(s, s * .55, s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.instanceMatrix.needsUpdate = true; } }; W.tick.push(t => o.userData.up(t)); return o; };

  /* สถานี 1: เตาซุป */
  { const s = station(1.805, -1.6, 0), pan = PROP.pan(), { liq, lm } = pan.userData, bits = grp(), fl = [];
    s.add(rbox(.62, .025, .5, .02, M.black, 0, .0125, 0));
    for (const x of [-.16, .16]) s.add(cyl(.02, .022, .02, M.chrome, x, .03, .215, 16));
    const ring = mesh(new THREE.TorusGeometry(.1, .008, 6, 28), M.iron, 0, .034, .02); ring.rotation.x = PI / 2; s.add(ring); for (let i = 0; i < 4; i++) { const p = box(.07, .012, .014, M.iron, Math.cos(i * PI / 2 + .78) * .1, .04, .02 + Math.sin(i * PI / 2 + .78) * .1); p.rotation.y = -(i * PI / 2 + .78); s.add(p); }
    const fm = new THREE.MeshBasicMaterial({ color: '#FF9A2E', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }), fb = new THREE.MeshBasicMaterial({ color: '#4E8BFF', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, c = new THREE.Mesh(new THREE.ConeGeometry(.008, .03, 6), i % 2 ? fm : fb); c.position.set(Math.cos(a) * .114, .04, .02 + Math.sin(a) * .114); c.userData.a = a; s.add(c); fl.push(c); }
    pan.position.set(0, .048, .02); liq.visible = false; const bub = bubbles(18, .09, .09, .009); bub.position.y = .031; pan.add(bits, bub); s.add(pan);
    /* หม้อสต๊อก ขวดน้ำมัน กระปุกเบส */
    const pot = grp(lathe([[0, 0], [.13, 0], [.14, .01], [.14, .24], [.145, .245], [.136, .245], [.134, .012], [0, .012]], steelDS, 32), disc(.133, liquid('#EAD79A'), .19, 32)); pot.position.set(-.42, 0, -.08); for (const sx of [-1, 1]) pot.add(box(.03, .012, .05, M.steelD, sx * .15, .2, 0)); s.add(pot);
    const ld = PROP.ladle('#EAD79A'); ld.position.set(-.42, .2, -.08); ld.rotation.set(0, .6, -.5); s.add(ld);
    ['bShio', 'bShoyu', 'bTonk', 'bPaitan', 'chilipaste'].forEach((id, i) => s.add(at(PROP.tub(ING[id].c, ING[id].t), -.2 + i * .112, 0, -.19)));
    ['#F8E9B8', '#D9A23C', '#C9341B'].forEach((c, i) => s.add(at(PROP.bottle(c), .42 + (i % 2) * .07, 0, -.16 + i * .1)));
    ['#D8481F', '#FFFFFF', '#DDE6EA'].forEach((c, i) => s.add(at(PROP.shaker(c), .4 + (i % 2) * .08, 0, .14 + i * .0)));
    let heat = 0; W.tick.push(t => { fl.forEach((c, i) => { const k = heat ? .35 + heat * .32 + Math.sin(t * 19 + i * 2.1) * .12 : 0; c.visible = k > 0; c.scale.set(1, k, 1); c.position.y = .034 + k * .015; }); });
    W.st.soup = { g: s, pan, liq, lm, bits, bub, home: pan.position.clone(), heat: v => { heat = v; } }; }

  /* สถานี 2: หม้อลวกเส้น */
  { const s = station(.78, -1.6, 0); frame(s, .68, .52, .13, .52, .38);
    const water = plane(.52, .38, M.water, 0, .108, 0); water.rotation.x = -PI / 2; s.add(water); const bub = bubbles(34, .23, .16, .011); bub.position.y = .11; bub.userData.k = .5; s.add(bub);
    for (const z of [-.19, .19]) s.add(box(.56, .012, .012, M.chrome, 0, .135, z));
    for (let i = 0; i < 3; i++) { const t = PROP.tebo(); t.position.set(-.16 + i * .16, .15, -.12); s.add(t); }
    s.add(rbox(.18, .05, .07, .01, M.black, .22, .155, -.3), at(txt('1:45', .12, .04, { color: '#9BF28A', bg: '#1d2a20', pw: 192, ph: 64, size: 46, font: '700 SIZEpx ui-monospace,Menlo,monospace' }), .22, .158, -.264));
    /* อ่างน้ำเย็น */
    const ice = grp(lathe([[0, 0], [.1, 0], [.15, .085], [.156, .09], [.146, .09], [.1, .01], [0, .01]], chromeDS, 32), disc(.138, new THREE.MeshPhysicalMaterial({ color: '#8CCBE6', roughness: .06, transparent: true, opacity: .85 }), .07, 28)); ice.position.set(-.53, 0, .04);
    const R = rnd(8); for (let i = 0; i < 9; i++) { const c = rbox(.03, .03, .03, .008, M.ice, Math.cos(i * .7) * .09 * R(), .075, Math.sin(i * .7) * .09 * R()); c.rotation.set(R(), R() * 3, R()); ice.add(c); } s.add(ice);
    const tb = PROP.tebo(), nest = grp(); nest.position.y = -.108; tb.add(nest); tb.visible = false; s.add(tb);
    const bowl = grp(lathe([[0, -18], [12.6, -18], [12.8, -16.4], [17.5, -14.2], [24.5, -8.6], [30.6, -1.6], [34.6, 5.2], [35.2, 6.4], [34.6, 7], [33.4, 6.6], [29.6, 3.9], [24.5, 0], [21.6, -4.4], [16, -9.4], [8, -12.5], [0, -13]], M.china, 48)); bowl.scale.setScalar(SU); bowl.visible = false; s.add(bowl);
    W.st.noodle = { g: s, tb, nest, bowl, bub, ice }; }

  /* สถานี 3: หม้อทอด */
  { const s = station(-.52, -1.6, 0); frame(s, .5, .5, .15, .34, .3);
    const oil = plane(.34, .3, M.oil, 0, .118, 0); oil.rotation.x = -PI / 2; oil.receiveShadow = true; s.add(oil); const bub = bubbles(40, .14, .12, .008, '#FFF0B8'); bub.position.y = .12; s.add(bub);
    s.add(box(.3, .02, .02, M.chrome, 0, .29, -.2), box(.012, .15, .012, M.chrome, -.14, .22, -.2), box(.012, .15, .012, M.chrome, .14, .22, -.2), rbox(.14, .03, .05, .01, M.black, .12, .165, .215));
    const fb = grp(), food = grp(), side = (w, h, x, y, z, ry) => { const p = plane(w, h, M.netMat, x, y, z); p.rotation.y = ry; return p; }, bot = plane(.27, .2, M.netMat, 0, 0, 0); bot.rotation.x = -PI / 2;
    fb.add(bot, side(.27, .09, 0, .045, -.1, 0), side(.27, .09, 0, .045, .1, 0), side(.2, .09, -.135, .045, 0, PI / 2), side(.2, .09, .135, .045, 0, PI / 2), food);
    for (const z of [-.1, .1]) fb.add(box(.28, .006, .006, M.chrome, 0, .09, z)); for (const x of [-.135, .135]) fb.add(box(.006, .006, .2, M.chrome, x, .09, 0));
    for (const sx of [-1, 1]) fb.add(span(cyl(.003, .003, 1, M.chrome, 0, 0, 0, 6), V(sx * .07, .09, .1), V(sx * .014, .118, .215)));
    const hd = cyl(.013, .013, .11, M.rubber, 0, .125, .268, 12); hd.rotation.x = PI / 2 - .13; fb.add(hd); fb.position.set(0, .2, 0); s.add(fb);
    /* กระปุกเขย่าเกลือ + ไมโครเวฟ */
    const jar = grp(lathe([[0, 0], [.066, 0], [.074, .17], [.07, .17], [.063, .008], [0, .008]], new THREE.MeshPhysicalMaterial({ color: '#F4F8FA', roughness: .08, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }), 28)), jf = grp(), lid = cyl(.078, .078, .028, M.rubber, 0, .184, 0, 24); jar.children[0].renderOrder = 3; jar.children[0].castShadow = false; jar.add(jf, lid); jar.position.set(.43, 0, .08); s.add(jar);
    /* ไมโครเวฟ: ตัวตู้กลวง มองเห็นของข้างในผ่านกระจก */
    const mwM = mat('#E7E2DA', { roughness: .5 }), glowM = new THREE.MeshStandardMaterial({ color: '#4a3420', emissive: '#FFCB52', emissiveIntensity: 0, roughness: .7, side: THREE.BackSide }), kn = cyl(.014, .014, .01, M.steelD, .135, .07, .146, 12); kn.rotation.x = PI / 2;
    const mw = grp(box(.36, .02, .28, mwM, 0, .01, 0), box(.36, .02, .28, mwM, 0, .21, 0), box(.02, .18, .28, mwM, -.17, .11, 0), box(.09, .18, .28, mwM, .135, .11, 0), box(.25, .18, .02, mwM, -.035, .11, -.13), mesh(new THREE.BoxGeometry(.246, .176, .246), glowM, -.035, .11, .005),
      at(plane(.25, .18, new THREE.MeshPhysicalMaterial({ color: '#2a2018', roughness: .08, transparent: true, opacity: .3, depthWrite: false })), -.035, .11, .141), box(.07, .15, .005, M.black, .135, .11, .141), kn);
    mw.children[5].castShadow = mw.children[5].receiveShadow = false; mw.children[6].renderOrder = 4; mw.position.set(-.47, 0, -.08); mw.rotation.y = .35; s.add(mw);
    const mf = grp(); mf.position.set(-.035, .021, .01); mw.add(mf);
    W.st.fry = { g: s, fb, food, bub, jar, jarHome: jar.position.clone(), jf, lid, mw, mf, glowM, up: .2, down: .096 }; }

  /* สถานี 4: เตาย่างเกี๊ยวซ่า */
  { const s = station(-1.9, -1.6, 0); s.add(rbox(.68, .1, .52, .02, M.steel, 0, .05, 0), box(.56, .014, .36, mat('#221C1A', { metalness: .7, roughness: .32 }), 0, .105, -.04));
    s.add(box(.58, .06, .012, M.steel, 0, .13, -.226), box(.012, .06, .37, M.steel, -.286, .13, -.04), box(.012, .06, .37, M.steel, .286, .13, -.04));
    const knob = grp(cyl(.024, .026, .022, M.black, 0, .011, 0, 20), box(.005, .004, .022, M.white, 0, .024, -.01)); knob.position.set(.22, .1, .215); s.add(knob);
    const on = glow('#F08A2A', 0); s.add(sph(.009, glow('#36B44A', 2), -.25, .104, .215, 10, 8), mesh(new THREE.SphereGeometry(.009, 10, 8), on, -.215, .104, .215));
    const lc = document.createElement('canvas'); lc.width = 256; lc.height = 80; const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; const lp = plane(.19, .06, new THREE.MeshBasicMaterial({ map: lt, toneMapped: false }), -.02, .1012, .215); lp.rotation.x = -PI / 2; s.add(lp);
    let lastT; const setT = t => { if (t === lastT) return; lastT = t; const c = lc.getContext('2d'); c.fillStyle = '#1d2a20'; c.fillRect(0, 0, 256, 80); c.fillStyle = '#9BF28A'; c.font = '700 44px "Noto Sans Thai",system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 128, 42); lt.needsUpdate = true; }; setT('ปิดอยู่');
    const oilG = grp(), food = grp(), pud = disc(.105, new THREE.MeshPhysicalMaterial({ color: '#CFEAF2', roughness: .05, transparent: true, opacity: .45 }), .114, 28); pud.scale.set(1.15, .8, 1); pud.position.z = -.04; pud.visible = false; oilG.position.set(0, .113, -.04); food.position.set(0, .112, -.04); food.scale.setScalar(1.25); s.add(oilG, food, pud);
    const lid = grp(rbox(.27, .055, .19, .025, M.steel, 0, .0275, 0), cyl(.01, .01, .1, M.black, 0, .075, 0, 10)); lid.children[1].rotation.z = PI / 2; lid.add(box(.01, .03, .01, M.black, -.045, .062, 0), box(.01, .03, .01, M.black, .045, .062, 0)); const rest = V(.46, 0, .06), onP = V(0, .112, -.04); lid.position.copy(rest); s.add(lid);
    s.add(at(lathe([[0, 0], [.07, 0], [.08, .1], [.076, .1], [.067, .008], [0, .008]], steelDS, 24), -.47, 0, .06), at(disc(.072, M.water, .08, 20), -.47, .08, .06));
    W.st.grill = { g: s, knob, on, setT, oilG, food, pud, lid, rest, onP }; }

  /* ---------- เคาน์เตอร์หน้า: โต๊ะจัดจาน บาร์ลูกค้า ผ้าม่าน ---------- */
  const fc = add(grp());
  fc.add(box(5.2, .8, .62, M.steelD, 0, .4, .68), box(5.26, .06, .68, mat('#8D959A', { metalness: .5, roughness: .62, roughnessMap: M.steel.roughnessMap, envMapIntensity: .55 }), 0, .83, .68), box(5.2, .1, .6, M.black, 0, .05, .66), box(5.36, 1.05, .1, M.oak, 0, .525, 1.05), box(5.5, .055, .58, wood(4, .5), 0, 1.0525, 1.27), box(5.36, 1.0, .04, M.oak, 0, .5, 1.52));
  fc.add(at(slats(5.3, .92), 0, .52, 1.555), at(cyl(.02, .02, 5.2, M.chrome, 0, .22, 1.66, 10), 0, .22, 1.66)); fc.children[fc.children.length - 1].rotation.z = PI / 2;
  for (let i = 0; i < 5; i++) { const x = -1.8 + i * .9, st = grp(cyl(.17, .16, .05, M.oak, 0, .7, 0, 24), cyl(.02, .02, .68, M.black, 0, .35, 0, 10), cyl(.15, .17, .02, M.black, 0, .01, 0, 20)); st.position.set(x, 0, 1.95); fc.add(st); }
  /* ของบนบาร์ */
  for (let i = 0; i < 5; i++) { const x = -2.25 + i * .9; fc.add(rbox(.1, .09, .22, .01, M.oak, x, 1.125, 1.16), cyl(.03, .03, .1, mat('#2B2320', { roughness: .4 }), x + .12, 1.13, 1.14, 14)); }
  /* เสา คานไม้ ผ้าม่าน */
  for (const x of [-2.72, 2.72]) fc.add(box(.16, 3, .2, M.oakV, x, 1.5, 1.08)); for (const x of [-3.2, 3.2]) fc.add(box(.8, 3, .1, M.cream, x, 1.5, 1.08));
  fc.add(box(5.3, .3, .22, M.oak, 0, 2.3, 1.08), at(slats(5.2, .26, M.oak, .045), 0, 2.3, 1.2), box(5.3, .56, .1, M.cream, 0, 2.72, 1.08), cyl(.012, .012, 5, M.oak, 0, 2.1, 1.14, 10)); fc.children[fc.children.length - 1].rotation.z = PI / 2;
  fc.children.slice(-4).forEach(o => o.traverse(m => { m.castShadow = false; }));
  const um = txt('うまい…', 1.5, .38, { pw: 512, ph: 128, size: 92 }); um.position.set(1.3, 2.72, 1.135); fc.add(um);
  const nor = []; ['', '', 'チ', 'ホ', 'ウ', '', ''].forEach((t, i) => { const p = grp(), c = mesh(new THREE.PlaneGeometry(.66, .4), mat('#FFFFFF', { roughness: .95, side: THREE.DoubleSide }), 0, -.2, 0); c.castShadow = false; p.add(c); if (t) { const l = txt(t, .32, .32, { pw: 128, ph: 128, size: 96 }); l.position.set(0, -.21, .003); p.add(l); } p.position.set(-2.1 + i * .7, 2.1, 1.14); fc.add(p); nor.push(p); });
  W.tick.push(t => nor.forEach((p, i) => { p.rotation.x = Math.sin(t * 1.1 + i * .8) * .035; }));

  /* สถานี 5: จัดหน้า จัดจาน */
  { const s = station(0, .64, PI); s.add(box(.98, .016, .2, M.steelD, 0, .008, -.27));
    const fills = [['#7DB548', 'scallion'], ['#3A241C', 'mushroom'], ['#DDB06A', 'bamboo'], ['#E3AC9B', 'pork'], ['#F7E8C8', 'egg']];
    fills.forEach(([c, id], i) => { const x = -.39 + i * .195, pan = grp(rbox(.18, .055, .15, .018, M.steel, 0, .0275, 0), box(.155, .012, .125, mat(c, { roughness: .7 }), 0, .052, 0)); pan.position.set(x, .012, -.27); const f = loose(id, id === 'pork' ? 3 : id === 'egg' ? 3 : id === 'bamboo' ? 4 : 3); f.scale.setScalar(SU * 1.5); f.position.set(0, .058, 0); pan.add(f); s.add(pan); });
    s.add(at(cyl(.035, .03, .11, M.steel, 0, .055, 0, 16), -.4, 0, .02)); for (let i = 0; i < 5; i++) { const c = cyl(.003, .003, .2, mat('#7A2E1C'), -.4 + (i - 2) * .008, .13, .02 + (i % 2) * .008, 6); c.rotation.z = (i - 2) * .05; s.add(c); }
    ['#C9341B', '#FFF6CF', '#4A2412'].forEach((c, i) => s.add(at(PROP.bottle(c), .38 + (i % 2) * .065, 0, -.02 + i * .075)));
    s.add(at(PROP.shaker('#3A2A20'), -.3, 0, .16), at(PROP.shaker('#FFF3CF'), -.37, 0, .14));
    const hold = grp(); s.add(hold); W.st.plate = { g: s, hold }; }

  /* สถานี 6: เครื่องดื่ม */
  { const s = station(-1.55, .67, PI), wm = new THREE.MeshPhysicalMaterial({ color: '#D6EEF4', roughness: .06, transparent: true, opacity: .9 }), water = disc(.136, wm, .084, 32), pow = grp(mesh(new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, PI / 2), mat('#7E9A22', { roughness: .9 })));
    pow.children[0].scale.set(.05, .018, .05); pow.position.y = .085; pow.visible = water.visible = false;
    const bowl = grp(lathe([[0, 0], [.06, 0], [.13, .05], [.16, .1], [.166, .104], [.156, .103], [.125, .052], [.06, .012], [0, .01]], chromeDS, 40), water, pow); bowl.position.set(-.04, 0, 0); s.add(bowl);
    const pit = PROP.pitcher('#A9B52C', 0); pit.position.set(.26, 0, -.04); pit.userData.fill(0); s.add(pit);
    const jug = PROP.pitcher('#CFEAF2', .9); jug.position.set(-.36, 0, -.16); jug.scale.setScalar(1.15); jug.rotation.y = PI; s.add(jug);
    s.add(at(PROP.tub('#8AA32B'), .27, 0, .15));
    /* ตู้เย็นใต้เคาน์เตอร์ตั้งโชว์: ตัวตู้กลวง ประตูกระจกเปิดได้ */
    const frM = mat('#EEF2F3', { roughness: .4 }), fr = grp(box(.4, .02, .4, frM, 0, .01, 0), box(.4, .04, .4, frM, 0, .5, 0), box(.02, .47, .4, frM, -.19, .255, 0), box(.02, .47, .4, frM, .19, .255, 0), box(.36, .47, .02, mat('#F2FAFD', { roughness: .6 }), 0, .255, -.19), box(.36, .012, .36, M.chrome, 0, .215, 0));
    const door = grp(plane(.38, .46, M.glass, .19, 0, 0), box(.38, .018, .012, frM, .19, .225, 0), box(.38, .018, .012, frM, .19, -.225, 0), box(.012, .2, .02, M.chrome, .355, 0, .014)); door.children[0].renderOrder = 4; door.position.set(-.19, .25, .202);
    fr.add(door, at(txt('2-5 °C', .16, .034, { color: '#2B6CB0', bg: '#EEF2F3', pw: 256, ph: 56, size: 40, font: TH }), 0, .5, .2015)); fr.position.set(.72, 0, -.08); fr.rotation.y = -.5; s.add(fr);
    const hold = grp(); hold.position.set(0, 0, .19); s.add(hold);
    W.st.drink = { g: s, bowl, bowlHome: bowl.position.clone(), water, wm, pow, pit, pitHome: pit.position.clone(), jug, jugHome: jug.position.clone(), fr, door, inFridge: V(.72, .222, -.08), hold }; }

  /* ---------- โซนลูกค้า ---------- */
  const dn = add(grp());
  const map = tex(1024, 512, (c, w, h) => { c.fillStyle = '#F8F1E4'; c.fillRect(0, 0, w, h); c.fillStyle = '#6B5644'; c.font = '700 44px system-ui,sans-serif'; c.fillText('8 MAIN REGIONS', 60, 150); c.fillText('OF JAPAN', 60, 204); c.save(); c.translate(400, 60); c.scale(5.4, 5.4); c.fillStyle = '#EAD2A6'; c.strokeStyle = '#C9A56C'; c.lineWidth = .8; try { Object.entries(REGION).filter(r => r[0] !== 'thailand').forEach(r => { const p = new Path2D(r[1]); c.fill(p); c.stroke(p); }); } catch {} [[90, 15], [80, 35], [69, 55], [55, 50], [42, 57], [27, 50], [12, 59]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 3.6, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#A97C46'; c.stroke(); c.beginPath(); c.arc(a, b, 2, 0, TAU); c.fillStyle = '#D97A2B'; c.fill(); }); c.restore(); });
  const mp = plane(3.8, 1.9, new THREE.MeshStandardMaterial({ map, roughness: .9 }), -3.59, 1.75, 4.0); mp.rotation.y = PI / 2; dn.add(mp);
  const lg = new THREE.MeshBasicMaterial({ map: logoTexture(), transparent: true, toneMapped: false }); const l1 = plane(1.0, .427, lg, -3.585, 2.45, 2.55); l1.rotation.y = PI / 2; dn.add(l1);
  dn.add(box(.46, .46, 4.2, M.oak, -3.36, .23, 3.95), box(.08, .5, 4.2, M.oak, -3.55, .72, 3.95));
  const chair = (x, z, ry) => { const c = grp(box(.4, .04, .4, M.oak, 0, .46, 0), box(.4, .36, .03, M.oak, 0, .7, -.19)); for (const [a, b] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) c.add(box(.03, .46, .03, M.oak, a, .23, b)); c.position.set(x, 0, z); c.rotation.y = ry; return c; };
  const table = (x, z, w = .7) => grp(at(rbox(w, .04, .7, .03, wood(1, 1), 0, .76, 0), x, 0, z), cyl(.03, .03, .72, M.black, x, .37, z, 10), cyl(.2, .22, .02, M.black, x, .01, z, 20));
  for (const z of [2.7, 3.95, 5.2]) dn.add(table(-2.72, z), chair(-2.1, z, -PI / 2));
  for (const z of [3.1, 4.7]) dn.add(table(2.2, z, 1.2), chair(1.85, z - .62, 0), chair(2.55, z - .62, 0), chair(1.85, z + .62, PI), chair(2.55, z + .62, PI));
  const lamps = []; for (const [x, y, z] of [[-2.72, 2.05, 2.7], [-2.72, 2.05, 5.2], [2.2, 2.1, 3.9], [-1.0, 2.2, 3.4]]) { const b = sph(.17, glow('#FFF6E0', 1.6), x, y, z, 22, 16); b.castShadow = false; dn.add(b, cyl(.004, .004, 3 - y - .16, M.iron, x, (3 + y + .16) / 2, z, 6)); lamps.push(b); }
  /* ผนังขวา: ภาพลายเส้นชามราเมง */
  const art = tex(512, 512, (c, w) => { c.fillStyle = '#FBF8F2'; c.fillRect(0, 0, w, w); c.strokeStyle = '#2B2320'; c.lineWidth = 7; c.lineCap = 'round'; c.translate(256, 300); c.scale(22, 22); c.lineWidth = .32; c.stroke(new Path2D('M-4.6 0H4.6Q4 4.4 0 4.4T-4.6 0Z')); c.stroke(new Path2D('M-2 0V-6M-.6 0V-6.3M.8 0V-6.6M-4 -5.6L4 -7.2M-4 -4.8L4 -6.4')); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#2B2320'; c.font = '600 34px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('—  RAMEN  —', 256, 450); });
  const ar = plane(1.9, 1.9, new THREE.MeshStandardMaterial({ map: art, roughness: .9 }), 3.59, 1.6, 4.1); ar.rotation.y = -PI / 2; dn.add(ar);
  /* หน้าร้าน: คานระแนง ป้าย CHIHO เสา ラーメン */
  dn.add(box(7.2, .56, .3, M.oak, 0, 2.72, 6.25), at(slats(2.9, .44, M.oak, .045), -1.95, 2.72, 6.42), at(slats(1.0, .44, M.oak, .045), 3.0, 2.72, 6.42), box(2.7, .5, .06, mat('#FFFFFF', { roughness: .6 }), .95, 2.72, 6.42));
  const sg = plane(1.08, .46, lg, .95, 2.72, 6.455); dn.add(sg);
  dn.add(box(.5, 2.45, .3, mat('#FBF8F2', { roughness: .8 }), -.75, 1.22, 6.25), at(txt('ラ\nー\nメ\nン', .3, 1.05, { pw: 128, ph: 448, size: 84, bg: '#FFFFFF' }), -.75, 1.45, 6.405));
  for (const x of [-3.52, 3.52]) dn.add(box(.16, 2.45, .3, M.oakV, x, 1.22, 6.25));
  dn.add(box(2.4, .5, .05, M.oak, -2.2, .25, 6.25), at(slats(2.4, .44, M.oak, .06, .02), -2.2, .74, 6.25));
  /* จอเมนูข้างเสา */
  const poster = new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }); (window.HQ?.photo ? HQ.photo('tantan.jpg') : Promise.resolve('img/tantan.jpg')).then(u => new THREE.TextureLoader().load(u, t => { t.colorSpace = THREE.SRGBColorSpace; poster.map = t; poster.needsUpdate = true; })).catch(() => {});
  dn.add(box(.62, 1.0, .05, M.black, -2.72, 1.55, 1.2), at(plane(.56, .43, poster), -2.72, 1.72, 1.228), at(txt('TANTANMEN', .5, .1, { color: '#fff', pw: 512, ph: 96, size: 60, font: '700 SIZEpx system-ui,sans-serif' }), -2.72, 1.33, 1.228));

  /* คนในร้าน */
  const seat = (o, x, z, ry) => { const p = person3(o); p.position.set(x, -.3, z); p.rotation.y = ry; add(p); return p; };
  const G = typeof GUESTS !== 'undefined' ? GUESTS : [{}];
  W.crowd = [seat(G[2 % G.length], -2.1, 2.7, -PI / 2), seat(G[4 % G.length], 2.55, 4.08, PI), seat(G[1 % G.length], 1.85, 2.48, 0)];
  const C1 = typeof CREW !== 'undefined' ? CREW : { uni: 1 }, C2 = typeof CREW2 !== 'undefined' ? CREW2 : { uni: 1, band: 1 };
  W.chef = person3(C1); W.chef.position.set(.95, -.02, -.15); W.chef.rotation.y = .2; add(W.chef);
  W.crew = person3(C2); W.crew.position.set(-1.21, -.06, -.84); W.crew.rotation.y = PI - .35; add(W.crew);
  W.guest = grp(); W.guest.position.set(0, -.03, 1.95); W.guest.rotation.y = PI; add(W.guest);
  W.setGuest = o => { W.guest.clear(); if (!o) return null; const p = person3(o); W.guest.add(p); return p; };
  let bt = 0; W.tick.push(t => { if (t - bt > 3.4) bt = t; const k = t - bt < .12 ? .1 : 1; for (const p of [...W.crowd, W.chef, W.crew, W.guest.children[0]]) if (p) p.userData.eyes.scale.y = k; });

  /* ---------- แสง ---------- */
  add(new THREE.HemisphereLight('#FFF6E6', '#8A6A4A', .5));
  const key = new THREE.DirectionalLight('#FFF1DC', 2.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .012; const sc = key.shadow.camera; sc.near = .5; sc.far = 9; sc.left = sc.bottom = -1.1; sc.right = sc.top = 1.1; add(key); add(key.target);
  for (const [x, y, z, k] of [[-2.72, 1.95, 3.9, 5], [1.6, 2.0, 3.6, 5], [0, 2.3, -.4, 1.6]]) { const p = new THREE.PointLight('#FFE2B8', k, 9, 2); p.position.set(x, y, z); add(p); }
  W.key = key; W.light = (c, wide) => { const r = wide ? 4.5 : 1.1; if (sc.right !== r) { sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.updateProjectionMatrix(); key.shadow.normalBias = wide ? .04 : .012; } key.target.position.copy(c); key.position.set(c.x - 1.3, c.y + 3.2, c.z + (c.z > 0 ? -1.5 : 1.5)); };
  return W;
}
/* ห้องจำลองสำหรับเงาสะท้อนบนสเตนเลสและชาม */
export function envScene() {
  const s = new THREE.Scene(), b = (w, h, d, c, x, y, z, e = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, emissive: e ? c : '#000', emissiveIntensity: e, side: THREE.BackSide })); m.position.set(x, y, z); s.add(m); };
  b(10, 6, 10, '#D9C8AE', 0, 0, 0); s.add(new THREE.PointLight('#fff', 60, 0, 2));
  const l = (w, d, x, y, z, c, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .1, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(e) })); m.position.set(x, y, z); s.add(m); };
  l(5, 2.4, 0, 2.9, 0, '#FFF6E8', 6); l(2, 2, -3, 2.9, 2.6, '#FFE9C8', 5); l(2, 2, 3, 2.9, -2.6, '#FFFFFF', 4); l(9, 9, 0, -2.95, 0, '#7A5A3C', .5);
  const w = new THREE.Mesh(new THREE.BoxGeometry(.1, 3, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFF1DC').multiplyScalar(3) })); w.position.set(-4.9, .4, 0); s.add(w);
  return s;
}
