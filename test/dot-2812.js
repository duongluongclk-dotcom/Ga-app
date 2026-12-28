// Đợt 28/12 (hồ sơ 14.115, anh duyệt 28/12 "duyệt e làm cùng phiên này"): bản 2026-12-28.1 (gộp 27.6 + 27.7).
// Ca trại thật (video 28/12, số đã đổi sang chuồng giả định): gà 4 ngày, đang tunnel 1 quạt 26 Hz + sưởi, đo 31,7°C / 45%, gà rải đều.
// Bản 27.5 khuyên "Sưởi: Tắt" chỉ vì nút chế độ là Tunnel. Sửa: quyết định sưởi / gió theo nhu cầu gà, không theo nhãn.
// Chạy: node test/dot-2812.js [đường dẫn index.html]
const fs = require('fs'), path = require('path');
const { run } = require('./luot-kiem.js');
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const HTML = fs.readFileSync(F, 'utf8');
/* chuồng giả định (kho công khai): rộng 15, dài 66, cao 2,2; quạt biến tần; chưa có kW sưởi, chưa có lưu lượng quạt cửa vách */
const GD = { trai: 'Trại giả định', ten: 'G1', W: 15, L: 66, H: 2.2, N: 13000, fans_n: 9, Qmin: '', Qtun: 36000, vfd: true, pad: 54, fog: false, kw: '', inl_type: 1350, tight: 10 };
const S2 = { trai: 'Trại A', ten: 'A1', W: 14, L: 90, H: 2, N: 12000, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_type: 3000, tight: 10 };
const R = (sc, p, base) => { const r = run(F, Object.assign({ prof: Object.assign({}, base || GD, p || {}), seg: { segGa: 'dat' } }, sc)); r.msg = (r.msg || '').replace(/&quot;/g, '"'); return r; };
const T = [], t = (n, f) => T.push([n, f]);
const coKQ = r => /id="bangChay"/.test(r.html);
const txt = r => r.html.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const rows = h => { const o = {}; for (const m of h.matchAll(/<tr class="(chg)?"><td>([^<]+)<\/td>(?:<td>([^<]*)<\/td>)?<td>([^<]*)<\/td><\/tr>/g)) o[m[2]] = { doi: !!m[1], dang: m[3], nen: m[4] }; return o; };
const ca = { age: 4, oT: 18, oR: 63, sN: 1, sHz: 26, sSuoi: true, mT: 31.7, mR: 45 };
const C = require(path.join(__dirname, '../climate-core.js'));
const qOf = q => { const m = q.match(/(\d+) quạt × (\d+) Hz(?: · T1 = bật (\d+) giây · T2 = nghỉ (\d+) giây)?/); if (!m) return null;
  const h = C.house({ W: 15, L: 66, H: 2.2, N: 13000, fans: { n: 9, Qtun: 36000, vfd: true }, pad: { area: 54 }, inlets: { type: 1350 } });
  return +m[1] * C.fanVach(h, +m[2]) * (m[3] ? +m[3] / (+m[3] + +m[4]) : 1); };
const san = () => C.recommend(C.house({ W: 15, L: 66, H: 2.2, N: 13000, fans: { n: 9, Qtun: 36000, vfd: true }, pad: { area: 54 }, inlets: { type: 1350 } }), 4, 18, 63).san.Q;

/* ---- 1a (Chặn): tunnel + sưởi, gà không nóng → giữ sưởi, bỏ tunnel ---- */
t('1a Chặn: ca video, trại xác nhận đầu giàn (Đồng ý) → Sưởi giữ "Bật", không "Tắt"; về cửa vách', () => {
  const r = R({ mode: 'tunnel', yes: true, vals: ca }), x = rows(r.html);
  return coKQ(r) && x['Sưởi'] && x['Sưởi'].nen === 'Bật' && !x['Sưởi'].doi && x['Chế độ'] && x['Chế độ'].nen !== 'Tunnel' && !/Sưởi: Tắt/.test(txt(r)); });
t('1a Chặn: gà hơi lạnh (30,6°C) cũng không tắt sưởi', () => {
  const r = R({ mode: 'tunnel', yes: true, vals: Object.assign({}, ca, { mT: 30.6 }) }), x = rows(r.html);
  return coKQ(r) && x['Sưởi'] && /^Bật/.test(x['Sưởi'].nen); });
t('1a: gà nóng thật (35,5°C, gà xòe cánh) đang tunnel + sưởi → vẫn tắt sưởi (luật 8 giữ nguyên)', () => {
  const r = R({ mode: 'tunnel', yes: true, seg: { segGa: 'ratnong' }, vals: Object.assign({}, ca, { mT: 35.5, sHz: 40 }) }), x = rows(r.html);
  return coKQ(r) && x['Sưởi'] && x['Sưởi'].nen === 'Tắt'; });
