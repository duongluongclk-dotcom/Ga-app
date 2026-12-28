// Đợt 28/12 trưa (hồ sơ 14.116, anh duyệt 28/12 "duyệt"): bản 2026-12-28.2 — gió vượt sức chứa cửa vách đi qua giàn hé.
// A: luật đầu giàn (như chuồng ống) cho cả chuồng cửa lật; đầu giàn lạnh, gà không nóng → bớt quạt về sức chứa cửa vách, đóng giàn.
// B: đang hé giàn + sưởi mà vượt sức chứa → không "giữ"; sưởi chỉ giữ nếu ở lượng gió mới vẫn cần (canSuoi).
// Chạy: node test/dot-2812b.js [đường dẫn index.html]
const path = require('path');
const { run } = require('./luot-kiem.js');
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const C = require(path.join(__dirname, '../climate-core.js'));
const S2 = { trai: 'Trại A', ten: 'A1', W: 14, L: 90, H: 2, N: 12000, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_type: 3000, tight: 10 };
const ONG = { inl_kieu: 'ong', ong_d: 110, ong_n: 240, inl_n: null };
const R = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}), seg: { segGa: 'dat' }, yes: true }, sc));
const T = [], t = (n, f) => T.push([n, f]);
const coKQ = r => /id="bangChay"/.test(r.html);
const txt = r => r.html.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const rows = h => { const o = {}; for (const m of h.matchAll(/<tr class="(chg)?"><td>([^<]+)<\/td>(?:<td>([^<]*)<\/td>)?<td>([^<]*)<\/td><\/tr>/g)) o[m[2]] = { doi: !!m[1], dang: m[3], nen: m[4] }; return o; };
const H = C.house({ W: 14, L: 90, H: 2, N: 12000, fans: { n: 9, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 }, inlets: { n: 20, type: 3000 }, heater: { kw: 40 } });
const lanh = { age: 30, oT: 18, oR: 70, sN: 3, sSuoi: true, mT: 22.3, mR: 60 };
/* dòng Cửa vách nói "mở thêm gió qua giàn" thì dòng Giàn phải là hé giàn (và ngược lại với "vừa quá sức chứa") */
const khop = r => { const x = rows(r.html), c = (x['Cửa vách'] || x['Ống gió vách'] || {}).nen || '', g = (x['Giàn / phun'] || {}).nen || '';
  if (/mở thêm gió qua giàn|qua giàn hé|giữ giàn hé/.test(c)) return /Hé giàn/.test(g); return true; };

t('A: S2 đang tunnel 3 quạt + sưởi, gà 30 ngày, ngoài 18°C, Đồng ý → 2 quạt, không hé giàn, tắt sưởi; dòng Cửa vách không bảo mở gió qua giàn', () => {
  const r = R({ mode: 'tunnel', vals: lanh }), x = rows(r.html);
  return coKQ(r) && /^2 quạt/.test(x['Quạt'].nen) && !/Hé giàn/.test(x['Giàn / phun'].nen) && x['Sưởi'].nen === 'Tắt' && !/mở thêm gió qua giàn/.test(x['Cửa vách'].nen) && khop(r); });
t('B: S2 cửa vách 3 quạt + hé giàn + sưởi, trong mục tiêu → không "giữ": 2 quạt, Đóng giàn, tắt sưởi', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({}, lanh, { sGianHe: true, sInl: 20 }) }), x = rows(r.html);
  return coKQ(r) && /^2 quạt/.test(x['Quạt'].nen) && /Đóng giàn/.test(x['Giàn / phun'].nen) && x['Sưởi'].nen === 'Tắt' && !/Giữ cách đang chạy/.test(txt(r)); });
t('A: ngoài 24°C, gà 30 ngày nóng, 3 quạt + hé giàn → đầu giàn đạt: giữ / thêm gió qua giàn, hai dòng khớp', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 30, oT: 24, oR: 70, sN: 3, sGianHe: true, sInl: 20, mT: 24, mR: 65 } }), x = rows(r.html);
  return coKQ(r) && /Hé giàn/.test(x['Giàn / phun'].nen) && /mở thêm gió qua giàn/.test(x['Cửa vách'].nen) && khop(r); });
