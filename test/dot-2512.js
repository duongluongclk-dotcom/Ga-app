// Đợt 25/12 (hồ sơ 14.102, anh duyệt 25/12): B1 khí độc trước nhiệt; B2 giàn hẹn giờ khi ẩm 85–90%. Chạy: node test/dot-2512.js
const { run } = require('./luot-kiem.js');
const C = require('../climate-core.js');
const F = require('path').join(__dirname, '../index.html');
const S2 = { trai: 'Trại mẫu', ten: 'S2', W: 14, L: 90, H: 2, N: 12600, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_len: 1.2, inl_max: 7.5, inl_type: 3000, tight: 10 };
const R = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}) }, sc));
const T = [], t = (n, f) => T.push([n, f]);
const can = (r, co2) => r.dbg.qS * (co2 - 420) / 2380;
const txt = r => r.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* ---- B1: khí độc ưu tiên trước nhiệt ---- */
t('B1-1 30 ngày, ngoài 8°C, tunnel 3, CO₂ 3.600 → không bớt gió; đủ ~177k m³/h qua chuyển tiếp (không tunnel vướng luật 6), sưởi bật, báo thiếu sưởi', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, sN: 3, mT: 24, mR: 70, mCO2: 3600, oT: 8, oR: 80 } });
  return r.dbg.qN >= can(r, 3600) * 0.98 && r.dbg.N.fam !== 'tunnel' && r.dbg.N.suoi && /thiếu sưởi/.test(txt(r)); });
t('B1-2 30 ngày, ngoài 14°C, chuyển tiếp 5, gà lạnh 19°C, CO₂ 3.600 → vẫn tăng gió đủ CO₂ (không giảm vì lạnh), sưởi bật', () => {
  const r = R({ mode: 'chuyen_tiep', vals: { age: 30, sN: 5, mT: 19, mR: 75, mCO2: 3600, oT: 14, oR: 80 } });
  return r.dbg.qN >= can(r, 3600) * 0.98 && r.dbg.N.suoi; });
t('B1-3 12 ngày, ngoài 12°C, tunnel 4, CO₂ 3.600 → không về tối thiểu 2 quạt (giảm 54%); ≥ lưu lượng cần, không tunnel', () => {
  const r = R({ mode: 'tunnel', vals: { age: 12, sN: 4, mT: 27, mR: 70, mCO2: 3600, oT: 12, oR: 80 } });
  return r.dbg.qN >= can(r, 3600) * 0.98 && r.dbg.N.fam !== 'tunnel'; });
t('B1-4 20 ngày, gà dồn cục, chuyển tiếp 3, CO₂ 3.300 → gà lạnh không được kéo gió xuống dưới mức đang chạy; sưởi bật', () => {
  const r = R({ mode: 'chuyen_tiep', seg: { segGa: 'lanh' }, vals: { age: 20, sN: 3, mT: 24, mR: 70, mCO2: 3300, oT: 15, oR: 85 } });
  return r.dbg.qN >= can(r, 3300) * 0.98 && r.dbg.N.suoi; });
t('B1-5 21 ngày, 1 quạt 60/240, NH₃ 22 (không đo CO₂) → tăng ít nhất 1 nấc gió + việc xử lý nền', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 21, sN: 1, sT1: 60, sT2: 240, mT: 26, mR: 75, mNH3: 22, oT: 15, oR: 80 } });
  return r.dbg.qN >= r.dbg.qS * 1.29 && /NH₃ ≥ 20: tăng 1 nấc gió/.test(txt(r)); });
t('B1-6 gà 7 ngày, máy sưởi 10 kW, ngoài 3°C, CO₂ 5.000 → chỉ tăng 1 nấc, hẹn đo lại CO₂ sau 10 phút', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 7, sN: 1, sT1: 60, sT2: 240, sSuoi: true, mT: 30, mR: 60, mCO2: 5000, oT: 3, oR: 80 } }, { kw: 10 });
  return r.dbg.qN > r.dbg.qS * 1.2 && r.dbg.qN < can(r, 5000) * 0.95 && /1 nấc/.test(r.dbg.how) && /10 phút/.test(r.dbg.how); });
t('B1-7 35 ngày nóng, tunnel 9 quạt đủ, CO₂ 3.200 → báo hết quạt + chẩn đoán quạt thực cấp ít hơn khai báo', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, mT: 31, mR: 70, mCO2: 3200, oT: 32, oR: 65 } });
  return /hết quạt/.test(r.dbg.how) && /quạt thực cấp ít hơn khai báo/.test(txt(r)); });
