// Bộ kiểm App Tiểu khí hậu (Ga-app). Chạy: node test/test.js
// Thứ tự: kiểm nhanh → lõi nhúng = climate-core.js → khoá kết quả đợt 1 → bảng kịch bản vàng v4 → đối chiếu Python.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { spawnSync } = require('child_process');
const root = path.join(__dirname, '..');
const R = f => path.join(root, f);
const sha = (s, n = 16) => crypto.createHash('sha256').update(s).digest('hex').slice(0, n);

let fail = 0, pass = 0;
function ok(cond, name, detail) {
  if (cond) { pass++; console.log('  ✅ ' + name); }
  else { fail++; console.log('  ❌ ' + name + (detail ? '\n     ' + detail : '')); }
}

const html = fs.readFileSync(R('index.html'), 'utf8');
const coreSrc = fs.readFileSync(R('climate-core.js'), 'utf8');

// 1. Kiểm nhanh
console.log('1. Kiểm nhanh');
const blocks = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gaapp-'));
blocks.forEach((b, i) => {
  const f = path.join(tmp, `khoi${i + 1}.js`); fs.writeFileSync(f, b);
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  ok(r.status === 0, `Cú pháp khối script ${i + 1}/${blocks.length}`, r.stderr.split('\n').slice(0, 4).join(' | '));
});
for (const f of ['sw.js', 'climate-core.js']) {
  const r = spawnSync(process.execPath, ['--check', R(f)], { encoding: 'utf8' });
  ok(r.status === 0, `Cú pháp ${f}`, r.stderr);
}
const { check } = require(R('tools/kiem-chu-thich.js'));
const cmt = ['index.html', 'sw.js', 'climate-core.js', 'src/luot-kiem.js', 'tools/build.js', 'tools/kiem-chu-thich.js', 'tools/mo-phong-gio.js', 'test/test.js', 'test/khoa-dot1.js', 'test/cam-bien.js', 'tools/kiem-loi-chung.js', 'test/dot-2512.js', 'test/dot-2512b.js', 'test/dot-2512c.js', 'test/dot-2712.js', 'test/dot-2712b.js', 'test/dot-2712c.js', 'test/dot-2812.js', 'test/dot-2812b.js', 'test/dot-0101.js', 'test/dot-0101b.js', 'test/dot-0102.js', 'test/dot-0102b.js'].flatMap(f => check(R(f)));
ok(cmt.length === 0, 'Chú thích // không nuốt mã', cmt.slice(0, 5).join(' | '));
const kb = Buffer.byteLength(html) / 1024;
ok(kb <= 900, `Kích thước index.html ${kb.toFixed(0)} KB ≤ 900 KB`);
const ids = [...html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, '').matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
ok(dup.length === 0, 'Không trùng id', dup.join(', '));

// 2. Lõi nhúng đúng từng byte với climate-core.js
console.log('2. Lõi một nguồn');
const emb = (html.match(/<script id="climate-core">([\s\S]*?)<\/script>/) || [])[1];
ok(emb !== undefined && emb === coreSrc.replace(/<\/script/gi, '<\\/script'), `Lõi nhúng = climate-core.js (sha ${sha(coreSrc)})`, emb === undefined ? 'không thấy <script id="climate-core">' : `nhúng ${sha(emb)} — chạy node tools/build.js`);
const lkSrc = fs.readFileSync(R('src/luot-kiem.js'), 'utf8');
const lkEmb = (html.match(/<script id="luot-kiem">([\s\S]*?)<\/script>/) || [])[1];
ok(lkEmb !== undefined && lkEmb === lkSrc.replace(/<\/script/gi, '<\\/script'), `Lượt kiểm nhúng = src/luot-kiem.js (sha ${sha(lkSrc)})`, 'chạy node tools/build.js');
const appVer = (lkSrc.match(/APP_VERSION = '([^']+)'/) || [])[1];
ok(fs.readFileSync(R('sw.js'), 'utf8').includes(`const CACHE = 'ga-app-${appVer}';`), `sw.js CACHE theo phiên bản app ${appVer}`);
const C = require(R('climate-core.js'));
const verInFile = (coreSrc.match(/VERSION\s*=\s*'([^']+)'/) || [])[1];
ok(C.VERSION === verInFile, `Phiên bản lõi ${C.VERSION}`);

