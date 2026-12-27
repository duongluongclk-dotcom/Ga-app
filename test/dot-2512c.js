// Đợt 25/12 tối (hồ sơ 14.108–14.109, anh duyệt 25/12): D1 bơm giàn bật / tắt theo nhiệt, D3 cảnh báo ẩm ngoài > 75%,
// D4 gió thường Cobb 2021, D5 hẹn giờ bật 45 s, D6 áp ném gió theo bảng Cobb 2021, D12 trần UGA 3,0; tách giới hạn khỏi 🔴 vận hành.
// Chạy: node test/dot-2512c.js [đường dẫn index.html]
const path = require('path');
const { run } = require('./luot-kiem.js');
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const C = require(process.argv[3] ? path.resolve(process.argv[3]) : '../climate-core.js');
const S2 = { trai: 'Trại mẫu', ten: 'S2', W: 14, L: 90, H: 2, N: 12600, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_len: 1.2, inl_max: 7.5, inl_type: 3000, tight: 10 };
const R = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}) }, sc));
const T = [], t = (n, f) => T.push([n, f]);
const txt = r => r.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const H = C.house({ W: 14, L: 90, H: 2, N: 12600, fans: { n: 9, vfd: false, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 }, heater: { kw: 40 } });
/* trạng thái "đang chạy đúng mô hình" với số đo bằng mô hình (để kiểm phần hiển thị, không kiểm ghép số) */
function dungMoHinh(d, T0, RH) {
  const o = C.recommend(H, d, T0, RH), g = o.gian, n = o.quat.khong_bien_tan ? o.quat.khong_bien_tan.so_quat : 9;
  const sm = C.simulate(H, d, T0, RH, { mode: 'tunnel', so_quat: n, hz: 50, gian: !!g, gian_phi: g ? g.phi : 0 });
  const vals = { age: d, sN: n, sGian: !!g, mT: +sm.t.toFixed(1), mR: Math.round(sm.rh), mTf: +sm.dau_quat.toFixed(1), mRf: Math.round(sm.rh_dau_quat), oT: T0, oR: RH };
  if (g && g.kieu === 'gian_hen_gio') vals.sGianNhiet = true;   // D1: trại chạy đúng mô hình = bơm bật / tắt theo nhiệt
  return vals;
}

/* ---- D4 / D12 / D5 / D6: số theo nguồn ---- */
t('D4 gió thường Cobb 2021: 5 ngày 0,3 · 6 và 14 ngày 0,5 · 15 và 21 ngày 1,8 · 28 ngày 1,8 (không giảm) · 29 ngày 3,0', () =>
  C.cobbWind(5) === 0.3 && C.cobbWind(6) === 0.5 && C.cobbWind(14) === 0.5 && C.cobbWind(15) === 1.8 && C.cobbWind(21) === 1.8 && C.cobbWind(28) === 1.8 && C.cobbWind(29) === 3.0);
t('D4 bất biến: gió thường không giảm khi gà lớn thêm 1 ngày (1–45)', () => { for (let d = 1; d < 45; d++) if (C.cobbWind(d + 1) < C.cobbWind(d)) return false; return true; });
t('D12 trần gió UGA ≥ 29 ngày = 3,0 m/s (khớp hồ sơ 14.40)', () => C.ugaWind(29) === 3.0 && C.ugaWind(42) === 3.0 && C.ugaWind(28) === 2.5);
t('D5 gà 1 ngày, quạt 130 cm không biến tần, ngoài 10°C → hẹn giờ bật 45 s, chu kỳ 10 phút', () => { const q = C.recommend(H, 1, 10, 75).quat; return q.kieu === 'hen_gio' && q.T1_s === 45 && q.T1_s + q.T2_s === 600; });
t('D5 bất biến: mọi hẹn giờ thông gió tối thiểu bật ≥ 45 s (tuổi 1–28 × ngoài 5–24°C, có / không biến tần)', () => {
  for (const vfd of [false, true]) for (let d = 1; d <= 28; d += 3) for (const To of [5, 10, 15, 20, 24]) { const h = C.house({ fans: { vfd }, heater: { kw: 40 } }), q = C.recommend(h, d, To, 75).quat;
    if (q.kieu === 'hen_gio' && q.T1_s < 45) return false; }
  return true; });
