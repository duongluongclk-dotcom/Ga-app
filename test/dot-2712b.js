// Đợt 27/12 chiều (hồ sơ 14.112 mục 5–10, anh duyệt 27/12 "duyệt, và 7b"): bản 2026-12-27.3.
// 7B gộp Tối thiểu / Chuyển tiếp thành nút "Cửa vách" (app tự gọi tên theo số quạt + hẹn giờ); 8 ẩn Hz khi không biến tần;
// 5 hỏi T1/T2 ghi phút; 9 nhãn hồ sơ; 6 nhãn bơm chạy đồng hồ; 10 ẩn ô không dùng.
// Chạy: node test/dot-2712b.js [đường dẫn index.html]
const fs = require('fs'), path = require('path');
const { run } = require('./luot-kiem.js');
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const HTML = fs.readFileSync(F, 'utf8');
const S2 = { trai: 'Trại A', ten: 'A1', W: 14, L: 90, H: 2, N: 12000, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_len: 1.2, inl_max: 7.5, inl_type: 3000, tight: 10 };
const R = (sc, p) => { const r = run(F, Object.assign({ prof: Object.assign({}, S2, p || {}) }, sc)); r.msg = (r.msg || '').replace(/&quot;/g, '"'); return r; };
const T = [], t = (n, f) => T.push([n, f]);
const coKQ = r => /id="bangChay"/.test(r.html);
const rows = h => { const o = {}; for (const m of h.matchAll(/<tr class="(chg)?"><td>([^<]+)<\/td>(?:<td>([^<]*)<\/td>)?<td>([^<]*)<\/td><\/tr>/g)) o[m[2]] = { doi: !!m[1], dang: m[3], nen: m[4] }; return o; };
const bang = r => JSON.stringify(rows(r.html));

/* ---- 7B ---- */
t('7B nút chế độ chỉ còn Chưa ghi / Cửa vách / Tunnel', () => { const m = HTML.match(/id="segMode">([\s\S]*?)<\/div>/); return m && [...m[1].matchAll(/data-v="([^"]*)"/g)].map(x => x[1]).join(',') === ',cua_vach,tunnel'; });
t('7B cùng thiết bị, ghi "Tối thiểu" hay "Chuyển tiếp" → cùng một bảng (gà 3 ngày lạnh, 3 quạt liên tục: trước đây 3→2 quạt vs →1 quạt hẹn giờ)', () => {
  const v = { age: 3, sN: 3, sSuoi: true, oT: 10, oR: 80, mT: 27, mR: 70 };
  const a = R({ mode: 'toi_thieu', vals: v }), b = R({ mode: 'chuyen_tiep', vals: v });
  /* 1/1/2027 (14.117 mục 1): 3 quạt + 40 kW ở 10°C mà đo 27°C là không khớp vật lý → app giữ và kiểm 6 điểm; vẫn phải cùng một bảng cho hai nhãn */
  return coKQ(a) && bang(a) === bang(b) && (/T1 = bật 45 giây/.test(rows(a.html)['Quạt'].nen) || /Trạng thái không khớp/.test(a.dbg.how)); });
t('7B 1 quạt hẹn giờ ghi "Chuyển tiếp" → app gọi tối thiểu, không ra dòng "đổi chế độ" chỉ vì tên (gà 21 ngày, 20°C, lạnh nhẹ)', () => {
  const r = R({ mode: 'chuyen_tiep', vals: { age: 21, sN: 1, sT1: 240, sT2: 120, oT: 16, oR: 80, mT: 20, mR: 70 } }), c = rows(r.html)['Chế độ'];
  return c && !c.doi && /tối thiểu/i.test(c.dang); });
t('7B từ 2 quạt chạy liên tục → cột đang chạy ghi "Chuyển tiếp (cửa vách)"', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 28, sN: 3, oT: 24, oR: 75, mT: 24, mR: 70 } }); return /Chuyển tiếp/.test((rows(r.html)['Chế độ'] || {}).dang || ''); });
t('7B cửa vách 0 quạt → tính được; tunnel 0 quạt → báo chọn "Cửa vách"', () => {
  const a = R({ mode: 'chuyen_tiep', vals: { age: 3, sN: 0, sSuoi: true, oT: 10, oR: 80, mT: 27, mR: 70 } });
  const b = R({ mode: 'tunnel', vals: { age: 30, sN: 0, oT: 33, oR: 60, mT: 30, mR: 65 } });
  return coKQ(a) && /Cửa vách/.test(b.msg) && !coKQ(b); });
