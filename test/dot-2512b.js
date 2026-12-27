// Đợt 25/12 chiều (hồ sơ 14.104, anh duyệt 25/12): B4 không tắt sưởi khi gà lạnh, B9 nhãn hẹn giờ, B5 trần gió có ích dùng chung với lõi, B3′ không bỏ tunnel khi cửa vách nóng hơn.
// Chạy: node test/dot-2512b.js
const { run } = require('./luot-kiem.js');
const C = require('../climate-core.js');
const F = require('path').join(__dirname, '../index.html');
const S2 = { trai: 'Trại mẫu', ten: 'S2', W: 14, L: 90, H: 2, N: 12600, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_len: 1.2, inl_max: 7.5, inl_type: 3000, tight: 10 };
const R = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}) }, sc));
const T = [], t = (n, f) => T.push([n, f]);
const txt = r => r.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const H = C.house({ W: 14, L: 90, H: 2, N: 12600, fans: { n: 9, vfd: false, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 }, heater: { kw: 40 } });
/* số quạt tối đa ở trần gió có ích (không biến tần) theo cách làm tròn của lõi */
const nTran = d => { const cap = Math.min(d >= 29 ? H.vmax : Math.min(C.ugaWind(d), C.vsat(d)), H.vmax), Qc = cap * H.A * 3600; let lo = 0, hi = 9; for (let i = 0; i < 40; i++) { const x = (lo + hi) / 2; if (C.tunQ(H, x, 50) >= Qc) hi = x; else lo = x; } return Math.max(1, Math.round(hi)); };

/* ---- B4: gà lạnh, đang sưởi → không tắt sưởi ---- */
t('B4-1 35 ngày, ngoài 8°C, tối thiểu 2 quạt + sưởi, đo 16°C (🟠 lạnh) → giữ sưởi', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 35, sN: 2, sSuoi: true, mT: 16, mR: 70, oT: 8, oR: 75 } }); return r.dbg.phia === 'lanh' && r.dbg.N.suoi; });
t('B4-2 42 ngày, ngoài 11°C, 1 quạt + sưởi, đo 15°C → giữ sưởi, nhắc kiểm gió lùa / chuồng hở', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 42, sN: 1, sSuoi: true, mT: 15, mR: 70, oT: 11, oR: 75 } }); return r.dbg.N.suoi && /gió lùa/.test(txt(r)); });
t('B4-3 bất biến: gà lạnh (theo số) và đang sưởi → bảng không tắt sưởi (8 ca)', () => {
  const ca = [[28, 11, 18, 2], [35, 8, 16, 2], [21, 14, 21, 2], [42, 11, 15, 1], [14, 20, 24, 1], [10, 22, 26, 2], [28, 16, 19, 3], [7, 18, 27, 1]];
  return ca.every(([age, oT, mT, sN]) => { const r = R({ mode: 'toi_thieu', vals: { age, sN, sSuoi: true, mT, mR: 70, oT, oR: 75 } }); return r.dbg.phia !== 'lanh' || r.dbg.N.suoi; }); });
/* ---- B9 ---- */
t('B9 mô hình chạy 1 quạt hẹn giờ (lõi gọi chuyển tiếp) → bảng ghi Thông gió tối thiểu', () => {
  const r = R({ mode: '', vals: { age: 21, mT: 25, mR: 70, oT: 11, oR: 75 } }); return r.dbg.N.T1 != null ? r.dbg.N.fam === 'toi_thieu' : true; });
/* ---- B5: trần gió có ích ---- */
t('B5-1 12 ngày, tunnel 3, ngoài 32°C, đo 36°C (🔴) → không thêm quạt thứ 4 (1,73 m/s > trần 1,33)', () => {
  const r = R({ mode: 'tunnel', vals: { age: 12, sN: 3, mT: 36, mR: 60, oT: 32, oR: 60 } }); return r.dbg.N.fam !== 'tunnel' || r.dbg.N.n <= 3; });
t('B5-2 18 ngày, tunnel 4, ngoài 33°C, đo 35°C → không 5 quạt (2,12 m/s > trần 1,64)', () => {
  const r = R({ mode: 'tunnel', vals: { age: 18, sN: 4, mT: 35, mR: 60, oT: 33, oR: 60 } }); return r.dbg.N.n <= 4; });