t('D6 áp ném gió theo bảng Cobb 2021: rộng 10 / 12 / 14 / 15 / 18 m → 20 / 25 / 29 / 31 / 37 Pa', () =>
  [[10, 20], [12, 25], [14, 29], [15, 31], [18, 37]].every(([W, P]) => Math.abs(C.house({ W }).Pthrow - P) < 1e-9));
t('D6 không ngoại suy: hẹp 8 m giữ 20 Pa; rộng 20 m giữ trần 37 Pa (luật 11)', () => C.house({ W: 8 }).Pthrow === 20 && C.house({ W: 20 }).Pthrow === 37 && C.house({ W: 24 }).Pthrow === 37);
t('D6 tần số tối thiểu cửa vách S2 = 50·√(29/50) ≈ 38,1 Hz', () => Math.abs(C.house({}).fmin - 50 * Math.sqrt(29 / 50)) < 1e-9);

/* ---- D1: bơm giàn bật / tắt theo nhiệt đầu quạt ---- */
t('D1 lõi: giàn hẹn giờ có ngưỡng bật > tắt, dải ≥ 1°C (chỉ hẹp hơn khi giàn khô chỉ nóng hơn ít, nhưng ≥ 0,5°C), nằm giữa nhiệt đầu quạt giàn ướt hẳn và giàn khô (quét tuổi × nóng)', () => {
  let n = 0;
  for (const d of [3, 12, 21, 28, 35, 42]) for (const To of [29, 31, 33, 35, 37]) for (const R0 of [45, 60, 75, 85]) {
    const o = C.recommend(H, d, To, R0), g = o.gian; if (!g || g.kieu !== 'gian_hen_gio') continue; n++;
    const tun = phi => C.gianTheoPhi(H, d, To, R0, o.Q, phi).Tf;   // cùng lưu lượng mô hình
    if (!(g.bat_khi_c > g.tat_khi_c) || g.bat_khi_c - g.tat_khi_c < Math.max(0.45, Math.min(0.95, tun(0) - 0.1 - g.tat_khi_c - 0.05))) return false;
    if (g.tat_khi_c < tun(1) - 0.05 || g.bat_khi_c > tun(0) + 0.05) return false;
  }
  return n >= 10; });
t('D1 lõi (soát 14.109 v1 Chặn): ngưỡng tắt luôn tới được — ≥ nhiệt đầu quạt giàn ướt hẳn + 0,5°C (quét tuổi × nóng); bật ≥ nhiệt trung bình mô hình', () => {
  let n = 0;
  for (const d of [1, 3, 12, 21, 30, 35, 42]) for (const To of [29, 31, 33, 35, 37]) for (const R0 of [45, 55, 60, 70, 85]) { const o = C.recommend(H, d, To, R0), g = o.gian; if (!g || g.kieu !== 'gian_hen_gio') continue; n++;
    const wet = C.gianTheoPhi(H, d, To, R0, o.Q, 1).Tf; if (g.tat_khi_c < wet + 0.5 - 1e-9 || g.bat_khi_c < o.khi.dau_quat - 0.05) return false; }
  return n >= 10; });
t('D1 lõi: ngưỡng tắt theo ẩm 85% (90% khi giàn trong dải 85–90%); ngưỡng đầu giàn chỉ khi giàn ướt hẳn làm đầu giàn lạnh quá MT − 2', () => {
  let n = 0;
  for (const d of [1, 3, 12, 21, 30, 35, 42]) for (const To of [29, 31, 33, 35, 37]) for (const R0 of [45, 60, 75, 85]) { const o = C.recommend(H, d, To, R0), g = o.gian; if (!g || g.kieu !== 'gian_hen_gio' || g.bat_khi_c == null) continue; n++;
    if (g.tat_khi_am !== (g.am_85_90 ? 90 : 85)) return false;
    const w = C.gianTheoPhi(H, d, To, R0, o.Q, 1); if ((w.gin < -2) !== (g.tat_dau_gian_c != null) && !(w.gin < -2 && g.tat_dau_gian_c == null && C.tpToiThieu(d, To, R0, o.gio) <= w.Tp + 0.05)) return false;
    if (g.tat_dau_gian_c != null) { const Rp = 0; void Rp; if (g.tat_dau_gian_c < w.Tp) return false; } }
  return n >= 10; });
