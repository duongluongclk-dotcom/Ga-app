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
t('Luật 8 sửa (D5 25/12: 45 s): mọi hẹn giờ bật ≥ 45 s, chu kỳ 5–10 phút, gió thực ≥ nhu cầu', () => {
  for (const vfd of [false, true]) for (const d of ages.concat([18, 21, 25])) for (const To of [5, 10, 15, 20, 24]) for (const R of [50, 85]) {
    const o = C.recommend(H(vfd), d, To, R), q = o.quat;
    if (q.kieu !== 'hen_gio') continue;
    const c = q.T1_s + q.T2_s;
    if (q.T1_s < 45 || c < 300 || c > 600 || (o.Q_thuc ?? 0) < o.Q * 0.999) return false;
  }
  return true;
});
t('Luật 8 sửa: chu kỳ dài hơn 5 phút thì bật đúng 45 s (nghỉ ngắn nhất); chu kỳ ngắn hơn 10 phút thì không thừa gió quá 2%', () => {
  for (const vfd of [false, true]) for (const d of ages) for (const To of [5, 10, 15]) {
    const o = C.recommend(H(vfd), d, To, 70), q = o.quat;
    if (q.kieu !== 'hen_gio') continue;
    const c = q.T1_s + q.T2_s;
    if (c > 302 && q.T1_s !== 45) return false;
    if (c < 598 && o.Q_thuc > o.Q * 1.02 + o.Q_thuc / q.T1_s * c / 300 + 1) return false;   // cho thêm 1 giây bật (làm tròn lên tới giây)
  }
  return true;
});
t('Luật 8 sửa: gà 1 ngày quạt 130 cm không biến tần → chu kỳ 10 phút, bật 45 s, ghi chú quạt tối thiểu quá to', () => {
  const o = C.recommend(H(false), 1, 10, 75), q = o.quat;
  return q.kieu === 'hen_gio' && q.T1_s === 45 && q.T1_s + q.T2_s === 600 && o.ghi_chu.includes('quat_toi_thieu_qua_to');
});
t('Luật 8 sửa: gà 6–10 ngày, không biến tần, ngoài 10°C — chạy đúng hẹn giờ khuyến cáo thì gió thực ≤ 1,1 × nhu cầu (hết bước nhảy ngày 6)', () => {
  const h = H(false);
  for (const d of [6, 7, 8, 10]) { const o = C.recommend(h, d, 10, 75), q = o.quat; if (q.kieu !== 'hen_gio') continue;
    const s = C.simulate(h, d, 10, 75, { mode: 'toi_thieu', so_quat: 1, T1: q.T1_s, T2: q.T2_s, hz: q.hz || 50 }); if (s.Q > o.Q * 1.1) return false; }
  return true;
});

// --- Soát độc lập vòng 1 (21/12): mỗi ca đỏ trên 11de715
t('Soát 1 Chặn 1: chạy liên tục — Q_thuc là gió của số quạt khuyến cáo; lệch > 10% có ghi chú (gà 42 ngày, ngoài 16°C/50% và 15°C/70%)', () => {
  for (const [vfd, To, R] of [[false, 16, 50], [true, 15, 70]]) {
    const h = H(vfd), o = C.recommend(h, 42, To, R), q = o.quat; if (q.kieu !== 'lien_tuc') continue;
    const z = vfd ? q.bien_tan.hz : 50, n = vfd ? q.bien_tan.so_quat : q.khong_bien_tan.so_quat;
    const Qd = n * C.fanVach(h, z);   // lưu lượng theo đường quạt (A1, 24/12)
    if (Math.abs(o.Q_thuc - Qd) > 1) return false;
    if (Qd < o.Q * 0.9 && !o.ghi_chu.includes('so_quat_nguyen_thieu_gio')) return false;
  }
  return true;
});
t('Soát 1 Chặn 2: sưởi không đủ / chưa có kW → gió lùi về sàn (có thải ẩm), không dưới sàn (gà 2 ngày, ngoài 19°C/90%)', () => {
  for (const kw of [null, 10]) { const o = C.recommend(C.house({ fans: { vfd: false }, heater: { kw } }), 2, 19, 90); if (o.Q_thuc < o.san.Q * 0.999 || o.Q < o.san.Q * 0.999) return false; }
  return true;
});
t('Soát 1 Chặn 2: sưởi 10 kW, gà 5 ngày, ẩm ngoài 90%, ngoài 19,25 → 19,5°C → sưởi không nhảy quá 2 kW', () => {
  const h = C.house({ fans: { vfd: false }, heater: { kw: 10 } });
  return Math.abs((C.recommend(h, 5, 19.5, 90).suoi_kw || 0) - (C.recommend(h, 5, 19.25, 90).suoi_kw || 0)) <= 2;
});
t('Soát 1 Nên sửa 1: gà 14 ngày, ẩm ngoài 90%, ngoài 12,5 → 13°C (bước 0,05) → sưởi không bật/tắt (chênh liền kề ≤ 2 kW)', () => {
  const h = H(false); let prev = null;
  for (let To = 12.5; To <= 13.0001; To += 0.05) { const k = C.recommend(h, 14, To, 90).suoi_kw || 0; if (prev != null && Math.abs(k - prev) > 2) return false; prev = k; }
  return true;
});
t('Soát 1 gợi ý: hẹn giờ không ra 46 s do sai số dấu phẩy động (Q đúng bằng 45 s × lưu lượng ÷ chu kỳ)', () => {
  for (const vfd of [false, true]) { const h = H(vfd), z = vfd ? Math.min(50, Math.ceil(h.fmin - 1e-9)) : 50, qf = C.fanVach(h, z);
    for (const c of [300, 420, 600]) { const t = C.henGio(h, qf * 45 / c); if (!t || t.T1 !== 45) return false; } }
  return true;
});

