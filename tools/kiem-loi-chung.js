// Kiểm lõi dùng chung (Ga-app ↔ SmartPoultry): VERSION + mã kiểm sha256 + bảng vàng v4.5 + ca vàng chuỗi giờ golden_cam_bien_v2.
// SmartPoultry chạy được độc lập, không cần kho Ga-app:
//   node kiem-loi-chung.js <lõi.js> <golden_v4_5.json> <golden_cam_bien_v2.json> <thoi-tiet-dong.json> <thoi-tiet-he.json>
// Trong kho Ga-app: node tools/kiem-loi-chung.js (lấy đường dẫn mặc định). Thoát mã 0 khi đạt hết.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

// Bảng vàng v4.5: 24 ca recommend(), sai số Q ±max(1, 0,5%), gió / lệch ±0,006, mức đúng hệt
function kiemV43(C, gold) {
  const loi = [];
  gold.forEach((g, i) => {
    const c = g.case, o = C.recommend(C.house(c.p), c.d, c.T, c.R), e = [];
    if (o.che_do !== g.che_do) e.push(`chế độ ${o.che_do} ≠ ${g.che_do}`);
    if (Math.abs(o.Q - g.Q) > Math.max(1, 0.005 * g.Q)) e.push(`Q ${Math.round(o.Q)} ≠ ${g.Q}`);
    if (Math.abs(o.gio - g.gio) > 0.006) e.push(`gió ${o.gio.toFixed(2)} ≠ ${g.gio}`);
    if (Math.abs(o.lech - g.lech) > 0.006) e.push(`lệch ${o.lech.toFixed(2)} ≠ ${g.lech}`);
    if (o.muc.muc !== g.muc.muc || o.muc.phia !== g.muc.phia || o.muc.cham_tran !== g.muc.cham_tran) e.push('mức khác');
    if (e.length) loi.push(`ca #${i + 1}: ${e.join('; ')}`);
  });
  return loi;
}

// Ca vàng chuỗi giờ: thời tiết thực Hà Nội (lứa đông + hè), chỉ thời tiết (ước tính), cửa sổ 60 phút, tuổi 3 / 20 / 35, chuồng giả định S2
function chayVangCamBien(C, thoiTiet) {
  const H = C.house({ heater: { kw: 40 }, fans: { n: 9, Qmin: 40700, Qtun: 38000 }, pad: { area: 60 } }), out = {};
  for (const mua of ['dong', 'he']) {
    const w = thoiTiet[mua], t0 = Date.parse(w.start.replace('+07', ':00+07:00'));
    const tt = w.t.slice(0, 48).map((T, i) => ({ t: t0 + i * 3600e3, T, RH: w.rh[i] }));
    for (const d of [3, 20, 35]) {
      let nt = {}; const ds = [];
      for (let i = 0; i < 24; i++) { const o = C.danhGiaCamBien(H, d, [], { tu: t0 + i * 3600e3, toi: t0 + (i + 1) * 3600e3, thoi_tiet: tt, noi_tiep: nt }); nt = o.noi_tiep; ds.push(o); }
      const s = C.tongHopNgay(ds);
      out[`${mua}_${d}`] = { muc: ds.map(o => o.nhiet && o.nhiet.muc), bao: s.phat_hien_bao.map(p => [p.ma, p.muc, (p.tu_gio - t0) / 6e4, p.keo_dai_phut]),
        trong: Math.round(s.phut.nhiet.trong_muc_tieu), suoi: Math.round(s.suoi_kwh_uoc * 10) / 10,
        sha: crypto.createHash('sha1').update(JSON.stringify([ds.map(o => [o.nhiet, o.phut, o.phat_hien]), Object.assign({}, s, { phien_ban: undefined })])).digest('hex').slice(0, 12) };
      /* mã kiểm không gồm số phiên bản lõi: thêm hàm mới (đổi nhỏ) không làm đổi ca vàng (25/12) */
    }
  }
  return out;
}
function kiemCamBien(C, gold, thoiTiet) {
  const o = chayVangCamBien(C, thoiTiet), loi = [];
  if (Object.keys(gold).length !== 6) loi.push('golden_cam_bien phải có 6 ca');
  for (const k of Object.keys(gold)) if (!o[k] || o[k].sha !== gold[k].sha) loi.push(`chuỗi giờ ${k}: ${o[k] ? o[k].sha : '—'} ≠ ${gold[k].sha}`);
  return loi;
}

module.exports = { kiemV43, chayVangCamBien, kiemCamBien };

if (require.main === module) {
  const R = p => path.join(__dirname, '..', p), a = process.argv.slice(2);
  const f = { core: a[0] || R('climate-core.js'), v43: a[1] || R('test/fixtures/golden_v4_5.json'), cb: a[2] || R('test/fixtures/golden_cam_bien_v2.json'),
    dong: a[3] || R('test/fixtures/thoi-tiet-ha-noi-dong-2026.json'), he: a[4] || R('test/fixtures/thoi-tiet-ha-noi-he-2026.json') };
  const src = fs.readFileSync(f.core, 'utf8'), C = require(path.resolve(f.core)), J = p => JSON.parse(fs.readFileSync(p, 'utf8'));
  console.log(`Lõi ${C.VERSION} · sha256 ${crypto.createHash('sha256').update(src).digest('hex').slice(0, 16)}`);
  const l1 = kiemV43(C, J(f.v43)), l2 = kiemCamBien(C, J(f.cb), { dong: J(f.dong), he: J(f.he) });
  console.log(`Bảng vàng v4.5: ${l1.length ? 'ĐỎ\n  ' + l1.join('\n  ') : 'xanh (24 ca)'}`);
  console.log(`Ca vàng chuỗi giờ: ${l2.length ? 'ĐỎ\n  ' + l2.join('\n  ') : 'xanh (6 ca)'}`);
  process.exit(l1.length || l2.length ? 1 : 0);
}
