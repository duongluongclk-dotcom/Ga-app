// Đợt 2/1/2027 lần 2 (hồ sơ 14.122 → 14.123 → 14.124, anh duyệt 2/1 "duyệt" phương án A): app 2027-01-02.2, lõi giữ 2027-01-02.1.
// Chỉ hiển thị: (1) nhắc ẩm chuồng khi ẩm chưa đo mà ẩm ước tính ≥ ẩm mục tiêu thải ẩm, ngoài < 20°C, gà > 7 ngày — theo dấu hiệu nền;
// (2) gợi ý giờ thải ẩm rẻ nhất 24 giờ tới từ dự báo Open-Meteo (chỉ trong bộ nhớ, không lưu).
// Chạy: node test/dot-0102b.js [đường dẫn index.html]
const path = require('path');
const { run } = require('./luot-kiem.js');
const C = require(path.join(__dirname, '../climate-core.js'));
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const S2 = { trai: 'Trại A', ten: 'A1', W: 14, L: 90, H: 2, N: 12000, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_type: 3000, tight: 10 };
const R = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}), seg: { segGa: 'dat' }, yes: true, mode: 'cua_vach' }, sc));
const T = [], t = (n, f) => T.push([n, f]);
const txt = r => (r.html || '').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/\s+/g, ' ');
const ST = { sN: 1, sT1: 199, sT2: 101, sSuoi: false, sInl: 20 };
const V = o => Object.assign({}, ST, o);
/* dự báo giả định: 0–10h và 17–23h lạnh ẩm 12°C / 97%, 11–16h 19°C / 60% */
function wxJson(opt) {
  opt = opt || {}; const time = [], Tt = [], H = [];
  for (let i = 0; i < 48; i++) { const h = i % 24, nang = h >= 11 && h <= 16; time.push(`2027-01-${i < 24 ? '02' : '03'}T${String(h).padStart(2, '0')}:00`); Tt.push(opt.t ? opt.t(h) : nang ? 19 : 12); H.push(opt.rh ? opt.rh(h) : nang ? 60 : 97); }
  return { current: { time: opt.now || '2027-01-02T07:00', temperature_2m: opt.t ? opt.t(7) : 12, relative_humidity_2m: opt.rh ? opt.rh(7) : 97 }, hourly: { time, temperature_2m: Tt, relative_humidity_2m: H } };
}

t('Lõi không đổi: VERSION 2027-01-02.1', () => C.VERSION === '2027-01-02.1');
t('Nhắc: ẩm chưa đo, ngoài 12°C / 97%, gà 24 ngày, ẩm ước tính ≥ 75% → có câu nhắc theo dấu hiệu nền + R-G2', () => {
  const s = txt(R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: '' }) }));
  return /Ẩm chuồng chưa đo — mô hình ước ~\d+%, đã ≥ ẩm mục tiêu 75%/.test(s) && /nền vón/.test(s) && /ẩm kế > 80%/.test(s) && /tăng gió 1 nấc \(tối đa 2 × sàn\)/.test(s) && /sưởi giữ nhiệt mục tiêu/.test(s); });
t('Nhắc: ẩm đo bằng máy → không nhắc (R-G2 / mốc ẩm đo lo)', () => !/Ẩm chuồng chưa đo/.test(txt(R({ vals: V({ age: 24, oT: 17, oR: 92, mT: 22, mR: 88 }) }))));
t('Nhắc: ẩm từ nhiệt kế khô–ướt → không nhắc', () => !/Ẩm chuồng chưa đo/.test(txt(R({ vals: V({ age: 24, oT: 17, oR: 92, mT: 22, mR: '', mTw: 20.5 }) }))));
t('Nhắc: ngoài 21°C → không nhắc (ngoài < 20°C, quy ước)', () => !/Ẩm chuồng chưa đo/.test(txt(R({ vals: V({ age: 24, oT: 21, oR: 95, mT: 23, mR: '' }) }))));
t('Nhắc: gà 6 ngày → không nhắc (gà > 7 ngày như mốc ẩm A3)', () => !/Ẩm chuồng chưa đo/.test(txt(R({ vals: V({ age: 6, oT: 17, oR: 92, mT: 30, mR: '', sSuoi: true }) }))));
t('Nhắc: ẩm ước tính dưới mục tiêu (ngoài 10°C / 60%) → không nhắc', () => !/Ẩm chuồng chưa đo/.test(txt(R({ vals: V({ age: 30, oT: 10, oR: 60, mT: 21, mR: '' }) }))));
t('Nhắc: có trong tin "Gửi chủ trại"', () => /Ẩm chuồng chưa đo/.test(R({ vals: V({ age: 24, oT: 17, oR: 92, mT: 22, mR: '' }) }).share || ''));