t('D1 lõi: gianTheoPhi (lượt kiểm) cũng trả ngưỡng bật / tắt cho giàn hẹn giờ', () => {
  const r = C.gianTheoPhi(H, 35, 34, 60, 342000, 0.7); return r.lich && r.lich.kieu === 'gian_hen_gio' && r.lich.bat_khi_c > r.lich.tat_khi_c; });
t('D1 lõi: nguongBom từ chối số hỏng / khoảng giàn ướt–khô quá hẹp; dải bình thường ≥ 1°C', () => { const g = C.nguongBom({ Tf: 28.3, sw: 0.2, TfUot: 28, TfKho: 32 });
  return C.nguongBom({ Tf: NaN, sw: 2, TfUot: 28, TfKho: 31 }) === null && C.nguongBom({ Tf: 30, sw: 2, TfUot: 30, TfKho: 30.4 }) === null && g.tat_khi_c === 28.5 && g.bat_khi_c - g.tat_khi_c >= 0.95 && g.tat_khi_am === 85; });
t('D1 giao diện: 35 ngày ngoài 34°C/60%, chưa ghi trạng thái → bảng ghi "bật khi khí đầu quạt ≥ … tắt khi ≤ …", "không chạy theo đồng hồ"', () => {
  const r = R({ mode: '', vals: { age: 35, mT: 30, mR: 84, oT: 34, oR: 60 } }); return /Bơm giàn bật khi khí đầu quạt ≥ [\d,]+°C; tắt khi ≤ [\d,]+°C hoặc ẩm chuồng ≥ (85|90)%.* — không chạy theo đồng hồ/.test(txt(r)); });

t('D1 lượt kiểm (soát 14.109 v1 Chặn): 30 ngày 34°C/55%, 9 quạt + giàn liên tục, đầu quạt đo 29,6°C/87% → ngưỡng tắt > 29,6 (tới được khi bơm chạy liên tục), có neo nhiệt đo', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, sN: 9, sGian: true, mT: 28.8, mR: 88, mTf: 29.6, mRf: 87, oT: 34, oR: 55 } }), g = r.dbg.N.gian ? r.dbg.N.gianInfo : null;
  return !g || g.bat_khi_c == null || (g.tat_khi_c > 29.6 && g.bat_khi_c > g.tat_khi_c); });
t('D5 lượt kiểm (soát 14.109 v1): gà 1 ngày đang sưởi + 1 quạt bật 40 s / nghỉ 560 s (bản cũ), đo trong vùng → bảng chuyển lên bật ≥ 45 giây', () => {
  const r = R({ mode: 'toi_thieu', vals: { age: 1, sN: 1, sT1: 40, sT2: 560, sSuoi: true, mT: 31, mR: 60, oT: 10, oR: 75 } }), N = r.dbg.N;
  return N.fam !== 'tunnel' && (!N.T1 || N.T1 >= 45); });
t('D5 giao diện: không còn câu "bật 40 giây" cùng màn hình với bảng 45 giây', () => { const r = R({ mode: '', vals: { age: 1, mT: 31, mR: 60, oT: 10, oR: 75 } }); return !/bật 40 giây/.test(txt(r)); });

t('D1 lượt kiểm (soát 14.109 v2): trại đang chạy bơm theo đồng hồ (1/15 phút, 1/90 phút) → bảng ghi bật / tắt theo nhiệt và là một việc chỉnh, không "Vận hành đúng"', () => {
  for (const v of [{ age: 30, sN: 9, sGian: true, sGianNghi: 15, mT: 28, mR: 78, oT: 33, oR: 60 }, { age: 10, sN: 1, sGian: true, sGianNghi: 90, mT: 29.8, mR: 77, mTf: 29.8, mRf: 77, oT: 32, oR: 45 }]) {
    const r = R({ mode: 'tunnel', vals: v }), m = r.html.match(/<tr class="(chg)?"><td>Giàn \/ phun<\/td><td>[^<]*<\/td><td>([^<]*)<\/td>/);
    if (!m || !/bật khi khí đầu quạt ≥/.test(m[2]) || !m[1] || /Vận hành đúng/.test(txt(r))) return false; }
  return true; });