t('B5-3 bất biến: gà < 29 ngày nóng → số quạt tunnel khuyên không vượt số quạt ở trần (làm tròn như lõi) trừ khi đang chạy nhiều hơn (12 ca)', () => {
  const ca = [[10, 2, 30, 34], [12, 2, 31, 35], [14, 3, 33, 36], [16, 3, 32, 35], [18, 3, 33, 35.5], [20, 4, 33, 35], [22, 4, 34, 36], [24, 5, 34, 35], [12, 3, 32, 36], [18, 4, 33, 35], [26, 5, 35, 36], [8, 1, 30, 35]];
  return ca.every(([age, sN, oT, mT]) => { const r = R({ mode: 'tunnel', vals: { age, sN, mT, mR: 60, oT, oR: 60 } }); return r.dbg.N.fam !== 'tunnel' || r.dbg.N.n <= Math.max(nTran(age), sN); }); });
t('B5-4 đã ở trần mà gà nóng, ngoài ≥ 28°C → bật giàn (không đứng yên "hết cách")', () => {
  const r = R({ mode: 'tunnel', vals: { age: 12, sN: 3, mT: 36, mR: 60, oT: 32, oR: 60 } }); return r.dbg.N.gian; });
/* ---- B3′ ---- */
t('B3′-1 11 ngày, tunnel 1, ngoài 24°C/65%, đo 31°C/55% (🟠) → giữ tunnel (về cửa vách gà giữa nóng thêm nhiều hơn phần đầu giàn lạnh)', () => {
  const r = R({ mode: 'tunnel', vals: { age: 11, sN: 1, mT: 31, mR: 55, oT: 24, oR: 65 } }); return r.dbg.N.fam === 'tunnel'; });
t('B3′-2 14 ngày, tunnel 2, ngoài 24°C, đo 30°C → giữ tunnel', () => {
  const r = R({ mode: 'tunnel', vals: { age: 14, sN: 2, mT: 30, mR: 75, oT: 24, oR: 75 } }); return r.dbg.N.fam === 'tunnel'; });
t('B3′-3 11 ngày, tunnel 1, ngoài 22°C, đo 29°C (đầu giàn lạnh hơn nhiều) → về cửa vách, câu nói rõ lý do, không "đã hết cách"', () => {
  const r = R({ mode: 'tunnel', vals: { age: 11, sN: 1, mT: 29, mR: 75, oT: 22, oR: 75 } });
  return r.dbg.N.fam !== 'tunnel' && /nóng thêm khi về cửa vách/.test(r.dbg.how) && !/đã hết cách/.test(r.dbg.how); });

/* ---- Soát độc lập 14.104 vòng 1 (đỏ trên aa5a14e) ---- */
/* 1 (Chặn): bật giàn khi mô hình không chạy giàn — dauGian lấy Tp = nhiệt ngoài (bỏ qua làm mát của giàn) và MT ở ẩm 80%
   → đầu giàn ước tính "ấm hơn" khi bật giàn. Đòi: bảng bật giàn thì đầu giàn theo lõi (gianTheoPhi, φ=1, lưu lượng bảng)
   không được vừa dưới MT−2 vừa lạnh hơn khi không bật giàn. */
const gianLamDauGianLanh = (r, d, To, RHo) => {
  const N = r.dbg.N; if (!N.gian) return false;
  const g = C.gianTheoPhi(H, d, To, RHo, r.dbg.qN, 1), v = r.dbg.qN / (H.A * 3600), khong = C.feel(To, v, d) - C.target(d, RHo);
  return g.gin < -2 && g.gin < khong - 0.5;
};
for (const [age, sN, mT, mR, oT, oR] of [[10, 3, 32.2, 65, 29, 55], [14, 3, 33, 55, 30, 45], [10, 3, 33, 55, 30, 45]])
  t(`1 ${age} ngày, tunnel ${sN}, ngoài ${oT}°C/${oR}%, đo ${mT}°C → không bật giàn làm đầu giàn lạnh hơn MT−2 (lõi)`, () => {
    const r = R({ mode: 'tunnel', vals: { age, sN, mT, mR, oT, oR } }); return !r.err && !gianLamDauGianLanh(r, age, oT, oR); });

