// Bài kiểm vòng 2 (reviewer độc lập 20/12): mỗi ca đỏ trên bản 8c15dd3. Chạy: node test/vong2.js
const { run } = require('./luot-kiem.js');
const C = require('../climate-core.js');
const F = require('path').join(__dirname, '../index.html');
const S2 = { trai: 'Trại mẫu', ten: 'S2', W: 14, L: 90, H: 2, N: 12600, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: null, inl_len: 1.2, inl_max: 7.5, inl_type: 3000, tight: 10 };
const R = sc => run(F, Object.assign({ prof: S2 }, sc));
const rowsOf = h => { const o = {}; for (const m of h.matchAll(/<tr class="(chg)?"><td>([^<]+)<\/td>(?:<td>([^<]*)<\/td>)?<td>([^<]*)<\/td><\/tr>/g)) o[m[2]] = { doi: !!m[1], dang: m[3], nen: m[4] }; return o; };
const duty = s => { const m = s.match(/T1 = bật (\d+) giây · T2 = nghỉ (\d+)/); return m ? +m[1] / (+m[1] + +m[2]) : 1; };
const qOf = (che, q) => { const tun = /^Tunnel/.test(che); const n = +(q.match(/(\d+) quạt/) || [])[1]; return n * (tun ? 38000 : C.fanVach(C.house({}), 50)) * duty(q); };   // cửa vách: lưu lượng 1 quạt ở áp ném gió (D6 25/12: 29 Pa)
const H = C.house({ heater: { kw: 40 } });
const T = [];
const t = (name, f) => T.push([name, f]);