t('D1 lượt kiểm (soát 14.109 v2 gợi ý): ngưỡng đầu giàn không dời theo lệch đầu quạt khi không đo đầu giàn', () => {
  const v = { age: 10, sN: 1, sGian: true, sGianNghi: 90, mT: 29.8, mR: 77, mTf: 29.8, mRf: 77, oT: 32, oR: 45 };
  const a = R({ mode: 'tunnel', vals: v }).dbg.N.gianInfo, b = R({ mode: 'tunnel', vals: Object.assign({}, v, { mT: 30.8, mTf: 30.8 }) }).dbg.N.gianInfo;
  return a && b && a.tat_dau_gian_c != null && a.tat_dau_gian_c === b.tat_dau_gian_c && b.tat_khi_c > a.tat_khi_c; });

t('D1 bước 3: trại ghi "bơm bật / tắt theo nhiệt" → bảng không đổi dòng giàn (đúng D1), bỏ ô phút nghỉ; ghi lại / đọc lại trạng thái giữ lựa chọn', () => {
  const v = Object.assign(dungMoHinh(35, 34, 60), { sGianNghi: 15 }), r = R({ mode: 'tunnel', vals: v });
  const m = r.html.match(/<tr class="(chg)?"><td>Giàn \/ phun<\/td><td>([^<]*)<\/td><td>([^<]*)<\/td>/);
  return !!m && !m[1] && /theo nhiệt/.test(m[2]) && /bật khi khí đầu quạt ≥/.test(m[3]) && r.dbg.S && r.dbg.S.gianInfo && r.dbg.S.gianInfo.theo_nhiet && r.dbg.S.gianInfo.nghi_phut == null; });
t('D1 bước 3: bơm theo nhiệt không neo ngưỡng theo lệch đo (lệch do chu kỳ bơm) — ngưỡng như bảng mô hình', () => {
  const v = dungMoHinh(35, 34, 60), a = R({ mode: 'tunnel', vals: v }).dbg.N.gianInfo, b = R({ mode: 'tunnel', vals: Object.assign({}, v, { mT: v.mT + 1, mTf: v.mTf + 1 }) }).dbg.N.gianInfo;
  return !!a && !!b && a.neo_nhiet == null && b.neo_nhiet == null; });

