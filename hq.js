/* hq.js ต่อเกมกับระบบหลังบ้าน (ฐานข้อมูลเดียวกับห้องสมุด Chiho)
   online (config.js): เข้าด้วยรหัสพนักงาน โหลดสูตรและรูปจากฐานข้อมูล เก็บคะแนนรายคน เปิดคู่มือจากห้องสมุดได้
   ไม่ online: เล่นเครื่องเดียวด้วยไฟล์ในโฟลเดอร์ เหมือนเดิมทุกอย่าง
   ไฟล์สูตรและบทเรียน (PACK ด้านล่าง) กับรูปจานจริง ไม่วางบนเว็บสาธารณะ ส่งจากฐานข้อมูลหลังล็อกอินเท่านั้น
   และจะรันก็ต่อเมื่อเนื้อไฟล์ตรงกับลายนิ้วมือ (SHA-256) ใน config.js ถ้ามีใครแก้ไฟล์ในฐานข้อมูลเอง เกมจะไม่เปิดไฟล์นั้น
   admin.html ใส่ data-hq="admin" ที่แท็ก html เพื่อใช้ตัวช่วยชุดเดียวกันโดยไม่เปิดเกม */
(() => {
  const CFG = window.CHIHO_CFG || {}, ADMIN = document.documentElement.dataset.hq === 'admin', ON = ADMIN || (!!CFG.online && !/[?&]offline=1\b/.test(location.search));
  const $ = s => document.querySelector(s), app = $('#app');
  const PACK = ['data.js', 'anim.js', 'apps.js', 'brand.js'], LIST = ['data.js', 'sprites.js', 'anim.js', 'apps.js', 'k3d-steps.js', 'brand.js', 'game.js'];
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', IMG = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = x => new Date(x).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
  /* โทเคนพนักงานจำไว้ในเครื่อง ส่วนโทเคนแอดมินจำแค่จนปิดแท็บ */
  const box = ADMIN ? sessionStorage : localStorage, TK = ADMIN ? 'chiho_game_admin_token' : 'chiho_game_token';
  let token = null; try { token = box.getItem(TK); } catch {} if (!UUID.test(token || '')) token = null;
  const setToken = t => { token = t; try { t ? box.setItem(TK, t) : box.removeItem(TK); } catch {} };

  async function rpc(fn, args, keep) {
    const r = await fetch(CFG.sb + '/rest/v1/rpc/' + fn, { method: 'POST', keepalive: !!keep, headers: { apikey: CFG.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch {}
    if (!r.ok) { const e = new Error((j && j.message) || t || String(r.status)); e.auth = /not_signed_in/.test(e.message); throw e; }
    return j;
  }
  const HQ = window.HQ = { on: ON, staff: null, progress: null, content: null, menus: {}, rpc, esc, PACK, IMG, UUID, token: () => token, setToken };
  /* หมดเวลาเข้าใช้ หรือบัญชีถูกปิดระหว่างเล่น: กลับไปหน้าล็อกอิน */
  const lost = e => { if (!e?.auth || ADMIN) return; setToken(null); try { sessionStorage.setItem('chiho_game_note', 'ต้องเข้าใหม่อีกครั้งนะ'); } catch {} location.reload(); };

  /* ---------- ข้อมูลที่แอดมินแก้จากหลังบ้าน เป็นข้อความธรรมดาเสมอ ไม่ให้มีแท็กหรือเครื่องหมายคำพูดหลุดเข้าไปในหน้าเกม ---------- */
  const SWAP = { '<': '‹', '>': '›', '"': '”', "'": '’', '`': '’' };
  const okId = HQ.okId = s => typeof s === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(s) && !(s in {});
  const clean = HQ.clean = v => typeof v === 'string' ? v.replace(/[<>"'`]/g, c => SWAP[c]) : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => okId(k)).map(([k, x]) => [k, clean(x)])) : v;
  const okRow = (t, top) => Array.isArray(t) && !!ING[t[0]] && (t[1] == null || t[1] === 'order' || (Number.isInteger(t[1]) && !!ING[t[0]].o?.[t[1]])) && (!top || (Number.isFinite(t[2]) && Number.isFinite(t[3])));
  /* สูตร 1 เมนูใช้ได้ไหม: ต้องมีชื่อ มีของจัดหน้าอย่างน้อย 1 อย่าง และทุกแถวชี้ไปที่วัตถุดิบกับตัวเลือกปริมาณที่มีจริง */
  HQ.okDish = d => !!d && typeof d.th === 'string' && !!d.th && Array.isArray(d.cook) && Array.isArray(d.top) && d.top.length > 0 && d.cook.every(t => okRow(t)) && d.top.every(t => okRow(t, 1));
  /* ทับค่าตั้งต้นหลังโหลด apps.js: วัตถุดิบที่แก้ สูตรที่แก้ เมนูที่เปิดปิด */
  function overrides() {
    const c = HQ.content; if (!c) return;
    for (const [id, v] of Object.entries(clean(c.ings || {}))) { if (!v || typeof v !== 'object') continue; const n = { ...(ING[id] || {}), ...v }; if (typeof n.n === 'string' && SP[n.s] && (!n.o || Array.isArray(n.o))) ING[id] = n; }
    for (const m of c.menus || []) {
      if (!okId(m.id)) continue; HQ.menus[m.id] = m;
      if (m.data && typeof m.data === 'object') { const d = { ...(DISH[m.id] || {}), ...clean(m.data) }; if (HQ.okDish(d)) { DISH[m.id] = d; if (Array.isArray(d.price)) PRICE[m.id] = d.price.filter(Number.isFinite); } else console.warn('ข้ามสูตรที่แก้จากหลังบ้าน เพราะข้อมูลไม่ครบ:', m.id); }
      const d = DISH[m.id]; if (!d) continue;
      const list = d.app ? APPS : ORDER, i = list.indexOf(m.id);
      if (m.enabled && i < 0) list.push(m.id); if (!m.enabled && i >= 0) list.splice(i, 1);
      PRICE[m.id] ||= [];
    }
    ALL.splice(0, ALL.length, ...ORDER, ...APPS);
  }
  HQ.overrides = overrides;

  /* ---------- โหลดสคริปต์ตามลำดับ ไฟล์ใน PACK มาจากฐานข้อมูลและต้องตรงลายนิ้วมือ ---------- */
  HQ.sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
  const add = (src, mod) => new Promise((ok, no) => { const s = document.createElement('script'); if (mod) s.type = 'module'; s.src = src; s.onload = ok; s.onerror = () => no(new Error('load:' + src)); document.body.append(s); });
  HQ.load = async (list, after) => {
    const files = HQ.content?.files || {}, pins = CFG.pack || {};
    for (const f of list) {
      if (ON && PACK.includes(f)) {
        if (typeof files[f] !== 'string') throw new Error('missing:' + f);
        if (!pins[f] || pins[f] !== await HQ.sha(files[f])) throw new Error('pin:' + f);
        await add(URL.createObjectURL(new Blob([files[f]], { type: 'text/javascript' })));
      } else await add(f);
      after?.(f);
    }
  };
  HQ.why = e => /^missing:/.test(e?.message) ? 'ยังไม่มีชุดเนื้อหาเกมในระบบ แจ้งแอดมินให้อัปโหลดที่หลังบ้าน > ตั้งค่า นะ' : /^pin:/.test(e?.message) ? 'ชุดเนื้อหาในระบบไม่ตรงกับรุ่นที่อนุมัติ แจ้งแอดมินนะ' : 'ต่อระบบไม่ได้ เช็กเน็ตแล้วลองใหม่นะ';
  if (ADMIN) return;

  /* ---------- รูปจานจริง ---------- */
  const PH = {}, asked = {}, drop = n => document.querySelectorAll(`img[data-pic="${n}"]`).forEach(i => (i.closest('figure') || i).remove());
  HQ.hasPhoto = name => !ON || !!HQ.content?.photos?.includes('img/' + name);
  HQ.photo = name => !ON ? Promise.resolve('img/' + name) : asked[name] ||= rpc('chiho_game_file', { p_token: token, p_path: 'img/' + name }).then(u => {
    if (!IMG.test(u || '')) throw new Error('no photo'); PH[name] = u; document.querySelectorAll(`img[data-pic="${name}"]`).forEach(i => { i.src = u; }); return u; });
  /* ใช้ในแท็ก <img ${HQPIC('shio.jpg', 'คำอธิบายภาพ')}> ถ้าไม่มีรูปจะเอากรอบรูปออกเอง */
  window.HQPIC = (name, alt = '') => {
    if (!ON) return `src="img/${esc(name)}" alt="${esc(alt)}" onerror="(this.closest('figure')||this).remove()"`;
    if (!PH[name]) HQ.photo(name).catch(e => { lost(e); drop(name); });
    return `src="${PH[name] || BLANK}" data-pic="${esc(name)}" alt="${esc(alt)}"`;
  };

  /* ---------- คะแนนรายคน ---------- */
  HQ.merge = local => {
    const s = HQ.progress || {}, out = { ...s, ...local };
    out.stars = { ...(s.stars || {}) }; for (const [k, v] of Object.entries(local.stars || {})) out.stars[k] = Math.max(v || 0, out.stars[k] || 0);
    out.brand = { ...(s.brand || {}), ...(local.brand || {}) };
    out.best = Math.max(s.best || 0, local.best || 0); out.quiz = Math.max(s.quiz || 0, local.quiz || 0);
    out.gallery = (local.gallery?.length ? local.gallery : s.gallery) || [];
    return out;
  };
  let pt = 0, pend = null, sent = '';
  const flush = keep => { clearTimeout(pt); if (!pend) return; const j = JSON.stringify(pend), d = pend; pend = null; if (j === sent) return; sent = j; rpc('chiho_game_save', { p_token: token, p_data: d }, keep).catch(e => { sent = ''; lost(e); }); };
  HQ.push = save => { pend = save; clearTimeout(pt); pt = setTimeout(flush, 1500); };
  addEventListener('pagehide', () => flush(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(true); });
  HQ.play = (dish, mode, score, hints) => { rpc('chiho_game_play', { p_token: token, p_dish: String(dish), p_mode: mode, p_score: Math.round(score) || 0, p_hints: !!hints }).catch(lost); };
  HQ.bar = () => HQ.staff ? `<p class="who"><span>${esc(HQ.staff.name_th || HQ.staff.name_en || HQ.staff.id)}${HQ.staff.branch ? ' · ' + esc(HQ.staff.branch) : ''}</span><button class="lnk" data-a="logout">ออกจากระบบ</button></p>` : '';
  HQ.logout = async () => { flush(true); try { await rpc('chiho_game_logout', { p_token: token }); } catch {} setToken(null); location.reload(); };

  /* ---------- คู่มือจากห้องสมุด ---------- */
  HQ.lib = id => HQ.menus[id]?.lib ? HQ.menus[id] : null;
  /* คู่มือในห้องสมุดถูกแก้หลังจากที่แอดมินตรวจสูตรในเกมครั้งล่าสุด */
  HQ.fresh = id => { const m = HQ.lib(id); return !!m && !!m.checked_at && new Date(m.lib.updated_at) > new Date(m.checked_at); };
  HQ.manualNote = id => HQ.fresh(id) ? `<p class="newsop">คู่มือเมนูนี้อัปเดตเมื่อ ${day(HQ.lib(id).lib.updated_at)} สูตรในเกมอาจยังไม่ตรง เปิดคู่มือดูก่อนนะ</p>` : '';
  HQ.manualBtn = id => { const m = HQ.lib(id); return m && m.lib.pages > 0 ? `<button class="btn alt" data-a="manual" data-k="${esc(id)}">เปิดคู่มือ (${+m.lib.pages} หน้า)</button>` : ''; };
  HQ.manual = id => {
    const m = HQ.lib(id); if (!m || document.querySelector('.hqv')) return; let n = 1; const v = document.createElement('div'), cache = {}, back = document.activeElement;
    v.className = 'hqv'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'คู่มือ ' + (m.lib.name_th || m.lib.name_en || ''));
    v.innerHTML = `<div class="hqh"><b>${esc(m.lib.name_th || m.lib.name_en)}</b><span id="hqn" aria-live="polite"></span><button class="btn alt" id="hqx">ปิด</button></div><div class="hqp" tabindex="0"><img id="hqi" alt="หน้าคู่มือจากห้องสมุด Chiho" src="${BLANK}"></div><div class="hqf"><button class="btn alt" id="hqa">ก่อนหน้า</button><button class="btn" id="hqb">ถัดไป</button></div>`;
    document.body.append(v);
    const show = async () => {
      const at = n, i = $('#hqi'); $('#hqn').textContent = `หน้า ${n}/${m.lib.pages}`; $('#hqa').disabled = n <= 1; $('#hqb').disabled = n >= m.lib.pages; i.style.opacity = .35;
      try { const u = cache[at] ||= await rpc('chiho_game_page', { p_token: token, p_id: m.library_id, p_no: at }); if (!v.isConnected || at !== n) return; if (!IMG.test(u || '')) throw new Error('no page'); i.src = u; i.style.opacity = 1; $('.hqp').scrollTop = 0; }
      catch (e) { lost(e); if (v.isConnected && at === n) $('#hqn').textContent = /library_closed/.test(e.message) ? 'ห้องสมุดปิดอยู่ตอนนี้ เปิดดูได้ตามเวลาที่ร้านกำหนดนะ' : 'เปิดหน้านี้ไม่ได้ ลองใหม่นะ'; }
    };
    const go = d => { const k = Math.min(m.lib.pages, Math.max(1, n + d)); if (k !== n) { n = k; show(); } };
    const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); };
    const close = () => { removeEventListener('keydown', key); v.remove(); back?.focus?.({ preventScroll: true }); };
    addEventListener('keydown', key); $('#hqx').onclick = close; $('#hqa').onclick = () => go(-1); $('#hqb').onclick = () => go(1); $('#hqx').focus({ preventScroll: true }); show();
  };

  /* ---------- เปิดเกม ---------- */
  const run = async () => { await HQ.load(LIST, f => { if (ON && f === 'apps.js') overrides(); }); add('k3d.js', true).catch(() => {}); };
  const card = inner => { app.innerHTML = `<div class="wrap"><div class="login"><h1>ครัวราเมง Chiho</h1>${inner}</div></div>`; };
  const failScreen = e => { card(`<div class="card"><p>${HQ.why(e)}</p><div class="row" style="margin-top:14px;justify-content:center"><button class="btn" id="lr">ลองใหม่</button>${HQ.staff ? '<button class="btn alt" id="lo">ออกจากระบบ</button>' : ''}</div></div>`); $('#lr').onclick = () => location.reload(); if ($('#lo')) $('#lo').onclick = HQ.logout; };
  function loginScreen(msg = '') {
    let note = msg; try { note ||= sessionStorage.getItem('chiho_game_note') || ''; sessionStorage.removeItem('chiho_game_note'); } catch {}
    card(`<p class="lead">เข้าด้วยรหัสพนักงานของตัวเองนะ</p>
      <form class="card" id="lf">
        <img class="lg" src="img/logo.png" alt="CHIHO">
        <label>รหัสพนักงาน<input id="lu" inputmode="numeric" autocomplete="username" maxlength="12" placeholder="เลข 8 หลัก" required></label>
        <label>รหัสผ่าน<span class="pwrow"><input id="lp" type="password" autocomplete="current-password" maxlength="60" required><button type="button" class="eye" id="le" aria-pressed="false">ดู</button></span></label>
        <p id="lm" class="lmsg" role="alert">${esc(note)}</p>
        <button class="btn" id="lb">เข้าครัว</button>
      </form>
      <p class="lfoot">เข้าไม่ได้ บอกผู้จัดการร้านได้เลย · <a href="admin.html">สำหรับแอดมิน</a></p>`);
    $('#le').onclick = () => { const p = $('#lp'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; $('#le').textContent = on ? 'ซ่อน' : 'ดู'; $('#le').setAttribute('aria-pressed', on); };
    $('#lf').onsubmit = async ev => {
      ev.preventDefault(); const b = $('#lb'), m = $('#lm'); b.disabled = true; m.textContent = 'กำลังเช็กรหัส…';
      try {
        const j = await rpc('chiho_game_login', { p_id: $('#lu').value, p_pw: $('#lp').value });
        if (j?.ok && UUID.test(j.token || '')) { setToken(j.token); return enter(j); }
        m.textContent = j?.wait ? 'ลองผิดหลายครั้งแล้ว พักสัก 15 นาทีแล้วค่อยลองใหม่นะ' : j?.inactive ? 'รหัสนี้ถูกปิดไว้ บอกผู้จัดการร้านให้ช่วยเปิดนะ' : 'รหัสพนักงานหรือรหัสผ่านไม่ถูก ลองใหม่นะ';
      } catch { m.textContent = 'ต่อระบบไม่ได้ เช็กเน็ตแล้วลองใหม่นะ'; }
      b.disabled = false;
    };
    setTimeout(() => $('#lu')?.focus(), 50);
  }
  async function enter(j) {
    HQ.staff = j.staff; HQ.progress = j.progress && typeof j.progress === 'object' ? j.progress : {}; card('<p class="lead">กำลังเปิดครัว…</p>');
    try { HQ.content = await rpc('chiho_game_content', { p_token: token }); }
    catch (e) { if (e.auth) { setToken(null); HQ.staff = null; return loginScreen('ต้องเข้าใหม่อีกครั้งนะ'); } return failScreen(e); }
    try { await run(); } catch (e) { failScreen(e); }
  }
  (async () => {
    if (!ON) return run().catch(() => { app.innerHTML = '<div class="wrap"><p class="lead">โหลดเกมไม่ครบ ต้องเก็บไฟล์ทั้งโฟลเดอร์ไว้ด้วยกันนะ</p></div>'; });
    if (token) {
      let me = null; try { me = await rpc('chiho_game_me', { p_token: token }); } catch (e) { if (!e.auth) return failScreen(e); setToken(null); }
      if (me?.ok) return enter(me);
    }
    loginScreen();
  })();
})();