// 3. Khoá kết quả đợt 1: các khối của tab cũ phải giống hệt bản 15/11b
console.log('3. Khoá kết quả đợt 1 (tab cũ, 56 ca)');
const { run, cases } = require('./khoa-dot1.js');
const lock = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/khoa-dot1-1511b.json'), 'utf8'));
const out = run(R('index.html'), cases());
let cells = 0, diff = [];
lock.forEach((a, i) => {
  if (out[i].err) { diff.push(`ca ${i}: lỗi ${out[i].err}`); return; }
  for (const k of Object.keys(a)) { cells++; const v = out[i][k]; if (v === undefined || crypto.createHash('sha1').update(v).digest('hex').slice(0, 12) !== a[k]) diff.push(`ca ${i} khối ${k}`); }
});
ok(diff.length === 0, `${cells - diff.length}/${cells} ô khối cũ giống bản khoá`, diff.slice(0, 8).join(', '));

// 4. Bảng kịch bản vàng v4
console.log('4. Bảng kịch bản vàng v4.5 (24 ca; v4.4 giữ đối chiếu)');
const gold = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/golden_v4_5.json'), 'utf8'));
gold.forEach((g, i) => {
  const c = g.case, o = C.recommend(C.house(c.p), c.d, c.T, c.R);
  const errs = [];
  if (o.che_do !== g.che_do) errs.push(`chế độ ${o.che_do} ≠ ${g.che_do}`);
  if (Math.abs(o.Q - g.Q) > Math.max(1, 0.005 * g.Q)) errs.push(`Q ${Math.round(o.Q)} ≠ ${g.Q}`);
  if (Math.abs(o.gio - g.gio) > 0.006) errs.push(`gió ${o.gio.toFixed(2)} ≠ ${g.gio}`);
  if (Math.abs(o.lech - g.lech) > 0.006) errs.push(`lệch ${o.lech.toFixed(2)} ≠ ${g.lech}`);
  if (o.muc.muc !== g.muc.muc || o.muc.phia !== g.muc.phia || o.muc.cham_tran !== g.muc.cham_tran) errs.push(`mức ${JSON.stringify(o.muc)} ≠ ${JSON.stringify(g.muc)}`);
  ok(errs.length === 0, `Ca #${i + 1}: ${c.d} ngày, ${c.T}°C/${c.R}% ${c.l}`, errs.join('; '));
});

// 4b. Cửa vách 1 ô theo chuẩn thiết bị (anh chốt 20/12): lưu lượng 1 cửa = công suất loại cửa, không suy từ dài × độ mở.
// Đỏ trên lõi 2026-12-20.2: chuồng 54 cửa loại 3000 m³/h, gà 42 ngày 16°C/93% → báo thiếu cửa (khe 8,6 cm > 7,5 cm) dù 54 × 3000 = 162.000 m³/h > 108.000.
{
  const h4 = C.house({ fans: { vfd: true }, fog: { co: true }, heater: { kw: 40 }, inlets: { n: 54 } });
  const o4 = C.recommend(h4, 42, 16, 93), c4 = o4.cua;
  ok(Math.abs(h4.inletCapQ - (54 * 3000 + h4.leak * 13717 * Math.sqrt(h4.Pthrow / 24.9))) < 1, 'Cửa: sức chứa = số cửa × công suất loại cửa + khe hở');
  ok(c4.canh_bao !== 'thieu_cua' && c4.pct_mo > 0 && c4.pct_mo <= 100 && c4.khe_cm <= 7.5, `Cửa: 42 ngày 16°C/93% không còn báo thiếu cửa (mở ${c4.so_cua_mo}/54, ~${c4.pct_mo}% hành trình, khe ${c4.khe_cm} cm)`);
  const o5 = C.inlets(h4, 54 * 3000 * 1.3 + h4.leak * 13717 * Math.sqrt(h4.Pthrow / 24.9));
  ok(o5.canh_bao === 'thieu_cua' && o5.so_cua_mo === 54, 'Cửa: vượt 54 × 3000 m³/h thì vẫn báo thiếu cửa');
}