t('D1 bước 3 (soát 14.109 v3 Chặn): 30 ngày 33°C/70%, trại bơm theo nhiệt như app khuyên, đo 31,1°C/83% → không khuyên giàn liên tục (liên tục thật ~90%)', () => {
  const d = 30, To = 33, R0 = 70, o = C.recommend(H, d, To, R0), thuc = C.simulate(H, d, To, R0, { mode: 'tunnel', so_quat: 9, hz: 50, gian: true, gian_phi: o.gian.phi });
  const r = R({ mode: 'tunnel', vals: { age: d, sN: 9, sGian: true, sGianNhiet: true, mT: +thuc.t.toFixed(1), mR: Math.round(thuc.rh), mTf: +thuc.dau_quat.toFixed(1), mRf: Math.round(thuc.rh_dau_quat), oT: To, oR: R0 } });
  const N = r.dbg.N; return N.gian && N.gianInfo && N.gianInfo.kieu === 'gian_hen_gio' && !/Bơm giàn chạy \(liên tục/.test(r.html); });
t('D1 lõi: phiTheoNhiet — φ trong [φ nhỏ nhất, 1], không vượt φ giữ ẩm ≤ 85%, bằng φ nhỏ nhất khi không cần làm mát', () => {
  for (const [d, To, R0] of [[30, 33, 70], [35, 34, 60], [21, 33, 65], [42, 29, 85]]) { const o = C.recommend(H, d, To, R0), Q = o.Q, p = C.phiTheoNhiet(H, d, To, R0, Q), r = C.gianTheoPhi(H, d, To, R0, Q, p), pm = r.phi_min;
    if (!(p >= pm - 1e-9 && p <= 1)) return false; if (p > pm + 1e-9 && Math.max(r.Ri, r.Rf) > 85 + 1e-6 && r.gfan > C.upperBand(d)) { const r2 = C.gianTheoPhi(H, d, To, R0, Q, pm); if (Math.max(r2.Ri, r2.Rf) <= 85) return false; } }
  const mat = C.gianTheoPhi(H, 35, 28, 60, 342000, 0); return C.phiTheoNhiet(H, 35, 28, 60, 342000) === mat.phi_min || mat.gfan > C.upperBand(35); });
t('D1 bước 3: trại bơm theo nhiệt → bảng hiện ngưỡng khuyến cáo để đối chiếu bộ điều khiển (không chỉ "theo nhiệt")', () => {
  const r = R({ mode: 'tunnel', vals: dungMoHinh(35, 34, 60) }), m = r.html.match(/<tr class="(chg)?"><td>Giàn \/ phun<\/td><td>[^<]*<\/td><td>([^<]*)<\/td>/); return !!m && /bật khi khí đầu quạt ≥/.test(m[2]); });

/* ---- Luật giàn gà < 25 ngày xét trên khí không giàn (lỗi có từ trước, anh duyệt sửa 25/12) ---- */
const gaCon = (extra) => { const d = 3, To = 36, R0 = 45, o = C.recommend(H, d, To, R0), n = o.quat.khong_bien_tan.so_quat;
  const sm = C.simulate(H, d, To, R0, { mode: 'tunnel', so_quat: n, hz: 50, gian: true, gian_phi: o.gian.phi });
  return R({ mode: 'tunnel', vals: Object.assign({ age: d, sN: n, sGian: true, mT: +sm.t.toFixed(1), mR: Math.round(sm.rh), mTf: +sm.dau_quat.toFixed(1), mRf: Math.round(sm.rh_dau_quat), oT: To, oR: R0 }, extra) }); };
t('Gà con 3 ngày, ngoài 36°C/45%, 1 quạt + giàn (theo nhiệt), đo trong mục tiêu → không khuyên tắt giàn (tắt thì đầu quạt ~36,8°C)', () => { const r = gaCon({ sGianNhiet: true }); return !!r.dbg.N.gian && !/undefined/.test(r.html); });
t('Gà con 3 ngày, như trên nhưng trại ghi giàn hẹn giờ nghỉ 120 phút → không khuyên tắt giàn', () => !!gaCon({ sGianNghi: 120 }).dbg.N.gian);
t('Gà con 3 ngày, như trên, giàn liên tục → không khuyên tắt giàn', () => !!gaCon({}).dbg.N.gian);
t('Gà con 3 ngày, 36°C/45%, giàn liên tục làm gà lạnh 🟠 (số đo = mô hình liên tục) → giảm giàn (bật / tắt theo nhiệt), không tắt hẳn (tắt thì đầu quạt ~36,8°C)', () => {
  const sm = C.simulate(H, 3, 36, 45, { mode: 'tunnel', so_quat: 1, hz: 50, gian: true });
  const r = R({ mode: 'tunnel', vals: { age: 3, sN: 1, sGian: true, mT: +sm.t.toFixed(1), mR: Math.round(sm.rh), mTf: +sm.dau_quat.toFixed(1), mRf: Math.round(sm.rh_dau_quat), oT: 36, oR: 45 } });
  const g = r.dbg.N.gianInfo; return r.dbg.N.gian && !!g && g.kieu === 'gian_hen_gio' && g.phi < 0.95; });
t('Gà 30 ngày, ngoài 29°C/60%, giàn liên tục, gà lạnh, tắt giàn vẫn không quá nóng → tắt giàn như cũ (không giữ giàn khi lạnh)', () => {
  const sm = C.simulate(H, 30, 29, 60, { mode: 'tunnel', so_quat: 4, hz: 50, gian: true });
  const r = R({ mode: 'tunnel', vals: { age: 30, sN: 4, sGian: true, mT: +(sm.t - 2).toFixed(1), mR: Math.round(sm.rh), oT: 29, oR: 60 } });
  return r.dbg.phia !== 'lanh' || !r.dbg.N.gian; });
t('Bất biến gà < 25 ngày, ngoài 36°C/45%, đang chạy giàn (liên tục / theo nhiệt), số đo = mô hình → nếu khuyên tắt giàn thì tắt xong đầu quạt không vượt vùng trên quá 1°C (6 ca)', () => {
  for (const d of [2, 5, 14]) for (const nhiet of [false, true]) { const o = C.recommend(H, d, 36, 45); if (!o.gian || o.gian.kieu === 'phun_suong') continue; const k = o.quat.khong_bien_tan.so_quat;
    const sm = C.simulate(H, d, 36, 45, { mode: 'tunnel', so_quat: k, hz: 50, gian: true, gian_phi: nhiet ? o.gian.phi : 1 });
    const r = R({ mode: 'tunnel', vals: Object.assign({ age: d, sN: k, sGian: true, mT: +sm.t.toFixed(1), mR: Math.round(sm.rh), mTf: +sm.dau_quat.toFixed(1), mRf: Math.round(sm.rh_dau_quat), oT: 36, oR: 45 }, nhiet ? { sGianNhiet: true } : {}) }), N = r.dbg.N;
    if (N.fam === 'tunnel' && !N.gian && C.gianTheoPhi(H, d, 36, 45, C.tunQ(H, N.n, N.hz || 50), 0).gfan > C.upperBand(d) + 1) return false; }
  return true; });
const khongKetLanh = r => { const row = r.html.match(/<tr class="(chg)?"><td>Giàn \/ phun<\/td>/), lanh = r.dbg.phia === 'lanh' && (r.dbg.muc === 'can_chu_y' || r.dbg.muc === 'khan');
  return !(lanh && /Giữ cách đang chạy/.test(r.share || '') && !/giới hạn thiết bị/.test(r.dbg.how || '')) && !(/giảm giàn/.test(r.dbg.how || '') && !(row && row[1])); };
t('Soát giàn gà con v1 Chặn: bơm theo nhiệt, gà con 🟠 lạnh (2 / 3 / 8 ngày, trưa nóng) → không kẹt "Giữ cách đang chạy"; nói giảm giàn thì dòng giàn đổi', () =>
  [{ age: 2, sN: 1, sGian: true, sGianNhiet: true, mT: 30.0, mR: 77, mTf: 30.3, mRf: 76, oT: 36, oR: 55 }, { age: 3, sN: 1, sGian: true, sGianNhiet: true, mT: 30.1, mR: 70, mTf: 30.5, mRf: 69, oT: 36, oR: 45 },
   { age: 8, sN: 1, sGian: true, sGianNhiet: true, mT: 27.7, mR: 68, mTf: 28.5, mRf: 67, oT: 34, oR: 40 }].every(v => khongKetLanh(R({ mode: 'tunnel', vals: v }))));
t('Soát giàn gà con v1 Nên sửa: bơm theo nhiệt, gà 👁 lạnh (16 / 12 ngày, trưa nóng) → không khuyên tắt giàn khi chính app dự kiến 🔴 nóng', () =>
  [{ age: 16, sN: 2, sGian: true, sGianNhiet: true, mT: 26.8, mR: 68, mTf: 27.7, mRf: 67, oT: 34, oR: 40 }, { age: 12, sN: 2, sGian: true, sGianNhiet: true, mT: 28.0, mR: 68, mTf: 28.6, mRf: 67, oT: 36, oR: 40 }]
    .every(v => !/Dự kiến sau chỉnh: [^→]*→ 🔴 Khẩn nóng/.test(txt(R({ mode: 'tunnel', vals: v })))));   // soát v2: biểu thức cũ không bao giờ đỏ
t('Soát giàn gà con v2: chỉ còn nấc tắt giàn mà dự kiến xấu hơn hiện tại (8 ngày 36°C/40%, 12 ngày 33°C/40%, 1 quạt + giàn theo nhiệt, gà hơi lạnh) → không tắt giàn, báo giới hạn', () =>
  [{ age: 8, sN: 1, sGian: true, sGianNhiet: true, mT: 28.6, mR: 68, mTf: 29.3, mRf: 67, oT: 36, oR: 40 }, { age: 12, sN: 1, sGian: true, sGianNhiet: true, mT: 26.2, mR: 68, mTf: 27.3, mRf: 67, oT: 33, oR: 40 }]
    .every(v => { const x = txt(R({ mode: 'tunnel', vals: v })); return !/Dự kiến sau chỉnh: [^→]*→[^.]*xấu hơn hiện tại/.test(x) && !/Dự kiến sau chỉnh[^.]*nóng[^.]*— xấu hơn/.test(x); }));
t('Soát giàn gà con v3: bảng tắt giàn theo luật gà nhỏ (2 ngày 36°C/40%, gà 🟠 lạnh) → không kèm câu "giữ giàn — giới hạn thiết bị"', () => {
  const x = txt(R({ mode: 'tunnel', vals: { age: 2, sN: 1, sGian: true, sGianNhiet: true, mT: 30.5, mR: 67, mTf: 30.8, mRf: 66, oT: 36, oR: 40 } })); return !(/Giàn \/ phun: Tắt/.test(x) && /Giữ giàn — giới hạn thiết bị/.test(x)); });
t('Soát giàn gà con v3: giữ giàn vì giới hạn (3 ngày 36°C/45%, 🟠 lạnh) → tin gửi có câu giới hạn, không bảo "kiểm sưởi"', () => {
  const r = R({ mode: 'tunnel', vals: { age: 3, sN: 1, sGian: true, sGianNhiet: true, mT: 30.1, mR: 70, mTf: 30.5, mRf: 69, oT: 36, oR: 45 } });
  return !r.dbg.N.gian || r.dbg.phia !== 'lanh' || (/giới hạn thiết bị/.test(r.share || '') && !/kiểm sưởi/.test(r.share || '') && !/chỉnh 1 nấc: Giữ giàn/i.test(r.dbg.how || '')); });
t('Hai lượt nối tiếp: gà 3 ngày 36°C/45%, giàn liên tục làm gà lạnh → làm theo bảng (bơm theo nhiệt) → lượt 2 số đo = mô hình cách mới: không quay lại liên tục, không tắt giàn', () => {
  const s1 = C.simulate(H, 3, 36, 45, { mode: 'tunnel', so_quat: 1, hz: 50, gian: true });
  const r1 = R({ mode: 'tunnel', vals: { age: 3, sN: 1, sGian: true, mT: +s1.t.toFixed(1), mR: Math.round(s1.rh), mTf: +s1.dau_quat.toFixed(1), mRf: Math.round(s1.rh_dau_quat), oT: 36, oR: 45 } }), N1 = r1.dbg.N;
  if (!N1.gian || !N1.gianInfo || N1.gianInfo.kieu !== 'gian_hen_gio') return false;
  const s2 = C.simulate(H, 3, 36, 45, { mode: 'tunnel', so_quat: N1.n, hz: 50, gian: true, gian_phi: N1.gianInfo.phi });
  const r2 = R({ mode: 'tunnel', vals: { age: 3, sN: N1.n, sGian: true, sGianNhiet: true, mT: +s2.t.toFixed(1), mR: Math.round(s2.rh), mTf: +s2.dau_quat.toFixed(1), mRf: Math.round(s2.rh_dau_quat), oT: 36, oR: 45 } }), N2 = r2.dbg.N;
  return N2.gian && !!N2.gianInfo && N2.gianInfo.kieu === 'gian_hen_gio'; });
t('Gà con 10 ngày, ngoài 30°C/60%, tunnel không giàn, đo dưới mục tiêu + 2,8 → vẫn không bật giàn (luật gà nhỏ giữ nguyên khi không giàn)', () => {
  const r = R({ mode: 'tunnel', vals: { age: 10, sN: 2, mT: 28.5, mR: 60, oT: 30, oR: 60 } }); return !r.dbg.N.gian; });

/* ---- D3: ẩm ngoài > 75% chỉ cảnh báo ---- */
t('D3 lõi: chạy giàn khi ẩm ngoài > 75% → ghi chú gian_am_ngoai_75; ẩm ngoài ≤ 75% thì không', () => {
  const a = C.recommend(H, 35, 32, 80), b = C.recommend(H, 35, 34, 60);
  return !!a.gian && a.ghi_chu.includes('gian_am_ngoai_75') && !!b.gian && !b.ghi_chu.includes('gian_am_ngoai_75'); });
t('D3 lõi: chỉ cảnh báo, không chặn — 35 ngày 32°C/80% vẫn khuyên giàn như trước khi có luật', () => !!C.recommend(H, 35, 32, 80).gian);
t('D3 giao diện (soát 14.109 v1): 35 ngày 32°C/80%, đo 93% → bảng tắt giàn thì không hiện lưu ý "app vẫn tính vì còn mát hơn"', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 9, sGian: false, mT: 32, mR: 93, oT: 32, oR: 80 } }); return r.dbg.N.gian || !/Ẩm ngoài &gt; 75%: giàn làm mát kém|Ẩm ngoài > 75%: giàn làm mát kém/.test(r.html); });
t('D3 lõi: phun sương gà con không ghi cảnh báo giàn', () => { const h = C.house({ fog: { co: true }, heater: { kw: 40 } }), o = C.recommend(h, 5, 35, 80); return !o.ghi_chu.includes('gian_am_ngoai_75'); });

