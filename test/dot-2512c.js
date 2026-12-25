// Đợt 25/12 tối (hồ sơ 14.108–14.109, anh duyệt 25/12): D1 bơm giàn bật / tắt theo nhiệt, D3 cảnh báo ẩm ngoài > 75%,
// D4 gió thường Cobb 2021, D5 hẹn giờ bật 45 s, D6 áp ném gió theo bảng Cobb 2021, D12 trần UGA 3,0; tách giới hạn khỏi 🔴 vận hành.
// Chạy: node test/dot-2512c.js [đường dẫn index.html]
const path = require('path');
const { run } = require('./luot-kiem.js');
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const C = require(process.argv[3] ? path.resolve(process.argv[3]) : '../climate-core.js');
const S2 = { trai: 'Trại mẫu', ten: 'S2', W: 14, L: 90, H: 2, N: 12600, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_len: 1.2, inl_max: 7.5, inl_type: 3000, tight: 10 };
const R = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}) }, sc));
const T = [], t = (n, f) => T.push([n, f]);
const txt = r => r.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const H = C.house({ W: 14, L: 90, H: 2, N: 12600, fans: { n: 9, vfd: false, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 }, heater: { kw: 40 } });
/* trạng thái "đang chạy đúng mô hình" với số đo bằng mô hình (để kiểm phần hiển thị, không kiểm ghép số) */
function dungMoHinh(d, T0, RH) {
  const o = C.recommend(H, d, T0, RH), g = o.gian, n = o.quat.khong_bien_tan ? o.quat.khong_bien_tan.so_quat : 9;
  const sm = C.simulate(H, d, T0, RH, { mode: 'tunnel', so_quat: n, hz: 50, gian: !!g, gian_phi: g ? g.phi : 0 });
  const vals = { age: d, sN: n, sGian: !!g, mT: +sm.t.toFixed(1), mR: Math.round(sm.rh), mTf: +sm.dau_quat.toFixed(1), mRf: Math.round(sm.rh_dau_quat), oT: T0, oR: RH };
  if (g && g.kieu === 'gian_hen_gio') vals.sGianNghi = g.nghi_phut;
  return vals;
}

/* ---- D4 / D12 / D5 / D6: số theo nguồn ---- */
t('D4 gió thường Cobb 2021: 5 ngày 0,3 · 6 và 14 ngày 0,5 · 15 và 21 ngày 1,8 · 28 ngày 1,8 (không giảm) · 29 ngày 3,0', () =>
  C.cobbWind(5) === 0.3 && C.cobbWind(6) === 0.5 && C.cobbWind(14) === 0.5 && C.cobbWind(15) === 1.8 && C.cobbWind(21) === 1.8 && C.cobbWind(28) === 1.8 && C.cobbWind(29) === 3.0);
t('D4 bất biến: gió thường không giảm khi gà lớn thêm 1 ngày (1–45)', () => { for (let d = 1; d < 45; d++) if (C.cobbWind(d + 1) < C.cobbWind(d)) return false; return true; });
t('D12 trần gió UGA ≥ 29 ngày = 3,0 m/s (khớp hồ sơ 14.40)', () => C.ugaWind(29) === 3.0 && C.ugaWind(42) === 3.0 && C.ugaWind(28) === 2.5);
t('D5 gà 1 ngày, quạt 130 cm không biến tần, ngoài 10°C → hẹn giờ bật 45 s, chu kỳ 10 phút', () => { const q = C.recommend(H, 1, 10, 75).quat; return q.kieu === 'hen_gio' && q.T1_s === 45 && q.T1_s + q.T2_s === 600; });
t('D5 bất biến: mọi hẹn giờ thông gió tối thiểu bật ≥ 45 s (tuổi 1–28 × ngoài 5–24°C, có / không biến tần)', () => {
  for (const vfd of [false, true]) for (let d = 1; d <= 28; d += 3) for (const To of [5, 10, 15, 20, 24]) { const h = C.house({ fans: { vfd }, heater: { kw: 40 } }), q = C.recommend(h, d, To, 75).quat;
    if (q.kieu === 'hen_gio' && q.T1_s < 45) return false; }
  return true; });
t('D6 áp ném gió theo bảng Cobb 2021: rộng 10 / 12 / 14 / 15 / 18 m → 20 / 25 / 29 / 31 / 37 Pa', () =>
  [[10, 20], [12, 25], [14, 29], [15, 31], [18, 37]].every(([W, P]) => Math.abs(C.house({ W }).Pthrow - P) < 1e-9));
