/* ภาชนะและท็อปปิ้งแบบ 3D
   ใช้พิกัดเดียวกับภาพ 2D (x, y บนภาพ 100 x 75) และจำนวนชิ้นเดียวกับ sprites.js / apps.js
   ไฟล์นี้วาดอย่างเดียว ไม่มีสูตร: ชื่อ ปริมาณ และตำแหน่งอ่านจาก ING / DISH ใน data.js กับ apps.js */
import { THREE, SU, PI, TAU, rnd, lerp, clamp, V, noise, tex, mat, gloss, liquid, M, mesh, grp, at, lathe, disc, slab, lump, merge, many, arcTube, rbox } from './k3d-kit.js';

const cache = {}, keep = (k, make) => { let g = cache[k]; if (!g) { g = cache[k] = make(); g.userData.keep = 1; } return g; };
const fmat = (c, r = .72, o) => keep('m' + c + r + (o ? JSON.stringify(o) : ''), () => mat(c, { roughness: r, ...o }));
const fgl = (c, o) => keep('g' + c + (o ? JSON.stringify(o) : ''), () => gloss(c, o));
const deg = d => d * PI / 180;

/* ความสูงของผิวที่ของจะไปวางทับ: ผิวภาชนะ + ของที่วางไปแล้ว */
export class Field {
  constructor(base) { this.base = base; this.list = []; }
  add(x, y, rx, ry, y0, top, dome) { this.list.push([x, y, rx, ry, y0, top, dome]); }
  at(x, y) { let m = this.base(x, y); for (const [a, b, rx, ry, y0, top, dome] of this.list) { const d = ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2; if (d < 1) m = Math.max(m, dome ? y0 + (top - y0) * Math.sqrt(1 - d) : top); } return m; }
}
/* path ของ SVG (M L H V Q C Z ตัวใหญ่) เป็นรูปร่างบนระนาบ */
function pathShape(d, cx = 50, cy = 38) {
  const s = new THREE.Shape(), tk = d.match(/[A-Za-z]|-?[\d.]+/g); let i = 0, x = 0, y = 0, c; const n = () => +tk[i++], X = v => v - cx, Y = v => cy - v;
  while (i < tk.length) {
    if (/[A-Za-z]/.test(tk[i])) c = tk[i++];
    if (c === 'M') { x = n(); y = n(); s.moveTo(X(x), Y(y)); c = 'L'; }
    else if (c === 'L') { x = n(); y = n(); s.lineTo(X(x), Y(y)); }
    else if (c === 'H') { x = n(); s.lineTo(X(x), Y(y)); }
    else if (c === 'V') { y = n(); s.lineTo(X(x), Y(y)); }
    else if (c === 'Q') { const a = n(), b = n(); x = n(); y = n(); s.quadraticCurveTo(X(a), Y(b), X(x), Y(y)); }
    else if (c === 'C') { const a = n(), b = n(), e = n(), f = n(); x = n(); y = n(); s.bezierCurveTo(X(a), Y(b), X(e), Y(f), X(x), Y(y)); }
    else if (c === 'Z') s.closePath();
  }
  return s;
}
function blobPts(r, bump, n, seed, sx = 1, sy = 1) { const R = rnd(seed), p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r * (1 + (R() - .5) * bump); p.push([Math.cos(a) * q * sx, Math.sin(a) * q * sy]); } return p; }
function blobShape(...a) { const p = blobPts(...a), n = p.length, s = new THREE.Shape(), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m0 = mid(p[n - 1], p[0]); s.moveTo(m0[0], -m0[1]); for (let i = 0; i < n; i++) { const m = mid(p[i], p[(i + 1) % n]); s.quadraticCurveTo(p[i][0], -p[i][1], m[0], -m[1]); } return s; }
/* สีไล่ตาม noise บนผิวของทอด */
function fried(geo, a, b, f = .5, seed = 1) { const p = geo.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(a), B = new THREE.Color(b), t = new THREE.Color(); for (let i = 0; i < p.count; i++) { const k = noise(p.getX(i) * f + seed, p.getY(i) * f, p.getZ(i) * f - seed); t.copy(A).lerp(B, clamp(k * 1.7 - .35)); c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo; }
const FRIED = () => keep('mfried', () => mat('#fff', { vertexColors: true, roughness: .88 }));
const GOLD = ['#EFB455', '#B4661C'], PALE = ['#F6E9C4', '#E2CB94'];
/* วางของให้เอียงตามผิวที่รองอยู่ */
function seat(o, E, dx, dz, r = 3, lift = 0) {
  const a = E.H(dx + r, dz), b = E.H(dx - r, dz), c = E.H(dx, dz + r), d = E.H(dx, dz - r), w = grp(o);
  w.position.set(dx, Math.max(E.H(dx, dz), (a + b + c + d) / 4) + lift, dz); w.rotation.z = Math.atan2(a - b, 2 * r); w.rotation.x = -Math.atan2(c - d, 2 * r); return w;
}
const FLAKE = () => keep('flake', () => { const g = new THREE.IcosahedronGeometry(1, 0); g.scale(1, .5, 1); return g; });
function sprinkle(E, n, r, cols, z, seed, sy = 1, geo = FLAKE(), lift = .05) {
  const R = rnd(seed), o = many(geo, fmat('#fff', .7), n, (i, d) => { const a = R() * TAU, q = Math.sqrt(R()) * r, x = Math.cos(a) * q, y = Math.sin(a) * q * sy, s = z * (.5 + R() * .8); d.position.set(x, E.H(x, y) + lift + s * .25, y); d.rotation.set(R() * .6, R() * TAU, R() * .6); d.scale.setScalar(s); return cols[i % cols.length]; });
  o.castShadow = false; return o;
}
/* เส้นฝอยโค้ง ๆ กองรวมกัน: เห็ดหูหนู ต้นหอมซอย ไข่ฝอย */
function curls(E, n, r, len, cols, w, seed, th = .4, pile = 1.5, rough = .5) {
  const R = rnd(seed), geo = keep('arc' + w + '_' + len, () => arcTube(w / (2 * len), .34));
  return many(geo, fmat('#fff', rough), n, (i, d) => { const a = R() * TAU, q = Math.sqrt(R()) * r, x = Math.cos(a) * q, z = Math.sin(a) * q, L = len * (.6 + R() * .7);
    d.position.set(x, E.H(x, z) + th * .6 + pile * (1 - q / r) * R(), z); d.rotation.set((R() - .5) * .5, R() * TAU, (R() - .5) * .4); d.scale.set(L, th * len / w, L); return cols[i % cols.length]; });
}
/* เส้นฝอยเรียงขนานกัน: ปูอัด แตงกวา แครอท */
function strips(E, n, len, spread, cols, w, seed, rot = 0, th = .6) {
  const R = rnd(seed), geo = keep('str' + w + '_' + len, () => arcTube(w / (2 * len), .1)), c = Math.cos(deg(rot)), s = Math.sin(deg(rot));
  return many(geo, fmat('#fff', .5), n, (i, d) => { const u = (i / (n - 1) - .5) * spread + (R() - .5), L = len * (.8 + R() * .3), v = (R() - .5) * 2, x = u * c - v * s, z = u * s + v * c;
    d.position.set(x, E.H(x, z) + th * .6 + (i % 3) * th * .9, z); d.rotation.set(0, PI / 2 - deg(rot) + (R() - .5) * .28, (R() - .5) * .12); d.scale.set(L, th * len / w, L); return cols[i % cols.length]; });
}
/* ซอสที่ราดคลุมลงบนของด้านล่าง */
function film(E, rx, rz, m, lift = .25, bump = .3, seed = 6) {
  const g = new THREE.RingGeometry(.001, 1, 28, 5), p = g.attributes.position, R = rnd(seed), k = Array.from({ length: 29 }, () => 1 + (R() - .5) * bump); g.rotateX(-PI / 2);
  for (let i = 0; i < p.count; i++) { const x0 = p.getX(i), z0 = p.getZ(i), q = Math.hypot(x0, z0), j = Math.round((Math.atan2(z0, x0) + PI) / TAU * 28) % 28, x = x0 * rx * k[j], z = z0 * rz * k[j]; p.setXYZ(i, x, E.H(x, z) + lift * (1.3 - q), z); }
  g.computeVertexNormals(); const o = mesh(g, m); o.castShadow = false; return o;
}
const dome = (rx, ry, rz, m, ws = 20) => { const o = mesh(keep('dome' + ws, () => new THREE.SphereGeometry(1, ws, 9, 0, TAU, 0, PI / 2)), m); o.scale.set(rx, ry, rz); return o; };
const PORK = () => keep('mpork', () => { const t = tex(128, 128, (g, w) => { const r = g.createRadialGradient(w * .4, w * .36, 0, w * .5, w * .5, w * .62); r.addColorStop(0, '#F6D9CB'); r.addColorStop(.55, '#E3AC9B'); r.addColorStop(1, '#C98774'); g.fillStyle = r; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); g.scale(w / 17, w / 17); g.lineCap = 'round'; g.strokeStyle = '#FFF3EA'; g.lineWidth = 1.2; g.stroke(new Path2D('M-5 -1.5Q-2 -5 2.2 -4.2Q5.6 -3 5 .6')); g.lineWidth = .85; g.stroke(new Path2D('M-3.4 2.4Q0 -.6 3.4 2.2M-1 5Q1.6 3.6 3.6 4.2')); g.strokeStyle = '#B9705D'; g.lineWidth = .5; g.stroke(new Path2D('M-5.2 2.6Q-3 5.6 .4 6')); }); t.repeat.set(1 / 17, 1 / 17); t.offset.set(.5, .5); return mat('#fff', { map: t, roughness: .5 }); });
const NORI = () => keep('mnori', () => mat('#fff', { roughness: .78, map: tex(128, 128, (g, w) => { const R = rnd(12); g.fillStyle = '#1E3226'; g.fillRect(0, 0, w, w); for (let i = 0; i < 500; i++) { g.strokeStyle = R() > .5 ? '#4E6E4A' : '#0E1A12'; g.globalAlpha = .5; g.lineWidth = 1; const x = R() * w, y = R() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 8 - 4, y + R() * 6); g.stroke(); } }) }));
const TAIL = () => keep('tail', () => slab(pathShape('M0 0L7 -5Q9 -3 6 -.6Q10 -.6 9.4 1.6Q7 2.4 5 1.4Q8 4 6 5.6Q3 5 0 1.6Z', 0, 0), .9, .25, 6));
const place = (L, one) => { const g = grp(); L.forEach((p, i) => { const o = one(i, p); if (o) g.add(o); }); return g; };
const karaLump = (i, raw) => mesh(keep('kara' + i + (raw ? 'r' : ''), () => fried(lump(6.8, .24, 40 + i, 1, .68, 1, 16, 11, 1.9), ...(raw ? PALE : ['#EAA54C', '#8E4A12']), .42, i + 1)), FRIED());

