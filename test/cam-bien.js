// Bài kiểm lõi cảm biến (b1, anh chốt 24/12): danhGiaCamBien + tongHopNgay — hợp đồng ở HOP-DONG-LOI.md.
// Chạy riêng: node test/cam-bien.js [đường dẫn lõi]. Ca vàng chuỗi giờ: fixtures/golden_cam_bien_v1.json (ghi lại: node test/cam-bien.js --ghi).
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const arg = process.argv.slice(2).filter(a => !a.startsWith('--'));
const C = require(arg[0] ? path.resolve(arg[0]) : '../climate-core.js');
const T = [], t = (n, f) => T.push([n, f]);
const H = C.house({ heater: { kw: 40 }, fans: { n: 9, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 } });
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
t('Số ngoài dải → chat_luong ngoai_dai, không dùng; số cũ (mẫu cuối cách cuối khung > 15 phút) → so_cu, vẫn dùng cho đoạn của nó, phần đuôi tính thiếu', () => {
  const a = DG(20, chuoi(6, i => ({ trong: { T: i === 2 ? 99 : 22 + nz(i), RH: 65 } })), { tu: T0, toi: T0 + 30 * M });
  const b = DG(20, chuoi(3, i => ({ trong: { T: 22 + nz(i), RH: 65 } })), { tu: T0, toi: T0 + 60 * M });
  return a.chat_luong.some(c => c.truong === 'trong.T' && c.ly_do === 'ngoai_dai' && c.so_mau === 1) && a.khi.T.max < 30
    && b.chat_luong.some(c => c.truong === 'trong.T' && c.ly_do === 'so_cu') && b.du_so && Math.round(b.phut.co_so) === 15 && Math.round(b.phut.thieu) === 45;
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

// ---- Soát độc lập vòng 1 (24/12): mỗi ca đỏ trên lõi 1df7c7c ----
const W14 = [{ t: T0, T: 14, RH: 80 }, { t: T0 + 60 * M, T: 14, RH: 80 }];
t('Soát K1: CO₂ 3.600 trong 20 phút đầu rồi cổng mất số (khung 60 phút) → vẫn báo ngay, chuỗi kết thúc (không "đang diễn ra")', () => {
  const o = DG(20, chuoi(5, i => ({ trong: { co2: 3600 + i, T: 22 + nz(i), RH: 65 } })), { tu: T0, toi: T0 + 60 * M });
  const p = ph(o, 'co2')[0]; return p && p.bao && p.bao_luc === T0 && !p.dang_dien_ra && o.khi.co2.max === 3604 && !o.noi_tiep.co2;
});
t('Soát K1b: gà 3 ngày khí 25°C (🔴 lạnh) 20 phút rồi mất số → báo lạnh theo số đo, không chuyển sang ước tính', () => {
  const o = DG(3, chuoi(5, i => ({ trong: { T: 25 + nz(i), RH: 65 } })), { tu: T0, toi: T0 + 60 * M, thoi_tiet: W14 });
  return ph(o, 'nhiet_lanh').some(p => p.bao) && !o.uoc_tinh && o.nhiet.co_so === 'cam_bien';
});
t('Soát K2: một mẫu T hỏng (99°C) giữa chuỗi 🔴 lạnh 12 phút (mẫu 1 phút) → chuỗi không đứt, báo lúc +10', () => {
  const Tl = tMT(5) - 4, o = DG(5, chuoi(12, i => ({ trong: { T: i === 5 ? 99 : Tl + nz(i) / 10, RH: 65 } }), T0, 1), { tu: T0, toi: T0 + 12 * M, chu_ky_s: 60 });
  const p = ph(o, 'nhiet_lanh'); return p.length === 1 && p[0].bao && p[0].bao_luc === T0 + 10 * M;
});
t('Soát K2b: bản ghi T/RH và CO₂ gửi riêng (lệch 30 s) → 🔴 lạnh 12 phút báo, 1 chuỗi, không thieu_so_trong', () => {
  const Tl = tMT(5) - 4, m = [];
  for (let i = 0; i < 12; i++) { m.push({ t: T0 + i * M, trong: { T: Tl + nz(i) / 10, RH: 65 } }); m.push({ t: T0 + i * M + 30e3, trong: { co2: 1500 + i } }); }
  const o = DG(5, m, { tu: T0, toi: T0 + 12 * M }), p = ph(o, 'nhiet_lanh');
  return p.length === 1 && p[0].bao && !o.ly_do.includes('thieu_so_trong');
});
t('Soát K3: gà 35 ngày khí 36°C, không trạng thái quạt → báo nóng (cận dưới: đã trừ gió tối đa vẫn vượt), mã nong_chua_biet_gio', () => {
  const o = DG(35, chuoi(12, i => ({ trong: { T: 36 + nz(i), RH: 65 } })), { tu: T0, toi: T0 + 60 * M });
  return ph(o, 'nhiet_nong').some(p => p.bao) && o.ly_do.includes('nong_chua_biet_gio');
});
t('Soát K4: cảm biến ẩm hỏng (RH 0), T 24°C gà 3 ngày → lạnh kết luận được (mục tiêu thấp nhất), không ước tính', () => {
  const o = DG(3, chuoi(12, i => ({ trong: { T: 24 + nz(i), RH: 0 } })), { tu: T0, toi: T0 + 60 * M, thoi_tiet: W14 });
  return !o.uoc_tinh && ph(o, 'nhiet_lanh').some(p => p.bao) && o.ly_do.includes('thieu_am_trong');
});
t('Soát K5: hai số CO₂ 3.100 cách nhau 28 phút (> 15 phút) → hai chuỗi, không báo', () => {
  const o = DG(20, [{ t: T0, trong: { co2: 3100 } }, { t: T0 + 28 * M, trong: { co2: 3100 } }], { tu: T0, toi: T0 + 33 * M, chu_ky_s: 300 });
  return ph(o, 'co2').length === 2 && !ph(o, 'co2').some(p => p.bao);
});
t('Soát K6: CO₂ 🟠 báo lúc +30, lên 3.700 lúc +40 → bao_luc_khan = +40, muc_cuoi khan', () => {
  const o = DG(20, chuoi(12, i => ({ trong: { co2: i < 8 ? 3200 + i : 3700 } })), { tu: T0, toi: T0 + 60 * M });
  const p = ph(o, 'co2')[0]; return p && p.bao_luc === T0 + 30 * M && p.bao_luc_khan === T0 + 40 * M && p.muc_cuoi === 'khan';
});
t('Soát K7: cửa sổ 2 mất T/RH (chuyển ước tính), CO₂ vẫn 3.200 → chuỗi CO₂ nối, báo lúc +30, uoc_tinh false', () => {
  const a = DG(20, chuoi(4, i => ({ trong: { T: 22 + nz(i), RH: 65, co2: 3200 + i } })), { tu: T0, toi: T0 + 20 * M });
  const b = DG(20, chuoi(4, i => ({ trong: { co2: 3200 + i } }), T0 + 20 * M), { tu: T0 + 20 * M, toi: T0 + 40 * M, noi_tiep: a.noi_tiep, thoi_tiet: W14 });
  return ph(b, 'co2').some(p => p.bao && p.tu_gio === T0 && p.bao_luc === T0 + 30 * M && !p.uoc_tinh);
});
t('Soát gợi ý: không ghi vào mẫu đầu vào; lệch ẩm âm không đẩy 100% thành ngoài dải; tuổi sai → thieu_tuoi (không ném lỗi)', () => {
  const m = chuoi(6, i => ({ trong: { T: 24 + nz(i), RH: 100 } })), keys = JSON.stringify(m);
  const o = DG(20, m, { tu: T0, toi: T0 + 30 * M, lech_cam_bien: { RH: -3 } });
  const x = C.danhGiaCamBien(H, undefined, m, { tu: T0, toi: T0 + 30 * M });
  return JSON.stringify(m) === keys && o.khi.RH.max === 100 && !o.chat_luong.some(c => c.ly_do === 'ngoai_dai') && x.ly_do.includes('thieu_tuoi');
});
t('Soát gợi ý: cảm biến đứng nửa sau khung (≥ 30 phút) → bỏ đúng đoạn đứng, giữ nửa đầu; đứng nối qua 2 cửa sổ 20 phút → phát hiện ở cửa sổ 2', () => {
  const m = chuoi(12, i => ({ trong: i < 5 ? { T: 22 + nz(i), RH: 66 + i } : { T: 23, RH: 70 } }));
  const o = DG(20, m, { tu: T0, toi: T0 + 60 * M });
  const a = DG(20, chuoi(4, () => ({ trong: { T: 23, RH: 70 } })), { tu: T0, toi: T0 + 20 * M });
  const b = DG(20, chuoi(4, () => ({ trong: { T: 23, RH: 70 } }), T0 + 20 * M), { tu: T0 + 20 * M, toi: T0 + 40 * M, noi_tiep: a.noi_tiep });
  return o.chat_luong.some(c => c.ly_do === 'dung_yen' && c.so_mau === 7) && o.khi.T.max < 23 && !a.chat_luong.some(c => c.ly_do === 'dung_yen') && b.chat_luong.some(c => c.ly_do === 'dung_yen');
});
t('Soát gợi ý: chỉ thời tiết, nhà chưa có kW sưởi mà mô hình cần sưởi → không kết luận "trong mục tiêu" (chua_co_thong_so_suoi)', () => {
  const o = C.danhGiaCamBien(C.house({}), 3, [], { tu: T0, toi: T0 + 60 * M, thoi_tiet: [{ t: T0, T: 10, RH: 80 }, { t: T0 + 60 * M, T: 10, RH: 80 }] });
  return o.nhiet === null && !o.du_so && o.ly_do.includes('chua_co_thong_so_suoi') && Math.round(o.phut.nhiet.chua_tinh) === 60;
});
t('Soát gợi ý: tongHopNgay cùng khung giữ bản sau, cửa sổ chồng bỏ (cua_so_chong); tỉ lệ trong mục tiêu tách số đo và ước tính; lệch lấy cực trị', () => {
  const a = DG(20, chuoi(12, i => ({ trong: { T: tMT(20) + (i < 6 ? 0 : -2.5), RH: 65 }, tt: { mode: 'toi_thieu', so_quat: 1 } })), { tu: T0, toi: T0 + 60 * M });
  const b = DG(20, chuoi(6, i => ({ trong: { T: tMT(20), RH: 65 + i }, tt: { mode: 'toi_thieu', so_quat: 1 } }), T0 + 30 * M), { tu: T0 + 30 * M, toi: T0 + 90 * M });
  const s0 = C.tongHopNgay([a, a]), s = C.tongHopNgay([a, b]);
  return s0.so_cua_so === 1 && !s0.ly_do.includes('cua_so_chong') && s.so_cua_so === 1 && s.ly_do.includes('cua_so_chong') && Math.round(s.phut.co_so) === 60 && s.ty_le_trong_muc_tieu.cam_bien === 0.5 && s.ty_le_trong_muc_tieu.uoc_tinh === null && s.lech.min < -2.4;
});

// ---- Soát độc lập vòng 2 (24/12): mỗi ca đỏ trên lõi 713dbe8 ----
t('Soát v2-1: tt gửi 10 phút/lần lệch pha T, cửa sổ 30 phút, gà 35 ngày 🟠 nóng 90 phút → báo (ẩm và tt giữ qua ranh cửa sổ)', () => {
  const tt = { mode: 'tunnel', so_quat: 3, hz: 50 }, v = C.tunQ(H, 3, 50) / (H.A * 3600);
  let Tn = tMT(35) + 3; for (let i = 0; i < 40 && C.feel(Tn, v, 35) - C.target(35, 65) < 2.5; i++) Tn += 0.1;
  let nt = {}, bao = false;
  for (let w = 0; w < 3; w++) { const t0 = T0 + w * 30 * M, m = [];
    for (let i = 0; i < 6; i++) { const x = { t: t0 + i * 5 * M, trong: { T: Tn + nz(i) / 10, RH: 65 } }; if (i % 2 === 1) x.tt = tt; m.push(x); }
    const o = DG(35, m, { tu: t0, toi: t0 + 30 * M, noi_tiep: nt }); nt = o.noi_tiep; if (ph(o, 'nhiet_nong').some(p => p.bao)) bao = true; }
  return bao;
});
t('Soát v2-2: T/RH 5 phút/lần, CO₂ bản ghi riêng lệch 1 phút → chu kỳ theo từng chuỗi: không thieu_so_trong, co_so 30, CO₂ 3.200 báo trong cửa sổ', () => {
  const m = []; for (let i = 0; i < 6; i++) { m.push({ t: T0 + i * 5 * M, trong: { T: 22 + nz(i), RH: 65 } }); m.push({ t: T0 + i * 5 * M + 60e3, trong: { co2: 3200 + i } }); }
  const o = DG(20, m, { tu: T0, toi: T0 + 31 * M });
  return !o.ly_do.includes('thieu_so_trong') && Math.round(o.phut.co_so) === 30 && ph(o, 'co2').some(p => p.bao);
});
t('Soát v2-3: cổng treo lặp số cũ 40 phút, bản ghi T/RH và CO₂ riêng → dung_yen theo từng bộ trường, không kết luận "trong mục tiêu"', () => {
  const tt = { mode: 'toi_thieu', so_quat: 1 }, m = [];
  for (let i = 0; i < 8; i++) { m.push({ t: T0 + i * 5 * M, trong: { T: tMT(20), RH: 65 }, tt }); m.push({ t: T0 + i * 5 * M + 30e3, trong: { co2: 1500 } }); }
  const o = DG(20, m, { tu: T0, toi: T0 + 40 * M });
  return o.chat_luong.some(c => c.ly_do === 'dung_yen') && !(o.nhiet && o.nhiet.muc === 'trong_muc_tieu');
});
t('Soát v2 gợi ý: mẫu "chưa tính" giữa chuỗi nóng không làm đứt chuỗi, không cộng thời gian; cảm biến ngoài cũ + có thời tiết → dùng thời tiết', () => {
  const v = C.tunQ(H, 9, 50) / (H.A * 3600); let Th = 25; while (C.feel(Th, v, 35) - C.target(35, 65) < 2.6) Th += 0.05;
  const m = chuoi(12, i => ({ trong: { T: i === 5 ? tMT(35) + 1.5 : Th + nz(i), RH: 65 } }));
  const o = DG(35, m, { tu: T0, toi: T0 + 60 * M }), p = ph(o, 'nhiet_nong');
  const ng = DG(20, [{ t: T0, ngoai: { T: 30, RH: 60 } }, { t: T0 + 1, trong: { T: 22, RH: 65 } }], { tu: T0, toi: T0 + 60 * M, thoi_tiet: [{ t: T0, T: 15, RH: 80 }, { t: T0 + 60 * M, T: 15, RH: 80 }] });
  return p.length === 1 && p[0].bao && p[0].bao_luc === T0 + 35 * M && ng.ngoai.nguon === 'thoi_tiet';
});

// ---- Soát độc lập vòng 3 (24/12): mỗi ca đỏ trên lõi 7a288f6 ----
t('Soát v3 Chặn: T/RH và NH₃ bản ghi riêng cùng giờ, NH₃ đứng 0 ppm 40 phút → không mất số nhiệt; gà 5 ngày 🔴 lạnh vẫn báo; NH₃ 0 không bị coi là đứng', () => {
  const tt = { mode: 'toi_thieu', so_quat: 1 }, Tl = tMT(5) - 4, m = [];
  for (let i = 0; i < 9; i++) { m.push({ t: T0 + i * 5 * M, trong: { T: Tl + nz(i), RH: 65 }, tt }); m.push({ t: T0 + i * 5 * M, trong: { nh3: 0 } }); }
  const o = DG(5, m, { tu: T0, toi: T0 + 45 * M });
  return o.du_so && o.khi.T && ph(o, 'nhiet_lanh').some(p => p.bao) && !o.chat_luong.some(c => c.ly_do === 'dung_yen') && o.khi.nh3 && o.khi.nh3.max === 0;
});
t('Soát v3-1: cửa sổ chỉ 2 mẫu cách 40 phút (chu kỳ cửa sổ trước 5 phút) → không suy chu kỳ 40 phút: thieu_so_trong, 1 số 🔴 không thành "🔴 10 phút"', () => {
  const a = DG(5, chuoi(6, i => ({ trong: { T: 26 + nz(i), RH: 65 } })), { tu: T0 - 30 * M, toi: T0 });
  const Tl = tMT(5) - 4, b = DG(5, [{ t: T0, trong: { T: Tl, RH: 65 } }, { t: T0 + 40 * M, trong: { T: 26.1, RH: 65 } }], { tu: T0, toi: T0 + 60 * M, noi_tiep: a.noi_tiep });
  const p = ph(b, 'nhiet_lanh')[0];
  return b.ly_do.includes('thieu_so_trong') && Math.round(b.phut.co_so) === 10 && p && !p.bao && p.bao_luc_khan == null;
});
t('Soát v3-2: hồ sơ chưa có lưu lượng tunnel + tt tunnel 9 quạt → không kết luận "trong mục tiêu" từ lưu lượng mặc định (thieu_thong_so_quat)', () => {
  const h = C.house({ heater: { kw: 40 }, fans: { n: 9 } }), tt = { mode: 'tunnel', so_quat: 9, hz: 50 };
  const o = C.danhGiaCamBien(h, 35, chuoi(6, i => ({ trong: { T: 28 + nz(i), RH: 65 }, tt })), { tu: T0, toi: T0 + 30 * M });
  return !(o.nhiet && o.nhiet.muc === 'trong_muc_tieu') && o.ly_do.includes('thieu_thong_so_quat');
});
t('Soát v3 gợi ý: noi_tiep._tt là bản sao (bên gọi sửa đối tượng tt sau đó không làm đổi); dung_yen ghi bộ trường; noi_tiep của cửa sổ SAU không nối vào cửa sổ trước; cùng giờ bắt đầu giữ bản sau', () => {
  const tt = { mode: 'toi_thieu', so_quat: 1 }, o = DG(20, chuoi(3, i => ({ trong: { T: 22 + nz(i), RH: 65 }, tt })), { tu: T0, toi: T0 + 15 * M });
  tt.so_quat = 5; const ok1 = o.noi_tiep._tt.v.so_quat === 1;
  const d = DG(20, chuoi(8, () => ({ trong: { T: 23, RH: 70 } })), { tu: T0, toi: T0 + 40 * M });
  const f = i => ({ trong: { co2: 3200 + i } }), late = DG(20, chuoi(4, f, T0 + 60 * M), { tu: T0 + 60 * M, toi: T0 + 80 * M });
  const early = DG(20, chuoi(4, f), { tu: T0, toi: T0 + 20 * M, noi_tiep: late.noi_tiep });
  const w1 = DG(20, chuoi(4, f), { tu: T0, toi: T0 + 20 * M }), w2 = DG(20, chuoi(6, f), { tu: T0, toi: T0 + 30 * M }), sm = C.tongHopNgay([w1, w2]);
  return ok1 && d.chat_luong.some(c => c.ly_do === 'dung_yen' && c.truong === 'trong:T,RH') && ph(early, 'co2')[0].tu_gio === T0 && sm.so_cua_so === 1 && Math.round(sm.phut.co2.can_chu_y) === 30 && !sm.ly_do.includes('cua_so_chong');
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
