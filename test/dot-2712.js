// Đợt 27/12 (hồ sơ 14.112, anh duyệt 27/12): ô nhập dễ hiểu nhầm — số thập phân dấu phẩy + dải hợp lý,
// chuồng mới để trống, số quạt bật ≤ hồ sơ, cửa vách là số cửa (cái).
// Chạy: node test/dot-2712.js [đường dẫn index.html]
const fs = require('fs'), path = require('path');
const { run } = require('./luot-kiem.js');
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const HTML = fs.readFileSync(F, 'utf8');
const S2 = { trai: 'Trại mẫu', ten: 'S2', W: 14, L: 90, H: 2, N: 12600, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_len: 1.2, inl_max: 7.5, inl_type: 3000, tight: 10 };
const R = (sc, p) => { const r = run(F, Object.assign({ prof: Object.assign({}, S2, p || {}) }, sc)); r.msg = (r.msg || '').replace(/&quot;/g, '"'); return r; };
const T = [], t = (n, f) => T.push([n, f]);
const txt = r => r.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const coKQ = r => /id="bangChay"/.test(r.html);
const lanh = { age: 21, sN: 1, sT1: 240, sT2: 120, sSuoi: true, oT: 16, oR: 80 };

/* ---- Chặn 1: số thập phân + dải hợp lý ---- */
t('P1 ô số đo thập phân không dùng type="number" (trình duyệt vứt dấu phẩy: "28,5" → 285)', () =>
  ['oT', 'oR', 'mT', 'mR', 'mTw', 'mTp', 'mTf', 'mRf', 'mV1', 'mV2', 'mV3', 'mKhe', 'mNH3'].every(id => {
    const m = HTML.match(new RegExp('<input id="' + id + '"[^>]*>')); return m && /type="text"/.test(m[0]) && /inputmode="decimal"/.test(m[0]); }));