// 5. Đối chiếu mô hình Python tham chiếu (320 ca, chuồng 200 cửa)
console.log('5. Đối chiếu Python (320 ca)');
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/py_ref.json'), 'utf8'));
const h = C.house({ fans: { vfd: true }, fog: { co: true }, heater: { kw: 40 }, inlets: { n: 200 } });
// Lệch có chủ đích từ lõi 2026-12-20.1: 3 ca ngày đông ấm (21–22°C) mà tunnel chỉ chạy được ít quạt (đầu giàn chạm MT−2)
// nên đầu quạt nóng; lõi mới chọn chuyển tiếp vì mát hơn tại chỗ tính mức (luật 5, 6, 8). Mô hình Python chưa có nhánh này.
const LECH_CO_CHU_DICH = [73, 156, 212];
// Lệch Q có chủ đích từ lõi 2026-12-21.1 (luật 4 sửa, 14.82 lỗi 4): tăng gió thải ẩm liên tục vừa đủ (≤ 2 × sàn) thay cho nhảy gấp đôi;
// Python còn nhảy gấp đôi. Chế độ và nhiệt các ca này vẫn khớp.
const Q_LUAT4 = [3, 24, 25, 52, 68, 119, 126, 133, 135, 175, 184, 206, 207, 208, 220, 275, 297, 299, 302];
// Luật 4 sửa vòng 1 (21/12): xét ẩm cả khi chuồng hơi trên mục tiêu mà ẩm cao → tăng gió thải ẩm (+ sưởi giữ mục tiêu khi cần). Python không có nhánh này.
const LUAT4_AM = [30, 66, 221, 205];
// Soát vòng 2 (21/12): tunnel tối thiểu có biến tần = 1 quạt × 30 Hz × 0,94 (cùng cách tính lượt kiểm) → Q 22.800 → 21.432; gió thấp hơn chút nên lệch khác Python ≤ 0,15–0,2.
// Ca 199: hẹn giờ bật làm tròn tới giây ở 41 Hz → gió thực hơn nhu cầu ~1% → lệch khác Python 0,17.
const VMIN_094 = [0, 34, 92, 114, 140, 172, 193, 306, 199];
// Từ lõi 2026-12-24.1 (A1–A4, 14.85: đường đặc tính quạt, sàn CO₂ CIGR ≤ 3.000, áp tunnel theo số quạt) mô hình Python 22/11 không còn
// cùng công thức về lưu lượng/sàn → chỉ còn đối chiếu CHẾ ĐỘ (bắt lỗi chọn nhánh); Q và lệch chỉ thống kê để tham khảo, không tính đạt/hỏng.
// Thêm 2 ca chế độ khác có chủ đích: 85 (31 ngày 24°C/45%: tunnel đầu quạt +2,6 🔴 → chuyển tiếp + gió qua giàn +1,9 👁, mát hơn),
// 199 (11 ngày 17,8°C/40%: sàn thấp hơn theo A2 → chuồng ấm quá vùng trên ở sàn → chuyển tiếp).
const MODE_A = [85, 199];
let st = { mode: 0, lech: 0, Q: 0 }, khac = [];
ref.forEach((r, i) => {
  const o = C.recommend(h, r.d, r.T, r.R);
  const mode = o.che_do.startsWith('tunnel') ? 'tunnel' : (o.che_do === 'chuyen_tiep' ? 'chuyen_tiep' : 'toi_thieu');
  if (mode !== r.mode) { khac.push(i); if (!LECH_CO_CHU_DICH.includes(i) && !MODE_A.includes(i)) st.mode++; return; }
  if (LUAT4_AM.includes(i) || VMIN_094.includes(i)) return; if (Math.abs(o.lech - r.lech) > 0.15) st.lech++; if (!Q_LUAT4.includes(i) && Math.abs(o.Q - r.Q) / Math.max(r.Q, 1) > 0.03) st.Q++;
});
ok(st.mode === 0 && khac.join() === LECH_CO_CHU_DICH.concat(MODE_A).sort((a, b) => a - b).join(),
  `${ref.length} ca: chế độ khác ngoài danh sách ${st.mode} · chế độ khác có chủ đích [${khac}] · (tham khảo: lệch nhiệt > 0,15 ${st.lech} ca, Q > 3% ${st.Q} ca)`);

