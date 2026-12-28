/* config.online.js แม่แบบการตั้งค่าของเว็บที่ต่อหลังบ้าน (เข้าด้วยรหัสพนักงาน สูตรและรูปมาจากฐานข้อมูล คะแนนเก็บรายคน)
   node backend/pack.mjs จะใส่ลายนิ้วมือชุดเนื้อหาในไฟล์นี้ แล้วคัดลอกไปเป็น site/config.js
   ไฟล์ config.js ในโฟลเดอร์เกมเป็นแบบเล่นเครื่องเดียว (online: false) เปิด index.html จากโฟลเดอร์จึงไม่ต่อระบบจริง
   sb กับ key เป็นค่าเดียวกับหน้าเว็บห้องสมุด Chiho เป็นคีย์แบบเปิดเผยได้ อ่านอะไรไม่ได้ถ้าไม่มีโทเคนล็อกอิน */
window.CHIHO_CFG = {
  online: true,
  sb: 'https://gwzsjlxvvpuslevlfqdt.supabase.co',
  key: 'sb_publishable_krV9mWs-5fZEXEGNUfVrcw_5t64sWCd',
  library: 'https://dujdaobunyarit.github.io/chiho-sop-library/',
  /* ลายนิ้วมือของชุดเนื้อหา เขียนโดย node backend/pack.mjs อย่าแก้เอง */
  pack: {
    'data.js': 'cec8def8718dbb6c66d265648720710c1eaff34a69a95ee81c9fe4768d1dd95d',
    'anim.js': '78f701b3dbecb66d0d359120a12f7e192d8f1b0a4b9f39026a7f3cf27dcb16cc',
    'apps.js': '62dcbd4cb4538706c4488696525135a70d7ee635997fa45931834622bae7ffb4',
    'brand.js': 'cd886c712b56c3ae93169e3d36938954c73ed57ba9bcb8df10218fe3a8ee3623',
  },
};
