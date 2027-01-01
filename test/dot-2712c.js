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
t('Ống: 1 ống Ø110 ≈ 160 m³/h ở 29 Pa → 1 quạt cửa vách S2 cần ~140 ống (app tính, hồ sơ chuồng trung bình)', () => {
  const r = R({ mode: '', vals: { age: 21, oT: 16, oR: 80, mT: 23, mR: 70 } }); return /Mở 70 ống mỗi bên \(tổng 140\/240\)/.test(r.html); });
t('Ống: bảng ghi dòng "Ống gió vách", khuyên số ống mỗi bên, tổng chẵn, ≤ tổng ống, áp ~ áp ném gió', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({ sInl: 100 }, lanh) }), c = rows(r.html)['Ống gió vách'];
  const m = c && c.nen.match(/Mở (\d+) ống mỗi bên \(tổng (\d+)\/240\) · bịt (\d+) ống mỗi bên · ~(\d+) Pa/);
  return coKQ(r) && m && +m[2] === 2 * +m[1] && +m[2] % 2 === 0 && +m[2] <= 240 && 2 * +m[3] + +m[2] === 240 && Math.abs(+m[4] - C.house({ W: 14 }).Pthrow) <= 3; });
t('Ống: số ống mở lệch ≤ 10% so khuyến cáo → không tô đổi', () => {
  const r0 = R({ mode: 'cua_vach', vals: Object.assign({ sInl: 100 }, lanh) }), n = +(rows(r0.html)['Ống gió vách'].nen.match(/tổng (\d+)/) || [])[1];
  const r = R({ mode: 'cua_vach', vals: Object.assign({ sInl: n + 6 }, lanh) }); return n > 0 && !rows(r.html)['Ống gió vách'].doi; });
t('Ống: tổng ống ít (60), gà 10 ngày, ngoài 14°C → mở hết, báo áp cao, lắp thêm ống; không hé giàn (đầu giàn lạnh)', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({ sInl: 60 }, lanh) }, { ong_n: 60 }); return /Mở hết 60 ống · ⚠ ống thiếu: lúc quạt chạy áp ~\d+ Pa, quạt yếu đi — lắp thêm ống \(cần ~\d+\); không hé giàn vì khí ngoài vào đầu giàn sẽ lạnh/.test(r.html); });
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

/* ---- soát 27.5 v1 ---- */
/* 28/12 (14.115 mục 1c): 35 Hz < Hz tối thiểu nay được giữ lượng gió (bớt còn 1 quạt) → ca dùng 39 Hz (= Hz tối thiểu) để giữ đúng tình huống 2 quạt liên tục */
/* 1/1/2027 (14.117, anh duyệt thu hẹp R-M7): chỉ giữ giàn hé khi đóng giàn làm gió tụt dưới sàn khí hoặc khí đo ≥ mức theo dõi.
   Ca này đóng giàn thì gió vẫn ≥ sức chứa ống ở 37 Pa (~44 nghìn) > sàn (~18 nghìn) → đóng giàn, báo áp cao, khuyên lắp thêm ống. */
t('Soát v1 (a) + v3 → R-M7 thu hẹp: biến tần 130 ống, 2 quạt liên tục, đang hé giàn, đầu giàn lạnh, đóng giàn vẫn trên sàn khí → đóng giàn, báo áp > 37 Pa, lắp thêm ống', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 21, sN: 2, sHz: 39, sInl: 130, sGianHe: true, oT: 18, oR: 75, mT: 23, mR: 70 } }, { vfd: true, ong_n: 130 }), x = rows(r.html);
  return coKQ(r) && /Đóng giàn/.test(x['Giàn / phun'].nen) && /không hé giàn/.test(x['Ống gió vách'].nen) && /lắp thêm ống/.test(x['Ống gió vách'].nen); });
