// Bài kiểm vòng 3 (reviewer độc lập 20/12): mỗi ca đỏ trên 34ade51. Chạy: node test/vong3.js
const { run } = require('./luot-kiem.js');
const C = require('../climate-core.js');
const F = require('path').join(__dirname, '../index.html');
const S2 = { trai: 'Trại mẫu', ten: 'S2', W: 14, L: 90, H: 2, N: 12600, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: null, inl_len: 1.2, inl_max: 7.5, inl_type: 3000, tight: 10 };
const R = sc => run(F, Object.assign({ prof: S2 }, sc));
const rowsOf = h => { const o = {}; for (const m of h.matchAll(/<tr class="(chg)?"><td>([^<]+)<\/td>(?:<td>([^<]*)<\/td>)?<td>([^<]*)<\/td><\/tr>/g)) o[m[2]] = { doi: !!m[1], dang: m[3], nen: m[4] }; return o; };
const H = C.house({ heater: { kw: 40 } });
const san = (d, To, RHo) => C.recommend(H, d, To, RHo).san.Q;
const T = [], t = (n, f) => T.push([n, f]);

t('C1 30 ngày, 1 quạt 60/240 + sưởi, đo lạnh 20°C, ngoài 16,2°C → không tắt sưởi, không tăng gió quá 1,3× sàn', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 30, sN: 1, sT1: 60, sT2: 240, sSuoi: true, mT: 20, mR: 68, oT: 16.2, oR: 53 } });
  return /lạnh/.test(r.html) && !/^Tắt/.test(rowsOf(r.html)['Sưởi'].nen) && r.dbg.qN <= 1.3 * Math.max(san(30, 16.2, 53), r.dbg.qS);
});
t('C2 gà 3 ngày, 0 quạt, đo lạnh 🔴 27°C → hẹn giờ ~sàn + sưởi, không "1 quạt chạy hết"', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 3, sN: 0, mT: 27, mR: 60, oT: 15, oR: 70 } });
  /* luật 8: bật ≥ 60 giây/chu kỳ 10 phút → tối thiểu 1/10 lưu lượng 1 quạt dù sàn thấp hơn */
  return !/^Tắt/.test(rowsOf(r.html)['Sưởi'].nen) && r.dbg.qN <= Math.max(1.5 * san(3, 15, 70), 40700 * 60 / 600) + 1;
});
t('C3a 42 ngày, ngoài 11,4°C, 1 quạt 60/240, đo nóng (lệch dự báo lớn) → không tunnel làm đầu giàn < MT−2 (luật 6)', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 42, sN: 1, sT1: 60, sT2: 240, mT: 23.2, mR: 77, oT: 11.4, oR: 59 } });
  const N = r.dbg.N; if (N.fam !== 'tunnel') return true;
  return C.feel(11.4, r.dbg.qN / (14 * 2 * 3600), 42) - C.target(42, 59) >= -2;
});
t('C3b 18 ngày tunnel 2 quạt, đầu giàn ĐO 7,8°C, CO₂ 2.600 → không thêm quạt tunnel', () => {
  const r = R({ mode: 'tunnel', vals: { age: 18, sN: 2, mTp: 7.8, mT: 30.8, mR: 83, mCO2: 2600, oT: 12.9, oR: 84 } });
  return !(r.dbg.N.fam === 'tunnel' && r.dbg.N.n > 2);
});
t('C4 12 ngày, 1 quạt 60/540 + sưởi, đo nóng 🔴 32°C → phải tắt sưởi', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 12, sN: 1, sT1: 60, sT2: 540, sSuoi: true, mT: 32, mR: 60, oT: 18, oR: 75 } });
  return /nóng/.test(r.html) && /^Tắt/.test(rowsOf(r.html)['Sưởi'].nen);
});
t('N1 12 ngày, 1 quạt 90/510, CO₂ 3.100 → hẹn giờ khuyến cáo chu kỳ 5 phút (luật 8)', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 12, sN: 1, sT1: 90, sT2: 510, mT: 28.3, mR: 63, mCO2: 3100, oT: 13.9, oR: 56 } });
  const N = r.dbg.N; return !(N.T1 && N.T2 != null) || Math.abs(N.T1 + N.T2 - 300) <= 1;
});
t('N2 12 ngày, 1 quạt 300/300, đo 🔴 nóng 31,5°C → không "Giữ cách đang chạy", bảng phải có dòng ĐỔI', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 12, sN: 1, sT1: 300, sT2: 300, mT: 31.5, mR: 60, oT: 18, oR: 75 } });
  return !(/🔴/.test(r.html) && (/class="act">Giữ cách đang chạy/.test(r.html) || !/class="chg"/.test(r.html)));
});
t('C5c+ 5 ngày, 0 quạt, đo trong vùng → lưu lượng khuyến cáo ≤ 1,5× sàn (hẹn giờ, không 1 quạt chạy hết)', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 5, sN: 0, mT: 30, mR: 60, oT: 20, oR: 70 } });
  return r.dbg.qN >= 0.98 * san(5, 20, 70) && r.dbg.qN <= 1.5 * san(5, 20, 70) + 40700 * 60 / 600;
});
t('Ngày 1 nhập hẹn giờ 30/270 (bật < 40 s) → khuyến cáo bật ≥ 40 s, chu kỳ 5–10 phút (luật 8 sửa 14.84)', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 1, sN: 1, sT1: 30, sT2: 270, sSuoi: true, mT: 29, mR: 62, mCO2: 2700, oT: 15, oR: 70 } });
  const N = r.dbg.N; return !(N.T1 && N.T2 != null) || (N.T1 >= 40 && N.T1 + N.T2 >= 298 && N.T1 + N.T2 <= 602);
});
t('Ngày 1 nhập hẹn giờ 60/240, đo lạnh → giảm gió bằng kéo dài thời gian nghỉ, vẫn ≥ sàn, chu kỳ ≤ 10 phút (luật 8 sửa)', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 1, sN: 1, sT1: 60, sT2: 240, sSuoi: true, mT: 29, mR: 62, oT: 15, oR: 70 } });
  const N = r.dbg.N; return r.dbg.qN < r.dbg.qS && r.dbg.qN >= 0.98 * r.dbg.san && N.T1 >= 40 && N.T1 + N.T2 <= 602;
});
t('Tunnel 1 quạt (biến tần), ngoài 11°C, đo hơi nóng → về chuyển tiếp không vượt gió đang chạy, không để đầu giàn < MT−2 (đợt 21/12)', () => {
  const r = R({ prof: Object.assign({}, S2, { vfd: true }), mode: 'tunnel', vals: { age: 12, oT: 11, oR: 83, mT: 29.8, mR: 58, sN: 1 } });
  return r.dbg.N.fam !== 'tunnel' && r.dbg.qN <= r.dbg.qS * 1.001 && r.dbg.bad.length === 0;
});
t('Gà 1 ngày, quạt 130 cm không biến tần, ngoài 10°C/75% → giao diện báo quạt tối thiểu quá to (soát 21/12)', () => {
  const r = R({ mode: '', vals: { age: 1, oT: 10, oR: 75, mT: 30.5, mR: 50 } });
  return /Quạt tối thiểu quá to/.test(r.html);
});
t('Chuồng có biến tần, gà 3 ngày → dòng Quạt hẹn giờ ghi Hz (quạt chạy f_min, không phải 50 Hz) (soát 2, 21/12)', () => {
  const r = R({ prof: Object.assign({}, S2, { vfd: true }), mode: '', vals: { age: 3, oT: 12, oR: 70, mT: 30, mR: 55 } });
  return / × \d+ Hz · T1 = bật/.test(r.html);
});
t('Gà 1 ngày, tunnel 1 quạt + giàn/phun, ngoài 8,7°C, đo nóng 35°C (không biến tần) → khuyến cáo đạt mọi ràng buộc, không vượt gió đang chạy (đợt 21/12)', () => {
  const r = R({ prof: Object.assign({}, S2, { fog: true }), mode: 'tunnel', vals: { age: 1, oT: 8.7, oR: 48, mT: 35.3, mR: 51, sN: 1, sGian: true, sPhun: true } });
  return r.dbg.bad.length === 0 && r.dbg.qN <= r.dbg.qS * 1.001;
});
t('A2 (24/12): CO₂ đo 2.700 ppm (dưới 3.000) → không tăng gió vì CO₂, ghi "đạt chuẩn"', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 10, sN: 1, sT1: 60, sT2: 240, sSuoi: true, mT: 27.5, mR: 60, mCO2: 2700, oT: 12, oR: 70 } });
  return !/CO₂ [\d.]+ ppm → tăng thông gió/.test(r.html) && /đạt chuẩn/.test(r.html);
});
t('A2 (24/12, gác): CO₂ đo 3.300 ppm → tăng gió đưa CO₂ về ~2.800 (≥ 3.300/2.800 × gió đang chạy)', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 10, sN: 1, sT1: 60, sT2: 240, sSuoi: true, mT: 27.5, mR: 60, mCO2: 3300, oT: 12, oR: 70 } });
  return r.dbg.qN >= r.dbg.qS * (3300 - 420) / (2800 - 420) * 0.98;
});
t('A3 (24/12): gà 20 ngày (ẩm mục tiêu 75%), đo ẩm 78% → không báo ẩm (mốc 👁 là 80%)', () => {
  const r = R({ mode: '', vals: { age: 20, oT: 16, oR: 85, mT: 24.5, mR: 78 } });
  return !/Ẩm 78% (&gt;|>)/.test(r.html);
});
t('A3 (24/12): gà 10 ngày (ẩm mục tiêu 66%), đo ẩm 73% → báo 👁 (> 71%)', () => {
  const r = R({ mode: '', vals: { age: 10, oT: 16, oR: 85, mT: 28, mR: 73 } });
  return /👁 Ẩm 73% (&gt;|>) 71%/.test(r.html);
});
t('Tunnel 1 quạt × 30 Hz (biến tần), ngoài 10°C, đo nóng mà đầu giàn lạnh → về chuyển tiếp hẹn giờ không vượt gió đang chạy (24/12)', () => {
  const r = R({ prof: Object.assign({}, S2, { vfd: true, fog: true }), mode: 'tunnel', vals: { age: 12, oT: 10, oR: 78, mT: 28.2, mR: 69, sN: 1, sHz: 30, sGian: true, mTf: 28.3, mRf: 69, mTp: 5.4 } });
  return r.dbg.bad.length === 0 && r.dbg.qN <= r.dbg.qS * 1.001;
});
t('Soát 24/12: NH₃ 12 + CO₂ 2.700 (dưới 3.000) → không ghi "thiếu thông gió: tăng thời gian bật" khi bảng không tăng gió', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 10, sN: 1, sT1: 60, sT2: 240, sSuoi: true, mT: 27.5, mR: 60, mCO2: 2700, mNH3: 12, oT: 12, oR: 70 } });
  return !(/thiếu thông gió: tăng thời gian bật/.test(r.html) && r.dbg.qN <= r.dbg.qS * 1.001);
});
t('Soát 24/12: cửa vách 1 quạt × 30 Hz (biến tần, gà 25 ngày) → lưu lượng theo đường quạt, dưới sàn → khuyến cáo tăng gió + báo dưới Hz tối thiểu', () => {
  const r = R({ prof: Object.assign({}, S2, { vfd: true }), mode: 'chuyen_tiep', vals: { age: 25, sN: 1, sHz: 30, mT: 23.5, mR: 68, oT: 15, oR: 70 } });
  return r.dbg.qS < r.dbg.san && r.dbg.qN >= r.dbg.san * 0.98 && /Hz tối thiểu/.test(r.html);
});
t('Soát 24/12 v2: gà 10 ngày nồm 20°C/95%, đo ẩm 73% (> mục tiêu 66% + 5) → có câu "ẩm cao do thời tiết"', () => {
  const r = R({ mode: '', vals: { age: 10, oT: 20, oR: 95, mT: 29, mR: 73 } });
  return !/👁 Ẩm/.test(r.html) || /do thời tiết/.test(r.html);
});
t('Soát 24/12 v2: cửa vách 1 quạt × 25 Hz (dưới tần số tối thiểu) → không hiện dự báo vô lý, không chẩn đoán "quạt chạy quá", có 🟠 dưới Hz tối thiểu', () => {
  const r = R({ prof: Object.assign({}, S2, { vfd: true }), mode: 'chuyen_tiep', vals: { age: 25, sN: 1, sHz: 25, mT: 23.5, mR: 68, oT: 15, oR: 70 } });
  const m = r.html.match(/Dự báo cho trạng thái đang chạy<\/span><b>([\d,]+)/);
  return !(m && parseFloat(m[1].replace(',', '.')) > 60) && !/quạt chạy quá/.test(r.html) && /Hz tối thiểu/.test(r.html);
});
t('Soát 24/12 v3: cửa vách 3 × 35 Hz (dưới Hz tối thiểu, 39 Hz từ D6 25/12), số đo trong vùng / lạnh → bảng không giữ, không đề xuất Hz < tối thiểu; tin gửi có câu 🟠', () => {
  const V = Object.assign({}, S2, { vfd: true }), zMin = Math.ceil(C.house({ fans: { vfd: true } }).fmin - 1e-9);
  const ok = N => N.fam === 'tunnel' || !(N.n > 0) || (N.hz || 50) >= zMin;
  const a = R({ prof: V, mode: 'chuyen_tiep', vals: { age: 25, sN: 3, sHz: 35, mT: 22.2, mR: 68, oT: 15, oR: 70 } });
  const b = R({ prof: V, mode: 'chuyen_tiep', vals: { age: 25, sN: 3, sHz: 35, mT: 20, mR: 68, oT: 12, oR: 70 } });
  return ok(a.dbg.N) && !a.dbg.N.keep && ok(b.dbg.N) && /Hz tối thiểu/.test(a.share || '') ;
});
t('Ẩn tab cũ (anh chốt 24/12): thanh tab chỉ còn Kiểm tra + Hồ sơ; không còn nút Nhập / Vận hành / Phân phối / Thiết kế', () => {
  const html = require('fs').readFileSync(F, 'utf8'), nav = (html.match(/<nav class="tabbar">([\s\S]*?)<\/nav>/) || [])[1] || '';
  const ts = [...nav.matchAll(/data-t="([^"]+)"/g)].map(m => m[1]);
  return ts.join(',') === 'tab-kiem,tab-chuong' && /repeat\(2,1fr\)!important/.test(html) && /<section id="tab-chuong"[^>]*>\s*<div class="instbanner">/.test(html);
});
/* ---- Bước 0 + kết quả 3 tầng (14.94, anh duyệt 24/12) ---- */
const HTML = () => require('fs').readFileSync(F, 'utf8');
const vao = r => (r.html.match(/<ol>([\s\S]*?)<\/ol>/) || [])[1] || '';
t('G7: không còn mảnh SVG lạc sau thẻ biểu tượng (hiện "\'>" đầu trang)', () => !/apple-touch-icon"[^>]*><rect/.test(HTML()) && !/<\/svg>'>/.test(HTML()));
t('G8: dòng phụ đúng mục đích app (không "phân phối gió" của tab cũ)', () => /Kiểm tra và khuyến cáo theo ngày tuổi gà/.test(HTML()) && !/Thông thoáng · quạt · sưởi · phân phối gió/.test(HTML()));
t('Nền sáng mặc định (14.94 nguyên tắc 6); chữ nội dung bảng không đơn cách (G5)', () => /--bg:#F4F6F3/.test(HTML()) && /\.lk #ctx,\.lk \.step,\.lk \.kv b,\.lk td,\.lk th,\.lk input,\.lk select\{font-family:var\(--sans\)\}/.test(HTML()));
t('G1: một mục tiêu duy nhất kèm ẩm dùng để tra; không còn "Mục tiêu (mô hình)"', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30.5, mR: 72, mTf: 31.2, mRf: 70, oT: 34, oR: 55 } });
  return !/Mục tiêu \(mô hình\)/.test(r.html) && /mục tiêu [\d,]+°C \(gà 30 ngày, ẩm \d+% đo\)/.test(r.html);
});
t('G9: ô "Đang chạy" trống ghi "chưa ghi", không "—"', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 20, sN: 2, mT: 23, mR: 65, oT: 18, oR: 70 } });
  return !/<td>—<\/td>/.test(r.html);
});
t('G2: số đo trong vùng, giữ cách đang chạy → tiêu đề "Cách chạy: giữ nguyên", không "Cần chỉnh"', () => {
  const r = R({ mode: 'chuyen_tiep', vals: { age: 21, sN: 1, sT1: 150, sT2: 150, mT: 24.4, mR: 63, oT: 15, oR: 75 } });
  return /Cách chạy: giữ nguyên/.test(r.html) && !/Cần chỉnh/.test(r.html) && /Giữ được|đúng khuyến cáo/.test(r.html);
});
t('Tầng 1: 🔴 nóng 30 ngày 6 quạt + giàn → ≤ 4 dòng việc (3 việc + đo lại), có "Quạt:" đổi và câu đo lại; nút Gửi chủ trại trước mục kỹ thuật', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30.5, mR: 72, mTf: 31.2, mRf: 70, oT: 34, oR: 55 } });
  const li = (vao(r).match(/<li/g) || []).length;
  return li >= 2 && li <= 4 && /Quạt: /.test(vao(r)) && /đo lại cùng chỗ/.test(vao(r)) && r.html.indexOf('shareBtn') < r.html.indexOf('KỸ THUẬT');
});
t('Dự kiến sau chỉnh: 6 → 9 quạt tunnel nóng → cảm nhận dự kiến thấp hơn số đo và không thấp hơn mô hình 9 quạt + độ lệch', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30.5, mR: 72, mTf: 31.2, mRf: 70, oT: 34, oR: 55 } });
  const k = r.duKien; return !!k && k.cn != null && /Dự kiến sau chỉnh: cảm nhận/.test(r.html) && k.cn < r.dbg.cn - 0.1;
});
t('Dự kiến sau chỉnh: đang sưởi → không ra số (ghi "chưa ước tính được")', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 3, sN: 1, sT1: 60, sT2: 540, sSuoi: true, mT: 27, mR: 55, oT: 10, oR: 80 } });
  return !r.duKien || !!r.duKien.khong;
});
t('Thử nhanh số quạt: cảm nhận không tăng khi thêm quạt; gió tăng; có mục trong trang khi nóng', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30.5, mR: 72, mTf: 31.2, mRf: 70, oT: 34, oR: 55 } });
  const a = r.thu; if (!a || a.length !== 9) return false;
  for (let i = 1; i < a.length; i++) if (!(a[i].cn <= a[i - 1].cn + 1e-9 && a[i].v >= a[i - 1].v)) return false;
  return /Thử nhanh số quạt tunnel/.test(r.html) && /id="thuQ"/.test(r.html);
});
t('Kết luận 4 ô: chưa ghi trạng thái → nói rõ bảng là mô hình', () => {
  const r = R({ mode: '', vals: { age: 21, mT: 24.4, mR: 63, oT: 15, oR: 75 } });
  return /Chưa ghi cách đang chạy/.test(r.html) && /Cách chạy theo mô hình/.test(r.html);
});
/* ---- soát độc lập 24/12 (giao diện 3 tầng) vòng 1 ---- */
const IDX = { trong_muc_tieu: 0, theo_doi: 1, can_chu_y: 2, khan: 3 };
const RP = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}) }, sc));
t('Soát UI v1-1: gà 3 ngày 🔴 lạnh + CO₂ 3.200 + NH₃ 12 → tầng 1 và tin gửi vẫn có "Gà con bị lạnh" (khí không đẩy mất câu lạnh)', () => {
  const r = RP({ mode: 'toi_thieu', vals: { age: 3, sN: 2, mT: 26, mR: 60, oT: 12, oR: 80, mCO2: 3200, mNH3: 12 } });
  return /Gà con bị lạnh/.test(vao(r)) && /Gà con bị lạnh/.test(r.share || '') && /CO₂ ≥ 3\.000/.test(vao(r)) && /NH₃/.test(vao(r));
});
t('Soát UI v1-2: phun sương chưa có cấp béc / lưu lượng → Dự kiến không ra số; thiếu Qtun → thử quạt không ra số', () => {
  const a = RP({ mode: 'tunnel', vals: { age: 7, sN: 1, mT: 35, mR: 55, oT: 35, oR: 50 } }, { fog: true });
  const b = RP({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30.5, mR: 72, mTf: 31.2, mRf: 70, oT: 34, oR: 55 } }, { Qtun: null });
  return (!a.duKien || !!a.duKien.khong) && (!b.duKien || !!b.duKien.khong) && /Chưa thử được — chưa có thông số/.test(b.html);
});
t('Soát UI v1-3: chưa ghi trạng thái, giàn hẹn giờ → thử quạt ở số quạt của bảng không vượt trần ẩm 85%', () => {
  const r = RP({ mode: '', vals: { age: 21, mT: 30, mR: 63, oT: 30, oR: 75 } }); const n = r.dbg.N.n;
  return r.thu && r.thu[n - 1].rh <= 85;
});
t('Soát UI v1-4: biến tần 5 × 35 Hz tunnel → thử quạt tại số quạt của bảng cùng mức với Dự kiến', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 30, sN: 5, sHz: 35, mT: 30, mR: 70, mTf: 31, mRf: 68, oT: 32, oR: 60 } }, { vfd: true });
  return !r.duKien || !!r.duKien.khong || r.thu[r.dbg.N.n - 1].lv.muc === r.duKien.lv.muc;
});
t('Soát UI v1-5: đang trong mục tiêu mà cách sửa dự kiến ≥ 🟠 → có cảnh báo "xấu hơn"', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 12, sN: 2, mT: 29.9, mR: 59, mTf: 30.4, mRf: 58, oT: 29, oR: 60 } });
  return !(r.dbg.muc === 'trong_muc_tieu' && r.duKien && r.duKien.lv && IDX[r.duKien.lv.muc] >= 2 && !/xấu hơn/.test(r.html));
});
t('Soát UI v1-6: chưa ghi trạng thái → không khẳng định "thiết bị đã chạy tối đa"', () => {
  const r = RP({ mode: '', vals: { age: 21, mT: 30, mR: 63, oT: 30, oR: 75 } });
  return !/thiết bị đã chạy tối đa|đã hết khả năng thiết bị/.test(r.html);
});
t('Soát UI gợi ý: cửa vách → tunnel không ra số dự kiến; tin gửi không lặp dòng đổi', () => {
  const r = RP({ mode: 'chuyen_tiep', vals: { age: 30, sN: 3, mT: 30, mR: 70, oT: 32, oR: 60 } });
  const sh = r.share || '', q = (sh.match(/Quạt/g) || []).length;
  return (!r.duKien || r.dbg.N.fam !== 'tunnel' || !!r.duKien.khong) && q <= 1;
});
t('Soát UI v2-1: chưa ghi trạng thái / lượt nhanh, nóng chạm trần → tin gửi không khẳng định "đã hết khả năng thiết bị", không mục quản lý đàn', () => {
  const a = RP({ mode: '', vals: { age: 35, mT: 33, mR: 70, oT: 36, oR: 50 } });
  const b = RP({ luot: 'N', mode: 'tunnel', vals: { age: 30, mT: 31, mR: 70, oT: 34, oR: 55 } });
  return !/đã hết khả năng thiết bị/.test(a.share) && !/đã hết khả năng thiết bị/.test(b.share) && !/Quản lý đàn khi nóng<\/summary>/.test(a.html);
});
t('Soát UI v2-2: chuyển tiếp 3 quạt, gà 38 ngày, ngoài 12°C → thử quạt không báo "Trong mục tiêu" cho số quạt trái luật 6 / dưới sàn', () => {
  const r = RP({ mode: 'chuyen_tiep', vals: { age: 38, sN: 3, mT: 24, mR: 75, oT: 12, oR: 70 } });
  const h = C.house({ heater: { kw: 40 } });
  return (r.thu || []).every((x, i) => { if (!x.lv || x.lv.muc !== 'trong_muc_tieu') return true;
    const Q = C.tunQ(h, i + 1, 50), v = Q / (h.A * 3600);
    return C.feel(12, v, 38) - C.target(38, 70) >= -2 && Q >= r.dbg.san * 0.98; })
    && !/<b>Trong mục tiêu<\/b>/.test(r.html.split('id="thuOut"')[1] || '');
});
t('Soát UI v2 gợi ý: tin gửi có câu đo lại khi đổi; khi giữ không lặp "Giữ cách đang chạy"', () => {
  const a = RP({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30.5, mR: 72, mTf: 31.2, mRf: 70, oT: 34, oR: 55 } });
  const b = RP({ mode: 'chuyen_tiep', vals: { age: 21, sN: 1, sT1: 150, sT2: 150, mT: 24.4, mR: 63, oT: 15, oR: 75 } });
  return /đo lại cùng chỗ/.test(a.share || '') && ((b.share || '').match(/Giữ cách đang chạy/g) || []).length === 1;
});
t('Soát UI v3-1: tunnel 4/9 quạt, gà 30 ngày, ngoài 24°C, 🟠 nóng → không nói "hết thiết bị / chạy tối đa"; 2 quạt gà 20 ngày cũng vậy', () => {
  const re = /hết khả năng thiết bị|thiết bị đã chạy tối đa|Đang chạy tối đa thiết bị/;
  const a = RP({ mode: 'tunnel', vals: { age: 30, sN: 4, mT: 27.1, mR: 70, oT: 24, oR: 70 } });
  const b = RP({ mode: 'tunnel', vals: { age: 20, sN: 2, mT: 28, mR: 70, oT: 24, oR: 70 } });
  return !re.test(a.html) && !re.test(a.share || '') && !re.test(b.html) && !re.test(b.share || '');
});
t('Soát UI v3-2: dự kiến sau chỉnh ≥ 🟠 và xấu hơn hiện tại (hoặc lật phía) → có cảnh báo "xấu hơn"', () => {
  const cs = [RP({ mode: 'tunnel', vals: { age: 20, sN: 2, mT: 28, mR: 70, oT: 24, oR: 70 } }), RP({ mode: 'chuyen_tiep', vals: { age: 30, sN: 2, mT: 19.5, mR: 70, oT: 14, oR: 75 } })];
  return cs.every(r => { const k = r.duKien; if (!k || k.khong) return true; const i = IDX[k.lv.muc], j = IDX[r.dbg.muc];
    const xau = i >= 2 && (i > j || (k.lv.phia && r.dbg.phia && k.lv.phia !== r.dbg.phia)); return !xau || /xấu hơn/.test(r.html); });
});
t('Soát UI v3-3: tunnel 5 quạt, số đo lệch dự báo quá lớn (🔴 nóng 40 ngày) → thử quạt không báo "Trong mục tiêu"', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 40, sN: 5, mT: 31.7, mR: 70, oT: 26, oR: 60 } });
  return (r.thu || []).every(x => !x.lv || x.lv.muc !== 'trong_muc_tieu') && !/<b>Trong mục tiêu<\/b>/.test(r.html.split('id="thuOut"')[1] || '');
});
/* ---- 14.96 anh duyệt 24/12 ---- */
t('14.96 luật 6 hai đầu: gà 12 ngày, ngoài 29°C, tunnel 2 quạt, đang trong mục tiêu → giữ 2 quạt (không bớt), nhắc đo đầu giàn bằng Kestrel', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 12, sN: 2, mT: 29.9, mR: 59, mTf: 30.4, mRf: 58, oT: 29, oR: 60 } });
  return r.dbg.N.fam === 'tunnel' && r.dbg.N.n === 2 && /Đo nhiệt và gió ở đầu giàn bằng Kestrel/.test(vao(r)) && !/xấu hơn/.test(r.html);
});
t('14.96 luật 6 hai đầu: gà 20 ngày, ngoài 24°C, tunnel 2 quạt, đo nóng → không bớt còn 1 quạt (phần vượt lớn nhất nhỏ nhất = 2 quạt)', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 20, sN: 2, mT: 28, mR: 70, oT: 24, oR: 70 } });
  return r.dbg.N.fam === 'tunnel' && r.dbg.N.n >= 2 && /Luật 6 hai đầu/.test(r.html) && /Giới hạn ở luật 6/.test(r.html);
});
t('14.96 luật 6 hai đầu: đầu giàn ĐO 25°C → câu việc nói đầu giàn đo được lạnh, giữ quạt, xem gà dồn tụm', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 20, sN: 2, mT: 28, mR: 70, mTp: 25, oT: 24, oR: 70 } });
  return r.dbg.N.n >= 2 && /Đầu giàn lạnh hơn mục tiêu [\d,]+°C nhưng giảm gió/.test(vao(r));
});
t('14.96 G3: 🔴 nóng 30 ngày 6 quạt + giàn, mô hình cùng chiều → nhảy thẳng số quạt mô hình (9), giàn vẫn chạy liên tục', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30.5, mR: 72, mTf: 31.2, mRf: 70, oT: 34, oR: 55 } });
  const R2 = rowsOf(r.html); return r.dbg.N.n === 9 && /Bơm giàn chạy/.test(R2['Giàn / phun'].nen) && !/nghỉ/.test(R2['Giàn / phun'].nen) && /chạy ngay số quạt theo mô hình/.test(r.html);
});
t('14.96 G3: 🟠 nóng, số đo chưa khớp → vẫn chỉnh 1 nấc', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 30, sN: 5, mT: 28.5, mR: 72, oT: 31, oR: 65 } });
  return r.dbg.muc === 'can_chu_y' && r.dbg.N.n === 6;
});
t('14.96 G3: 🔴 mà số đo lệch dự báo quá lớn (nghi nhập sai) → vẫn 1 nấc', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 30, sN: 4, mT: 29, mR: 70, oT: 32, oR: 60 } });
  return r.dbg.muc === 'khan' && r.dbg.N.n === 5;
});
t('14.96 lịch sử: 2 lượt (đo lại) → lưu 2 bản ghi mới nhất trước, có số ngoài "lúc đo", xuất CSV có tiêu đề; trang có mục lịch sử', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30.5, mR: 72, mTf: 31.2, mRf: 70, oT: 34, oR: 55 }, redo: { mT: 29.8, mR: 74 } });
  const ls = r.lichSu || [];
  return ls.length === 2 && ls[0].do.t === 29.8 && ls[1].do.t === 30.5 && ls[0].ngoai_luc_do.t === 34 && /^\ufeffluc_gio_may,tuoi,/.test(r.csv || '') && (r.csv.split('\n').length === 3) && /Lịch sử chuồng này \(2 lượt\)/.test(r.html);
});
t('14.96 lịch sử: số ngoài lưu chỉ để xem — phần tính không đọc lịch sử (khóa lịch sử chỉ đọc trong histOf)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'luot-kiem.js'), 'utf8');
  const fn = src.slice(src.indexOf('function compute('), src.indexOf('const hetTB'));
  return fn.length > 1000 && !/histOf|loadHist|K_HIST/.test(fn);
});
/* ---- soát 14.96 vòng 1 ---- */
t('Soát 14.96 v1-C1: ngoài 8°C, 45 ngày, tunnel 1 quạt, 🟠 nóng, đầu giàn vượt 11,7°C → về cửa vách (không giữ tunnel)', () => RP({ mode: 'tunnel', vals: { age: 45, sN: 1, mT: 18.5, mR: 65, oT: 8, oR: 75 } }).dbg.N.fam !== 'tunnel');
t('Soát 14.96 v1-C1b: 30 ngày, ngoài 14°C, tunnel 1 quạt — đo nóng hơn không được ít làm mát hơn (21 → 23 → 26°C)', () => {
  const f = mT => RP({ mode: 'tunnel', vals: { age: 30, sN: 1, mT, mR: 65, oT: 14, oR: 75 } }).dbg.N, rank = N => (N.fam === 'tunnel' ? 100 : 0) + N.n;
  const a = f(21), b = f(23), c = f(26); return rank(b) >= rank(a) && rank(c) >= rank(b);
});
t('Soát 14.96 v1-C2: CO₂ 3.400, 45 ngày, tunnel 6 quạt, ngoài 20°C → không giảm lưu lượng', () => { const r = RP({ mode: 'tunnel', vals: { age: 45, sN: 6, mT: 25, mR: 65, oT: 20, oR: 75, mCO2: 3400 } }); return r.dbg.qN >= r.dbg.qS * 0.95; });
t('Soát 14.96 v1-N1: đầu giàn đo lúc giàn chạy không dùng cho cách tắt giàn (gà 9 ngày, ngoài 36°C) → không báo "đầu giàn lạnh"', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 9, sN: 1, sGian: true, mT: 28, mR: 75, mTp: 30, oT: 36, oR: 50 } });
  return (r.dbg.N.gian || r.dbg.N.phun) || !/Đầu giàn lạnh hơn|Giới hạn ở luật 6/.test(r.html);
});
t('Soát 14.96 v1: gà 12 ngày nóng — không chọn số quạt vượt trần gió UGA 1,5 m/s', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 12, sN: 2, mT: 33, mR: 70, oT: 29, oR: 70 } });
  return r.dbg.N.fam !== 'tunnel' || r.dbg.qN / (14 * 2 * 3600) <= 1.5 + 1e-6 || r.dbg.N.n <= 2;
});
t('Soát 14.96 v1-C3: lịch sử hỏng trong máy (chuỗi / bản ghi thiếu trường) → lượt kiểm vẫn ra kết quả, CSV vẫn xuất', () => {
  const sc = { mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30.5, mR: 72, oT: 34, oR: 55 } };
  const a = RP(Object.assign({ store: { khga_v2_lich_su: JSON.stringify({ schema: 1, data: { c1: 'abc' } }) } }, sc));
  const b = RP(Object.assign({ store: { khga_v2_lich_su: JSON.stringify({ schema: 1, data: { c1: [{ t: 1 }, null, 'x'] } }) } }, sc));
  const c = RP(Object.assign({ store: { khga_v2_lich_su: '{hỏng' } }, sc));
  return [a, b, c].every(r => !r.err && /id="bangChay"/.test(r.html)) && (b.csv || '').split('\n').length >= 3;
});
t('Soát 14.96 v1: lịch sử của bản app mới hơn (schema 2) → không ghi đè', () => {
  const r = RP({ store: { khga_v2_lich_su: JSON.stringify({ schema: 2, data: { c1: [{ t: 5, moi: true }] } }) }, mode: 'tunnel', vals: { age: 30, sN: 6, mT: 30, mR: 70, oT: 34, oR: 55 } });
  return !r.err && /id="bangChay"/.test(r.html) && (r.lichSu || []).length === 0;
});
t('Soát 14.96 v1-N3: CSV ghi giờ máy (không phải giờ UTC có Z)', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 30, sN: 6, mT: 30, mR: 70, oT: 34, oR: 55 } });
  const l = (r.csv || '').split('\n')[1] || ''; return /^"\d{4}-\d\d-\d\d \d\d:\d\d"/.test(l) && !/Z"/.test(l.split(',')[0]);
});
t('Soát 14.96 v2-C1: 40 ngày, ngoài 14°C, tunnel 1 quạt, đo 22,5°C 🔴 → không giữ, tăng gió (cửa vách nhiều quạt hơn)', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 40, sN: 1, mT: 22.5, mR: 65, oT: 14, oR: 70 } });
  return !r.dbg.N.keep && r.dbg.qN > r.dbg.qS * 1.2;
});
t('Soát 14.96 v2-C1b: 28 ngày, ngoài 17°C, tunnel 1 quạt, đo 22,5°C (🟠) → không giữ nguyên', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 28, sN: 1, mT: 22.5, mR: 65, oT: 17, oR: 70 } });
  return !(r.dbg.muc !== 'trong_muc_tieu' && r.dbg.N.keep);
});
t('Soát 14.96 v2 gợi ý: G3 không nhảy quá tay — 32 ngày, ngoài 23°C, tunnel 1 quạt 🔴 → số quạt có dự kiến ≤ vùng trên, không thừa', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 32, sN: 1, mT: 27, mR: 65, oT: 23, oR: 70 } });
  const k = r.duKien; return !(k && k.lv && k.lv.phia === 'lanh' && IDX[k.lv.muc] >= 1);
});
/* ---- soát 14.96 vòng 3 ---- */
t('Soát 14.96 v3-C1: trần UGA không bớt số quạt đang chạy — gà 10 ngày, ngoài 30°C, tunnel 5, 🟠 nóng → không bớt quạt', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 10, sN: 5, mT: 33.2, mR: 65, oT: 30, oR: 70 } }); return !(r.dbg.N.fam === 'tunnel' && r.dbg.N.n < 5); });
t('Soát 14.96 v3-N1a: tuổi ±1 — ngoài 26°C, tunnel 1, đo 28°C: gà 22 ngày không ít quạt hơn gà 21 ngày', () => {
  const f = age => RP({ mode: 'tunnel', vals: { age, sN: 1, mT: 28, mR: 65, oT: 26, oR: 65 } }).dbg; const a = f(21), b = f(22);
  return !(a.N.fam === 'tunnel' && b.N.fam === 'tunnel' && b.N.n < a.N.n); });
