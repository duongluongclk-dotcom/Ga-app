// Đợt 27/12 tối (hồ sơ 14.113, anh duyệt 27/12): cửa gió vách bằng ống tròn xuyên vách (ống PVC Ø110, thẳng, ngang sát trần,
// đối xứng hai bên, bịt nắp khi không dùng; không có cửa lật; chuyển tiếp có hé giàn; tunnel bịt kín). Hệ số chảy ống 0,75 (quy ước).
// Chạy: node test/dot-2712c.js [đường dẫn index.html]
const fs = require('fs'), path = require('path');
const { run } = require('./luot-kiem.js');
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const HTML = fs.readFileSync(F, 'utf8');
const C = require(path.join(__dirname, '../climate-core.js'));
const ONG = { trai: 'Trại A', ten: 'A2', W: 14, L: 90, H: 2, N: 12000, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_kieu: 'ong', ong_d: 110, ong_n: 240, inl_type: 3000, tight: 10 };
const R = (sc, p) => { const r = run(F, Object.assign({ prof: Object.assign({}, ONG, p || {}) }, sc)); r.msg = (r.msg || '').replace(/&quot;/g, '"'); return r; };
const T = [], t = (n, f) => T.push([n, f]);
const coKQ = r => /id="bangChay"/.test(r.html);
const txt = r => r.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const rows = h => { const o = {}; for (const m of h.matchAll(/<tr class="(chg)?"><td>([^<]+)<\/td>(?:<td>([^<]*)<\/td>)?<td>([^<]*)<\/td><\/tr>/g)) o[m[2]] = { doi: !!m[1], dang: m[3], nen: m[4] }; return o; };
const lanh = { age: 10, sN: 1, sT1: 120, sT2: 180, sSuoi: true, oT: 14, oR: 80, mT: 28, mR: 70 };

t('Ống: hệ số chảy 0,75 có ghi nguồn (ASHRAE fitting 1-1 + 2-1) và là quy ước', () => /CD_ONG = 0\.75/.test(HTML) && /ASHRAE fitting 1-1/.test(HTML) && /quy ước, cần hiệu chuẩn/.test(HTML));
t('Ống: 1 ống Ø110 ở 29 Pa ≈ 160 m³/h (lòng 104 mm, hệ số 0,75)', () => { const a = Math.PI * 0.052 * 0.052, q = 0.75 * a * Math.sqrt(2 * 29 / 1.2) * 3600; return Math.abs(q - 160) < 3; });
t('Ống: bảng ghi dòng "Ống gió vách", khuyên số ống mỗi bên, tổng chẵn, ≤ tổng ống, áp ~ áp ném gió', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({ sInl: 100 }, lanh) }), c = rows(r.html)['Ống gió vách'];
  const m = c && c.nen.match(/Mở (\d+) ống mỗi bên \(tổng (\d+)\/240\) · bịt (\d+) ống mỗi bên · ~(\d+) Pa/);
  return coKQ(r) && m && +m[2] === 2 * +m[1] && +m[2] % 2 === 0 && +m[2] <= 240 && 2 * +m[3] + +m[2] === 240 && Math.abs(+m[4] - C.house({ W: 14 }).Pthrow) <= 3; });
t('Ống: số ống mở lệch ≤ 10% so khuyến cáo → không tô đổi', () => {
  const r0 = R({ mode: 'cua_vach', vals: Object.assign({ sInl: 100 }, lanh) }), n = +(rows(r0.html)['Ống gió vách'].nen.match(/tổng (\d+)/) || [])[1];
  const r = R({ mode: 'cua_vach', vals: Object.assign({ sInl: n + 6 }, lanh) }); return n > 0 && !rows(r.html)['Ống gió vách'].doi; });
