// Đợt 1/1/2027 (hồ sơ 14.117, anh duyệt 1/1 "duyệt"): bản 2027-01-01.1.
// Mục 1: đang sưởi, có kW — nhiệt đo cao hơn mức máy sưởi chạy hết công suất nâng được > 4°C ở lưu lượng đã khai → "trạng thái không khớp", kiểm 6 điểm, không đổi giàn / số quạt.
// Điểm 1: R-M7 thu hẹp — giàn chỉ hé khi đóng thì gió dưới sàn khí hoặc khí đo ≥ mức theo dõi. Điểm 2: chọn số quạt theo phần vượt lớn nhất nhỏ nhất.
// Điểm 3: trời lạnh, gà rải đều, số tính nóng chỉ do ẩm > 70% → không coi là nóng: giữ sưởi, gió ≤ 2 × sàn.
// Chạy: node test/dot-0101.js [đường dẫn index.html]
const path = require('path');
const { run } = require('./luot-kiem.js');
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const C = require(path.join(__dirname, '../climate-core.js'));
const S2 = { trai: 'Trại A', ten: 'A1', W: 14, L: 90, H: 2, N: 12000, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_type: 3000, tight: 10 };
const R = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}), seg: { segGa: 'dat' }, yes: true }, sc));
const T = [], t = (n, f) => T.push([n, f]);
const coKQ = r => /id="bangChay"/.test(r.html);
const txt = r => r.html.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const rows = h => { const o = {}; for (const m of h.matchAll(/<tr class="(chg)?"><td>([^<]+)<\/td>(?:<td>([^<]*)<\/td>)?<td>([^<]*)<\/td><\/tr>/g)) o[m[2]] = { doi: !!m[1], dang: m[3], nen: m[4] }; return o; };
const vd = { age: 30, oT: 10, oR: 90, sN: 3, sSuoi: true, sGianHe: true, sInl: 20, mT: 21, mR: 84 };

t('Mục 1: ca ví dụ (10°C/90%, 30 ngày, 3 quạt + sưởi 40 kW + hé giàn, đo 21/84) → "Trạng thái không khớp", kiểm 6 điểm, không đổi số quạt / giàn', () => {
  const r = R({ mode: 'cua_vach', vals: vd }), x = rows(r.html);
  return coKQ(r) && /Trạng thái không khớp/.test(r.dbg.how) && /id="k6Box"/.test(r.html) && !x['Quạt'].doi && /^3 quạt/.test(x['Quạt'].nen) && /Hé giàn/.test(x['Giàn / phun'].nen); });
t('Mục 1: cùng thời tiết, 1 quạt liên tục + sưởi 40 kW, đo 21/84 (khớp vật lý) → không báo không khớp', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({}, vd, { sN: 1, sGianHe: false }) }); return coKQ(r) && !/Trạng thái không khớp/.test(r.dbg.how); });
t('Mục 1: chưa có kW sưởi → không kiểm năng lượng (không báo không khớp)', () => {
  const r = R({ mode: 'cua_vach', vals: vd }, { kw: '' }); return coKQ(r) && !/Trạng thái không khớp/.test(r.dbg.how); });
t('Mục 1: ca gốc 14.116 (18°C, 3 quạt tunnel + sưởi 40 kW, 22,3°C) lệch ~1°C → không báo không khớp', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, oT: 18, oR: 70, sN: 3, sSuoi: true, mT: 22.3, mR: 60 } }); return coKQ(r) && !/Trạng thái không khớp/.test(r.dbg.how); });

t('Điểm 3: 10°C/90%, 30 ngày, 1 quạt + sưởi, đo 21/84, gà rải đều → không coi là nóng: giữ sưởi, không thêm quạt, có câu "chỉ vì ẩm"', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({}, vd, { sN: 1, sGianHe: false }) }), x = rows(r.html);
  return coKQ(r) && /^Bật/.test(x['Sưởi'].nen) && /^1 quạt/.test(x['Quạt'].nen) && /chỉ vì ẩm/.test(txt(r)) && !/Hé giàn/.test(x['Giàn / phun'].nen); });