t('R-M7 thu hẹp: như trên nhưng CO₂ đo 2.700 (mức theo dõi) → giữ giàn hé, cảnh báo đầu giàn lạnh', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 21, sN: 2, sHz: 39, sInl: 130, sGianHe: true, oT: 18, oR: 75, mT: 23, mR: 70, mCO2: 2700 } }, { vfd: true, ong_n: 130 }), x = rows(r.html);
  return coKQ(r) && /Hé giàn/.test(x['Giàn / phun'].nen) && /đầu giàn lạnh/.test(x['Ống gió vách'].nen + ' ' + r.dbg.how); });
t('Soát v1 (b): 130 ống, 1 quạt, trong mục tiêu → không "⚠" chỉ vì lệch vài Pa', () => { const r = R({ mode: 'cua_vach', vals: { age: 21, sN: 1, sInl: 130, oT: 18, oR: 75, mT: 23, mR: 70 } }, { ong_n: 130 }); return coKQ(r) && !/⚠/.test((rows(r.html)['Ống gió vách'] || {}).nen || '?'); });
t('Soát v1: có gió qua giàn (240 ống, 21 ngày, 24°C, 2 → 3 quạt) → áp ống ≤ 1,1 × áp ném gió, không ra số ống không thể (~654)', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 21, sN: 2, sInl: 240, oT: 24, oR: 75, mT: 26, mR: 70 } }), c = (rows(r.html)['Ống gió vách'] || {}).nen || '';
  const ap = +c.replace(/.*~(\d+) Pa.*/, '$1'); return ap > 0 && ap <= 1.1 * C.house({ W: 14 }).Pthrow && !/Mở \d+ ống mỗi bên \(tổng 654/.test(c) && /Hé giàn lấy gió/.test(rows(r.html)['Giàn / phun'].nen); });
t('Soát v1: đường kính ống trống → thiếu thông số "đường kính ống"', () => /đường kính ống/.test(txt(R({ mode: 'cua_vach', vals: Object.assign({ sInl: 100 }, lanh) }, { ong_d: null }))));
t('Ống thiếu (60 ống, gà 10 ngày) → lưu ý lắp thêm ống là cách bền', () => /lắp thêm ống là cách bền/.test(txt(R({ mode: 'cua_vach', vals: Object.assign({ sInl: 60 }, lanh) }, { ong_n: 60 }))));
t('Ống + hẹn giờ: số ống tính theo lưu lượng lúc quạt bật (120/180 s và 60/240 s ra cùng số ống)', () => {
  const n = v => ((rows(R({ mode: 'cua_vach', vals: Object.assign({}, lanh, v, { sInl: 100 }) }).html)['Ống gió vách'] || {}).nen || '').replace(/.*tổng (\d+).*/, '$1');
  const a = n({ sT1: 120, sT2: 180 }), b = n({ sT1: 60, sT2: 240 }); return a && a === b; });

t('Bất biến: không dòng nào tô "đổi" khi cột đang chạy và nên chạy giống hệt (cửa lật + ống, nhiều ca) — soát 27.5: "[ĐỔI] Giàn: Tắt → Tắt"', () => {
  const ca = [[{ inl_kieu: 'cua', inl_n: 20 }, { mode: 'cua_vach', vals: { age: 3, sN: 1, sT1: 240, sT2: 120, sSuoi: true, oT: 10, oR: 80, mT: 27, mR: 70 } }],
    [{ inl_kieu: 'cua', inl_n: 20 }, { mode: 'cua_vach', vals: { age: 28, sN: 3, oT: 24, oR: 75, mT: 24, mR: 70 } }],
    [{ inl_kieu: 'cua', inl_n: 20 }, { mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, oT: 34, oR: 55, mT: 31, mR: 80, mTf: 32, mRf: 78 } }],
    [{}, { mode: 'cua_vach', vals: Object.assign({ sInl: 100 }, lanh) }], [{}, { mode: 'cua_vach', vals: { age: 28, sN: 3, sInl: 240, oT: 24, oR: 75, mT: 24, mR: 70 } }],
    [{}, { mode: 'tunnel', vals: { age: 35, sN: 9, oT: 33, oR: 60, mT: 31, mR: 65 } }]];
  for (const [p, sc] of ca) { const r = R(sc, p); if (!coKQ(r)) return false; for (const [k, v] of Object.entries(rows(r.html))) if (v.doi && v.dang === v.nen) return false; }
  return true; });

