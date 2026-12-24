// Bài kiểm lõi cảm biến (b1, anh chốt 24/12): danhGiaCamBien + tongHopNgay — hợp đồng ở HOP-DONG-LOI.md.
// Chạy riêng: node test/cam-bien.js [đường dẫn lõi]. Ca vàng chuỗi giờ: fixtures/golden_cam_bien_v1.json (ghi lại: node test/cam-bien.js --ghi).
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const arg = process.argv.slice(2).filter(a => !a.startsWith('--'));
const C = require(arg[0] ? path.resolve(arg[0]) : '../climate-core.js');
const T = [], t = (n, f) => T.push([n, f]);
const H = C.house({ heater: { kw: 40 } });
const T0 = Date.UTC(2026, 11, 24, 17, 0), M = 60e3;
// chuỗi mẫu 5 phút; f(i) trả { trong, ngoai, tt }; nhiễu nhỏ để không bị coi là cảm biến đứng
const chuoi = (n, f, t0 = T0, buoc = 5) => Array.from({ length: n }, (_, i) => Object.assign({ t: t0 + i * buoc * M }, f(i)));
const nz = i => 0.1 * (i % 3);
const DG = (d, mau, opt) => C.danhGiaCamBien(H, d, mau, opt);
const ph = (o, ma) => o.phat_hien.filter(p => p.ma === ma);
const tMT = d => C.target(d, 65);