t('gioThaiAm: sáng lạnh ẩm, trưa 19°C / 60% → khung 11–16h, tốn sưởi ≤ 40% bây giờ', () => {
  const r = R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: '' }), wxJson: wxJson() }), s = txt(r);
  return /Giờ thải ẩm rẻ nhất 24 giờ tới: 11h–17h/.test(s) && /tốn sưởi chỉ ~\d+% so với bây giờ/.test(s) && +(s.match(/tốn sưởi chỉ ~(\d+)%/) || [])[1] <= 40; });
t('gioThaiAm: bây giờ chênh ẩm tuyệt đối < 1 g/m³ (17°C / 88%, gà 30 ngày), 24 giờ tới nồm 22°C / 99% → "thêm gió gần như không làm khô"', () => {
  const s = txt(R({ vals: V({ age: 30, oT: 17, oR: 88, mT: 21, mR: '' }), wxJson: wxJson({ t: () => 22, rh: () => 99 }) }));
  return /Ẩm chuồng chưa đo/.test(s) && /24 giờ tới khí ngoài ẩm gần bằng trong chuồng/.test(s); });
t('gioThaiAm: bây giờ (12h, Kestrel 19°C / 60%) đã là giờ khô ấm nhất, ẩm đo 88% → "Từ bây giờ tới 17h"', () => {
  const s = txt(R({ vals: V({ age: 24, oT: 19, oR: 60, mT: 21, mR: 88 }), wxJson: wxJson({ now: '2027-01-02T12:00' }) }));
  return /Từ bây giờ tới 17h/.test(s) && /thải ẩm rẻ nhất 24 giờ tới/.test(s); });
t('gioThaiAm: 24 giờ như nhau (không có giờ rẻ hơn ≥ 1,3 lần) → không gợi ý', () => {
  const s = txt(R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: '' }), wxJson: wxJson({ t: () => 12, rh: () => 80 }) }));
  return /Ẩm chuồng chưa đo/.test(s) && !/thải ẩm rẻ nhất|gần như không làm khô/.test(s); });
t('gioThaiAm: không nhắc ẩm và ẩm đo không cao → không gợi ý giờ', () => !/thải ẩm rẻ nhất/.test(txt(R({ vals: V({ age: 30, oT: 10, oR: 60, mT: 21, mR: '' }), wxJson: wxJson() }))));
t('gioThaiAm: ẩm đo 88% (> mục tiêu + 5) lúc 12°C → có gợi ý giờ, không có câu nhắc ẩm chưa đo', () => {
  const s = txt(R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: 88 }), wxJson: wxJson() }));
  return /Khung 11h–17h .* là lúc thải ẩm rẻ nhất 24 giờ tới/.test(s) && !/Ẩm chuồng chưa đo/.test(s); });
t('Soát v1 NÊN SỬA 3 — R-G2 đã tăng gió (ẩm đo 86%): câu giờ thải ẩm chỉ bảo giữ nấc của bảng, không "tăng 1 nấc … rồi trả về"', () => {
  const s = txt(R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21.5, mR: 86 }), wxJson: wxJson() }));
  return /Bảng đã tính gió thải ẩm theo số đo — giữ đúng nấc của bảng, không tăng thêm/.test(s) && !/trong khoảng này rồi trả về/.test(s); });
t('Dự báo không vào lịch sử / hồ sơ (không lưu thời tiết)', () => {
  const r = R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: '' }), wxJson: wxJson() });
  return !/temperature_2m|"gio"|wxGio/.test(JSON.stringify(r.lichSu || '') + (r.profs || '') + (r.csv || '')); });
