// Bài kiểm đợt 21/12 (lõi 2026-12-21.1): sửa lỗi 1 + lỗi 4 (hồ sơ 14.82) và luật 8 sửa (14.84).
// Mỗi ca đỏ trên lõi 2026-12-20.3. Chạy riêng: node test/dot-2112.js [đường dẫn lõi]
const path = require('path');
const C = require(process.argv[2] ? path.resolve(process.argv[2]) : '../climate-core.js');
const T = [], t = (n, f) => T.push([n, f]);
const H = vfd => C.house({ fans: { vfd }, heater: { kw: 40 } });
const ages = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14];

t('Lỗi 1: khuyến cáo hẹn giờ tính lại theo đúng cách chạy đó ra cùng lưu lượng (±2%)', () => {
  for (const vfd of [false, true]) for (const d of ages) for (const To of [5, 10, 15]) {
    const h = H(vfd), o = C.recommend(h, d, To, 70), q = o.quat;
    if (q.kieu !== 'hen_gio') continue;
    const s = C.simulate(h, d, To, 70, { mode: 'toi_thieu', so_quat: 1, T1: q.T1_s, T2: q.T2_s, hz: q.hz || 50 });
    const Qm = o.Q_thuc ?? o.Q;
    if (Math.abs(s.Q / Qm - 1) > 0.02) return false;
  }
  return true;
});
t('Lỗi 1: sưởi tính theo gió thực — gà 1 ngày, ngoài 10°C: không biến tần (quạt cấp nhiều gió hơn) cần sưởi hơn có biến tần ≥ 3 kW', () => {
  return C.recommend(H(false), 1, 10, 75).suoi_can_kw >= C.recommend(H(true), 1, 10, 75).suoi_can_kw + 3;
});
t('Lỗi 4: gà 5 ngày, ngoài 12,5°C/67% → không tăng gió thải ẩm (chuồng đã sưởi chỉ ~50%)', () => {
  const o = C.recommend(H(false), 5, 12.5, 67); return !o.tang_gio_am && o.khi.rh > 40;
});
t('Lỗi 4: sưởi không tăng khi ngoài ấm lên (gà 1–10 ngày, ngoài 5→22°C, ẩm 65%)', () => {
  for (const vfd of [false, true]) for (const d of [1, 2, 3, 4, 5, 6, 8, 10]) {
    let prev = Infinity; const h = H(vfd);
    for (let To = 5; To <= 22; To++) { const k = C.recommend(h, d, To, 65).suoi_can_kw || 0; if (k > prev + 0.5) return false; prev = k; }
  }
  return true;
});
t('Luật 8 sửa: mọi hẹn giờ bật ≥ 40 s, chu kỳ 5–10 phút, gió thực ≥ nhu cầu', () => {
  for (const vfd of [false, true]) for (const d of ages.concat([18, 21, 25])) for (const To of [5, 10, 15, 20, 24]) for (const R of [50, 85]) {
    const o = C.recommend(H(vfd), d, To, R), q = o.quat;
    if (q.kieu !== 'hen_gio') continue;
    const c = q.T1_s + q.T2_s;
    if (q.T1_s < 40 || c < 300 || c > 600 || (o.Q_thuc ?? 0) < o.Q * 0.999) return false;
  }
  return true;
});
t('Luật 8 sửa: chu kỳ dài hơn 5 phút thì bật đúng 40 s (nghỉ ngắn nhất); chu kỳ ngắn hơn 10 phút thì không thừa gió quá 2%', () => {
  for (const vfd of [false, true]) for (const d of ages) for (const To of [5, 10, 15]) {
    const o = C.recommend(H(vfd), d, To, 70), q = o.quat;
    if (q.kieu !== 'hen_gio') continue;
    const c = q.T1_s + q.T2_s;
    if (c > 302 && q.T1_s !== 40) return false;
    if (c < 598 && o.Q_thuc > o.Q * 1.02 + 1) return false;
  }
  return true;
});
t('Luật 8 sửa: gà 1 ngày quạt 130 cm không biến tần → chu kỳ 10 phút, bật 40 s, ghi chú quạt tối thiểu quá to', () => {
  const o = C.recommend(H(false), 1, 10, 75), q = o.quat;
  return q.kieu === 'hen_gio' && q.T1_s === 40 && q.T1_s + q.T2_s === 600 && o.ghi_chu.includes('quat_toi_thieu_qua_to');
});
t('Luật 8 sửa: gà 6–10 ngày, không biến tần, ngoài 10°C — chạy đúng hẹn giờ khuyến cáo thì gió thực ≤ 1,1 × nhu cầu (hết bước nhảy ngày 6)', () => {
  const h = H(false);
  for (const d of [6, 7, 8, 10]) { const o = C.recommend(h, d, 10, 75), q = o.quat; if (q.kieu !== 'hen_gio') continue;
    const s = C.simulate(h, d, 10, 75, { mode: 'toi_thieu', so_quat: 1, T1: q.T1_s, T2: q.T2_s, hz: q.hz || 50 }); if (s.Q > o.Q * 1.1) return false; }
  return true;
});

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
