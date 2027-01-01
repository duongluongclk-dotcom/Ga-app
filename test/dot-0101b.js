// Đợt 1/1/2027 lần 2 (hồ sơ 14.118 → 14.119, anh duyệt 1/1 "duyệt"): bản 2027-01-01.2.
// R-G2 trong lượt kiểm: trời lạnh, ẩm đo > ẩm mục tiêu theo tuổi + 5% hoặc NH₃ 10–19, gà không nóng, không nồm, trạng thái khớp
// → tăng gió 1 nấc, sưởi giữ mục tiêu; trần = thấp hơn giữa mức máy sưởi giữ được mục tiêu và max(2 × sàn, 2 m³/h/kg). NH₃ ≥ 20 dùng cùng trần thải ẩm.
// Chạy: node test/dot-0101b.js [đường dẫn index.html]
const path = require('path');
const { run } = require('./luot-kiem.js');
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const S2 = { trai: 'Trại A', ten: 'A1', W: 14, L: 90, H: 2, N: 12000, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_type: 3000, tight: 10 };
const R = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}), seg: { segGa: 'dat' }, yes: true, mode: 'cua_vach' }, sc));
const T = [], t = (n, f) => T.push([n, f]);
const coKQ = r => /id="bangChay"/.test(r.html);
const how = r => (r.dbg && r.dbg.how) || '';
const rows = h => { const o = {}; for (const m of h.matchAll(/<tr class="(chg)?"><td>([^<]+)<\/td>(?:<td>([^<]*)<\/td>)?<td>([^<]*)<\/td><\/tr>/g)) o[m[2]] = { doi: !!m[1], dang: m[3], nen: m[4] }; return o; };
const T1 = s => { const m = s.match(/bật (\d+) giây/); return m ? +m[1] : null; };
const RG2 = /Trời lạnh mà /;

t('21 ngày, 12°C/88%, hẹn giờ 90/210 + sưởi, đo 23/85 → tăng 1 nấc (bật lâu hơn), giữ sưởi, câu R-G2', () => {
  const r = R({ vals: { age: 21, oT: 12, oR: 88, sN: 1, sT1: 90, sT2: 210, sSuoi: true, sInl: 20, mT: 23, mR: 85 } }), x = rows(r.html);
  return coKQ(r) && RG2.test(how(r)) && T1(x['Quạt'].nen) > 90 && /^Bật/.test(x['Sưởi'].nen); });
t('30 ngày, 10°C/90%, hẹn giờ 199/101 không sưởi, đo 22/84 → 1 quạt chạy hết + bật sưởi (trần 2 m³/h/kg)', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 1, sT1: 199, sT2: 101, sSuoi: false, sInl: 20, mT: 22, mR: 84 } }), x = rows(r.html);
  return coKQ(r) && RG2.test(how(r)) && /^1 quạt chạy hết/.test(x['Quạt'].nen) && /^Bật/.test(x['Sưởi'].nen); });
t('30 ngày, 1 quạt + sưởi, đo 21/84, không biến tần → giữ 1 quạt (2 quạt vượt trần), báo đã ở mức cao nhất + kiểm nền / núm uống', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 1, sSuoi: true, sGianHe: false, sInl: 20, mT: 21, mR: 84 } }), x = rows(r.html);
  return coKQ(r) && /^1 quạt chạy hết/.test(x['Quạt'].nen) && /mức cao nhất cho phép/.test(how(r)) && /núm uống/.test(how(r)); });
t('Nồm 20°C/97% (ngoài ≥ mục tiêu) → không áp R-G2', () => {
  const r = R({ vals: { age: 30, oT: 20, oR: 97, sN: 1, sT1: 199, sT2: 101, sSuoi: false, sInl: 20, mT: 21.5, mR: 88 } }); return coKQ(r) && !RG2.test(how(r)) && !/mức cao nhất cho phép/.test(how(r)); });
t('Gà há mỏ (nóng theo gà) → không áp R-G2', () => {
  const r = R({ seg: { segGa: 'nong' }, vals: { age: 21, oT: 12, oR: 88, sN: 1, sT1: 90, sT2: 210, sSuoi: true, sInl: 20, mT: 23, mR: 85 } }); return coKQ(r) && !RG2.test(how(r)); });
t('Ẩm đo 78% ở 30 ngày (ẩm mục tiêu 75% + 5 = 80%) → không áp', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 1, sT1: 199, sT2: 101, sSuoi: false, sInl: 20, mT: 21.5, mR: 78 } }); return coKQ(r) && !RG2.test(how(r)); });
t('Chưa có kW sưởi, trời lạnh cần sưởi → không tăng gió, báo "chưa có thông số máy sưởi"', () => {
  const r = R({ vals: { age: 21, oT: 8, oR: 85, sN: 1, sT1: 90, sT2: 210, sSuoi: true, sInl: 20, mT: 22.5, mR: 86 } }, { kw: '' }), x = rows(r.html);
  return coKQ(r) && !RG2.test(how(r)) && /chưa có thông số máy sưởi/.test(how(r)) && T1(x['Quạt'].nen) <= 90; });
t('NH₃ 15, 14 ngày, ẩm 70% (không cao) → vẫn tăng 1 nấc, câu nêu NH₃', () => {
  const r = R({ vals: { age: 14, oT: 10, oR: 85, sN: 1, sT1: 60, sT2: 240, sSuoi: true, sInl: 20, mT: 24, mR: 70, mNH3: 15 } }), x = rows(r.html);
  return coKQ(r) && RG2.test(how(r)) && /NH₃ 15/.test(how(r)) && T1(x['Quạt'].nen) > 60; });
t('NH₃ 25, 37 ngày, 1 quạt (~2 × sàn) → khí độc tăng 1 nấc quá 2 × sàn tới trần 2 m³/h/kg: 2 quạt', () => {
  const r = R({ vals: { age: 37, oT: 12, oR: 80, sN: 1, sSuoi: false, sInl: 20, mT: 21, mR: 75, mNH3: 25 } }), x = rows(r.html);
  return coKQ(r) && /^2 quạt/.test(x['Quạt'].nen); });
t('Trạng thái không khớp (3 quạt + sưởi 40 kW + hé giàn, đo 21/84) → không áp R-G2', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 3, sSuoi: true, sGianHe: true, sInl: 20, mT: 21, mR: 84 } }); return coKQ(r) && /Trạng thái không khớp/.test(how(r)) && !RG2.test(how(r)); });
t('Đang tunnel → không áp R-G2', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, oT: 12, oR: 90, sN: 1, sSuoi: false, mT: 21.5, mR: 86 } }); return coKQ(r) && !RG2.test(how(r)); });
t('Sưởi máy nhỏ 10 kW, 30 ngày, hẹn giờ 199/101 + sưởi, đo 21/86 → tăng không vượt mức máy sưởi giữ được', () => {
  const r = R({ vals: { age: 30, oT: 8, oR: 85, sN: 1, sT1: 199, sT2: 101, sSuoi: true, sInl: 20, mT: 21, mR: 86 } }, { kw: 10 }), x = rows(r.html);
  return coKQ(r) && !/^1 quạt chạy hết/.test(x['Quạt'].nen) && /máy sưởi 10 kW/.test(how(r)); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
