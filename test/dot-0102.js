// Đợt 2/1/2027 (hồ sơ 14.120 → 14.121, anh duyệt 2/1 "duyệt"): lõi 2027-01-02.1, app 2027-01-02.1.
// Hệ số ẩm chuồng: lõi nhận house({ am_chuong: { k, tuoi } }) (mặc định ×1 — bảng vàng / SmartPoultry không đổi), áp theo tuổi [tuoi − 7, tuoi + 10]
// giảm dần 2 ngày ở mép, không áp cho gà < 14 ngày khi đo ở ≥ 14 ngày; heSoAmDo tính hệ số từ một lần đo. Lượt kiểm hiện hệ số đo được,
// đủ điều kiện (ẩm trong + ngoài đo bằng Kestrel, sưởi tắt, cửa vách, khớp mô hình ±1,5°C, chênh ẩm tuyệt đối ≥ 3 g/m³) thì cho lưu 80% phần dư;
// app bỏ hệ số quá 12 ngày kể từ lúc đo. Chạy: node test/dot-0102.js [đường dẫn index.html]
const path = require('path');
const { run } = require('./luot-kiem.js');
const C = require(path.join(__dirname, '../climate-core.js'));
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const S2 = { trai: 'Trại A', ten: 'A1', W: 14, L: 90, H: 2, N: 12000, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_type: 3000, tight: 10 };
const R = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}), seg: { segGa: 'dat' }, yes: true, mode: 'cua_vach' }, sc));
const T = [], t = (n, f) => T.push([n, f]);
const txt = r => (r.html || '').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const base = { W: 14, L: 90, H: 2, N: 12000, fans: { n: 9, vfd: false, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 }, heater: { kw: 40 }, tight: 10 };
const near = (a, b, e = 0.01) => Math.abs(a - b) <= e;
const CA = { age: 30, oT: 10, oR: 90, sN: 1, sT1: 199, sT2: 101, sSuoi: false, sInl: 20, mT: 22, mR: 84 };

t('Lõi: không có am_chuong → ×1 mọi tuổi; recommend như cũ (he_so_am = 1)', () => {
  const h = C.house(base); if ([1, 14, 30, 45].some(d => C.heSoAm(h, d) !== 1)) return false;
  const a = C.recommend(h, 30, 10, 90), b = C.recommend(C.house(Object.assign({ am_chuong: null }, base)), 30, 10, 90);
  return a.he_so_am === 1 && a.Q_thuc === b.Q_thuc && a.khi.rh === b.khi.rh; });
t('Lõi: cửa sổ tuổi {k 1,4, tuoi 30}: 22 → 1; 23 → 1,13; 25–38 → 1,4; 39 → 1,27; 40 → 1,13; 41 → 1; gà 13 ngày → 1', () => {
  const h = C.house(Object.assign({ am_chuong: { k: 1.4, tuoi: 30 } }, base)), k = d => C.heSoAm(h, d);
  return k(22) === 1 && near(k(23), 1.1333) && near(k(25), 1.4) && near(k(38), 1.4) && near(k(39), 1.2667) && near(k(40), 1.1333) && k(41) === 1 && k(13) === 1; });
t('Lõi: đo lúc gà 10 ngày → áp cả gà 5 ngày; đo ở 20 ngày → không áp cho gà 13 ngày (14 ngày: mép 2/3 → 1,2)', () => {
  const a = C.house(Object.assign({ am_chuong: { k: 1.3, tuoi: 10 } }, base)), b = C.house(Object.assign({ am_chuong: { k: 1.3, tuoi: 20 } }, base));
  return near(C.heSoAm(a, 5), 1.3) && C.heSoAm(b, 13) === 1 && near(C.heSoAm(b, 14), 1.2); });
t('Lõi: k kẹp 1–2 (k 3 → 2; k 0,8 → ×1); số sai → không áp', () => {
  const k = (am, d) => C.heSoAm(C.house(Object.assign({ am_chuong: am }, base)), d);
  return near(k({ k: 3, tuoi: 30 }, 30), 2) && k({ k: 0.8, tuoi: 30 }, 30) === 1 && k({ k: 'x', tuoi: 30 }, 30) === 1 && k({ k: 1.5 }, 30) === 1; });
t('Lõi: heSoAmDo ca 37 ngày (12.600 con, 1 quạt, ngoài 11,3/68, đo 20/75) → ×1,53, lưu ×1,42, sai ±0,34', () => {
  const h = C.house({ W: 14, L: 90, H: 2, N: 12600, fans: { n: 9, vfd: false, Qmin: 40700, Qtun: 38000 } }), a = C.heSoAmDo(h, 37, 11.3, 68, C.fanVach(h, 50), 20, 75);
  return a && near(a.k_do, 1.53, 0.01) && near(a.k_luu, 1.42, 0.01) && near(a.sai, 0.34, 0.01) && C.heSoAmDo(h, 37, 11.3, 68, 0, 20, 75) === null; });