t('A: chuồng ống 240, cùng ca lạnh → không bớt về 1 quạt (1 quạt không sưởi ~26°C, gà nóng); 2 quạt, giàn theo R-M7, có cảnh báo đầu giàn', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({}, lanh, { sGianHe: true, sInl: 240 }) }, ONG), x = rows(r.html);
  return coKQ(r) && /^2 quạt/.test(x['Quạt'].nen) && /đầu giàn lạnh|đầu giàn sẽ lạnh/.test(txt(r)) && khop(r); });
t('A: số quạt sau khi bớt không làm gà nóng (mô phỏng không sưởi ≤ mục tiêu + vùng trên)', () => {
  const r = R({ mode: 'tunnel', vals: lanh }), N = r.dbg.N, s = C.simulate(H, 30, 18, 70, { mode: N.fam, so_quat: N.n, hz: 50, suoi: false });
  return s.t <= C.target(30, s.rh) + C.upperBand(30); });
t('A: CO₂ 3.200 ppm (khí độc) → không bớt quạt theo sức chứa cửa vách', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({}, lanh, { sGianHe: true, sInl: 20, mCO2: 3200 }) }), x = rows(r.html);
  return coKQ(r) && !/^[12] quạt/.test(x['Quạt'].nen); });
t('Bất biến: quét tuổi × thời tiết × số quạt — dòng Cửa vách nói gió qua giàn thì dòng Giàn là hé giàn', () => {
  for (const [d, To, mT] of [[21, 14, 23], [30, 18, 22], [30, 24, 24], [35, 28, 26], [10, 20, 28]]) for (const n of [2, 3, 4]) for (const he of [false, true]) {
    const r = R({ mode: 'cua_vach', vals: { age: d, oT: To, oR: 70, sN: n, sGianHe: he, sInl: 20, mT, mR: 65 } }); if (!coKQ(r) || !khop(r)) return false; }
  return true; });

/* ---- soát 28.2 v1 (bài của người soát, đỏ ở afd6e9c) ---- */
t('Soát v1 Chặn: bớt quạt không làm giữa chuồng nóng theo dự kiến neo số đo (30 ngày, 18°C, 4 quạt, đo 22,4/62, gà đạt)', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 30, oT: 18, oR: 70, sN: 4, sInl: 20, mT: 22.4, mR: 62 } }), dk = r.duKien;
  return coKQ(r) && !(r.dbg.N.n < 4 && dk && dk.lv && dk.lv.phia === 'nong' && dk.lv.lech > C.upperBand(30)); });
t('Soát v1 Chặn: CO₂ 2.900 ppm (👁) → không bớt gió tới mức cân bằng khối lượng đưa CO₂ ≥ 3.000 (ca gốc + hé giàn)', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({}, lanh, { sGianHe: true, sInl: 20, mCO2: 2900 }) });
  return coKQ(r) && 420 + (2900 - 420) * r.dbg.qS / r.dbg.qN < 3000; });
t('Soát v1 Nên sửa: hé giàn + sưởi, gà đạt, vượt sức chứa (21 ngày, 23°C, 4 quạt, 24,5/62) → không "giữ", tắt sưởi (không sưởi đã ấm hơn MT)', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 21, oT: 23, oR: 70, sN: 4, sGianHe: true, sSuoi: true, sInl: 20, mT: 24.5, mR: 62 } }), x = rows(r.html);
  return coKQ(r) && !r.dbg.N.keep && x['Sưởi'].nen === 'Tắt'; });
t('Soát v1 Nên sửa: kết luận không nói "giữ cách đang chạy" khi bảng tô đổi (21 ngày, 23°C, 3 quạt, giàn đóng, 23,4/62)', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 21, oT: 23, oR: 70, sN: 3, sInl: 20, mT: 23.4, mR: 62 } }), x = rows(r.html);
  return coKQ(r) && !(/giữ cách đang chạy/.test(r.dbg.how) && Object.values(x).some(v => v.doi)); });
t('Soát v1 Nên sửa: ống 340, gà nóng, 2 quạt + hé giàn → kết luận nói "qua giàn hé" thì dòng Giàn là Hé giàn', () => {
  const r = R({ mode: 'cua_vach', seg: { segGa: 'nong' }, vals: { age: 30, oT: 18, oR: 70, sN: 2, sGianHe: true, sInl: 340, mT: 23.5, mR: 62 } }, { inl_kieu: 'ong', ong_d: 110, ong_n: 340, inl_n: null }), x = rows(r.html);
  return coKQ(r) && (!/qua giàn hé/.test(r.dbg.how) || /Hé giàn/.test(x['Giàn / phun'].nen)); });