t('B1-8 bất biến: CO₂ ≥ 3.000 hoặc NH₃ ≥ 20 thì lưu lượng đề xuất không dưới lưu lượng đang chạy (14 ca trộn tuổi / thời tiết / trạng thái)', () => {
  const ca = [['tunnel', 9, 40, 30, 25, 3100], ['tunnel', 2, 15, 16, 10, 3400], ['chuyen_tiep', 4, 25, 20, 9, 3800], ['chuyen_tiep', 6, 38, 22, 12, 3050], ['toi_thieu', 2, 18, 23, 6, 3600],
    ['tunnel', 5, 28, 25, 18, 3300], ['tunnel', 9, 44, 26, 34, 3000], ['chuyen_tiep', 3, 9, 30, 11, 4000], ['toi_thieu', 1, 30, 22, 2, 3300], ['tunnel', 7, 33, 24, 15, 3500],
    ['chuyen_tiep', 8, 42, 18, 5, 3200], ['tunnel', 3, 22, 21, 27, 3900], ['toi_thieu', 2, 35, 19, 8, null], ['tunnel', 6, 26, 27, 20, null]];
  return ca.every(([mode, n, age, mT, oT, co2]) => { const r = R({ mode, vals: Object.assign({ age, sN: n, mT, mR: 72, oT, oR: 80 }, co2 ? { mCO2: co2 } : { mNH3: 24 }) }); return r.dbg.qN >= r.dbg.qS * 0.999; }); });

/* ---- B2: giàn hẹn giờ khi ẩm 85–90% (luật 7 sửa) ---- */
const gi = r => r.dbg.N.gian ? (r.dbg.N.gianInfo || {}) : null;
t('B2-1 35 ngày, ngoài 34°C/60%, 9 quạt + giàn liên tục, đo 30°C/86% → giữ giàn, chuyển hẹn giờ (không tắt giàn làm gà nóng thêm ~5°C)', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, mT: 30, mR: 86, oT: 34, oR: 60 } }); const g = gi(r);
  return g && g.kieu === 'gian_hen_gio' && g.doAm && /bật \/ tắt theo ẩm chuồng \(đang đo/.test(r.dbg.how); });
t('B2-2 35 ngày, ngoài 33°C/70%, giàn liên tục, đo 89% → giàn bật / tắt; nghỉ > 30 phút ghi "giàn khô chậm" (D1 25/12: ngưỡng theo nhiệt đầu quạt)', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, mT: 30.5, mR: 89, oT: 33, oR: 70 } }); const g = gi(r);
  return g && g.kieu === 'gian_hen_gio' && g.bat_khi_c > g.tat_khi_c && (g.nghi_phut <= 30 || /mặt giàn đã khô|giàn khô chậm/.test(txt(r))); });
t('B2-3 ngoài 30°C/88%, giàn liên tục, đo 93% (> 90%) → tắt giàn', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, mT: 29.5, mR: 93, oT: 30, oR: 88 } }); return !r.dbg.N.gian; });
t('B2-4 đêm ngoài 27°C/90% (< 28°C), giàn đang chạy, đo 92% → tắt giàn', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, mT: 27.5, mR: 92, oT: 27, oR: 90 } }); return !r.dbg.N.gian; });
t('B2-5 lõi: 4 ca nóng ẩm 32°C/80% của bảng vàng → giàn hẹn giờ ẩm 85–90% (ghi chú gian_hen_gio_am_cao), không có giàn liên tục ở ẩm > 85%', () => {
  const g = require('./fixtures/golden_v4_3.json'); return [5, 9, 13, 17].every(i => { const c = g[i].case, o = C.recommend(C.house(c.p), c.d, c.T, c.R);
    return o.gian && o.gian.kieu === 'gian_hen_gio' && o.gian.am_85_90 && o.ghi_chu.includes('gian_hen_gio_am_cao') && Math.max(o.khi.rh_giua, o.khi.rh_dau_quat) <= 90 + 1e-6; }); });
t('B2-6 lõi: quét 25–45 ngày × 28–38°C × 50–95% → ẩm > 85% chỉ khi giàn hẹn giờ (không liên tục), luôn ≤ 90%; ngoài < 28°C không giàn', () => {
  const h = C.house({ fans: { vfd: false }, heater: { kw: 40 } });
  for (let d = 25; d <= 45; d += 5) for (let T = 26; T <= 38; T += 2) for (let RH = 50; RH <= 95; RH += 5) { const o = C.recommend(h, d, T, RH); if (!o.gian || o.gian.kieu === 'phun_suong') continue;
    const am = Math.max(o.khi.rh_giua, o.khi.rh_dau_quat); if (T < 28) return false; if (am > 90 + 1e-6) return false; if (am > 85 + 1e-6 && o.gian.kieu !== 'gian_hen_gio') return false; }
  return true; });