/* ---- Tách giới hạn khỏi 🔴 vận hành ---- */
t('GH lõi: phanLoaiGioiHan — khí hậu lớn hơn → khi_hau; chuồng lớn hơn → chuong; giải thích thiếu > 1,5°C → null; không vượt → null', () =>
  C.phanLoaiGioiHan(5, 3, 2) === 'khi_hau' && C.phanLoaiGioiHan(5, 2, 3) === 'chuong' && C.phanLoaiGioiHan(5, 1, 1) === null && C.phanLoaiGioiHan(0, 3, 0) === null && C.phanLoaiGioiHan(-1, 3, 0) === null && C.phanLoaiGioiHan(3, 2.5, null) === 'khi_hau');
t('GH giao diện: 42 ngày ngoài 36°C/50%, tunnel 9 quạt + giàn như mô hình, số đo bằng mô hình → nhãn "Giới hạn thời tiết", không pill 🔴 Khẩn, vẫn hiện mức gà', () => {
  const r = R({ mode: 'tunnel', vals: dungMoHinh(42, 36, 50) }), x = txt(r);
  return /🌡 Giới hạn thời tiết/.test(x) && !/class="pill">🔴/.test(r.html) && /gà 🔴 Khẩn nóng|gà 🟠 Cần chú ý nóng/.test(x) && /Vận hành đúng, thiết bị đã tối đa/.test(x); });