t('1a: tunnel + sưởi, gà không nóng, chuồng S2 không biến tần, gà 10 ngày ngoài 14°C → giữ sưởi', () => {
  const r = R({ mode: 'tunnel', yes: true, vals: { age: 10, oT: 14, oR: 80, sN: 1, sSuoi: true, mT: 29, mR: 60 } }, {}, S2), x = rows(r.html);
  return coKQ(r) && x['Sưởi'] && /^Bật/.test(x['Sưởi'].nen); });
t('1a: tunnel + giàn + sưởi (trời ≥ 28°C) → tắt sưởi như cũ (không giữ sưởi khi có làm mát bay hơi)', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, oT: 33, oR: 55, sN: 6, sGian: true, sSuoi: true, mT: 27, mR: 75 } }, {}, S2), x = rows(r.html);
  return coKQ(r) && x['Sưởi'] && x['Sưởi'].nen === 'Tắt'; });

/* ---- chẩn đoán: tunnel + sưởi không so nhiệt với mô hình không sưởi ---- */
t('Chẩn đoán: tunnel + sưởi → không báo "lệch dự báo quá lớn — kiểm lại trạng thái" (mô hình tunnel không tính sưởi)', () => {
  const r = R({ mode: 'tunnel', yes: true, vals: ca }); return coKQ(r) && !/lệch dự báo quá lớn/.test(txt(r)) && !/Đo − dự báo 1\d,\d°C/.test(txt(r)); });

/* ---- 1c: cửa vách dưới Hz tối thiểu, gà không nóng → hẹn giờ, gió không tăng ---- */
t('1c: cửa vách 1 quạt 26 Hz + sưởi, trong mục tiêu → hẹn giờ ở Hz tối thiểu, không chạy liên tục', () => {
  const r = R({ mode: 'cua_vach', vals: ca }), q = (rows(r.html)['Quạt'] || {}).nen || '';
  return coKQ(r) && /T1 = bật \d+ giây/.test(q) && /× 40 Hz/.test(q); });
t('1c: cửa vách 2 quạt 30 Hz + sưởi → gió khuyên không lớn hơn đang chạy (trước: 2 quạt × 40 Hz liên tục)', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({}, ca, { sN: 2, sHz: 30 }) }), q = (rows(r.html)['Quạt'] || {}).nen || '';
  const h = C.house({ W: 15, L: 66, H: 2.2, N: 13000, fans: { n: 9, Qtun: 36000, vfd: true }, pad: { area: 54 }, inlets: { type: 1350 } });
  const qn = qOf(q); return coKQ(r) && qn != null && qn <= 2 * C.fanVach(h, 30) * 1.001 && !/2 quạt × 40 Hz$/.test(q); });
t('1c: gà nóng ở cửa vách dưới Hz tối thiểu → giữ cách cũ (cùng số quạt × Hz tối thiểu trở lên)', () => {
  const r = R({ mode: 'cua_vach', vals: Object.assign({}, ca, { sSuoi: false, mT: 36, sN: 2, sHz: 30 }), seg: { segGa: 'nong' } }), q = (rows(r.html)['Quạt'] || {}).nen || '';
  return coKQ(r) && !/T1 = bật/.test(q); });

/* ---- 1b: đang sưởi, gió ≤ 2 × sàn ---- */
t('1b: ca video (Đồng ý đầu giàn) → gió khuyên ≤ 2 × sàn khí và ≥ sàn; câu giải thích "2 lần sàn"', () => {
  const r = R({ mode: 'tunnel', yes: true, vals: ca }), q = (rows(r.html)['Quạt'] || {}).nen || '', qn = qOf(q), s = san();
  return coKQ(r) && qn != null && qn <= 2 * s * 1.05 && qn >= s * 0.98 && /quá 2 lần sàn khí/.test(txt(r)); });
t('1b: CO₂ đo 2.700 ppm (≥ 2.500) → không giảm gió theo 2 × sàn', () => {
  const r = R({ mode: 'tunnel', yes: true, vals: Object.assign({}, ca, { mCO2: 2700 }) }); return coKQ(r) && !/quá 2 lần sàn khí/.test(txt(r)); });
t('1b: không sưởi → không áp trần 2 × sàn', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 21, oT: 16, oR: 80, sN: 2, sSuoi: false, mT: 24, mR: 65 } }, {}, S2); return coKQ(r) && !/quá 2 lần sàn khí/.test(txt(r)); });