t('Open-Meteo thiếu phần theo giờ → vẫn tính bình thường, không gợi ý giờ', () => {
  const w = wxJson(); delete w.hourly; const r = R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: '' }), wxJson: w }), s = txt(r);
  return !r.err && /Ẩm chuồng chưa đo/.test(s) && !/thải ẩm rẻ nhất/.test(s); });
t('Open-Meteo giờ hiện tại không có trong danh sách → không gợi ý giờ', () => !/thải ẩm rẻ nhất/.test(txt(R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: '' }), wxJson: wxJson({ now: '2027-02-01T07:00' }) }))));
t('Open-Meteo không có số ngoài (để trống Kestrel) → dùng số hiện tại của Open-Meteo, gợi ý giờ vẫn có', () => {
  const s = txt(R({ vals: V({ age: 24, mT: 21, mR: '' }), wxJson: wxJson() }));
  return /Open-Meteo/.test(s) && /Giờ thải ẩm rẻ nhất 24 giờ tới: 11h–17h/.test(s); });
t('Soát v1 CHẶN 1 — nồm (ngoài 18°C / 98%, gà 35 ngày, ẩm chưa đo): không nhắc tăng gió / dùng sưởi', () => {
  const s = txt(R({ vals: V({ age: 35, oT: 18, oR: 98, mT: 21, mR: '' }), wxJson: wxJson() }));
  return !/Ẩm chuồng chưa đo/.test(s) && !/thải ẩm rẻ nhất/.test(s); });
t('Soát v1 NÊN SỬA 2a — tunnel, gà nóng: không nhắc "dùng sưởi"', () => {
  const s = txt(R({ mode: 'tunnel', vals: { age: 38, sN: 2, oT: 19.5, oR: 93, mT: 24, mR: '' } }));
  return !/dùng sưởi/.test(s) && !/Ẩm chuồng chưa đo/.test(s); });
t('Soát v1 NÊN SỬA 2b — chuồng khai máy sưởi 0 kW: không "dùng sưởi" / "tốn sưởi", nói "chuồng không có máy sưởi" / "chuồng mất nhiệt"', () => {
  const s = txt(R({ vals: V({ age: 35, oT: 12, oR: 97, mT: 22, mR: '' }), wxJson: wxJson() }, { kw: 0 }));
  return !/dùng sưởi|tốn sưởi/.test(s) && /chuồng không có máy sưởi/.test(s) && /chuồng mất nhiệt chỉ ~\d+%/.test(s); });
t('Soát v1 NÊN SỬA 2b — chưa có kW sưởi: câu nhắc ghi "chưa có thông số máy sưởi"', () => /chưa có thông số máy sưởi: chỉ tăng khi chuồng không lạnh dưới mục tiêu/.test(txt(R({ vals: V({ age: 35, oT: 12, oR: 97, mT: 22, mR: '' }) }, { kw: null }))));
t('Soát v1 NÊN SỬA 4 — dự báo lấy 7h, bấm tính 170 phút sau (Kestrel): bỏ giờ đã qua, không nói "Từ bây giờ tới 9h", khung vẫn 11h–17h', () => {
  const w = wxJson({ t: h => h === 7 || h === 8 ? 14 : h >= 11 && h <= 16 ? 19 : 12, rh: h => h === 7 || h === 8 || (h >= 11 && h <= 16) ? 60 : 97 });
  const s = txt(R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: '' }), wxJson: w, lechPhut: 170 }));
  return !/Từ bây giờ tới 9h/.test(s) && /Giờ thải ẩm rẻ nhất 24 giờ tới: 11h–17h/.test(s); });
t('Soát v1 gợi ý — giờ đầu là số ngoài đang dùng (Kestrel 12°C / 97%), không phải số dự báo giờ đó (14°C / 60%)', () => {
  const w = wxJson({ t: h => h === 7 ? 14 : h >= 11 && h <= 16 ? 19 : 12, rh: h => h === 7 || (h >= 11 && h <= 16) ? 60 : 97 });
  const s = txt(R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: '' }), wxJson: w }));
  return !/Từ bây giờ tới/.test(s) && /Giờ thải ẩm rẻ nhất 24 giờ tới: 11h–17h/.test(s); });