t('Soát 14.96 v3-N1b: tuổi ±1 — ngoài 26°C, tunnel 2, đo 30°C 🔴: gà 27 ngày không ít quạt hơn gà 26 ngày', () => {
  const f = age => RP({ mode: 'tunnel', vals: { age, sN: 2, mT: 30, mR: 65, oT: 26, oR: 65 } }).dbg; const a = f(26), b = f(27);
  return !(a.N.fam === 'tunnel' && b.N.fam === 'tunnel' && b.N.n < a.N.n); });
t('Soát 14.96 v3-N1c: tuổi ±1 — ngoài 22°C, tunnel 1, đo 26°C 🟠: gà 21 ngày không ít gió hơn gà 20 ngày', () => {
  const f = age => RP({ mode: 'tunnel', vals: { age, sN: 1, mT: 26, mR: 65, oT: 22, oR: 65 } }).dbg; const a = f(20), b = f(21);
  return !(a.N.fam === b.N.fam && b.qN < a.qN * 0.99); });
t('Soát 14.96 v3-N2: gà nóng, đầu giàn ước tính — gà 16 ngày, ngoài 27°C, tunnel 9, 👁 nóng → không bớt quạt làm dự kiến xấu hơn', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 16, sN: 9, mT: 30.9, mR: 65, oT: 27, oR: 60 } }), k = r.duKien;
  return !(r.dbg.N.fam === 'tunnel' && r.dbg.N.n < 9 && k && k.lv && IDX[k.lv.muc] > IDX[r.dbg.muc]); });