/* ---- soát 28.2 v2 ---- */
const padEx = (To, RHo, d, q, cap) => Math.max(0, -2 - (C.feel(To, (q - cap) / (28 * 3600), d) - C.target(d, RHo)));
t('Soát v2 Chặn: số đo lệch dự báo quá lớn, giàn đang đóng, ngoài 12°C → không bảo mở giàn hé vào đầu giàn lạnh', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 30, oT: 12, oR: 90, sN: 3, sInl: 20, mT: 19, mR: 85 } }); return coKQ(r) && !/Hé giàn/.test(rows(r.html)['Giàn / phun'].nen); });
t('Soát v2 Chặn: gà rải đều, số tính 👁 nóng (ngoài 10°C/90%, 30 ngày, 3 quạt + sưởi, 21/84) → không mở giàn hé khi đầu giàn lạnh hơn phần nóng', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 30, oT: 10, oR: 90, sN: 3, sSuoi: true, sInl: 20, mT: 21, mR: 84 } }), g = rows(r.html)['Giàn / phun'];
  const hot = Math.max(0, r.dbg.cn - r.dbg.mt - C.upperBand(30)), pad = padEx(10, 90, 30, r.dbg.qN, 78652);
  return coKQ(r) && !(/Hé giàn/.test(g.nen) && pad > hot + 0.05); });
t('Bất biến: ống — kết luận "không hé giàn" thì dòng Giàn không phải hé giàn (240 ống, 3 quạt + hé giàn + sưởi, lạnh)', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({}, lanh, { sGianHe: true, sInl: 240 }) }, ONG), x = rows(r.html);
  return coKQ(r) && !(/không hé giàn/.test(r.dbg.how) && /Hé giàn/.test(x['Giàn / phun'].nen)) && !(/qua giàn hé/.test(r.dbg.how) && !/Hé giàn/.test(x['Giàn / phun'].nen)); });

/* ---- soát 28.2 v3 ---- */
t('Soát v3 Chặn: giàn đang đóng, 4 quạt, 30 ngày, ngoài 18°C, 21,8/62 → bớt quạt thì không mở giàn mới vào đầu giàn lạnh', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 30, oT: 18, oR: 70, sN: 4, sInl: 20, mT: 21.8, mR: 62 } }), g = rows(r.html)['Giàn / phun'];
  return coKQ(r) && !(/Tắt|Đóng/.test(g.dang) && /Hé giàn/.test(g.nen)); });
t('Soát v3 Nên sửa: giàn hé sẵn, số tính 👁 nóng 0,7°C, đầu giàn lạnh 8°C (10°C/90%, 3 quạt + sưởi, 21/84) → không giữ giàn hé', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 30, oT: 10, oR: 90, sN: 3, sSuoi: true, sGianHe: true, sInl: 20, mT: 21, mR: 84 } }), g = rows(r.html)['Giàn / phun'];
  const hot = Math.max(0, r.dbg.cn - r.dbg.mt - C.upperBand(30)), pad = padEx(10, 90, 30, r.dbg.qN, 78652);
  return coKQ(r) && !(/Hé giàn/.test(g.nen) && pad > hot + 0.05) && !/gà đang nóng/.test(r.dbg.how); });
t('Bất biến: giàn đang đóng, không khí đo, đầu giàn lạnh → không có ca nào mở giàn mới (quét tuổi × thời tiết × số quạt)', () => {
  for (const [d, To, mT] of [[21, 12, 22], [30, 10, 21], [30, 18, 22], [30, 18, 24], [35, 14, 20]]) for (const n of [3, 4, 5]) for (const suoi of [false, true]) {
    const r = R({ mode: 'cua_vach', vals: { age: d, oT: To, oR: 75, sN: n, sSuoi: suoi, sInl: 20, mT, mR: 65 } }); if (!coKQ(r)) return false;
    const g = rows(r.html)['Giàn / phun'], ok = C.feel(To, Math.max(0, (r.dbg.qN - 78652)) / (28 * 3600), d) - C.target(d, 75) >= -2;
    if (!ok && /Hé giàn/.test(g.nen)) return false; }
  return true; });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