t('1b: khí chuồng đã ấm hơn mục tiêu > 1°C (tunnel 3 quạt + sưởi, 33,5°C) → không cắt gió về 2 × sàn, giữ sưởi, nhắc hạ nhiệt độ đặt sưởi', () => {
  const r = R({ mode: 'tunnel', yes: true, vals: Object.assign({}, ca, { sN: 3, sHz: 50, mT: 33.5 }) }), x = rows(r.html);
  return coKQ(r) && !/quá 2 lần sàn khí/.test(txt(r)) && x['Sưởi'] && /^Bật/.test(x['Sưởi'].nen) && /hạ nhiệt độ đặt của máy sưởi/.test(txt(r)) && /3 quạt/.test((x['Quạt'] || {}).nen || ''); });
t('1a: thời tiết không cần sưởi (gà 35 ngày, ngoài 24°C), tunnel + sưởi, gà không nóng → tắt sưởi như cũ', () => {
  const r = R({ mode: 'tunnel', yes: true, vals: { age: 35, oT: 24, oR: 75, sN: 3, sSuoi: true, mT: 24, mR: 70 } }, {}, S2), x = rows(r.html);
  return coKQ(r) && x['Sưởi'] && x['Sưởi'].nen === 'Tắt'; });

/* ---- mục 2: câu hỏi gió vào qua đâu ---- */
t('Mục 2: ca video chọn đầu giàn → app hỏi gió vào qua đâu (nêu sưởi, Hz, tuổi)', () => {
  const r = R({ mode: 'tunnel', vals: ca }); return /Gió có thật sự vào chuồng qua đầu giàn/.test(r.msg) && /sưởi đang bật/.test(r.msg) && /26 Hz/.test(r.msg) && /gà 4 ngày/.test(r.msg); });
t('Mục 2: trả lời Không → tính như cửa vách, có dòng lưu ý, sưởi bật, mức theo giữa chuồng', () => {
  const r = R({ mode: 'tunnel', no: true, vals: ca }), x = rows(r.html);
  return coKQ(r) && /đã tính như cửa vách/.test(txt(r)) && x['Sưởi'] && /^Bật/.test(x['Sưởi'].nen) && /Cảm nhận 31,7°C/.test(txt(r)); });
t('Mục 2: gà nóng thật thì không hỏi (tunnel đúng chỗ)', () => {
  const r = R({ mode: 'tunnel', vals: Object.assign({}, ca, { mT: 35.5, sHz: 40 }), seg: { segGa: 'ratnong' } }); return coKQ(r) && !/Gió có thật sự vào chuồng qua đầu giàn/.test(r.msg); });
t('Mục 2: gà 30 ngày tunnel 50 Hz không sưởi → không hỏi', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, oT: 30, oR: 60, sN: 6, mT: 27, mR: 70 } }, {}, S2); return coKQ(r) && !/Gió có thật sự/.test(r.msg); });
t('Mục 4 (gộp mục 2): tunnel chưa đo gió, phần trừ gió > 0,5°C → dòng "Cảm nhận đã trừ …°C"', () => {
  const r = R({ mode: 'tunnel', yes: true, vals: ca }); return coKQ(r) && /Cảm nhận đã trừ \d+,\d°C do gió dọc chuồng/.test(txt(r)); });

/* ---- soát 28.1 v1 ---- */
/* Chặn: tunnel + sưởi, gà không nóng, cách cuối là cửa vách mà ở lưu lượng đó không sưởi thì lạnh → không được "Sưởi: Tắt" với gió > 2 × sàn */
const khongTatSuoiGiuGio = r => { const x = rows(r.html); return !!(x['Sưởi'] && r.dbg) && !(x['Sưởi'].nen === 'Tắt' && r.dbg.qN > 2 * r.dbg.san * 1.05); };
t('Soát v1 Chặn: S2 gà 14 ngày, ngoài 12°C, tunnel 1 quạt + sưởi, 26,3°C, Đồng ý → không tắt sưởi mà giữ gió > 2 × sàn', () =>
  khongTatSuoiGiuGio(R({ mode: 'tunnel', yes: true, vals: { age: 14, oT: 12, oR: 75, sN: 1, sSuoi: true, mT: 26.3, mR: 60 } }, {}, S2)));
t('Soát v1 Chặn: S2 gà 21 ngày, ngoài 10°C, tunnel 1 quạt + sưởi, 24,3°C, Đồng ý', () =>
  khongTatSuoiGiuGio(R({ mode: 'tunnel', yes: true, vals: { age: 21, oT: 10, oR: 80, sN: 1, sSuoi: true, mT: 24.3, mR: 60 } }, {}, S2)));
t('Soát v1 Chặn: biến tần, gà 8 ngày, ngoài 20°C, tunnel 1 quạt 30 Hz + sưởi, 28,9°C, Đồng ý', () =>
  khongTatSuoiGiuGio(R({ mode: 'tunnel', yes: true, vals: { age: 8, oT: 20, oR: 75, sN: 1, sHz: 30, sSuoi: true, mT: 28.9, mR: 60 } })));