t('Điểm 3: sưởi 150 kW, 2 quạt + sưởi, đo 21/84 (khớp) → gió về ≤ ~2 × sàn (1 quạt), giữ sưởi', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({}, vd, { sN: 2, sGianHe: false }) }, { kw: 150 }), x = rows(r.html);
  return coKQ(r) && !/Trạng thái không khớp/.test(r.dbg.how) && /^1 quạt/.test(x['Quạt'].nen) && /^Bật/.test(x['Sưởi'].nen); });
t('Điểm 3: gà há mỏ (nóng theo gà) → không áp ngoại lệ ẩm', () => {
  const r = R({ mode: 'cua_vach', seg: { segGa: 'nong' }, vals: Object.assign({}, vd, { sN: 1, sGianHe: false }) }); return coKQ(r) && !/chỉ vì ẩm/.test(txt(r)); });

t('Điểm 1: cửa lật 20 cửa, 30 ngày, 18°C, 3 quạt + hé giàn, gà đạt, đầu giàn lạnh, đóng giàn vẫn trên sàn → đóng giàn', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 30, oT: 18, oR: 70, sN: 3, sGianHe: true, sInl: 20, mT: 22.3, mR: 60 } }), x = rows(r.html);
  return coKQ(r) && /Đóng giàn/.test(x['Giàn / phun'].nen); });
t('Điểm 1: cùng ca, CO₂ đo 2.700 → giữ giàn hé (sàn khí ưu tiên), không bớt quạt', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 30, oT: 18, oR: 70, sN: 3, sGianHe: true, sInl: 20, mT: 22.3, mR: 60, mCO2: 2700 } }), x = rows(r.html);
  return coKQ(r) && /Hé giàn/.test(x['Giàn / phun'].nen) && /^3 quạt/.test(x['Quạt'].nen); });
t('Điểm 1: chuồng ít cửa (6 cửa) — sức chứa ở 37 Pa dưới sàn khí → đóng giàn thì thiếu khí → giữ giàn hé + cảnh báo', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 35, oT: 14, oR: 75, sN: 2, sGianHe: true, sInl: 6, mT: 21, mR: 65 } }, { inl_n: 6 }), x = rows(r.html);
  const h = C.house({ W: 14, L: 90, H: 2, N: 12000, fans: { n: 9, Qmin: 40700 }, inlets: { n: 6, type: 3000 } }), san = C.recommend(h, 35, 14, 75).san.Q;
  return coKQ(r) && (h.inletCapQ * Math.sqrt(37 / h.Pthrow) >= san || /Hé giàn/.test(x['Giàn / phun'].nen)); });
t('Bất biến: không có ca nào mở giàn mới vào đầu giàn lạnh khi không có khí đo và đóng giàn vẫn trên sàn (quét)', () => {
  for (const [d, To, mT] of [[21, 12, 22], [30, 10, 21], [30, 18, 22], [35, 14, 20]]) for (const n of [2, 3, 4]) for (const he of [false, true]) {
    const r = R({ mode: 'cua_vach', vals: { age: d, oT: To, oR: 75, sN: n, sGianHe: he, sInl: 20, mT, mR: 65 } }); if (!coKQ(r)) return false;
    const g = rows(r.html)['Giàn / phun'], ok = C.feel(To, Math.max(0, r.dbg.qN - 78652) / (28 * 3600), d) - C.target(d, 75) >= -2;
    if (!ok && /Hé giàn/.test(g.nen) && !/Trạng thái không khớp|lệch dự báo quá lớn/.test(r.dbg.how)) return false; }
  return true; });