/* ---- 14.99 (anh duyệt 25/12) ---- */
const S4 = { mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, mT: 31.5, mR: 75, oT: 35, oR: 55 } };
const S5 = { mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, mT: 30, mR: 78, oT: 36, oR: 55 } };
t('14.99-1: không nhập ẩm → vẫn tính, ghi "ẩm … ước tính", mục tiêu dạng khoảng', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30.5, oT: 34, oR: 55 } });
  return /id="bangChay"/.test(r.html) && /ước tính, chưa đo/.test(r.html) && /mục tiêu [\d,]+–[\d,]+°C/.test(r.html) && /ước tính, chưa đo/.test(r.share || '');
});
t('14.99-1: nhiệt kế khô–ướt 30 / 25 → ẩm 67% (WMO, A = 6,53·10⁻⁴)', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 30, sN: 6, sGian: true, mT: 30, mTw: 25, oT: 34, oR: 55 } });
  return Math.abs(C.amTuKhoUot(30, 25) - 66.8) < 0.3 && /ẩm 67% nhiệt kế khô–ướt/.test(r.html) && C.amTuKhoUot(30, 31) === null;
});
t('14.99-1: nhiệt kế ướt cao hơn khô → báo, không tính', () => { const r = RP({ mode: '', vals: { age: 21, mT: 24, mTw: 25, oT: 18, oR: 70 } }); return /Nhiệt kế ướt/.test(r.msg) && !/id="bangChay"/.test(r.html); });
t('14.99-1: mất mạng, chỉ nhiệt kế ngoài + chọn "nồm ẩm" → tính được, ghi ẩm ngoài ước tính thô', () => {
  const r = RP({ mode: 'toi_thieu', seg: { segAmNgoai: 'nom' }, vals: { age: 25, sN: 1, sT1: 40, sT2: 260, mT: 23, oT: 20 } });
  return /id="bangChay"/.test(r.html) && /ước tính thô/.test(r.html);
});
t('14.99-1: ẩm ước tính > 80% → không khuyên bật giàn khi chưa đo (đo 80% thì có giàn)', () => {
  const a = RP({ mode: 'tunnel', vals: { age: 30, sN: 9, mT: 31, oT: 34, oR: 70 } }), b = RP({ mode: 'tunnel', vals: { age: 30, sN: 9, mT: 31, mR: 80, oT: 34, oR: 70 } });
  return a.lichSu[0].do.rh > 80 && !a.dbg.N.gian && b.dbg.N.gian;
});
t('14.99-1: ẩm đo được thì không có khoảng mục tiêu, không "mức chưa chắc"', () => { const r = RP(S5); return !/Mức chưa chắc/.test(r.html) && /ẩm 78% đo/.test(r.html); });
t('14.99-2: số đạt + gà há mỏ → làm mát 1 nấc, mức 👁 nóng theo gà, hai nhãn "Theo số / Theo gà"', () => {
  const r = RP({ mode: 'chuyen_tiep', seg: { segGa: 'nong' }, vals: { age: 21, sN: 1, sT1: 150, sT2: 150, mT: 24.4, mR: 63, oT: 15, oR: 75 } });
  return r.dbg.muc === 'theo_doi' && r.dbg.phia === 'nong' && r.dbg.N.T1 > 150 && /Theo số: Trong mục tiêu · Theo gà: 😮 há mỏ — <b>khác nhau/.test(r.html);
});
t('14.99-2: số đạt + gà dồn cục → làm ấm 1 nấc, không ra số dự kiến theo số đo bị nghi', () => {
  const r = RP({ mode: 'chuyen_tiep', seg: { segGa: 'lanh' }, vals: { age: 21, sN: 1, sT1: 150, sT2: 150, mT: 24.4, mR: 63, oT: 15, oR: 75 } });
  return r.dbg.phia === 'lanh' && r.dbg.N.T1 < 150 && (!r.duKien || !!r.duKien.khong) && !/xấu hơn/.test(r.html);
});
t('14.99-2: số 🔴 nóng + gà rải đều → chỉ 1 nấc (không nhảy số quạt mô hình)', () => {
  const r = RP({ mode: 'tunnel', seg: { segGa: 'dat' }, vals: { age: 30, sN: 6, sGian: true, mT: 30.5, mR: 72, mTf: 31.2, mRf: 70, oT: 34, oR: 55 } });
  return r.dbg.N.n === 7;
});
t('14.99-2: số lạnh + gà há mỏ (ngược) → không làm ấm; câu kiểm nhiệt kế', () => {
  const r = RP({ mode: 'toi_thieu', seg: { segGa: 'nong' }, vals: { age: 3, sN: 2, mT: 26, mR: 60, oT: 12, oR: 80 } });
  return r.dbg.qN >= r.dbg.qS && !r.dbg.N.suoi && /kiểm lại nhiệt kế/.test(r.html);
});
t('14.99-2: số đạt + gà 🥵 → mức ít nhất 🟠; số nóng + 🥵 → 🔴', () => {
  const a = RP({ mode: 'chuyen_tiep', seg: { segGa: 'ratnong' }, vals: { age: 21, sN: 1, sT1: 150, sT2: 150, mT: 24.4, mR: 63, oT: 15, oR: 75 } });
  const b = RP({ mode: 'tunnel', seg: { segGa: 'ratnong' }, vals: { age: 30, sN: 5, mT: 28.5, mR: 72, oT: 31, oR: 65 } });
  return IDX[a.dbg.muc] >= 2 && b.dbg.muc === 'khan';
});
t('14.99-2: lịch sử lưu hành vi gà và nguồn ẩm', () => {
  const r = RP({ mode: 'tunnel', seg: { segGa: 'nong' }, vals: { age: 30, sN: 6, mT: 30, oT: 33, oR: 60 } });
  return r.lichSu[0].hanh_vi === 'nong' && r.lichSu[0].am_nguon === 'uoc_tinh';
});
t('14.99-3: ghi 9 quạt + giàn mà chuồng nóng hơn tính → không "hết khả năng thiết bị", có "Kiểm 6 điểm" và giới hạn có số', () => {
  const r = RP(S4);
  return !/hết khả năng thiết bị|thiết bị đã chạy tối đa|Đang chạy tối đa thiết bị/.test(r.html) && /Kiểm 6 điểm trước khi kết luận/.test(r.html) && /Giới hạn ở đâu: khí hậu/.test(r.html) && !/hết khả năng/.test(r.share || '');
});
t('14.99-3: đủ thiết bị, số đo khớp mô hình (S5) → giới hạn khí hậu kèm nhiệt kế ướt, không bắt kiểm 6 điểm', () => {
  const r = RP(S5); return /nhiệt kế ướt ngoài [\d,]+°C/.test(r.html) && !/Kiểm 6 điểm trước/.test(r.html) && /quản lý đàn/.test(r.html);
});
t('14.99-3: lõi gioiHan — làm mát không hạ quá ẩm 85%; cảm nhận khí hậu ≤ chuồng chạy hết', () => {
  const h = C.house({ W: 14, L: 90, H: 2, N: 12600, fans: { n: 9, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 }, heater: { kw: 40 } });
  const g = C.gioiHan(h, 35, 35, 55); return g.kh.rh <= 85.01 && g.kh.cn <= g.chuong.cn + 1e-9 && g.twb > 27 && g.twb < 28.5 && g.kh.t >= g.twb;
});
/* ---- soát 14.99 vòng 1 ---- */
t('Soát 14.99 v1-C1 CO2 3300 + dồn cục: không bớt gió dưới đang chạy', ()=>{ const r=RP({ mode:'chuyen_tiep', seg:{segGa:'lanh'}, vals:{ age:21, sN:2, mT:24.4, mR:63, mCO2:3300, oT:15, oR:75 } }); return r.dbg.qN >= r.dbg.qS*0.999; });
t('Soát 14.99 v1-C1b CO2 3300 + dồn cục hẹn giờ: không giảm T1', ()=>{ const r=RP({ mode:'toi_thieu', seg:{segGa:'lanh'}, vals:{ age:10, sN:1, sT1:60, sT2:240, sSuoi:true, mT:31, mR:63, mCO2:3300, oT:12, oR:75 } }); return r.dbg.qN >= r.dbg.qS*0.999; });
t('Soát 14.99 v1-C2 số lạnh 👁 + gà há mỏ, 6 quạt + giàn, ngoài 33: không tắt giàn', ()=>{ const r=RP({ mode:'tunnel', seg:{segGa:'nong'}, vals:{ age:35, sN:6, sGian:true, mT:22, mR:80, oT:33, oR:60 } }); return r.dbg.N.gian===true; });
t('Soát 14.99 v1-N1 số đạt + gà há mỏ, đủ 9 quạt + giàn: không "hết khả năng thiết bị", có kiểm 6 điểm', ()=>{ const r=RP({ mode:'tunnel', seg:{segGa:'nong'}, vals:{ age:35, sN:9, sGian:true, mT:24.5, mR:80, oT:33, oR:60 } }); return !/hết khả năng thiết bị|Đang chạy tối đa thiết bị|thiết bị đã chạy tối đa/.test(r.html) && /Kiểm 6 điểm/.test(r.html); });
t('Soát 14.99 v1-N2 lượt nhanh, số lạnh + gà há mỏ: không khuyên bật sưởi', ()=>{ const r=RP({ luot:'N', seg:{segGa:'nong'}, vals:{ age:10, mT:26, mR:60, oT:15, oR:80 } }); return !r.dbg.N.suoi && !/Chạy theo bảng: Sưởi/.test(r.html); });
t('Soát 14.99 v1-N3 hồ sơ thiếu số quạt/lưu lượng: không ra số "chuồng theo hồ sơ ~x°C"', ()=>{ const r=RP({ prof:Object.assign({},S2,{fans_n:null,Qtun:null}), luot:'N', vals:{ age:35, mT:31.5, mR:75, oT:35, oR:55 } }); return !/chuồng theo hồ sơ[^;.]*~[\d,]+°C/.test(r.html); });
t('Soát 14.99 v1-N4 mùa đông cửa vách lệch dự báo quá lớn: không bắt kiểm 6 điểm tunnel/giàn', ()=>{ const r=RP({ mode:'chuyen_tiep', vals:{ age:21, sN:2, mT:28, mR:60, oT:10, oR:80 } }); return !/Kiểm 6 điểm/.test(r.html); });
t('Soát 14.99 v1-N6 chia sẻ: phía theo gà không đi với lệch ngược dấu', ()=>{ const r=RP({ mode:'toi_thieu', seg:{segGa:'lanh'}, vals:{ age:10, sN:1, sT1:60, sT2:240, sSuoi:true, mT:31, mR:63, oT:12, oR:75 } }); return !/lạnh: lệch [\d]/.test(r.share); });
t('Soát 14.99 v1-N7 CSV có nguồn ẩm + hành vi gà', ()=>{ const r=RP({ mode:'tunnel', seg:{segGa:'nong'}, vals:{ age:30, sN:6, mT:30, oT:33, oR:60 } }); const h=r.csv.split('\n')[0]; return /am_nguon/.test(h) && /hanh_vi/.test(h); });
/* ---- soát 14.99 vòng 2 ---- */
t('Soát 14.99 v2-C1: không ẩm kế, 9 quạt + giàn đang chạy ngày 34°C → không tắt giàn theo ẩm ước tính, có câu đo khô–ướt; tắt giàn thì không ra kết luận ngược', () => {
  const a = RP({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: true, mT: 30, oT: 34, oR: 60 } });
  return a.dbg.N.gian === true && /đo nhiệt kế khô–ướt/.test(a.html);
});
t('Soát 14.99 v2-C2: gà 🥵, tunnel 5 quạt vướng luật 6 → không bỏ tunnel, không bớt gió', () => {
  const r = RP({ mode: 'tunnel', seg: { segGa: 'ratnong' }, vals: { age: 8, sN: 5, mT: 30.6, mR: 65, oT: 30, oR: 65 } });
  return r.dbg.N.fam === 'tunnel' && r.dbg.qN >= r.dbg.qS * 0.999;
});
t('Soát 14.99 v2-N1: phần "chuồng" không tệ hơn cách khuyến cáo của mô hình', () => {
  const h = C.house({ W: 14, L: 90, H: 2, N: 12600, fans: { n: 9, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 }, heater: { kw: 40 } });
  const g = C.gioiHan(h, 35, 34, 60), rc = C.recommend(h, 35, 34, 60), k = rc.khi;
  return g.chuong.lech <= C.feel(k.dau_quat ?? k.t, rc.gio, 35) - C.target(35, k.rh_dau_quat ?? k.rh) + 0.3;
});
t('Soát 14.99 v2-N2: gà nóng + CO₂ 4.500, số lạnh, giàn chạy → vòng CO₂ đủ lưu lượng', () => {
  const r = RP({ mode: 'tunnel', seg: { segGa: 'nong' }, vals: { age: 35, sN: 3, sGian: true, mT: 19, mR: 80, mCO2: 4500, oT: 33, oR: 60 } });
  return r.dbg.qN >= r.dbg.qS * (4500 - 420) / 2380 * 0.98;
});
t('Soát 14.99 v2-N3: chưa ghi trạng thái, gà dồn cục → bảng không tunnel', () => {
  const r = RP({ mode: '', seg: { segGa: 'lanh' }, vals: { age: 5, mT: 34, mR: 60, oT: 33, oR: 60 } }); return r.dbg.N.fam !== 'tunnel';
});
t('Soát 14.99 v2-N4: tunnel chưa chạy hết → không nói "tunnel đã chạy hết"', () => {
  const r = RP({ mode: 'tunnel', seg: { segGa: 'ratnong' }, vals: { age: 8, sN: 5, mT: 30.6, mR: 65, oT: 30, oR: 65 } }); return !/tunnel đã chạy hết/.test(r.html);
});
/* ---- soát 14.99 vòng 3 ---- */
const cap = 54 * 3000;
t('Soát 14.99 v3-C1 gà nóng + CO2 3600, 18 ngày, tunnel 3 + giàn (giàn trái luật tuổi) → lưu lượng đủ CO2 (bỏ gà thì đạt)', () => {
  const r = RP({ mode: 'tunnel', seg: { segGa: 'nong' }, vals: { age: 18, oT: 34, oR: 55, mT: 26, mR: 75, sN: 3, sGian: true, mCO2: 3600 } });
  return r.dbg.qN >= r.dbg.qS * (3600 - 420) / 2380 * 0.98; });
