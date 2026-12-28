/* บอกว่าฉากทำอาหารแต่ละขั้นใช้ท่า 3D ท่าไหน (ท่าอยู่ใน k3d-act.js)
   คำบรรยาย เวลา และลำดับขั้นยังเป็นของ anim.js กับ apps.js ทั้งหมด ไฟล์นี้แค่ติดป้าย k3 ให้แต่ละขั้น */
{
  const tag = (o, k, f) => { const g = o[k]; o[k] = (...a) => g(...a).map((s, i) => ({ ...s, k3: f(i, ...a) })); };
  tag(CINE, 'boil', (i, steps) => ['boil', steps[i][1]]);
  tag(CINE, 'warmBowl', () => ['warmBowl']);
  tag(CINE, 'noodle', (i, cold) => ['noodle', cold ? i : i * 2, !!cold]);
  tag(CINE, 'pour', (i, d) => ['pour', d]);
  tag(CINE, 'fry', i => ['kfry', i]);
  tag(CINE, 'serve', (i, b, who, good, noodles, warm) => ['serve', who, good, noodles, warm]);
  for (const k of ['gtemp', 'sesoil', 'rGyoza', 'gwater', 'glid', 'micro', 'fry', 'drain', 'twater', 'tpow', 'whisk']) tag(APPCINE, k, (i, n) => [k, n]);
  for (const k of ['gwater2', 'fsalt', 'tstore']) tag(APPCINE, k, (i, n) => [k, i, n]);
  for (const k of ['rFries', 'rShrimp', 'rCheesy', 'rTako', 'rIka', 'rKara']) tag(APPCINE, k, (i, n) => ['raw', k, n]);
}