/* ---- soát 1/1 v1 (bài của người soát, đỏ ở 42f3fa3) ---- */
t('Soát v1 F1a không khớp + CO₂ 3.500, giàn đang hé → giữ hé', ()=>{ const r=R({mode:'cua_vach',vals:Object.assign({},vd,{mCO2:3500})}), x=rows(r.html); return /Hé giàn/.test(x['Giàn / phun'].nen); });
t('Soát v1 F1b không khớp + NH₃ 25, giàn đang hé → giữ hé', ()=>{ const r=R({mode:'cua_vach',vals:Object.assign({},vd,{mNH3:25})}), x=rows(r.html); return /Hé giàn/.test(x['Giàn / phun'].nen); });
t('Soát v1 F2 không khớp + gà xòe cánh (21 ngày, 12°C, 3 quạt + sưởi, đo 27/70) → tắt sưởi', ()=>{ const r=R({mode:'cua_vach',seg:{segGa:'ratnong'},vals:{ age: 21, oT: 12, oR: 85, sN: 3, sSuoi: true, sGianHe: false, sInl: 20, mT: 27, mR: 70 }}), x=rows(r.html); return /^Tắt/.test(x['Sưởi'].nen); });
t('Soát v1 F3a không khớp, 3 quạt cửa vách không hé giàn, 10°C → dòng Cửa vách không khuyên mở gió qua giàn', ()=>{ const r=R({mode:'cua_vach',vals:Object.assign({},vd,{sGianHe:false,mT:19})}), x=rows(r.html); return !/mở thêm gió qua giàn/.test(x['Cửa vách'].nen); });
t('Soát v1 F3b không khớp, tunnel 3 quạt + sưởi, 10°C → về cửa vách mà dòng Cửa vách không khuyên mở giàn', ()=>{ const r=R({mode:'tunnel',vals:{ age: 30, oT: 10, oR: 90, sN: 3, sSuoi: true, mT: 21, mR: 84 }}), x=rows(r.html); return !/mở thêm gió qua giàn/.test(x['Cửa vách'].nen); });
t('Soát v1 F4 không khớp → không khuyên hạ nhiệt độ đặt sưởi theo số đo đang bị nghi', ()=>{ const r=R({mode:'cua_vach',vals:vd}); return /k6Box/.test(r.html) && !/hạ nhiệt độ đặt/.test(txt(r)); });
t('Soát v1 F5 (có từ 8c6115a) gà dồn cục, 14 ngày, 22°C, 8 cửa, 3 quạt + sưởi, đo 24/75 → không tắt sưởi', ()=>{ const r=R({mode:'cua_vach',seg:{segGa:'lanh'},vals:{age:14,oT:22,oR:80,sN:3,sGianHe:false,sSuoi:true,sInl:8,mT:24,mR:75}},{inl_n:8}), x=rows(r.html); return /^Bật/.test(x['Sưởi'].nen); });

/* ---- soát 1/1 v2 ---- */
t('Soát v2 V2-1 không khớp (3 quạt + sưởi, giàn đóng, 10°C, đo 21/84) + CO₂ 2.700 → không mở giàn mới, không tắt sưởi', ()=>{ const r=R({mode:'cua_vach',vals:{age:30,oT:10,oR:90,sN:3,sSuoi:true,sGianHe:false,sInl:20,mT:21,mR:84,mCO2:2700}}), x=rows(r.html); return /^Tắt/.test(x['Giàn / phun'].nen) && /^Bật/.test(x['Sưởi'].nen); });
t('Soát v2 V2-2 khớp (1 quạt + sưởi, 10°C/90%, đo 21/84, gà rải đều) + CO₂ 2.700 → không tắt sưởi vì "nóng" chỉ do ẩm', ()=>{ const r=R({mode:'cua_vach',vals:{age:30,oT:10,oR:90,sN:1,sSuoi:true,sInl:20,mT:21,mR:84,mCO2:2700}}), x=rows(r.html); return /^Bật/.test(x['Sưởi'].nen); });
t('Soát v2 V2-2b như trên, NH₃ 12 → không tắt sưởi', ()=>{ const r=R({mode:'cua_vach',vals:{age:30,oT:10,oR:90,sN:1,sSuoi:true,sInl:20,mT:21,mR:84,mNH3:12}}), x=rows(r.html); return /^Bật/.test(x['Sưởi'].nen); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