t('D6 không ngoại suy: hẹp 8 m giữ 20 Pa; rộng 20 m giữ trần 37 Pa (luật 11)', () => C.house({ W: 8 }).Pthrow === 20 && C.house({ W: 20 }).Pthrow === 37 && C.house({ W: 24 }).Pthrow === 37);
t('D6 tần số tối thiểu cửa vách S2 = 50·√(29/50) ≈ 38,1 Hz', () => Math.abs(C.house({}).fmin - 50 * Math.sqrt(29 / 50)) < 1e-9);

/* ---- D1: bơm giàn bật / tắt theo nhiệt đầu quạt ---- */
t('D1 lõi: giàn hẹn giờ có ngưỡng bật > tắt, dải ≥ 1°C (làm tròn 0,1), nằm giữa nhiệt đầu quạt giàn ướt hẳn và giàn khô (quét tuổi × nóng)', () => {
  let n = 0;
  for (const d of [3, 12, 21, 28, 35, 42]) for (const To of [29, 31, 33, 35, 37]) for (const R0 of [45, 60, 75, 85]) {
    const o = C.recommend(H, d, To, R0), g = o.gian; if (!g || g.kieu !== 'gian_hen_gio') continue; n++;
    if (!(g.bat_khi_c > g.tat_khi_c) || g.bat_khi_c - g.tat_khi_c < 0.95) return false;
    const tun = phi => C.gianTheoPhi(H, d, To, R0, o.Q, phi).Tf;   // cùng lưu lượng mô hình
    if (g.tat_khi_c < tun(1) - 0.05 || g.bat_khi_c > tun(0) + 0.05) return false;
  }
  return n >= 10; });
t('D1 lõi: ngưỡng ôm nhiệt đầu quạt trung bình của mô hình (tắt ≤ trung bình ≤ bật)', () => {
  for (const [d, To, R0] of [[35, 34, 60], [30, 33, 70], [21, 33, 65], [42, 36, 50]]) { const o = C.recommend(H, d, To, R0), g = o.gian; if (!g || g.kieu !== 'gian_hen_gio') continue;
    const tf = o.khi.dau_quat; if (!(g.tat_khi_c <= tf + 0.05 && tf <= g.bat_khi_c + 0.05)) return false; }
  return true; });
t('D1 lõi: gianTheoPhi (lượt kiểm) cũng trả ngưỡng bật / tắt cho giàn hẹn giờ', () => {
  const r = C.gianTheoPhi(H, 35, 34, 60, 342000, 0.7); return r.lich && r.lich.kieu === 'gian_hen_gio' && r.lich.bat_khi_c > r.lich.tat_khi_c; });
t('D1 lõi: nguongBom từ chối số hỏng / khoảng giàn ướt–khô quá hẹp', () => C.nguongBom(NaN, 2, 28, 31) === null && C.nguongBom(30, 2, 30, 30.1) === null && C.nguongBom(30, 0.2, 28, 32).bat_khi_c - C.nguongBom(30, 0.2, 28, 32).tat_khi_c >= 0.95);
t('D1 giao diện: 35 ngày ngoài 34°C/60%, chưa ghi trạng thái → bảng ghi "bật khi khí đầu quạt ≥ … tắt khi ≤ …", "không chạy theo đồng hồ"', () => {
  const r = R({ mode: '', vals: { age: 35, mT: 30, mR: 84, oT: 34, oR: 60 } }); return /Bơm giàn bật khi khí đầu quạt ≥ [\d,]+°C, tắt khi ≤ [\d,]+°C — không chạy theo đồng hồ/.test(txt(r)); });

/* ---- D3: ẩm ngoài > 75% chỉ cảnh báo ---- */
t('D3 lõi: chạy giàn khi ẩm ngoài > 75% → ghi chú gian_am_ngoai_75; ẩm ngoài ≤ 75% thì không', () => {
  const a = C.recommend(H, 35, 32, 80), b = C.recommend(H, 35, 34, 60);
  return !!a.gian && a.ghi_chu.includes('gian_am_ngoai_75') && !!b.gian && !b.ghi_chu.includes('gian_am_ngoai_75'); });
