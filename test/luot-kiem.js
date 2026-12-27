// Bài kiểm giao diện lượt kiểm (lỗi reviewer 22/11). Mỗi kịch bản chạy trong tiến trình con có hạn 15 giây.
'use strict';
const { spawnSync } = require('child_process'), path = require('path');
const S2 = { trai: 'Trại mẫu', ten: 'S2', W: 14, L: 90, H: 2, N: 12600, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: null, inl_len: 1.2, inl_max: 7.5, inl_type: 3000, tight: 10 };
function run(file, sc) {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'luot-kiem-chay.js'), file, JSON.stringify(Object.assign({ prof: S2 }, sc))], { encoding: 'utf8', timeout: 15000 });
  if (r.error || r.status !== 0) return { err: r.error ? 'quá 15 giây (treo)' : (r.stderr || '').split('\n').slice(0, 3).join(' '), html: '', msg: '' };
  try { return JSON.parse(r.stdout); } catch (e) { return { err: 'không đọc được kết quả', html: '', msg: '' }; }
}
const text = h => h.replace(/<tr class="chg">/g, '\n[ĐỔI] ').replace(/<tr[^>]*>/g, '\n').replace(/<\/(div|p)>/g, '\n').replace(/<td>/g, ' | ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&gt;/g, '>').replace(/&lt;/g, '<');
const rowsOf = h => { const o = {}; for (const m of h.matchAll(/<tr class="(chg)?"><td>([^<]+)<\/td>(?:<td>([^<]*)<\/td>)?<td>([^<]*)<\/td><\/tr>/g)) o[m[2]] = { doi: !!m[1], dang: m[3], nen: m[4] }; return o; };
const ngoai = (t, r) => ({ oT: t, oR: r });

const CASES = [
  ['Ô hồ sơ trống (rộng, cao, lưu lượng) → dùng mặc định an toàn, không treo, không "9 quạt"',
    { prof: Object.assign({}, S2, { W: null, H: '', Qmin: null }), vals: Object.assign({ age: 3, mT: 28, mR: 60 }, ngoai(10, 85)), mode: '' },
    r => !r.err && /id="bangChay"/.test(r.html) && !/9 quạt chạy hết/.test(r.html) && /chưa có thông số/i.test(text(r.html)) && /rộng chuồng/.test(text(r.html))],
  ['Đo nóng mà mô hình chưa khớp → không khuyên giảm gió (C3: chuyển tiếp T1 150/T2 150, nóng)',
    { mode: 'chuyen_tiep', vals: Object.assign({ age: 21, sN: 1, sT1: 150, sT2: 150, mT: 27.5, mR: 66 }, ngoai(15, 75)) },
    r => { const q = rowsOf(r.html)['Quạt']; if (!q) return false; const m = q.nen.match(/T1 = bật (\d+)/); return /chạy hết|×/.test(q.nen) || (m && +m[1] > 150); }],
  ['Đo 🔴 nóng khi đang 9 quạt + giàn → không khuyên giảm giàn / bớt quạt (Q0)',
    { mode: 'tunnel', vals: Object.assign({ age: 30, sN: 9, sGian: true, mT: 31, mR: 80, mTf: 32, mRf: 78 }, ngoai(34, 55)) },
    r => { const R = rowsOf(r.html); return R['Quạt'] && /9 quạt/.test(R['Quạt'].nen) && R['Giàn / phun'] && /Bơm giàn chạy/.test(R['Giàn / phun'].nen) && !/nghỉ 22/.test(R['Giàn / phun'].nen); }],
  ['CO₂ 3.600 ppm → mức 🔴 và tăng thông gió (B3)',
    { mode: 'toi_thieu', vals: Object.assign({ age: 3, sN: 1, sT1: 60, sT2: 540, sSuoi: true, mT: 30.4, mR: 55, mCO2: 3600 }, ngoai(10, 80)) },
    r => /🔴 Khẩn/.test(r.html) && r.dbg && r.dbg.qS > 0 && r.dbg.qN >= 0.98 * r.dbg.qS * (3600 - 420) / 2380],   // luật 8 sửa: tăng gió bằng rút thời gian nghỉ / tăng thời gian bật; đủ lưu lượng đưa CO₂ về 2.800 (B1 14.102 — trước là ≥ 1,5× theo cách tăng từng nấc cũ)
  ['CO₂ đúng 3.000 ppm → 🟠 (ngưỡng ≥)',
    { mode: 'toi_thieu', vals: Object.assign({ age: 3, sN: 1, sT1: 60, sT2: 540, sSuoi: true, mT: 30.4, mR: 55, mCO2: 3000 }, ngoai(10, 80)) },
    r => /🟠 Cần chú ý/.test(r.html)],
  ['Lượt nhanh không dùng số đầu quạt còn sót (Q1)',
    { luot: 'N', mode: 'tunnel', vals: Object.assign({ age: 30, mT: 29, mR: 80, mTf: 40, mRf: 70 }, ngoai(34, 55)) },
    r => /Lượt nhanh — chưa chẩn đoán/.test(r.html) && !/theo số đo \(đầu quạt\)/.test(r.html)],
  ['Tunnel chưa đo đầu quạt → mức suy ra đầu quạt (F1)',
    { mode: 'tunnel', vals: Object.assign({ age: 21, sN: 2, mT: 24.4, mR: 66 }, ngoai(22, 70)) },
    r => /suy từ giữa chuồng/.test(r.html)],
  ['Số đo trong vùng tối ưu → giữ cách đang chạy, không tô dòng đổi (C1/G1)',
    { mode: 'chuyen_tiep', vals: Object.assign({ age: 21, sN: 1, sT1: 150, sT2: 150, mT: 24.4, mR: 63 }, ngoai(15, 75)) },
    r => /Trong mục tiêu/.test(r.html) && !/class="chg"/.test(r.html) && !/Tunnel \+ giàn/.test(r.html.split('id="bangChay"')[0])],
  ['Bảng so theo khóa: biến tần 9×50 Hz = "9 quạt chạy hết" (D1)',
    { prof: Object.assign({}, S2, { vfd: true }), mode: 'tunnel', vals: Object.assign({ age: 30, sN: 9, sHz: 50, sGian: true, mT: 31, mR: 80, mTf: 32, mRf: 78 }, ngoai(34, 55)) },
    r => { const q = rowsOf(r.html)['Quạt']; return q && !q.doi; }],
  ['Nên chạy tunnel khi cửa vách đang mở → dòng cửa vách phải đổi (C2)',
    { mode: 'chuyen_tiep', vals: Object.assign({ age: 30, sN: 2, sInl: 40, mT: 32, mR: 60 }, ngoai(34, 55)) },
    r => { const c = rowsOf(r.html)['Cửa vách']; return c && c.doi && /Đóng hết/.test(c.nen); }],
  ['"Chưa ghi" trạng thái → không chẩn đoán giả (bước 3 bỏ qua được)',
    { mode: '', vals: Object.assign({ age: 21, mT: 24.4, mR: 63 }, ngoai(15, 75)) },
    r => /Cần ghi trạng thái/.test(r.html) && !/Đo − dự báo/.test(r.html)],
  ['Đang sưởi mà lạnh → gợi ý kiểm sưởi / gió lùa (B3)',
    { mode: 'toi_thieu', vals: Object.assign({ age: 3, sN: 1, sT1: 60, sT2: 540, sSuoi: true, mT: 26, mR: 60 }, ngoai(10, 80)) },
    r => /nghi sưởi thiếu, gió lùa hoặc chuồng hở/.test(r.html)],
  ['👁 chạm trần không hiện bảng quản lý đàn (D2)',
    { mode: 'tunnel', vals: Object.assign({ age: 20, sN: 5, sGian: true, mT: 28.8, mR: 84, mTf: 29.4, mRf: 83 }, ngoai(36, 45)) },
    r => /👁/.test(r.html.split('</div>')[0]) && !/Quản lý đàn khi nóng/.test(r.html)],
  ['T1 có mà T2 trống → báo nhập đủ, không tính (D3)',
    { mode: 'toi_thieu', vals: Object.assign({ age: 10, sN: 1, sT1: 60, mT: 27, mR: 60 }, ngoai(15, 75)) },
    r => /T2|nghỉ/.test(r.msg) && !/id="bangChay"/.test(r.html) && !/null/.test(r.html)],
  ['Chỉ nhiệt ngoài, không ẩm, không mạng, chưa chọn kiểu trời → hỏi kiểu trời, không tính (D4 sửa theo 14.99)',
    { mode: '', vals: { age: 21, oT: 18, mT: 24, mR: 63 } },
    r => /kiểu trời/.test(r.msg) && !/id="bangChay"/.test(r.html)],
  ['Chỉ ẩm ngoài, không nhiệt → báo nhập nhiệt (D4)',
    { mode: '', vals: { age: 21, oR: 70, mT: 24, mR: 63 } },
    r => /nhiệt ngoài/.test(r.msg) && !/id="bangChay"/.test(r.html)],
  ['Ngày tuổi trống → báo, không âm thầm lấy 21 (G3)',
    { mode: '', vals: Object.assign({ age: '', mT: 30, mR: 60 }, ngoai(30, 60)) },
    r => /ngày tuổi/i.test(r.msg) && !/id="bangChay"/.test(r.html)],
  ['Gà con lạnh: câu việc làm có "dồn cục" (14.63)',
    { mode: '', vals: Object.assign({ age: 3, mT: 25, mR: 60 }, ngoai(10, 85)) },
    r => /dồn cục/.test(r.html)],
  ['Tin Zalo có độ tin và dòng đổi',
    { mode: 'chuyen_tiep', vals: Object.assign({ age: 30, sN: 2, sInl: 40, mT: 32, mR: 60 }, ngoai(34, 55)) },
    r => r.share && /Độ tin/.test(r.share) && /Đổi:/.test(r.share)],
  ['Đo nóng ở chuyển tiếp ngày đông ấm (35 ngày, 19°C/80%) → không khuyên tunnel 1 quạt',
    { mode: 'chuyen_tiep', vals: Object.assign({ age: 35, sN: 2, mT: 24.5, mR: 72 }, ngoai(19, 80)) },
    r => { const q = rowsOf(r.html)['Chế độ']; return q && !/^Tunnel$/.test(q.nen); }]
];

function runAll(file, ok) {
  for (const [name, sc, check] of CASES) {
    const r = run(file, sc);
    let pass = false; try { pass = !r.err && check(r); } catch (e) { pass = false; }
    ok(pass, name, r.err || (r.msg ? 'báo: ' + r.msg.slice(0, 160) : text(r.html).replace(/\s+/g, ' ').slice(0, 240)));
  }
}
module.exports = { runAll, run, CASES };
if (require.main === module) {
  let f = 0; runAll(process.argv[2] || path.join(__dirname, '../index.html'), (c, n, d) => { if (!c) f++; console.log((c ? '  ✅ ' : '  ❌ ') + n + (c ? '' : '\n     ' + d)); });
  process.exit(f ? 1 : 0);
}