// 6. Ca lỗi đã biết (reviewer 22/11) — mỗi ca đỏ trên mã cũ, xanh sau khi sửa
console.log('6. Lõi: ca lỗi đã biết');
{
  // B — gà 35 ngày, ngoài 19°C/80%: tunnel bị giới hạn đầu giàn (MT−2) nên chỉ ~1 quạt, nóng +6,6;
  // chuyển tiếp ở sức chứa cửa mát hơn nhiều → phải chọn chuyển tiếp (luật 5 mát hơn, luật 8)
  const o = C.recommend(C.house({}), 35, 19, 80);
  ok(o.che_do === 'chuyen_tiep' && o.lech < 2, `35 ngày 19°C/80%: chọn chuyển tiếp (đang ${o.che_do}, lệch ${(o.lech_dau_quat ?? o.lech).toFixed(1)})`);
  // Đối chứng: trưa hè gà lớn vẫn tunnel + giàn
  const hot = C.recommend(C.house({}), 35, 34, 55);
  ok(hot.che_do.startsWith('tunnel'), `Đối chứng 35 ngày 34°C/55%: vẫn tunnel (đang ${hot.che_do})`);
  // Chuyển tiếp chạm trần phải đặt cham_tran ở kết quả (để app nâng mức, hiện "đã hết khả năng thiết bị")
  const t = C.recommend(C.house({ inlets: { n: 40 } }), 35, 18.5, 70);
  ok(t.che_do !== 'chuyen_tiep' || t.cham_tran === (t.lech > C.upperBand(35)), `Chuyển tiếp chạm trần: cham_tran = ${t.cham_tran}`);
  // Hồ sơ có ô 0 / trống / không phải số → dùng mặc định an toàn + ghi thiếu thông số, không treo
  const bad = C.house({ W: 0, H: null, N: NaN, fans: { Qmin: 0, Qtun: -5, n: 0 }, pad: { area: 0 } });
  ok(bad.W === 14 && bad.H === 2 && bad.N === 12600 && bad.fans.Qmin === 40700 && bad.fans.Qtun === 38000 && bad.fans.n === 9 && bad.pad.area === 60,
    `Ô hồ sơ 0/trống → mặc định an toàn (W ${bad.W}, H ${bad.H}, N ${bad.N}, Qmin ${bad.fans.Qmin}, n ${bad.fans.n})`);
  ok(['chuong.rong', 'chuong.cao', 'chuong.so_ga', 'quat.luu_luong_cua_vach', 'quat.so_luong'].every(k => bad.missing.includes(k)), `Ghi thiếu thông số: ${bad.missing.join(', ')}`);
}

// 7. Giao diện lượt kiểm (DOM giả lập, mỗi kịch bản có hạn 15 giây)
console.log('7. Lượt kiểm: ca lỗi đã biết');
require('./luot-kiem.js').runAll(R('index.html'), ok);

