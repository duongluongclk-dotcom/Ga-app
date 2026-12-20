// Mô phỏng theo giờ một lứa 42 ngày với thời tiết thực (Open-Meteo, trung tâm Hà Nội), chuồng mẫu S2.
// Dùng: node tools/mo-phong-gio.js <lõi-cũ.js> [lõi-mới.js]   → so số giờ đạt / lệch > 3°C / điện quạt ước tính.
'use strict';
const path = require('path');
const files = { 'đông 2/1–12/2/2026': 'thoi-tiet-ha-noi-dong-2026.json', 'hè 1/6–12/7/2026': 'thoi-tiet-ha-noi-he-2026.json' };
const cores = process.argv.slice(2).map(f => require(path.resolve(f)));
if (!cores.length) cores.push(require('../climate-core.js'));
const kw = Q => Q / 38000 * 1.6;   // quạt 130 cm ~1,6 kW ở 38.000 m³/h (ước tính, như 14.22)
for (const [ten, f] of Object.entries(files)) {
  const w = require(path.join(__dirname, '../test/fixtures', f));
  const res = cores.map(C => {
    const h = C.house({ fans: { vfd: true }, heater: { kw: 40 } });
    const s = { dat: 0, nong3: 0, kWh: 0, mode: [] };
    for (let i = 0; i < w.t.length; i++) {
      const d = 1 + Math.floor(i / 24), o = C.recommend(h, d, w.t[i], w.rh[i]);
      const lech = o.vi_tri === 'dau_quat' ? o.lech_dau_quat : o.lech;
      if (o.muc.muc === 'trong_muc_tieu') s.dat++; if (lech > 3) s.nong3++; s.kWh += kw(o.Q); s.mode.push(o.che_do);
    }
    return s;
  });
  console.log(`Lứa ${ten} (${w.t.length} giờ)`);
  res.forEach((s, k) => console.log(`  lõi ${k + 1} (${cores[k].VERSION}): trong mục tiêu ${s.dat} giờ · lệch > 3°C ${s.nong3} giờ · điện quạt ~${Math.round(s.kWh)} kWh`));
  if (res.length > 1) console.log(`  giờ đổi chế độ: ${res[0].mode.filter((m, i) => m !== res[1].mode[i]).length}`);
}
