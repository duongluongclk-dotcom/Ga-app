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

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll, T };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