t('B2-7 lõi: gianTheoPhi cùng công thức với recommend (φ khuyến cáo → cùng nhiệt / ẩm đầu quạt, cùng lịch nghỉ)', () => {
  const h = C.house({ fans: { vfd: false }, heater: { kw: 40 } }), o = C.recommend(h, 42, 32, 80), g = C.gianTheoPhi(h, 42, 32, 80, o.Q, o.gian.phi);
  return Math.abs(g.Tf - o.khi.dau_quat) < 1e-9 && Math.abs(g.Rf - o.khi.rh_dau_quat) < 1e-9 && g.lich.nghi_phut === o.gian.nghi_phut; });
t('B2-8 lõi gioiHan: phần khí hậu (giàn lý tưởng) ≤ 90% và không bao giờ kém hơn phần chuồng (kể cả khi chuồng dùng giàn hẹn giờ 85–90%)', () => {
  const h = C.house({ heater: { kw: 40 } });
  for (let d = 25; d <= 45; d += 5) for (let T = 28; T <= 38; T += 1) for (let RH = 50; RH <= 95; RH += 5) { const g = C.gioiHan(h, d, T, RH); if (g.kh.rh > 90 + 1e-6 || (g.chuong && g.kh.lech > g.chuong.lech + 1e-6)) return false; }
  return true; });

/* ---- Soát độc lập vòng 1 (14.102): mỗi ca đỏ trên 01ff130 ---- */
t('Soát v1-C1 giàn liên tục → hẹn giờ phải hiện là dòng ĐỔI, tin gửi chủ trại không "Giữ cách đang chạy"', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, mT: 30, mR: 86, oT: 34, oR: 60 } });
  const row = r.html.match(/<tr class="(chg)?"><td>Giàn \/ phun<\/td>/);
  return r.dbg.N.gianInfo && r.dbg.N.gianInfo.kieu === 'gian_hen_gio' && row && row[1] === 'chg' && !/Giữ cách đang chạy/.test(r.share); });
t('Soát v1-N1 gà 7 ngày, chuồng không có máy sưởi (kW = 0), ngoài 3°C, CO₂ 5.000 → chỉ tăng 1 nấc, đo lại sau 10 phút', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 7, sN: 1, sT1: 60, sT2: 240, mT: 30, mR: 60, mCO2: 5000, oT: 3, oR: 80 } }, { kw: 0 });
  const nac = Math.max(r.dbg.qS * 1.3, r.dbg.qS + 0.1 * 40042); return r.dbg.qN <= nac * 1.02 && /10 phút/.test(r.dbg.how) && /không có máy sưởi/.test(txt(r)); });
t('Soát v1-N2 tắt hết quạt, chỉ đo CO₂ 4.000 → câu không nói NH₃; lưu lượng ít nhất sàn thông gió', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 15, sN: 0, mT: 27, mR: 75, mCO2: 4000, oT: 14, oR: 85 } });
  return !/NH₃/.test(r.dbg.how) && r.dbg.qN >= r.dbg.san * 0.98 && /tăng thông gió/.test(r.dbg.how); });
t('Soát v1-N3 lượt 2 sau khi làm theo giàn hẹn giờ (ghi phút nghỉ ở trạng thái), đo 88% → giàn vẫn hẹn giờ, dự báo ≤ 90%', () => {
  const v = (mR, x) => ({ mode: 'tunnel', vals: Object.assign({ age: 35, sN: 9, sGian: true, mT: 30.5, mR, oT: 33, oR: 70 }, x || {}) });
  const g1 = R(v(92)).dbg.N.gianInfo; if (!g1 || g1.kieu !== 'gian_hen_gio') return false;
  const r2 = R(v(88, { sGianNghi: g1.nghi_phut })), g2 = r2.dbg.N.gian && r2.dbg.N.gianInfo;
  return r2.dbg.S.gianInfo && r2.dbg.S.gianInfo.nghi_phut === g1.nghi_phut && (!g2 || (g2.kieu === 'gian_hen_gio' && g2.am <= 90 + 1e-6)); });
t('Soát v1 gợi ý: lõi chỉ gắn cờ "ẩm 85–90%" khi ẩm thật trên 85%; simulate nhận gian_phi (giàn hẹn giờ ấm hơn liên tục)', () => {
  const h = C.house({ fans: { vfd: false }, heater: { kw: 40 } });
  for (let d = 25; d <= 45; d += 5) for (let T = 28; T <= 38; T += 2) for (let RH = 50; RH <= 95; RH += 5) { const o = C.recommend(h, d, T, RH); if (o.gian && o.gian.am_85_90 && Math.max(o.khi.rh_giua, o.khi.rh_dau_quat) <= 85) return false; }
  const a = C.simulate(h, 35, 33, 70, { mode: 'tunnel', so_quat: 9, gian: true }), b = C.simulate(h, 35, 33, 70, { mode: 'tunnel', so_quat: 9, gian: true, gian_phi: 0.7 });
  return b.dau_quat > a.dau_quat + 0.3 && b.rh_dau_quat < a.rh_dau_quat; });