const F = {
  noodle(n, E, i, c = '#F3D888') {
    const R = rnd(77), wet = E.wet, y0 = E.H(0, 0), top = wet ? 2.8 : 4.4, m = q => wet ? top * (1 - (q / 11.5) ** 2) : .5 + (top - .5) * Math.max(0, 1 - (q / 13.5) ** 2), list = [];
    for (let k = 0; k < 40; k++) { const a = R() * TAU, q = 3 + R() * 9.5, w = 1.4 + R() * 2.2, h = .75 + R() * .25, up = R() * .9, pts = [];
      for (let j = 0; j <= 8; j++) { const t = a + w * j / 8, u = q + Math.sin(j * 1.5 + k) * .9; pts.push(V(Math.cos(t) * u, m(u) + up, Math.sin(t) * u * h + (k % 5 - 2) * .7)); }
      list.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .5, 5), null, k % 3 ? c : '#FFF1C2']); }
    const core = new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, PI / 2); core.scale(11.5, Math.max(.1, top - .5), 10.5); list.push([core, null, '#C9A455']);
    const g = grp(mesh(merge(list), keep('mnoodle', () => mat('#fff', { vertexColors: true, roughness: .42 })))); g.scale.setScalar(n); g.position.y = y0;
    E.reg(0, 0, 12.6 * n, 11.4 * n, y0, y0 + top * n, 1); return g;
  },
  coldnoodle: (n, E, i) => F.noodle(n * 1.32, E, i, '#DEDCA2'),
  pork(n, E) {
    const L = [[[0, 0, 0]], [[3.4, 2.4, 40], [-3.2, -1.8, 0]], [[5.4, 3.8, 70], [.2, .4, 35], [-5, -3, 0]]][n - 1] || [[0, 0, 0]];
    return place(L, (k, [x, z, r]) => { const s = mesh(keep('porkS' + k, () => slab(blobShape(7.4, .16, 11, 31 + k, 1.05, .95), 1, .3)), [PORK(), fmat('#D9A692', .6)]); s.rotation.y = -deg(r); const w = seat(s, E, x, z, 4, .15 + k * .6); E.reg(x, z, 7.4, 6.8, w.position.y, w.position.y + 1, 0); return w; });
  },
  chicken(n, E) {
    return place(Array.from({ length: n }, (_, k) => n - 1 - k), (k, i) => { const s = mesh(keep('chickS', () => slab(pathShape('M-7.6 .6Q-7 -2.4 -2 -2.6Q5 -3 7.4 -.8Q8 1.6 3 2.4Q-5 3.2 -7.6 .6Z', 0, 0), .9, .28)), [fmat('#FBF3E2', .55), fmat('#E9D8BC', .6)]); s.rotation.set(.2, deg(3), 0); const x = (i % 2) * .8, z = (i - (n - 1) / 2) * 3.7, w = seat(s, E, x, z, 3, .25 + (n - 1 - i) * .12); E.reg(x, z, 7.6, 2.6, w.position.y, w.position.y + 1.2, 0); return w; });
  },
  mince(n, E) {
    const y0 = E.H(0, 0), g = grp(mesh(keep('minceB', () => lump(6.2, .26, 5, 1, .42, 1)), fmat('#7A3F1A', .8))), R = rnd(9);
    g.add(many(keep('minceL', () => lump(1.25, .35, 3, 1, .8, 1, 7, 5)), fmat('#fff', .8), 34, (i, d) => { const a = R() * TAU, q = Math.sqrt(R()) * 5.4; d.position.set(Math.cos(a) * q, 2.5 * Math.sqrt(Math.max(.05, 1 - (q / 6.2) ** 2)), Math.sin(a) * q); d.rotation.y = R() * 6; return ['#C98350', '#9A5528', '#6E3614'][i % 3]; }));
    g.scale.setScalar(n); g.position.y = y0; E.reg(0, 0, 6.2 * n, 6.2 * n, y0, y0 + 3.2 * n, 1); return g;
  },
  bamboo(n, E) {
    const g = place(Array.from({ length: n }), i => { const o = (i - (n - 1) / 2) * 3.3, s = rbox(13.4, .9, 3, .5, fmat('#DDB06A', .6)); s.rotation.y = -deg(i % 2 ? 7 : -3); const c = Math.cos(deg(-24)), q = Math.sin(deg(-24)), x = (i % 2) * c - o * q, z = (i % 2) * q + o * c, w = seat(s, E, x, z, 3, .5 + i * .22); w.rotation.y = deg(24); return w; });
    E.reg(0, 0, 7.5, 2 + n * 1.6, E.H(0, 0), E.H(0, 0) + .9 + n * .22, 0); return g;
  },
  mushroom: (n, E) => curls(E, 14 + n * 12, 3.6 + n * .9, 5.4, ['#3A241C', '#55372A', '#24150F'], 1, 41, .32, 1.7, .32),
  scallion: (n, E) => curls(E, 12 + n * 11, 3 + n * .9, 7.4, ['#8FC44B', '#C3E08A', '#6FA83A', '#E4F2C0'], .62, 23, .45, 2.2),
  chiliscallion: (n, E) => curls(E, 12 + n * 11, 3 + n * .9, 6.4, ['#C8502A', '#E08A4A', '#A93718', '#D9B060'], .68, 57, .45, 1.8, .4),
  egg(n, E) {
    const L = [[[0, 0, 14]], [[-4.2, 0, -12], [4.6, .8, 14]], [[-7.6, 1, -18], [0, -.6, 0], [7.6, 1, 18]]][n - 1] || [[0, 0, 14]];
    return place(L, (k, [x, z, r]) => {
      const shell = mesh(keep('eggS', () => { const g = new THREE.SphereGeometry(1, 22, 10, 0, TAU, PI / 2, PI / 2); g.scale(4.7, 3.3, 6.2); return g; }), fmat('#F1DFBE', .5)), cap = disc(1, fmat('#FFFDF7', .42), .01, 30), yolk = dome(3, .7, 3, fgl('#F79A1E', { roughness: .22 }), 18);
      cap.scale.set(4.7, 6.2, 1); cap.receiveShadow = true; yolk.position.set(0, 0, 1.1); const e = grp(shell, cap, yolk); e.rotation.set(.3, -deg(r), 0);
      const w = seat(e, E, x, z, 3, 2.3); E.reg(x, z, 4.7, 6.2, w.position.y - 2, w.position.y + .6, 0); return w;
    });
  },
  nori(n, E) {
    return place(Array.from({ length: n }, (_, k) => n - 1 - k), (k, i) => { const s = mesh(keep('noriS', () => new THREE.BoxGeometry(19.6, .28, 19.2)), NORI()); s.rotation.y = -deg(17 + i * 9); return seat(s, E, i * 3, i * -2.4, 7, .5 + i * .35); });
  },
  pepper: (n, E) => sprinkle(E, 16 * n, 6 + n, ['#2A1D16', '#4A3527'], .4, 19, .6),
  fish(n, E) { const y0 = E.H(0, 0), g = grp(at(dome(3.5, 1.3, 3.5, fmat('#8B6034', .9), 14), 0, 0, 0), sprinkle({ H: () => .9 }, 60, 3.1, ['#B98A52', '#6E4520', '#D9B27A', '#99683A'], .4, 3)); g.scale.setScalar(.62 + n * .16); g.position.y = y0; return g; },
  oildrop(n, E) { const P = [[0, 0], [-8, -3], [8, 1.5], [-4, 4.5], [5, -4.5]].slice(0, n), m = fgl('#C22D10', { transparent: true, opacity: .9, roughness: .08 }); return place(P.flatMap(([x, z]) => [[x, z, 1.35], [x + 2.4, z + 1, .55], [x - 1.8, z + 1.9, .4]]), (k, [x, z, r]) => { const o = disc(r, m, 0, 14); o.position.set(x, E.H(x, z) + .07, z); return o; }); },
  enoki(n, E) {
    const m = 3 + n * 4, R = rnd(6), g = grp(), geo = keep('enokiG', () => arcTube(.7 / 40, .08)), tops = [];
    g.add(many(geo, fmat('#FFF2D8', .55), m, (i, d) => { const x = (i - (m - 1) / 2) * 1.02, t = -9 - R() * 2.4, L = 9.5 - t, z = (9.5 + t) / 2; d.position.set(x * .95, E.H(x, z) + .5 + (i % 2) * .3, z); d.rotation.y = PI / 2 + (R() - .5) * .16; d.scale.set(L, 1, L); tops.push([x, t]); return i % 2 ? '#FFF2D8' : '#F5E3C0'; }));
    g.add(many(keep('enokiC', () => new THREE.SphereGeometry(1, 8, 6)), fmat('#FFF9EA', .5), m, (i, d) => { d.position.set(tops[i][0], E.H(tops[i][0], tops[i][1]) + .7, tops[i][1]); d.scale.set(1, .7, 1); }));
    return g;
  },
  coriander(n, E) { const R = rnd(15); return many(keep('leaf', () => { const g = new THREE.CircleGeometry(1.9, 6); g.rotateX(-PI / 2); g.scale(1, 1, .58); return g; }), fmat('#fff', .7, { side: THREE.DoubleSide }), 4 + n * 4, (i, d) => { const a = R() * TAU, q = Math.sqrt(R()) * (2.4 + n), x = Math.cos(a) * q, z = Math.sin(a) * q; d.position.set(x, E.H(x, z) + .2 + R() * .5, z); d.rotation.set((R() - .5) * .7, R() * TAU, (R() - .5) * .7); return i % 2 ? '#4C9A3C' : '#3C8030'; }); },
  redchili: (n, E) => curls(E, 9 + n * 8, 2.6 + n * .8, 5.4, ['#D3271A', '#F0573E', '#A81510'], .7, 88, .45, 1.6, .35),
  norishred(n, E) { const R = rnd(35), r = 5.2 + n; return many(keep('shred', () => new THREE.BoxGeometry(1, 1, 1)), fmat('#fff', .8), 26 + n * 12, (i, d) => { const t = R() * TAU, q = Math.sqrt(R()) * r * .6, x = Math.cos(t) * q, z = Math.sin(t) * q; d.position.set(x, E.H(x, z) + .3 + R() * 2.2 * (1 - q / r), z); d.rotation.set(0, R() * TAU, (R() - .5) * .7); d.scale.set(r * (.4 + R() * .6) * 2, .14, .55); return i % 3 ? '#1C2A20' : '#425E44'; }); },
  daikon(n, E) { const s = .6 + n * .4, o = mesh(keep('daikonG', () => lump(3, .16, 4, 1, .6, 1)), fmat('#FBF8EE', .55)); o.scale.setScalar(s); o.position.y = E.H(0, 0) + .3; return grp(o); },
  thaiscallion(n, E) { const R = rnd(44); return many(keep('ring', () => { const g = new THREE.TorusGeometry(.62, .26, 5, 10); g.rotateX(PI / 2); return g; }), fmat('#fff', .6), 5 + n * 6, (i, d) => { const a = R() * TAU, q = Math.sqrt(R()) * (1.8 + n * .6), x = Math.cos(a) * q, z = Math.sin(a) * q; d.position.set(x, E.H(x, z) + .3 + R() * .6, z); d.rotation.set((R() - .5) * .8, 0, (R() - .5) * .8); return i % 2 ? '#3F8A30' : '#8CC865'; }); },
  wasabi(n, E) { const L = [[[0, 0]], [[-2, 0], [2, .6]], [[-2.4, 1], [2.4, 1], [0, -2]]][n - 1] || [[0, 0]]; return place(L, (k, [x, z]) => { const o = mesh(keep('wasabiG', () => lump(2.9, .16, 2, 1, .8, 1)), fmat('#A9C148', .65)); o.position.set(x, E.H(x, z) + .5, z); o.rotation.y = k * 2; return o; }); },
  zarusauce(n, E) { const o = disc(Math.min(9.8 * n, 10), fgl('#24120A', { roughness: .06 }), 0, 30); o.position.y = E.H(0, 0) + .05 + (n - 1) * 3; return grp(o); },
  eggshred(n, E) { const g = grp(curls(E, 44, 6.6, 7, ['#F7CC45', '#FFE27C', '#EDB62B'], 1.05, 61, .5, 3.2)); g.scale.setScalar(n); return g; },
  chickshred(n, E) { const g = grp(curls(E, 30, 6.4, 8, ['#F7EBD8', '#E8D2B2', '#FFFBF0'], 1.4, 71, .7, 3.2, .6)); g.scale.setScalar(n); return g; },
  crab(n, E) { const g = grp(strips(E, 15, 14, 11, ['#FFFFFF', '#F2603C', '#FBD9CC', '#E8451F'], .95, 33, -58)); g.scale.setScalar(n); return g; },
  cucumber(n, E) { const g = grp(strips(E, 15, 14, 13, ['#D3EBA0', '#8CC552', '#EDF7CE', '#4F9133'], .95, 21, 0)); g.scale.setScalar(n); return g; },
  carrot(n, E) { const g = grp(strips(E, 17, 15, 12, ['#F9822A', '#FFA24E', '#EB6A12'], .95, 13, 66)); g.scale.setScalar(n); return g; },
  coldsauce: (n, E) => film(E, 8 * n, 8 * n, fgl('#5A2C12', { transparent: true, opacity: .78, roughness: .1 }), .45, .34, 6),
  sesame(n, E) { return sprinkle(E, 14 + n * 12, 17, ['#FFF3CF', '#F3DFAE'], .7, 90, 1, keep('seed', () => { const g = new THREE.SphereGeometry(1, 6, 4); g.scale(1, .45, .6); return g; }), .1); },
  mayo(n, E) { const o = mesh(keep('mayoG', () => lump(4, .14, 2, 1, .62, 1)), fgl('#F8EFC6', { roughness: .3 })); o.scale.setScalar(n); o.position.y = E.H(0, 0) + .2; return grp(o); },
  rice(n, E) {
    const y0 = E.H(0, 0), R = rnd(4), g = grp(mesh(keep('riceG', () => { const b = lump(1, .05, 14, 21, 7, 11, 26, 12, 3); const p = b.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0); b.computeVertexNormals(); return b; }), fmat('#FBF8EF', .75)));
    g.add(many(keep('grain', () => { const q = new THREE.SphereGeometry(1, 6, 4); q.scale(1.05, .42, .5); return q; }), fmat('#fff', .6), 240, (i, d) => { const a = R() * TAU, q = Math.sqrt(R()) * .98, x = Math.cos(a) * q, z = Math.sin(a) * q; d.position.set(x * 21, 7 * Math.sqrt(1 - q * q) + .1, z * 11); d.rotation.set((R() - .5), R() * TAU, (R() - .5)); return i % 3 ? '#FFFEFA' : '#EFE9DA'; }));
    g.scale.set(n, 1, n); g.position.y = y0; E.reg(0, 0, 21 * n, 11 * n, y0, y0 + 7, 1); return g;
  },
  curryTop(n, E) {
    const y0 = E.H(0, 0), g = grp(mesh(keep('curryG', () => slab(pathShape('M-37 8C-36 -6 -20 -13.5 0 -13.5C20 -13.5 36 -6 37 8C35 17 28 21 24 22C27 12 24 7 12 5C2 3 -10 4 -22 6C-28 9 -28 16 -24 22C-31 20 -36 15 -37 8Z', 0, 0), 1.5, .55, 16)), fgl('#824612', { roughness: .2 })));
    [[-19, -3, '#F07A22'], [-10, 1, '#C5B23C'], [12, -2, '#F07A22'], [15, 3, '#C5B23C'], [-14, -8, '#E9C46E'], [22, -5, '#E9C46E']].forEach(([x, z, c], i) => { const b = rbox(5.2, 2.2, 4, .8, fmat(c, .5), x, 1.9, z); b.rotation.y = -deg(i * 37); g.add(b); });
    g.position.y = y0; E.reg(0, -2, 36, 11, y0, y0 + 1.5, 0); return g;
  },
  karaage(n, E) { const P = { 1: [[0, 0, 0]], 2: [[-13, 2, 0], [13, 1, 50]], 3: [[-26, 5, 0], [0, -4, 60], [25, 4, 130]], 4: [[-27, 6, 0], [-9, -4, 60], [9, -4, 100], [26, 5, 130]] }[n] || [[0, 0, 0]]; return place(P, (i, [x, z, r]) => { const o = karaLump(i, E.raw); o.rotation.y = -deg(r); o.position.set(x, E.H(x, z) + 4.2, z); E.reg(x, z, 6.8, 6.8, E.H(x, z), E.H(x, z) + 8.8, 1); return o; }); },
  riceshichi: (n, E) => sprinkle(E, 50 + n * 34, 16, ['#D43A12', '#F0641F', '#A92508'], .5, 28, .13 + n * .03),
  /* ---------- ของทานเล่น ---------- */
  pGyoza(n, E, i, raw = E.raw) {
    const L = n > 7 ? [[-19, -15, 165], [-3, -17, 170], [8, -12, 160], [-21, 4, 100], [-10, 5, 105], [1, 6, 115], [12, 7, 125], [25, 8, 140]] : n > 4 ? [[-17, -14, 165], [4, -15, 168], [-21, 6, 100], [-8, 7, 110], [6, 8, 125], [23, 9, 140]] : [[-20, 3, 95], [-8, 2, 98], [4, 2, 100], [23, 8, 152]];
    /* ตัวเกี๊ยวโค้งเป็นเสี้ยวพระจันทร์ มีสันจีบด้านบน ถ้าสุกแล้วด้านท้องเป็นสีน้ำตาลทอง */
    const geo = keep('gyoza' + (raw ? 'r' : ''), () => { const b = new THREE.SphereGeometry(1, 30, 12, 0, TAU, 0, PI / 2), p = b.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(raw ? '#FAF3E2' : '#F6EBCD'), B = new THREE.Color('#D0892E'), D = new THREE.Color('#8C4A13'), S = new THREE.Color(raw ? '#E9DDC2' : '#E6D3A6'), t = new THREE.Color();
      for (let k = 0; k < p.count; k++) { const x = p.getX(k) * 9.6, y0 = p.getY(k), z0 = p.getZ(k) * 5.2, u = clamp((y0 - .42) / .58), e = Math.sqrt(Math.max(0, 1 - (x / 9.6) ** 2)), pl = Math.sin(x * 1.75);
        const zz = lerp(z0, -1.3 + pl * .6 * u, u * .88), z = zz + (x / 9.6) ** 2 * 2.8, y = y0 * 3.7 + u * 2.4 * e, sl = (zz + 1.3) / (5.2 * e + 1.31);
        /* ด้านที่แนบกระทะเกรียมเป็นปื้นสีน้ำตาลทอง ขอบแป้งยังขาว (เสิร์ฟหงายด้านเกรียมขึ้น) sl: 0 ที่สันจีบ 1 ที่ขอบหน้า */
        const w = raw || z0 < 0 ? 0 : clamp(1.7 - 1.7 * ((x / 8.1) ** 2 + ((sl - .52) / .5) ** 2)) * (.8 + .4 * noise(x * .45, z0 * .45, 3.7));
        p.setXYZ(k, x, y, z); t.copy(A).lerp(S, u * (.35 + .3 * pl)); if (w > 0) { t.lerp(B, Math.min(1, w * 1.25) * .93); if (w > .6) t.lerp(D, Math.min(1, (w - .6) * 1.6) * .7); }
        c[k * 3] = t.r; c[k * 3 + 1] = t.g; c[k * 3 + 2] = t.b; }
      b.setAttribute('color', new THREE.BufferAttribute(c, 3)); b.computeVertexNormals(); return b; });
    return place(L, (k, [x, z, r]) => { const X = x * 1.06, Zz = z * 1.12, o = mesh(geo, keep('mgyoza', () => mat('#fff', { vertexColors: true, roughness: .5 }))); o.scale.setScalar(1.18); o.rotation.y = -deg(r); o.position.set(X, E.H(X, Zz), Zz); E.reg(X, Zz, 9, 9, o.position.y, o.position.y + 5, 1); return o; });
  },
  pFries(n, E, i, raw = E.raw) { const R = rnd(17), m = Math.round(44 * n * 1.25), c = raw ? ['#F6E7B0', '#FBF1CC'] : ['#F8CE4C', '#FFE07A', '#EDB93A']; const o = many(keep('fry1', () => new THREE.BoxGeometry(1, 1, 1)), fmat('#fff', .7), m, (k, d) => { const a = R() * TAU, q = Math.sqrt(R()) * .9, x = Math.cos(a) * q * 21.5, z = Math.sin(a) * q * 14.5; d.position.set(x, E.H(x, z) + 1.3 + 8 * n * (1 - q) * R(), z); d.rotation.set(0, deg((R() - .5) * 110), (R() - .5) * .5); d.scale.set(20 * (.75 + R() * .4), 2.3, 2.3); return c[k % c.length]; }); E.reg(0, 0, 21, 14, E.H(0, 0), E.H(0, 0) + 8 * n, 1); return grp(o); },
  pIka(n, E, i, raw = E.raw) { const R = rnd(29), m = Math.round(44 * n * .7), c = raw ? ['#EFD9A8', '#F6E6C2'] : ['#CF842C', '#E09A3E', '#B86E1E']; const o = many(keep('ika1', () => { const g = new THREE.CapsuleGeometry(.5, 1, 4, 8); g.rotateZ(PI / 2); return g; }), fmat('#fff', .85), m, (k, d) => { const a = R() * TAU, q = Math.sqrt(R()) * .9, x = Math.cos(a) * q * 21.5, z = Math.sin(a) * q * 14.5; d.position.set(x, E.H(x, z) + 2 + 7 * n * (1 - q) * R(), z); d.rotation.set(0, deg((R() - .5) * 110), (R() - .5) * .5); d.scale.set(15 * (.75 + R() * .4), 3.8, 3.8); return c[k % c.length]; }); E.reg(0, 0, 21, 14, E.H(0, 0), E.H(0, 0) + 8 * n, 1); return grp(o); },
  pShrimp(n, E, i, raw = E.raw) {
    const L = [[[0, 0]], [[0, -8.6], [0, 8.6]], [[0, -15], [0, 0], [0, 15]]][n - 1] || [[0, 0]], sz = n > 2 ? 1 : 1.3;
    return place(L, (k, [x, z]) => { const b = mesh(keep('shr' + k + (raw ? 'r' : ''), () => fried(lump(1, .2, 60 + k, 23.8, 4.4, 5.4, 30, 10, 7), ...(raw ? PALE : GOLD), .5, k + 2)), FRIED()), t = mesh(TAIL(), fmat('#E8632F', .5)); t.position.set(22, 2.2, -1); const o = grp(b, t); o.scale.set(1.22, 1.15, sz); o.position.set(x * 1.22, E.H(x, z * sz) + 4.6, z * sz); E.reg(x * 1.22, z * sz, 29, 6.5 * sz, E.H(x, z * sz), E.H(x, z * sz) + 9.6, 1); return o; });
  },
  pCheesy(n, E, i, raw = E.raw) {
    const L = [[], [[0, 0, 0]], [[-9, -3, -8], [9, 4, 4]], [[-15, -4, -8], [3, -2, 4], [15, 11, 0]], [[-17, -9, -10], [1, -10, 0], [-9, 10, 6], [12, 10, 0]], [[-19, -9, -10], [-3, -11, 0], [-17, 10, 6], [0, 9, 0], [15, 10, 0]]][n] || [[0, 0, 0]];
    return place(L, (k, [x, z, r]) => { const X = x * 1.2, Zz = z * 1.2, b = mesh(keep('chz' + k + (raw ? 'r' : ''), () => fried(lump(1, .2, 70 + k, 7.7, 5.2, 9, 16, 11, 5), ...(raw ? ['#F8EBC8', '#EFDCAA'] : ['#F3CB6C', '#C98A2A']), .7, k + 4)), FRIED()), t = mesh(TAIL(), fmat('#E8632F', .5)); t.scale.setScalar(.9); t.rotation.y = deg(80); t.position.set(-1, 2.4, -8); const o = grp(b, t); o.scale.setScalar(1.2); o.rotation.y = -deg(r); o.position.set(X, E.H(X, Zz) + 5.4, Zz); E.reg(X, Zz, 9.6, 11, E.H(X, Zz), E.H(X, Zz) + 11.6, 1); return o; });
  },
  pTako(n, E, i, raw = E.raw) {
    const L = n > 5 ? [[-12, -7], [0, -9], [12, -7], [-12, 6], [0, 5], [12, 6]] : n > 4 ? [[-12, -4], [0, -9], [12, -4], [-6.5, 7], [6.5, 7]] : [[-7, -6], [7, -6], [-7, 7], [7, 7]];
    return place(L, (k, [x, z]) => { const X = x * 1.3, Zz = z * 1.3, o = mesh(keep('tako' + k + (raw ? 'r' : ''), () => fried(lump(6.5, .05, 9 + k, 1, .94, 1, 18, 12), ...(raw ? ['#F1DFB2', '#E6CF9A'] : ['#E2A04A', '#9A5516']), .34, k + 1)), keep('mtako', () => mat('#fff', { vertexColors: true, roughness: .5 }))); o.scale.setScalar(1.3); const y = E.H(X, Zz); o.position.set(X, y + 7.9, Zz); E.reg(X, Zz, 8.4, 8.4, y, y + 15.8, 1); return o; });
  },
  pKara(n, E, i, raw = E.raw) { const L = [[], [[0, 0, 0]], [[-8, -2, 0], [8, 3, 100]], [[-11, -2, 0], [3, -8, 60], [10, 6, 130]], [[-13, -3, 0], [1, -10, 60], [15, -2, 100], [2, 8, 130]], [[-14, -6, 0], [0, -11, 60], [14, -6, 100], [-7, 7, 130], [9, 7, 30]]][n] || [[0, 0, 0]]; return place(L, (k, [x, z, r]) => { const X = x * 1.32, Zz = z * 1.32, o = karaLump(k % 4, raw), y = E.H(X, Zz); o.scale.setScalar(1.32); o.rotation.y = -deg(r); o.position.set(X, y + 5.6, Zz); E.reg(X, Zz, 9, 9, y, y + 11.4, 1); return o; }); },
  gsauce(n, E) { const o = mesh(keep('gsauceG', () => slab(pathShape('M-12.4 -8.6H9.6Q11.6 -8.6 11.6 -6.6V8.4Q-9.6 9.6 -12.4 -8.6Z', 0, 0), .5, .2, 8)), fgl('#2A150B', { roughness: .06 })); o.scale.set(.8 + n * .2, 1, .8 + n * .2); o.position.y = E.H(0, 0) + .05; return grp(o); },
  smayo: (n, E) => F.mayo(n * 1.6, E),
  ketchup(n, E) { const o = mesh(keep('ketG', () => lump(5.4, .14, 6, 1, .5, 1)), fgl('#B3261A', { roughness: .22 })); o.scale.setScalar(n * 1.12); o.position.y = E.H(0, 0) + .2; return grp(o); },
  zig(n, E, i) {
    const c = i.a, z = c === '#4A2412' ? -1 : 1, P = Array.from({ length: n + 1 }, (_, k) => [-20 + 40 * k / n, k % 2 ? -14 * z : 14 * z]), pts = [];
    for (let k = 0; k < n; k++) for (let j = 0; j < 10; j++) { const t = j / 10, x = lerp(P[k][0], P[k + 1][0], t), y = lerp(P[k][1], P[k + 1][1], t); pts.push(V(x, E.H(x, y) + .7 + (z < 0 ? 0 : .5), y)); }
    const e = P[n]; pts.push(V(e[0], E.H(e[0], e[1]) + .7, e[1]));
    const o = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .2), n * 22, 1.05, 6), fgl(c, { roughness: c === '#4A2412' ? .1 : .35 })); o.userData.path = pts; return grp(o);
  },
  bonito: (n, E) => curls(E, 8 + n * 9, 12 + n, 4.2, ['#E8C49A', '#F6DFC0', '#D9A878'], 1.6, 47, .14, 1.2, .7),
  ice(n, E) { const P = [[-5, 14, 12], [6, 15, -14], [0, 5, 30], [-7, -3, -8], [7, -2, 20], [-1, -11, 8], [8, -14, -20], [-8, -16, 24]]; const mi = keep('miceT', () => new THREE.MeshPhysicalMaterial({ color: '#F4FCFF', roughness: .08, transparent: true, opacity: .44, depthWrite: false })); return place(P, (k, [x, y, r]) => { const o = rbox(9, 9, 9, 2, mi); o.castShadow = false; o.position.set(x * .9, 70 - (E.y + y), ((k * 37) % 9 - 4) * .9); o.rotation.set(deg(r), k, deg(r * .6)); o.renderOrder = 2; return o; }); },
  tea(n, E) { const r = h => 11.85 + 4.4 * h / 65, a = 70 - (E.y + 27.4), b = 70 - (E.y - 25), o = lathe([[0, a], [r(a), a], [r(b), b], [0, b]], keep('mtea', () => new THREE.MeshPhysicalMaterial({ color: '#A9B52C', roughness: .08, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false })), 32); o.renderOrder = 1; o.castShadow = o.receiveShadow = false; o.userData.fill = [a, b]; return grp(o); },
};
/* ต้นหอมญี่ปุ่นหั่นท่อน ใส่ในหม้อซุป */
F.negi = (n, E) => { const R = rnd(31), g = grp(); for (let i = 0; i < n; i++) { const a = i / n * TAU + R(), q = n > 1 ? 5 + R() * 4 : 0, m = mesh(keep('negiG', () => { const c = new THREE.CylinderGeometry(1.9, 1.9, 7.5, 12); c.rotateZ(PI / 2); return c; }), fmat(i % 2 ? '#E9F2CF' : '#CFE3A0', .5), Math.cos(a) * q, E.H(0, 0) + 1.2, Math.sin(a) * q); m.rotation.y = R() * PI; g.add(m); } return g; };