t('Ống: tổng ống ít (60) → "Mở hết 60 ống · còn thiếu", gợi ý hé giàn (bơm tắt) hoặc lắp thêm ống', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({ sInl: 60 }, lanh) }, { ong_n: 60 }); return /Mở hết 60 ống · ⚠ còn thiếu: cần ~\d+ ống/.test(r.html) && /hé giàn lấy gió \(bơm tắt\) hoặc lắp thêm ống/.test(r.html); });
t('Ống: chưa có tổng số ống → vẫn tính, ghi "chưa có tổng số ống" + mục thiếu thông số "tổng số ống"', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({ sInl: 100 }, lanh) }, { ong_n: null }); return coKQ(r) && /chưa có tổng số ống/.test(r.html) && /tổng số ống/.test(txt(r)) && !/số cửa vách thực/.test(txt(r)); });
t('Ống: ghi 300 ống mở khi hồ sơ 240 → báo, không tính; "2,5" ống → báo số nguyên', () => {
  const a = R({ mode: 'cua_vach', vals: Object.assign({}, lanh, { sInl: 300 }) }), b = R({ mode: 'cua_vach', vals: Object.assign({}, lanh, { sInl: '2,5' }) });
  return /hồ sơ chỉ có 240 ống/.test(a.msg) && !coKQ(a) && /ống đang mở \(số ống, cái\): "2,5" phải là số nguyên/.test(b.msg) && !coKQ(b); });
t('Ống: tunnel → "Bịt kín hết ống"', () => { const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, oT: 33, oR: 60, mT: 31, mR: 65 } }); return /Bịt kín hết ống/.test((rows(r.html)['Ống gió vách'] || {}).nen || ''); });
t('Ống: gió trong miệng ống 5,2 m/s → áp ~29 Pa (K = 1/0,75²); cửa lật gió khe như cũ', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({ sInl: 100, mKhe: '5,2' }, lanh) }), b = run(F, { prof: Object.assign({}, ONG, { inl_kieu: 'cua', inl_n: 20 }), mode: 'cua_vach', vals: Object.assign({ mKhe: '5,2' }, lanh) });
  return /Gió trong miệng ống 5,2 m\/s → áp ~29 Pa/.test(txt(r)) && /Gió khe cửa 5,2 m\/s → áp ~18 Pa/.test(txt(b)); });
t('Ống: ngoài < 20°C → nhắc đo gió tầm lưng gà cách vách 1–3 m', () => /Ống thổi ngang: đo gió tầm lưng gà cách vách 1–3 m/.test(txt(R({ mode: 'cua_vach', vals: Object.assign({ sInl: 100 }, lanh) }))));
t('Ống: chuồng cửa lật vẫn ghi "Cửa vách" và kiểu cửa lật (không đổi)', () => {
  const r = run(F, { prof: Object.assign({}, ONG, { inl_kieu: 'cua', inl_n: 20 }), mode: 'cua_vach', vals: Object.assign({ sInl: 10 }, lanh) }); return /<td>Cửa vách<\/td>/.test(r.html) && !/Ống gió vách/.test(r.html) && /10 cửa mở/.test(r.html); });
t('Hé giàn: ghi "giàn đang hé" mà luật không cần gió qua giàn → dòng giàn "Hé giàn → Đóng giàn (bơm tắt)", có lưu ý', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({ sInl: 100, sGianHe: true }, lanh) }), g = rows(r.html)['Giàn / phun'];
  return g && g.doi && /Hé giàn lấy gió/.test(g.dang) && /Đóng giàn \(bơm tắt\)/.test(g.nen) && /Đang hé giàn lấy gió/.test(txt(r)); });
t('Hé giàn: cửa vách hết sức chứa (mô hình gió qua giàn) → dòng giàn khuyên "Hé giàn lấy gió (bơm tắt)"', () => {
  const r = run(F, { prof: Object.assign({}, ONG, { inl_kieu: 'cua', inl_n: 20 }), mode: 'cua_vach', vals: { age: 21, sN: 2, oT: 24, oR: 75, mT: 26, mR: 70 } }), g = rows(r.html)['Giàn / phun'];
  return g && g.doi && /Hé giàn lấy gió \(bơm tắt\)/.test(g.nen); });
t('Hồ sơ: chọn kiểu ống ẩn ô cửa lật (số cửa, dài, độ mở, loại) và hiện ô ống; ô chọn lưu chữ (không thành NaN)', () =>
  /for \(const k of \['ong_d', 'ong_n'\]\)/.test(HTML) && /for \(const k of \['inl_n', 'inl_len', 'inl_max', 'inl_type'\]\)/.test(HTML) && /moi\[k\] = isNaN\(\+e\.value\) \? e\.value : \+e\.value/.test(HTML));

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
