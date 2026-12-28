{
const $ = s => document.querySelector(s), app = $('#app'), pop = $('#pop');
$('#defs').innerHTML = DEFS;
/* ต่อหลังบ้านอยู่ (hq.js): คะแนนแยกตามรหัสพนักงาน รวมกับที่เก็บในระบบ และส่งขึ้นระบบทุกครั้งที่บันทึก */
const ME = window.HQ?.staff, KEY = ME ? 'chiho-ramen-v1-' + ME.id : 'chiho-ramen-v1';
let save = { stars: {}, best: 0, quiz: 0, brand: {}, help: true, cook: true, mute: false, anim: true, gallery: [] };
{ let own = {}; try { own = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {} save = { ...save, ...(ME ? HQ.merge(own) : own) }; }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} if (ME) HQ.push(save); };
if (ME) store();
const pick = a => a[Math.floor(Math.random() * a.length)];
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* เสียง */
let ac; const beep = (f, d = .12, t = 'triangle', v = .12, w = 0) => { if (save.mute) return; try { ac ||= new (window.AudioContext || webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + w; o.type = t; o.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d); } catch {} };
const sfx = { put: () => beep(300, .1), ok: () => { beep(660); beep(990, .16, 'triangle', .12, .09); }, no: () => beep(150, .22, 'square', .06), win: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, .2, 'triangle', .12, i * .1)), slurp: () => [0, .16, .32].forEach(w => beep(420 + w * 900, .14, 'sawtooth', .04, w)) };

/* เสียงซ่า ใช้กับน้ำเดือด ทอด และเท */
let nb; const hiss = (d, f, v) => { if (save.mute) return; try { ac ||= new (window.AudioContext || webkitAudioContext)(); if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; s.loop = true; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + .1); g.gain.linearRampToValueAtTime(.001, t + d); s.connect(q).connect(g).connect(ac.destination); s.start(); s.stop(t + d); } catch {} };
const blips = (n, d) => { for (let i = 0; i < n; i++) beep(180 + Math.random() * 260, .07, 'sine', .05, Math.random() * d); };
const SND = { boil: (ms, lv) => { hiss(ms, 420, .025 * lv); blips(5 * lv, ms); }, fry: ms => hiss(ms, 4200, .07), pour: (ms, d) => hiss(d, 1100, .09), drip: ms => { for (let i = 0; i < 6; i++) beep(900 + i % 3 * 220, .05, 'sine', .05, i * .15); }, splash: () => hiss(.5, 1600, .12), serve: () => { beep(1320, .5, 'sine', .1); beep(1760, .7, 'sine', .08, .1); [0, .16, .32].forEach(w => setTimeout(() => S && hiss(.14, 2600, .1), 1050 + w * 1000)); } };