/* ---------- ภาชนะ ---------- */
let logoT;
const logoMat = () => keep('mlogo', () => { logoT ||= new THREE.TextureLoader().load('img/logo.png', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }); return new THREE.MeshStandardMaterial({ map: logoT, transparent: true, roughness: .3, polygonOffset: true, polygonOffsetFactor: -3 }); });
export const logoTexture = () => { logoMat(); return logoT; };
const OVAL = 'M3 38C3 30 12 31 18 25C26 17 38 12 50 12C62 12 74 17 82 25C88 31 97 30 97 38C97 46 88 46 82 52C74 60 62 64 50 64C38 64 26 60 18 52C12 46 3 46 3 38Z';
const RECT = 'M17 11H83Q90 11 91 18L93 58Q93 66 85 66H15Q7 66 7 58L9 18Q10 11 17 11Z', RIN = 'M19 15H81Q86 15 86.6 20L88 56Q88 61.4 82 61.4H18Q12 61.4 12 56L13.4 20Q14 15 19 15Z';
export function vessel(v, soup, dots) {
  const g = grp(); let base = () => 0, foot = 0, vert = false, liq = null, dt = null;
  if (v === 'white' || !v) {
    const wall = r => r <= 24.5 ? 0 : Math.min(7, (r - 24.5) / 8.9 * 6.6);
    g.add(lathe([[0, -18], [12.6, -18], [12.8, -16.4], [17.5, -14.2], [24.5, -8.6], [30.6, -1.6], [34.6, 5.2], [35.2, 6.4], [34.6, 7], [33.4, 6.6], [29.6, 3.9], [24.5, 0], [21.6, -4.4], [16, -9.4], [8, -12.5], [0, -13]], M.china, 60));
    const lg = new THREE.PlaneGeometry(1, 1, 14, 2), p = lg.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getX(i) * .66, r = lerp(25.6, 32.8, p.getY(i) + .5); p.setXYZ(i, r * Math.sin(t), wall(r) + .14, -r * Math.cos(t)); }
    lg.computeVertexNormals(); const lm = new THREE.Mesh(lg, logoMat()); lm.receiveShadow = true; g.add(lm);
    if (soup) { liq = disc(24.4, keep('soup' + soup, () => liquid(soup)), 0, 52); liq.receiveShadow = true; g.add(liq); if (dots) g.add(dt = sprinkle({ H: () => 0 }, 70, 22, ['#8E1C06', '#C23A12', '#4A1608'], .55, 29)); }
    foot = -18; base = (x, y) => wall(Math.hypot(x - 50, y - 38));
  } else if (v === 'brown') {
    g.add(lathe([[0, -3.4], [13, -3.4], [13.6, -2.4], [26, -1.4], [33.2, 4.8], [34, 5.8], [33.2, 6.2], [29.4, .8], [27.5, 0], [0, 0]], M.brown, 60), disc(28.4, fmat('#8E7260', .5), .06, 48));
    foot = -3.4; base = (x, y) => { const r = Math.hypot(x - 50, y - 38); return r <= 28 ? .06 : Math.min(6.2, (r - 28) / 5.2 * 6.2); };
  } else if (v === 'zaru') {
    const mt = keep('mzaru', () => mat('#fff', { roughness: .7, map: tex(128, 128, (c, w) => { c.fillStyle = '#B79A72'; c.fillRect(0, 0, w, w); c.strokeStyle = '#8E7250'; c.lineWidth = 2; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(0, i * 8 + 4); c.lineTo(w, i * 8 + 4); c.stroke(); } }) }));
    g.add(at(lathe([[0, 0], [20, 0], [27.4, 1.8], [28, 2.8], [27.2, 3.2], [21.6, 1.5], [0, 1.2]], M.brown, 52), -15, 0, 1.4), at(disc(21.4, mt, 1.42, 40), -15, 1.42, 1.4));
    g.add(at(lathe([[0, 0], [8, 0], [8.6, .8], [12.4, 7.4], [13, 8.2], [12.3, 8.4], [11.5, 7.6], [8.2, 1.5], [0, 1.3]], M.brown, 40), 26, 0, -16), at(lathe([[0, 0], [7, 0], [12, 1.7], [12.6, 2.5], [12, 2.8], [9.4, 1.2], [0, 1]], M.china, 40), 26, 0, 13.5));
    base = (x, y) => Math.hypot(x - 76, y - 22) < 10.8 ? 4.6 : Math.hypot(x - 76, y - 51.5) < 10 ? 1.05 : 1.45;
  } else if (v === 'oval') {
    const rim = pathShape(OVAL), hole = new THREE.Path(); hole.absellipse(0, 0, 38.6, 23, 0, TAU, false); rim.holes.push(hole);
    g.add(mesh(slab(pathShape(OVAL), 1.7, .5, 14), M.china), at(mesh(slab(rim, 1.5, .45, 14), M.china), 0, 1.55, 0)); base = () => 1.72;
  } else if (v === 'flat' || v === 'TR' || v === 'BL') {
    const rim = pathShape(RECT); rim.holes.push(pathShape(RIN)); g.add(mesh(slab(pathShape(RECT), 1.3, .4), M.china), at(mesh(slab(rim, 1.6, .45), M.china), 0, 1.2, 0));
    if (v !== 'flat') { const q = v === 'TR' ? [[87.4, 34.6], [62, 37], [60, 15]] : [[12.4, 40.4], [37, 38], [39, 61.4]], P = q.map(([x, y]) => V(x - 50, 2, y - 38)); g.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(...P), 18, 1.15, 7), M.china)); }
    base = () => 1.32;
  } else if (v === 'round') {
    g.add(lathe([[0, 0], [20, 0], [34.4, 2.3], [35, 3.1], [34.4, 3.5], [24.5, 1.2], [0, 1]], M.china, 56)); base = (x, y) => { const r = Math.hypot(x - 50, y - 38); return r <= 24.5 ? 1.05 : Math.min(3.5, 1.2 + (r - 24.5) / 9.9 * 2.3); };
  } else if (v === 'glass') {
    const gl = lathe([[0, 0], [12.4, 0], [12.8, 0], [12.84, .5], [17.36, 64.5], [17.4, 65], [16.8, 65], [16.76, 64.5], [12.24, 2.3], [12.2, 1.8], [11.8, 1.8], [0, 1.8]], M.glass, 40); gl.renderOrder = 3; gl.castShadow = false; g.add(gl); vert = true;
  }
  return { g, base, foot, vert, liq, dots: dt, soup: !!soup };
}

