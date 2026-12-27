// Bài kiểm đợt 24/12 (lõi 2026-12-24.1): A1–A4 hồ sơ 14.85. Mỗi ca đỏ trên lõi 2026-12-21.1.
// Chạy riêng: node test/dot-2412.js [đường dẫn lõi]
const path = require('path');
const C = require(process.argv[2] ? path.resolve(process.argv[2]) : '../climate-core.js');
const T = [], t = (n, f) => T.push([n, f]);
const H = (vfd, extra) => C.house(Object.assign({ fans: { vfd }, heater: { kw: 40 } }, extra || {}));
const fShape = P => 46700 - 149 * P - 1.7 * P * P;

t('A1: quạt cửa vách Hz tối thiểu ở áp ném gió chuồng S2 (29 Pa từ D6 25/12) = n·Q(P/n²)·0,94 (catalog 80%: 27.000 @30 Pa), không phải 31.400', () => {
  const h = H(true), o = C.recommend(h, 3, 12, 70), q = o.quat; if (q.kieu !== 'hen_gio') return false;
  const n = q.hz / 50, qf = n * 40700 * fShape(h.Pthrow / (n * n)) / fShape(30) * 0.94;
  return Math.abs(o.Q_thuc - qf * q.T1_s / (q.T1_s + q.T2_s)) / o.Q_thuc < 0.01 && qf < 28000;
});
t('A1: quạt cửa vách 50 Hz ở áp ném gió (29 Pa, bảng Cobb 2021 cho rộng 14 m — D6 25/12) theo đường Multifan ≈ 40.950 m³/h (không lấy nguyên số 30 Pa)', () => {
  const o = C.recommend(H(false), 14, 10, 80), q = o.quat; if (q.kieu !== 'hen_gio') return false;
  return Math.abs(o.Q_thuc / (q.T1_s / (q.T1_s + q.T2_s)) - 40949) < 60;
});
t('A1: có biến tần, gà 3 ngày → chạy đúng hẹn giờ khuyến cáo vẫn ≥ sàn (tính theo đường quạt)', () => {
  for (const d of [1, 2, 3, 5, 7, 10]) { const h = H(true), o = C.recommend(h, d, 12, 70), q = o.quat; if (q.kieu !== 'hen_gio') continue;
    const n = q.hz / 50, qf = n * 40700 * fShape(h.Pthrow / (n * n)) / fShape(30) * 0.94; if (qf * q.T1_s / (q.T1_s + q.T2_s) < o.san.Q * 0.999) return false; }
  return true;
});
t('A2: sàn CO₂ theo CIGR giữ ≤ 3.000 ppm; không còn phụ thuộc nhiệt ngoài (gà 10 ngày: sàn ở 5°C = ở 25°C)', () => {
  const h = H(false), a = C.recommend(h, 10, 5, 60), b = C.recommend(h, 10, 25, 60);
  const m = C.bird(10).m, P = 10.62 * Math.pow(m, 0.75) / 1000 * 0.185;
  return Math.abs(a.san.m3kgh - b.san.m3kgh) < 1e-9 && 420 + P / (a.san.m3kgh * m) * 1e6 <= 3000.5;
});
t('A2 (gác): chạy đúng sàn thì CO₂ mô hình < 3.000 ppm ở mọi tuổi 1–42 (ngoài 10°C)', () => {
  for (let d = 1; d <= 42; d++) { const o = C.recommend(H(false), d, 10, 60); if (o.co2 != null && o.Q <= o.san.Q * 1.001 && o.co2 >= 3000) return false; }
  return true;
});
t('A3: ghi chú "ẩm cao do thời tiết" theo ẩm mục tiêu của tuổi — gà 20 ngày (mục tiêu 75%), ẩm chuồng ~77% → không ghi', () => {
  for (let To = 14; To <= 22; To += 0.5) for (const R of [85, 88, 90]) { const o = C.recommend(H(false), 20, To, R);
    const rh = o.khi.rh ?? o.khi.rh_giua; if (rh != null && rh <= 80 && o.ghi_chu.includes('am_cao_do_thoi_tiet')) return false; }
  return true;
});
t('A4: tunnel chạy ít quạt → mỗi quạt ra nhiều gió hơn (áp thấp): 1 quạt > 3 quạt/3 > 9 quạt/9 = Qtun', () => {
  const h = H(false); if (!C.tunQ) return false; const q1 = C.tunQ(h, 1, 50), q3 = C.tunQ(h, 3, 50) / 3, q9 = C.tunQ(h, 9, 50) / 9;
  return q1 > q3 && q3 > q9 && Math.abs(q9 - 38000) < 50 && q1 > 43000;
});
t('A4: lượt kiểm và lõi cùng lưu lượng tunnel cho cùng cách chạy (2 quạt 50 Hz)', () => {
  const h = H(false), s = C.simulate(h, 21, 30, 60, { mode: 'tunnel', so_quat: 2, hz: 50 }); return Math.abs(s.Q - C.tunQ(h, 2, 50)) < 1 && s.Q > 2 * 38000 * 1.05;
});
t('Chuyển tiếp chạm ½ số quạt (không phải cửa vách) mà vẫn nóng → vẫn cho gió qua giàn (gà 31 ngày, ngoài 24°C/45%, 200 cửa, biến tần)', () => {
  const o = C.recommend(C.house({ fans: { vfd: true }, fog: { co: true }, heater: { kw: 40 }, inlets: { n: 200 } }), 31, 24, 45);
  return o.che_do === 'chuyen_tiep' && o.Q_qua_gian > 0 && o.ghi_chu.includes('nua_quat_them_gio_qua_gian') && o.muc.muc !== 'khan';
});

// --- Soát độc lập vòng 1 (24/12): đỏ trên 64a0d2d
t('Soát 1: cửa vách dưới tần số tối thiểu (1 quạt × 30 Hz, S2) tính theo đường quạt, không kẹp 60 Pa (≈ 10.900 m³/h, không phải 17.800)', () => {
  const h = H(true), n = 0.6, spec = n * 40700 * fShape(h.Pthrow / n / n) / fShape(30) * 0.94; return Math.abs(C.fanVach(h, 30) - spec) / spec < 0.01;
});
t('Soát 1: chuyển tiếp chạm ½ số quạt có gió qua giàn → cửa vách tính theo phần gió qua cửa, ghi chú không nói "cửa đã mở tối đa" (6 quạt biến tần, gà 21 ngày, 24°C/55%)', () => {
  const o = C.recommend(C.house({ fans: { vfd: true, n: 6 }, heater: { kw: 40 } }), 21, 24, 55);
  if (!(o.Q_qua_gian > 0)) return true;
  const dung = C.inlets(C.house({ fans: { vfd: true, n: 6 }, heater: { kw: 40 } }), o.Q_thuc - o.Q_qua_gian);
  return o.cua.so_cua_mo === dung.so_cua_mo && o.cua.khe_cm === dung.khe_cm && !o.ghi_chu.includes('mo_them_gio_qua_gian');
});

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