t('P1 ô số hồ sơ chuồng cũng giữ dấu phẩy (rộng "13,5" không thành 135)', () => /type="text" inputmode="decimal" autocomplete="off"'\} value=/.test(HTML));
t('P1 "28,5" đọc đúng 28,5°C (cảm nhận 28,5)', () => { const r = R({ mode: 'toi_thieu', vals: Object.assign({}, lanh, { mT: '28,5', mR: 70 }) }); return coKQ(r) && /Cảm nhận 28,5°C/.test(txt(r)); });
t('P1 nhiệt giữa chuồng 285 (mất dấu phẩy) → báo ngoài dải, không tính', () => { const r = R({ mode: 'toi_thieu', vals: Object.assign({}, lanh, { mT: 285 }) }); return /ngoài dải/.test(r.msg) && /28,5/.test(r.msg) && !coKQ(r); });
t('P1 nhiệt ngoài 160 → báo ngoài dải bước 2', () => { const r = R({ mode: 'toi_thieu', vals: Object.assign({}, lanh, { oT: 160, mT: 27, mR: 70 }) }); return /Bước 2: nhiệt ngoài/.test(r.msg) && !coKQ(r); });
t('P2 ẩm 705 → báo ngoài dải, nhắc lại chuỗi đã gõ, không tính', () => { const r = R({ mode: 'toi_thieu', vals: Object.assign({}, lanh, { mT: 27, mR: 705 }) }); return /ẩm giữa chuồng: gõ "705" → đọc được 705%/.test(r.msg) && !coKQ(r); });
t('P1 CO₂ "1.250" (dấu chấm nghìn → 1,25) → báo, gợi ý viết 1250', () => { const r = R({ mode: 'toi_thieu', vals: Object.assign({}, lanh, { mT: 27, mR: 70, mCO2: '1.250' }) }); return /CO₂: gõ "1\.250" → đọc được 1,25 ppm/.test(r.msg) && /1250/.test(r.msg) && !coKQ(r); });
t('P1 gió tunnel 25 m/s → báo; ô ẩn (gió khe khi đang tunnel) không chặn', () => {
  const a = R({ mode: 'tunnel', vals: { age: 35, sN: 9, mT: 30, mR: 65, mV2: 25, oT: 33, oR: 60 } });
  const b = R({ mode: 'tunnel', vals: { age: 35, sN: 9, mT: 30, mR: 65, mKhe: 999, oT: 33, oR: 60 } });
  return /gió giữa/.test(a.msg) && !coKQ(a) && coKQ(b); });

/* ---- Chặn 2: chuồng mới để trống, chuồng mẫu ghi rõ ---- */
t('Chặn 2: nút "Chuồng mới" dùng hồ sơ trống, không chép số chuồng mẫu', () => {
  const m = HTML.match(/const TRONG = \{([^}]*)\}/); if (!m) return false;
  const o = {}; for (const kv of m[1].split(',')) { const [k, v] = kv.split(':').map(x => x && x.trim()); if (k) o[k] = v; }
  return ['W', 'L', 'H', 'N', 'fans_n', 'Qmin', 'Qtun', 'pad', 'kw', 'inl_n'].every(k => o[k] === 'null') && /newBtn'\)\.onclick = \(\) => \{ const p = Object\.assign\(\{ id: 'c' \+ Date\.now\(\) \}, TRONG/.test(HTML); });
t('Chặn 2: hồ sơ trống vẫn tính, ghi "chưa có thông số" rộng / dài / số gà / số quạt', () => {
  const r = R({ mode: '', vals: { age: 21, mT: 24, mR: 65, oT: 20, oR: 70 } }, { W: null, L: null, H: null, N: null, fans_n: null, Qmin: null, Qtun: null, pad: null, kw: null, inl_n: null });
  const x = txt(r); return coKQ(r) && /chưa có thông số/i.test(x) && /rộng chuồng/.test(x) && /dài chuồng/.test(x) && /số gà/.test(x) && /số quạt/.test(x); });
t('Chặn 2: chuồng mẫu (mau) → dòng chuồng và mục thiếu thông số ghi "chuồng mẫu (số giả định)"', () => {
  const r = R({ mode: '', vals: { age: 21, mT: 24, mR: 65, oT: 20, oR: 70 } }, { mau: true });
  return /chuồng mẫu \(số giả định\)/.test(r.ctx) && /chuồng mẫu/.test(txt(r)) && !/Hồ sơ chuồng đủ thông số/.test(txt(r)); });
t('Chặn 2: hồ sơ cũ có 8 số chính trùng mẫu (tạo bằng "Chuồng mới" bản cũ) → ghi chuồng mẫu; khác 1 số → không', () => {
  const sc = { mode: '', vals: { age: 21, mT: 24, mR: 65, oT: 20, oR: 70 } };
  const a = R(sc, { trai: 'Trại A', ten: 'Chuồng mới' }), b = R(sc, { trai: 'Trại A', ten: 'Chuồng 2', W: 13 });
  return /chuồng mẫu \(số giả định\)/.test(a.ctx) && !/chuồng mẫu/.test(b.ctx) && !/chuồng mẫu/.test(txt(b)); });
t('Chặn 2: hồ sơ đầu tiên của app là chuồng mẫu có cờ mau', () => /const DEF = \{ trai: 'Chuồng mẫu', ten: 'S2', mau: true/.test(HTML));

t('Chặn 2 (bấm thật): nút "Chuồng mới" → chuồng trống, dòng chuồng "?×?", mục thiếu thông số có rộng / số quạt, không chữ chuồng mẫu', () => {
  const r = R({ click: ['newBtn'], mode: '', vals: { age: 21, mT: 24, mR: 65, oT: 20, oR: 70 } }, { mau: true });
  const x = txt(r); return coKQ(r) && /Chuồng mới · \?×\? m · \? con/.test(r.ctx) && /rộng chuồng/.test(x) && /số quạt/.test(x) && !/chuồng mẫu/.test(r.ctx); });
t('Soát v1 Nên sửa 2: hồ sơ đã lưu rộng 135 (mất dấu phẩy ở bản cũ) → báo kiểm hồ sơ, không tính', () => {
  const r = R({ mode: '', vals: { age: 21, mT: 24, mR: 65, oT: 20, oR: 70 } }, { W: 135 }); return /Hồ sơ chuồng — Rộng \(m\)/.test(r.msg) && /135/.test(r.msg) && !coKQ(r); });
t('Hồ sơ đã lưu 9,5 quạt → báo số nguyên, không tính', () => { const r = R({ mode: '', vals: { age: 21, mT: 24, mR: 65, oT: 20, oR: 70 } }, { fans_n: 9.5 }); return /số nguyên/.test(r.msg) && !coKQ(r); });
t('Gợi ý soát v1: "2 8" / "28.5.1" không lặng lẽ thành 2 / 28,5 → báo "không phải số viết đúng" kèm chuỗi đã gõ', () => {
  const a = R({ mode: 'toi_thieu', vals: Object.assign({}, lanh, { mT: '2 8', mR: 70 }) }), b = R({ mode: 'toi_thieu', vals: Object.assign({}, lanh, { mT: 27, mR: '28.5.1' }) });
  return /"2 8" không phải số/.test(a.msg) && !coKQ(a) && /"28\.5\.1" không phải số/.test(b.msg) && !coKQ(b); });

t('Soát v2 Nên sửa: ô lưu lượng béc 6 (không dùng để tính) không chặn lượt kiểm, có / không phun sương', () => {
  const sc = { mode: '', vals: { age: 21, mT: 24, mR: 65, oT: 20, oR: 70 } };
  return coKQ(R(sc, { fog: false, fog_cap: 2, fog_lpm: 6 })) && coKQ(R(sc, { fog: true, fog_cap: 2, fog_lpm: 6 })); });
t('Soát v2 gợi ý: hồ sơ cũ lưu chuỗi "13,5" → đọc 13,5 (dòng chuồng 13,5×90), không thành "?"', () => {
  const r = R({ mode: '', vals: { age: 21, mT: 24, mR: 65, oT: 20, oR: 70 } }, { W: '13,5' }); return coKQ(r) && /13,5×90 m/.test(r.ctx); });
t('Soát v2 gợi ý: gõ tắt ",5" m/s ở gió khe được nhận là 0,5', () => {
  const r = R({ mode: 'toi_thieu', vals: Object.assign({}, lanh, { mT: 27, mR: 70, mKhe: ',5' }) }); return coKQ(r) && /Gió khe cửa 0,5 m\/s/.test(txt(r)); });

/* ---- Chặn 3: số quạt bật ≤ hồ sơ ---- */
t('Chặn 3: ghi 12 quạt bật, hồ sơ 9 quạt → báo, không tính', () => { const r = R({ mode: 'tunnel', vals: { age: 35, sN: 12, mT: 31, mR: 65, oT: 33, oR: 60 } }); return /chỉ có 9 quạt/.test(r.msg) && !coKQ(r); });
t('Chặn 3: 9 quạt = hồ sơ → tính bình thường; hồ sơ chưa có số quạt → không chặn', () =>
  coKQ(R({ mode: 'tunnel', vals: { age: 35, sN: 9, mT: 31, mR: 65, oT: 33, oR: 60 } })) && coKQ(R({ mode: 'tunnel', vals: { age: 35, sN: 12, mT: 31, mR: 65, oT: 33, oR: 60 } }, { fans_n: null })));

/* ---- Cửa vách: số cửa (cái) ---- */
t('Cửa vách: ô ghi "cái / tổng" theo hồ sơ, có câu "không phải m²"', () => /placeholder="số cái"/.test(HTML) && /\$\('sInl'\)\.placeholder = blank\(p\.inl_n\) \? 'số cái' : `cái \/ \$\{p\.inl_n\}`/.test(HTML) && /không phải m²/.test(HTML));
t('Cửa vách: 25 cửa khi hồ sơ 20 cửa → báo "không phải m²", không tính', () => { const r = R({ mode: 'chuyen_tiep', vals: Object.assign({}, lanh, { sInl: 25, mT: 27, mR: 70 }) }); return /chỉ có 20 cửa/.test(r.msg) && /m²/.test(r.msg) && !coKQ(r); });
t('Cửa vách: 2,5 cửa (số lẻ) → báo số nguyên', () => { const r = R({ mode: 'chuyen_tiep', vals: Object.assign({}, lanh, { sInl: '2,5', mT: 27, mR: 70 }) }); return /số nguyên/.test(r.msg) && !coKQ(r); });
t('Cửa vách: 10 cửa / 20 → tính bình thường, bảng ghi "10 cửa mở"', () => { const r = R({ mode: 'chuyen_tiep', vals: Object.assign({}, lanh, { sInl: 10, mT: 27, mR: 70 }) }); return coKQ(r) && /10 cửa mở/.test(r.html); });
t('Cửa vách: đang tunnel, ô cửa còn số cũ → bỏ qua (ô ẩn), không báo, dòng cửa vách không đổi vì số cũ', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sInl: 50, mT: 31, mR: 65, oT: 33, oR: 60 } });
  const row = (r.html.match(/<tr class="(chg)?"><td>Cửa vách<\/td>/) || [])[1];
  return coKQ(r) && !row; });
t('Cửa vách: ô cửa và câu gợi ý ẩn khi chọn Tunnel', () => /for \(const id of \['fInl', 'hintInl'[^\]]*\]\) if \(\$\(id\)\) \$\(id\)\.style\.display = m === 'tunnel' \? 'none' : ''/.test(HTML));
t('Gió khe cửa: bỏ chữ "M4", ghi đo sát khe', () => !/M4, nếu đo/.test(HTML) && /Gió ở khe cửa vách m\/s \(đo sát khe/.test(HTML));

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