t('Không mẫu, không thời tiết → chưa đủ số (khong_co_mau + thieu_ngoai_troi), không tự đặt số', () => {
  const o = DG(10, [], { tu: T0, toi: T0 + 60 * M });
  return !o.du_so && o.ly_do.includes('khong_co_mau') && o.ly_do.includes('thieu_ngoai_troi') && o.nhiet === null && o.phat_hien.length === 0;
});
t('Thiếu khung giờ (không mẫu, không tu/toi) → thieu_khung_gio', () => DG(10, [], {}).ly_do.includes('thieu_khung_gio'));
t('Chỉ có thời tiết theo giờ → ước tính theo mô hình (uoc_tinh, co_so mo_hinh), mức = recommend', () => {
  const o = DG(3, [], { tu: T0, toi: T0 + 60 * M, thoi_tiet: [{ t: T0, T: 10, RH: 85 }, { t: T0 + 60 * M, T: 9, RH: 88 }] });
  const r = C.recommend(H, 3, 9.5, 86.5);
  return o.du_so && o.uoc_tinh && o.nhiet.co_so === 'mo_hinh' && o.nhiet.muc === r.muc.muc && Math.abs(o.ngoai.T - 9.5) < 1e-9 && o.ngoai.nguon === 'thoi_tiet' && o.phut.uoc_tinh === 60;
});
t('Thời tiết dự phòng cách khung > 1 giờ (không có điểm kẹp hai bên) → không dùng', () => {
  const o = DG(10, [], { tu: T0, toi: T0 + 60 * M, thoi_tiet: [{ t: T0 - 3 * 60 * M, T: 10, RH: 85 }] });
  return o.ngoai === null && !o.du_so;
});
t('🟠 lạnh 25 phút → chưa báo; 35 phút → báo lúc bắt đầu + 30 phút (gà 5 ngày, khí lạnh −2°C, không trạng thái quạt)', () => {
  const T = tMT(5) - 2;
  const a = DG(5, chuoi(5, i => ({ trong: { T: T + nz(i) / 10, RH: 65 } })), { tu: T0, toi: T0 + 25 * M });
  const b = DG(5, chuoi(7, i => ({ trong: { T: T + nz(i) / 10, RH: 65 } })), { tu: T0, toi: T0 + 35 * M });
  const pa = ph(a, 'nhiet_lanh')[0], pb = ph(b, 'nhiet_lanh')[0];
  return pa && pa.muc === 'can_chu_y' && !pa.bao && pb && pb.bao && pb.bao_luc === T0 + 30 * M && b.ly_do.includes('lanh_chua_tru_gio');
});
t('🔴 lạnh 9 phút → chưa báo; 10 phút → báo (gà 5 ngày, khí lạnh −4°C)', () => {
  const T = tMT(5) - 4, f = i => ({ trong: { T: T + nz(i) / 10, RH: 65 } });
  const a = DG(5, chuoi(9, f, T0, 1), { tu: T0, toi: T0 + 9 * M, chu_ky_s: 60 });
  const b = DG(5, chuoi(10, f, T0, 1), { tu: T0, toi: T0 + 10 * M, chu_ky_s: 60 });
  const pa = ph(a, 'nhiet_lanh')[0], pb = ph(b, 'nhiet_lanh')[0];
  return pa && pa.muc === 'khan' && !pa.bao && pb && pb.bao && pb.bao_luc === T0 + 10 * M;
});
t('CO₂ ≥ 3.500 một mẫu → báo ngay; CO₂ 3.200 kéo dài 25 phút → chưa báo, 30 phút → báo', () => {
  const a = DG(20, [{ t: T0, trong: { co2: 3550 } }], { tu: T0, toi: T0 + 5 * M });
  const b = DG(20, chuoi(5, i => ({ trong: { co2: 3200 + i } })), { tu: T0, toi: T0 + 25 * M });
  const c = DG(20, chuoi(6, i => ({ trong: { co2: 3200 + i } })), { tu: T0, toi: T0 + 30 * M });
  const pa = ph(a, 'co2')[0], pb = ph(b, 'co2')[0], pc = ph(c, 'co2')[0];
  return pa && pa.bao && pa.bao_luc === T0 && pa.muc === 'khan' && pa.nguong === 3500 && pb && !pb.bao && pc && pc.bao && pc.bao_luc === T0 + 30 * M;
});
t('CO₂ 2.500–3.000 → 👁 ghi phút, không bao giờ báo', () => {
  const o = DG(20, chuoi(12, i => ({ trong: { co2: 2700 + i } })), { tu: T0, toi: T0 + 60 * M });
  const p = ph(o, 'co2')[0]; return p && p.muc === 'theo_doi' && !p.bao && Math.round(o.phut.co2.theo_doi) === 60;
});
t('NH₃ ≥ 20 → báo ngay; NH₃ 15 kéo dài 30 phút → báo (thang 22/11: 🟠 10 · 🔴 20)', () => {
  const a = DG(20, [{ t: T0, trong: { nh3: 21 } }], { tu: T0, toi: T0 + 5 * M });
  const b = DG(20, chuoi(6, i => ({ trong: { nh3: 15 + i / 10 } })), { tu: T0, toi: T0 + 30 * M });
  const pa = ph(a, 'nh3')[0], pb = ph(b, 'nh3')[0];
  return pa && pa.bao && pa.bao_luc === T0 && pb && pb.bao && pb.muc === 'can_chu_y' && pb.nguong === 10;
});
t('Nối tiếp 2 cửa sổ 20 + 20 phút 🟠 → cửa sổ 2 báo, giờ bắt đầu giữ từ cửa sổ 1 (lõi đếm, bên gọi không đếm lại)', () => {
  const f = i => ({ trong: { co2: 3200 + i } });
  const a = DG(20, chuoi(4, f), { tu: T0, toi: T0 + 20 * M });
  const b = DG(20, chuoi(4, f, T0 + 20 * M), { tu: T0 + 20 * M, toi: T0 + 40 * M, noi_tiep: a.noi_tiep });
  const pa = ph(a, 'co2')[0], pb = ph(b, 'co2')[0];
  return pa && !pa.bao && a.noi_tiep.co2 && pb && pb.bao && pb.tu_gio === T0 && pb.bao_luc === T0 + 30 * M && pb.keo_dai_phut === 40;
});
t('Mất số > 15 phút giữa hai cửa sổ → chuỗi đếm lại từ đầu', () => {
  const f = i => ({ trong: { co2: 3200 + i } });
  const a = DG(20, chuoi(4, f), { tu: T0, toi: T0 + 20 * M });
  const b = DG(20, chuoi(4, f, T0 + 45 * M), { tu: T0 + 40 * M, toi: T0 + 65 * M, noi_tiep: a.noi_tiep });
  const pb = ph(b, 'co2')[0]; return pb && pb.tu_gio === T0 + 45 * M && !pb.bao;
});
t('Tụt mức giữa chừng → đếm 30 phút lại (🟠 20 phút, 👁 5 phút, 🟠 20 phút → không báo)', () => {
  const v = i => (i >= 4 && i < 5) ? 2700 : 3200 + i;
  const o = DG(20, chuoi(9, i => ({ trong: { co2: v(i) } })), { tu: T0, toi: T0 + 45 * M });
  const p = ph(o, 'co2'); return p.length === 1 && !p[0].bao && p[0].muc === 'can_chu_y';
});
t('Số ngoài dải → chat_luong ngoai_dai, không dùng; số cũ (mẫu cuối cách cuối khung > 15 phút) → so_cu, không dùng', () => {
  const a = DG(20, chuoi(6, i => ({ trong: { T: i === 2 ? 99 : 22 + nz(i), RH: 65 } })), { tu: T0, toi: T0 + 30 * M });
  const b = DG(20, chuoi(3, i => ({ trong: { T: 22 + nz(i), RH: 65 } })), { tu: T0, toi: T0 + 60 * M });
  return a.chat_luong.some(c => c.truong === 'trong.T' && c.ly_do === 'ngoai_dai' && c.so_mau === 1) && a.khi.T.max < 30
    && b.chat_luong.some(c => c.truong === 'trong.T' && c.ly_do === 'so_cu') && !b.du_so;
});
t('Cả bản ghi trong chuồng giống hệt ≥ 30 phút, ≥ 6 mẫu → dung_yen, không dùng; chỉ một trường đứng (ẩm 100% nồm) → vẫn dùng', () => {
  const a = DG(20, chuoi(8, () => ({ trong: { T: 22, RH: 65 } })), { tu: T0, toi: T0 + 40 * M });
  const b = DG(20, chuoi(8, i => ({ trong: { T: 22 + nz(i), RH: 100 } })), { tu: T0, toi: T0 + 40 * M });
  return a.chat_luong.some(c => c.ly_do === 'dung_yen') && !a.du_so && !b.chat_luong.some(c => c.ly_do === 'dung_yen') && b.khi.RH.max === 100;
});
t('Khí nóng hơn mục tiêu, không có trạng thái quạt → không tính cảm nhận (nhiet null, thieu_trang_thai_quat), không báo nóng', () => {
  const o = DG(35, chuoi(12, i => ({ trong: { T: tMT(35) + 6 + nz(i), RH: 65 } })), { tu: T0, toi: T0 + 60 * M });
  return o.nhiet === null && !o.du_so && o.ly_do.includes('thieu_trang_thai_quat') && ph(o, 'nhiet_nong').length === 0 && Math.round(o.phut.nhiet.chua_tinh) === 60;
});
t('Cùng số đó + trạng thái tunnel 9 quạt → trừ gió, cảm nhận tính được (co_so cam_bien)', () => {
  const tt = { mode: 'tunnel', so_quat: 9, hz: 50 };
  const o = DG(35, chuoi(12, i => ({ trong: { T: tMT(35) + 6 + nz(i), RH: 65 }, tt })), { tu: T0, toi: T0 + 60 * M });
  const v = C.tunQ(H, 9, 50) / (H.A * 3600), lech = C.feel(tMT(35) + 6.1, v, 35) - C.target(35, 65);
  return o.nhiet && o.nhiet.co_so === 'cam_bien' && Math.abs(o.nhiet.lech_tb - lech) < 0.15 && !o.ly_do.includes('thieu_trang_thai_quat');
});
t('Trạng thái sai (số quạt > số quạt chuồng) → trang_thai_sai, không dùng trạng thái đó', () => {
  const o = DG(35, chuoi(6, i => ({ trong: { T: tMT(35) + 6 + nz(i), RH: 65 }, tt: { mode: 'tunnel', so_quat: 20, hz: 50 } })), { tu: T0, toi: T0 + 30 * M });
  return o.ly_do.includes('trang_thai_sai') && o.nhiet === null;
});
t('Độ lệch cảm biến (đo Kestrel cạnh cảm biến): số dùng = số cảm biến − lệch', () => {
  const o = DG(20, chuoi(6, i => ({ trong: { T: 24 + nz(i), RH: 70 } })), { tu: T0, toi: T0 + 30 * M, lech_cam_bien: { T: 1.5, RH: 5 } });
  return Math.abs(o.khi.T.tb - 22.6) < 1e-9 && Math.abs(o.khi.RH.tb - 65) < 1e-9;
});
t('Ẩm theo ẩm mục tiêu tuổi (A3): gà 10 ngày RH > 66+10 → 🟠; gà 5 ngày cùng ẩm → không', () => {
  const f = i => ({ trong: { T: 26 + nz(i), RH: 78 } });
  const a = DG(10, chuoi(6, f), { tu: T0, toi: T0 + 30 * M }), b = DG(5, chuoi(6, f), { tu: T0, toi: T0 + 30 * M });
  const pa = ph(a, 'am_cao')[0]; return pa && pa.muc === 'can_chu_y' && pa.nguong === 76 && pa.bao && ph(b, 'am_cao').length === 0;
});
t('Mẫu ngoài khung [tu, toi) bị bỏ', () => {
  const o = DG(20, chuoi(12, i => ({ trong: { co2: i < 6 ? 3600 : 1500 } })), { tu: T0 + 30 * M, toi: T0 + 60 * M });
  return ph(o, 'co2').length === 0 && o.khi.co2.max === 1500;
});
t('tongHopNgay: cộng phút, gộp chuỗi trùng (cùng mã + giờ bắt đầu), "đang diễn ra" theo cửa sổ cuối', () => {
  const f = i => ({ trong: { co2: 3200 + i } });
  const a = DG(20, chuoi(8, f), { tu: T0, toi: T0 + 40 * M });
  const b = DG(20, chuoi(4, f, T0 + 40 * M), { tu: T0 + 40 * M, toi: T0 + 60 * M, noi_tiep: a.noi_tiep });
  const c = DG(20, chuoi(4, i => ({ trong: { co2: 1500 + i } }), T0 + 60 * M), { tu: T0 + 60 * M, toi: T0 + 80 * M, noi_tiep: b.noi_tiep });
  const s = C.tongHopNgay([c, a, b]), p = s.phat_hien_bao.filter(x => x.ma === 'co2');
  return s.so_cua_so === 3 && Math.round(s.phut.co2.can_chu_y) === 60 && p.length === 1 && p[0].keo_dai_phut === 60 && !p[0].dang_dien_ra && s.khi.co2_max === 3207;
});
t('tongHopNgay: tỉ lệ trong mục tiêu chỉ tính trên phút đánh giá được; sưởi ước tính từ khuyến cáo × giờ', () => {
  const W = [{ t: T0, T: 12, RH: 80 }, { t: T0 + 120 * M, T: 12, RH: 80 }];
  const a = DG(10, [], { tu: T0, toi: T0 + 60 * M, thoi_tiet: W }), b = DG(10, [], { tu: T0 + 60 * M, toi: T0 + 120 * M, thoi_tiet: W });
  const s = C.tongHopNgay([a, b]);
  return Math.abs(s.suoi_kwh_uoc - 2 * a.khuyen_cao.suoi_kw) < 1e-9 && s.phut.uoc_tinh === 120 && s.ty_le_trong_muc_tieu !== null;
});
t('Lõi thuần: phần cảm biến không dùng giờ máy, số ngẫu nhiên, mạng, bộ nhớ, màn hình', () => {
  const src = fs.readFileSync(path.join(__dirname, '../climate-core.js'), 'utf8');
  return !/Date\.now|new Date|Math\.random|fetch\(|XMLHttpRequest|localStorage|document\.|window\./.test(src);
});

// ---- Ca vàng chuỗi giờ: thời tiết thực Hà Nội (lứa đông + hè), chỉ thời tiết (ước tính), cửa sổ 60 phút, tuổi 3 / 20 / 35 ----
const GOLD = path.join(__dirname, 'fixtures/golden_cam_bien_v1.json');
function chayVang() {
  const out = {};
  for (const mua of ['dong', 'he']) {
    const w = JSON.parse(fs.readFileSync(path.join(__dirname, `fixtures/thoi-tiet-ha-noi-${mua}-2026.json`), 'utf8'));
    const t0 = Date.parse(w.start.replace('+07', ':00+07:00'));
    const tt = w.t.slice(0, 48).map((T, i) => ({ t: t0 + i * 3600e3, T, RH: w.rh[i] }));
    for (const d of [3, 20, 35]) {
      let nt = {}; const ds = [];
      for (let i = 0; i < 24; i++) { const o = C.danhGiaCamBien(H, d, [], { tu: t0 + i * 3600e3, toi: t0 + (i + 1) * 3600e3, thoi_tiet: tt, noi_tiep: nt }); nt = o.noi_tiep; ds.push(o); }
      const s = C.tongHopNgay(ds);
      out[`${mua}_${d}`] = { muc: ds.map(o => o.nhiet && o.nhiet.muc), bao: s.phat_hien_bao.map(p => [p.ma, p.muc, (p.tu_gio - t0) / 6e4, p.keo_dai_phut]),
        trong: Math.round(s.phut.nhiet.trong_muc_tieu), suoi: Math.round(s.suoi_kwh_uoc * 10) / 10,
        sha: crypto.createHash('sha1').update(JSON.stringify([ds.map(o => [o.nhiet, o.phut, o.phat_hien]), s])).digest('hex').slice(0, 12) };
    }
  }
  return out;
}
t('Ca vàng chuỗi giờ (golden_cam_bien_v1): 2 mùa × 3 tuổi × 24 giờ giống mốc', () => {
  if (!fs.existsSync(GOLD)) return false;
  const g = JSON.parse(fs.readFileSync(GOLD, 'utf8')), o = chayVang();
  return Object.keys(g).length === 6 && Object.keys(g).every(k => o[k] && o[k].sha === g[k].sha);
});

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll, chayVang };
if (require.main === module) {
  if (process.argv.includes('--ghi')) { fs.writeFileSync(GOLD, JSON.stringify(chayVang(), null, 1)); console.log('Đã ghi', GOLD); }
  let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0);
}