/* ---- soát 27.5 v2 ---- */
t('Soát v2 Chặn: 60 ống, gà 3 ngày, ngoài 10°C (lượt nhanh) → không khuyên hé giàn (đầu giàn sẽ lạnh dưới MT − 2); báo lắp thêm ống', () => {
  const r = R({ luot: 'N', mode: '', vals: { age: 3, oT: 10, oR: 80, mT: 31, mR: 60 } }, { ong_n: 60 }), x = rows(r.html);
  return coKQ(r) && !/Hé giàn/.test((x['Giàn / phun'] || {}).nen || '') && /lắp thêm ống/.test((x['Ống gió vách'] || {}).nen || '') && /đầu giàn sẽ lạnh/.test((x['Ống gió vách'] || {}).nen || ''); });
t('Soát v2: giữ nguyên, 60 ống, gà 4 ngày, hẹn giờ 60/240, giàn đóng → dòng Giàn "Tắt", dòng Ống không nhắc giàn hé', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 4, sN: 1, sT1: 60, sT2: 240, sSuoi: true, sInl: 60, oT: 18, oR: 80, mT: 32, mR: 60 } }, { ong_n: 60 }), x = rows(r.html);
  const g = (x['Giàn / phun'] || {}).nen || '', c = (x['Ống gió vách'] || {}).nen || ''; return coKQ(r) && !/Hé giàn/.test(g) && !/giàn hé/.test(c); });
t('Soát v2 gợi ý: giữ nguyên, giàn đang hé, ống còn dư → không ghi "phần gió còn lại qua giàn hé"', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 21, sN: 1, sInl: 140, sGianHe: true, oT: 16, oR: 80, mT: 23, mR: 70 } }); return coKQ(r) && !/phần gió còn lại qua giàn hé/.test((rows(r.html)['Ống gió vách'] || {}).nen || ''); });

t('Ống thiếu, đầu giàn đạt (gà 28 / 21 ngày, ngoài 21°C, hơi nóng) → mở hết 60 ống, phần vượt qua giàn hé (bơm tắt); không vừa hé giàn vừa bịt ống', () => {
  for (const v of [{ age: 28, mT: 24 }, { age: 21, mT: 25 }]) { const r = R({ mode: 'cua_vach', vals: Object.assign({ sN: 1, sInl: 60, oT: 21, oR: 75, mR: 70 }, v) }, { ong_n: 60 }), x = rows(r.html), c = (x['Ống gió vách'] || {}).nen || '';
    if (!coKQ(r) || !/Mở hết 60 ống/.test(c) || /bịt [1-9]/.test(c) || !/phần gió còn lại qua giàn hé/.test(c) || !/Hé giàn lấy gió/.test((x['Giàn / phun'] || {}).nen || '')) return false; }
  return true; });

/* ---- soát 27.5 v3 ---- */
t('Soát v3 Chặn: 60 ống, gà 4 ngày lạnh, ngoài 10°C, đang hé giàn → dòng Giàn đổi sang "Đóng giàn"; dòng Ống không nói gió qua giàn', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 4, sN: 1, sT1: 60, sT2: 240, sSuoi: true, sGianHe: true, sInl: 60, oT: 10, oR: 85, mT: 27, mR: 60 } }, { ong_n: 60 }), x = rows(r.html), g = x['Giàn / phun'] || {};
  return coKQ(r) && g.doi && /Đóng giàn/.test(g.nen) && !/qua giàn hé/.test((x['Ống gió vách'] || {}).nen || ''); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