t('7B lần kiểm cũ lưu "chuyen_tiep" → mở lại vẫn nhận là đang ghi trạng thái (nút Cửa vách)', () => {
  const last = { schema: 1, data: { c1: { date: Date.now(), age: 21, state: { mode: 'chuyen_tiep', so_quat: 1, hz: 50, T1: 240, T2: 120, suoi: false } } } };
  const r = R({ store: { khga_v2_last: JSON.stringify(last) }, vals: { age: 21, oT: 16, oR: 80, mT: 23, mR: 70 } });
  return coKQ(r) && /<th>Đang chạy<\/th>/.test(r.html) && !/Cần ghi trạng thái/.test(r.html); });
t('7B tunnel còn số hẹn giờ cũ trong ô (đang ẩn) → bỏ qua, không báo lỗi', () => coKQ(R({ mode: 'tunnel', vals: { age: 35, sN: 9, sT1: 60, sT2: 240, oT: 33, oR: 60, mT: 31, mR: 65 } })));

t('Soát 27.3 v1 Chặn: gà 28 ngày 🔴 nóng, cửa vách 1 quạt chạy liên tục → khuyên thêm quạt (lưu lượng tăng), không chỉ "đổi chế độ"', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 28, sN: 1, oT: 16, oR: 75, mT: 27, mR: 70 } }), q = rows(r.html)['Quạt'];
  return r.dbg && r.dbg.qN > r.dbg.qS * 1.5 && q && q.doi && /2 quạt/.test(q.nen) && !/Đổi chế độ theo mô hình/.test(r.html); });
t('7B tên giai đoạn khác mà cách chạy y hệt → dòng Chế độ không tô đổi', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 28, sN: 1, oT: 16, oR: 75, mT: 27, mR: 70 } }), c = rows(r.html)['Chế độ']; return c && !c.doi; });
t('5 bấm "Không" rồi tính lại cùng T1 / T2 → không hỏi lại (nhớ câu trả lời)', () => /else tuChoiPhut = id0 \+ '\|' \+ st\.T1/.test(HTML) && /tuChoiPhut !== id0 \+ '\|' \+ st\.T1 \+ '\|' \+ st\.T2/.test(HTML));

/* ---- 8: Hz ---- */
t('8 hồ sơ không biến tần, ghi 40 Hz → tính 50 Hz (không "× 40 Hz", không khuyên bớt quạt vì Hz)', () => {
  const r = R({ mode: 'chuyen_tiep', vals: { age: 28, sN: 3, sHz: 40, oT: 24, oR: 75, mT: 24, mR: 70 } }), q = rows(r.html)['Quạt'];
  return q && !/40 Hz/.test(q.dang) && /3 quạt chạy hết/.test(q.dang); });
t('8 hồ sơ có biến tần, ghi 40 Hz → vẫn dùng 40 Hz', () => {
  const r = R({ mode: 'chuyen_tiep', vals: { age: 28, sN: 3, sHz: 40, oT: 24, oR: 75, mT: 24, mR: 70 } }, { vfd: true }); return /40 Hz/.test((rows(r.html)['Quạt'] || {}).dang || ''); });
t('8 ô Hz có id fHz và ẩn theo hồ sơ biến tần', () => /id="fHz"/.test(HTML) && /\$\('fHz'\)\.style\.display = prof\(\) && prof\(\)\.vfd \? '' : 'none'/.test(HTML));

/* ---- 5: T1 / T2 ghi phút ---- */
t('5 T1 / T2 = 4 / 2 → hỏi "đang ghi phút?" đổi 240 / 120 giây', () => { const r = R({ mode: 'toi_thieu', vals: { age: 21, sN: 1, sT1: 4, sT2: 2, oT: 16, oR: 80, mT: 23, mR: 70 } }); return /ghi phút/.test(r.msg) && /240/.test(r.msg) && /120/.test(r.msg); });
t('5 bấm Đồng ý → tính với 240 / 120 giây, dòng quạt không đổi giả', () => {
  const r = R({ yes: true, mode: 'toi_thieu', vals: { age: 21, sN: 1, sT1: 4, sT2: 2, oT: 16, oR: 80, mT: 23, mR: 70 } }), q = rows(r.html)['Quạt'];
  return coKQ(r) && q && /bật 240 giây/.test(q.dang) && !q.doi; });
t('5 hẹn giờ bật 40 s (bản cũ) không bị hỏi phút — vẫn chuyển sang 45 s như D5', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 3, sN: 1, sT1: 40, sT2: 560, sSuoi: true, oT: 10, oR: 80, mT: 31, mR: 60 } }); return coKQ(r) && !/ghi phút/.test(r.msg); });
t('5 chữ gợi ý "4 phút = 240 giây" dưới ô hẹn giờ', () => /4 phút = 240 giây/.test(HTML));

