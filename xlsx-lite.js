/* xlsx-lite.js อ่านไฟล์ Excel (.xlsx) และ CSV ในเบราว์เซอร์ ไฟล์ไม่ถูกส่งไปที่ไหน
   อ่านทีละแถวแบบสตรีม หยุดเมื่อเจอแถวว่างติดกันหลายแถว (ไฟล์ Staff Active มีแถวว่างที่จัดรูปแบบไว้หลายหมื่นแถว)
   XL.staff() ดึงเฉพาะคอลัมน์ที่เกมใช้: รหัสพนักงาน ชื่อ ตำแหน่ง สาขา ระดับ ประเภทงาน วันเริ่มงาน และสถานะ
   คอลัมน์อื่น (เลขบัตรประชาชน วันเกิด อีเมล เพศ หัวหน้า ฯลฯ) ไม่ถูกดึงออกจากไฟล์เลย */
const XL = (() => {
  const dec = new TextDecoder(), u16 = (d, o) => d.getUint16(o, true), u32 = (d, o) => d.getUint32(o, true);
  /* สารบัญไฟล์ใน .xlsx (เป็นไฟล์ zip) */
  function entries(buf) {
    const d = new DataView(buf), n = buf.byteLength; let e = -1;
    for (let i = n - 22; i >= Math.max(0, n - 65557); i--) if (u32(d, i) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('not_xlsx');
    let p = u32(d, e + 16); const cnt = u16(d, e + 10), out = {};
    for (let k = 0; k < cnt && p + 46 <= n && u32(d, p) === 0x02014b50; k++) {
      const nl = u16(d, p + 28), xl = u16(d, p + 30), cl = u16(d, p + 32);
      out[dec.decode(new Uint8Array(buf, p + 46, nl))] = { method: u16(d, p + 10), csize: u32(d, p + 20), off: u32(d, p + 42) };
      p += 46 + nl + xl + cl;
    }
    return out;
  }
  function stream(buf, en) {
    const d = new DataView(buf); if (en.csize === 0xFFFFFFFF || en.off === 0xFFFFFFFF) throw new Error('too_big');
    if (en.off + 30 > buf.byteLength || u32(d, en.off) !== 0x04034b50) throw new Error('not_xlsx');
    const start = en.off + 30 + u16(d, en.off + 26) + u16(d, en.off + 28), raw = new Blob([new Uint8Array(buf, start, en.csize)]).stream();
    if (en.method === 0) return raw; if (en.method !== 8) throw new Error('not_xlsx');
    if (typeof DecompressionStream !== 'function') throw new Error('old_browser');
    return raw.pipeThrough(new DecompressionStream('deflate-raw'));
  }
  const text = (buf, en) => new Response(stream(buf, en)).text();
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const point = n => { try { return String.fromCodePoint(n); } catch { return ''; } };
  const unx = s => s.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, (m, k) => k[0] === '#' ? point(k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10)) : ENT[k])
    .replace(/_x([0-9A-Fa-f]{4})_/g, (m, h) => { const c = parseInt(h, 16); return c < 32 ? ' ' : String.fromCharCode(c); });
  const tText = body => { let s = ''; for (const m of body.matchAll(/<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g)) s += m[1] || ''; return unx(s); };
  const shared = xml => [...xml.matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map(m => tText((m[1] || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')));
  const colIx = r => { let n = 0; for (let i = 0; i < r.length; i++) { const c = r.charCodeAt(i); if (c < 65 || c > 90) break; n = n * 26 + c - 64; } return n - 1; };
  /* เซลล์ของ 1 แถว  keep: ชุดเลขคอลัมน์ที่ให้ดึง (ไม่ส่ง = ดึงทุกคอลัมน์ ใช้ตอนหาแถวหัวตาราง) */
  function cells(body, sst, keep) {
    const out = []; let pos = 0;
    for (const m of body.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const r = /\br="([A-Z]+)\d+"/.exec(m[1]), i = r ? colIx(r[1]) : pos; pos = i + 1;
      if (m[2] == null || (keep && !keep.has(i))) continue;
      const t = /\bt="([^"]*)"/.exec(m[1])?.[1]; let v;
      if (t === 'inlineStr') v = tText(m[2]);
      else { const vm = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(m[2]); if (!vm) continue; v = vm[1]; if (t === 's') v = sst[+v] ?? ''; else if (t === 'str' || t === 'e' || t === 'b') v = unx(v); else { const num = Number(v); v = v !== '' && Number.isFinite(num) ? num : unx(v); } }
      if (v !== '' && v != null) out[i] = v;
    }
    return out;
  }
  /* เรียก onRow(เซลล์, ลำดับแถว) ทีละแถว  คืน false = พอแล้ว หยุดอ่าน  opt.keep ตั้งทีหลังได้ระหว่างอ่าน */
  async function rows(buf, en, sst, onRow, opt = {}) {
    if (typeof TextDecoderStream !== 'function') throw new Error('old_browser');
    const rd = stream(buf, en).pipeThrough(new TextDecoderStream()).getReader(); let b = '', n = 0, stop = false;
    try {
      for (;;) {
        const { value, done } = await rd.read(); if (value) b += value; let p = 0;
        for (;;) {
          const s = b.indexOf('<row', p); if (s < 0) { p = Math.max(p, b.length - 4); break; }
          const c = b[s + 4]; if (c === undefined) { p = s; break; } if (c !== ' ' && c !== '>' && c !== '/') { p = s + 4; continue; }
          const g = b.indexOf('>', s); if (g < 0) { p = s; break; }
          let body = '', end = g + 1;
          if (b[g - 1] !== '/') { const e = b.indexOf('</row>', g); if (e < 0) { p = s; break; } body = b.slice(g + 1, e); end = e + 6; }
          p = end; if (onRow(cells(body, sst, opt.keep), n++) === false) { stop = true; break; }
        }
        b = b.slice(p); if (stop || done) break;
      }
    } finally { rd.cancel().catch(() => {}); }
  }
  /* เปิดไฟล์ .xlsx: คืนรายชื่อชีต และ read(path, onRow, opt) */
  async function open(buf) {
    const en = entries(buf), wb = en['xl/workbook.xml']; if (!wb) throw new Error('not_xlsx');
    const wx = await text(buf, wb), rx = en['xl/_rels/workbook.xml.rels'] ? await text(buf, en['xl/_rels/workbook.xml.rels']) : '', rel = {};
    for (const m of rx.matchAll(/<Relationship\b([^>]*)>/g)) { const id = /\bId="([^"]*)"/.exec(m[1])?.[1], tg = /\bTarget="([^"]*)"/.exec(m[1])?.[1]; if (id && tg) rel[id] = tg; }
    const sheets = [];
    for (const m of wx.matchAll(/<sheet\b([^>]*)>/g)) { const name = unx(/\bname="([^"]*)"/.exec(m[1])?.[1] || ''), rid = /\b(?:\w+:)id="([^"]*)"/.exec(m[1])?.[1]; let tg = rel[rid] || ''; tg = tg.startsWith('/') ? tg.slice(1) : 'xl/' + tg; if (en[tg]) sheets.push({ name, path: tg }); }
    if (!sheets.length) throw new Error('not_xlsx');
    let sst = null;
    return { sheets, read: async (path, onRow, opt) => { sst ||= en['xl/sharedStrings.xml'] ? shared(await text(buf, en['xl/sharedStrings.xml'])) : []; return rows(buf, en[path], sst, onRow, opt); } };
  }
  /* CSV: รองรับเครื่องหมายคำพูด ตัวคั่น , ; หรือแท็บ และไฟล์ที่บันทึกจาก Excel ภาษาไทย (windows-874) */
  function csv(bytes) {
    let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { t = new TextDecoder('windows-874').decode(bytes); }
    t = t.replace(/^\uFEFF/, ''); const head = t.slice(0, 4000), d = [',', '\t', ';'].map(c => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const out = []; let row = [], cur = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"' && cur === '') q = true;
      else if (c === d) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); cur = ''; out.push(row); row = []; }
      else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); out.push(row); }
    return out;
  }
  /* ตัวรับแถวของไฟล์ Staff Active: หาแถวหัวตารางที่มี "Employee ID" แล้วเก็บเฉพาะคอลัมน์ที่ใช้ */
  const WANT = { emp_id: ['employee id'], worker: ['worker', 'name'], position: ['business title', 'position title', 'position'], location: ['location'], level: ['management level'], time_type: ['position time type', 'time type'], hire: ['hire date', 'original hire date'], status: ['worker status as of effective date', 'worker status', 'status'] };
  const norm = s => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' '), cut = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const isoDate = v => { if (typeof v === 'number') return v > 20000 && v < 80000 ? new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5).toISOString().slice(0, 10) : null; const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v ?? '').trim()); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; };
  function staff() {
    let map = null, empty = 0; const by = new Map(), skipped = { left: 0, noid: 0, dup: 0 }, opt = { keep: null };
    return {
      opt, skipped, get found() { return !!map; }, get list() { return [...by.values()]; },
      push(r, i) {
        if (!map) {
          if (i > 40) return false; const h = Array.from(r, norm); if (!h.includes('employee id')) return;
          map = {}; for (const k in WANT) for (const w of WANT[k]) { const j = h.indexOf(w); if (j >= 0) { map[k] = j; break; } }
          opt.keep = new Set(Object.values(map)); return;
        }
        const got = k => map[k] == null ? '' : r[map[k]] ?? '', raw = String(got('emp_id')).trim(), id = /^\d+(\.0+)?$/.test(raw) ? raw.replace(/\..*$/, '') : raw.replace(/\D/g, '');
        if (!id) { if (!r.some(x => x != null && x !== '')) { if (++empty > 300) return false; } else skipped.noid++; return; }
        empty = 0; if (/terminat|inactive/i.test(String(got('status')))) { skipped.left++; return; }
        const w = cut(got('worker'), 250).replace(/\s*\((on leave|terminated)\)\s*$/i, ''), m = /^(.*?)\s*\(([^()]*[\u0E00-\u0E7F][^()]*)\)\s*$/.exec(w);
        const loc = cut(got('location'), 120), lm = /^([A-Za-z]{0,4}\d{4,})\s*[-–]\s*(.+)$/.exec(loc), emp = id.length < 8 ? id.padStart(8, '0') : id;
        if (by.has(emp)) skipped.dup++;
        by.set(emp, { emp_id: emp, name_en: cut(m ? m[1] : w, 120), name_th: cut(m ? m[2] : '', 120), position: cut(got('position'), 80), branch_code: lm ? lm[1] : '', branch: cut(lm ? lm[2] : loc, 80), level: cut(got('level'), 10), time_type: cut(got('time_type'), 20), hire_date: isoDate(got('hire')) });
      },
    };
  }
  return { open, csv, staff };
})();
if (typeof module !== 'undefined') module.exports = XL;