/* 2 (Nên sửa): có biến tần — nấc "tăng Hz" không qua trần gió có ích (B5: có biến tần thì gió ≤ trần) */
const tran = d => Math.min(d >= 29 ? H.vmax : Math.min(C.ugaWind(d), C.vsat(d)), H.vmax);
for (const [age, sN, sHz] of [[12, 4, 40], [12, 5, 30]])
  t(`2 biến tần ${age} ngày, tunnel ${sN} × ${sHz} Hz, ngoài 32°C, đo 34°C → gió bảng ≤ trần ${tran(age).toFixed(2)} m/s (hoặc giữ gió đang chạy)`, () => {
    const r = R({ mode: 'tunnel', vals: { age, sN, sHz, mT: 34, mR: 60, oT: 32, oR: 60 } }, { vfd: true });
    const v = r.dbg.qN / (H.A * 3600), vS = r.dbg.qS / (H.A * 3600); return v <= Math.max(tran(age), vS) + 1e-6; });


/* ---- Soát độc lập 14.104 vòng 2 (đỏ trên bce2a80) ---- */
/* Chặn (vòng 2): đầu giàn nay tính đúng bằng lõi → cách đang chạy (tunnel + giàn) vướng luật 6 → repair → stepPlan(−1) lấy nấc đầu "tắt giàn"
   ở cùng số quạt, không thử "giữ giàn, bớt quạt", và luật 6 hai đầu không có ứng viên giữ giàn (goc đã bỏ giàn).
   Đòi: số đo trong vùng, đang tunnel + giàn; nếu theo lõi tắt giàn làm đầu quạt vượt vùng trên mà có số quạt ít hơn + giàn đạt cả hai đầu
   → bảng không được "tắt giàn, giữ số quạt". */
const coBotQuat = (d, To, RHo, n) => { for (let k = n - 1; k >= 1; k--) { const g = C.gianTheoPhi(H, d, To, RHo, C.tunQ(H, k, 50), 1); if (g.gin >= -2 && g.gfan <= C.upperBand(d)) return k; } return 0; };
for (const [age, sN, mT, oT, oR] of [[35, 5, 25, 28, 45], [8, 3, 32.6, 36, 45]])
  t(`${age} ngày, tunnel ${sN} + giàn, ngoài ${oT}°C/${oR}%, giữa ${mT}°C (trong vùng) → không tắt giàn giữ ${sN} quạt khi tắt giàn làm đầu quạt vượt vùng trên`, () => {
    const r = R({ mode: 'tunnel', vals: { age, sN, sGian: true, mT, mR: 65, oT, oR } }); const N = r.dbg.N;
    const tat = C.gianTheoPhi(H, age, oT, oR, C.tunQ(H, sN, 50), 0), k = coBotQuat(age, oT, oR, sN);
    const sai = N.fam === 'tunnel' && !N.gian && N.n === sN && tat.gfan > C.upperBand(age) && k > 0;
    if (sai) console.log(`     tắt giàn: đầu quạt ${tat.gfan.toFixed(1)} > vùng trên ${C.upperBand(age)}; giàn + ${k} quạt đạt hai đầu`);
    return r.dbg.muc === 'trong_muc_tieu' && !sai; });