/* ---- 9, 6, 10: nhãn ---- */
t('9 nhãn hồ sơ: kW đầu ra (kcal/h chia 860), lưu lượng quạt theo cách đo, giàn tổng các mặt, số gà đang nuôi, mức kín quy ước', () =>
  /Công suất nhiệt sưởi, tổng \(kW đầu ra\)/.test(HTML) && /chia 860/.test(HTML) && /Lưu lượng 1 quạt khi chạy cửa vách/.test(HTML) && /Đo gió mặt quạt/.test(HTML) &&
  /Diện tích giàn, tổng các mặt/.test(HTML) && /Số gà đang nuôi/.test(HTML) && /Mức kín chuồng \(quy ước\)/.test(HTML));
t('6 nhãn bơm chạy đồng hồ "bật ngắn ~1 phút"', () => /bơm chạy đồng hồ: nghỉ \(phút\) — bật ngắn ~1 phút/.test(HTML));
t('10 ẩn Giàn có rèm (không dùng ở đâu); giữ Dài 1 cửa (khung đối chiếu catalog dùng) có gợi ý; béc / quây úm ghi chưa dùng để tính', () => /const AN_HS = new Set\(\['pad_rem'\]\)/.test(HTML) && /inl_len: 'Cùng độ mở tối đa: đối chiếu/.test(HTML) && /if \(AN_HS\.has\(k\)\) continue;/.test(HTML) && /Quây úm \(chưa dùng để tính\)/.test(HTML) && /fog_lpm: 'Lưu hồ sơ, chưa vào phần tính\.'/.test(HTML));
t('10 lưu hồ sơ bỏ qua ô đang ẩn (không có phần tử) → giữ số đã lưu', () => /const e = \$\('pf_' \+ k\); if \(!e\) continue;/.test(HTML) && /Object\.assign\(q, moi\)/.test(HTML));

/* ---- 27.4: anh thử 27/12 — ô số nguyên kiểu cũ vứt dấu phẩy ("13,5" → 135) ---- */
t('27.4 mọi ô số ở tab Kiểm tra (tuổi, quạt, Hz, cửa, T1, T2, phút nghỉ bơm, CO₂, số quạt quay thật) không dùng type="number"', () =>
  ['age', 'sN', 'sHz', 'sInl', 'sT1', 'sT2', 'sGianNghi', 'mCO2', 'k6N'].every(id => { const m = HTML.match(new RegExp('<input id="' + id + '"[^>]*>')); return m && /type="text"/.test(m[0]) && /inputmode="(numeric|decimal)"/.test(m[0]); }));
t('27.4 cửa vách gõ "13,5" → báo phải là số nguyên, không tính (không thành 135)', () => {
  const r = R({ mode: 'cua_vach', vals: { age: 21, sN: 1, sInl: '13,5', oT: 16, oR: 80, mT: 23, mR: 70 } }, { inl_n: null }); return /cửa vách mở.*"13,5" phải là số nguyên/.test(r.msg) && !coKQ(r); });
t('27.4 ngày tuổi "21,5" → báo số nguyên; số quạt "2 3" → báo không phải số', () => {
  const a = R({ mode: '', vals: { age: '21,5', oT: 16, oR: 80, mT: 23, mR: 70 } }), b = R({ mode: 'cua_vach', vals: { age: 21, sN: '2 3', oT: 16, oR: 80, mT: 23, mR: 70 } });
  return /ngày tuổi: "21,5" phải là số nguyên/.test(a.msg) && !coKQ(a) && /quạt đang bật: "2 3" không phải số/.test(b.msg) && !coKQ(b); });
t('27.4 ô ẩn (Hz khi không biến tần, cửa / hẹn giờ khi tunnel) có chữ sai không chặn', () =>
  coKQ(R({ mode: 'cua_vach', vals: { age: 28, sN: 3, sHz: 'abc', oT: 24, oR: 75, mT: 24, mR: 70 } })) && coKQ(R({ mode: 'tunnel', vals: { age: 35, sN: 9, sInl: '1,5', sT1: 'x', oT: 33, oR: 60, mT: 31, mR: 65 } })));

t('27.4 soát v1: Kiểm 6 điểm gõ số quạt quay thật "1 0" → báo không phải số viết đúng (không đọc thành 1)', () => {
  /* ca thật có mục Kiểm 6 điểm: 9 quạt + giàn mà chuồng nóng hơn mô hình (soát 27.4 v2) */
  const v = { age: 30, sN: 9, sGian: true, mT: 31, mR: 80, mTf: 32, mRf: 78, oT: 34, oR: 55 };
  const r0 = R({ mode: 'tunnel', vals: v }), r = R({ mode: 'tunnel', vals: v, after: { vals: { k6N: '1 0' }, click: 'k6Tinh' } });
  return /id="k6Tinh"/.test(r0.html) && /Số quạt quay thật: "1 0" không phải số viết đúng/.test(r.msg); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