/* ---- Soát độc lập vòng 2 (14.102): mỗi ca đỏ trên aadfbd4 ---- */
t('Soát V2-C1a gà có dấu hiệu nóng, 5/9 quạt tunnel + giàn, ẩm đo 87%, ngoài 30°C/75% → phải thêm quạt (01ff130 ra 6 quạt; HEAD giữ 5 "đã hết cách")', () => {
  const r = R({ mode: 'tunnel', seg: { segGa: 'nong' }, vals: { age: 35, sN: 5, sGian: true, mT: 22, mR: 87, oT: 30, oR: 75 } });
  return r.dbg.N.n > 5; });
t('Soát V2-C1b 🔴 khẩn nóng, 5/9 quạt + giàn, ẩm đo 87%, ngoài 34°C/60% → phải thêm quạt, không "đã hết cách tăng làm mát"', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 5, sGian: true, mT: 31, mR: 87, oT: 34, oR: 60 } });
  return r.dbg.N.n > 5 && !/đã hết cách tăng làm mát|làm mát đã chạy tối đa/.test(r.dbg.how); });
t('Soát V2-C2 🔴 khẩn nóng, 9 quạt + giàn hẹn giờ nghỉ 20 phút, ẩm 72% (≤ 85) → phải khuyên giàn liên tục / rút nghỉ, không "Đã hết khả năng thiết bị"', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, sGianNghi: 20, mT: 29, mR: 72, oT: 34, oR: 50 } });
  const g = r.dbg.N.gianInfo; return r.dbg.N.gian && (!g || g.kieu !== 'gian_hen_gio' || g.nghi_phut < 20) && !/Đã hết khả năng thiết bị/.test(txt(r)); });
t('Soát V2-N1 gà 8 ngày đang NÓNG (32°C, 🔴), không máy sưởi (kW 0), ngoài 26°C, CO₂ 5.000 → đủ lưu lượng CO₂ (01ff130: 15.483), không giới hạn 1 nấc', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 8, sN: 1, sT1: 60, sT2: 240, mT: 32, mR: 65, mCO2: 5000, oT: 26, oR: 70 } }, { kw: 0 });
  return r.dbg.phia === 'nong' && r.dbg.qN >= r.dbg.qS * (5000 - 420) / 2380 * 0.98; });
t('Soát V2-N2 giàn hẹn giờ nghỉ 30 phút, số đo Kestrel đúng như mô hình hẹn giờ (đầu giàn 29,5°C) → không chẩn đoán "giàn kém", không ghi hiệu suất giàn 0,54 vào hồ sơ', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, sGianNghi: 30, mT: 30.2, mR: 72, mTp: 29.5, mTf: 30.9, oT: 34, oR: 50 } });
  const t = txt(r); return !/hiệu suất giàn thấp/.test(t) && !/Hiệu suất giàn đo được 0,5/.test(t); });

/* ---- Soát độc lập vòng 3 (14.102): mỗi ca đỏ trên 8411644 ---- */
t('Soát V3-N1 9 quạt + giàn hẹn giờ nghỉ 20, ngoài 34°C/50%, đo 29°C/72% → dòng "nên chạy" giàn không được hiện "undefined"', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, sGianNghi: 20, mT: 29, mR: 72, oT: 34, oR: 50 } });
  return !/undefined/.test(r.html) && !/undefined/.test(r.share || ''); });
t('Soát V3-N2 9 quạt + giàn hẹn giờ nghỉ 40, ngoài 33°C/70%, đo 32,6°C/83% (🔴 nóng) → không khuyên giàn LIÊN TỤC khi chính mô hình ghép số đo dự báo ẩm > 85%', () => { const h = C.house({ W: 14, L: 90, H: 2, N: 12600, fans: { n: 9, vfd: false, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 }, heater: { kw: 40 }, inlets: { n: 20, len: 1.2, type: 3000 }, tight: 10 });
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, sGianNghi: 40, mT: 32.6, mR: 83, oT: 33, oR: 70 } });
  const Q = C.tunQ(h, 9, 50), phiS = C.phiTuNghi(h, Q, 33, 70, 40), bias = 83 - C.gianTheoPhi(h, 35, 33, 70, Q, phiS).Ri, p1 = C.gianTheoPhi(h, 35, 33, 70, Q, 1);
  const am1 = Math.max(p1.Ri, p1.Rf) + bias, g = r.dbg.N.gianInfo;
  console.log('     ẩm dự báo khi giàn liên tục ≈', am1.toFixed(1), '% · app khuyên', g && g.kieu);
  return !(r.dbg.N.gian && g && g.kieu === 'gian_lien_tuc' && am1 > 85); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll, T };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