t('Soát v1 Chặn: biến tần, gà 3 ngày, ngoài 26°C, tunnel 1 quạt 30 Hz + sưởi, 30,5°C, Đồng ý', () =>
  khongTatSuoiGiuGio(R({ mode: 'tunnel', yes: true, vals: { age: 3, oT: 26, oR: 80, sN: 1, sHz: 30, sSuoi: true, mT: 30.5, mR: 60 } })));
/* Nên sửa: trả lời "Không" → ô hẹn giờ / cửa còn sót (ẩn khi tunnel) phải xoá, tính lại không dùng số cũ */
t('Soát v1 Nên sửa: "Không" rồi bấm Tính lại → không đọc T1/T2/cửa cũ đang ẩn', () => {
  const r = R({ mode: 'tunnel', no: true, vals: Object.assign({}, ca, { sT1: 60, sT2: 240, sInl: 3 }), after: { vals: {}, click: 'calcBtn' } });
  return coKQ(r) && r.dbg && r.dbg.S && r.dbg.S.T1 == null && r.dbg.S.cuaMo == null; });

/* ---- soát 28.1 v2 ---- */
/* Chặn: giảm gió về 2 × sàn khi sưởi không được cắt tới mức mà không sưởi chuồng đã ấm hơn mục tiêu (cắt gió + giữ sưởi → gà nóng) */
const GDK = Object.assign({}, GD, { Qmin: 36000, kw: 30 });
const HS = { S2: C.house({ W: 14, L: 90, H: 2, N: 12000, fans: { n: 9, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 }, inlets: { n: 20, type: 3000 }, heater: { kw: 40 } }),
  GD: C.house({ W: 15, L: 66, H: 2.2, N: 13000, fans: { n: 9, Qtun: 36000, vfd: true, Qmin: 36000 }, pad: { area: 54 }, inlets: { type: 1350 }, heater: { kw: 30 } }) };
const sauCatVanCanSuoi = (k, prof, sc, d, To, RHo) => { const r = run(F, Object.assign({ prof, seg: { segGa: 'dat' } }, sc)), N = r.dbg && r.dbg.N; if (!N) return false;
  const s = C.simulate(HS[k], d, To, RHo, { mode: N.fam, so_quat: N.n, hz: N.hz || 50, T1: N.T1, T2: N.T2, suoi: false }); return !(N.suoi && s.t >= C.target(d, s.rh)); };
t('Soát v2 Chặn: S2 gà 30 ngày, ngoài 18°C, cửa vách 3 quạt + sưởi, 22,3°C → khuyên sưởi thì ở lưu lượng khuyên không sưởi phải còn lạnh', () =>
  sauCatVanCanSuoi('S2', S2, { mode: 'cua_vach', vals: { age: 30, oT: 18, oR: 70, sN: 3, sSuoi: true, mT: 22.3, mR: 60 } }, 30, 18, 70));
t('Soát v2 Chặn: S2 gà 14 ngày, ngoài 24°C, cửa vách 3 quạt + sưởi, 26,3°C', () =>
  sauCatVanCanSuoi('S2', S2, { mode: 'cua_vach', vals: { age: 14, oT: 24, oR: 70, sN: 3, sSuoi: true, mT: 26.3, mR: 60 } }, 14, 24, 70));
t('Soát v2 Chặn: biến tần, gà 3 ngày, ngoài 26°C, cửa vách 2 quạt 40 Hz + sưởi, 30,5°C', () =>
  sauCatVanCanSuoi('GD', GDK, { mode: 'cua_vach', vals: { age: 3, oT: 26, oR: 80, sN: 2, sHz: 40, sSuoi: true, mT: 30.5, mR: 60 } }, 3, 26, 80));

/* ---- nhãn / câu chữ ---- */
t('Nhãn bước 3: "Gió vào chuồng qua" · "Đầu giàn (tunnel)" + gợi ý không theo tên quạt trên tủ điện', () =>
  /<label>Gió vào chuồng qua<\/label>/.test(HTML) && /data-v="tunnel">Đầu giàn \(tunnel\)</.test(HTML) && /không theo tên quạt trên tủ điện/.test(HTML));
t('Kết luận nói lý do cụ thể, không còn "(sàn khí / giàn / đầu giàn)" chung chung', () => {
  const r = R({ mode: 'tunnel', yes: true, vals: ca }); return coKQ(r) && /cách chạy cần sửa: /.test(txt(r)) && !/cần sửa \(sàn khí \/ giàn \/ đầu giàn\)/.test(txt(r)); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
