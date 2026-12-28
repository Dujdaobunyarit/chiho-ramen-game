/* ชุดเครื่องมือ 3D ที่ไฟล์ k3d-*.js ใช้ร่วมกัน: หน่วย วัสดุ ลายพื้นผิว และรูปทรงพื้นฐาน
   หน่วยของโลก 3D เป็นเมตร ส่วนจานและท็อปปิ้งใช้หน่วยเดียวกับภาพ 2D (100 x 75) แล้วย่อด้วย SU */
import * as THREE from './vendor/three.module.min.js';
export { THREE };
export const SU = .003, PI = Math.PI, TAU = PI * 2;
export const rnd = (s = 1) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
/* noise เรียบ ใช้ทำผิวขรุขระของของทอดและก้อนข้าว */
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), h = (i, j, k) => hash(X + i, Y + j, Z + k);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), a), lerp(h(0, 1, 0), h(1, 1, 0), a), b), lerp(lerp(h(0, 0, 1), h(1, 0, 1), a), lerp(h(0, 1, 1), h(1, 1, 1), a), b), c);
}

/* ---------- ลายพื้นผิววาดบน canvas ---------- */
export function tex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  return t;
}
const rep = (t, x, y) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
const woodDraw = (base, dark, light) => (g, w, h) => {
  const R = rnd(7); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const y = R() * h, l = 60 + R() * 300, x = R() * w - 60; g.strokeStyle = R() > .5 ? dark : light; g.globalAlpha = .05 + R() * .16; g.lineWidth = .6 + R() * 2.2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .3, y + R() * 5 - 2.5, x + l * .7, y + R() * 5 - 2.5, x + l, y + R() * 3 - 1.5); g.stroke(); }
  g.globalAlpha = .2; g.strokeStyle = dark; g.lineWidth = 1.4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, i * h / 4 + .7); g.lineTo(w, i * h / 4 + .7); g.stroke(); }
  g.globalAlpha = 1;
};
const T = {
  oak: tex(512, 512, woodDraw('#DDB781', '#A97C46', '#F3DDB4')),
  walnut: tex(512, 512, woodDraw('#8A5A33', '#4E2E16', '#B98552')),
  steel: tex(256, 256, (g, w, h) => { const R = rnd(3); g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 90 + R() * 110 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.globalAlpha = .28; g.lineWidth = .6 + R(); const y = R() * h, x = R() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + R() * 120, y); g.stroke(); } }, { srgb: false }),
  tile: tex(256, 256, (g, w, h) => { g.fillStyle = '#F3EEE3'; g.fillRect(0, 0, w, h); const R = rnd(5); for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { g.fillStyle = `rgba(${200 + R() * 40 | 0},${190 + R() * 40 | 0},${170 + R() * 40 | 0},.18)`; g.fillRect(x * 128 + (y % 2) * 64 - 64, y * 64, 128, 64); g.fillRect(x * 128 + (y % 2) * 64 + 192, y * 64, 128, 64); } g.strokeStyle = '#CFC7B8'; g.lineWidth = 2.5; for (let y = 0; y <= 4; y++) { g.beginPath(); g.moveTo(0, y * 64); g.lineTo(w, y * 64); g.stroke(); for (let x = -1; x <= 2; x++) { g.beginPath(); g.moveTo(x * 128 + (y % 2) * 64, y * 64); g.lineTo(x * 128 + (y % 2) * 64, y * 64 + 64); g.stroke(); } } }),
  floor: tex(256, 256, (g, w, h) => { const R = rnd(11); g.fillStyle = '#8E8D88'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 110 + R() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},.35)`; g.fillRect(R() * w, R() * h, 2, 2); } g.strokeStyle = '#6F6E69'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }),
  puff: tex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(.45, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }),
  /* ผิวน้ำซุป: จุดน้ำมันใส ๆ ลอยอยู่ */
  soup: tex(256, 256, (g, w, h) => { const R = rnd(17); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 2 + R() * 9; g.fillStyle = R() > .4 ? 'rgba(255,250,215,.55)' : 'rgba(150,95,30,.10)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,70,20,.10)'; g.lineWidth = 1; g.stroke(); } }),
  mesh: tex(64, 64, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#DDE3E6'; g.lineWidth = 5; g.strokeRect(0, 0, w, w); }, { srgb: true }),
};
export { T as TEX };

/* ---------- วัสดุ ---------- */
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .72, metalness: 0, ...o });
export const glow = (color, k = 1) => new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: k, roughness: 1 });
export const M = {
  steel: mat('#C3C9CC', { metalness: .62, roughness: .5, roughnessMap: rep(T.steel, 2, 2), envMapIntensity: .75 }),
  steelD: mat('#8E979C', { metalness: .8, roughness: .5, roughnessMap: rep(T.steel, 1, 1), envMapIntensity: .8 }),
  chrome: mat('#E6EBED', { metalness: 1, roughness: .16 }),
  iron: mat('#26211F', { metalness: .6, roughness: .55 }),
  black: mat('#1E1917', { roughness: .5 }),
  rubber: mat('#2B6CB0', { roughness: .6 }),
  oak: mat('#fff', { map: rep(T.oak, 2, 1), roughness: .62 }),
  oakV: mat('#fff', { map: rep(T.oak, 1, 3), roughness: .62 }),
  walnut: mat('#fff', { map: rep(T.walnut, 2, 1), roughness: .6 }),
  cream: mat('#F8F1E4', { roughness: .92 }),
  white: mat('#FFFFFF', { roughness: .9 }),
  china: mat('#FBF9F4', { roughness: .22, side: THREE.DoubleSide }),
  brown: mat('#7D6250', { roughness: .42, side: THREE.DoubleSide }),
  brownD: mat('#5B4436', { roughness: .5 }),
  tile: mat('#fff', { map: rep(T.tile, 6, 4), roughness: .35 }),
  floor: mat('#fff', { map: rep(T.floor, 10, 6), roughness: .8 }),
  plank: mat('#fff', { map: rep(T.oak, 3, 5), roughness: .55 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#EAF6FA', roughness: .05, metalness: 0, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false }),
  ice: new THREE.MeshPhysicalMaterial({ color: '#F4FCFF', roughness: .08, transparent: true, opacity: .62 }),
  water: new THREE.MeshPhysicalMaterial({ color: '#BFDDE2', roughness: .06, transparent: true, opacity: .82 }),
  oil: new THREE.MeshPhysicalMaterial({ color: '#DDA136', roughness: .08, clearcoat: 1, clearcoatRoughness: .06, transparent: true, opacity: .74 }),
  netMat: mat('#fff', { map: rep(T.mesh, 9, 4), transparent: true, alphaTest: .35, side: THREE.DoubleSide, metalness: .9, roughness: .35 }),
};
export const wood = (x, y, m = 'oak') => mat('#fff', { map: rep(m === 'walnut' ? T.walnut : T.oak, x, y), roughness: .62 });
/* น้ำซุปและของเหลวเงา ๆ */
export const liquid = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .1, metalness: 0, clearcoat: .8, clearcoatRoughness: .08, map: T.soup, ...o });
export const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .16, clearcoat: .7, clearcoatRoughness: .12, ...o });

/* ---------- รูปทรง ---------- */
export const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (rt, rb, h, m, x, y, z, seg = 28, open = false) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), m, x, y, z);
export const sph = (r, m, x, y, z, ws = 20, hs = 14) => mesh(new THREE.SphereGeometry(r, ws, hs), m, x, y, z);
export const grp = (...kids) => { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); return g; };
export const at = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
export const lathe = (pts, m, seg = 44) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), m);
export const disc = (r, m, y = 0, seg = 40) => { const o = mesh(new THREE.CircleGeometry(r, seg), m, 0, y, 0); o.rotation.x = -PI / 2; o.castShadow = false; return o; };
/* สี่เหลี่ยมมุมมน: รูปร่างบนระนาบ XZ หนาขึ้นตามแกน Y */
export function rrShape(w, d, r) { const s = new THREE.Shape(), x = -w / 2, y = -d / 2; r = Math.min(r, w / 2, d / 2); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
export function slab(shape, h, bevel = 0, seg = 10) { const g = new THREE.ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: seg }); g.rotateX(-PI / 2); g.translate(0, bevel, 0); return g; }
export const rbox = (w, h, d, r, m, x = 0, y = 0, z = 0) => mesh(slab(rrShape(w, d, r), h, Math.min(r, h) * .3), m, x, y - h / 2, z);
/* ก้อนขรุขระ ใช้กับไก่ทอด ทาโกะยากิ หมูสับ */
export function lump(r, bump = .2, seed = 1, sx = 1, sy = 1, sz = 1, ws = 14, hs = 10, f = 1.6) {
  const g = new THREE.SphereGeometry(r, ws, hs), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (noise(x / r * f + seed * 3.1, y / r * f + seed, z / r * f - seed) - .5) * 2 * bump; p.setXYZ(i, x * k * sx, y * k * sy, z * k * sz); }
  g.computeVertexNormals(); return g;
}
/* รวมรูปทรงหลายชิ้นเป็นชิ้นเดียว (ใส่สีต่อชิ้นได้) */
export function merge(list) {
  const P = [], N = [], C = [], U = []; let hasUv = true;
  for (const [g0, m4, c] of list) { const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m4) g.applyMatrix4(m4); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; hasUv &&= !!u; const k = c ? new THREE.Color(c) : null;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); if (k) C.push(k.r, k.g, k.b); if (u) U.push(u.getX(i), u.getY(i)); } g.dispose(); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  if (C.length === P.length) o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); if (hasUv && U.length) o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return o;
}
/* ของชิ้นเล็กจำนวนมาก วาดรวดเดียวด้วย InstancedMesh: place(i, dummy) คืนสี */
const dummy = new THREE.Object3D(), tc = new THREE.Color();
export function many(geo, m, n, place) {
  const o = new THREE.InstancedMesh(geo, m, n); o.castShadow = o.receiveShadow = true;
  for (let i = 0; i < n; i++) { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); const c = place(i, dummy); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); if (c) o.setColorAt(i, tc.set(c)); }
  o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; return o;
}
/* ท่อโค้ง 1 เส้น ยาว 1 หน่วยตามแกน X โค้งขึ้นด้านข้าง k */
export const arcTube = (r, k = .35, seg = 7, rad = 5) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(-.5, 0, 0), V(0, 0, k), V(.5, 0, 0)), seg, r, rad, false);
/* วางแท่งทรงกระบอกระหว่างจุด a กับ b */
const up = V(0, 1, 0), tv = V();
export function span(o, a, b) { tv.subVectors(b, a); const l = tv.length() || 1e-4; o.position.copy(a).addScaledVector(tv, .5); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(up, tv.normalize()); return o; }
export const shade = (o, cast = true, recv = true) => { o.traverse(x => { if (x.isMesh) { x.castShadow = cast; x.receiveShadow = recv; } }); return o; };
/* ข้อความบนแผ่นป้าย */
export function label(text, o = {}) {
  const { w = 256, h = 128, size = 80, color = '#2B2320', bg = null, font = '600 SIZEpx "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif', align = 'center' } = o;
  return tex(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = color; g.font = font.replace('SIZE', size); g.textAlign = align; g.textBaseline = 'middle'; String(text).split('\n').forEach((l, i, a) => g.fillText(l, align === 'center' ? w / 2 : 8, h / 2 + (i - (a.length - 1) / 2) * size * 1.12)); });
}
export const plane = (w, h, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); return o; };