// 8. Ca reviewer vòng 2
console.log('8. Lượt kiểm: ca reviewer vòng 2');
require('./vong2.js').runAll(ok);

// 9. Ca reviewer vòng 3
console.log('9. Lượt kiểm: ca reviewer vòng 3');
require('./vong3.js').runAll(ok);
console.log('10. Lõi: đợt 21/12 (lỗi 1, lỗi 4, luật 8 sửa)');
require('./dot-2112.js').runAll(ok);
console.log('11. Lõi: đợt 24/12 (A1–A4 hồ sơ 14.85)');
require('./dot-2412.js').runAll(ok);
console.log('13. Đợt 25/12 (14.102): B1 khí độc trước nhiệt, B2 giàn hẹn giờ ẩm 85–90%');
require('./dot-2512.js').runAll(ok);
console.log('13b. Đợt 25/12 chiều (14.104): B4 giữ sưởi khi gà lạnh, B9, B5 trần gió có ích, B3′');
require('./dot-2512b.js').runAll(ok);
console.log('13c. Đợt 25/12 tối (14.108–14.109): D1 bơm giàn theo nhiệt, D3, D4, D5, D6, D12, tách giới hạn khỏi 🔴 vận hành');
require('./dot-2512c.js').runAll(ok);
console.log('13d. Đợt 27/12 (14.112): ô nhập dễ hiểu nhầm — dấu phẩy + dải hợp lý, chuồng mới trống, số quạt ≤ hồ sơ, cửa vách (cái)');
require('./dot-2712.js').runAll(ok);
console.log('13e. Đợt 27/12 chiều (14.112 mục 5–10): 7B nút Cửa vách, ẩn Hz không biến tần, hỏi T1/T2 ghi phút, nhãn hồ sơ');
require('./dot-2712b.js').runAll(ok);
console.log('13f. Đợt 27/12 tối (14.113): cửa gió vách bằng ống tròn, hé giàn lúc chuyển tiếp');
require('./dot-2712c.js').runAll(ok);
console.log('13g. Đợt 28/12 (14.115): quyết định sưởi / gió theo nhu cầu gà, không theo nút chế độ; ≤ 2 × sàn khi sưởi; hỏi gió vào qua đâu');
require('./dot-2812.js').runAll(ok);
console.log('13h. Đợt 28/12 trưa (14.116): gió vượt sức chứa cửa vách — luật đầu giàn cho chuồng cửa lật, bớt quạt, đóng giàn');
require('./dot-2812b.js').runAll(ok);
console.log('13i. Đợt 1/1/2027 (14.117): kiểm năng lượng sưởi (trạng thái không khớp), R-M7 thu hẹp, phần vượt lớn nhất nhỏ nhất, số tính nóng chỉ do ẩm');
require('./dot-0101.js').runAll(ok);
console.log('13j. Đợt 1/1/2027 lần 2 (14.119): R-G2 trong lượt kiểm — lạnh + ẩm đo cao / NH₃ 10–19 tăng gió 1 nấc, trần max(2 × sàn, 2 m³/h/kg) không vượt sức máy sưởi');
require('./dot-0101b.js').runAll(ok);
console.log('13k. Đợt 2/1/2027 (14.121): hệ số ẩm chuồng — lõi am_chuong theo cửa sổ tuổi, lượt kiểm tính + lưu 80%');
require('./dot-0102.js').runAll(ok);
console.log('13l. Đợt 2/1/2027 lần 2 (14.124): nhắc ẩm chuồng khi ẩm chưa đo theo dấu hiệu nền + gợi ý giờ thải ẩm rẻ nhất 24 giờ tới (chỉ hiển thị)');
require('./dot-0102b.js').runAll(ok);
console.log('12. Lõi cảm biến (b1, hợp đồng HOP-DONG-LOI.md): danhGiaCamBien + tongHopNgay + ca vàng chuỗi giờ');
require('./cam-bien.js').runAll(ok);

console.log(`\nKết quả: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