t('GH giao diện: 35 ngày 34°C/60%, chạy đúng mô hình (giàn bật / tắt vì trần ẩm) → nhãn giới hạn (thời tiết hoặc chuồng), không pill 🔴', () => {
  const r = R({ mode: 'tunnel', vals: dungMoHinh(35, 34, 60) }); return /🌡 Giới hạn thời tiết|🏠 Giới hạn chuồng/.test(txt(r)) && !/class="pill">🔴/.test(r.html); });
t('GH giao diện: tin gửi chủ trại có nhãn giới hạn và mức gà', () => {
  const r = R({ mode: 'tunnel', vals: dungMoHinh(42, 36, 50) }); return /Giới hạn thời tiết · gà (🔴 Khẩn|🟠 Cần chú ý) nóng/.test(r.share || ''); });
t('GH giao diện: tunnel 5/9 quạt, không giàn, trưa nóng (còn bước chỉnh) → vẫn báo theo mức gà, không nhãn giới hạn', () => {
  const r = R({ mode: 'tunnel', vals: { age: 35, sN: 5, mT: 34, mR: 60, oT: 34, oR: 60 } }); return !/Giới hạn thời tiết|Giới hạn chuồng/.test(txt(r)) && /class="pill">(🔴|🟠)/.test(r.html); });