t('Lõi: có hệ số 1,5 (30 ngày, 10°C/90%) → ẩm dự báo cao hơn, gió thải ẩm không ít hơn', () => {
  const a = C.recommend(C.house(base), 30, 10, 90), b = C.recommend(C.house(Object.assign({ am_chuong: { k: 1.5, tuoi: 30 } }, base)), 30, 10, 90);
  return b.khi.rh > a.khi.rh + 5 && b.Q_thuc >= a.Q_thuc && b.he_so_am === 1.5; });
t('Lõi: mép cửa sổ không làm gió tụt thêm khi gà lớn 1 ngày (so với không hệ số, 4 kiểu thời tiết)', () => {
  const worst = am => { const h = C.house(Object.assign({ am_chuong: am }, base)); let w = 0; for (const [T0, R0] of [[8, 80], [12, 90], [16, 88], [20, 95]]) { let p = null; for (let d = 1; d <= 45; d++) { const r = C.recommend(h, d, T0, R0), q = r.Q_thuc || r.Q; if (p) w = Math.max(w, (p - q) / p); p = q; } } return w; };
  return worst({ k: 1.5, tuoi: 30 }) <= worst(null) + 1e-9; });

t('Lượt kiểm: đủ điều kiện (Kestrel ngoài, sưởi tắt, cửa vách) → hiện hệ số đo + nút lưu', () => {
  const r = R({ vals: CA }); return !r.err && /Hệ số ẩm chuồng \(đo lúc này ×/.test(txt(r)) && /id="amLuu"/.test(r.html); });
t('Lượt kiểm: bấm lưu + Đồng ý → hồ sơ có am_chuong {k = 1 + 0,8 × (đo − 1), tuoi 30}', () => {
  const r = R({ vals: CA, after: { vals: {}, click: 'amLuu' }, afterYes: true }); if (!r.profs) return false;
  const raw = JSON.parse(r.profs), ps = Array.isArray(raw) ? raw : raw.profs, p = ps && ps.find(x => x.id === 'c1'); if (!p || !p.am_chuong) return false;
  return p.am_chuong.tuoi === 30 && near(p.am_chuong.k, Math.min(2, 1 + 0.8 * (p.am_chuong.k_do - 1)), 0.011) && p.am_chuong.at > 0; });
t('Lượt kiểm: ẩm ngoài lấy Open-Meteo / chưa đo ngoài → không có nút lưu, ghi lý do', () => {
  const r = R({ vals: Object.assign({}, CA, { oT: 10, oR: '' }) }); return !/id="amLuu"/.test(r.html) && (!/Hệ số ẩm chuồng/.test(txt(r)) || /Chưa đủ điều kiện lưu/.test(txt(r))); });
t('Lượt kiểm: sưởi đang bật → không có nút lưu, lý do "sưởi đang bật"', () => {
  const r = R({ vals: Object.assign({}, CA, { sSuoi: true }) }); return !/id="amLuu"/.test(r.html) && /sưởi đang bật/.test(txt(r)); });
t('Lượt kiểm: ẩm trong chuồng để trống (ước tính) → không tính hệ số', () => {
  const r = R({ vals: Object.assign({}, CA, { mR: '' }) }); return !/Hệ số ẩm chuồng \(đo/.test(txt(r)); });
t('Lượt kiểm: trời nồm (chênh ẩm tuyệt đối < 3 g/m³) → không cho lưu', () => {
  const r = R({ vals: { age: 30, oT: 20, oR: 95, sN: 1, sT1: 199, sT2: 101, sSuoi: false, sInl: 20, mT: 22, mR: 92 } }); return !/id="amLuu"/.test(r.html) && /&lt; 3/.test(r.html) && /chưa tính được/.test(txt(r)); });
t('Hồ sơ có hệ số còn hạn → lượt kiểm ghi "Mô hình đang dùng hệ số ẩm chuồng ×1,4"', () => {
  const r = R({ vals: CA }, { am_chuong: { k: 1.4, k_do: 1.5, tuoi: 30, at: Date.now() - 2 * 864e5, ngay: 'x' } }); return /Mô hình đang dùng hệ số ẩm chuồng ×1,4/.test(txt(r)); });
t('Hồ sơ có hệ số quá 12 ngày → lõi không dùng, ghi "hết hạn"', () => {
  const r = R({ vals: CA }, { am_chuong: { k: 1.4, k_do: 1.5, tuoi: 30, at: Date.now() - 20 * 864e5, ngay: 'x' } }); return !/Mô hình đang dùng hệ số ẩm/.test(txt(r)) && /hết hạn/.test(txt(r)); });
t('Hồ sơ có hệ số nhưng gà ngoài cửa sổ tuổi (đo ở 30, nay 12 ngày) → không dùng', () => {
  const r = R({ vals: Object.assign({}, CA, { age: 12 }) }, { am_chuong: { k: 1.4, k_do: 1.5, tuoi: 30, at: Date.now(), ngay: 'x' } }); return !/Mô hình đang dùng hệ số ẩm/.test(txt(r)); });

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