/* ---- Soát độc lập 14.104 vòng 3 (đỏ trên ea202de) ---- */
/* lõi: một cách tunnel (k quạt, có / không giàn) → đầu giàn, đầu quạt so mục tiêu */
const loi = (d, To, RHo, k, gian) => C.gianTheoPhi(H, d, To, RHo, C.tunQ(H, k, 50), gian ? 1 : 0);
const datHaiDau = (d, g) => g.gin >= -2 && g.gfan <= C.upperBand(d);
/* 1: repair giữ giàn + bớt quạt mà không so với tắt giàn — tắt giàn đạt cả hai đầu, giữ giàn 1 quạt làm đầu quạt vượt vùng trên */
for (const [age, sN, mT, oT, oR] of [[22, 3, 26.8, 28, 45], [18, 3, 28.2, 30, 45]])
  t(`1 ${age} ngày, tunnel ${sN} + giàn, ngoài ${oT}°C/${oR}%, giữa ${mT}°C (trong vùng) → không "giữ giàn, bớt quạt" khi tắt giàn đạt cả hai đầu còn giữ giàn làm đầu quạt vượt vùng trên`, () => {
    const r = R({ mode: 'tunnel', vals: { age, sN, sGian: true, mT, mR: 65, oT, oR } }), N = r.dbg.N;
    if (!(N.fam === 'tunnel' && N.gian && N.n < sN)) return true;
    const g = loi(age, oT, oR, N.n, true); let alt = 0; for (let k = sN; k >= 1; k--) if (datHaiDau(age, loi(age, oT, oR, k, false))) { alt = k; break; }
    if (g.gfan > C.upperBand(age) && alt) { console.log(`     bảng: giàn + ${N.n} quạt → đầu quạt ${g.gfan.toFixed(1)} > vùng trên ${C.upperBand(age)}; tắt giàn ${alt} quạt đạt hai đầu (${loi(age, oT, oR, alt, false).gin.toFixed(1)} / ${loi(age, oT, oR, alt, false).gfan.toFixed(1)})`); return false; }
    return true; });
/* 2: đơn điệu — đo ấm hơn (vẫn không nóng) thì cách khuyên không được nóng hơn ở đầu quạt (theo lõi) */
for (const [age, sN, oT, oR, mLanh, mVung] of [[22, 3, 28, 45, 25.4, 26.8], [18, 3, 30, 45, 27.5, 28.2]])
  t(`2 ${age} ngày, tunnel ${sN} + giàn, ngoài ${oT}°C/${oR}%: giữa ${mVung}°C không được nhận cách nóng hơn (đầu quạt, lõi) so với giữa ${mLanh}°C`, () => {
    const f = mT => { const N = R({ mode: 'tunnel', vals: { age, sN, sGian: true, mT, mR: 65, oT, oR } }).dbg.N; return { N, g: loi(age, oT, oR, N.n, N.gian) }; };
    const a = f(mLanh), b = f(mVung);
    if (b.g.gfan > a.g.gfan + 0.1) { console.log(`     ${mLanh}°C → ${a.N.n} quạt${a.N.gian ? ' + giàn' : ''} (đầu quạt ${a.g.gfan.toFixed(1)}); ${mVung}°C → ${b.N.n} quạt${b.N.gian ? ' + giàn' : ''} (đầu quạt ${b.g.gfan.toFixed(1)})`); return false; }
    return true; });
/* 3: ẩm đo > 85%, gà nóng — repair đổi giàn sang hẹn giờ (đã hết vi phạm) rồi vẫn vào khối "giữ giàn, bớt quạt" vì hardCheck(Q) rỗng và [].every(...) = true
   → bớt 1 quạt khi gà đang nóng (trái 14.96 "không bớt quạt khi gà đang nóng"), câu chữ "Giữ tunnel N quạt" mâu thuẫn với bảng N−1 */
for (const [age, sN, mT, oT, oR] of [[16, 3, 28.4, 34, 60], [10, 9, 30.7, 34, 75], [30, 5, null, 34, 60]])
  t(`3 ${age} ngày, tunnel ${sN} + giàn, ngoài ${oT}°C/${oR}%, ẩm chuồng đo 88%, gà nóng → không bớt quạt`, () => {
    const mt = mT ?? +(C.target(age, 65) + 1.5).toFixed(1);
    const r = R({ mode: 'tunnel', vals: { age, sN, sGian: true, mT: mt, mR: 88, oT, oR } }), N = r.dbg.N;
    if (r.dbg.phia !== 'nong') { console.log('     (không phải phía nóng: ' + r.dbg.muc + ')'); return true; }
    if (N.n < sN) console.log(`     bảng: ${N.n} quạt${N.gian ? ' + giàn' : ''} (đang ${sN}) · ${r.dbg.how.slice(0, 160)}`);
    return !(N.fam === 'tunnel' && N.n < sN); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll, T };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