// Chặn 1 — lạnh mà "giảm thời gian bật" lại tăng tỉ lệ bật (chu kỳ 10 phút → 5 phút)
t('C1 lạnh 👁, 12 ngày, 1 quạt 300/300 → tỉ lệ bật không được tăng', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 12, sN: 1, sT1: 300, sT2: 300, mT: 24, mR: 65, oT: 15, oR: 75 } });
  const q = rowsOf(r.html)['Quạt']; return /lạnh/.test(r.html) && duty(q.nen) <= 0.5;
});
// Chặn 2 — đang sưởi, đo nóng 🟠 mà "khớp" (chỉ so ẩm) → vẫn giữ sưởi, không đổi gì
t('C2 gà 3 ngày đang sưởi, đo 37°C/28% (🟠 nóng) → phải tắt sưởi / tăng gió', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 3, sN: 1, sT1: 60, sT2: 540, sSuoi: true, mT: 37, mR: 28, oT: 10, oR: 80 } });
  const s = rowsOf(r.html)['Sưởi'], q = rowsOf(r.html)['Quạt'];
  return /nóng/.test(r.html) && (/^Tắt/.test(s.nen) || duty(q.nen) > duty(q.dang));
});
// Chặn 3 — đo lạnh, mô hình (theo số ngoài) nói tunnel ít Q hơn → famStep đẩy gà con sang tunnel
t('C3 gà 3 ngày đo lạnh 🟠, đang tối thiểu 2 quạt → không được khuyên Tunnel', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 3, sN: 2, mT: 27, mR: 65, oT: 31, oR: 60 } });
  return /lạnh/.test(r.html) && !/^Tunnel/.test(rowsOf(r.html)['Chế độ'].nen);
});
// Chặn 4 — bước +1 chuyển tunnel / thêm quạt tunnel không kiểm đầu giàn ≥ MT−2 (luật 6, 8)
t('C4a 30 ngày, ngoài 15°C, chuyển tiếp 4 quạt, đo nóng → không Tunnel làm đầu giàn < MT−2', () => {
  const r = R({ mode: 'chuyen_tiep', vals: { age: 30, sN: 4, mT: 25, mR: 65, oT: 15, oR: 75 } });
  const R2 = rowsOf(r.html), che = R2['Chế độ'].nen; if (!/^Tunnel/.test(che)) return true;
  const v = qOf(che, R2['Quạt'].nen) / (28 * 3600); return C.feel(15, v, 30) - C.target(30, 75) >= -2;
});
t('C4b tunnel 3 quạt, đầu giàn đo 20°C (MT−7,7) + đầu quạt nóng → không thêm quạt', () => {
  const r = R({ mode: 'tunnel', vals: { age: 21, sN: 3, mTp: 20, mT: 27.5, mR: 65, mTf: 29.5, mRf: 62, oT: 20, oR: 70 } });
  const R2 = rowsOf(r.html); return !(/^Tunnel/.test(R2['Chế độ'].nen) && +R2['Quạt'].nen.match(/(\d+) quạt/)[1] > 3);
});
// Chặn 5 — sàn chất lượng khí (luật 3) không được giữ khi vùng đệm / bớt quạt / 0 quạt
const floorQ = (d, To, RHo) => C.recommend(H, d, To, RHo).san.Q;
t('C5a 35 ngày, ngoài 10°C, 1 quạt 60/240, đo trong vùng → Nên chạy ≥ sàn', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 35, sN: 1, sT1: 60, sT2: 240, mT: 21.5, mR: 65, oT: 10, oR: 80 } });
  const R2 = rowsOf(r.html); return qOf(R2['Chế độ'].nen, R2['Quạt'].nen) >= floorQ(35, 10, 80);
});
t('C5b 42 ngày, ngoài 18°C, chuyển tiếp 2 quạt, đo lạnh → không bớt xuống dưới sàn', () => {
  const r = R({ mode: 'chuyen_tiep', vals: { age: 42, sN: 2, mT: 17.5, mR: 65, oT: 18, oR: 80 } });
  const R2 = rowsOf(r.html); return qOf(R2['Chế độ'].nen, R2['Quạt'].nen) >= floorQ(42, 18, 80);
});
t('C5c 5 ngày, quạt tắt hết (0 quạt), đo trong vùng → không "giữ cách đang chạy"', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 5, sN: 0, mT: 30, mR: 60, oT: 20, oR: 70 } });
  return !/0 quạt chạy hết<\/td><td>0 quạt/.test(r.html) && !/giữ cách đang chạy/i.test(r.html);
});
// Chặn 6 — luật 7: giàn khi ngoài < 28°C (vùng đệm giữ) / ẩm giữa chuồng đo > 85% (nóng)
t('C6a ngoài 26°C, tunnel 6 quạt + giàn, đo trong vùng → phải tắt giàn', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 25, mR: 78, oT: 26, oR: 75 } });
  return !/Bơm giàn chạy/.test(rowsOf(r.html)['Giàn / phun'].nen);
});
t('C6b tunnel 9 quạt + giàn, ẩm giữa chuồng đo 88% → không khuyên giữ bơm giàn liên tục (luật 7 sửa 14.102: chỉ hẹn giờ hoặc tắt)', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, sN: 9, sGian: true, mT: 31, mR: 88, mTf: 32, mRf: 88, oT: 34, oR: 55 } });
  const nen = rowsOf(r.html)['Giàn / phun'].nen;
  return nen === 'Tắt' || /bật khi khí đầu quạt ≥ [\d,]+°C, tắt khi ≤ [\d,]+°C|mặt giàn đã khô/.test(nen);   // D1 25/12: bật / tắt theo nhiệt
});
// Chặn 7 — tunnel 0 quạt → NaN → "Trong mục tiêu"
t('C7 30 ngày, chọn Tunnel 0 quạt, đo 30°C → không được báo "Trong mục tiêu"/NaN', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, sN: 0, mT: 30, mR: 70, oT: 33, oR: 60 } });
  return !!r.msg || (!/Trong mục tiêu/.test(r.html) && !/—°C/.test(r.html.split('id="bangChay"')[0]));
});
// Nên sửa 1 — vòng CO₂ đi tới tunnel + giữ sưởi
t('N1 8 ngày, ngoài 10°C, đang sưởi + 3 quạt, CO₂ 3.400 → không Tunnel, không Tunnel + sưởi', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 8, sN: 3, sSuoi: true, mT: 29, mR: 60, mCO2: 3400, oT: 10, oR: 80 } });
  return !/^Tunnel/.test(rowsOf(r.html)['Chế độ'].nen);
});
// Nên sửa 2 — CO₂ 2.500–2.999 dẫn mức → câu việc làm trống
t('N2 CO₂ 2.600 dẫn mức → tầng 1 có việc làm', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 3, sN: 1, sT1: 60, sT2: 540, sSuoi: true, mT: 30.4, mR: 55, mCO2: 2600, oT: 10, oR: 80 } });
  return /class="act">[^<]+</.test(r.html);
});
// Nên sửa 3 — chỉnh 1 nấc giữ dòng cửa của mô hình (1 quạt mà "Mở hết 54/54 cửa")
t('N3 chỉnh còn 1 quạt → dòng cửa vách không giữ "Mở hết 54/54" của mô hình', () => {
  const r = R({ mode: 'chuyen_tiep', vals: { age: 42, sN: 2, mT: 17.5, mR: 65, oT: 18, oR: 80 } });
  const R2 = rowsOf(r.html); return !(/^1 quạt/.test(R2['Quạt'].nen) && /Mở hết/.test(R2['Cửa vách'].nen));
});
// Nên sửa 4 — số cửa vách = 0 (chuồng kín không cửa vách) bị coi là trống → giả định 54 cửa
t('N4 hồ sơ 0 cửa vách → không khuyên mở cửa vách', () => {
  const r = R({ prof: Object.assign({}, S2, { inl_n: 0 }), mode: '', vals: { age: 30, mT: 23, mR: 65, oT: 19, oR: 80 } });
  return !/\/54 cửa/.test(r.html) && C.house({ inlets: { n: 0 } }).inlets.n === 0;
});
// Nên sửa 5 — ghi chú ẩm theo mô hình khi đo không ẩm
t('N5 đo 60% mà vẫn "Ẩm cao do thời tiết" (theo mô hình)', () => {
  const r = R({ mode: 'chuyen_tiep', vals: { age: 30, sN: 2, mT: 21, mR: 60, oT: 20, oR: 95 } });
  return !/Ẩm cao do thời tiết/.test(r.html);
});
// Nên sửa 6 — câu việc làm trái bảng
t('N6a 👁 (bảng quản lý đàn ẩn) mà câu việc làm vẫn "áp dụng quản lý đàn"', () => {
  const r = R({ mode: 'tunnel', vals: { age: 20, sN: 5, sGian: true, mT: 28.8, mR: 84, mTf: 29.4, mRf: 83, oT: 36, oR: 45 } });
  return /quản lý đàn/.test(r.html) === /Quản lý đàn khi nóng<\/summary>/.test(r.html);
});
t('N6b bảng có dòng ĐỔI (3→2 quạt) mà câu việc làm "Giữ: …"', () => {
  const r = R({ mode: 'tunnel', vals: { age: 21, sN: 3, mTp: 20, mT: 26, mR: 65, mTf: 27.5, mRf: 62, oT: 20, oR: 70 } });
  return !(/class="chg"/.test(r.html) && /class="act">Giữ/.test(r.html));
});

function runAll(ok) { for (const [n, f] of T) { let pass = false; try { pass = f(); } catch (e) { pass = false; } ok(pass, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