// --- Soát độc lập vòng 2 (21/12): mỗi ca đỏ trên 64d08a3
t('Soát 2 Chặn: chuồng không lạnh thì luật 4 không bật sưởi — gà 14 ngày, ngoài 15°C, ẩm 80,5 → 81%: sưởi không nhảy, gió không tăng > 10%', () => {
  const h = C.house({ heater: { kw: 40 } }), a = C.recommend(h, 14, 15, 80.5), b = C.recommend(h, 14, 15, 81);
  return Math.abs((b.suoi_kw || 0) - (a.suoi_kw || 0)) <= 1 && b.Q_thuc / a.Q_thuc < 1.1;
});
t('Soát 2 Chặn: ngoài ấm thêm 0,25°C không làm gió tụt > 5% (gà 14 ngày, ẩm 81%, 15,25 → 15,5°C)', () => {
  const h = C.house({ heater: { kw: 40 } }), a = C.recommend(h, 14, 15.25, 81), b = C.recommend(h, 14, 15.5, 81);
  return Math.abs((b.suoi_kw || 0) - (a.suoi_kw || 0)) <= 1 && b.Q_thuc >= a.Q_thuc * 0.95;
});
t('Soát 2 Nên sửa: sưởi không bật–tắt–bật khi ngoài ấm dần (gà 3/14/21 ngày, ẩm 60/75/87%, bước 0,1°C)', () => {
  const h = C.house({ heater: { kw: 40 } });
  for (const [d, R, a, b] of [[3, 60, 21.5, 23], [14, 75, 9.5, 12], [21, 87, 4, 7], [14, 90, 12, 14]]) {
    let st = 0;   // 0 = chưa thấy tắt sau bật
    let prev = null;
    for (let To = a; To <= b + 1e-9; To += 0.1) { const k = C.recommend(h, d, +To.toFixed(2), R).suoi_kw || 0;
      if (prev != null && k > prev + 1) return false;   // trời ấm lên mà sưởi tăng > 1 kW
      prev = k; }
  }
  return true;
});
t('Soát 2 Nên sửa: sưởi không đủ mà vẫn tăng được một phần gió thải ẩm → ghi chú đúng nghĩa (không ghi "giữ gió ở sàn")', () => {
  const o = C.recommend(C.house({ heater: { kw: 8 } }), 15, 15, 90);
  return !(o.Q > o.san.Q * 1.01 && o.ghi_chu.includes('thieu_suoi_khong_tang_gio_am'));
});

// --- Soát độc lập vòng 3 (21/12): đỏ trên 0fa2d86
t('Soát 3 Nên sửa: chuyển tiếp chạy liên tục 1 quạt dưới 50 Hz → cửa vách tính theo gió thực (gà 12 ngày, ngoài 24°C/70%, biến tần)', () => {
  const h = H(true), r = C.recommend(h, 12, 24, 70), dung = C.inlets(h, r.Q_thuc);
  return r.cua.so_cua_mo === dung.so_cua_mo && r.cua.khe_cm === dung.khe_cm;
});
t('Soát 3 gợi ý: Hz tối thiểu cửa vách thống nhất (làm tròn lên, không dưới f_min) ở hẹn giờ và chạy liên tục', () => {
  const h = H(true), z = Math.min(50, Math.ceil(h.fmin - 1e-9));
  for (const To of [18, 20, 22, 24, 26]) for (const d of [10, 12, 14, 18]) { const o = C.recommend(h, d, To, 70), q = o.quat; if (o.che_do.startsWith('tunnel')) continue;
    if (q.kieu === 'hen_gio' && q.hz !== z) return false; if (q.kieu === 'lien_tuc' && q.bien_tan.hz < z) return false; }
  return true;
});

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