const ICO = { back: '<path d="M15 5L8 12L15 19"/>', snd: '<path d="M4 9.5V14.5H8L13 18.5V5.5L8 9.5ZM16.5 9Q18.5 12 16.5 15"/>', mute: '<path d="M4 9.5V14.5H8L13 18.5V5.5L8 9.5ZM17 9.5L21 14.5M21 9.5L17 14.5"/>', ccw: '<path d="M5 5V10H10M5.5 10A7.5 7.5 0 1 1 5 15"/>', cw: '<path d="M19 5V10H14M18.5 10A7.5 7.5 0 1 0 19 15"/>', del: '<path d="M5 7H19M10 7V4.5H14V7M7 7L8 19.5H16L17 7"/>', x: '<path d="M6 6L18 18M18 6L6 18"/>' };
const ib = (a, i, l) => `<button class="ib" data-a="${a}" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24">${ICO[i]}</svg></button>`;
const stars = (n, c = '') => `<span class="stars ${c}" role="img" aria-label="${n} จาก 3 ดาว">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24"><path d="M12 2.6L14.9 8.8L21.6 9.7L16.7 14.4L17.9 21.1L12 17.8L6.1 21.1L7.3 14.4L2.4 9.7L9.1 8.8Z" fill="${i <= n ? '#FFB627' : '#8f7a6455'}" stroke="${i <= n ? '#A86B00' : '#8f7a64'}" stroke-width="1.2" stroke-linejoin="round"/></svg>`).join('')}</span>`;
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2100); };
const openPop = h => { pop.innerHTML = h; pop.hidden = false; pop.scrollTop = 0; pop.querySelector('button')?.focus({ preventScroll: true }); };
const closePop = () => { $('#toast').classList.remove('on'); pop.hidden = true; pop.innerHTML = ''; };

/* เครื่องเล่นฉาก กดข้ามได้ ระหว่างเล่นเวลาของลูกค้าหยุดเดิน */
const still = () => !save.anim || matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ภาพ 3D (k3d.js) ถ้าเครื่องเปิดไม่ได้ หรือปิดไว้ที่หน้าแรก เกมใช้ภาพ 2D เดิมต่อ
   สถานีเรียงตามหน้าที่ ไม่ใช่ผังครัวของสาขาจริง */
const K3on = () => !!window.K3?.ok && save.k3 !== false;
const STN = { soup: 'เตาซุป', noodle: 'อ่างลวกเส้น', fry: 'หม้อทอด', grill: 'เตาย่าง', drink: 'มุมเครื่องดื่ม', plate: 'โต๊ะจัดจาน', pass: 'บาร์เสิร์ฟ' };
const routeOf = d => d.app === 'tea' ? ['drink', 'pass'] : [d.app ? d.app === 'grill' ? 'grill' : 'fry' : d.cook.length ? 'soup' : '', !d.app && d.top.some(t => /noodle/.test(t[0])) ? 'noodle' : '', d.top.some(t => t[0] === 'karaage') ? 'fry' : '', 'plate', 'pass'].filter(Boolean);
const box3 = () => `<div class="k3" id="scene" role="img" aria-label="ครัว Chiho แบบ 3 มิติ">${S.mode === 'free' ? '' : `<div class="route" aria-hidden="true">${routeOf(DISH[S.id]).map(k => `<span class="stn" data-s="${k}">${STN[k]}</span>`).join('')}</div>`}</div>`;
const chips = () => document.querySelectorAll('.stn').forEach(c => c.classList.toggle('on', c.dataset.s === K3.station));
const show3 = () => { K3.still = still(); K3.top = !!save.k3top; K3.onStation = chips; return K3.mount($('#scene')); };
let skip = null;
const lcd = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function cine(steps, done) {
  const me = S; if (still() || !steps.length) return done();
  S.busy = true; document.querySelector('.play')?.classList.add('busy'); let i = 0, tm, tk;
  const end = () => { clearTimeout(tm); clearInterval(tk); skip = null; if (S !== me) return; me.busy = false; document.querySelector('.play')?.classList.remove('busy'); done(); };
  const step = () => {
    clearInterval(tk); if (S !== me) return; const s = steps[i++]; if (!s) return end(); const c0 = s.from;
    const d3 = s.k3 && K3on();
    $('#stage').innerHTML = `<p class="hint">${s.c}${s.t ? ' <span class="lcd">' + lcd(c0 || 0) + '</span>' : ''}</p>${d3 ? box3() : s.svg}<button class="btn skip" data-a="skip">ข้าม</button>`;
    if (d3) { show3(); K3.act(s.k3[0], s.k3.slice(1), s.ms); chips(); } else s.run?.(x => document.querySelector('#stage ' + x));
    if (s.snd) SND[s.snd[0]](s.ms / 1000, s.snd[1]);
    if (s.t) { const t0 = performance.now(), run = s.ms * .82; tk = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / run), e = $('.lcd'); if (e) e.textContent = lcd(c0 ? Math.ceil(c0 - s.t * k) : s.t * k); if (k === 1) { clearInterval(tk); beep(1200, .09, 'square', .03); } }, 50); }
    tm = setTimeout(step, s.ms);
  };
  skip = end; step();
}
/* เล่นท่าทางบนฉากปัจจุบัน แล้วทำต่อ */
function act(fx, done, k3) {
  const me = S, sv = $('#scene'); if (still() || !sv) return done();
  const ms = K3on() ? k3 ? K3.act(k3[0], k3.slice(1)) : 0 : fx(sv); if (!ms) return done();
  S.busy = true; setTimeout(() => { if (S !== me) return; me.busy = false; done(); }, ms);
}

let S = null, clock = null, uid = 1;
const stopClock = () => { clearInterval(clock); clock = null; };
const steam = '<g fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"><path class="steam" d="M38 26q-3-4 0-8t0-8"/><path class="steam" d="M52 22q-3-4 0-8t0-8"/><path class="steam" d="M64 28q-3-4 0-8t0-8"/></g>';

/* ---------- หน้าแรก ---------- */
function home() {
  stopClock(); S = null; closePop();
  const tot = l => l.reduce((n, k) => n + (save.stars[k] || 0), 0), bar = (a, b) => `<i class="pr"><i style="width:${Math.round(a / b * 100)}%"></i></i>`, bn = BR.count();
  const m = (a, t, d, i, c = '') => `<button class="mode ${c}" data-a="${a}">${i}<div><b>${t}</b><span>${d}</span></div></button>`;
  app.innerHTML = `<div class="wrap"><div class="home">
   <div>${K3on() ? '<div class="k3 hero" id="hero" role="img" aria-label="หน้าร้าน Chiho แบบ 3 มิติ"></div>' : bowl('shoyu', standard('shoyu', 2)).replace('</svg>', steam + '</svg>')}</div>
   <div><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h1>ครัวราเมง Chiho</h1>${ib('mute', save.mute ? 'mute' : 'snd', 'เปิดปิดเสียง')}</div>${HQ.bar?.() || ''}
   <p class="lead">น้องใหม่เริ่มข้อ 1 ก่อนเลย รู้จักร้านแล้วค่อยเข้าครัว</p>
   <div class="modes">
   ${m('brand', '1. รู้จักแบรนด์', `ผ่านแล้ว ${bn}/${BR.total} บท${bar(bn, BR.total)}`, STAFF(), 'main')}
   ${m('ramen', '2. ราเมงและข้าว', `ได้ ${tot(ORDER)}/${ORDER.length * 3} ดาว${bar(tot(ORDER), ORDER.length * 3)}`, icon('egg'), 'main')}
   ${m('snacks', '3. ของทานเล่นและชาเขียว', `ได้ ${tot(APPS)}/${APPS.length * 3} ดาว${bar(tot(APPS), APPS.length * 3)}`, icon('pCheesy', 3), 'main')}
   </div><div class="modes two">
   ${m('shop', 'เปิดร้าน', save.best ? `เคยทำได้ ${save.best}/500` : 'ลูกค้ามา 5 คน ไม่มีคำใบ้นะ', CHEF())}
   ${m('quiz', 'ทายไว 10 ข้อ', save.quiz ? `เคยตอบถูก ${save.quiz}/10` : 'ใส่เท่าไร ทอดกี่นาที ขายกี่บาท', icon('nori'))}
   ${m('free', 'จัดชามเล่น', 'อยากใส่อะไรก็ใส่เลย', icon('scallion', 2))}
   ${m('book', 'สมุดเมนู', 'ลืมสูตร ลืมราคา เปิดดูได้', icon('pork'))}
   </div><div class="opts"><label class="chk"><input type="checkbox" id="optHelp" ${save.help ? 'checked' : ''}>มีคำใบ้ตอนฝึก</label><label class="chk"><input type="checkbox" id="optCook" ${save.cook ? 'checked' : ''}>ฝึกต้ม ทอด ย่างด้วย</label><label class="chk"><input type="checkbox" id="optAnim" ${save.anim ? 'checked' : ''}>เปิดอนิเมชั่น</label>${window.K3?.ok ? `<label class="chk"><input type="checkbox" id="optK3" ${save.k3 !== false ? 'checked' : ''}>ภาพ 3D</label>` : ''}</div></div>
  </div></div>`;
  if (K3on()) { K3.still = still(); K3.hero($('#hero')); }
}
const top = (t, back = 'home') => `<div class="head">${ib(back, 'back', 'กลับ')}<h2>${t}</h2></div>`;
let cat = 'ramen';
function menu(k) {
  stopClock(); closePop(); S = null; cat = k || cat; const list = cat === 'ramen' ? ORDER : APPS;
  app.innerHTML = `<div class="wrap">${top(cat === 'ramen' ? 'วันนี้ฝึกชามไหนดี' : 'วันนี้ฝึกจานไหนดี')}<div class="dishes">${list.map(k => `<button class="dish" data-a="train" data-k="${k}">${bowl(k, standard(k))}<b>${DISH[k].th}</b>${stars(save.stars[k] || 0)}</button>`).join('')}</div></div>`;
  scrollTo(0, 0);
}

/* ---------- ทำชาม ---------- */
const APPOF = f => [...new Set(APPS.flatMap(k => DISH[k][f].map(t => t[0])))], ATOPS = APPOF('top'), ACOOKS = APPOF('cook');
const qtyText = (d, n) => d.qty ? `ลูกค้าสั่ง ${d.qty[n - 1]}` : d.top.some(t => t[1] === 'order') ? `ลูกค้าสั่งหมู ${n} ชิ้น` : '', nQty = d => d.qty ? d.qty.length : d.top.some(t => t[1] === 'order') ? 3 : 1, photo = (id, n = 1) => (DISH[id].pics?.[n - 1] || id) + '.jpg';
const TOPS = [...new Set(ORDER.flatMap(k => DISH[k].top.map(t => t[0])))], COOKS = [...new Set(ORDER.flatMap(k => DISH[k].cook.map(t => t[0])))];
function start(mode, id, pork, extra = {}) {
  const d = DISH[id]; pork ||= 1 + Math.floor(Math.random() * nQty(d)); const cook = save.cook && d.cook.length > 0;
  S = { mode, id, pork, help: mode === 'train' && save.help, stage: cook ? 'cook' : 'top', cook, pot: [], items: [], heat: null, held: null, sel: null, miss: 0, ...extra };
  const more = (own, all, n) => mix([...own, ...mix(all.filter(x => !own.includes(x))).slice(0, S.help ? 0 : n)]);
  S.tc = more(d.cook.map(t => t[0]), d.app ? ACOOKS : COOKS, 4); S.tt = more(d.top.map(t => t[0]), d.app ? ATOPS : TOPS.filter(x => x !== 'curryTop'), 5);
  if (K3on() && !still()) K3.enter();
  play();
  if (!cook && d.soup) cine(CINE.pour(d), paint);
}
const want = t => { const k = amountOf(t, S.pork); return k == null ? '' : ING[t[0]].o[k][0]; };
const nextUp = () => S.stage === 'cook' ? DISH[S.id].cook.find(t => !S.pot.some(p => p.id === t[0])) : DISH[S.id].top.find(t => !S.items.some(p => p.id === t[0]));
function potSvg(lv = 1) {
  const has = S.pot.length; let c = '#F4E9C6'; const last = S.pot.filter(p => /soup$|^b[A-Z]|curry$/.test(p.id));
  if (last.length) c = ING[last.at(-1).id].c; if (S.pot.some(p => p.id === 'chilipaste')) c = '#EFA436';
  if (S.pot.some(p => p.id === 'curry')) c = '#824612'; if (S.pot.some(p => p.id === 'tysoup')) c = '#CB4A1B';
  const R = rng(5); let bub = ''; for (let i = 0; i < 16; i++) { const a = R() * 6.28, q = R() * 20; bub += `<circle class="steam" style="animation-delay:${f1(R() * 3)}s;transform:none" cx="${f1(50 + Math.cos(a) * q)}" cy="${f1(38 + Math.sin(a) * q)}" r="${f1(.6 + R() * 1.4)}" fill="#fff"/>`; }
  const bits = S.pot.map(p => p.id === 'negi' ? `<g transform="translate(43 32) scale(.8)">${draw('negi', p.n)}</g>` : /shichimi|chil|redpow/.test(p.id) ? `<g transform="translate(50 38)">${dots(40, 20, ['#B3200E', '#5E1206'], .5, 9)}</g>` : /lard|oil/.test(p.id) ? `<g transform="translate(50 38)" opacity=".6">${dots(14, 18, ['#FFF2B0'], 1.5, 60)}</g>` : p.id === 'coriSoup' ? `<g transform="translate(58 34)">${draw('coriSoup', p.n)}</g>` : p.id === 'milk' ? '<path d="M40 42Q50 34 58 43T66 40" stroke="#FFE9D6" stroke-width="2.6" fill="none" opacity=".8" stroke-linecap="round"/>' : '').join('');
  return `<svg class="bowl" id="scene" viewBox="0 0 100 76" role="img" aria-label="หม้อต้มซุป"><rect x="16" y="3" width="68" height="70" rx="6" fill="#17100c"/><rect x="18" y="5" width="64" height="66" rx="5" fill="#2b2320"/><circle class="heat" cx="50" cy="38" r="31" fill="none" stroke="#E2452A" stroke-width="1" opacity=".7"/><g class="pot"><rect x="74" y="33.5" width="25" height="9" rx="4.5" fill="#2C1810" stroke="#0d0603"/><circle cx="50" cy="38" r="28" fill="url(#steelG)" stroke="#6E777C"/><circle cx="50" cy="38" r="24.6" fill="${has ? c : '#AEB7BC'}"/>${bits}${has ? bub : ''}<circle cx="50" cy="38" r="24.6" fill="url(#deepG)"/></g>${has ? steamPuffs(4) : ''}</svg>`;
}
const ringOf = () => { const t = S.help && S.stage === 'top' && nextUp(); if (!t) return null; const i = ING[t[0]], r = Math.min(13, (i.v || 12) * .7); return { x: t[2], y: t[3], rx: i.rx || r, ry: i.ry || r }; };
function scene() {
  if (K3on()) return box3();
  if (S.stage === 'cook') return DISH[S.id].app ? appScene(DISH[S.id], S.pot) : potSvg();
  let b = S.mode === 'free' ? `<svg class="bowl" viewBox="0 0 100 76">${vessel('white', S.soup.c, S.soup.d)}${S.items.map(put).join('')}</svg>` : bowl(S.id, S.items);
  let ring = '';
  if (S.help) { const t = nextUp(); if (t) { const i = ING[t[0]], r = Math.min(13, (i.v || 12) * .7), e = `<ellipse cx="${t[2]}" cy="${t[3]}" rx="${i.rx || r}" ry="${i.ry || r}"`; ring = `<g pointer-events="none">${e} fill="#FFB62733" stroke="#2C1810" stroke-width="1.5"/>${e} fill="none" stroke="#FFB627" stroke-width=".9" stroke-dasharray="2.4 1.6"/></g>`; } }
  b = b.replace('class="bowl"', 'class="bowl" id="scene"').replace('</svg>', (S.mode === 'free' || DISH[S.id].soup ? steamPuffs(4, 50, 26, 30) : '') + ring + '</svg>');
  return S.sel ? b.replace(`class="pc" data-u="${S.sel}"`, `class="pc sel" data-u="${S.sel}"`) : b;
}
const tile = (id, used) => `<button class="tile ${used ? 'used' : ''} ${S.held === id ? 'on' : ''} ${S.help && nextUp()?.[0] === id ? 'next' : ''}" data-t="${id}">${icon(id)}${ING[id].n}</button>`;
const SOUPS = [{ n: 'ชิโอะ', c: '#F4E39B' }, { n: 'โชยุ', c: '#B06A1E' }, { n: 'ทงคตสึ', c: '#F9EAC6' }, { n: 'สไปซี่', c: '#EFA436', d: 1 }, { n: 'ต้มยำ', c: '#CB4A1B', d: 1 }];
function play() {
  closePop(); scrollTo(0, 0);
  const d = DISH[S.id], free = S.mode === 'free', shop = S.mode === 'shop';
  const mid = shop ? `<div class="guest">${person({ ...S.guest, mood: 1 })}<div class="say">${S.say}</div></div><div class="tm" id="tm" role="img" aria-label="เวลาที่ลูกค้ารอไหว"><i style="width:100%"></i></div>` : `<div class="ttl">${free ? 'จัดชามเล่น' : d.th}<small>${free ? 'แตะของในชาม แล้วหมุนหรือเอาออกได้' : qtyText(d, S.pork) || d.note || d.en}</small></div>`;
  app.innerHTML = `<div class="play"><div class="bar">${ib(shop || free ? 'home' : 'menu', 'back', 'ออก')}${mid}${ib('mute', save.mute ? 'mute' : 'snd', 'เปิดปิดเสียง')}</div><div class="work"><div class="stage" id="stage"></div><div class="panel" id="panel"></div></div></div>`;
  paint();
}
function paint() {
  const st = $('#stage'); if (!st) return; const free = S.mode === 'free', cook = S.stage === 'cook', t = !free && nextUp(), A_ = DISH[S.id].app, NEXT = A_ ? A_ === 'tea' ? 'รินใส่แก้ว' : 'จัดจาน' : 'ต้มซุป';
  let h = '';
  if (S.help) h = t ? `ต่อไป${cook && A_ ? ' ' : 'ใส่ '}<b>${ING[t[0]].n} ${want(t)}</b>${cook ? A_ ? '' : ' ลงหม้อ' : ' ตรงวงประ'}` : cook ? `ครบแล้ว กด${NEXT}เลย` : 'ครบแล้ว กดเสิร์ฟเลย';
  else if (!free && !S.pot.length && !S.items.length) h = cook ? A_ ? 'ทำอะไรก่อน แตะเลย' : 'หม้อนี้ต้องใส่อะไรบ้าง แตะเลย' : A_ ? 'ลากไปจัดเสิร์ฟเลย' : 'ลากไปจัดใส่ชามเลย';
  const d3 = K3on(), flat = d3 && !cook && (free || DISH[S.id].v !== 'glass');
  st.innerHTML = (h ? `<p class="hint">${h}</p>` : '') + scene() + (flat ? `<button class="btn alt vw" data-a="view">${save.k3top ? 'มองเฉียง' : 'มองจากบน'}</button>` : '') + (S.sel && !cook ? `<div class="tools">${ib('ccw', 'ccw', 'หมุนซ้าย')}${ib('cw', 'cw', 'หมุนขวา')}${ib('del', 'del', 'เอาออก')}</div>` : '');
  if (d3) { show3(); K3.sync(S, { ring: ringOf(), sel: S.sel }); chips(); }
  const list = free ? TOPS.filter(x => !['rice', 'curryTop', 'karaage', 'riceshichi', 'zarusauce'].includes(x)) : cook ? S.tc : S.tt;
  const done = free ? S.items : cook ? S.pot : S.items;
  $('#panel').innerHTML = `${free ? `<div class="soups">${SOUPS.map((s, i) => `<button class="sw ${S.soup === s ? 'on' : ''}" data-a="soup" data-k="${i}" style="background:${s.c}" aria-label="ซุป${s.n}" title="ซุป${s.n}"></button>`).join('')}</div>` : ''}<h3>${cook ? A_ ? 'เข้าครัว' : 'ต้มซุป' : A_ ? 'จัดเสิร์ฟ' : 'จัดหน้า'}<span>${free ? S.items.length + ' ชิ้น' : `${cook && A_ ? 'ทำแล้ว' : 'ใส่แล้ว'} ${done.length} ${cook && A_ ? 'ขั้น' : 'อย่าง'}`}</span></h3><div class="tiles">${list.map(x => tile(x, !free && done.some(p => p.id === x))).join('')}</div>
  <div class="foot">${free ? '<button class="btn alt" data-a="eat">ซดเลย</button><button class="btn" data-a="snap">ถ่ายรูป</button><button class="btn alt" data-a="gallery">ดูรูป</button>' : `<button class="btn alt" data-a="clear">เริ่มใหม่</button><button class="btn" data-a="${cook ? 'boil' : 'serve'}" ${done.length && !(S.help && t) ? '' : 'disabled'}>${cook ? NEXT : 'เสิร์ฟ'}</button>`}</div>`;
  pages(list);
}
/* แบ่งหน้าเมื่อวัตถุดิบไม่พอดีจอ เพราะการลากนิ้วใช้หยิบของ ไม่ใช้เลื่อนรายการ */
function pages(list) {
  const b = $('.tiles'), a = [...b.children]; if (!a.length || b.scrollHeight <= b.clientHeight + 4) return;
  const h = Math.max(...a.map(x => x.offsetHeight)) + 8, cols = a.filter(x => x.offsetTop === a[0].offsetTop).length, size = cols * Math.max(1, Math.floor((b.clientHeight + 4) / h)), n = Math.ceil(a.length / size);
  const nx = S.help && nextUp()?.[0]; if (nx && S.at !== nx) { S.at = nx; S.pg = Math.floor(list.indexOf(nx) / size); }
  S.pg = ((S.pg || 0) + n) % n; a.forEach((x, i) => { x.hidden = Math.floor(i / size) !== S.pg; });
  $('#panel h3 span').innerHTML = `<button class="pg" data-a="prev" aria-label="หน้าก่อน">◀</button>${S.pg + 1}/${n}<button class="pg" data-a="next" aria-label="หน้าถัดไป">▶</button>`;
}
/* ตวงปริมาณ */
function ask(id, cb, cancel) {
  const o = ING[id].o; if (!o) return cb(0, 1);
  const vis = S.stage === 'top' || id === 'negi', v = ING[id].s === 'karaage' ? 34 : ING[id].s === 'oildrop' ? 14 : Math.max(13, (ING[id].v || 12) * 1.3);
  const t = DISH[S.id]?.[S.stage].find(x => x[0] === id), right = t && amountOf(t, S.pork);
  openPop(`<div class="card"><h2>${ING[id].q || ING[id].n + ' เท่าไร'}</h2><div class="amts">${(S.help ? o.map((q, i) => i) : mix(o.map((q, i) => i))).map(i => [o[i], i]).map(([q, i]) => `<button class="amt" data-q="${i}">${vis ? `<svg viewBox="${-v} ${-v} ${2 * v} ${2 * v}" aria-hidden="true">${draw(id, q[1])}</svg>` : ''}${q[0]}</button>`).join('')}</div><div class="row" style="margin-top:14px"><button class="btn alt" data-q="x">ยกเลิก</button></div></div>`);
  pop.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    if (b.dataset.q === 'x') { pop.onclick = null; closePop(); cancel?.(); return paint(); }
    const k = +b.dataset.q;
    if (S.help && k !== right) { b.classList.add('no', 'shake'); sfx.no(); return toast(`ไม่ใช่นะ ต้อง ${o[right][0]}`); }
    pop.onclick = null; closePop(); cb(k, o[k][1]);
  };
}
const inDish = id => DISH[S.id][S.stage].some(t => t[0] === id);
function addPot(id) {
  const d = DISH[S.id];
  if (d.app) {
    if (S.pot.some(p => p.id === id)) return toast('อันนี้ทำไปแล้ว'); const nx = nextUp()?.[0];
    if (id !== nx) { S.miss++; sfx.no(); return toast(S.help && nx ? `ยังไม่ใช่ ต้อง "${ING[nx].n}" ก่อน` : 'ยังไม่ใช่อันนี้ ลองนึกดูอีกที'); }
    return ask(id, (k, n) => { sfx.put(); cine(APPCINE[id](n, S.pot, d), () => { S.pot.push({ id, k, n }); if (S.help) sfx.ok(); paint(); }); });
  }
  if (S.pot.some(p => p.id === id)) { S.pot = S.pot.filter(p => p.id !== id); toast(`เอา${ING[id].n}ออกแล้ว`); return paint(); }
  ask(id, (k, n) => { const add = () => { S.pot.push({ id, k, n }); paint(); }; sfx.put(); if (!still()) { if (/negi|coriSoup|^b|chilipaste/.test(id)) SND.splash(); else hiss(.7, 1300, .06); } act(v => potFx(v, id, n), add, ['potAdd', id, n]); });
}
function drop(id, x, y, old) {
  const free = S.mode === 'free';
  if (Math.hypot(x - 50, (y - 38) * 1.15) > 52) { if (old) { S.items = S.items.filter(p => p !== old); S.sel = null; } S.held = null; return paint(); }
  if (!free && !old) {
    const f = DISH[S.id].top[0][0];
    if (S.items.some(p => p.id === id)) { S.held = null; toast('อันนี้ใส่ไปแล้ว ถ้าจะขยับให้ลากในชาม'); return paint(); }
    if (id !== f && !S.items.some(p => p.id === f)) { S.held = null; sfx.no(); toast(`ใส่${ING[f].n}ก่อนนะ`); return paint(); }
  }
  const af = DISH[S.id].after; if (!free && !old && S.help && af?.[0] === id && !S.items.some(p => p.id === af[1])) { S.held = null; sfx.no(); toast(`บีบ${ING[af[1]].n} ก่อนนะ`); return paint(); }
  if (S.help) { const t = DISH[S.id].top.find(q => q[0] === id), m = Math.hypot(x - t[2], y - t[3]); if (m > 13 * (ING[id].tol || 1)) { sfx.no(); toast('ยังไม่ตรงนะ วางในวงประ'); S.held = null; return paint(); } x = t[2]; y = t[3]; }
  if (old) { old.x = x; old.y = y; S.sel = old.u; sfx.put(); return paint(); }
  const p = { u: uid++, id, x, y, r: 0, k: 0, n: ING[id].o?.[0]?.[1] ?? 1 }; S.held = null;
  if (free) { p.n = ING[id].o?.[id === 'bamboo' ? 0 : ['noodle', 'coldnoodle', 'mince', 'eggshred', 'chickshred', 'crab', 'cucumber', 'carrot', 'coldsauce', 'mayo'].includes(id) ? 1 : 0]?.[1] ?? 1; S.items.push(p); S.sel = p.u; sfx.put(); paint(); return act(v => topFx(v, p, true), paint, ['topAdd', p]); }
  S.items.push(p); paint();
  const mn = DISH[S.id].main, pre = mn?.[1] === id && S.pot.find(q => q.id === mn[0]);
  p.pre = !!pre; (pre ? (i, cb) => cb(pre.k, pre.n) : ask)(id, (k, n) => { p.k = k; p.n = n; S.sel = null; const land = () => { paint(); sfx.put(); act(v => topFx(v, p, !!DISH[S.id].soup), () => { if (S.help) sfx.ok(); paint(); }, ['topAdd', p]); }; cine(/noodle/.test(id) ? CINE.noodle(id === 'coldnoodle', id === 'coldnoodle' ? '#DEDCA2' : undefined) : id === 'karaage' ? CINE.fry() : [], land); }, () => { S.items = S.items.filter(q => q !== p); });
}
/* ลากวาง: ลากได้ หรือแตะวัตถุดิบแล้วแตะตำแหน่งบนชาม */
let dg = null;
const toScene = e => { if (K3on()) return K3.pick(e); const s = $('#scene'), m = s?.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y, k: m.a }; };
addEventListener('pointerdown', e => {
  if (!S || S.busy || !pop.hidden || dg) return;
  const t = e.target.closest('.tile'), sc = e.target.closest('#scene'), u3 = sc && S.stage === 'top' && !S.held && K3on() ? K3.hit(e) : null, pc = u3 != null ? { dataset: { u: u3 } } : e.target.closest('.pc');
  if (t) dg = { id: t.dataset.t, x: e.clientX, y: e.clientY, pid: e.pointerId };
  else if (sc && S.stage === 'top') {
    if (S.held) { const p = toScene(e), id = S.held; e.preventDefault(); return drop(id, p.x, p.y); }
    if (pc) { const o = S.items.find(p => p.u == pc.dataset.u), p = toScene(e); dg = { id: o.id, old: o, x: e.clientX, y: e.clientY, ox: o.x - p.x, oy: o.y - p.y, pid: e.pointerId }; }
    else if (S.sel) { S.sel = null; paint(); }
  }
});
addEventListener('pointermove', e => {
  if (!dg || e.pointerId !== dg.pid || S?.stage !== 'top') return;
  if (!dg.on && Math.hypot(e.clientX - dg.x, e.clientY - dg.y) < 8) return;
  const c = toScene(e); if (!c) return;
  if (!dg.on) { dg.on = 1; const n = dg.old ? dg.old.n : ING[dg.id].o?.[0]?.[1] ?? 1, w = 80 * c.k; $('#drag').innerHTML = `<svg width="${w}" height="${w}" viewBox="-40 -40 80 80"><g transform="rotate(${dg.old?.r || 0})">${draw(dg.id, dg.id === 'karaage' && !dg.old ? 3 : n)}</g></svg>`; if (dg.old) { const el = document.querySelector(`.pc[data-u="${dg.old.u}"]`); if (el) el.style.opacity = .25; if (K3on()) K3.dim(dg.old.u, true); } }
  $('#drag').style.transform = `translate(${e.clientX + (dg.ox || 0) * c.k}px,${e.clientY + (dg.oy || 0) * c.k}px)`;
});
addEventListener('pointerup', e => {
  if (!dg || e.pointerId !== dg.pid) return; const d = dg; dg = null; $('#drag').innerHTML = ''; if (!S) return;
  if (S.stage === 'cook') return e.target.closest('.tile')?.dataset.t === d.id && tapTile(d.id);
  if (d.on) { const p = toScene(e); return drop(d.id, p.x + (d.ox || 0), p.y + (d.oy || 0), d.old); }
  if (d.old) { S.sel = S.sel === d.old.u ? null : d.old.u; return paint(); }
  tapTile(d.id);
});
addEventListener('pointercancel', () => { dg = null; $('#drag').innerHTML = ''; if (S) paint(); });
function tapTile(id) {
  if (S.mode !== 'free' && S.help && !inDish(id)) return toast('เมนูนี้ไม่ใส่อันนี้');
  if (S.stage === 'cook') return addPot(id);
  S.held = S.held === id ? null : id; S.sel = null; paint(); if (S.held) toast('จะวางตรงไหน แตะเลย');
}
function rot(a) { const p = S?.items.find(q => q.u === S.sel); if (p) { p.r = (p.r + a) % 360; paint(); } }
function delSel() { S.items = S.items.filter(p => p.u !== S.sel); S.sel = null; paint(); }
addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.reg')) { e.preventDefault(); return ACT.region(e.target.closest('.reg').dataset.k, e.target.closest('.reg')); }
  if (S?.busy) { if (e.key === 'Escape') skip?.(); return; }
  if (S && (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.tile') && pop.hidden) { e.preventDefault(); return tapTile(e.target.closest('.tile').dataset.t); }
  if (!S?.sel || !pop.hidden) return; if (e.key === 'a') rot(-15); if (e.key === 'd') rot(15); if (e.key === 'Delete' || e.key === 'Backspace') delSel();
});

function boil() {
  const h = DISH[S.id].heat; if (!h) { S.stage = 'top'; S.held = null; S.pg = 0; S.at = null; sfx.ok(); return paint(); } const o = mix(h.o);
  openPop(`<div class="card"><h2>${h.q}</h2><div class="amts">${o.map((q, i) => `<button class="amt row" data-q="${i}">${q}</button>`).join('')}</div></div>`);
  pop.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return; const ok = o[b.dataset.q] === h.o[0];
    if (!ok && S.help) { b.classList.add('no', 'shake'); sfx.no(); return toast('ยังไม่ใช่ ลองใหม่นะ'); }
    pop.onclick = null; S.heat = ok; S.stage = 'top'; S.held = null; sfx.ok(); S.pg = 0; closePop(); const d = DISH[S.id], k = h.o.indexOf(o[b.dataset.q]); S.stage = 'cook'; cine([...CINE.boil(h.s[k], potSvg), ...(d.soup ? [...CINE.warmBowl(), ...CINE.pour(d)] : [])], () => { S.stage = 'top'; paint(); });
  };
}
/* ให้คะแนน: ใส่ถูก 1 ปริมาณ 1 ตำแหน่ง 1 ต่ออย่าง ใส่เกินหัก 1 */
function grade() {
  const d = DISH[S.id]; let got = 0, max = 0; const fix = [];
  const run = (list, mine, pos) => {
    list.forEach(t => {
      const i = ING[t[0]], p = mine.find(q => q.id === t[0]), k = amountOf(t, S.pork); max += pos ? 3 : 2;
      if (!p) return fix.push(`${d.app && !pos ? 'ลืมขั้น' : 'ลืมใส่'} <b>${i.n}</b> ${want(t)}`); got++;
      if (k == null || p.k === k || (pos && p.pre)) got++; else fix.push(`<b>${i.n}</b> ต้อง ${want(t)} ไม่ใช่ ${i.o[p.k][0]}`);
      if (pos) { const m = Math.hypot(p.x - t[2], p.y - t[3]) / (i.tol || 1); if (m <= 7) got++; else { if (m <= 12) got += .5; const dx = t[2] - p.x, dy = t[3] - p.y; fix.push(`<b>${i.n}</b> ยังไม่ตรงที่ ขยับ${[Math.abs(dy) > 3 ? (dy < 0 ? 'ขึ้น' : 'ลง') : '', Math.abs(dx) > 3 ? (dx < 0 ? 'ไปทางซ้าย' : 'ไปทางขวา') : ''].filter(Boolean).join('แล้ว')}`); } }
    });
    mine.filter(p => !list.some(t => t[0] === p.id)).forEach(p => { got--; fix.push(`เมนูนี้ไม่ใส่ <b>${ING[p.id].n}</b>`); });
  };
  if (S.cook) { run(d.cook, S.pot, 0); if (d.heat) { max += 2; if (S.heat) got += 2; else fix.push(`หลังเดือด <b>${d.heat.o[0]}</b>`); }
    if (d.app) { max += 4; got += Math.max(0, 4 - S.miss); if (S.miss) fix.push(`กดผิดขั้นไป ${S.miss} ครั้ง ต้องทำตามนี้ <b>${d.cook.map(t => ING[t[0]].n).join(' → ')}</b>`); } }
  run(d.top, S.items, 1);
  if (d.after) { const [a, b] = d.after.map(x => S.items.findIndex(p => p.id === x)); if (a >= 0 && b >= 0 && a < b) { got--; fix.push(`บีบ <b>${ING[d.after[1]].n}</b> ก่อน แล้วค่อยบีบ <b>${ING[d.after[0]].n}</b> ทับ`); } }
  const pct = Math.max(0, Math.round(got / max * 100));
  return { pct, fix, st: pct >= 95 ? 3 : pct >= 80 ? 2 : pct >= 60 ? 1 : 0 };
}
function serve() {
  const r = grade(), hot = /noodle/.test(DISH[S.id].top[0][0]) ? 1 : S.id === 'tea' ? -1 : 0; stopClock();
  cine(CINE.serve(bowl(S.id, S.items), S.guest || CREW, r.st > 1 ? 2 : r.st, hot, DISH[S.id].cook.length && S.id !== 'tea'), () => result(r));
}
function result(r) {
  const shop = S.mode === 'shop', id = S.id; stopClock();
  if (r.st) sfx.win(); else sfx.no();
  let line = ['ยังเสิร์ฟไม่ได้ ลองใหม่นะ', 'พอได้ แต่ต้องแก้อีกหลายจุด', 'เกือบแล้ว แก้อีกนิดเดียว', 'ถูกหมดเลย เสิร์ฟได้'][r.st];
  if (shop) { const tip = S.left > 0 ? 0 : 10; r.final = Math.max(0, r.pct - tip); S.run.scores.push([id, r.final]); if (tip) line += ' แต่ลูกค้ารอนาน หัก 10 คะแนน'; }
  else if (!S.help || r.st < 3) { if (r.st > (save.stars[id] || 0)) { save.stars[id] = r.st; store(); } }
  else if ((save.stars[id] || 0) < 1) { save.stars[id] = 1; store(); }
  if (ME) HQ.play(id, shop ? 'shop' : 'train', shop ? r.final : r.pct, !!S.help);
  const last = shop && S.run.i === S.run.list.length - 1;
  openPop(`<div class="card wide"><div class="row" style="align-items:center;gap:20px"><div style="width:92px">${shop ? person({ ...S.guest, mood: r.st > 1 ? 2 : r.st }) : CHEF(r.st > 1 ? 2 : r.st)}</div><div><div>${stars(S.help ? Math.min(1, r.st) : r.st, 'xl pop')}</div>${r.st === 3 && !still() ? `<div class="conf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#FFB627', '#C4502A', '#4E8A35', '#F7CFA8'][i % 4]};animation-delay:${f1((i % 9) * .11)}s"></i>`).join('')}</div>` : ''}<h2 style="margin:4px 0">${line}</h2><span class="score">${shop ? r.final : r.pct}</span> คะแนน</div></div>
  ${S.help ? '<p style="margin-top:10px">แบบมีคำใบ้ได้แค่ 1 ดาว อยากได้ 3 ดาวต้องลองทำเองนะ</p>' : ''}
  <div class="cmp"><figure>${bowl(id, S.items)}<figcaption>ที่น้องทำ</figcaption></figure><figure>${bowl(id, standard(id, S.pork))}<figcaption>ตามแมนวล</figcaption></figure><figure><img ${HQPIC(photo(id, S.pork), 'ภาพจริง ' + DISH[id].th)}><figcaption>รูปจริง</figcaption></figure></div>
  ${r.fix.length ? `<ul class="fix">${r.fix.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
  <div class="row">${shop ? `<button class="btn" data-a="${last ? 'sum' : 'nextguest'}">${last ? 'ปิดร้าน ดูคะแนน' : 'รับลูกค้าคนต่อไป'}</button>` : `<button class="btn alt" data-a="menu">เลือกเมนูอื่น</button>${r.st < 3 ? HQ.manualBtn?.(id) || '' : ''}${S.help ? `<button class="btn" data-a="nohelp" data-k="${id}">ลองทำเอง ไม่มีคำใบ้</button>` : `<button class="btn" data-a="train" data-k="${id}">ทำอีกรอบ</button>`}`}</div></div>`);
}
/* ---------- เปิดร้าน ---------- */
let run = null;
function shop() { run = { i: -1, list: mix([...mix(ORDER).slice(0, 3), ...mix(APPS).slice(0, 2)]), g: mix(GUESTS), scores: [] }; nextGuest(); }
function nextGuest() {
  run.i++; const id = run.list[run.i], d = DISH[id], pork = 1 + Math.floor(Math.random() * nQty(d));
  start('shop', id, pork, { run, guest: run.g[run.i], say: `${pick(['ขอ', 'รับ', 'เอา'])}${d.th}${qtyText(d, pork).replace(/ลูกค้าสั่ง ?/, ' ')} 1 ที่` });
  const full = S.cook ? 150 : 100; S.left = full; const me = S;
  clock = setInterval(() => { if (S !== me) return stopClock(); if (S.busy) return; S.left--; const t = $('#tm'); if (t) { t.firstChild.style.width = Math.max(0, S.left / full * 100) + '%'; t.classList.toggle('low', S.left < full * .25); } if (S.left === 0) { toast('ลูกค้ารอนานแล้วนะ รีบหน่อย'); sfx.no(); stopClock(); } }, 1000);
}
function sum() {
  const t = run.scores.reduce((n, s) => n + s[1], 0), nw = t > save.best; if (nw) { save.best = t; store(); } if (ME) HQ.play('shop', 'shopsum', t, false); sfx.win(); S = null;
  app.innerHTML = `<div class="wrap">${top('ปิดร้านแล้ว')}<div class="card" style="margin:auto"><div class="front">${storefront()}</div><div class="row" style="align-items:center;gap:14px"><div style="width:84px">${CHEF(t >= 300 ? 2 : 1)}</div><div class="score">${t}</div></div><p>จาก 500 คะแนน${nw ? ' เยอะสุดที่เคยทำได้เลย' : ` (เคยทำได้ ${save.best})`}</p><table style="margin:14px 0;text-align:start">${run.scores.map(s => `<tr><td>${DISH[s[0]].th}</td><td>${s[1]}</td></tr>`).join('')}</table><div class="row"><button class="btn alt" data-a="home">หน้าแรก</button><button class="btn" data-a="shop">เปิดร้านอีกรอบ</button></div></div></div>`; closePop();
}
/* ---------- ทายไว ---------- */
let Q;
function makeQ(type) {
  const id = pick(type === 3 ? ORDER : type === 6 ? APPS.filter(k => k !== 'tea') : type === 5 ? ALL.filter(k => PRICE[k]?.length) : ALL), d = DISH[id], kin = d.app ? APPS : ORDER;
  if (type < 2) return { h: 'เมนูนี้ชื่ออะไร', pic: type && HQ.hasPhoto?.(id + '.jpg') !== false ? `<img ${HQPIC(id + '.jpg', 'ภาพเมนู')}>` : bowl(id, standard(id)), a: d.th, o: mix([d.th, ...mix(kin.filter(k => k !== id)).slice(0, 3).map(k => DISH[k].th)]), why: d.en };
  if (type === 2) { const l = [...d.cook, ...d.top].filter(t => typeof t[1] === 'number'), t = pick(l), i = ING[t[0]]; return { h: i.q ? `${d.th} ${i.q}` : `${d.th} ใส่${i.n}เท่าไร`, pic: '', ic: t[0], a: i.o[t[1]][0], o: mix(i.o.map(q => q[0])), why: `${i.n} ${i.o[t[1]][0]}` }; }
  if (type === 3) { const own = d.top.map(t => t[0]), bad = pick(TOPS.filter(x => !own.includes(x) && !['noodle', 'coldnoodle', 'rice', 'curryTop'].includes(x))); return { h: `${d.th} ไม่ได้ใส่อะไร`, pic: '', a: ING[bad].n, o: mix([ING[bad].n, ...mix(own.filter(x => x !== 'curryTop')).slice(0, 3).map(x => ING[x].n)]), why: `${d.th} ไม่ใส่${ING[bad].n}` }; }
  if (type === 5) { const p = PRICE[id], k = Math.floor(Math.random() * p.length), all = [...new Set(Object.values(PRICE).flat())].filter(x => x !== p[k]).sort((x, y) => Math.abs(x - p[k]) - Math.abs(y - p[k])), b = x => x + ' บาท'; return { h: `${d.th}${p.length > 1 ? qtyText(d, k + 1).replace(/ลูกค้าสั่ง ?/, ' ') : ''} ราคาเท่าไร`, pic: HQ.hasPhoto?.(photo(id, k + 1)) !== false ? `<img ${HQPIC(photo(id, k + 1), 'ภาพเมนู')}>` : '', a: b(p[k]), o: mix([b(p[k]), ...mix(all.slice(0, 5)).slice(0, 3).map(b)]), why: `${d.th} ${b(p[k])}` }; }
  if (type === 6) { const q = pick(PACKQ); return { ...q, pic: '', o: mix(q.o) }; }
  const a = pick(ADDON), w = [...new Set(ADDON.map(x => x[1]))].filter(x => x !== a[1]); return { h: `ลูกค้าขอเพิ่ม ${a[0]} (Add-on) ให้เท่าไร`, pic: '', a: a[1], o: mix([a[1], ...mix(w).slice(0, 3)]), why: `Add-on ${a[0]} ${a[1]}` };
}
function quiz() { S = null; const seen = new Set(), list = []; for (const t of mix([0, 1, 2, 2, 2, 3, 4, 5, 5, 6])) { let q; do q = makeQ(t); while (seen.has(q.h + q.a)); seen.add(q.h + q.a); list.push(q); } Q = { list, i: 0, ok: 0, title: 'ทายไว', back: 'home', again: 'quiz', other: ['book', 'เปิดสมุดเมนู'], end: ok => { if (ok > save.quiz) { save.quiz = ok; store(); } return `เคยได้สูงสุด ${save.quiz}`; } }; showQ(); }
const runQuiz = q => { S = null; Q = { ...q, i: 0, ok: 0 }; showQ(); };
function showQ() {
  const q = Q.list[Q.i]; scrollTo(0, 0);
  app.innerHTML = `<div class="wrap quiz">${top(`${Q.title} ข้อ ${Q.i + 1} จาก 10`, Q.back)}<div class="card">${q.pic ? `<div class="pic">${q.pic}</div>` : q.ic ? `<div style="width:120px;margin:auto">${icon(q.ic)}</div>` : ''}<h2>${q.h}</h2><div class="amts">${q.o.map((o, i) => `<button class="amt row" data-a="ans" data-k="${i}">${o}</button>`).join('')}</div><div id="after" style="margin-top:14px;min-height:52px"></div></div></div>`;
}
function answer(b) {
  const q = Q.list[Q.i]; if (q.done) return; q.done = 1; const ok = q.o[b.dataset.k] === q.a;
  document.querySelectorAll('.amt').forEach((x, i) => { if (q.o[i] === q.a) x.classList.add('ok'); }); if (ok) { Q.ok++; sfx.ok(); } else { b.classList.add('no', 'shake'); sfx.no(); }
  $('#after').innerHTML = `<p style="margin-bottom:10px">${ok ? 'ถูก!' : 'ไม่ใช่นะ'} ${q.why}</p><button class="btn" data-a="qnext">${Q.i < 9 ? 'ข้อต่อไป' : 'ดูคะแนน'}</button>`; $('#after .btn').focus({ preventScroll: true }); $('#after').scrollIntoView({ block: 'nearest' });
}
function qnext() {
  if (++Q.i < 10) return showQ(); const msg = Q.end(Q.ok); sfx.win(); if (ME) HQ.play(/^[A-Za-z0-9_-]{1,40}$/.test(Q.again) ? Q.again : 'quiz', Q.again === 'quiz' ? 'quiz' : 'brand', Q.ok, false);
  app.innerHTML = `<div class="wrap quiz">${top(Q.title, Q.back)}<div class="card"><div style="width:130px;margin:auto">${CHEF(Q.ok > 6 ? 2 : 1)}</div><div class="score">${Q.ok}</div><p style="margin:4px 0 16px">จาก 10 ข้อ (${msg})</p><div class="row"><button class="btn alt" data-a="${Q.other[0]}">${Q.other[1]}</button><button class="btn" data-a="${Q.again}">เล่นอีกรอบ</button></div></div></div>`;
}
/* ---------- สมุดเมนู ---------- */
function book(id = 'shio') {
  S = null; const tabs = `<div class="tabs">${[...ALL, 'addon'].map(k => `<button class="tab ${k === id ? 'on' : ''}" data-a="book" data-k="${k}">${DISH[k]?.th || 'Add-on'}</button>`).join('')}</div>`;
  const rows = l => `<table>${l.map(t => `<tr><td>${ING[t[0]].n}</td><td>${t[1] === 'order' ? d.qty ? ING[t[0]].o.slice(0, 2).map(q => q[0]).join(' / ') : 'ตามที่ลูกค้าสั่ง' : t[1] == null ? '✓' : ING[t[0]].o[t[1]][0]}</td></tr>`).join('')}</table>`; const d = DISH[id];
  const sl = $('.tabs')?.scrollLeft || 0;
  app.innerHTML = `<div class="wrap">${top('สมุดเมนู')}${tabs}${d ? `<div class="book"><div class="pics">${(d.pics || [id]).map(p => `<img ${HQPIC(p + '.jpg', 'ภาพจริง ' + d.th)}>`).join('')}${bowl(id, standard(id))}</div><div><h2>${d.full}</h2><p>${d.en}</p><p class="price">${PRICE[id].map((p, i) => `<b>${p}.-</b>${PRICE[id].length > 1 ? qtyText(d, i + 1).replace(/ลูกค้าสั่ง ?/, ' ') : ''}`).join(' / ')}</p>${d.prep ? `<p><b>${d.prep}</b></p>` : ''}${d.note ? `<p><b>${d.note}</b></p>` : ''}${d.cook.length ? `<h3>${d.app ? 'ขั้นตอนทำ' : 'ต้มซุป'}</h3>${rows(d.cook)}${d.heat ? `<p style="margin-top:6px">หลังเดือด ${d.heat.o[0]}</p>` : ''}` : ''}<h3>${d.app ? 'จัดเสิร์ฟ' : 'จัดหน้า'}</h3>${rows(d.top)}${d.pack ? `<h3>Take Away / Delivery</h3><ul class="pk">${d.pack.map(p => `<li>${p}</li>`).join('')}</ul>` : ''}${HQ.manualNote?.(id) || ''}<div class="row" style="margin-top:16px"><button class="btn" data-a="train" data-k="${id}">ลองทำเมนูนี้</button>${HQ.manualBtn?.(id) || ''}</div></div></div>` : `<div class="book" style="grid-template-columns:minmax(0,1fr)"><div><h2>Add-on ที่ลูกค้าสั่งเพิ่ม</h2><p>Dine In แยกถ้วย ส่วน Take Away ใส่ลงในชามราเมงของลูกค้าได้เลย</p><table>${ADDON.map(a => `<tr><td>${a[0]}</td><td>${a[1]}</td></tr>`).join('')}</table></div></div>`}</div>`;
  $('.tabs').scrollLeft = sl; $('.tab.on').scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
/* ---------- ชามอิสระ ---------- */
function free() { S = { mode: 'free', id: 'shio', stage: 'top', pot: [], items: [], soup: SOUPS[1], held: null, sel: null }; play(); }
const mini = g => `<svg class="bowl" viewBox="0 0 100 76">${vessel('white', SOUPS[g.s].c, SOUPS[g.s].d)}${g.i.filter(p => ING[p.id]).map(put).join('')}</svg>`;
function snap() { if (!S.items.length) return toast('ยังไม่ได้ใส่อะไรเลย'); save.gallery.unshift({ s: SOUPS.indexOf(S.soup), i: S.items.map(({ id, n, x, y, r }) => ({ id, n, x: f1(x), y: f1(y), r })) }); save.gallery = save.gallery.slice(0, 24); store(); sfx.ok(); toast('ถ่ายแล้ว กดดูรูปได้เลย'); }
function gallery() { openPop(`<div class="card wide"><h2>รูปชามที่ถ่ายไว้</h2>${save.gallery.length ? `<div class="cmp">${save.gallery.map(g => `<figure>${mini(g)}</figure>`).join('')}</div>` : '<p style="margin-bottom:14px">ยังไม่มีรูปเลย จัดชามแล้วกดถ่ายรูปก่อนนะ</p>'}<button class="btn" data-a="close">กลับไปจัดชาม</button></div>`); }
function eat() { if (!S.items.length) return toast('ยังไม่ได้ใส่อะไรเลย'); const me = S; S.sel = null; (function bite() { if (S !== me) return; if (!S.items.length) { sfx.win(); return toast('หมดชามเลย อร่อย!'); } S.items.pop(); sfx.slurp(); paint(); setTimeout(bite, 420); })(); }

const BR = BRANDUI({ $, app, save, store, sfx, toast, top, mix, runQuiz, still, CHEFF: CHEF, reset: () => { stopClock(); S = null; closePop(); } });
const ACT = { ...BR, logout: () => HQ.logout(), manual: k => HQ.manual(k), skip: () => skip?.(), home, menu: () => menu(), ramen: () => menu('ramen'), snacks: () => menu('snacks'), shop, quiz, free, sum, qnext, boil, serve, snap, gallery, eat, close: closePop, nextguest: nextGuest, book: k => book(k), ans: (k, b) => answer(b), train: k => start('train', k), nohelp: k => { save.help = false; store(); start('train', k); }, ccw: () => rot(-15), cw: () => rot(15), del: delSel, soup: k => { S.soup = SOUPS[k]; paint(); }, view: () => { save.k3top = !save.k3top; store(); paint(); }, prev: () => { S.pg--; paint(); }, next: () => { S.pg++; paint(); }, clear: () => { S.pg = 0; S.at = null; if (S.stage === 'cook') { S.pot = []; S.miss = 0; } else S.items = []; S.sel = S.held = null; paint(); }, mute: (k, b) => { save.mute = !save.mute; store(); b.innerHTML = `<svg viewBox="0 0 24 24">${ICO[save.mute ? 'mute' : 'snd']}</svg>`; } };
addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && !(S?.busy && !['skip', 'home', 'menu', 'mute'].includes(b.dataset.a))) ACT[b.dataset.a]?.(b.dataset.k, b); });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (S && !S.busy && pop.hidden && !dg) paint(); }, 150); });
addEventListener('change', e => { if (e.target.id === 'optHelp') save.help = e.target.checked; if (e.target.id === 'optCook') save.cook = e.target.checked; if (e.target.id === 'optAnim') save.anim = e.target.checked; if (e.target.id === 'optK3') save.k3 = e.target.checked; store(); if (/^opt(K3|Anim)$/.test(e.target.id) && window.K3?.ok && $('.home')) home(); });
/* k3d.js โหลดเสร็จทีหลัง หรือการ์ดจอหลุด: วาดหน้าปัจจุบันใหม่ให้ตรงกับภาพที่ใช้ได้ */
addEventListener('k3ready', () => { if (S) { if (!S.busy && pop.hidden) paint(); } else if ($('.home')) home(); });
home();
}