t('Soát v1 gợi ý — chuồng mẫu: không nhắc', () => !/Ẩm chuồng chưa đo/.test(txt(R({ vals: V({ age: 24, oT: 17, oR: 92, mT: 22, mR: '' }) }, { mau: true }))));
t('Soát v2 NÊN SỬA A — lấy GPS 23h, bấm tính 0h30 hôm sau: khung 11h–17h là hôm nay, không ghi "mai"', () => {
  const s = txt(R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: '' }), wxJson: wxJson({ now: '2027-01-02T23:00' }), lechPhut: 90 }));
  return /Giờ thải ẩm rẻ nhất 24 giờ tới: 11h–17h/.test(s) && !/mai 11h/.test(s); });
t('Soát v2 NÊN SỬA B — trạng thái không khớp (2 quạt chạy hết + sưởi 40 kW, trong 21,5°C): không gợi ý tăng gió', () => {
  const s = txt(R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21.5, mR: 86, sN: 2, sT1: '', sT2: '', sSuoi: true }), wxJson: wxJson() }));
  return /Kiểm 6 điểm/.test(s) && !/tăng gió 1 nấc/.test(s) && !/thải ẩm rẻ nhất/.test(s); });
t('Soát v2 gợi ý — "nóng" chỉ vì ẩm (ngoài 17°C / 92%, trong 22°C, chưa chọn hành vi gà) → vẫn nhắc', () => /Ẩm chuồng chưa đo/.test(txt(R({ seg: {}, vals: V({ age: 24, oT: 17, oR: 92, mT: 22, mR: '' }) }))));
t('Soát v2 gợi ý — chưa khai kW mà đang sưởi: câu nhắc bảo ghi kW ở Hồ sơ', () => /đang sưởi — ghi kW máy sưởi ở Hồ sơ/.test(txt(R({ vals: V({ age: 35, oT: 12, oR: 97, mT: 22, mR: '', sSuoi: true }) }, { kw: null }))));
t('Soát v3 NÊN SỬA C1 — gà dồn cục, lạnh (ngoài 12°C / 97%, trong 19°C, ẩm chưa đo): câu nhắc bảo làm ấm trước, không bảo tăng gió ngay', () => {
  const s = txt(R({ seg: { segGa: 'lanh' }, vals: V({ age: 24, oT: 12, oR: 97, mT: 19, mR: '' }) }));
  return /Ẩm chuồng chưa đo/.test(s) && /gà đang lạnh — làm ấm trước theo bảng/.test(s) && !/Có → tăng gió 1 nấc/.test(s); });
t('Soát v3 NÊN SỬA C2 — gà lạnh, ẩm đo 88%, có dự báo: câu giờ bảo làm ấm trước, không "rồi trả về"', () => {
  const s = txt(R({ seg: { segGa: 'lanh' }, vals: V({ age: 24, oT: 12, oR: 97, mT: 19, mR: 88 }), wxJson: wxJson() }));
  return /Gà đang lạnh — làm ấm trước theo bảng/.test(s) && /đủ ấm mà nền còn ướt thì tăng gió/.test(s) && !/rồi trả về/.test(s); });
t('Soát v3 NÊN SỬA D — bây giờ chênh ẩm tuyệt đối < 1 g/m³ (17°C / 92%, gà 24 ngày): câu nhắc không bảo tăng gió ngay, khớp câu giờ', () => {
  const s = txt(R({ vals: V({ age: 24, oT: 17, oR: 92, mT: 22, mR: '' }), wxJson: wxJson() }));
  return /chưa tăng gió, đợi giờ khô hơn/.test(s) && !/Có → tăng gió 1 nấc/.test(s) && /Bây giờ thêm gió gần như không làm khô/.test(s); });
t('Khung giờ qua nửa đêm ghi "mai"', () => {
  const s = txt(R({ vals: V({ age: 24, oT: 12, oR: 97, mT: 21, mR: '' }), wxJson: wxJson({ now: '2027-01-02T20:00' }) }));
  return /Giờ thải ẩm rẻ nhất 24 giờ tới: mai 11h–mai 17h/.test(s); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