t('Soát 14.99 v3-C1b gà 🥵 6 ngày, 36°C, tunnel 2 + giàn → nếu tắt giàn thì phải thêm gió (không ấm hơn)', () => {
  const r = RP({ mode: 'tunnel', seg: { segGa: 'ratnong' }, vals: { age: 6, oT: 36, oR: 45, mT: 30.5, mR: 67, sN: 2, sGian: true } });
  return r.dbg.N.gian || r.dbg.qN > r.dbg.qS * 1.001; });
t('Soát 14.99 v3-C2 lượt nhanh, gà 🥵 + số 🔴 nóng, gà 6 ngày → bảng không bật sưởi', () => {
  const r = RP({ luot: 'N', seg: { segGa: 'ratnong' }, vals: { age: 6, oT: 20, oR: 85, mT: 35.7 } }); return !r.dbg.N.suoi; });
t('Soát 14.99 v3-N1 chưa ghi trạng thái, gà dồn cục, sáng 26°C, 38 ngày → bảng không vượt sức chứa cửa vách', () => {
  const r = RP({ mode: '', seg: { segGa: 'lanh' }, vals: { age: 38, oT: 26, oR: 75, mT: 25 } });
  return !(r.dbg.N.fam === 'chuyen_tiep' && /chưa đủ diện tích cửa/.test(r.html)); });
t('Soát 14.99 v3-N2 ẩm ước tính > 80% chặn bật giàn → nhắc đo khô–ướt, không quy cho luật 6 / giới hạn khí hậu', () => {
  const r = RP({ mode: 'tunnel', vals: { age: 35, oT: 32, oR: 75, mT: 30.5, sN: 9 } });
  return /khô–ướt/.test(r.html.split('Soát 14.99 v3-<details')[0]) && !/luật 6: gió ngoài mát/.test(r.html); });
function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
