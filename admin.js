/* admin.js หลังบ้านของเกมครัวราเมง Chiho: พนักงาน คะแนน เมนูในเกม (ผูกกับห้องสมุด) และตั้งค่า
   เข้าด้วยบัญชีแอดมินของห้องสมุด Chiho ข้อมูลทุกอย่างผ่านฟังก์ชันในฐานข้อมูลที่ตรวจโทเคนก่อนเสมอ
   ชื่อและข้อความที่มาจากฐานข้อมูลผ่าน esc() ก่อนขึ้นหน้าจอทุกจุด */
(() => {
  const CFG = window.CHIHO_CFG || {}, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = HQ.esc;
  const main = $('#main'), modal = $('#modal');
  /* weak_admin_password = บัญชีแอดมินยังใช้รหัสผ่านตั้งต้นของห้องสมุด ระบบไม่ให้เข้าหลังบ้าน: ถือเป็นการหลุดจากระบบแบบหนึ่ง (e.auth) แล้วบอกให้ไปเปลี่ยนรหัสก่อน */
  const rpc = (fn, a = {}) => HQ.rpc(fn, { p_token: HQ.token(), ...a }).catch(e => { if (/weak_admin_password/.test(String(e?.message))) e.auth = e.weak = true; throw e; });
  const WEAK = 'บัญชีนี้ยังใช้รหัสผ่านตั้งต้น จึงเข้าหลังบ้านไม่ได้ เปลี่ยนรหัสผ่านที่ห้องสมุด > จัดการ > ผู้ใช้ ก่อน แล้วค่อยเข้าใหม่นะ';
  const drop = () => { const t = HQ.token(); HQ.setToken(null); return t; }, bye = t => { if (t) HQ.rpc('chiho_logout', { p_token: t }).catch(() => {}); };
  const dt = (x, time) => x ? new Date(x).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) }) : '-';
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), later = (a, b) => (b && b > a ? b : a);
  /* สำเนาผ่าน JSON เพื่อไม่ให้วัตถุดิบหลายตัวใช้อาร์เรย์ตัวเลือกปริมาณชุดเดียวกัน (แก้ตัวหนึ่งแล้วตัวอื่นไม่เปลี่ยนตาม) */
  const clone = x => JSON.parse(JSON.stringify(x));
  let D = null, tab = 'staff', pack = { ok: false, why: '' }, pinOk = {}, B = null, brandTotal = 0, E = null, drag = null; const loaded = new Set();

  let tt; const toast = (m, bad) => { const t = $('#toast'); t.textContent = m; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, 3400); };
  const ERR = { admin_only: 'บัญชีนี้ไม่ใช่แอดมิน', bad_input: 'ข้อมูลไม่ถูกต้อง ตรวจแล้วลองใหม่', too_short: 'รหัสผ่านต้องยาวอย่างน้อย 6 ตัว', no_rows: 'ไม่พบรายชื่อในไฟล์', no_such_book: 'ไม่พบเล่มนี้ในห้องสมุดแล้ว', not_found: 'ไม่พบรายการนี้แล้ว', bad_image: 'ไฟล์รูปไม่ถูกต้อง' };
  const fail = e => { if (e?.auth) { const t = drop(); if (e.weak) bye(t); E = null; closeM(); return login(e.weak ? WEAK : 'หมดเวลาเข้าใช้ เข้าสู่ระบบใหม่อีกครั้งนะ', e.weak); } const k = Object.keys(ERR).find(x => String(e?.message).includes(x)); toast(k ? ERR[k] : 'ทำรายการไม่สำเร็จ ลองใหม่อีกครั้ง', true); console.warn(e); };
  const openM = (html, wide) => { modal.innerHTML = `<div class="mbox ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; modal.querySelector('input, select, textarea, button')?.focus({ preventScroll: true }); };
  const closeM = () => { modal.hidden = true; modal.innerHTML = ''; };
  const ask = (html, ok = 'ตกลง', danger) => new Promise(res => { openM(`<p>${html}</p><div class="row end"><button class="btn ghost" id="mno">ยกเลิก</button><button class="btn ${danger ? 'danger' : ''}" id="myes">${esc(ok)}</button></div>`); $('#mno').onclick = () => { closeM(); res(false); }; $('#myes').onclick = () => { closeM(); res(true); }; $('#mno').focus(); });

  /* ---------- เข้าสู่ระบบ ---------- */
  function login(note = '', lib = false) {
    D = null;
    main.innerHTML = `<form class="card login" id="lf"><h1>หลังบ้าน ครัวราเมง Chiho</h1><p class="sub">ใช้บัญชีแอดมินเดียวกับห้องสมุด Chiho</p>
      <label>ชื่อผู้ใช้<input id="lu" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
      <label>รหัสผ่าน<input id="lp" type="password" autocomplete="current-password" required></label>
      <p id="lm" class="msg" role="alert">${esc(note)}${lib && CFG.library ? ` <a href="${esc(CFG.library)}" target="_blank" rel="noopener">เปิดห้องสมุด</a>` : ''}</p><button class="btn" id="lb">เข้าสู่ระบบ</button>
      <p class="sub"><a href="index.html">กลับไปหน้าเกม</a></p></form>`;
    $('#lf').onsubmit = async ev => {
      ev.preventDefault(); const b = $('#lb'), m = $('#lm'); b.disabled = true; m.textContent = 'กำลังตรวจสอบ…';
      try {
        const j = await HQ.rpc('chiho_login', { p_user: $('#lu').value, p_pw: $('#lp').value });
        if (!j?.ok || !HQ.UUID.test(j.token || '')) m.textContent = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูก';
        else if (j.role !== 'admin') { HQ.rpc('chiho_logout', { p_token: j.token }).catch(() => {}); m.textContent = 'บัญชีนี้ไม่ใช่แอดมิน เข้าหลังบ้านไม่ได้'; }
        else { HQ.setToken(j.token); return start(); }
      } catch { m.textContent = 'ต่อระบบไม่ได้ เช็กเน็ตแล้วลองใหม่'; }
      b.disabled = false;
    };
    $('#lu').focus();
  }
  async function start() {
    main.innerHTML = '<p class="load">กำลังโหลดข้อมูล…</p>';
    try { await refresh(); }
    catch (e) {
      if (e.weak) { bye(drop()); return login(WEAK, true); }
      if (e.auth || /admin_only/.test(e.message)) { HQ.setToken(null); return login(e.auth ? '' : 'บัญชีนี้ไม่ใช่แอดมิน เข้าหลังบ้านไม่ได้'); }
      main.innerHTML = '<div class="card"><p>ต่อระบบไม่ได้ เช็กเน็ตแล้วลองใหม่</p><div><button class="btn" id="rl">ลองใหม่</button></div></div>'; $('#rl').onclick = () => location.reload(); return;
    }
    shell();
  }
  /* ดึงข้อมูลหลังบ้าน ถ้ารายการไฟล์ชุดเนื้อหาในระบบเปลี่ยน (หรือเปิดหน้าครั้งแรก) จะโหลดเนื้อไฟล์มาตรวจลายนิ้วมือใหม่ด้วย */
  let filesSig = null;
  const refresh = async () => {
    D = await rpc('chiho_game_admin');
    const sig = JSON.stringify(D.files.filter(f => HQ.PACK.includes(f.path)).map(f => [f.path, f.size, f.updated_at]));
    if (sig !== filesSig) { await loadPack(); filesSig = sig; }
    if (B) applyAll();
  };
  /* โหลดชุดเนื้อหา (สูตร ภาพวาด บทเรียน) ครั้งเดียว ตรวจลายนิ้วมือครบทุกไฟล์ก่อนค่อยรัน */
  async function loadPack() {
    pinOk = {};
    try {
      HQ.content = await rpc('chiho_game_content'); const f = HQ.content.files || {};
      for (const k of HQ.PACK) pinOk[k] = typeof f[k] === 'string' ? CFG.pack?.[k] === await HQ.sha(f[k]) : null;
      for (const k of HQ.PACK) { if (pinOk[k] === null) throw new Error('missing:' + k); if (!pinOk[k]) throw new Error('pin:' + k); }
      if (!B) {
        await HQ.load(['data.js', 'sprites.js', 'anim.js', 'apps.js', 'brand.js'].filter(x => !loaded.has(x)), x => loaded.add(x));
        $('#defs').innerHTML = DEFS;
        B = { ING: clone(ING), DISH: clone(DISH), PRICE: clone(PRICE), ORDER: [...ORDER], APPS: [...APPS] };
        try { brandTotal = BRANDUI({ $: () => null, app: null, save: { brand: {} }, store() {}, sfx: {}, toast() {}, top: () => '', mix: a => a, runQuiz() {}, still: () => true, CHEFF: () => '', reset() {} }).total || 0; } catch { brandTotal = 0; }
      }
      pack = { ok: true, why: '' };
    } catch (e) { if (e?.auth) throw e; console.warn(e); pack = { ok: false, why: /^missing:/.test(e?.message) ? 'ยังไม่มีชุดเนื้อหาเกมในระบบ' : /^pin:/.test(e?.message) ? 'ชุดเนื้อหาในระบบไม่ตรงกับรุ่นที่ระบุใน config.js ต้องอัปโหลดใหม่' : 'โหลดชุดเนื้อหาเกมไม่สำเร็จ เช็กเน็ตแล้วโหลดหน้านี้ใหม่' }; }
  }
  /* ตั้งข้อมูลเกมในหน้านี้ให้เท่ากับที่พนักงานเห็น: ค่าตั้งต้น + สิ่งที่แก้จากหลังบ้าน */
  function applyAll() {
    const fill = (o, src) => { for (const k of Object.keys(o)) delete o[k]; Object.assign(o, clone(src)); };
    fill(ING, B.ING); fill(DISH, B.DISH); fill(PRICE, B.PRICE); ORDER.splice(0, ORDER.length, ...B.ORDER); APPS.splice(0, APPS.length, ...B.APPS);
    HQ.menus = {}; HQ.content = { ...(HQ.content || {}), menus: D.menus, ings: D.ings }; HQ.overrides();
  }
  const TABS = [['staff', 'พนักงาน'], ['score', 'คะแนน'], ['menu', 'เมนูในเกม'], ['set', 'ตั้งค่า']];
  function shell() {
    main.innerHTML = `<header class="top"><h1>หลังบ้าน ครัวราเมง Chiho</h1><nav class="tabs" role="tablist" aria-label="ส่วนของหลังบ้าน">${TABS.map(t => `<button role="tab" data-tab="${t[0]}">${t[1]}</button>`).join('')}</nav><span class="grow"></span><a class="btn ghost sm" href="index.html">เปิดเกม</a><button class="btn ghost sm" id="out">ออกจากระบบ</button></header><div id="view"></div>`;
    $('#out').onclick = async () => { try { await HQ.rpc('chiho_logout', { p_token: HQ.token() }); } catch {} HQ.setToken(null); login(); };
    show(tab);
  }
  const VIEW = { staff: staffView, score: scoreView, menu: menuView, set: setView };
  const redraw = () => VIEW[tab]();
  function show(t) { tab = t; $$('.tabs button').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); redraw(); scrollTo(0, 0); sync(); }
  /* ดึงข้อมูลล่าสุดเมื่อสลับแท็บหรือกลับมาที่หน้านี้ วาดใหม่เฉพาะเมื่อข้อมูลเปลี่ยน และไม่วาดทับตอนกำลังพิมพ์หรือดูตัวอย่างนำเข้า */
  let syncing = false;
  async function sync() {
    if (syncing || !D || !$('#view')) return; syncing = true; const was = JSON.stringify(D);
    try { await refresh(); const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || ''); if (JSON.stringify(D) !== was && modal.hidden && !typing && !$('#imp')?.children.length) redraw(); }
    catch (e) { if (e?.auth) fail(e); else console.warn(e); }
    syncing = false;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && modal.hidden) sync(); });

  /* ---------- พนักงาน ---------- */
  let sq = '', sbr = '', sall = false;
  function staffView() {
    const act = D.staff.filter(s => s.active).length, brs = [...new Set(D.staff.map(s => s.branch).filter(Boolean))].sort();
    $('#view').innerHTML = `
    <section class="card"><h2>นำเข้ารายชื่อจากไฟล์ Staff Active</h2>
      <p class="sub">เลือกไฟล์ Staff Active ของ Chiho (.xlsx หรือ .csv) ไฟล์ถูกอ่านในเครื่องนี้เท่านั้น ระบบเก็บแค่รหัสพนักงาน ชื่อ ตำแหน่ง สาขา ระดับ ประเภทงาน และวันเริ่มงาน ไม่เก็บเลขบัตรประชาชน วันเกิด หรืออีเมล</p>
      <div><label class="file"><input type="file" id="sf" accept=".xlsx,.csv"><span class="btn">เลือกไฟล์ Staff Active</span></label></div><div id="imp"></div></section>
    <section class="card"><div class="row"><h2>พนักงาน ${D.staff.length} คน <small>ใช้งานอยู่ ${act} คน</small></h2><span class="grow"></span>
      <input id="sq" type="search" placeholder="ค้นรหัสหรือชื่อ" value="${esc(sq)}" aria-label="ค้นรหัสหรือชื่อ">
      <select id="sbr" aria-label="สาขา"><option value="">ทุกสาขา</option>${brs.map(b => `<option ${b === sbr ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>
      <label class="chk"><input type="checkbox" id="sall" ${sall ? 'checked' : ''}>แสดงคนที่ปิดบัญชี</label></div>
      <div id="stbl"></div>
      <details class="add"><summary>เพิ่มทีละคน (เช่น น้องใหม่ที่ยังไม่อยู่ในไฟล์)</summary><form id="addf" class="grid">
        <label>รหัสพนักงาน<input name="id" inputmode="numeric" maxlength="12" required></label><label>ชื่อ-สกุล (ไทย)<input name="name_th" maxlength="120"></label><label>ชื่อ-สกุล (อังกฤษ)<input name="name_en" maxlength="120"></label>
        <label>ตำแหน่ง<input name="position" maxlength="80"></label><label>สาขา<input name="branch" maxlength="80" list="brl"></label><datalist id="brl">${brs.map(b => `<option value="${esc(b)}">`).join('')}</datalist>
        <div><button class="btn">เพิ่ม</button></div></form></details></section>`;
    $('#sf').onchange = e => e.target.files[0] && readStaff(e.target.files[0]);
    $('#sq').oninput = e => { sq = e.target.value; staffRows(); }; $('#sbr').onchange = e => { sbr = e.target.value; staffRows(); }; $('#sall').onchange = e => { sall = e.target.checked; staffRows(); };
    $('#addf').onsubmit = async ev => {
      ev.preventDefault(); const s = Object.fromEntries(new FormData(ev.target)), id = String(s.id).replace(/\D/g, '').padStart(8, '0');
      if (!/[1-9]/.test(id)) return toast('ใส่รหัสพนักงานเป็นตัวเลข', true); if (D.staff.some(x => x.id === id)) return toast('รหัสนี้มีอยู่แล้ว', true);
      const br = D.staff.find(x => x.branch === s.branch);
      try { await rpc('chiho_game_staff_save', { p_s: { ...s, id, branch_code: br?.branch_code || '', active: true } }); await refresh(); toast('เพิ่มแล้ว'); staffView(); } catch (e) { fail(e); }
    };
    staffRows();
  }
  function staffRows() {
    const q = sq.trim().toLowerCase(), list = D.staff.filter(s => (sall || s.active) && (!sbr || s.branch === sbr) && (!q || `${s.id} ${s.name_th} ${s.name_en}`.toLowerCase().includes(q)));
    $('#stbl').innerHTML = list.length ? `<div class="tw"><table><thead><tr><th scope="col">รหัส</th><th scope="col">ชื่อ</th><th scope="col">ตำแหน่ง</th><th scope="col">สาขา</th><th scope="col">ระดับ</th><th scope="col">เข้าเกมล่าสุด</th><th scope="col"><span class="sr">จัดการ</span></th></tr></thead><tbody>${list.map(s => `<tr class="${s.active ? '' : 'off'}"><td>${esc(s.id)}</td><td class="nm">${esc(s.name_th || s.name_en)}${s.name_th && s.name_en ? `<small>${esc(s.name_en)}</small>` : ''}</td><td>${esc(s.position)}<small>${esc(s.time_type)}</small></td><td>${esc(s.branch)}<small>${esc(s.branch_code)}</small></td><td>${esc(s.level)}</td><td class="nw">${s.active ? dt(s.last_login, 1) : '<span class="chip bad">ปิดบัญชี</span>'}</td><td class="acts"><button class="btn sm ghost" data-act="${s.active ? 'off' : 'on'}" data-id="${esc(s.id)}">${s.active ? 'ปิดบัญชี' : 'เปิดบัญชี'}</button> <button class="btn sm ghost" data-act="delete" data-id="${esc(s.id)}">ลบ</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="sub">${D.staff.length ? 'ไม่พบคนที่ตรงกับที่ค้น' : 'ยังไม่มีรายชื่อ เลือกไฟล์ Staff Active ด้านบนเพื่อนำเข้า'}</p>`;
  }
  async function staffAct(act, id) {
    const s = D.staff.find(x => x.id === id); if (!s) return; const nm = esc(s.name_th || s.name_en || id);
    if (act === 'delete' && !await ask(`ลบ <b>${nm}</b> (${esc(id)}) ออกจากระบบ พร้อมคะแนนทั้งหมดของคนนี้ ลบแล้วกู้คืนไม่ได้`, 'ลบ', 1)) return;
    if (act === 'off' && !await ask(`ปิดบัญชี <b>${nm}</b> คนนี้จะเข้าเกมไม่ได้จนกว่าจะเปิดบัญชีอีกครั้ง คะแนนยังอยู่ครบ`, 'ปิดบัญชี')) return;
    try { await rpc('chiho_game_staff_set', { p_id: id, p_action: act }); await refresh(); toast(act === 'delete' ? 'ลบแล้ว' : act === 'off' ? 'ปิดบัญชีแล้ว' : 'เปิดบัญชีแล้ว'); staffView(); } catch (e) { fail(e); }
  }
  const READERR = { not_xlsx: 'ไฟล์นี้ไม่ใช่ไฟล์ Excel (.xlsx) ถ้าเป็น .xls ให้เปิดแล้วบันทึกเป็น .xlsx ก่อน', too_big: 'ไฟล์ใหญ่เกินไป ลองบันทึกเฉพาะชีตของ Chiho เป็นไฟล์ใหม่', old_browser: 'เบราว์เซอร์นี้อ่านไฟล์ Excel ไม่ได้ ลองใช้ Chrome รุ่นใหม่ หรือบันทึกไฟล์เป็น .csv', no_header: 'ไม่พบหัวตารางที่มีคอลัมน์ Employee ID ตรวจว่าเป็นไฟล์ Staff Active', no_rows: 'ไม่พบรายชื่อในไฟล์นี้' };
  async function readStaff(f) {
    const box = $('#imp'); box.innerHTML = '<p class="load">กำลังอ่านไฟล์…</p>';
    try {
      const buf = await f.arrayBuffer(), st = XL.staff(); let sheet = '';
      if (/\.csv$/i.test(f.name)) XL.csv(new Uint8Array(buf)).every((r, i) => st.push(r, i) !== false);
      else {
        const wb = await XL.open(buf); let sh = wb.sheets.length === 1 ? wb.sheets[0] : wb.sheets.find(s => /chiho/i.test(s.name));
        if (!sh) sh = await pickSheet(wb.sheets); if (!sh) { box.innerHTML = ''; $('#sf').value = ''; return; }
        sheet = sh.name; await wb.read(sh.path, (r, i) => st.push(r, i), st.opt);
      }
      if (!st.found) throw new Error('no_header'); if (!st.list.length) throw new Error('no_rows');
      preview(st.list, st.skipped, f.name, sheet);
    } catch (e) { console.warn(e); box.innerHTML = `<p class="msg">${esc(READERR[e.message] || 'อ่านไฟล์นี้ไม่ได้ ลองบันทึกเป็น .xlsx หรือ .csv แล้วเลือกใหม่')}</p>`; }
    if ($('#sf')) $('#sf').value = '';
  }
  const pickSheet = sheets => new Promise(res => {
    openM(`<h2>ไฟล์นี้มีหลายชีต เลือกชีตของ Chiho</h2><label>ชีต<select id="psh">${sheets.map((s, i) => `<option value="${i}">${esc(s.name)}</option>`).join('')}</select></label><div class="row end"><button class="btn ghost" id="pno">ยกเลิก</button><button class="btn" id="pok">ใช้ชีตนี้</button></div>`);
    $('#pno').onclick = () => { closeM(); res(null); }; $('#pok').onclick = () => { const s = sheets[+$('#psh').value]; closeM(); res(s); };
  });
  function preview(list, skipped, fname, sheet) {
    const cur = new Map(D.staff.map(s => [s.id, s])), F = ['name_en', 'name_th', 'position', 'branch_code', 'branch', 'level', 'time_type', 'hire_date'];
    const rows = list.map(r => { const c = cur.get(r.emp_id); return { r, st: !c ? 'new' : !c.active || F.some(k => (c[k] ?? '') !== (r[k] ?? '')) ? 'upd' : 'same' }; }).sort((a, b) => 'newupdsame'.indexOf(a.st) - 'newupdsame'.indexOf(b.st));
    const ids = new Set(list.map(r => r.emp_id)), act = D.staff.filter(s => s.active), gone = act.filter(s => !ids.has(s.id)), n = k => rows.filter(x => x.st === k).length;
    const LAB = { new: 'คนใหม่', upd: 'ข้อมูลเปลี่ยน', same: 'เหมือนเดิม' }, notes = [skipped.left && `ข้าม ${skipped.left} คนที่สถานะไม่ใช่ Active`, skipped.dup && `รหัสซ้ำ ${skipped.dup} แถว ใช้แถวล่างสุด`, skipped.noid && `ข้าม ${skipped.noid} แถวที่ไม่มีรหัสพนักงาน`].filter(Boolean);
    $('#imp').innerHTML = `<div class="prev"><p><b>${esc(fname)}</b>${sheet ? ' · ชีต ' + esc(sheet) : ''} · พบ ${list.length} คน</p>
      <p class="chips"><span class="chip new">คนใหม่ ${n('new')}</span><span class="chip upd">ข้อมูลเปลี่ยน ${n('upd')}</span><span class="chip">เหมือนเดิม ${n('same')}</span><span class="chip gone">ไม่อยู่ในไฟล์ ${gone.length}</span></p>
      ${notes.length ? `<p class="sub">${notes.join(' · ')}</p>` : ''}
      ${act.length && gone.length > act.length / 2 ? `<p class="msg">ไฟล์นี้ไม่มีชื่อพนักงานที่ใช้งานอยู่ ${gone.length} จาก ${act.length} คน ตรวจให้แน่ใจว่าเป็นไฟล์ของ Chiho</p>` : ''}
      <div class="tw" style="max-height:44vh"><table><thead><tr><th scope="col">สถานะ</th><th scope="col">รหัส</th><th scope="col">ชื่อ</th><th scope="col">ตำแหน่ง</th><th scope="col">สาขา</th><th scope="col">ระดับ</th><th scope="col">เริ่มงาน</th></tr></thead><tbody>${rows.map(({ r, st }) => `<tr><td><span class="chip ${st === 'same' ? '' : st}">${LAB[st]}</span></td><td>${esc(r.emp_id)}</td><td>${esc(r.name_th || r.name_en)}${r.name_th ? `<small>${esc(r.name_en)}</small>` : ''}</td><td>${esc(r.position)}<small>${esc(r.time_type)}</small></td><td>${esc(r.branch)}<small>${esc(r.branch_code)}</small></td><td>${esc(r.level)}</td><td>${r.hire_date ? dt(r.hire_date) : '-'}</td></tr>`).join('')}</tbody></table></div>
      ${gone.length ? `<label class="chk"><input type="checkbox" id="deact">ปิดบัญชี ${gone.length} คนที่ไม่อยู่ในไฟล์นี้ (${esc(gone.slice(0, 4).map(s => s.name_th || s.name_en || s.id).join(', '))}${gone.length > 4 ? ' …' : ''})</label>` : ''}
      <div class="row"><button class="btn" id="doimp">นำเข้า ${list.length} คน</button><button class="btn ghost" id="noimp">ยกเลิก</button></div></div>`;
    $('#noimp').onclick = () => { $('#imp').innerHTML = ''; };
    $('#doimp').onclick = async () => {
      const off = !!$('#deact')?.checked; if (off && !await ask(`นำเข้า ${list.length} คน และปิดบัญชี ${gone.length} คนที่ไม่อยู่ในไฟล์ คนที่ถูกปิดจะเข้าเกมไม่ได้ (คะแนนยังอยู่ เปิดบัญชีคืนได้)`, 'นำเข้าและปิดบัญชี')) return;
      $('#doimp').disabled = true;
      try { const r = await rpc('chiho_game_staff_import', { p_rows: list, p_deactivate: off }); await refresh(); staffView(); toast(`นำเข้าแล้ว เพิ่ม ${r.added} คน อัปเดต ${r.updated} คน${r.deactivated ? ` ปิดบัญชี ${r.deactivated} คน` : ''}`); } catch (e) { fail(e); if ($('#doimp')) $('#doimp').disabled = false; }
    };
  }

  /* ---------- คะแนน ---------- */
  let ck = 'name', cd = 1, cbr = '';
  const stars3 = (st, l) => l.reduce((n, k) => n + Math.min(3, +st?.[k] || 0), 0);
  function scoreData() {
    const L = pack.ok ? { r: ORDER.filter(k => DISH[k]), a: APPS.filter(k => DISH[k]) } : { r: [], a: [] }, by = {};
    for (const p of D.plays) (by[p.emp_id] ||= []).push(p);
    const rows = D.staff.filter(s => s.active).map(s => { const g = s.progress || {}, pl = by[s.id] || []; return { s, name: s.name_th || s.name_en || s.id, branch: s.branch, brand: Object.values(g.brand || {}).filter(Boolean).length, ramen: stars3(g.stars, L.r), apps: stars3(g.stars, L.a), best: +g.best || 0, quiz: +g.quiz || 0, n: pl.reduce((a, p) => a + p.n, 0), last: pl.reduce((a, p) => later(a, p.last), '') || (s.progress ? s.progress_at : '') || '', pl }; });
    return { L, rows };
  }
  const bar = (v, max) => max ? `<span class="bar" aria-hidden="true"><i style="width:${Math.round(v / max * 100)}%"></i></span>${v}/${max}` : String(v);
  function scoreView() {
    const { L, rows } = scoreData(), brs = [...new Set(rows.map(r => r.branch).filter(Boolean))].sort(), list = rows.filter(r => !cbr || r.branch === cbr);
    list.sort((a, b) => (typeof a[ck] === 'string' ? String(a[ck]).localeCompare(String(b[ck]), 'th') : a[ck] - b[ck]) * cd);
    const played = list.filter(r => r.n || r.s.progress).length, mr = L.r.length * 3, ma = L.a.length * 3, tot = mr + ma;
    const avg = list.length && tot ? Math.round(list.reduce((a, r) => a + r.ramen + r.apps, 0) / list.length / tot * 100) : 0;
    const th = (k, t, num) => `<th scope="col" class="${num ? 'num' : ''}" aria-sort="${ck === k ? (cd > 0 ? 'ascending' : 'descending') : 'none'}"><button data-sort="${k}">${t}${ck === k ? (cd > 0 ? ' ▲' : ' ▼') : ''}</button></th>`;
    const ds = [...L.r, ...L.a].map(k => { const bests = list.map(r => r.pl.find(p => p.dish === k && p.mode === 'train' && !p.hints)?.best).filter(x => x != null); return { k, tried: list.filter(r => r.pl.some(p => p.dish === k && p.mode === 'train')).length, avg: bests.length ? Math.round(bests.reduce((a, b) => a + b, 0) / bests.length) : null, s3: list.filter(r => (+r.s.progress?.stars?.[k] || 0) >= 3).length }; });
    $('#view').innerHTML = `
    <section class="card"><div class="row"><h2>คะแนนของพนักงาน</h2><span class="grow"></span><select id="cbr" aria-label="สาขา"><option value="">ทุกสาขา</option>${brs.map(b => `<option ${b === cbr ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select><button class="btn ghost" id="csv">ดาวน์โหลด CSV</button></div>
      ${pack.ok ? '' : `<p class="msg">${esc(pack.why)} จึงยังนับดาวแยกเมนูไม่ได้ (อัปโหลดได้ที่แท็บตั้งค่า)</p>`}
      <div class="stats"><div class="stat"><b>${list.length}</b><span>คนที่ใช้งานอยู่</span></div><div class="stat"><b>${played}</b><span>เคยเข้าเล่นแล้ว</span></div><div class="stat"><b>${brandTotal ? list.filter(r => r.brand >= brandTotal).length : '-'}</b><span>ผ่านบทแบรนด์ครบ</span></div><div class="stat"><b>${avg}%</b><span>ดาวเฉลี่ยทั้งร้าน</span></div></div>
      <p class="sub">ดาวมาจากโหมดฝึก (3 ดาว = ทำถูกหมดโดยไม่ใช้คำใบ้) คะแนนเก็บจากเครื่องผู้เล่น ใช้ดูความคืบหน้าการฝึก ไม่เหมาะใช้แทนการสอบ กดที่ชื่อเพื่อดูรายเมนู</p>
      ${list.length ? `<div class="tw"><table><thead><tr>${th('name', 'ชื่อ')}${th('branch', 'สาขา')}${th('brand', 'บทแบรนด์', 1)}${th('ramen', 'ราเมงและข้าว', 1)}${th('apps', 'ของทานเล่น', 1)}${th('best', 'เปิดร้าน', 1)}${th('quiz', 'ทายไว', 1)}${th('n', 'เล่นกี่ครั้ง', 1)}${th('last', 'เล่นล่าสุด')}</tr></thead><tbody>${list.map(r => `<tr class="click" data-who="${esc(r.s.id)}" tabindex="0"><td class="nw">${esc(r.name)}<small>${esc(r.s.position)}</small></td><td class="nw">${esc(r.branch)}</td><td class="num nw">${bar(r.brand, brandTotal)}</td><td class="num nw">${bar(r.ramen, mr)}</td><td class="num nw">${bar(r.apps, ma)}</td><td class="num">${r.best ? r.best + '/500' : '-'}</td><td class="num">${r.quiz ? r.quiz + '/10' : '-'}</td><td class="num">${r.n || '-'}</td><td class="nw">${dt(r.last)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="sub">ยังไม่มีพนักงานในระบบ ไปที่แท็บพนักงานเพื่อนำเข้ารายชื่อก่อน</p>'}</section>
    ${ds.length && list.length ? `<section class="card"><h2>คะแนนรายเมนู</h2><p class="sub">เมนูที่คะแนนเฉลี่ยต่ำหรือคนได้ 3 ดาวน้อย คือเมนูที่ควรทบทวนกับทีม</p><div class="tw"><table><thead><tr><th scope="col">เมนู</th><th scope="col" class="num">คนที่ฝึกแล้ว</th><th scope="col" class="num">คะแนนเฉลี่ย (ทำเอง)</th><th scope="col" class="num">คนที่ได้ 3 ดาว</th></tr></thead><tbody>${ds.map(x => `<tr><td>${esc(DISH[x.k].th)}</td><td class="num">${x.tried}/${list.length}</td><td class="num">${x.avg ?? '-'}</td><td class="num">${x.s3}/${list.length}</td></tr>`).join('')}</tbody></table></div></section>` : ''}`;
    $('#cbr').onchange = e => { cbr = e.target.value; scoreView(); }; $('#csv').onclick = csvOut;
  }
  function whoCard(id) {
    const { L, rows } = scoreData(), r = rows.find(x => x.s.id === id); if (!r) return; const g = r.s.progress || {};
    const line = k => { const pl = r.pl.filter(p => p.dish === k && p.mode === 'train'), own = pl.find(p => !p.hints), n = pl.reduce((a, p) => a + p.n, 0); return `<tr><td>${esc(DISH[k].th)}</td><td class="num">${Math.min(3, +g.stars?.[k] || 0)}/3</td><td class="num">${own ? own.best : '-'}</td><td class="num">${n || '-'}</td><td>${dt(pl.reduce((a, p) => later(a, p.last), ''))}</td></tr>`; };
    const shop = r.pl.filter(p => p.mode === 'shopsum').reduce((a, p) => a + p.n, 0);
    const bt = r.pl.filter(p => p.mode === 'brand'), btn = bt.reduce((a, p) => a + p.n, 0), btb = bt.reduce((a, p) => Math.max(a, +p.best || 0), 0);
    openM(`<h2>${esc(r.name)} <small>${esc(r.s.id)} · ${esc(r.s.branch)} · ${esc(r.s.position)}</small></h2>
      <p class="chips"><span class="chip">บทแบรนด์ ${r.brand}${brandTotal ? '/' + brandTotal : ''}</span><span class="chip">เปิดร้านสูงสุด ${r.best || '-'}${shop ? ` (เล่น ${shop} รอบ)` : ''}</span><span class="chip">ข้อสอบแบรนด์สูงสุด ${btn ? `${btb}/10 (เล่น ${btn} รอบ)` : '-'}</span><span class="chip">ทายไวสูงสุด ${r.quiz || '-'}</span><span class="chip">เข้าเกมล่าสุด ${dt(r.s.last_login, 1)}</span></p>
      ${L.r.length + L.a.length ? `<div class="tw"><table><thead><tr><th scope="col">เมนู</th><th scope="col" class="num">ดาว</th><th scope="col" class="num">คะแนนสูงสุด (ทำเอง)</th><th scope="col" class="num">ฝึกกี่ครั้ง</th><th scope="col">ล่าสุด</th></tr></thead><tbody>${[...L.r, ...L.a].map(line).join('')}</tbody></table></div>` : ''}
      <div class="row end"><button class="btn" data-x>ปิด</button></div>`, 1);
  }
  function csvOut() {
    const { L, rows } = scoreData(), ids = [...L.r, ...L.a], q = (v, id) => { let s = String(v ?? ''); if (id && /^\d+$/.test(s)) return `="${s}"`; if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const head = ['รหัสพนักงาน', 'ชื่อ', 'ชื่ออังกฤษ', 'สาขา', 'ตำแหน่ง', 'บทแบรนด์ที่ผ่าน', 'ดาวราเมงและข้าว', 'ดาวของทานเล่น', 'เปิดร้านสูงสุด (เต็ม 500)', 'ทายไวสูงสุด (เต็ม 10)', 'จำนวนครั้งที่เล่น', 'เล่นล่าสุด', ...ids.map(k => 'ดาว ' + DISH[k].th)];
    const lines = [head.map(h => q(h)), ...rows.filter(r => !cbr || r.branch === cbr).map(r => [q(r.s.id, 1), ...[r.s.name_th, r.s.name_en, r.s.branch, r.s.position, r.brand, r.ramen, r.apps, r.best, r.quiz, r.n, r.last ? new Date(r.last).toISOString().slice(0, 10) : '', ...ids.map(k => Math.min(3, +r.s.progress?.stars?.[k] || 0))].map(v => q(v))])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + lines.map(l => l.join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `chiho-game-scores-${new Date().toISOString().slice(0, 10)}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  /* ---------- เมนูในเกม: ผูกกับคู่มือในห้องสมุด ---------- */
  const libOf = id => D.library.find(l => l.id === id), menuOf = id => D.menus.find(m => m.id === id);
  function status(m) {
    const l = m?.library_id && libOf(m.library_id); if (!l) return ['', 'ยังไม่ผูกกับคู่มือ'];
    if (new Date(l.updated_at) > new Date(m.checked_at)) return ['warn', `คู่มืออัปเดต ${dt(l.updated_at)} ยังไม่ได้ตรวจสูตร`];
    return ['ok', m.checked_by ? `ตรวจแล้ว ${dt(m.checked_at)} โดย ${m.checked_by}` : `คู่มือไม่เปลี่ยนตั้งแต่ผูก ${dt(m.checked_at)}`];
  }
  const saveMenu = async (id, patch) => { const m = menuOf(id) || { library_id: '', enabled: true }; await rpc('chiho_game_menu_save', { p_m: { id, library_id: m.library_id || '', enabled: m.enabled, ...patch } }); await refresh(); };
  function menuView() {
    if (!pack.ok) { $('#view').innerHTML = `<section class="card"><h2>เมนูในเกม</h2><p class="msg">${esc(pack.why)}</p><p class="sub">ไปที่แท็บตั้งค่าเพื่ออัปโหลดชุดเนื้อหาเกมก่อน แล้วรายชื่อเมนูจะขึ้นที่นี่</p></section>`; return; }
    const ids = [...new Set([...B.ORDER, ...B.APPS, ...D.menus.map(m => m.id).filter(k => DISH[k])])], orphan = D.menus.filter(m => !DISH[m.id]);
    const used = new Set(D.menus.map(m => m.library_id).filter(Boolean)), free = D.library.filter(l => !used.has(l.id)), warn = ids.filter(k => status(menuOf(k))[0] === 'warn').length;
    const opt = cur => `<option value="">ยังไม่ผูก</option>${D.library.map(l => `<option value="${esc(l.id)}" ${l.id === cur ? 'selected' : ''}>${esc(l.name_th || l.name_en || l.id)}</option>`).join('')}`;
    $('#view').innerHTML = `
    <section class="card"><div class="row"><h2>เมนูในเกม ${ids.length} เมนู</h2><span class="grow"></span><span class="chip ${D.library_open ? 'ok' : 'warn'}">ห้องสมุดตอนนี้ ${D.library_open ? 'เปิดอยู่' : 'ปิดอยู่'}</span>${CFG.library ? `<a class="btn ghost sm" href="${esc(CFG.library)}" target="_blank" rel="noopener">เปิดห้องสมุด</a>` : ''}</div>
      <p class="sub">แต่ละเมนูผูกกับคู่มือ 1 เล่มในห้องสมุด Chiho พนักงานกดเปิดคู่มือเล่มนั้นได้จากในเกม (เฉพาะช่วงที่ห้องสมุดเปิด) เมื่อคู่มือในห้องสมุดถูกแก้ จะมีป้ายเตือนขึ้นที่เมนูนั้น ให้เปิดแก้สูตรในเกมให้ตรง แล้วกดยืนยัน</p>
      ${warn ? `<p><span class="chip warn">มี ${warn} เมนูที่คู่มืออัปเดตแล้วยังไม่ได้ตรวจสูตร</span></p>` : ''}
      <div class="tw"><table><thead><tr><th scope="col">เมนูในเกม</th><th scope="col">คู่มือในห้องสมุด</th><th scope="col">สถานะคู่มือ</th><th scope="col">ในเกม</th><th scope="col"><span class="sr">จัดการ</span></th></tr></thead><tbody>${ids.map(k => { const m = menuOf(k) || { id: k, enabled: true }, [c, tx] = status(m), d = DISH[k]; return `<tr class="${m.enabled ? '' : 'off'}"><td class="nm"><b>${esc(d.th)}</b><small>${d.app ? 'ของทานเล่น / เครื่องดื่ม' : 'ราเมง / ข้าว'}${B.DISH[k] ? '' : ' · เพิ่มเอง'}${m.data && B.DISH[k] ? ' · แก้สูตรแล้ว' : ''}</small></td><td><select data-lib="${esc(k)}" aria-label="คู่มือของ ${esc(d.th)}">${opt(m.library_id)}</select></td><td><span class="chip wrap ${c}">${esc(tx)}</span></td><td><label class="chk"><input type="checkbox" data-en="${esc(k)}" ${m.enabled ? 'checked' : ''}>เปิดให้เล่น</label></td><td class="acts"><button class="btn sm ghost" data-edit="${esc(k)}">แก้สูตร</button>${c === 'warn' ? ` <button class="btn sm" data-ok="${esc(k)}">ยืนยันว่าตรงแล้ว</button>` : ''}</td></tr>`; }).join('')}${orphan.map(m => `<tr class="off"><td><code>${esc(m.id)}</code><small>ข้อมูลสูตรไม่ครบ ไม่ขึ้นในเกม</small></td><td></td><td></td><td></td><td class="acts"><button class="btn sm ghost" data-delmenu="${esc(m.id)}">ลบ</button></td></tr>`).join('')}</tbody></table></div></section>
    <section class="card"><h2>เล่มในห้องสมุดที่ยังไม่ผูกกับเมนูในเกม <small>${free.length} เล่ม</small></h2>
      <p class="sub">ถ้าเป็นเมนูราเมงหรือข้าวที่เพิ่มใหม่ กดสร้างเมนูในเกมจากเล่มนั้น แล้วเลือกเมนูเดิมที่ใกล้เคียงเป็นต้นแบบ เล่มเตรียมของหรือเล่มอ้างอิงปล่อยไว้ได้</p>
      ${free.length ? `<div class="tw"><table><thead><tr><th scope="col">เล่ม</th><th scope="col" class="num">หน้า</th><th scope="col">แก้ล่าสุด</th><th scope="col"><span class="sr">จัดการ</span></th></tr></thead><tbody>${free.map(l => `<tr><td>${esc(l.name_th || l.name_en)}<small>${esc(l.name_th ? l.name_en : '')} <code>${esc(l.id)}</code></small></td><td class="num">${+l.pages || 0}</td><td>${dt(l.updated_at)}</td><td class="acts"><button class="btn sm ghost" data-new="${esc(l.id)}">สร้างเมนูในเกม</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="sub">ทุกเล่มผูกกับเมนูในเกมแล้ว</p>'}</section>`;
  }
  function newMenu(libId) {
    const l = libOf(libId); if (!l) return;
    let id = libId.replace(/^(ramen|rice|app|drink|prep|addon)-/, '').split('-').map((w, i) => i && w ? w[0].toUpperCase() + w.slice(1) : w).join('').replace(/[^A-Za-z0-9]/g, '') || 'menu';
    if (!/^[A-Za-z]/.test(id)) id = 'm' + id; id = id.slice(0, 30); while (DISH[id] || menuOf(id)) id += '2';
    openM(`<h2>สร้างเมนูในเกมจากเล่ม ${esc(l.name_th || l.name_en)}</h2>
      <label>รหัสเมนูในเกม (ตัวอักษรอังกฤษ ไม่เว้นวรรค)<br><input id="nid" value="${esc(id)}" maxlength="40" spellcheck="false"></label>
      <label>ใช้เมนูไหนเป็นต้นแบบ<br><select id="ntpl">${B.ORDER.map(k => `<option value="${esc(k)}">${esc(B.DISH[k].th)}</option>`).join('')}</select></label>
      <p class="sub">เมนูใหม่จะได้ภาชนะ ขั้นตอนต้ม และของจัดหน้าเหมือนต้นแบบ จากนั้นแก้ชื่อ ราคา วัตถุดิบ ปริมาณ และตำแหน่งให้ตรงกับคู่มือ เมนูจะยังไม่เปิดให้เล่นจนกว่าจะติ๊กเปิดในตาราง ทำเองได้เฉพาะเมนูราเมงและข้าวที่ใช้ภาพวัตถุดิบที่มีอยู่ ถ้าต้องมีภาพหรือขั้นตอนแบบใหม่ (เช่น ของทานเล่นตัวใหม่) ต้องให้คนเขียนโปรแกรมเพิ่มให้</p>
      <p id="nmsg" class="msg"></p><div class="row end"><button class="btn ghost" data-x>ยกเลิก</button><button class="btn" id="ngo">ต่อไป</button></div>`);
    $('#ngo').onclick = () => {
      const nid = $('#nid').value.trim(), tp = $('#ntpl').value; if (!HQ.okId(nid)) return void ($('#nmsg').textContent = 'รหัสต้องขึ้นต้นด้วยตัวอักษรอังกฤษ ใช้ได้เฉพาะ a-z 0-9 และ _');
      if (DISH[nid] || menuOf(nid)) return void ($('#nmsg').textContent = 'รหัสนี้มีอยู่แล้ว');
      const d = clone({ ...B.DISH[tp], price: B.PRICE[tp] || [] }); d.th = l.name_th || l.name_en || nid; d.full = l.name_th || ''; d.en = l.name_en || ''; delete d.pics; edit(nid, { lib: libId, d });
    };
  }

  /* ---------- แก้สูตร ---------- */
  const usedBy = id => Object.keys(DISH).filter(k => [...DISH[k].cook, ...DISH[k].top].some(t => t[0] === id));
  const ingOpts = cur => Object.keys(ING).sort((a, b) => ING[a].n.localeCompare(ING[b].n, 'th')).map(k => `<option value="${esc(k)}" ${k === cur ? 'selected' : ''}>${esc(ING[k].n)} (${esc(k)})</option>`).join('');
  const amtOpts = (id, cur) => `<option value="" ${cur == null ? 'selected' : ''}>ไม่ต้องเลือกปริมาณ</option><option value="order" ${cur === 'order' ? 'selected' : ''}>ตามที่ลูกค้าสั่ง</option>${(ING[id]?.o || []).map((o, i) => `<option value="${i}" ${cur === i ? 'selected' : ''}>${esc(o[0])}</option>`).join('')}`;
  const rowHtml = (t, i, kind, lock) => `<tr data-k="${kind}" data-i="${i}" class="${E.cur[0] === kind && E.cur[1] === i ? 'sel' : ''}"><td><select data-f="id" aria-label="วัตถุดิบ" ${lock ? 'disabled' : ''}>${ingOpts(t[0])}</select></td><td><select data-f="amt" aria-label="ปริมาณที่ถูก">${amtOpts(t[0], t[1])}</select></td>${kind === 'top' ? `<td><input data-f="x" type="number" step="0.5" min="0" max="100" value="${+t[2] || 0}" aria-label="ตำแหน่งแนวนอน"></td><td><input data-f="y" type="number" step="0.5" min="0" max="76" value="${+t[3] || 0}" aria-label="ตำแหน่งแนวตั้ง"></td>` : ''}<td class="acts">${lock ? '' : '<button data-m="up" title="เลื่อนขึ้น" aria-label="เลื่อนขึ้น">↑</button><button data-m="down" title="เลื่อนลง" aria-label="เลื่อนลง">↓</button><button data-m="del" title="ลบแถวนี้" aria-label="ลบแถวนี้">✕</button>'}</td></tr>`;
  function edit(id, fresh) {
    if (!pack.ok) return toast('ต้องอัปโหลดชุดเนื้อหาเกมก่อน ถึงจะแก้สูตรได้ (แท็บตั้งค่า)', true);
    const m = menuOf(id);
    E = { id, custom: !B.DISH[id], saved: !!m, enabled: m ? m.enabled : !fresh, lib: fresh ? fresh.lib : m?.library_id || '', hadData: !!m?.data, d: clone(fresh ? fresh.d : { ...DISH[id], price: PRICE[id] || [] }), cur: ['top', 0], pg: 1, dirty: new Set(), len0: {} };
    drawEditor();
  }
  function drawEditor() {
    const d = E.d;
    openM(`<div class="row"><h2>${E.custom ? 'เมนูที่เพิ่มเอง' : 'แก้สูตร'}: ${esc(d.th || E.id)} <small><code>${esc(E.id)}</code></small></h2><span class="grow"></span><button class="btn ghost sm" data-e="cancel">ปิดโดยไม่บันทึก</button></div>
    <div class="editor"><div class="form" style="display:grid;gap:12px">
      <fieldset><legend>ข้อมูลเมนู</legend><div class="f2">
        <label>ชื่อเมนู<input data-d="th" value="${esc(d.th || '')}" maxlength="80"></label><label>ชื่อเต็ม<input data-d="full" value="${esc(d.full || '')}" maxlength="160"></label>
        <label>ชื่ออังกฤษ<input data-d="en" value="${esc(d.en || '')}" maxlength="160"></label><label>ราคา (บาท ถ้ามีหลายขนาดคั่นด้วย ,)<input id="eprice" value="${esc((d.price || []).join(', '))}" inputmode="numeric"></label>
        <label>หมายเหตุใต้ชื่อเมนู<input data-d="note" value="${esc(d.note || '')}" maxlength="200"></label><label>การเตรียมของ<input data-d="prep" value="${esc(d.prep || '')}" maxlength="300"></label></div>
        <div class="f2"><label>Take Away / Delivery (บรรทัดละ 1 ข้อ)<textarea id="epack" rows="3" style="font-family:inherit;font-size:inherit">${esc((d.pack || []).join('\n'))}</textarea></label></div></fieldset>
      <fieldset><legend>${d.app ? 'ขั้นตอนทำ' : 'ต้มซุป'} (เรียงตามลำดับ)</legend>${d.app ? '<p class="sub">ขั้นตอนของทานเล่นผูกกับอนิเมชั่น แก้ได้เฉพาะปริมาณที่ถูก ถ้าขั้นตอนเปลี่ยนต้องให้คนเขียนโปรแกรมปรับ</p>' : ''}
        <div class="tw"><table><thead><tr><th scope="col">วัตถุดิบ / ขั้นตอน</th><th scope="col">ปริมาณที่ถูก</th><th scope="col"><span class="sr">จัดการ</span></th></tr></thead><tbody id="tcook"></tbody></table></div>${d.app ? '' : '<div><button class="btn sm ghost" data-e="addcook">เพิ่มขั้นตอน</button></div>'}</fieldset>
      <fieldset><legend>${d.app ? 'จัดเสิร์ฟ' : 'จัดหน้า'} (เรียงตามลำดับที่ต้องวาง)</legend>
        <div class="tw"><table><thead><tr><th scope="col">วัตถุดิบ</th><th scope="col">ปริมาณที่ถูก</th><th scope="col">ซ้าย-ขวา</th><th scope="col">บน-ล่าง</th><th scope="col"><span class="sr">จัดการ</span></th></tr></thead><tbody id="ttop"></tbody></table></div>
        <div class="row"><button class="btn sm ghost" data-e="addtop">เพิ่มของ</button><span class="sub">ลากของในภาพตัวอย่างเพื่อย้ายตำแหน่งได้</span></div></fieldset>
      <div id="ingbox"></div>
      <details id="ejd"><summary>ขั้นสูง: ข้อมูลทั้งเมนูแบบ JSON</summary><textarea id="ejson" rows="10" spellcheck="false" aria-label="ข้อมูลเมนูแบบ JSON"></textarea><div class="row" style="margin-top:8px"><button class="btn sm ghost" data-e="json">ใช้ข้อมูลในกล่องนี้</button></div></details>
      <div class="row end">${E.hadData && !E.custom ? '<button class="btn ghost" data-e="reset">กลับไปใช้สูตรตั้งต้น</button>' : ''}${E.custom && E.saved ? '<button class="btn ghost" data-e="remove">ลบเมนูนี้</button>' : ''}<span class="grow"></span><button class="btn ghost" data-e="save">บันทึก</button><button class="btn" data-e="savecheck">บันทึก และยืนยันว่าตรงกับคู่มือ</button></div>
    </div><div class="side"><div id="pvbox"></div>
      <label>คู่มือในห้องสมุด<br><select id="elib" style="width:100%"><option value="">ยังไม่ผูก</option>${D.library.map(b => `<option value="${esc(b.id)}" ${b.id === E.lib ? 'selected' : ''}>${esc(b.name_th || b.name_en || b.id)}</option>`).join('')}</select></label>
      <div class="row" id="mnav"></div><div class="man" id="man"></div></div></div>`, 1);
    drawRows(); drawPv(); drawIng(); drawMan();
  }
  function drawRows() { const d = E.d; $('#tcook').innerHTML = d.cook.map((t, i) => rowHtml(t, i, 'cook', !!d.app)).join('') || '<tr><td colspan="3" class="sub">เมนูนี้ไม่มีขั้นตอนต้ม</td></tr>'; $('#ttop').innerHTML = d.top.map((t, i) => rowHtml(t, i, 'top')).join(''); }
  const markRow = () => $$('#tcook tr, #ttop tr').forEach(tr => tr.classList.toggle('sel', tr.dataset.k === E.cur[0] && +tr.dataset.i === E.cur[1]));
  function drawPv() {
    const box = $('#pvbox'); if (!box) return; const d = E.d;
    const items = d.top.map((t, i) => { const k = t[1] === 'order' ? 0 : t[1]; return { id: t[0], n: k == null ? 1 : ING[t[0]]?.o?.[k]?.[1] ?? 1, x: +t[2] || 0, y: +t[3] || 0, u: i }; }).filter(p => ING[p.id]);
    try { box.innerHTML = `<svg class="bowl" viewBox="0 0 100 76" role="img" aria-label="ภาพตัวอย่างจาน">${vessel(d.v, d.soup, d.dots)}${layer(items).map(put).join('')}</svg>`; } catch (e) { console.warn(e); box.innerHTML = '<p style="padding:12px;color:#fff">วาดภาพตัวอย่างไม่ได้ ตรวจข้อมูลอีกครั้ง</p>'; }
    if (E.cur[0] === 'top') box.querySelector(`.pc[data-u="${E.cur[1]}"]`)?.classList.add('sel');
  }
  function drawIng() {
    const [k, i] = E.cur, t = E.d[k]?.[i], box = $('#ingbox'); if (!box) return; if (!t || !ING[t[0]]) { box.innerHTML = ''; return; }
    const id = t[0], g = ING[id], users = usedBy(id).filter(x => x !== E.id).map(x => DISH[x].th); E.len0[id] ??= B.ING[id]?.o?.length || 0;
    box.innerHTML = `<fieldset><legend>วัตถุดิบของแถวที่เลือก: ${esc(g.n)} <code>${esc(id)}</code></legend>
      <p class="sub">${users.length ? `ใช้ร่วมกับอีก ${users.length} เมนู (${esc(users.slice(0, 6).join(', '))}${users.length > 6 ? ' …' : ''}) แก้ชื่อหรือข้อความปริมาณตรงนี้มีผลกับทุกเมนูที่ใช้ ถ้าปริมาณเปลี่ยนเฉพาะเมนูนี้ ให้เพิ่มตัวเลือกใหม่แล้วเลือกเป็นปริมาณที่ถูก` : 'ใช้เฉพาะเมนูนี้'}</p>
      <div class="f2"><label>ชื่อที่แสดงในเกม<input data-g="n" value="${esc(g.n)}" maxlength="80"></label></div>
      ${(g.o || []).length ? `<div class="tw"><table><thead><tr><th scope="col">ตัวเลือกปริมาณ (ผู้เล่นต้องเลือกให้ถูก)</th><th scope="col">ขนาดที่วาด</th><th scope="col"><span class="sr">ลบ</span></th></tr></thead><tbody>${g.o.map((o, j) => `<tr><td><input data-o="${j}" value="${esc(o[0])}" maxlength="60" style="width:100%" aria-label="ข้อความปริมาณ"></td><td><input data-v="${j}" type="number" step="0.05" value="${+o[1] || 0}" aria-label="ขนาดที่วาด"></td><td class="acts">${j >= E.len0[id] && j === g.o.length - 1 ? '<button data-g="delopt" aria-label="ลบตัวเลือกนี้" title="ลบตัวเลือกนี้">✕</button>' : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="row"><button class="btn sm ghost" data-g="addopt">เพิ่มตัวเลือกปริมาณ</button><button class="btn sm ghost" data-g="newing">สร้างวัตถุดิบใหม่ โดยใช้ภาพของตัวนี้</button></div>
      <div id="newing" hidden class="f2"><label>รหัสวัตถุดิบใหม่ (ตัวอักษรอังกฤษ)<input id="gid" maxlength="30" spellcheck="false"></label><label>ชื่อที่แสดงในเกม<input id="gname" maxlength="80"></label><div><button class="btn sm" data-g="mking">สร้างและใช้ในแถวนี้</button></div></div></fieldset>`;
  }
  async function drawMan() {
    const l = libOf(E.lib), nav = $('#mnav'), man = $('#man'); if (!nav) return;
    if (!l || !(l.pages > 0)) { nav.innerHTML = ''; man.innerHTML = `<p class="sub" style="padding:12px">${l ? 'เล่มนี้ยังไม่มีหน้าคู่มือ' : 'ผูกกับเล่มในห้องสมุด แล้วเปิดคู่มือเทียบกับสูตรได้ที่นี่'}</p>`; return; }
    E.pg = Math.min(l.pages, Math.max(1, E.pg)); const at = E.pg + '|' + l.id;
    nav.innerHTML = `<button class="btn sm ghost" data-e="mprev" ${E.pg <= 1 ? 'disabled' : ''}>ก่อนหน้า</button><span>หน้า ${E.pg}/${+l.pages}</span><button class="btn sm ghost" data-e="mnext" ${E.pg >= l.pages ? 'disabled' : ''}>ถัดไป</button><span class="sub">คู่มือแก้ล่าสุด ${dt(l.updated_at)}</span>`;
    man.innerHTML = '<p class="sub" style="padding:12px">กำลังเปิดหน้าคู่มือ…</p>';
    let u = null; try { u = await rpc('chiho_game_page', { p_id: l.id, p_no: E.pg }); } catch (e) { console.warn(e); }
    if (!E || at !== E.pg + '|' + E.lib || !$('#man')) return;
    $('#man').innerHTML = HQ.IMG.test(u || '') ? `<img src="${u}" alt="คู่มือ ${esc(l.name_th || l.name_en)} หน้า ${E.pg}">` : '<p class="sub" style="padding:12px">เปิดหน้านี้ไม่ได้</p>';
  }
  const touchIng = id => { E.dirty.add(id); };
  const prices = v => v.split(/[,\s]+/).filter(Boolean).map(Number).filter(n => Number.isFinite(n) && n > 0 && n < 100000), lines = v => v.split('\n').map(x => x.trim()).filter(Boolean);
  async function saveEdit(check) {
    const d = clone(E.d), base = B.DISH[E.id];
    d.price = prices($('#eprice').value); const pk = lines($('#epack').value); if (pk.length) d.pack = pk; else delete d.pack;
    for (const k of ['note', 'prep', 'full', 'en']) if (!d[k] && !base?.[k]) delete d[k];
    d.cook = d.cook.map(t => [t[0], t[1] ?? null]); d.top = d.top.map(t => [t[0], t[1] ?? null, +t[2] || 0, +t[3] || 0]);
    if (!HQ.okDish(d)) return toast('สูตรยังไม่ครบ ต้องมีชื่อเมนู มีของจัดหน้าอย่างน้อย 1 อย่าง และทุกแถวต้องเลือกปริมาณที่มีอยู่จริง', true);
    let data;
    if (base) { data = {}; for (const k of new Set([...Object.keys(d), ...Object.keys(base)])) { if (k === 'price') continue; if (!same(d[k], base[k])) data[k] = d[k] ?? null; } if (!same(d.price, B.PRICE[E.id] || [])) data.price = d.price; data = Object.keys(data).length ? HQ.clean(data) : null; }
    else data = HQ.clean(d);
    const ings = clone(D.ings || {});
    for (const id of E.dirty) { const cur = ING[id], b0 = B.ING[id]; if (!cur) continue; if (!b0) { ings[id] = HQ.clean(cur); continue; } const df = {}; for (const k of ['n', 'q', 'o']) if (!same(cur[k], b0[k])) df[k] = cur[k]; if (Object.keys(df).length) ings[id] = HQ.clean(df); else delete ings[id]; }
    try {
      if (E.dirty.size && !same(ings, D.ings || {})) await rpc('chiho_game_ings_save', { p_ings: ings });
      await rpc('chiho_game_menu_save', { p_m: { id: E.id, library_id: E.lib || '', enabled: E.enabled, data, checked: !!check } });
      E = null; closeM(); await refresh(); redraw(); toast(check ? 'บันทึกแล้ว และยืนยันว่าสูตรตรงกับคู่มือ' : 'บันทึกแล้ว');
    } catch (e) { fail(e); }
  }
  const endEdit = () => { E = null; closeM(); applyAll(); };
  /* คลิกและพิมพ์ในหน้าแก้สูตร */
  async function editClick(e) {
    const tr = e.target.closest('tr[data-k]'); if (tr) { E.cur = [tr.dataset.k, +tr.dataset.i]; markRow(); drawPv(); if (!e.target.closest('[data-m]')) { if (!e.target.closest('select,input')) drawIng(); else if ($('#ingbox legend code')?.textContent !== E.d[E.cur[0]][E.cur[1]]?.[0]) drawIng(); } }
    const mv = e.target.closest('[data-m]');
    if (mv && tr) { const a = E.d[tr.dataset.k], i = +tr.dataset.i, m = mv.dataset.m; if (m === 'del') { if (tr.dataset.k === 'top' && a.length < 2) return toast('ต้องมีของจัดหน้าอย่างน้อย 1 อย่าง', true); a.splice(i, 1); E.cur[1] = Math.max(0, Math.min(i, a.length - 1)); } else { const j = i + (m === 'up' ? -1 : 1); if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; E.cur[1] = j; } drawRows(); drawPv(); drawIng(); return; }
    const g = e.target.closest('[data-g]');
    if (g) {
      const t = E.d[E.cur[0]]?.[E.cur[1]], id = t?.[0], G = ING[id]; if (!G) return; const k = g.dataset.g;
      if (k === 'addopt') { (G.o ||= []).push(['', G.o.at(-1)?.[1] ?? 1]); touchIng(id); drawIng(); drawRows(); $(`[data-o="${G.o.length - 1}"]`)?.focus(); }
      else if (k === 'delopt') { const j = G.o.length - 1, hold = usedBy(id).filter(x => x !== E.id && [...DISH[x].cook, ...DISH[x].top].some(r => r[0] === id && r[1] === j)); if (hold.length) return toast('ลบไม่ได้ ตัวเลือกนี้เป็นปริมาณที่ถูกของเมนู ' + hold.map(x => DISH[x].th).join(', '), true); G.o.pop(); for (const kind of ['cook', 'top']) for (const r of E.d[kind]) if (r[0] === id && r[1] === j) r[1] = G.o.length ? 0 : null; touchIng(id); drawIng(); drawRows(); drawPv(); }
      else if (k === 'newing') { $('#newing').hidden = false; $('#gid').focus(); }
      else if (k === 'mking') { const nid = $('#gid').value.trim(), nm = $('#gname').value.trim(); if (!HQ.okId(nid) || ING[nid]) return toast(ING[nid] ? 'รหัสนี้มีอยู่แล้ว' : 'รหัสต้องขึ้นต้นด้วยตัวอักษรอังกฤษ ใช้ได้เฉพาะ a-z 0-9 และ _', true); if (!nm) return toast('ใส่ชื่อที่แสดงในเกมก่อน', true); ING[nid] = { ...clone(G), n: nm }; delete ING[nid].q; touchIng(nid); t[0] = nid; drawRows(); drawPv(); drawIng(); }
      return;
    }
    const b = e.target.closest('[data-e]'); if (!b) return; const k = b.dataset.e, d = E.d;
    if (k === 'cancel') return endEdit();
    if (k === 'addcook' || k === 'addtop') { const kind = k === 'addcook' ? 'cook' : 'top', has = new Set(d[kind].map(t => t[0])), pool = [...new Set(Object.values(B.DISH).filter(x => !x.app).flatMap(x => x[kind].map(t => t[0])))], id = pool.find(x => !has.has(x) && ING[x]) || pool[0]; d[kind].push(kind === 'top' ? [id, ING[id].o?.length ? 0 : null, 50, 38] : [id, ING[id].o?.length ? 0 : null]); E.cur = [kind, d[kind].length - 1]; drawRows(); drawPv(); drawIng(); return; }
    if (k === 'json') { try { const j = HQ.clean(JSON.parse($('#ejson').value)); if (!j || typeof j !== 'object' || Array.isArray(j)) throw 0; if (!HQ.okDish(j)) return toast('ข้อมูลในกล่องยังไม่ครบ หรือชี้ไปที่วัตถุดิบที่ไม่มี', true); E.d = j; E.d.price = Array.isArray(j.price) ? j.price : []; E.cur = ['top', 0]; drawEditor(); toast('ใช้ข้อมูลจากกล่องแล้ว ยังไม่ได้บันทึก'); } catch { toast('ข้อความในกล่องไม่ใช่ JSON ที่ถูกต้อง', true); } return; }
    if (k === 'mprev' || k === 'mnext') { E.pg += k === 'mnext' ? 1 : -1; return drawMan(); }
    if (k === 'save') return saveEdit(false); if (k === 'savecheck') return saveEdit(true);
    if (k === 'reset') { const id = E.id, lib = E.lib, en = E.enabled; if (!await ask('กลับไปใช้สูตรตั้งต้นของเมนูนี้ สิ่งที่แก้ไว้จากหลังบ้านจะหายไป', 'กลับไปใช้สูตรตั้งต้น')) return edit(id); try { await rpc('chiho_game_menu_save', { p_m: { id, library_id: lib || '', enabled: en, data: null } }); E = null; await refresh(); redraw(); toast('กลับไปใช้สูตรตั้งต้นแล้ว'); } catch (er) { fail(er); } return; }
    if (k === 'remove') { const id = E.id; if (!await ask(`ลบเมนู <b>${esc(d.th)}</b> ออกจากเกม ดาวที่พนักงานเคยได้จากเมนูนี้จะไม่ถูกนับ`, 'ลบเมนู', 1)) return edit(id); try { await rpc('chiho_game_menu_delete', { p_id: id }); E = null; await refresh(); redraw(); toast('ลบเมนูแล้ว'); } catch (er) { fail(er); } }
  }
  function editInput(e) {
    const el = e.target, d = E.d;
    if (el.dataset.d) { d[el.dataset.d] = el.value; return; }
    if (el.id === 'eprice') { d.price = prices(el.value); return; }
    if (el.id === 'epack') { const pk = lines(el.value); if (pk.length) d.pack = pk; else delete d.pack; return; }
    if (el.id === 'elib') { E.lib = el.value; E.pg = 1; return void drawMan(); }
    const tr = el.closest('tr[data-k]');
    if (tr && el.dataset.f) {
      const t = d[tr.dataset.k][+tr.dataset.i], f = el.dataset.f; E.cur = [tr.dataset.k, +tr.dataset.i];
      if (f === 'id') { if (e.type !== 'change') return; t[0] = el.value; t[1] = ING[t[0]].o?.length ? 0 : null; drawRows(); drawIng(); }
      else if (f === 'amt') { if (e.type !== 'change') return; t[1] = el.value === '' ? null : el.value === 'order' ? 'order' : +el.value; }
      else { const v = parseFloat(el.value); if (Number.isFinite(v)) t[f === 'x' ? 2 : 3] = Math.max(0, Math.min(f === 'x' ? 100 : 76, v)); }
      markRow(); return void drawPv();
    }
    const t = d[E.cur[0]]?.[E.cur[1]], G = ING[t?.[0]]; if (!G) return;
    if (el.dataset.g === 'n') { G.n = el.value; touchIng(t[0]); }
    else if (el.dataset.o != null) { G.o[+el.dataset.o][0] = el.value; touchIng(t[0]); if (e.type === 'change') drawRows(); }
    else if (el.dataset.v != null) { const v = parseFloat(el.value); if (Number.isFinite(v)) { G.o[+el.dataset.v][1] = v; touchIng(t[0]); drawPv(); } }
  }
  /* ลากของในภาพตัวอย่างเพื่อย้ายตำแหน่ง */
  const pvPoint = e => { const svg = $('#pvbox svg'); if (!svg) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [Math.max(0, Math.min(100, Math.round(p.x * 2) / 2)), Math.max(0, Math.min(76, Math.round(p.y * 2) / 2))]; };
  modal.addEventListener('pointerdown', e => { if (!E) return; const pc = e.target.closest('#pvbox .pc'); if (!pc) return; const i = +pc.dataset.u, t = E.d.top[i], p = pvPoint(e); if (!t || !p) return; E.cur = ['top', i]; drag = { i, dx: t[2] - p[0], dy: t[3] - p[1] }; e.preventDefault(); markRow(); drawPv(); drawIng(); try { $('#pvbox').setPointerCapture(e.pointerId); } catch {} });
  modal.addEventListener('pointermove', e => { if (!E || !drag) return; const p = pvPoint(e), t = E.d.top[drag.i]; if (!p || !t) return; t[2] = Math.max(0, Math.min(100, p[0] + drag.dx)); t[3] = Math.max(0, Math.min(76, p[1] + drag.dy)); drawPv(); const tr = $(`#ttop tr[data-i="${drag.i}"]`); if (tr) { tr.querySelector('[data-f="x"]').value = t[2]; tr.querySelector('[data-f="y"]').value = t[3]; } });
  const dragEnd = () => { drag = null; }; modal.addEventListener('pointerup', dragEnd); modal.addEventListener('pointercancel', dragEnd);
  modal.addEventListener('toggle', e => { if (E && e.target.id === 'ejd' && e.target.open) $('#ejson').value = JSON.stringify(E.d, null, 1); }, true);
  modal.addEventListener('click', e => { if (E) return void editClick(e); if (e.target.closest('[data-x]')) closeM(); });
  modal.addEventListener('input', e => { if (E) editInput(e); }); modal.addEventListener('change', e => { if (E) editInput(e); });
  addEventListener('keydown', e => { if (e.key !== 'Escape' || modal.hidden) return; if (E) return; ($('#mno') || $('#pno') || modal.querySelector('[data-x]'))?.click(); });

  /* ---------- ตั้งค่า ---------- */
  function setView() {
    const files = Object.fromEntries(D.files.map(f => [f.path, f])), photos = D.files.filter(f => f.path.startsWith('img/'));
    $('#view').innerHTML = `
    <section class="card"><h2>รหัสผ่านตั้งต้นของพนักงาน</h2><p class="sub">พนักงานทุกคนเข้าเกมด้วยรหัสพนักงานของตัวเองกับรหัสผ่านนี้ เปลี่ยนแล้วมีผลทันที และต้องแจ้งรหัสใหม่ให้ทุกสาขา</p>
      <form id="pwf" class="row"><input id="npw" type="password" minlength="6" maxlength="60" autocomplete="new-password" placeholder="รหัสใหม่ อย่างน้อย 6 ตัว" aria-label="รหัสผ่านตั้งต้นใหม่" required><button type="button" class="btn ghost" id="pwe" aria-pressed="false">ดู</button><button class="btn">เปลี่ยนรหัส</button></form></section>
    <section class="card"><h2>ชุดเนื้อหาเกม</h2><p class="sub">สูตร บทเรียน และรูปจานจริงเก็บในฐานข้อมูล ส่งให้เฉพาะคนที่ล็อกอิน ไม่ได้วางบนหน้าเว็บ ถ้าไฟล์เกมมีรุ่นใหม่ เลือกโฟลเดอร์เกมในเครื่อง ระบบจะหยิบเฉพาะ ${HQ.PACK.join(', ')} และรูปในโฟลเดอร์ img ไฟล์ที่เนื้อไม่ตรงกับรุ่นที่ระบุใน config.js จะไม่ถูกอัปโหลด</p>
      ${pack.ok ? '' : `<p class="msg">${esc(pack.why)} เลือกโฟลเดอร์เกมด้านล่างเพื่ออัปโหลด</p>`}
      <div class="tw"><table><thead><tr><th scope="col">ไฟล์</th><th scope="col">ในระบบ</th><th scope="col">ตรงกับรุ่นใน config.js</th></tr></thead><tbody>${HQ.PACK.map(k => `<tr><td><code>${k}</code></td><td>${files[k] ? `${Math.round(files[k].size / 1024)} KB · ${dt(files[k].updated_at, 1)}` : '<span class="chip bad">ยังไม่มี</span>'}</td><td>${!files[k] ? '-' : pinOk[k] ? '<span class="chip ok">ตรง</span>' : '<span class="chip bad">ไม่ตรง เกมจะไม่เปิดไฟล์นี้</span>'}</td></tr>`).join('')}<tr><td>รูปจานจริง</td><td>${photos.length} รูป</td><td>-</td></tr></tbody></table></div>
      <div class="row"><label class="file"><input type="file" id="pk" webkitdirectory multiple><span class="btn">เลือกโฟลเดอร์เกม</span></label><label class="file"><input type="file" id="pk2" multiple accept=".js,image/jpeg,image/png,image/webp"><span class="btn ghost">หรือเลือกทีละไฟล์</span></label></div><div id="pkout"></div></section>
    <section class="card"><h2>ลิงก์</h2><div class="row"><a class="btn ghost" href="index.html">หน้าเกม (ที่พนักงานใช้)</a>${CFG.library ? `<a class="btn ghost" href="${esc(CFG.library)}" target="_blank" rel="noopener">ห้องสมุด Chiho</a>` : ''}</div></section>`;
    $('#pwe').onclick = () => { const p = $('#npw'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; $('#pwe').textContent = on ? 'ซ่อน' : 'ดู'; $('#pwe').setAttribute('aria-pressed', on); };
    $('#pwf').onsubmit = async ev => { ev.preventDefault(); const v = $('#npw').value; if (v.length < 6) return toast(ERR.too_short, true); if (!await ask('เปลี่ยนรหัสผ่านตั้งต้นของพนักงานทุกคน รหัสเดิมจะใช้ไม่ได้ทันที', 'เปลี่ยนรหัส')) return; try { await rpc('chiho_game_default_pw', { p_pw: v }); toast('เปลี่ยนรหัสผ่านตั้งต้นแล้ว'); setView(); } catch (e) { fail(e); } };
    $('#pk').onchange = $('#pk2').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) uploadPack(fs); };
  }
  const dataUrl = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); });
  async function uploadPack(fs) {
    const out = $('#pkout'), pins = CFG.pack || {}, todo = [], notes = [];
    for (const f of fs) {
      const rel = (f.webkitRelativePath || '').split('/').filter(Boolean), nm = f.name, deep = rel.length;   // deep 0 = เลือกเป็นไฟล์, 2 = อยู่ในโฟลเดอร์ที่เลือก, 3 = อยู่ในโฟลเดอร์ย่อย
      if (HQ.PACK.includes(nm) && (deep === 0 || deep === 2)) { const t = await f.text(); if (!pins[nm] || await HQ.sha(t) !== pins[nm]) { notes.push(`${nm}: เนื้อไฟล์ไม่ตรงกับรุ่นที่ระบุใน config.js ข้ามไฟล์นี้`); continue; } todo.push([nm, t]); }
      else if (/^[A-Za-z0-9_-]+\.(jpe?g|png|webp)$/i.test(nm) && nm !== 'logo.png' && (deep === 0 || rel.at(-2) === 'img') && deep <= 3) todo.push(['img/' + nm, f]);
    }
    if (!todo.length) { out.innerHTML = `<p class="msg">${notes.length ? 'ไม่มีไฟล์ที่อัปโหลดได้ · ' + esc(notes.join(' · ')) : 'ไม่พบไฟล์ชุดเนื้อหาในที่เลือก ให้เลือกโฟลเดอร์เกมโดยตรง (โฟลเดอร์ที่มี ' + HQ.PACK.join(', ') + ' และโฟลเดอร์ img)'}</p>`; return; }
    let done = 0; const bad = [];
    for (const [path, src] of todo) {
      out.innerHTML = `<p class="load">กำลังอัปโหลด ${done + 1}/${todo.length}: ${esc(path)}</p>`;
      try { const content = typeof src === 'string' ? src : await dataUrl(src); if (typeof src !== 'string' && !HQ.IMG.test(content)) throw new Error('bad_image'); if (content.length > 2e6) throw new Error('too_big'); await rpc('chiho_game_file_put', { p_path: path, p_content: content }); done++; }
      catch (e) { if (e.auth) return fail(e); bad.push(path); console.warn(path, e); }
    }
    try { await refresh(); } catch (e) { if (e?.auth) return fail(e); console.warn(e); }
    setView(); $('#pkout').innerHTML = `<p class="${bad.length || notes.length ? 'msg' : 'sub'}">อัปโหลดแล้ว ${done} ไฟล์${bad.length ? ` · ไม่สำเร็จ ${bad.length} ไฟล์ (${esc(bad.slice(0, 5).join(', '))})` : ''}${notes.length ? ' · ' + esc(notes.join(' · ')) : ''}</p>`;
  }

  /* ---------- คลิกในหน้าหลัก ---------- */
  main.addEventListener('click', async e => {
    const q = s => e.target.closest(s); let b;
    if ((b = q('[data-tab]'))) return show(b.dataset.tab);
    if ((b = q('[data-act]'))) return staffAct(b.dataset.act, b.dataset.id);
    if ((b = q('[data-sort]'))) { const k = b.dataset.sort; if (ck === k) cd = -cd; else { ck = k; cd = k === 'name' || k === 'branch' ? 1 : -1; } return scoreView(); }
    if ((b = q('[data-edit]'))) return edit(b.dataset.edit);
    if ((b = q('[data-new]'))) return newMenu(b.dataset.new);
    if ((b = q('[data-ok]'))) { try { await saveMenu(b.dataset.ok, { checked: true }); menuView(); toast('ยืนยันแล้วว่าสูตรในเกมตรงกับคู่มือ'); } catch (er) { fail(er); } return; }
    if ((b = q('[data-delmenu]'))) { if (!await ask(`ลบรายการ <code>${esc(b.dataset.delmenu)}</code>`, 'ลบ', 1)) return; try { await rpc('chiho_game_menu_delete', { p_id: b.dataset.delmenu }); await refresh(); menuView(); } catch (er) { fail(er); } return; }
    if ((b = q('[data-who]')) && !q('button,a,input,select')) return whoCard(b.dataset.who);
  });
  main.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('tr[data-who]')) whoCard(e.target.dataset.who); });
  main.addEventListener('change', async e => {
    const el = e.target;
    if (el.dataset.lib) { try { await saveMenu(el.dataset.lib, { library_id: el.value }); menuView(); toast(el.value ? 'ผูกกับคู่มือแล้ว' : 'เลิกผูกกับคู่มือแล้ว'); } catch (er) { fail(er); menuView(); } }
    else if (el.dataset.en) { try { await saveMenu(el.dataset.en, { enabled: el.checked }); menuView(); toast(el.checked ? 'เปิดเมนูนี้ในเกมแล้ว' : 'ปิดเมนูนี้ในเกมแล้ว'); } catch (er) { fail(er); menuView(); } }
  });

  if (!CFG.sb || !CFG.key) main.innerHTML = '<div class="card"><p>หน้าหลังบ้านใช้ได้จากเว็บที่ต่อระบบหลังบ้านเท่านั้น (ไฟล์ในโฟลเดอร์ site) ไฟล์ในโฟลเดอร์เกมเป็นแบบเล่นเครื่องเดียว</p><p><a href="index.html">กลับไปหน้าเกม</a></p></div>';
  else if (HQ.token()) start(); else login();
})();