t('D3 lõi: chỉ cảnh báo, không chặn — 35 ngày 32°C/80% vẫn khuyên giàn như trước khi có luật', () => !!C.recommend(H, 35, 32, 80).gian);
t('D3 lõi: phun sương gà con không ghi cảnh báo giàn', () => { const h = C.house({ fog: { co: true }, heater: { kw: 40 } }), o = C.recommend(h, 5, 35, 80); return !o.ghi_chu.includes('gian_am_ngoai_75'); });

/* ---- Tách giới hạn khỏi 🔴 vận hành ---- */
t('GH lõi: phanLoaiGioiHan — khí hậu lớn hơn → khi_hau; chuồng lớn hơn → chuong; giải thích thiếu > 1,5°C → null; không vượt → null', () =>
  C.phanLoaiGioiHan(5, 3, 2) === 'khi_hau' && C.phanLoaiGioiHan(5, 2, 3) === 'chuong' && C.phanLoaiGioiHan(5, 1, 1) === null && C.phanLoaiGioiHan(0, 3, 0) === null && C.phanLoaiGioiHan(-1, 3, 0) === null && C.phanLoaiGioiHan(3, 2.5, null) === 'khi_hau');
t('GH giao diện: 42 ngày ngoài 36°C/50%, tunnel 9 quạt + giàn như mô hình, số đo bằng mô hình → nhãn "Giới hạn thời tiết", không pill 🔴 Khẩn, vẫn hiện mức gà', () => {
  const r = R({ mode: 'tunnel', vals: dungMoHinh(42, 36, 50) }), x = txt(r);
  return /🌡 Giới hạn thời tiết/.test(x) && !/class="pill">🔴/.test(r.html) && /gà 🔴 Khẩn nóng|gà 🟠 Cần chú ý nóng/.test(x) && /Vận hành đúng, thiết bị đã tối đa/.test(x); });
t('GH giao diện: 35 ngày 34°C/60%, chạy đúng mô hình (giàn bật / tắt vì trần ẩm) → nhãn giới hạn (thời tiết hoặc chuồng), không pill 🔴', () => {
  const r = R({ mode: 'tunnel', vals: dungMoHinh(35, 34, 60) }); return /🌡 Giới hạn thời tiết|🏠 Giới hạn chuồng/.test(txt(r)) && !/class="pill">🔴/.test(r.html); });
t('GH giao diện: tin gửi chủ trại có nhãn giới hạn và mức gà', () => {
  const r = R({ mode: 'tunnel', vals: dungMoHinh(42, 36, 50) }); return /Giới hạn thời tiết · gà (🔴 Khẩn|🟠 Cần chú ý) nóng/.test(r.share || ''); });
t('GH giao diện: tunnel 5/9 quạt, không giàn, trưa nóng (còn bước chỉnh) → vẫn báo theo mức gà, không nhãn giới hạn', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 5, mT: 34, mR: 60, oT: 34, oR: 60 } }); return !/Giới hạn thời tiết|Giới hạn chuồng/.test(txt(r)) && /class="pill">(🔴|🟠)/.test(r.html); });
t('GH giao diện: chạy tối đa mà chuồng nóng hơn tính > 1,5°C (kiểm 6 điểm) → không nhãn giới hạn', () => {
  const v = dungMoHinh(42, 36, 50); v.mT += 3; v.mTf += 3;
  const r = R({ mode: 'tunnel', vals: v }); return !/🌡 Giới hạn thời tiết|🏠 Giới hạn chuồng/.test(txt(r)); });
t('GH giao diện: CO₂ 3.200 khi chạy tối đa → khí độc dẫn, không nhãn giới hạn', () => {
  const v = Object.assign(dungMoHinh(42, 36, 50), { mCO2: 3200 });
  const r = R({ mode: 'tunnel', vals: v }); return !/🌡 Giới hạn thời tiết|🏠 Giới hạn chuồng/.test(txt(r)); });
t('GH giao diện: gà lạnh / đạt → không nhãn giới hạn', () => {
  const a = R({ mode: 'toi_thieu', vals: { age: 35, sN: 2, sSuoi: true, mT: 16, mR: 70, oT: 8, oR: 75 } }), b = R({ mode: '', vals: { age: 21, mT: 24, mR: 65, oT: 22, oR: 70 } });
  return !/Giới hạn thời tiết|Giới hạn chuồng/.test(txt(a) + txt(b)); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