t('GH giao diện: chạy tối đa mà chuồng nóng hơn tính > 1,5°C (kiểm 6 điểm) → không nhãn giới hạn', () => {
  const v = dungMoHinh(42, 36, 50); v.mT += 3; v.mTf += 3;
  const r = R({ mode: 'tunnel', vals: v }); return !/🌡 Giới hạn thời tiết|🏠 Giới hạn chuồng/.test(txt(r)); });
t('GH giao diện: CO₂ 3.200 khi chạy tối đa → khí độc dẫn, không nhãn giới hạn', () => {
  const v = Object.assign(dungMoHinh(42, 36, 50), { mCO2: 3200 });
  const r = R({ mode: 'tunnel', vals: v }); return !/🌡 Giới hạn thời tiết|🏠 Giới hạn chuồng/.test(txt(r)); });
t('GH giao diện: gà lạnh / đạt → không nhãn giới hạn', () => {
  const a = R({ mode: 'toi_thieu', vals: { age: 35, sN: 2, sSuoi: true, mT: 16, mR: 70, oT: 8, oR: 75 } }), b = R({ mode: '', vals: { age: 21, mT: 24, mR: 65, oT: 22, oR: 70 } });
  return !/Giới hạn thời tiết|Giới hạn chuồng/.test(txt(a) + txt(b)); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