/* สร้างของ 1 อย่างตามข้อมูลในเกม: { id, n, x, y, r } */
export function piece(p, f, ves, raw) {
  const r = deg(p.r || 0), c = Math.cos(r), s = Math.sin(r), i = ING[p.id], fn = F[i.s];
  const E = { f, x: p.x, y: p.y, wet: ves.soup, raw, H: (dx, dz) => f.at(p.x + dx * c - dz * s, p.y + dx * s + dz * c), reg: (dx, dz, rx, rz, y0, top, dm) => f.add(p.x + dx * c - dz * s, p.y + dx * s + dz * c, rx, rz, y0, top, dm) };
  const o = fn ? fn(p.n ?? 1, E, i) : grp(), w = grp(o);
  if (ves.vert) w.position.set(p.x - 50, 0, 0); else { w.position.set(p.x - 50, 0, p.y - 38); w.rotation.y = -r; }
  w.userData.u = p.u; w.userData.id = p.id; return w;
}
/* จานทั้งใบ: ภาชนะ + ของทุกอย่าง เรียงชั้นตาม Z ของเกม คืน root ที่ย่อเป็นเมตรแล้ว ก้นจานอยู่ที่ y = 0 */
export function dish(v, soup, dots, items) {
  const ves = vessel(v, soup, dots), f = new Field(ves.base), inner = grp(ves.g), parts = new Map();
  for (const p of layer(items)) { const o = piece(p, f, ves); inner.add(o); parts.set(p.u ?? p.id, o); }
  inner.position.y = -ves.foot; const root = grp(inner); root.scale.setScalar(SU);
  return { root, inner, ves, f, parts, top: -ves.foot };
}
/* ของดิบหรือสุกที่อยู่ในตะกร้าทอดหรือบนเตา วางบนพื้นเรียบ */
export function loose(id, n, raw) {
  const f = new Field(() => 0), o = piece({ id, n, x: 50, y: 38 }, f, { soup: false }, raw); o.position.set(0, 0, 0); return o;
}
export function dispose(o) { o?.traverse(x => { if (x.geometry && !x.geometry.userData.keep) x.geometry.dispose(); if (x.isInstancedMesh) x.dispose(); }); }
