/* luot-kiem.js — giao diện lượt kiểm (tab Kiểm tra + Hồ sơ) của App Tiểu khí hậu.
   Mọi số tính bằng lõi climate-core (window.ClimateCore); file này chỉ đọc ô nhập, gọi lõi và trình bày.
   Bố cục theo hồ sơ kỹ thuật 14.66–14.71, 14.80; yêu cầu file 22 (hạn mạng, phiên bản, hộp hỏi lớp trên cùng). */
(function () {
'use strict';
const APP_VERSION = '2027-01-02.2';
const C = (typeof ClimateCore !== 'undefined') ? ClimateCore : window.ClimateCore;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* làm tròn về 0 thì không hiện dấu âm ("-0,0") — soát chữ 27/12 */
/* số theo kiểu Việt, giữ số lẻ có thật (1,5 · 0,01) — cho dải và kích thước hồ sơ */
const soVn = x => x == null || !isFinite(+x) ? '?' : vn(+x, +x === Math.round(+x) ? 0 : Math.round(+x * 10) === +x * 10 ? 1 : 2);
const vn = (x, n = 1) => x == null || !isFinite(x) ? '—' : (Math.abs(+x) < 0.5 * Math.pow(10, -n) ? 0 : +x).toLocaleString('vi-VN', { minimumFractionDigits: n, maximumFractionDigits: n });
const num = id => { const e = $(id); if (!e) return null; const v = String(e.value ?? '').trim(); if (v === '') return null; const x = parseFloat(v.replace(',', '.')); return isFinite(x) ? x : null; };
const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

/* ---------- Lưu trữ: cấu hình có số phiên bản cấu trúc; KHÔNG lưu thời tiết để tính.
   Ngoại lệ anh duyệt 24/12 (14.96 điểm 4): lịch sử lượt kiểm (tóm tắt, 30 lượt / chuồng) kèm số ngoài lúc đo — chỉ để xem lại, không bao giờ dùng để tính ---------- */
const SCHEMA = 1;
const LS = {
  get(k, d) { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bộ nhớ đầy / chế độ riêng tư: bỏ qua */ } }
};
const K_PROF = 'khga_v2_chuong', K_ACT = 'khga_v2_active', K_LAST = 'khga_v2_last';
function loadProfiles() {
  const raw = LS.get(K_PROF, null);
  /* bản 22/11 lưu mảng trần (chưa có số phiên bản) → đổi sang cấu trúc 1 */
  if (Array.isArray(raw)) return raw;
  if (raw && raw.schema === SCHEMA && Array.isArray(raw.profs)) return raw.profs;
  return null;
}
const saveProfiles = () => { if (typeof profsLocked !== 'undefined' && profsLocked) { say('Hồ sơ trên máy này do bản app mới hơn lưu — bản này không ghi đè. Mở bản app mới nhất.'); return; } LS.set(K_PROF, { schema: SCHEMA, profs }); };
function loadLast() { const raw = LS.get(K_LAST, null); if (raw && raw.schema === SCHEMA) return raw.data || {}; if (raw && typeof raw === 'object' && !('schema' in raw)) return raw; return {}; }
const saveLastAll = all => LS.set(K_LAST, { schema: SCHEMA, data: all });
const K_HIST = 'khga_v2_lich_su', HIST_MAX = 30;
/* lịch sử hỏng / của bản app mới hơn không bao giờ chặn lượt kiểm: đọc lỗi → coi như trống; bản mới hơn lưu → không ghi đè (soát 14.96 v1 C3) */
function loadHist() {
  try { const raw = LS.get(K_HIST, null);
    if (raw && typeof raw === 'object' && typeof raw.schema === 'number' && raw.schema > SCHEMA) return { locked: true, data: {} };
    return { locked: false, data: raw && raw.schema === SCHEMA && raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data) ? raw.data : {} };
  } catch (e) { return { locked: false, data: {} }; }
}
const recOk = x => !!(x && typeof x === 'object' && typeof x.t === 'number' && isFinite(x.t));
const histOf = id => { const v = loadHist().data[id]; return Array.isArray(v) ? v.filter(recOk) : []; };
function addHist(id, rec) { try { const H = loadHist(); if (H.locked) return; const all = H.data; all[id] = [rec, ...histOf(id)].slice(0, HIST_MAX); LS.set(K_HIST, { schema: SCHEMA, data: all }); } catch (e) { /* lịch sử chỉ để xem lại: lỗi ghi bỏ qua */ } }
function clearHist(id) { try { const H = loadHist(); if (H.locked) return; delete H.data[id]; LS.set(K_HIST, { schema: SCHEMA, data: H.data }); } catch (e) { /* bỏ qua */ } }

/* ---------- Hộp báo / hộp hỏi ở lớp trên cùng (xếp hàng, không che nhau) ---------- */
const LK = { lastMsg: null };
window.LK = LK;
const queue = [];
let showing = false;
function nextDialog() {
  if (showing || !queue.length) return;
  const q = queue.shift(); showing = true; LK.lastMsg = q.msg;
  const layer = $('lkLayer'), box = $('lkBox');
  box.innerHTML = `<div>${esc(q.msg)}</div><div class="acts">${q.ask ? '<button id="lkNo">Không</button>' : ''}<button class="pri" id="lkYes">${q.ask ? 'Đồng ý' : 'Đã hiểu'}</button></div>`;
  layer.classList.add('on');
  const done = v => { layer.classList.remove('on'); showing = false; q.res(v); nextDialog(); };
  $('lkYes').onclick = () => done(true);
  if (q.ask) $('lkNo').onclick = () => done(false);
}
const say = msg => new Promise(res => { queue.push({ msg, ask: false, res }); nextDialog(); });
const ask = msg => new Promise(res => { queue.push({ msg, ask: true, res }); nextDialog(); });
LK.say = say;

/* ---------- Hồ sơ chuồng ---------- */
const FIELDS = [['trai', 'Trại', 'text'], ['ten', 'Chuồng', 'text'], ['W', 'Rộng (m)'], ['L', 'Dài (m)'], ['H', 'Cao TB nền → trần (m)'], ['N', 'Số gà đang nuôi (con)'],
  ['fans_n', 'Số quạt 130 cm'], ['Qmin', 'Lưu lượng 1 quạt khi chạy cửa vách (m³/h)'], ['Qtun', 'Lưu lượng 1 quạt khi chạy tunnel đủ quạt (m³/h)'], ['vfd', 'Có biến tần', 'bool'],
  ['pad', 'Diện tích giàn, tổng các mặt (m²)'], ['fog', 'Có phun sương ngoài trước giàn', 'bool'], ['fog_cap', 'Số cấp béc'], ['fog_lpm', 'Lưu lượng béc (L/phút)'],
  ['kw', 'Công suất nhiệt sưởi, tổng (kW đầu ra)'], ['inl_kieu', 'Kiểu cửa gió vách', 'sel', [['cua', 'Cửa lật (kéo tời)'], ['ong', 'Ống tròn xuyên vách']]],
  ['ong_d', 'Đường kính ngoài ống (mm)'], ['ong_n', 'Tổng số ống hai bên (đối xứng)'], ['inl_n', 'Tổng số cửa vách'], ['inl_len', 'Dài 1 cửa (m)'], ['inl_max', 'Độ mở tối đa (cm)'],
  ['inl_type', 'Công suất 1 cửa vách theo catalog (m³/h)', 'sel', [3000, 2500, 1450, 1350]], ['tight', 'Mức kín chuồng (quy ước)', 'sel', [[6, 'Kín tốt'], [10, 'Trung bình'], [15, 'Hở']]],
  ['quay', 'Quây úm (chưa dùng để tính)', 'bool'], ['pad_rem', 'Giàn có rèm/cửa che chỉnh được', 'bool']];
/* hồ sơ đầu tiên = chuồng mẫu, số giả định (mau: true → báo ở dòng chuồng và mục thiếu thông số; 14.112) */
/* 14.112 mục 9–10: cách lấy số dưới từng ô; ô không dùng ở đâu thì ẩn (giữ số đã lưu). Dài 1 cửa giữ: khung Cửa gió vách đối chiếu kích thước với catalog */
const HINT_HS = { Qmin: 'Đo gió mặt quạt lúc chạy cửa vách × diện tích mặt quạt, hoặc catalog ở 30 Pa.',
  Qtun: 'Đo gió mặt quạt lúc chạy tunnel đủ quạt × diện tích mặt quạt, hoặc catalog ở ~35 Pa.',
  pad: 'Cao × dài từng mặt giàn, cộng tất cả các mặt.',
  kw: 'Nhiệt máy cấp vào chuồng. Máy ghi kcal/h: chia 860. Catalog chỉ ghi công suất đốt: nhân hiệu suất theo catalog.',
  inl_type: 'Concept Combi De Heus: 3.000 m³/h mỗi cửa.',
  tight: 'Khe rò quy ước 6 / 10 / 15 cm² mỗi m² sàn — chưa đo được tại trại.',
  fog_cap: 'Lưu hồ sơ, chưa vào phần tính.', fog_lpm: 'Lưu hồ sơ, chưa vào phần tính.',
  ong_d: 'Ống PVC ghi theo đường kính ngoài (ví dụ 110). Lòng ống tính trừ thành ~3 mm (quy ước).',
  ong_n: 'Ống lắp đối xứng: app chia đôi mỗi bên. Ống thẳng, đặt ngang sát trần; bịt nắp khi không dùng.',
  inl_len: 'Cùng độ mở tối đa: đối chiếu với công suất cửa catalog (khung Cửa gió vách bên dưới); phần tính lấy theo công suất catalog.' };
const AN_HS = new Set(['pad_rem']);
const DEF = { trai: 'Chuồng mẫu', ten: 'S2', mau: true, W: 14, L: 90, H: 2, N: 12600, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, fog_cap: null, fog_lpm: null,
  kw: null, inl_kieu: 'cua', ong_d: null, ong_n: null, inl_n: null, inl_len: 1.2, inl_max: 7.5, inl_type: 3000, tight: 10, quay: false, pad_rem: false };
/* chuồng mới: ô số để trống ("chưa có thông số"), không chép số chuồng mẫu (14.112 Chặn 2) */
const TRONG = { W: null, L: null, H: null, N: null, fans_n: null, Qmin: null, Qtun: null, vfd: false, pad: null, fog: false, fog_cap: null, fog_lpm: null,
  kw: null, inl_kieu: 'cua', ong_d: null, ong_n: null, inl_n: null, inl_len: null, inl_max: null, inl_type: 3000, tight: 10, quay: false, pad_rem: false };
/* dải hợp lý khi lưu hồ sơ (quy ước 14.112): ngoài dải coi là gõ nhầm (mất dấu phẩy, thừa số 0) */
const DAI_HS = { W: [5, 40], L: [10, 300], H: [1.5, 6], N: [100, 200000], fans_n: [1, 60], Qmin: [3000, 80000], Qtun: [3000, 80000], pad: [1, 500],
  fog_cap: [1, 10], fog_lpm: [0.01, 5], kw: [0, 2000], ong_d: [50, 300], ong_n: [2, 3000], inl_n: [0, 300], inl_len: [0.2, 5], inl_max: [1, 60] };
const NGUYEN_HS = ['N', 'fans_n', 'inl_n', 'fog_cap', 'ong_n'];
/* số viết đúng kiểu: 28 · 28,5 · 28.5 · ,5 · -3 (không chữ, không cách, không hai dấu) */
const SO_DUNG = /^-?(\d+([.,]\d*)?|[.,]\d+)$/;
/* ô số ở bước 1 / 3 (anh thử 27/12: ô số kiểu cũ vứt dấu phẩy "13,5" → 135): kiểm chuỗi đã gõ, số nguyên khi cần — trả câu báo hoặc null */
function loiOSo(ds) {
  for (const [id, l, nguyen] of ds) { const e = $(id), raw = e ? String(e.value ?? '').trim() : ''; if (raw === '') continue;
    if (!SO_DUNG.test(raw)) return `${l}: "${raw}" không phải số viết đúng.`;
    const x = parseFloat(raw.replace(',', '.')); if (nguyen && x !== Math.round(x)) return `${l}: "${raw}" phải là số nguyên.`; }
  return null;
}
/* kiểm 1 ô hồ sơ: trả câu báo hoặc null */
function loiHS(k, l, v) {
  const r = DAI_HS[k], x = parseFloat(String(v).replace(',', '.'));
  if (!SO_DUNG.test(String(v).trim())) return `${l}: "${v}" không phải số viết đúng (ví dụ 13,5).`;
  if (r && (x < r[0] || x > r[1])) return `${l}: đọc được "${v}" — ngoài dải hợp lý ${soVn(r[0])}–${soVn(r[1])}. Kiểm lại số (dấu thập phân dùng phẩy hoặc chấm, không dùng dấu phân cách nghìn).`;
  if (NGUYEN_HS.includes(k) && x !== Math.round(x)) return `${l}: "${v}" phải là số nguyên.`;
  return null;
}
/* hồ sơ đã lưu từ bản trước có thể mang số sai (mất dấu phẩy: rộng 13,5 → 135) — kiểm trước khi tính (soát 14.112 v1) */
/* ô phun sương (cấp béc, lưu lượng béc) chưa vào phần tính → không chặn lượt kiểm (soát 14.112 v2); khi lưu vẫn kiểm */
function loiHoSo(p) { for (const [k, l, t] of FIELDS) { if (t || p[k] == null || p[k] === '' || k === 'fog_cap' || k === 'fog_lpm' || (laOng(p) ? ['inl_n', 'inl_len', 'inl_max'] : ['ong_d', 'ong_n']).includes(k)) continue; const e = loiHS(k, l, p[k]); if (e) return 'Hồ sơ chuồng — ' + e + ' Sửa ở tab Hồ sơ rồi tính lại.'; } return null; }
const MISS = { 'chuong.rong': 'rộng chuồng', 'chuong.dai': 'dài chuồng', 'chuong.cao': 'cao chuồng', 'chuong.so_ga': 'số gà', 'quat.so_luong': 'số quạt',
  'quat.luu_luong_cua_vach': 'lưu lượng quạt cửa vách', 'quat.luu_luong_tunnel': 'lưu lượng quạt tunnel', 'gian.dien_tich': 'diện tích giàn',
  'may_suoi.kw': 'công suất máy sưởi', 'cua_vach.so_luong': 'số cửa vách thực' };
let profs = loadProfiles(), profsLocked = false;
if (!profs) {
  const raw = LS.get(K_PROF, null);
  /* cấu trúc số lớn hơn = bản app mới hơn lưu → không ghi đè; dữ liệu hỏng → cất bản sao rồi làm lại hồ sơ mặc định */
  if (raw && typeof raw.schema === 'number' && raw.schema > SCHEMA) profsLocked = true;
  else if (raw) { LS.set(K_PROF + '_hong', raw); setTimeout(() => say('Hồ sơ chuồng trên máy này bị hỏng — đã cất bản sao và tạo lại hồ sơ mặc định.'), 0); }
}
if (!profs || !profs.length) profs = [Object.assign({ id: 'c' + Date.now() }, DEF)];
/* hồ sơ tạo bằng "Chuồng mới" ở bản cũ chép nguyên số mẫu: 8 số chính trùng mẫu → coi là chuồng mẫu (14.112) */
const SO_MAU = ['W', 'L', 'H', 'N', 'fans_n', 'Qmin', 'Qtun', 'pad'];
/* hồ sơ cũ có thể lưu số dạng chuỗi ("13,5") → đổi về số để lõi không đọc NaN (soát 14.112 v2) */
for (const q of profs) if (q) for (const [k, , t] of FIELDS) if (!t && typeof q[k] === 'string') { const v = q[k].trim(); q[k] = v === '' ? null : (SO_DUNG.test(v) ? parseFloat(v.replace(',', '.')) : q[k]); }
for (const q of profs) if (q && !q.mau && SO_MAU.every(k => q[k] != null && q[k] !== '' && +q[k] === DEF[k])) q.mau = true;
if (!profsLocked) saveProfiles();
let actId = LS.get(K_ACT, profs[0].id);
if (!profs.find(p => p.id === actId)) actId = profs[0].id;
const prof = () => profs.find(p => p.id === actId);
const blank = x => x == null || x === '';
/* ô trống → undefined để lõi dùng mặc định an toàn và ghi "chưa có thông số" (lõi cũng chặn số 0/âm) */
const val = x => blank(x) ? undefined : +x;
/* 14.113 (anh duyệt 27/12): cửa gió vách bằng ống tròn xuyên vách. Lõi không đổi: lõi tính diện tích cửa cần (hệ số cửa lật);
   lượt kiểm đổi diện tích đó ra số ống. Hệ số chảy cửa lật trong lõi = 13.717 m³/h·m² ở 24,9 Pa ≈ 0,59.
   Ống thẳng ngắn, miệng nhô qua vách mỏng: tổn thất vào ~0,72 (ASHRAE fitting 1-1, t/D ≈ 0,02, L/D ≥ 0,5) + ra 1,0 (fitting 2-1)
   + ma sát ~0,06 → K ≈ 1,78, hệ số chảy 1/√K ≈ 0,75 (quy ước, cần hiệu chuẩn bằng gió đo trong miệng ống). */
const CD_CUA = 13717 / 3600 / Math.sqrt(2 * 24.9 / 1.2), CD_ONG = 0.75, THANH_ONG_MM = 3;
const laOng = p => !!p && p.inl_kieu === 'ong';
/* diện tích 1 ống quy về "diện tích cửa" của lõi (cùng hệ số 13.717) */
const aOng = p => { const d = (+p.ong_d > 0 ? +p.ong_d : 110) - 2 * THANH_ONG_MM; return Math.PI * Math.pow(d / 2000, 2) * CD_ONG / CD_CUA; };
const toCore = p => ({ W: val(p.W), L: val(p.L), H: val(p.H), N: val(p.N),
  fans: { n: val(p.fans_n), Qmin: val(p.Qmin), Qtun: val(p.Qtun), vfd: !!p.vfd }, pad: { area: val(p.pad) }, fog: { co: !!p.fog },
  heater: { kw: blank(p.kw) ? null : +p.kw }, inlets: laOng(p) ? vachOng(p) : { n: blank(p.inl_n) ? null : +p.inl_n, len: val(p.inl_len), maxOpen: blank(p.inl_max) ? undefined : +p.inl_max / 100, type: +p.inl_type || 3000 },
  tight: +p.tight || 10, am_chuong: amHieuLuc(p) ? { k: p.am_chuong.k, tuoi: p.am_chuong.tuoi } : undefined });
/* 14.121 (anh duyệt 2/1/2027): hệ số ẩm chuồng lưu trong hồ sơ { k (đã lưu 80%), k_do, tuoi, at, ngay }. Lõi áp theo tuổi [tuoi − 7, tuoi + 10];
   app bỏ khi quá 12 ngày kể từ lúc đo (10 ngày sau + 2 ngày dự phòng, quy ước) — lứa mới / đo lại */
const AM_HAN_NGAY = 12;
/* hệ số gắn với lưu lượng / số gà lúc lưu (k = chênh ẩm × Q hồ sơ / hơi nước gà): sửa Qmin, số quạt, biến tần, số gà thì hết hiệu lực (soát v1) */
const amMoc = p => [val(p.Qmin), val(p.N), val(p.fans_n), !!p.vfd].join('|');
/* số gà đổi ±10% (loại thải, chết) vẫn dùng; lưu lượng / số quạt / biến tần phải trùng */
const amMocKhop = p => { const m = p.am_chuong && typeof p.am_chuong.moc === 'string' ? p.am_chuong.moc.split('|') : null; if (!m || m.length !== 4) return false;
  const n0 = +m[1], n1 = val(p.N); return m[0] === String(val(p.Qmin)) && m[2] === String(val(p.fans_n)) && m[3] === String(!!p.vfd) && n0 > 0 && n1 > 0 && Math.abs(n1 - n0) <= 0.1 * n0; };
const amHieuLuc = p => !!(p && p.am_chuong && +p.am_chuong.k > 1 && +p.am_chuong.tuoi >= 1 && Date.now() - (+p.am_chuong.at || 0) <= AM_HAN_NGAY * 864e5 && Date.now() >= (+p.am_chuong.at || 0) - 864e5 && amMocKhop(p));
const amLyDoHet = p => !p.am_chuong ? '' : typeof p.am_chuong.moc !== 'string' ? 'lưu bằng bản app cũ — đo lại' : !amMocKhop(p) ? 'hồ sơ đã sửa lưu lượng quạt / số quạt / biến tần, hoặc số gà đổi quá 10% sau lúc đo' : 'quá ' + AM_HAN_NGAY + ' ngày kể từ lúc đo';
/* khoảng tuổi lõi áp (đo ≥ 14 ngày thì không áp gà < 14 ngày) */
const amKhoang = t => `${+t >= 14 ? Math.max(14, +t - 7) : Math.max(1, +t - 7)}–${+t + 10}`;
/* ống → "số cửa 3.000 tương đương" để lõi tính sức chứa cửa vách (inletCapQ) đúng; cửa 3.000 có sức chứa 3.000 m³/h ở mọi áp ném gió */
function vachOng(p) {
  if (blank(p.ong_n)) return { n: null, type: 3000 };
  const P = C.house({ W: val(p.W) }).Pthrow;
  return { n: +p.ong_n * aOng(p) * 13717 * Math.sqrt(P / 24.9) / 3000, type: 3000 };
}
/* số ống cần mở cho lưu lượng Q giữ áp ném gió; luôn số chẵn (hai bên đối xứng). "Thiếu" chỉ khi mở hết vẫn vượt 1,1 × áp ném gió
   (soát 27.5 v1: lõi làm tròn số cửa tương đương, lệch vài Pa không phải thiếu) */
function ongMo(h, Q, o) {
  const k = 13717 * Math.sqrt(h.Pthrow / 24.9), Ain = Q / k - h.leak;
  if (Ain <= 0) return { ong: true, canh_bao: 'chuong_qua_ho', tong: o.n };
  const can = 2 * Math.ceil(Ain / o.a1 / 2), n = o.n == null ? can : Math.min(can, o.n - (o.n % 2));
  const ap = 24.9 * Math.pow(Q / (13717 * (h.leak + Math.max(n, 0) * o.a1)), 2);
  return { ong: true, so_ong_mo: n, can, tong: o.n, moi_ben: n / 2, bit: o.n == null ? null : o.n - n, ap_pa: Math.round(ap), canh_bao: o.n != null && can > o.n && ap > 1.1 * h.Pthrow ? 'thieu_ong' : null, gia_dinh_so_ong: o.n == null };
}
const label = p => `${p.trai || 'Trại'} – ${p.ten || 'Chuồng'}`;
const missText = h => { const p = prof(); const m = h.missing.map(k => k === 'cua_vach.so_luong' && laOng(p) ? 'tổng số ống' : (MISS[k] || k)); if (laOng(p) && blank(p.ong_d)) m.push('đường kính ống'); if (p.mau) m.unshift('đang dùng chuồng mẫu (số giả định) — khai chuồng thật ở tab Hồ sơ'); if (p.fog && (blank(p.fog_cap) || blank(p.fog_lpm))) m.push('cấp béc / lưu lượng béc phun sương'); return m; };

function fillSelects() { for (const id of ['selChuong', 'selEdit']) { const s = $(id); s.innerHTML = profs.map(p => `<option value="${esc(p.id)}">${esc(label(p))}</option>`).join(''); s.value = actId; } }
function renderForm() {
  const p = prof();
  let h = '<p class="step">Thông số chuồng — ô trống = "chưa có thông số", app dùng mặc định an toàn</p>';
  for (const [k, l, t, o] of FIELDS) {
    if (AN_HS.has(k)) continue;
    h += `<div id="fw_${k}">`;
    if (t === 'bool') h += `<label class="chk"><input type="checkbox" id="pf_${k}" ${p[k] ? 'checked' : ''}>${l}</label>`;
    else if (t === 'sel') h += `<div class="f"><label>${l}</label><select id="pf_${k}">${o.map(x => Array.isArray(x) ? `<option value="${x[0]}" ${String(p[k]) === String(x[0]) ? 'selected' : ''}>${x[1]}</option>` : `<option value="${x}" ${+p[k] === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`;
    else h += `<div class="f"><label>${l}</label><input id="pf_${k}" ${t === 'text' ? 'type="text"' : 'type="text" inputmode="decimal" autocomplete="off"'} value="${esc(p[k] ?? '')}"></div>`;
    if (HINT_HS[k]) h += `<div class="hint" style="margin:-2px 0 10px">${HINT_HS[k]}</div>`;
    h += '</div>';
  }
  const cal = [];
  if (p.eta_gian) cal.push(`Hiệu suất giàn đo ${vn(p.eta_gian.gia_tri, 2)} ngày ${esc(p.eta_gian.ngay)}`);
  if (p.he_so_quat) cal.push(`Hệ số quạt tunnel đo ${vn(p.he_so_quat.gia_tri, 2)} ngày ${esc(p.he_so_quat.ngay)} (lưu để hiệu chuẩn — lõi chưa dùng)`);
  if (cal.length) h += `<div class="hint">${cal.join(' · ')}</div>`;
  if (p.am_chuong) h += `<div class="hint">Hệ số ẩm chuồng ×${vn(p.am_chuong.k, 2)} (đo ×${vn(p.am_chuong.k_do, 2)} lúc gà ${esc(String(p.am_chuong.tuoi))} ngày, ${esc(p.am_chuong.ngay || '')}) — ${amHieuLuc(p) ? `lõi dùng cho gà ${amKhoang(p.am_chuong.tuoi)} ngày` : `hết hiệu lực (${esc(amLyDoHet(p))}), lõi không dùng — đo lại ở lượt kiểm`}. <button class="btn alt" id="amXoa" style="width:auto;padding:4px 10px">Xoá hệ số ẩm</button></div>`;
  h += '<button class="btn" id="saveProf">Lưu hồ sơ</button>';
  $('pform').innerHTML = h;
  /* 14.113: ô cửa lật / ô ống hiện theo kiểu cửa gió vách đang chọn (chưa lưu cũng đổi ngay) */
  const anHienKieu = () => { const ong = $('pf_inl_kieu') && $('pf_inl_kieu').value === 'ong';
    for (const k of ['ong_d', 'ong_n']) if ($('fw_' + k)) $('fw_' + k).style.display = ong ? '' : 'none';
    for (const k of ['inl_n', 'inl_len', 'inl_max', 'inl_type']) if ($('fw_' + k)) $('fw_' + k).style.display = ong ? 'none' : ''; };
  if ($('pf_inl_kieu')) $('pf_inl_kieu').onchange = anHienKieu;
  anHienKieu();
  if (p.am_chuong && $('amXoa')) { const idX = p.id; $('amXoa').onclick = async () => { if (!(await ask('Xoá hệ số ẩm chuồng? Lõi tính lại hơi nước theo mô hình (×1).'))) return; const q = profs.find(x => x.id === idX); if (!q) return; delete q.am_chuong; saveProfiles(); if (actId === idX) { renderForm(); renderTK(); } }; }
  $('saveProf').onclick = () => {
    const q = prof(), moi = {};
    for (const [k, l, t] of FIELDS) { const e = $('pf_' + k); if (!e) continue; if (t === 'bool') moi[k] = !!e.checked; else if (t === 'text') moi[k] = String(e.value).trim(); else if (t === 'sel') moi[k] = isNaN(+e.value) ? e.value : +e.value;
      else { const v = String(e.value).trim(); if (v === '') { moi[k] = null; continue; } const loi = loiHS(k, l, v);
        if (loi) { say(loi + ' Chưa lưu.'); return; }
        moi[k] = parseFloat(v.replace(',', '.')); } }
    /* chuồng mẫu: sửa số chuồng / quạt / giàn thì thành chuồng thật */
    if (q.mau && SO_MAU.some(k => moi[k] !== DEF[k])) delete q.mau;
    Object.assign(q, moi);
    saveProfiles(); fillSelects(); refreshCtx(); toggleFields(); renderTK(); say('Đã lưu hồ sơ chuồng.');
  };
}

/* ---------- Lần kiểm trước (E5) ---------- */
const lastOf = id => loadLast()[id];
function saveLast(obj, id) { const all = loadLast(); all[id ?? actId] = obj; saveLastAll(all); }
function applyLast() {
  const L = lastOf(actId); $('ageHint').textContent = ''; $('age').value = '';
  setState(null);
  if (L && L.date && L.age) {
    const days = Math.floor((Date.now() - L.date) / 864e5), g = Math.min(56, L.age + days);
    $('age').value = g;
    $('ageHint').textContent = `Gợi ý: lần kiểm trước ${new Date(L.date).toLocaleDateString('vi-VN')} gà ${L.age} ngày → hôm nay ~${g} ngày. Sửa nếu sai.`;
    if (L.state) setState(L.state);
  }
}
function setState(s) {
  /* lần kiểm cũ lưu toi_thieu / chuyen_tiep → nút Cửa vách (7B) */
  seg('segMode', !s || !s.mode ? '' : s.mode === 'tunnel' ? 'tunnel' : 'cua_vach');
  $('sN').value = s?.so_quat ?? ''; $('sHz').value = s?.hz ?? ''; $('sInl').value = s?.cua ?? ''; $('sT1').value = s?.T1 ?? ''; $('sT2').value = s?.T2 ?? '';
  $('sGian').checked = !!s?.gian; $('sGianNhiet').checked = !!s?.gian_nhiet; $('sGianNghi').value = s?.gian_nghi ?? ''; $('sPhun').checked = !!s?.phun; $('sSuoi').checked = !!s?.suoi; if ($('sGianHe')) $('sGianHe').checked = !!s?.gian_he; toggleFields();
}
/* trả {err} nếu nhập thiếu/sai, null nếu "Chưa ghi" */
function getState(p) {
  const mode = segVal('segMode');
  if (!mode) return null;
  /* 7B (14.112): người dùng chỉ chọn Cửa vách / Tunnel; app tự gọi tối thiểu / chuyển tiếp theo số quạt + hẹn giờ (cuối hàm).
     Mục 8: hồ sơ không biến tần → ô Hz ẩn, tính 50 Hz. Tunnel: bỏ qua ô cửa vách, ô hẹn giờ (đang ẩn). */
  const tun = mode === 'tunnel', vfd = !!(p && p.vfd), ong = laOng(p);
  { const loi = loiOSo([['sN', 'Bước 3: quạt đang bật', true]].concat(vfd ? [['sHz', 'Bước 3: Hz biến tần', false]] : [],
      tun ? [] : [['sInl', ong ? 'Bước 3: ống đang mở (số ống, cái)' : 'Bước 3: cửa vách mở (số cửa, cái)', true], ['sT1', 'Bước 3: T1 bật (giây)', false], ['sT2', 'Bước 3: T2 nghỉ (giây)', false]],
      tun && $('sGian').checked && !$('sGianNhiet').checked ? [['sGianNghi', 'Bước 3: phút nghỉ của bơm', false]] : []));
    if (loi) return { err: loi }; }
  const s = { mode, so_quat: num('sN'), hz: vfd ? (num('sHz') ?? 50) : 50, cua: tun ? null : num('sInl'), T1: tun ? null : num('sT1'), T2: tun ? null : num('sT2'), gian_he: !tun && !!($('sGianHe') && $('sGianHe').checked), gian: !!$('sGian').checked, phun: !!$('sPhun').checked, suoi: !!$('sSuoi').checked };
  /* giàn hẹn giờ (14.102 soát v1 N3): bật 1 phút / nghỉ X phút; trống = liên tục */
  /* D1 (soát 14.109 v2–v3): bơm bật / tắt theo nhiệt (bộ điều khiển hoặc tay theo nhiệt kế) — không phải hẹn giờ; φ thực chưa biết → φ bộ điều nhiệt đặt đúng (phiGian) */
  s.gian_nhiet = s.gian && mode === 'tunnel' && !!$('sGianNhiet').checked;
  s.gian_nghi = s.gian && mode === 'tunnel' && !s.gian_nhiet ? num('sGianNghi') : null;
  if (s.gian_nghi != null && !(s.gian_nghi >= 1 && s.gian_nghi <= 240)) return { err: 'Bước 3: phút nghỉ của giàn hẹn giờ phải trong 1–240 (trống nếu giàn chạy liên tục).' };
  if (s.so_quat == null || s.so_quat < 0) return { err: 'Bước 3: nhập số quạt đang bật (hoặc chọn "Chưa ghi").' };
  if (s.so_quat === 0 && tun) return { err: 'Bước 3: tunnel mà 0 quạt — quạt tắt hết thì chọn "Cửa vách" với 0 quạt.' };
  if (s.so_quat > 0 && s.so_quat !== Math.round(s.so_quat)) return { err: 'Bước 3: số quạt phải là số nguyên.' };
  /* 14.112: số quạt / số cửa không vượt hồ sơ; cửa vách là số cửa (cái), không phải m² */
  const nq = p && !blank(p.fans_n) ? +p.fans_n : null, nc = ong ? (blank(p.ong_n) ? null : +p.ong_n) : (p && !blank(p.inl_n) ? +p.inl_n : null);
  if (nq != null && s.so_quat > nq) return { err: `Bước 3: ghi ${s.so_quat} quạt đang bật nhưng hồ sơ chuồng chỉ có ${nq} quạt — sửa số quạt đang bật, hoặc sửa hồ sơ (tab Hồ sơ).` };
  if (s.cua != null && (s.cua < 0 || s.cua !== Math.round(s.cua))) return { err: ong ? 'Bước 3: ống đang mở là số ống (cái, số nguyên), cả hai bên.' : 'Bước 3: cửa vách mở là số cửa đang mở (cái, số nguyên) — không phải diện tích m².' };
  if (s.cua != null && nc != null && s.cua > nc && ong) return { err: `Bước 3: ghi ${s.cua} ống đang mở nhưng hồ sơ chỉ có ${nc} ống — sửa số ống đang mở, hoặc sửa tổng số ống ở tab Hồ sơ.` };
  if (s.cua != null && nc != null && s.cua > nc) return { err: `Bước 3: ghi ${s.cua} cửa vách mở nhưng hồ sơ chỉ có ${nc} cửa — đếm số cửa (cái), không phải m²; hoặc sửa tổng số cửa ở tab Hồ sơ.` };
  if ((s.T1 == null) !== (s.T2 == null)) return { err: 'Bước 3: nhập đủ cả T1 (bật) và T2 (nghỉ), hoặc để trống cả hai nếu quạt chạy liên tục.' };
  if (s.T1 != null && (s.T1 <= 0 || s.T2 < 0)) return { err: 'Bước 3: T1 phải lớn hơn 0 giây.' };
  if (s.hz < 10 || s.hz > 60) return { err: 'Bước 3: Hz biến tần phải trong 10–60.' };
  /* tên theo cách lõi gọi (famOf / timerFor): hẹn giờ hoặc ≤ 1 quạt = tối thiểu; từ 2 quạt chạy liên tục = chuyển tiếp */
  if (!tun) s.mode = (s.T1 != null && s.T2 != null) || !(s.so_quat >= 2) ? 'toi_thieu' : 'chuyen_tiep';
  return s;
}

/* ---------- Điều khiển chung ---------- */
function seg(id, v) { $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === (v ?? ''))); }
const segVal = id => { const b = [...$(id).querySelectorAll('button')].find(x => x.classList.contains('on')); return b ? b.dataset.v : ''; };
const quick = () => segVal('segLuot') === 'N';
['segLuot', 'segMode', 'segAmNgoai', 'segGa', 'segKhu'].forEach(id => $(id).addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (!b) return; seg(id, b.dataset.v); toggleFields(); }));
function toggleFields() {
  const q = quick(), m = segVal('segMode');
  $('cardState').style.display = q ? 'none' : '';
  $('stateFields').style.display = (!q && m) ? '' : 'none';
  $('tunFields').style.display = (!q && m === 'tunnel') ? '' : 'none';
  $('minFields').style.display = (!q && m && m !== 'tunnel') ? '' : 'none';
  for (const id of ['fInl', 'hintInl', 'rowTimer', 'hintTimer', 'rowGianHe']) if ($(id)) $(id).style.display = m === 'tunnel' ? 'none' : '';
  /* mục 8: ô Hz chỉ hiện khi hồ sơ có biến tần */
  if ($('fHz')) $('fHz').style.display = prof() && prof().vfd ? '' : 'none';
  $('rowGianNghi').style.display = (!q && m === 'tunnel' && $('sGian').checked) ? '' : 'none';
  $('rowGianPhut').style.display = $('sGianNhiet').checked ? 'none' : '';
}
$('sGian').addEventListener('change', toggleFields); $('sGianNhiet').addEventListener('change', toggleFields);
function refreshCtx() { const p = prof(); const a = num('age'); $('ctx').textContent = `Đang kiểm tra: ${label(p)} · ${blank(p.W) ? '?' : soVn(p.W)}×${blank(p.L) ? '?' : soVn(p.L)} m · ${blank(p.N) ? '? con' : (+p.N).toLocaleString('vi-VN') + ' con'} · ngày ${a == null ? '?' : soVn(a)}${p.mau ? ' · chuồng mẫu (số giả định)' : ''}`;
  /* 14.113: chuồng dùng ống → ô bước 3 ghi số ống, ô gió khe thành gió trong miệng ống */
  const ong = laOng(p);
  if ($('lblInl')) $('lblInl').textContent = ong ? 'Ống đang mở' : 'Cửa vách mở';
  if ($('sInl')) $('sInl').placeholder = ong ? (blank(p.ong_n) ? 'số ống' : `ống / ${p.ong_n}`) : (blank(p.inl_n) ? 'số cái' : `cái / ${p.inl_n}`);
  if ($('hintInl')) $('hintInl').textContent = ong ? 'Ống đang mở: đếm số ống không bịt, cả hai bên (cái). Không tính giàn. Đo gió trong miệng ống (bước 4) để app ước áp.'
    : 'Cửa vách mở: đếm số cửa sườn đang mở (cái), không phải m²; không tính giàn / rèm giàn. Đo gió ở khe cửa (bước 4) để app ước áp.';
  if ($('lblKhe')) $('lblKhe').textContent = ong ? 'Gió trong miệng ống m/s (đặt máy giữa miệng ống, phía trong chuồng)' : 'Gió ở khe cửa vách m/s (đo sát khe, nếu có)'; }
function switchProfile(id) {
  actId = id; LS.set(K_ACT, actId); fillSelects(); renderForm(); applyLast(); refreshCtx(); renderTK();
  $('result').innerHTML = ''; before = null; lastRes = null;
}
document.querySelectorAll('nav.tabbar button').forEach(b => b.addEventListener('click', () => { document.body.classList.toggle('lkmode', b.dataset.t === 'tab-kiem' || b.dataset.t === 'tab-chuong'); }));
$('selChuong').onchange = e => switchProfile(e.target.value);
$('selEdit').onchange = e => switchProfile(e.target.value);
$('newBtn').onclick = () => { const p = Object.assign({ id: 'c' + Date.now() }, TRONG, { trai: prof().mau ? '' : (prof().trai || ''), ten: 'Chuồng mới' }); profs.push(p); saveProfiles(); switchProfile(p.id); };
$('delBtn').onclick = async () => {
  if (profs.length < 2) { say('Cần giữ ít nhất 1 hồ sơ.'); return; }
  if (!(await ask('Xóa hồ sơ ' + label(prof()) + '?'))) return;
  profs = profs.filter(p => p.id !== actId); saveProfiles(); switchProfile(profs[0].id);
};
$('age').addEventListener('input', refreshCtx);

/* ---------- Thời tiết: luôn thời gian thực, không lưu; hạn 8 giây; vé chống kết quả cũ ---------- */
let wx = null, wxTicket = 0;
function fetchWx() {
  const st = $('wxStat'), my = ++wxTicket, btn = $('wxBtn');
  if (!navigator.geolocation) { st.textContent = 'Máy không hỗ trợ định vị — nhập nhiệt và ẩm ngoài bằng Kestrel.'; return; }
  st.textContent = '⏳ Đang lấy vị trí…'; btn.disabled = true;
  setTimeout(() => { if (my === wxTicket && btn.disabled) { btn.disabled = false; if (!wx) st.textContent = 'Chưa có vị trí (chưa cho phép định vị?) — bấm thử lại hoặc nhập Kestrel.'; } }, 20000);
  const end = msg => { if (my !== wxTicket) return; btn.disabled = false; if (msg) st.textContent = msg; };
  navigator.geolocation.getCurrentPosition(pos => {
    if (my !== wxTicket) return;
    st.textContent = '⏳ Đang lấy thời tiết…';
    const la = pos.coords.latitude.toFixed(3), lo = pos.coords.longitude.toFixed(3);
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctl) ctl.abort(); }, 8000);
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,relative_humidity_2m&hourly=temperature_2m,relative_humidity_2m&forecast_days=2&timezone=auto`, ctl ? { signal: ctl.signal, cache: 'no-store' } : { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(d => {
        clearTimeout(timer); if (my !== wxTicket) return;
        const c = d.current; if (!c || !isFinite(c.temperature_2m) || !isFinite(c.relative_humidity_2m)) throw new Error('thiếu số');
        /* 14.124: thêm 24 giờ tới (chỉ trong bộ nhớ, không lưu) để gợi ý giờ thải ẩm; thiếu / lỗi thì bỏ qua, không làm hỏng số hiện tại */
        wx = { t: c.temperature_2m, rh: c.relative_humidity_2m, at: Date.now(), gio: doc24h(d.hourly, c.time) };
        end(`Open-Meteo: ${vn(wx.t)}°C · ${vn(wx.rh, 0)}% — lấy lúc ${hhmm(wx.at)}`);
      })
      .catch(e => { clearTimeout(timer); end(e && e.name === 'AbortError' ? 'Không lấy được thời tiết sau 8 giây (mạng yếu hoặc mất internet) — nhập Kestrel hoặc bấm thử lại.' : 'Không lấy được thời tiết (mất internet?) — nhập nhiệt và ẩm ngoài bằng Kestrel, hoặc bấm thử lại.'); });
  }, () => end('Không có quyền định vị — nhập nhiệt và ẩm ngoài bằng Kestrel.'), { timeout: 10000, maximumAge: 600000 });
}
$('wxBtn').onclick = fetchWx;
/* 24 giờ kể từ giờ hiện tại của Open-Meteo ("YYYY-MM-DDTHH:MM"): [{ h, mai, t, rh }]; < 12 giờ dùng được → null */
function doc24h(hh, now) {
  try {
    if (!hh || !Array.isArray(hh.time) || !Array.isArray(hh.temperature_2m) || !Array.isArray(hh.relative_humidity_2m) || typeof now !== 'string' || now.length < 13) return null;
    const i0 = hh.time.findIndex(x => typeof x === 'string' && x.slice(0, 13) === now.slice(0, 13));
    if (i0 < 0) return null;
    const out = [];
    for (let i = i0; i < Math.min(hh.time.length, i0 + 24); i++) {
      const t = hh.temperature_2m[i], rh = hh.relative_humidity_2m[i];
      if (!isFinite(t) || !isFinite(rh) || rh < 1 || rh > 100) break;
      out.push({ h: +hh.time[i].slice(11, 13), ngay: hh.time[i].slice(0, 10), mai: hh.time[i].slice(0, 10) !== now.slice(0, 10), t, rh });
    }
    return out.length >= 12 ? out : null;
  } catch (e) { return null; }
}

/* ---------- Câu chữ ---------- */
const FAM = { toi_thieu: 'Thông gió tối thiểu', chuyen_tiep: 'Chuyển tiếp (cửa vách)', tunnel: 'Tunnel' };
const LV = { trong_muc_tieu: ['Trong mục tiêu', 'ok', 0], theo_doi: ['👁 Theo dõi', 'td', 1], can_chu_y: ['🟠 Cần chú ý', 'cc', 2], khan: ['🔴 Khẩn', 'kh', 3] };
const LV_BY = ['trong_muc_tieu', 'theo_doi', 'can_chu_y', 'khan'];
const NOTE = { am_cao_do_chuong: 'Ẩm cao do chuồng (hệ số ẩm chuồng > 1, ngoài trời khô hơn) — không do thời tiết: kiểm núm uống rò, đảo / thay nền ướt.', thieu_suoi_tang_gio_am_mot_phan: 'Sưởi không giữ nổi mục tiêu nếu tăng gió thải ẩm đủ → chỉ tăng gió tới mức máy sưởi còn giữ được; ẩm chuồng sẽ cao hơn mục tiêu thải ẩm.', quat_toi_thieu_qua_to: '⚙ Quạt tối thiểu quá to so với nhu cầu gà: bật 45 giây trong chu kỳ 10 phút vẫn thừa gió → tốn sưởi, chuồng khô. Quây úm, chạy biến tần nếu có.', so_quat_nguyen_thieu_gio: '⚙ Số quạt làm tròn / Hz tối thiểu làm gió thực thấp hơn nhu cầu > 10% — chuồng sẽ nóng hơn số tính.', so_quat_nguyen_thua_gio: '⚙ Số quạt làm tròn / Hz tối thiểu làm gió thực cao hơn nhu cầu > 10% — chuồng sẽ mát hơn số tính.', kho_ga_con: '👁 Khô: gà ≤ 7 ngày, ẩm < 50% (theo mô hình).', am_cao_do_thoi_tiet: 'Ẩm cao do thời tiết — không do thiếu quạt; quản lý nền, đường nước.', am_cao_do_lam_mat: 'Ẩm cao do giàn/phun (app giữ ≤ 85% giữa chuồng).',
  chua_co_thong_so_suoi: 'Chưa có thông số sưởi — chưa tăng gió thải ẩm; nhập công suất máy sưởi (Hồ sơ chuồng) để app tính.', thieu_suoi_khong_tang_gio_am: 'Sưởi không giữ nổi mục tiêu → giữ gió ở sàn, không tăng gió vì ẩm.',
  thieu_suoi: 'Thiếu sưởi: máy đã chạy hết công suất.', mo_them_gio_qua_gian: 'Cửa vách đã mở tối đa → mở thêm gió qua giàn (bơm tắt; hé rèm giàn / cửa tunnel), thêm quạt, tới khi đầu giàn chạm mục tiêu −2°C.',
  thieu_cua_vach: 'Cửa vách hết sức chứa.', nua_quat_them_gio_qua_gian: 'Chuyển tiếp đã tới ½ số quạt → thêm quạt, mở thêm gió qua giàn (bơm tắt; hé rèm giàn / cửa tunnel) tới khi đầu giàn chạm mục tiêu −2°C. Cửa / ống vách mở theo phần gió qua vách (dòng cửa / ống gió vách).', nua_quat_dau_gian_lanh: 'Chuyển tiếp đã tới ½ số quạt; thêm gió qua giàn sẽ làm đầu giàn lạnh dưới mục tiêu −2°C → giữ như bảng, chuồng còn hơi nóng.', thieu_cua_vach_so_thiet_ke: 'Chuồng thiếu cửa vách so thiết kế De Heus — gà lớn ngày đông ấm có thể nóng (xem tab Hồ sơ).',
  dao_dong_khi_vao: 'Bơm giàn bật / tắt: khí vào dao động > 2°C.', dao_dong_gian_ga_con_lap_phun_suong: 'Gà con: bơm giàn bật / tắt dao động > 2°C — nên lắp phun sương ngoài trước giàn.',
  ga_con_chay_tunnel_quay_um: 'Gà ≤ 7 ngày chạy tunnel: quây úm, tránh gió lùa thẳng vào gà.',
  gian_am_ngoai_75: 'Ẩm ngoài > 75%: giàn làm mát kém (Cobb 2021 khuyên đánh giá lại) — app vẫn tính vì còn mát hơn; theo dõi ẩm chuồng ≤ 85%, nền ướt.',
  gian_hen_gio_am_cao: 'Ẩm chuồng 85–90% (ẩm ngoài cao, trời nóng): bơm giàn chỉ bật / tắt theo nhiệt (không liên tục) vì vẫn mát hơn ≥ 1°C so với giữ ẩm ≤ 85%; giàn khô hẳn ít nhất 1 lần/ngày, tối / đêm dưới 28°C tắt giàn (luật 7 sửa 14.102).' };
const DIAG = { kiem_lai_trang_thai_hoac_so_do: 'Số đo lệch dự báo quá lớn — kiểm lại trạng thái đang chạy (bước 3) hoặc đo lại.', quat_yeu_ap_cao_gian_ban: 'Gió đo thấp hơn tính > 15% — nghi quạt yếu, áp cao hoặc giàn bẩn (kiểm từng quạt, gió qua giàn).',
  gian_kem: 'Đầu giàn nóng hơn dự báo — hiệu suất giàn thấp: kiểm nước giàn, chỗ tắc, khô cục bộ.', nghi_gian_kem_do_lai_ngay_kho: 'Nghi giàn kém — đo lại vào ngày khô nóng để chắc.',
  nhiet_them_mai_khoi_ga: 'Đầu quạt nóng hơn dự báo dù gió và giàn khớp — nhiệt thêm từ mái nắng / khối gà.', suoi_thieu_gio_lua_chuong_ho: 'Chuồng lạnh hơn dự báo khi đang sưởi — nghi sưởi thiếu, gió lùa hoặc chuồng hở (kiểm máy sưởi, mức kín, khe cửa).',
  nen_uot_ro_nuoc_hoac_thong_gio_thuc_thap: 'Ẩm cao hơn dự báo — nghi nền ướt / rò nước, hoặc thông gió thực thấp hơn khai (đếm lại giây bật quạt).', thong_gio_thuc_cao_ro_khi: 'Ẩm thấp hơn dự báo — thông gió thực cao hơn (rò khí, quạt chạy quá).' };
const QLDAN = ['Ngừng cho ăn ~6 giờ trước đỉnh nóng buổi chiều, cho ăn lại khi nhiệt đã giảm.', 'Nước mát < 30°C, đủ nước (gà uống tăng 2–4 lần): xả đường ống nước nóng, kiểm áp núm uống.',
  'Chạy tunnel: quây lưới chia ô dọc chuồng chống gà dồn về đầu giàn.', 'Giữ gà yên giờ nóng: không cân, không lùa, hạn chế vào chuồng.', 'Điện giải / khẩu phần: theo hướng dẫn dinh dưỡng của công ty.', 'Lứa sau: cân nhắc giảm mật độ mùa nóng.'];

/* ---------- Kế hoạch chạy: cùng một dạng cho "đang chạy" và "nên chạy" để so đúng ---------- */
/* 7B (14.112, soát 27.3 v1 Chặn): tối thiểu / chuyển tiếp là tên giai đoạn của lõi, cùng một kiểu chạy cửa vách —
   chỉ đổi giữa cửa vách và tunnel mới là đổi chế độ; tên không được làm đổi lời khuyên */
const nhom = f => f === 'tunnel' ? 'tunnel' : 'vach';
/* hai cách chạy cửa vách khác nhau thật (số quạt, hẹn giờ, lưu lượng > 2%) — tên giai đoạn khác mà cách chạy y hệt thì không tính là đổi */
const khacCach = (A, B, h) => A.n !== B.n || !!(A.T1 && A.T2 != null) !== !!(B.T1 && B.T2 != null) || Math.abs(planQ(A, h) - planQ(B, h)) > 0.02 * Math.max(1, planQ(B, h));
const famOf = cd => cd.startsWith('tunnel') ? 'tunnel' : (cd === 'chuyen_tiep' ? 'chuyen_tiep' : 'toi_thieu');
function planFromRec(r, vfd) {
  const q = r.quat, P = { fam: famOf(r.che_do), gian: !!(r.gian && r.gian.kieu !== 'phun_suong'), phun: !!(r.gian && r.gian.kieu === 'phun_suong'), suoi: r.suoi_kw > 0, gianInfo: r.gian, cua: r.cua, quaGian: (r.Q_qua_gian || 0) > 0, qGian: r.Q_qua_gian || 0 };
  /* B9 (14.104): hẹn giờ 1 quạt là thông gió tối thiểu, dù lõi gọi chế độ chuyển tiếp (nhu cầu < 1 quạt) */
  if (q.kieu === 'hen_gio') Object.assign(P, { n: 1, hz: q.hz || 50, T1: q.T1_s, T2: q.T2_s }, P.fam === 'chuyen_tiep' ? { fam: 'toi_thieu' } : {});
  else if (vfd) Object.assign(P, { n: q.bien_tan.so_quat, hz: q.bien_tan.hz, T1: null, T2: null });
  else Object.assign(P, { n: q.khong_bien_tan.so_quat, hz: 50, T1: null, T2: null });
  return P;
}
const planFromState = s => ({ fam: s.mode, n: s.so_quat, hz: s.hz || 50, T1: s.T1, T2: s.T2, gian: s.gian, phun: s.phun, suoi: s.suoi, cuaMo: s.cua, gianHe: !!s.gian_he, gianInfo: s.gian && s.gian_nhiet ? { kieu: 'gian_hen_gio', theo_nhiet: true } : s.gian && s.gian_nghi ? { kieu: 'gian_hen_gio', chay_phut: 1, nghi_phut: s.gian_nghi } : null });
function planQ(P, h) {
  /* lưu lượng theo đường quạt của lõi: cửa vách giữ áp ném gió (A1), tunnel áp theo số quạt (A4) — cùng cách tính với lõi */
  if (P.fam === 'tunnel') return C.tunQ(h, P.n, P.hz || 50);
  return P.n * C.fanVach(h, P.hz || 50) * ((P.T1 && P.T2 != null) ? P.T1 / (P.T1 + P.T2) : 1);
}
/* B5 (14.104, anh duyệt 25/12): trần gió có ích dùng chung với lõi — ≥ 29 ngày: gió tối đa chuồng; < 29 ngày: min(UGA theo tuổi, gió bão hòa).
   Không biến tần: số quạt làm tròn như lõi (Math.round số quạt tương đương ở trần); có biến tần: gió mặt cắt ≤ trần. 1 quạt luôn được. */
const tranGio = (h, d) => Math.min(d >= 29 ? h.vmax : Math.min(C.ugaWind(d), C.vsat(d)), h.vmax);
function trongTran(P, h, d) {
  if (P.fam !== 'tunnel' || !(P.n > 1)) return true;
  const cap = tranGio(h, d), v = planQ(P, h) / (h.A * 3600);
  if (v <= cap + 1e-9) return true;
  if (h.fans.vfd) return false;
  /* số quạt tương đương (liên tục 50 Hz) cấp đúng lưu lượng ở trần, như fansCont của lõi */
  const Qc = cap * h.A * 3600; let lo = 0, hi = h.fans.n;
  for (let i = 0; i < 40; i++) { const x = (lo + hi) / 2; if (C.tunQ(h, x, 50) >= Qc) hi = x; else lo = x; }
  return P.n <= Math.max(1, Math.round(hi));
}
function quatTxt(P) {
  if (!(P.n > 0)) return 'Tắt hết quạt';
  if (P.T1 && P.T2 != null) return `${P.n} quạt${P.hz < 50 ? ` × ${Math.round(P.hz)} Hz` : ''} · T1 = bật ${Math.round(P.T1)} giây · T2 = nghỉ ${Math.round(P.T2)} giây`;
  return P.hz < 50 ? `${P.n} quạt × ${Math.round(P.hz)} Hz` : `${P.n} quạt chạy hết`;
}
const kieuGian = P => !P.gian || P.phun ? '' : (P.gianInfo && P.gianInfo.kieu === 'gian_hen_gio' ? 'hg' : 'lt');
function gianTxt(P) {
  if (P.phun) return P.gianInfo ? `Phun sương ngoài ~${Math.round(P.gianInfo.phi * 100)}% (bật/tắt theo cấp béc), bơm giàn tắt` : 'Phun sương ngoài';
  if (!P.gian) return 'Tắt';
  const g = P.gianInfo;
  if (!g) return 'Bơm giàn chạy';
  /* D1: liên tục là liên tục — không gợi ý kiểu hẹn giờ (soát chữ 27/12) */
  if (g.kieu === 'gian_lien_tuc') return 'Bơm giàn chạy liên tục';
  /* D1 (anh duyệt 25/12, 14.108): Cobb 2021 không chạy bơm theo đồng hồ chu kỳ → bật / tắt theo nhiệt khí đầu quạt; số phút chỉ để hình dung */
  if (g.theo_nhiet && g.bat_khi_c == null) return 'Bơm giàn bật / tắt theo nhiệt';
  if (g.bat_khi_c != null && g.tat_khi_c != null) return `Bơm giàn bật khi khí đầu quạt ≥ ${vn(g.bat_khi_c)}°C; tắt khi ≤ ${vn(g.tat_khi_c)}°C hoặc ẩm chuồng ≥ ${g.am_85_90 ? 90 : (g.tat_khi_am || 85)}%${g.tat_dau_gian_c != null ? ` hoặc khí đầu giàn ≤ ${vn(g.tat_dau_gian_c)}°C` : ''} — không chạy theo đồng hồ${g.nghi_phut != null ? ` (mô hình ~1 phút bật / ${g.nghi_phut} phút nghỉ${g.dao_dong_c != null ? `, khí vào dao động ~${vn(g.dao_dong_c)}°C` : ''}${g.bat_khi_kho ? ', giàn khô chậm' : ''})` : ''}${g.am_85_90 ? ' · ẩm 85–90%' : ''}`;
  if (g.bat_khi_kho) return `Bơm giàn bật ngắn: bật 1 phút khi mặt giàn đã khô (mô hình ~${g.nghi_phut} phút — nhìn mặt giàn phía trên khô thì bật)${g.am_85_90 ? ' · ẩm 85–90%' : ''}`;
  return `Bơm giàn chạy: 1 phút / nghỉ ${g.nghi_phut} phút${g.dao_dong_c != null ? ` (khí vào dao động ~${vn(g.dao_dong_c)}°C)` : ''}${g.am_85_90 ? ' · ẩm 85–90%' : ''}`;
}
/* kết quả cửa vách của một cách chạy: cửa lật lấy của lõi / lượt kiểm; ống tròn đổi lưu lượng ra số ống (14.113) */
function cuaKQ(P, h) {
  if (!P || P.fam === 'tunnel') return null;
  if (!(CTX && CTX.ong)) return P.cua || null;
  let Q = (P.T1 && P.T2 != null) ? planQ(Object.assign({}, P, { T1: null, T2: null }), h) : Math.max(planQ(P, h), 1);
  /* sức chứa ống mở hết ở áp ném gió, tính thẳng từ số ống (không qua số cửa tương đương đã làm tròn trong lõi) */
  const o = CTX.ong, k = 13717 * Math.sqrt(h.Pthrow / 24.9), capQ = o.n == null ? Infinity : k * (h.leak + (o.n - (o.n % 2)) * o.a1);
  /* phần gió vượt sức chứa ống đi qua giàn hé (bơm tắt) CHỈ KHI đầu giàn vẫn ≥ mục tiêu −2°C (luật đầu giàn, như lõi) — áp cho mọi nhánh (soát 27.5 v2–v3) */
  const quaGianDuoc = Qp => CTX.d != null && C.feel(CTX.To, Math.max(0, Qp / (h.A * 3600)), CTX.d) - C.target(CTX.d, CTX.RHo) >= -2;
  const r = ongMo(h, Q, o);
  /* dùng hết ống trước, phần còn lại qua giàn (không lấy phần chia của lõi — lõi chia theo số cửa tương đương đã làm tròn) */
  /* có gió qua giàn: mô hình / bước chỉnh mở giàn, giàn đang hé sẵn, hoặc ống thiếu thật (trừ khi giữ nguyên mà giàn đóng) */
  /* 28.2: lượt kiểm đã quyết không hé giàn (đầu giàn lạnh, giữ như đang chạy) → không mở giàn ở đây */
  if (P.khongHeGian) return r.canh_bao === 'thieu_ong' ? Object.assign(r, { khong_gian: true, dau_gian_lanh: true }) : r;
  const coGian = (!P.keep && P.quaGian) || P.gianHe || (r.canh_bao === 'thieu_ong' && !P.keep);
  if (Q > capQ && coGian) {
    if (quaGianDuoc(Q - capQ)) return Object.assign(ongMo(h, capQ, o), { qua_gian: true, thieu_goc: r.canh_bao === 'thieu_ong', can: r.can });
    /* đầu giàn sẽ lạnh, nhưng quạt chạy liên tục mà đóng giàn thì áp vượt ngưỡng quạt 37 Pa (luật 11) → quạt yếu, dưới sàn khí:
       sàn chất lượng khí ưu tiên trước nhiệt (luật ưu tiên) → giữ giàn hé, cảnh báo đầu giàn lạnh. Hẹn giờ: đóng giàn, bù bằng thời gian bật. */
    if (!(P.T1 && P.T2 != null) && r.ap_pa > 37) return Object.assign(ongMo(h, capQ, o), { qua_gian: true, thieu_goc: r.canh_bao === 'thieu_ong', can: r.can, gian_lanh_canh_bao: true });
    return Object.assign(r, r.canh_bao === 'thieu_ong' ? { khong_gian: true, dau_gian_lanh: true } : { dau_gian_lanh: true });
  }
  /* giữ nguyên, giàn đóng, thiếu nhẹ: chỉ báo thiếu ống / áp cao */
  if (P.keep && r.canh_bao === 'thieu_ong') return Object.assign(r, { khong_gian: true });
  return r;
}
function ongTxt(c, P) {
  if (P && P.fam === 'tunnel') return 'Bịt kín hết ống';
  if (P && P.cuaMo != null && !c) return `${P.cuaMo} ống đang mở (hai bên)`;
  if (!c) return '—';
  if (c.canh_bao === 'chuong_qua_ho') return 'Chuồng quá hở — bịt kín chỗ hở trước, gió đang vào qua khe rò';
  const gd = c.gia_dinh_so_ong ? ' · chưa có tổng số ống (tab Hồ sơ)' : '';
  if (c.thieu_goc) return `Mở hết ${c.so_ong_mo} ống (ống thiếu: cả lượng gió cần ~${c.can} ống) · phần gió còn lại qua giàn hé (bơm tắt) hoặc lắp thêm ống · ~${c.ap_pa} Pa${c.gian_lanh_canh_bao ? ' · ⚠ đầu giàn lạnh dưới mục tiêu −2°C — giữ giàn hé vì đóng thì quạt không đủ gió (sàn khí ưu tiên); lắp thêm ống' : ''}${gd}`;
  if (c.khong_gian) return `Mở hết ${c.so_ong_mo} ống · ⚠ ống thiếu: lúc quạt chạy áp ~${c.ap_pa} Pa, quạt yếu đi — lắp thêm ống (cần ~${c.can})${c.dau_gian_lanh ? '; không hé giàn vì khí ngoài vào đầu giàn sẽ lạnh dưới mục tiêu −2°C' : ''}${gd}`;
  if (c.canh_bao === 'thieu_ong') return `Mở hết ${c.so_ong_mo} ống · ⚠ còn thiếu: cần ~${c.can} ống (${c.can / 2} mỗi bên) → hé giàn lấy gió (bơm tắt) hoặc lắp thêm ống · ~${c.ap_pa} Pa${gd}`;
  const bit = c.bit != null ? (c.bit % 2 === 0 ? `bịt ${c.bit / 2} ống mỗi bên · ` : `bịt ${c.bit} ống · `) : '';
  return `Mở ${c.moi_ben} ống mỗi bên (tổng ${c.so_ong_mo}${c.tong != null ? '/' + c.tong : ''}) · ${bit}~${c.ap_pa} Pa${c.qua_gian ? ' · phần gió còn lại qua giàn hé (bơm tắt)' : ''}${gd}`;
}
function cuaTxt(c, P) {
  if (CTX && CTX.ong) return ongTxt(c, P);
  if (P && P.fam === 'tunnel') return 'Đóng hết cửa vách';
  if (P && P.cuaMo != null && !c) return `${P.cuaMo} cửa mở`;
  if (!c) return '—';
  if (c.canh_bao === 'chuong_qua_ho') return 'Chuồng quá hở — bịt kín trước';
  if (c.canh_bao === 'khong_co_cua') return 'Chuồng không có cửa vách — gió vào qua khe rò / giàn';
  const mx = +prof().inl_max || 7.5, gd = c.gia_dinh_so_cua ? ' · số cửa giả định theo thiết kế' : '';
  if (c.canh_bao === 'thieu_cua') {
    /* 28.2: câu theo cách chạy — hé giàn (đầu giàn đạt / phải giữ vì sàn khí) hay vượt ít (≤ 5%, chấp nhận áp cao hơn một chút) */
    const apV = CTX && CTX.h && mx > 0 ? CTX.h.Pthrow * Math.pow(c.khe_cm / mx, 2) : null;
    const duoi = P && P.gianLanhCB ? ' → giữ giàn hé lấy gió (bơm tắt) · ⚠ đầu giàn lạnh dưới mục tiêu −2°C; lắp thêm cửa vách'
      : P && P.quaGian ? ' → mở thêm gió qua giàn (bơm tắt)'
      : P && P.khongHeGian ? ` → không hé giàn (đầu giàn sẽ lạnh)${apV != null ? ` — quạt chạy ~${vn(apV, 0)} Pa > 37, gió thực ít hơn` : ''}; lắp thêm cửa vách`
      : apV != null && apV <= 37.5 ? ` → vừa quá sức chứa cửa vách: quạt chạy ở ~${vn(apV, 0)} Pa (≤ 37 Pa)` : ` → mở thêm gió qua giàn (bơm tắt) hoặc lắp thêm cửa${apV != null ? ` — đóng giàn thì ~${vn(apV, 0)} Pa > 37, quạt yếu đi` : ''}`;
    return `Mở hết ${c.tong_cua}/${c.tong_cua} cửa · kéo tời tối đa ${vn(mx)} cm · ⚠ chưa đủ diện tích cửa (cần khe ~${vn(c.khe_cm)} cm)${duoi}${gd}`;
  }
  return `Chốt đóng ${c.chot_dong}/${c.tong_cua} cửa · mở ${c.so_cua_mo} cửa · kéo tời khe ${vn(c.khe_cm)} cm${c.pct_mo!=null?` (~${c.pct_mo}% hành trình)`:''} · ${c.pct_qua_cua}% gió qua cửa, ~${vn(c.ap_pa, 0)} Pa${gd}`;
}
function rows(S, N, rec) {
  const k = rec || {};
  const famTxt = P => P.fam === 'tunnel' ? (P.phun ? 'Tunnel + phun sương ngoài' : P.gian ? 'Tunnel + giàn mát' : 'Tunnel') : (P.fam === 'toi_thieu' && P.suoi ? 'Sưởi + thông gió tối thiểu' : FAM[P.fam]);
  const suoiTxt = P => !P.suoi ? 'Tắt' : (P === N && N.fromModel && k.suoi_kw > 0 ? (blank(prof().kw) ? `Bật · cần ~${vn(k.suoi_kw)} kW (chưa có thông số máy)` : `Bật ~${vn(k.suoi_kw)}/${vn(+prof().kw, 0)} kW${k.muc && k.muc.thieu_suoi ? ' (hết công suất)' : ''}`) : 'Bật');
  /* so theo khóa (không theo chữ): Hz lệch ≤ 2, T1 lệch ≤ 15 giây coi như giống */
  /* 14.113: giàn hé lấy gió (bơm tắt) ở cửa vách — đang chạy theo ghi bước 3; nên chạy chỉ khi luật mở gió qua giàn (quaGian) hoặc giữ nguyên */
  const heGian = P => { if (P === S) return !!(S && S.gianHe);
    /* ống: theo kết quả ống (đầu giàn lạnh → đóng giàn; giữ nguyên → như đang chạy; còn lại → chỉ khi phần gió vượt ống đi qua giàn) */
    if (CTX && CTX.ong && P.fam !== 'tunnel') { const c = cuaKQ(P, CTX.h) || {}; if (c.dau_gian_lanh) return false; return P.keep ? !!(S && S.gianHe) : !!c.qua_gian; }
    return P.keep ? !!(S && S.gianHe) : !!P.quaGian; };
  const giTxt = P => P.fam !== 'tunnel' && heGian(P) ? 'Hé giàn lấy gió (bơm tắt)' : (P === N && S && S.gianHe && P.fam !== 'tunnel' ? 'Đóng giàn (bơm tắt)' : gianTxt(P));
  const same = {
    che_do: (a, b) => nhom(a.fam) === nhom(b.fam) && !!a.gian === !!b.gian && !!a.phun === !!b.phun,
    quat: (a, b) => a.n === b.n && Math.abs((a.hz || 50) - (b.hz || 50)) <= 2 && (!!a.T1 === !!b.T1) && (!a.T1 || (Math.abs(a.T1 - b.T1) <= 15 && Math.abs((a.T2 || 0) - (b.T2 || 0)) <= 15)),
    /* giàn liên tục ≠ giàn hẹn giờ; hai hẹn giờ lệch > 10 phút nghỉ là đổi (soát 14.102 v1 C1) */
    /* D1 (soát 14.109 v2): đang chạy bơm theo đồng hồ (trạng thái không có ngưỡng) mà bảng ghi bật / tắt theo nhiệt → là một việc chỉnh */
    gian: (a, b) => (b.fam === 'tunnel' || heGian(a) === heGian(b)) && !!a.gian === !!b.gian && !!a.phun === !!b.phun && kieuGian(a) === kieuGian(b) && (kieuGian(a) !== 'hg' || (a.gianInfo.theo_nhiet ? ((b.gianInfo.theo_nhiet || b.gianInfo.bat_khi_c != null) && !b.gianInfo.chinhNguong) : (Math.abs((a.gianInfo.nghi_phut || 0) - (b.gianInfo.nghi_phut || 0)) <= 10 && !(b.gianInfo.bat_khi_c != null && a.gianInfo.bat_khi_c == null)))),
    suoi: (a, b) => !!a.suoi === !!b.suoi,
    cua: (a, b) => { if (b.fam === 'tunnel') return !a.cuaMo; if (a.cuaMo == null) return true;
      /* ống: lệch ≤ 10% (ít nhất 4 ống) coi như giống — đếm ống trên chuồng dài khó chính xác */
      if (CTX && CTX.ong) { const c = cuaKQ(b, CTX.h); return !c || c.so_ong_mo == null || Math.abs(a.cuaMo - c.so_ong_mo) <= Math.max(4, 0.1 * c.so_ong_mo); }
      if (!b.cua || !b.cua.so_cua_mo) return true; return a.cuaMo === b.cua.so_cua_mo; }
  };
  return [['che_do', 'Chế độ', famTxt], ['quat', 'Quạt', quatTxt], ['gian', 'Giàn / phun', giTxt], ['suoi', 'Sưởi', suoiTxt], ['cua', CTX && CTX.ong ? 'Ống gió vách' : 'Cửa vách', P => P !== N && P.fam !== 'tunnel' && P.cuaMo == null ? 'chưa ghi' : cuaTxt(P === N ? cuaKQ(N, CTX.h) : null, P)]]
    .map(([key, name, f]) => ({ key, name, dang: S ? f(S) : null, nen: f(N), doi: S ? !same[key](S, N) : false }));
}

/* Ràng buộc cứng cho một cách chạy P (hồ sơ kỹ thuật 14.53 luật 3, 6, 7, 8; 14.68 điểm 2).
   X = bối cảnh: h, d, To, RHo, meas, floorQ (sàn khí), side (phía mức đo). Trả danh sách vi phạm (rỗng = đạt). */
function hardCheck(P, X) {
  const { h, d, To, RHo, meas, floorQ, side } = X, bad = [];
  const Q = planQ(P, h);
  if (Q < floorQ * 0.98) bad.push('san');
  if ((P.fam === 'tunnel' || P.fam === 'chuyen_tiep') && !(P.n >= 1)) bad.push('khong_quat');
  /* D5 (25/12): hẹn giờ bật ngắn hơn bật tối thiểu (45 s) không được giữ — trại làm theo bản cũ 40 s phải được chuyển (soát 14.109 v1) */
  if (P.fam !== 'tunnel' && P.T1 && P.T2 != null && P.T1 < C.ON_MIN - 0.5) bad.push('hen_gio_bat_ngan');
  if (P.gian || P.phun) {
    if (To < 28) bad.push('gian_ngoai_28');
    /* ẩm chưa đo (ước tính): không khuyên BẬT giàn khi ước tính > 80% (14.99, quy ước); giàn đang chạy thì không tắt theo số ước tính
       (ước tính lấy từ mô hình có giàn — tắt theo nó gây bật / tắt luân phiên; soát 14.99 v2 C1) → nhắc đo khô–ướt */
    if (meas.rhUoc) { if (meas.rh > 80 && X.S && !S0cool(X)) bad.push('gian_am_uoc_80'); }
    /* ẩm đo > 85% (luật 7 sửa 14.102, anh duyệt 25/12): giàn chỉ được chạy hẹn giờ đã tính theo ẩm đo (gianDo: 85–90% khi mát hơn ≥ 1°C, > 90% không giàn) */
    else if (meas.rh > 85 && !(P.gian && !P.phun && P.gianInfo && P.gianInfo.doAm && Math.abs(planQ(P, X.h) / P.gianInfo.qDo - 1) < 0.02)) bad.push('gian_am_85');
    if (d < 25 && !P.phun) { const k = khongGian(P, X); if (k.t <= C.target(d, k.rh) + 2.8) bad.push('gian_ga_nho'); }
    if (P.phun && !h.fog.co) bad.push('khong_co_phun');
    if (P.fam !== 'tunnel') bad.push('gian_khong_tunnel');
    if (side < 0) bad.push('gian_khi_lanh');
  }
  if (P.suoi && (P.fam === 'tunnel' || P.gian || P.phun)) bad.push('suoi_khi_lam_mat');
  if (P.fam === 'tunnel') {
    /* luật 6 đầu giàn; gà nóng / trong vùng mà hai đầu không cùng đạt → chonQuatLuat6 cân lại (14.96) */
    const g = dauGian(P, X);
    if (g.lech != null && g.lech < -2) bad.push('dau_gian_lanh');
  }
  if (d < 10 && P.fam === 'tunnel' && side <= 0 && !(X.recFam === 'tunnel')) bad.push('ga_con_tunnel');
  return bad;
}
const okPlan = (P, X) => hardCheck(P, X).length === 0;
/* Luật giàn gà < 25 ngày (khí > mục tiêu + 2,8°C) xét trên khí KHÔNG có giàn, như lõi (soát 14.109 v3, anh duyệt sửa 25/12):
   giàn đang chạy (tunnel, không phun) → nhiệt / ẩm đo + phần giàn làm mát theo mô hình (cách đang chạy → cách P không giàn); không giàn → số đo như cũ. */
function khongGian(P, X) {
  const { h, d, To, RHo, meas } = X, S = X.S;
  if (!S || S.fam !== 'tunnel' || !S.gian || S.phun || meas.t == null) return { t: meas.t, rh: meas.rh };
  const a = C.gianTheoPhi(h, d, To, RHo, planQ(S, h), phiGian(S) ?? 1), b = C.gianTheoPhi(h, d, To, RHo, planQ(P, h), 0);
  return { t: meas.t + (b.Ti - a.Ti), rh: Math.max(1, Math.min(100, (meas.rh ?? a.Ri) + (b.Ri - a.Ri))) };
}
/* nhiệt đầu giàn: số đo nếu có; không chạy giàn/phun thì chính là nhiệt ngoài; chạy giàn mà chưa đo thì theo mô hình (bỏ qua khi mô hình lệch quá xa).
   Trả cảm nhận đầu giàn − mục tiêu và nguồn số (đo / ước tính) */
function dauGian(P, X) {
  const { h, d, To, RHo, meas } = X, v = planQ(P, h) / (h.A * 3600);
  const cool = P.gian || P.phun, modelTp = X.rec.khi && X.rec.khi.dau_gian != null ? X.rec.khi.dau_gian : To;
  /* số đo đầu giàn chỉ dùng cho cách chạy cùng trạng thái làm mát lúc đo (soát 14.96 v1 N1) */
  const dung = meas.dau_gian != null && !!cool === S0cool(X);
  /* giàn (không phun) chưa đo đầu giàn: tính bằng lõi cho đúng lưu lượng và φ của cách chạy này — khí vào qua giàn chỉ phụ thuộc thời tiết ngoài
     và giàn, không phụ thuộc chỗ mô hình chuồng lệch số đo (soát 14.104 v1: trước lấy khí ngoài khi mô hình không giàn → đầu giàn ấm sai chiều) */
  if (!dung && P.gian && !P.phun && h.pad.area > 0) {
    const r = C.gianTheoPhi(h, d, To, RHo, planQ(P, h), phiGian(P) ?? 1);
    return { lech: r.gin, do: false, Tp: r.Tp, v: r.v };
  }
  const Tp = dung ? meas.dau_gian : (cool ? (X.skipDauGian ? null : modelTp) : To);
  if (Tp == null) return { lech: null, do: false };
  return { lech: C.feel(Tp, v, d) - C.target(d, cool ? Math.max(RHo, 80) : RHo), do: dung, Tp, v };
}
const sameRun = (P, Q) => ['fam', 'n', 'hz', 'T1', 'T2'].every(k => (P[k] ?? null) === (Q[k] ?? null)) && !!P.gian === !!Q.gian && !!P.phun === !!Q.phun && !!P.suoi === !!Q.suoi;
/* Luật 6 hai đầu (14.96, quy ước anh duyệt 24/12): gà nóng / trong vùng, có tunnel trong cuộc (đang chạy hoặc bảng).
   Ứng viên: A = cách đạt đủ luật 6 (như trước, vd về chuyển tiếp) và các số quạt tunnel chỉ vướng điều kiện đầu giàn (đủ sàn khí / CO₂).
   Mỗi cách tính phần vượt ở đầu giàn (dưới MT−2) và ở vị trí đánh giá (ngoài −1…vùng trên, dự báo đã ghép số đo — quy ước);
   chọn phần vượt lớn nhất nhỏ nhất; bằng nhau (±0,05°C) thì giữ A. Chỉ đổi khỏi A khi cách thắng là cách bị luật 6 đầu giàn chặn.
   Không ghép được số đo (lệch quá xa) → trả khongNeo để dùng luật giữ đơn giản. */
function chonQuatLuat6(R, X, A, S, qMin, lvIdx) {
  const h = X.h, d = X.d;
  const base = A.fam === 'tunnel' ? A : S && S.fam === 'tunnel' ? S : null; if (!base) return null;
  const goc = boGianTraiLuat(base, X);
  if (X.skipDauGian) return { khongNeo: true };
  const nn = neo(R), up = C.upperBand(d);
  if (S && !nn) return { khongNeo: true };
  const danhGia = P => {
    const g = P.fam === 'tunnel' ? dauGian(P, X) : { lech: null }, b = duBao(R, P, nn); if (!b) return null;
    const vg = g.lech == null ? 0 : Math.max(0, -2 - g.lech), f = b.cn - b.mt, vq = Math.max(0, f - up, -1 - f);
    return { P, g, f, xau: Math.max(vg, vq) };
  };
  const eA = danhGia(A); if (!eA) return { khongNeo: true };
  const ds = [];
  for (let n = 1; n <= h.fans.n; n++) {
    let P = Object.assign({}, goc, { n, keep: false, fromModel: false, l6: false });
    /* giàn hẹn giờ theo ẩm đo tính cho số quạt gốc → tính lại cho số quạt này (soát 14.102 v1 gợi ý) */
    if (P.gian && P.gianInfo && P.gianInfo.doAm) P = boGianTraiLuat(P, X);
    /* trần gió có ích UGA theo tuổi (luật gió): không chọn số quạt cho gió mặt cắt vượt trần (trừ 1 quạt) */
    const vP = planQ(P, h) / (h.A * 3600);
    if (!trongTran(P, h, d) && !(S && S.fam === 'tunnel' && n <= S.n)) continue;
    if (planQ(P, h) >= (qMin || 0) * 0.999 && hardCheck(P, X).every(k => k === 'dau_gian_lanh')) { const e = danhGia(P); if (e) ds.push(e); }
  }
  /* cách cửa vách đạt đủ luật 6 với nhiều quạt hơn A (tới sức chứa cửa vách) — soát 14.96 v2: không chỉ so với cửa vách cùng lưu lượng */
  const cv = [];
  for (let n = Math.max(1, A.fam === 'chuyen_tiep' ? A.n + 1 : 1); n <= h.fans.n; n++) {
    const P = { fam: 'chuyen_tiep', n, hz: 50, T1: null, T2: null, gian: false, phun: false, suoi: false, keep: false, fromModel: false };
    if (planQ(P, h) > h.inletCapQ * 1.05) break;
    if (planQ(P, h) >= (qMin || 0) * 0.999 && okPlan(P, X)) { const e = danhGia(P); if (e) cv.push(e); }
  }
  const l6 = e => !!(e && e.g && e.g.lech != null && e.g.lech < -2);
  const gan = e => (S && sameRun(e.P, S) ? -1 : Math.abs(e.P.n - (goc.n || 1)));
  /* gà nóng: không bớt gió dưới lưu lượng đang chạy (14.96 điểm 1+2, anh duyệt: "không bớt quạt khi gà đang nóng");
     cửa vách cùng lưu lượng (về chuyển tiếp như luật 6) vẫn được */
  const qS0 = S ? planQ(S, h) : 0, duGio = e => !(X.side > 0 && S) || planQ(e.P, h) >= qS0 * 0.999;
  const uu = (a, b) => (a.xau - b.xau > 0.05 ? 1 : b.xau - a.xau > 0.05 ? -1 : (l6(a) - l6(b)) || (a.P.fam === 'tunnel') - (b.P.fam === 'tunnel') || gan(a) - gan(b));
  const all = [...ds, ...cv].filter(duGio).sort(uu);
  const xauA = duGio(eA) ? eA.xau : Infinity;
  R.l6dbg = { A: [A.fam, A.n, +eA.xau.toFixed(2), duGio(eA)], ds: ds.map(e => [e.P.n, +e.xau.toFixed(2), e.g.lech != null ? +e.g.lech.toFixed(1) : null, +e.f.toFixed(1)]), cv: cv.map(e => [e.P.n, +e.xau.toFixed(2)]) };
  /* 🟠/🔴 nóng đã ghép số đo: so mọi cách với A (soát 14.96 v3 N1, đơn điệu theo tuổi); còn lại chỉ cân khi luật 6 đầu giàn là chỗ vướng */
  const best = all[0], nongRo = X.side > 0 && lvIdx >= 2;
  if (!(all.some(l6) || l6(eA)) && duGio(eA)) return null;
  if (best && (xauA - best.xau > 0.05) && (nongRo || l6(best) || !duGio(eA))) return { P: best.P, g: best.P.fam === 'tunnel' ? best.g : { lech: null }, f: best.f, A, eA, cuaVach: best.P.fam !== 'tunnel', canhBao: l6(best) };
  /* gà nóng mà mọi cách đều bớt gió → giữ tunnel đang chạy, cảnh báo đầu giàn */
  if (!duGio(eA) && S && S.fam === 'tunnel') { const g = dauGian(goc.n === S.n ? goc : S, X); return { P: boGianTraiLuat(S, X), g, f: null, A, eA, canhBao: g.lech != null && g.lech < -2 }; }
  return null;
}
/* số đo đầu giàn lấy lúc đang chạy giàn/phun hay không (để biết số đo dùng được cho cách chạy có/không giàn) */
const S0cool = X => !!(X.S && (X.S.gian || X.S.phun));
/* φ trung bình của giàn trong cách chạy P (hẹn giờ theo φ hoặc phút nghỉ; liên tục / không giàn → undefined để lõi coi như cũ) */
function phiGian(P) {
  if (!P || !P.gian || P.phun || !P.gianInfo || P.gianInfo.kieu !== 'gian_hen_gio') return undefined;
  if (P.gianInfo.phi != null) return P.gianInfo.phi;
  /* bơm theo nhiệt của trại: φ thực chưa biết → φ của bộ điều nhiệt đặt đúng ngưỡng (lõi phiTheoNhiet; soát 14.109 v3 Chặn: trước mô phỏng như liên tục) */
  if (P.gianInfo.theo_nhiet) return CTX && CTX.d ? C.phiTheoNhiet(CTX.h, CTX.d, CTX.To, CTX.RHo, planQ(P, CTX.h)) : undefined;
  return CTX ? C.phiTuNghi(CTX.h, planQ(P, CTX.h), CTX.To, CTX.RHo, P.gianInfo.nghi_phut) : undefined;
}
/* bối cảnh lượt tính đang chạy (chuồng, thời tiết) cho phiGian — đặt ở đầu compute */
let CTX = null;
/* D1 (soát 14.109 v1–v2): lệch nhiệt đo − mô hình của cách đang chạy (tunnel), kẹp ±3°C như các chỗ neo khác.
   bT ở đầu quạt (đo đầu quạt, không có thì giữa chuồng); bG ở đầu giàn chỉ khi có đo đầu giàn (khí đầu giàn không theo lệch đầu quạt). */
function lechNhiet(X) {
  const { h, d, To, RHo, meas } = X, S = X.S;
  /* trại đang bơm theo nhiệt: φ thực chưa biết (mô phỏng như liên tục) → lệch đo − mô hình là do chu kỳ bơm, không neo (tránh ngưỡng trôi dần) */
  if (!S || S.fam !== 'tunnel' || !meas || (S.gian && S.gianInfo && S.gianInfo.theo_nhiet)) return null;
  const r0 = C.gianTheoPhi(h, d, To, RHo, planQ(S, h), S.gian && !S.phun ? (phiGian(S) ?? 1) : 0), k = x => Math.max(-3, Math.min(3, x));
  const bT = meas.dau_quat != null ? k(meas.dau_quat - r0.Tf) : meas.t != null ? k(meas.t - r0.Ti) : null;
  return bT == null ? null : { bT, bG: meas.dau_gian != null ? k(meas.dau_gian - r0.Tp) : null, r0 };
}
function neoNguong(l, ln) {
  if (!l || l.bat_khi_c == null || !ln) return l;
  const r1 = (x, b) => x == null ? x : Math.round((x + b) * 10) / 10;
  const tat = Math.ceil((l.tat_khi_c + ln.bT) * 10 - 1e-9) / 10;   // giữ nguyên dải bật − tắt của lõi (soát 14.109 v3 gợi ý)
  return Object.assign({}, l, { bat_khi_c: Math.round((tat + (l.bat_khi_c - l.tat_khi_c)) * 10) / 10, tat_khi_c: tat,
    tat_dau_gian_c: ln.bG == null ? l.tat_dau_gian_c : r1(l.tat_dau_gian_c, ln.bG), neo_nhiet: Math.round(ln.bT * 10) / 10 });
}
/* Mọi cách chạy có giàn bật / tắt trong bảng (kể cả giữ cách đang chạy theo đồng hồ, bảng mô hình) đều ghi ngưỡng bơm theo nhiệt, neo số đo (soát 14.109 v2) */
function nguongGian(P, X) {
  if (!P || P.fam !== 'tunnel' || !P.gian || P.phun || !P.gianInfo || P.gianInfo.kieu !== 'gian_hen_gio' || P.gianInfo.neo_nhiet != null) return P;
  let g = P.gianInfo;
  if (g.bat_khi_c == null) { const l = C.gianTheoPhi(X.h, X.d, X.To, X.RHo, planQ(P, X.h), phiGian(P) ?? 1).lich; if (!l || l.bat_khi_c == null) return P;
    g = Object.assign({}, g, { bat_khi_c: l.bat_khi_c, tat_khi_c: l.tat_khi_c, tat_khi_am: g.am_85_90 ? 90 : l.tat_khi_am, tat_dau_gian_c: l.tat_dau_gian_c },
      g.nghi_phut == null ? { nghi_phut: l.nghi_phut, dao_dong_c: l.dao_dong_c, bat_khi_kho: l.bat_khi_kho } : {}); }
  const ln = lechNhiet(X); if (ln) g = neoNguong(g, ln);
  return Object.assign({}, P, { gianInfo: g });
}
/* Giàn hẹn giờ theo ẩm đo (luật 7 sửa, 14.102, anh duyệt 25/12). Neo ẩm mô hình vào số đo (lệch = đo − mô hình của cách đang chạy; giàn đang chạy coi là liên tục — quy ước),
   thử φ từ φ nhỏ nhất (bật 1 phút, nghỉ tới khi khô) tới 1: A = cách tốt nhất giữ ≤ 85% (kể cả tắt giàn), B = hẹn giờ với ẩm 85–90%.
   Chọn B khi mát hơn A ≥ 1°C ở đầu quạt (quy ước); > 90% không giàn. Đầu giàn vẫn giữ luật 6. Trả { phi, info } (phi 0 = tắt giàn). */
function gianDo(P, X) {
  const { h, d, To, RHo, meas } = X;
  if (P.fam !== 'tunnel' || !(h.pad.area > 0) || meas.rhUoc || meas.rh == null) return null;
  const Q = planQ(P, h), up = C.upperBand(d), S = X.S;
  const QS = S && S.fam === 'tunnel' ? planQ(S, h) : (X.rec.Q || Q);
  /* giàn đang chạy: theo phút nghỉ ghi ở trạng thái (trống = liên tục) — soát 14.102 v1 N3 */
  const phiS = S ? (S.gian && !S.phun ? (phiGian(S) ?? 1) : 0) : (X.rec.gian && X.rec.gian.kieu !== 'phun_suong' ? (X.rec.gian.phi || 1) : 0);
  const r0 = C.gianTheoPhi(h, d, To, RHo, QS, phiS), bias = meas.rh - r0.Ri;
  /* ngưỡng bật / tắt bơm neo vào nhiệt đo (soát 14.109 v1 Chặn); chưa ghi trạng thái thì neo theo mô hình của bảng */
  const ln = lechNhiet(X) || (!S && (meas.dau_quat != null || meas.t != null) ? { bT: Math.max(-3, Math.min(3, meas.dau_quat != null ? meas.dau_quat - r0.Tf : meas.t - r0.Ti)), bG: meas.dau_gian != null ? Math.max(-3, Math.min(3, meas.dau_gian - r0.Tp)) : null } : null);
  const ev = phi => { const r = C.gianTheoPhi(h, d, To, RHo, Q, phi), Rf = Math.min(100, r.Rf + bias);
    return { phi, r, am: Math.max(Math.min(100, r.Ri + bias), Rf), g: C.feel(r.Tf, r.v, d) - C.target(d, Rf) }; };
  const pm = C.gianTheoPhi(h, d, To, RHo, Q, 0).phi_min, ds = [ev(0), ev(Math.min(1, pm))];
  for (let k = Math.ceil(pm * 20 + 1e-9); k <= 20; k++) ds.push(ev(k / 20));
  const key = e => Math.max(e.g, up), xep = (a, b) => key(a) - key(b) || a.phi - b.phi;
  const A = ds.filter(e => e.r.gin >= -2 && (e.phi === 0 || e.am <= 85)).sort(xep)[0];
  const B = ds.filter(e => e.r.gin >= -2 && e.phi > 0 && e.phi < 0.999 && e.am > 85 && e.am <= 90).sort(xep)[0];
  const best = B && (!A || key(A) - key(B) >= 1 - 1e-9) ? Object.assign({}, B, { band: true }) : A;
  if (!best || best.phi === 0) return { phi: 0 };
  return { phi: best.phi, info: Object.assign({}, neoNguong(best.r.lich, ln), { doAm: true, qDo: Q, am: best.am, am_85_90: !!best.band }, best.band && best.r.lich && best.r.lich.bat_khi_c != null ? { tat_khi_am: 90 } : {}) };
}
/* Bỏ giàn / phun trái luật khỏi một cách chạy; giàn chỉ vướng ẩm đo > 85% thì chuyển hẹn giờ theo ẩm đo thay vì tắt (14.102) */
function boGianTraiLuat(P, X) {
  const b = hardCheck(P, X).filter(k => k.startsWith('gian_') || k === 'khong_co_phun'); if (!b.length) return P;
  if (b.every(k => k === 'gian_am_85') && P.gian && !P.phun) { const g = gianDo(P, X); if (g && g.phi > 0) return Object.assign({}, P, { gianInfo: g.info }); }
  return Object.assign({}, P, { gian: false, phun: false, gianInfo: null });
}

/* Hẹn giờ theo luật 8 sửa (14.84; D5 25/12: bật 45 s = C.ON_MIN), nghỉ theo nhu cầu, chu kỳ 5–10 phút — dùng chung hàm của lõi.
   Trả phần thay đổi cho cách chạy: 1 quạt hẹn giờ, hoặc quạt chạy liên tục khi nhu cầu ≥ 1 quạt. */
function timerFor(Q, h, down) {
  /* down = bước làm ấm: không được cấp nhiều gió hơn Q (hẹn giờ làm tròn lên → lấy Q × 0,99; biến tần lấy Hz làm tròn xuống) */
  const t = C.henGio(h, down ? Q * 0.99 : Q);
  if (t) return { n: 1, hz: t.hz, T1: t.T1, T2: t.T2 };
  const qv = h.qv, zmin = Math.min(50, Math.ceil(h.fmin - 1e-9));
  /* làm ấm, nhu cầu gần 1 quạt ở tần số hẹn giờ (nghỉ < bật tối thiểu nên lõi coi là chạy liên tục): giữ hẹn giờ nghỉ = bật tối thiểu để không vượt Q */
  const qz = h.fans.vfd ? C.fanVach(h, zmin) : qv;
  if (down && Q < qz && Q >= qz * 0.85) return { n: 1, hz: h.fans.vfd ? zmin : 50, T1: 300 - C.ON_MIN, T2: C.ON_MIN };
  if (h.fans.vfd && Q < qv) {
    const hz = Math.max(zmin, Math[down ? 'floor' : 'ceil'](C.hzFor(h, Q, 1, true)));
    if (hz < 50) return { n: 1, hz, T1: null, T2: null };
  }
  const n = Math.min(h.fans.n, Math.max(1, Math[down ? 'floor' : 'ceil'](Q / qv - 1e-9)));
  if (h.fans.vfd) { const hz = Math.max(zmin, Math[down ? 'floor' : 'ceil'](C.hzFor(h, Q, n, true))); if (hz < 50) return { n, hz, T1: null, T2: null }; }
  return { n, hz: 50, T1: null, T2: null };
}
/* Tunnel → chuyển tiếp qua cửa vách với lưu lượng không lớn hơn đang chạy: đủ 1 quạt thì chạy liên tục, chưa đủ thì hẹn giờ (luật 8).
   Dùng chung cho bước làm ấm (stepPlan) và sửa mâu thuẫn "tunnel + sưởi" khi gà không nóng (27.6, anh duyệt 28/12) */
function veCuaVach(base, h) {
  const Qt = planQ(base, h), nn = Math.floor(Qt / h.qv);
  return Object.assign({ fam: 'chuyen_tiep', gian: false, phun: false }, nn >= 1 ? { hz: 50, n: nn, T1: null, T2: null } : timerFor(Qt, h, true));
}
/* 27.7 soát v1 Chặn: "thời tiết cần sưởi" xét ở ĐÚNG lưu lượng của cách chạy P (không phải lưu lượng mô hình — nguyên tắc "sưởi tính trên cùng lưu lượng"):
   mô phỏng P không sưởi, khí chuồng dưới mục tiêu thì cần sưởi (quy ước: không chừa biên — sưởi có bộ điều nhiệt, để bật thì tự nghỉ khi đủ ấm;
   tắt nhầm lúc trời lạnh thì gà con lạnh nhanh). Cửa vách / tối thiểu: không có gió dọc chuồng → cảm nhận = khí.
   Không tính được → coi như cần sưởi (an toàn cho gà con); chuồng ghi máy sưởi 0 kW → không. */
function canSuoi(P, X) {
  if (P.fam === 'tunnel' || X.h.heater.kw === 0) return false;
  try { const s = C.simulate(X.h, X.d, X.To, X.RHo, { mode: P.fam, so_quat: P.n, hz: P.hz || 50, T1: P.T1, T2: P.T2, suoi: false });
    return !(s && s.t != null) || s.t < C.target(X.d, s.rh); } catch (e) { return true; }
}
/* 28.2 (anh duyệt 28/12): sức chứa cửa gió vách ở áp ném gió (cửa lật: lõi; ống: tính thẳng từ số ống như cuaKQ); P = áp khác (vd 37 Pa, luật 11) */
function sucChuaVach(h, P) {
  const f = P ? Math.sqrt(Math.max(P, h.Pthrow) / h.Pthrow) : 1;
  if (CTX && CTX.ong) { const o = CTX.ong; if (o.n == null) return Infinity; return f * 13717 * Math.sqrt(h.Pthrow / 24.9) * (h.leak + (o.n - (o.n % 2)) * o.a1); }
  return f * h.inletCapQ;
}
/* 14.119 (anh duyệt 1/1/2027, 14.118): trần thông gió thải ẩm = max(2 × sàn, 2 m³/h/kg) (trước: 2 × sàn, quy ước không nguồn — Aviagen: ẩm > 60%
   thì tăng thông gió tối thiểu, không ghi trần; 2 m³/h/kg: tài liệu Tất Thắng / De Heus ở 10°C, anh chọn làm trần) */
const tranAm = X => Math.max(2 * X.floorQ, 2 * X.h.N * C.bird(X.d).m);
/* luật đầu giàn cho phần gió vượt cửa vách đi qua giàn hé (bơm tắt): cảm nhận đầu giàn ≥ mục tiêu −2°C (như lõi và cuaKQ của chuồng ống) */
const quaGianOk = (X, Qp) => C.feel(X.To, Math.max(0, Qp / (X.h.A * 3600)), X.d) - C.target(X.d, X.RHo) >= -2;
/* Hẹn giờ đúng luật 8 sửa: bật ≥ C.ON_MIN (45 s từ D5 25/12), chu kỳ 5–10 phút (cho lệch làm tròn 2 s) */
const timerOk = P => P.T1 >= C.ON_MIN && P.T1 + P.T2 >= 298 && P.T1 + P.T2 <= 602;
/* Đưa cách chạy về đúng luật 8 sửa và lên tối thiểu sàn khí (luật 3), giữ nguyên sưởi.
   Ngoài gió tunnel; dưới sàn → hẹn giờ 1 quạt theo đúng nhu cầu sàn, không đủ thì thêm quạt chạy liên tục. */
function ensureFloor(P, X) {
  const { h, floorQ } = X, Q = Object.assign({}, P);
  if (Q.fam !== 'tunnel' && Q.T1 && Q.T2 != null && !timerOk(Q)) Object.assign(Q, timerFor(planQ(Q, h), h));
  if (planQ(Q, h) >= floorQ * 0.98) return Q;
  if (Q.fam === 'tunnel') { let k = Math.max(Q.n || 1, 1); while (k < h.fans.n && C.tunQ(h, k, Q.hz || 50) < floorQ * 0.98) k++; Q.n = k; return Q; }
  const t = timerFor(floorQ, h);
  Object.assign(Q, t, t.T1 == null && (Q.n > 1 || t.n > 1) ? { fam: 'chuyen_tiep' } : {});
  return Q;
}
/* Bước chỉnh 1 nấc từ cách đang chạy theo phía mức đo (dir +1 = mát hơn, −1 = ấm hơn).
   Mỗi ứng viên được đưa về luật 8 + sàn khí, rồi phải đạt mọi ràng buộc cứng và thật sự đi đúng phía.
   Bước làm mát luôn tắt sưởi (luật 8); bước làm ấm không thêm làm mát. opt.noTunnel / opt.keepHeat dùng khi tăng gió vì khí. */
function stepPlan(S, dir, X, opt) {
  opt = opt || {};
  const { h, d, To } = X, cands = []; let capHit = false;
  const base = ensureFloor(S, X), qBase = planQ(base, h);
  const timer = base.fam !== 'tunnel' && base.T1 && base.T2 != null;
  const heatHot = dir > 0 && !opt.keepHeat;
  /* bước làm mát luôn tắt sưởi; bước làm ấm luôn tắt giàn / phun */
  /* giàn hẹn giờ theo ẩm đo phải tính lại cho lưu lượng của từng ứng viên (soát 14.102 v2 C1) */
  const add = (why, ch) => { let P = ensureFloor(Object.assign({}, base, heatHot ? { suoi: false } : {}, dir < 0 ? { gian: false, phun: false } : {}, ch), X);
    if (P.gian && !P.phun && P.fam === 'tunnel' && !X.meas.rhUoc && X.meas.rh > 85 && !ch.gianInfo) P = boGianTraiLuat(Object.assign({}, P, { gianInfo: null }), X);
    cands.push({ why, P, allowCold: !!ch.allowCold }); };
  if (dir > 0) {
    if (base.suoi && !opt.keepHeat) add('tắt sưởi', {});
    /* 1 nấc hẹn giờ = tăng gió ~30% (tối thiểu thêm 10% công suất 1 quạt) */
    if (timer) { const t = timerFor(Math.max(qBase * 1.3, qBase + 0.1 * h.qv), h); add(t.T1 == null ? 'quạt chạy liên tục' : 'tăng thời gian bật / rút thời gian nghỉ', t); }
    if (!timer && base.n === 0) add('bật 1 quạt hẹn giờ', timerFor(Math.max(X.floorQ, 0.3 * h.qv), h));
    if (!timer && base.hz < 50 && base.n > 0) {
      /* tunnel có biến tần: chỉ tăng Hz tới mức còn trong trần gió có ích (B5, soát 14.104 v1) */
      let hz = Math.min(50, base.hz + 10);
      if (base.fam === 'tunnel') while (hz > base.hz && !trongTran(Object.assign({}, base, { hz }), h, d)) hz--;
      if (hz > base.hz) add('tăng Hz', { hz }); else if (base.fam === 'tunnel') capHit = true;
    }
    if (base.fam !== 'tunnel' && !timer && base.n >= 1 && base.n < h.fans.n && planQ(Object.assign({}, base, { n: base.n + 1, hz: 50 }), h) <= h.inletCapQ * 1.05) add('thêm 1 quạt', { n: base.n + 1, fam: 'chuyen_tiep' });
    if (base.fam !== 'tunnel' && !timer && base.n >= 1 && base.n < h.fans.n) {
      /* cửa vách hết sức chứa → mở thêm gió qua giàn (bơm tắt) tới khi đầu giàn chạm MT−2 (14.75) */
      const extra = (planQ(Object.assign({}, base, { n: base.n + 1, hz: 50 }), h) - h.inletCapQ) / (h.A * 3600);
      if (C.feel(To, Math.max(0, extra), d) - C.target(d, X.RHo) >= -2) add('thêm 1 quạt, mở thêm gió qua giàn (bơm tắt)', { n: base.n + 1, fam: 'chuyen_tiep', quaGian: true });
    }
    if (base.fam !== 'tunnel' && !opt.noTunnel) { let nt = Math.max(1, base.n); while (nt > 1 && !trongTran({ fam: 'tunnel', n: nt, hz: 50 }, h, d)) nt--; add('chuyển tunnel', { fam: 'tunnel', T1: null, T2: null, suoi: false, n: nt, hz: 50 }); }
    if (base.fam === 'tunnel' && base.n < h.fans.n) { if (trongTran(Object.assign({}, base, { n: base.n + 1 }), h, d)) add('thêm 1 quạt', { n: base.n + 1 }); else capHit = true; }
    /* giàn đang hẹn giờ, ẩm cho phép → chạy giàn liên tục (soát 14.102 v2 C2); ẩm đo > 85% thì lịch hẹn giờ đã là tối đa theo luật 7 sửa */
    /* giàn đang hẹn giờ → tăng giàn (soát 14.102 v3): ẩm đo → gianDo chọn φ theo ẩm sẽ đạt (liên tục chỉ khi ≤ 85%, 85–90% chỉ rút nghỉ);
       ẩm ước tính > 80% → không tăng giàn, nhắc đo khô–ướt (quy ước 14.99); ẩm ước tính ≤ 80% → liên tục */
    if (base.fam === 'tunnel' && kieuGian(base) === 'hg') {
      const phi0 = phiGian(base) ?? 0;
      /* trại bơm theo nhiệt: đổi ngưỡng là một việc chỉnh (soát chữ 27/12) */
      if (!X.meas.rhUoc) { const g = gianDo(base, X); if (g && g.phi > phi0 + 0.01) add(g.phi >= 0.999 ? 'chạy giàn liên tục' : 'tăng giàn: hạ ngưỡng bật bơm (bơm chạy nhiều hơn)', { gianInfo: g.phi >= 0.999 ? g.info : Object.assign({}, g.info, { chinhNguong: true }) }); }
      else if (!(X.meas.rh > 80)) add('chạy giàn liên tục', { gianInfo: C.gianTheoPhi(h, d, To, X.RHo, planQ(base, h), 1).lich });
    }
    if (base.fam === 'tunnel' && !base.gian && !base.phun) { if (d < 10 && h.fog.co) add('bật phun sương ngoài', { phun: true }); else { const ch = { gian: true }; if (!X.meas.rhUoc && X.meas.rh > 85) { const g = gianDo(Object.assign({}, base, ch), X); if (g && g.phi > 0) add(`bật giàn hẹn giờ (ẩm đo ${vn(X.meas.rh, 0)}% do ẩm ngoài cao)`, Object.assign(ch, { gianInfo: g.info })); } else add('bật bơm giàn', ch); } }
    /* đã ở trần gió mà bật giàn ngay số quạt này làm đầu giàn quá lạnh (luật 6) → bật giàn, bớt quạt tới khi đầu giàn đạt (như lõi: gió trước hay giàn trước theo cách mát hơn) — B5 14.104 */
    if (capHit && base.fam === 'tunnel' && !base.gian && !base.phun && !(d < 10 && h.fog.co) && base.n > 1) for (let k = base.n - 1; k >= 1; k--) add(`bật bơm giàn, giảm còn ${k} quạt (đầu giàn không quá lạnh)`, { gian: true, n: k });
  } else {
    { const nn = namAmGian(base, X); if (nn) return { P: nn.P, why: [].concat(nn.why), capHit, max: !!nn.max }; }
    /* gà lạnh vì giàn chạy nhiều mà tắt hẳn giàn thì đầu quạt vượt vùng trên (trưa nóng) → nấc nhỏ hơn: giảm giàn (được qua luật "không giàn khi lạnh") */
    { const gg = giamGian(base, X); if (gg) { const r0 = C.gianTheoPhi(h, d, To, X.RHo, planQ(base, h), 0);
      { const ac = r0.gfan > C.upperBand(d); add('giảm giàn: bơm bật / tắt theo nhiệt (tắt hẳn thì quá nóng)', Object.assign({ gian: true, phun: false, gianInfo: gg.gianInfo, allowCold: ac }, ac ? { giamGianLanh: true } : {})); } } }
    if (base.gian || base.phun) add('tắt giàn / phun', { gian: false, phun: false });
    if (base.fam === 'tunnel' && h.fans.vfd && base.hz > 30) add('giảm Hz', { hz: Math.max(30, base.hz - 10) });
    if (!timer && base.n > 1) add('bớt 1 quạt', { n: base.n - 1 });
    if (base.fam === 'tunnel') add('về chuyển tiếp qua cửa vách', veCuaVach(base, h));
    if (!timer && base.n === 1 && base.fam !== 'tunnel') add('chạy hẹn giờ', timerFor(0.75 * planQ(base, h), h, true));
    if (timer) { const t = timerFor(Math.max(X.floorQ, qBase / 1.3), h, true); if (t.T1 != null) add('giảm thời gian bật / kéo dài thời gian nghỉ', t); }
    if (!opt.noHeat && !base.suoi && base.fam !== 'tunnel' && !base.gian && !base.phun) add('bật sưởi', { suoi: true, fam: 'toi_thieu' });
  }
  const coolerThan = (P, B) => planQ(P, h) > planQ(B, h) * 1.001 || (B.suoi && !P.suoi) || ((P.gian || P.phun) && !(B.gian || B.phun)) || (P.fam === 'tunnel' && B.fam !== 'tunnel') || (kieuGian(B) === 'hg' && kieuGian(P) === 'lt') || (kieuGian(B) === 'hg' && kieuGian(P) === 'hg' && (phiGian(P) ?? 0) > (phiGian(B) ?? 0) + 0.01);
  const warmerThan = (P, B) => planQ(P, h) < planQ(B, h) * 0.999 || (P.suoi && !B.suoi) || ((B.gian || B.phun) && !(P.gian || P.phun)) || (B.fam === 'tunnel' && P.fam !== 'tunnel') || (B.gian && P.gian && !B.phun && !P.phun && (phiGian(P) ?? 1) < (phiGian(B) ?? 1) - 0.01);
  for (const c of cands) {
    const right = dir > 0 ? coolerThan(c.P, base) && !(c.P.suoi && !base.suoi) : warmerThan(c.P, base) && !((c.P.gian || c.P.phun) && !(base.gian || base.phun)) && planQ(c.P, h) <= Math.max(qBase, X.floorQ) * 1.001;
    if (right && (okPlan(c.P, X) || (c.allowCold && hardCheck(c.P, X).every(k => k === 'gian_khi_lanh')))) return { P: c.P, why: [c.why], capHit };
  }
  /* không có nấc nào đạt: ít nhất đưa về sàn khí + luật 8 (và tắt sưởi nếu đang nóng) */
  const fb = ensureFloor(Object.assign({}, base, heatHot ? { suoi: false } : {}), X);
  const changed = planQ(fb, h) !== planQ(S, h) || fb.suoi !== S.suoi || fb.T1 !== S.T1;
  return { P: fb, why: [changed ? (dir > 0 ? 'đưa về sàn khí / luật 8, tắt sưởi' : 'đưa về sàn khí / luật 8') : (dir > 0 ? (capHit ? `gió đã ở trần có ích theo tuổi (~${vn(tranGio(h, d), 2)} m/s) — thêm quạt không mát thêm` : 'làm mát đã chạy tối đa') : 'đã ở mức gió sàn — kiểm sưởi, gió lùa, chuồng hở')], max: !changed, capHit };
}
/* Dự báo neo số đo cho cách P so với cách đang chạy S (tunnel): nhiệt / ẩm đầu quạt đo + chênh mô hình (P − S), cảm nhận − mục tiêu ở đầu quạt;
   đầu giàn theo mô hình (như dauGian). Trả { lech, gin } hoặc null (soát giàn gà con v1, 25/12) */
function duBaoNeoGian(P, X) {
  const { h, d, To, RHo, meas } = X, S = X.S;
  if (!S || S.fam !== 'tunnel' || P.fam !== 'tunnel' || meas.t == null) return null;
  const rS = C.gianTheoPhi(h, d, To, RHo, planQ(S, h), S.gian && !S.phun ? (phiGian(S) ?? 1) : 0), rP = C.gianTheoPhi(h, d, To, RHo, planQ(P, h), P.gian && !P.phun ? (phiGian(P) ?? 1) : 0);
  const Tf = (meas.dau_quat ?? (meas.t + rS.Tf - rS.Ti)) + rP.Tf - rS.Tf, Rf = Math.max(1, Math.min(100, (meas.rh_dau_quat ?? meas.rh ?? rS.Rf) + rP.Rf - rS.Rf));
  const dR = (meas.rh ?? rS.Ri) - rS.Ri;
  return { lech: C.feel(Tf, rP.v, d) - C.target(d, Rf), gin: rP.gin, am: Math.min(100, Math.max(Rf, rP.Ri + dR)) };
}
/* Câu giới hạn khi giữ giàn (soát giàn gà con v3): gà < 10 ngày có thể lắp phun sương ngoài; gà lớn hơn chỉnh mịn bằng số đoạn giàn ướt (hồ sơ 14.20) */
const gioiHanGianTxt = d => `Giữ giàn — giới hạn thiết bị: giàn chạy ngắn nhất vẫn làm gà lạnh, tắt thì nóng hơn. Đối chiếu ngưỡng bộ điều khiển với bảng (đang đặt thấp hơn thì nâng lên); ${d < 10 ? 'lắp phun sương ngoài trước giàn (làm mát mịn hơn) để chỉnh được nhỏ hơn' : 'chỉnh mịn bằng khóa bớt đoạn giàn ướt'}. Không bật sưởi khi giàn đang chạy.`;
/* Nấc làm ấm khi gà lạnh mà đang chạy tunnel + giàn, ngoài ≥ 28°C (soát giàn gà con v1): so "giảm giàn" (φ nhỏ hơn, ngưỡng bơm cao hơn),
   "bớt 1 quạt, giữ giàn", "tắt giàn" bằng phần lệch lớn nhất của dự báo neo số đo (dưới −1, trên vùng trên, đầu giàn dưới MT − 2);
   chênh ≤ 0,05°C thì lấy theo thứ tự đó (thay đổi nhỏ trước). Trả { P, why } hoặc null. */
function namAmGian(base, X) {
  if (!base || base.fam !== 'tunnel' || !base.gian || base.phun || X.To < 28 || !X.S || X.S.fam !== 'tunnel') return null;
  const up = C.upperBand(X.d), diem = P => { const b = duBaoNeoGian(P, X); return b ? Math.max(0, b.lech - up, -1 - b.lech, -2 - b.gin) : null; };
  const ds = [], phi0 = phiGian(base) ?? 1, Q = planQ(base, X.h), pm = C.gianTheoPhi(X.h, X.d, X.To, X.RHo, Q, 0).phi_min;
  /* giảm giàn: φ trên lưới 0,05 từ φ nhỏ nhất tới dưới φ đang chạy; lấy φ có dự báo tốt nhất */
  let tot = null;
  for (let k = Math.ceil(pm * 20 - 1e-9); k / 20 < phi0 - 0.01; k++) { const phi = Math.max(pm, k / 20), l = C.gianTheoPhi(X.h, X.d, X.To, X.RHo, Q, phi).lich;
    if (!l || l.kieu !== 'gian_hen_gio') continue;
    /* ẩm dự báo neo số đo ≤ 85% → đánh dấu đã tính theo ẩm đo (như gianDo) để qua luật ẩm đo của hardCheck */
    const P0 = Object.assign({}, base, { gianInfo: Object.assign({}, l, { phi, chinhNguong: true }) }), b0 = duBaoNeoGian(P0, X);
    const P = b0 && !X.meas.rhUoc && b0.am <= 85 ? Object.assign({}, P0, { gianInfo: Object.assign({}, P0.gianInfo, { doAm: true, qDo: Q, am: b0.am }) }) : P0, x = diem(P);
    if (x != null && (!tot || x < tot.x - 1e-9)) tot = { P, x }; }
  if (tot) ds.push({ P: tot.P, x: tot.x, why: 'giảm giàn: bơm bật / tắt theo nhiệt ở ngưỡng cao hơn' });
  if (base.n > 1) { const P = ensureFloor(Object.assign({}, base, { n: base.n - 1 }), X); if (P.n === base.n - 1) { const x = diem(P); if (x != null) ds.push({ P, x, why: 'bớt 1 quạt, giữ giàn' }); } }
  { const P = Object.assign({}, base, { gian: false, phun: false, gianInfo: null }), x = diem(P); if (x != null) ds.push({ P, x, why: 'tắt giàn / phun' }); }
  const hop = ds.filter(c => hardCheck(c.P, X).every(k => k === 'gian_khi_lanh' && c.P.gian));
  /* so với giữ cách đang chạy (soát giàn gà con v2): không nấc nào tốt hơn hiện tại quá 0,05°C → giữ, báo giới hạn thiết bị (tránh bật / tắt giàn qua lại) */
  const xNay = diem(base);
  /* chỉ giữ khi cách đang chạy không vướng luật nào khác ngoài "không giàn khi lạnh" (soát giàn gà con v3: vd luật gà nhỏ thì phải tắt) */
  if (xNay != null && hardCheck(base, X).every(k => k === 'gian_khi_lanh') && (!hop.length || Math.min(...hop.map(c => c.x)) >= xNay - 0.05))
    return { P: Object.assign({}, base, { giamGianLanh: true, gioiHanGian: true }), why: [gioiHanGianTxt(X.d)], max: true };
  if (!hop.length) return null;
  const xMin = Math.min(...hop.map(c => c.x)), c = hop.find(c => c.x <= xMin + 0.05);
  return { P: c.P.gian ? Object.assign({}, c.P, { giamGianLanh: true }) : c.P, why: c.why };
}
/* Giảm giàn thay vì tắt hẳn (anh duyệt sửa 25/12, lỗi gà con giữa trưa nóng): giàn đang chạy nhiều hơn mức bộ điều nhiệt cần
   (liên tục, hoặc φ lớn hơn) → bơm bật / tắt theo nhiệt ở φ của bộ điều nhiệt đặt đúng (lõi phiTheoNhiet: chặn ẩm 85% và đầu giàn ≥ MT − 2).
   Trả cách chạy mới hoặc null khi không giảm được. */
function giamGian(P, X) {
  if (!P || P.fam !== 'tunnel' || !P.gian || P.phun || X.To < 28) return null;
  const Q = planQ(P, X.h), phi0 = phiGian(P) ?? 1;
  /* có ẩm đo: φ theo ẩm đo (gianDo — neo ẩm, chặn 85 / 90% và đầu giàn), để qua được luật ẩm đo của hardCheck */
  if (!X.meas.rhUoc && X.meas.rh != null) { const g = gianDo(Object.assign({}, P, { gianInfo: null }), X);
    if (g && g.phi > 0 && g.phi < Math.min(0.999, phi0 - 0.01) && g.info) return Object.assign({}, P, { gianInfo: Object.assign({}, g.info, { phi: g.phi }) }); }
  const phi = C.phiTheoNhiet(X.h, X.d, X.To, X.RHo, Q);
  if (!(phi < phi0 - 0.01) || phi >= 0.999) return null;
  const l = C.gianTheoPhi(X.h, X.d, X.To, X.RHo, Q, phi).lich; if (!l || l.kieu !== 'gian_hen_gio') return null;
  return Object.assign({}, P, { gianInfo: Object.assign({}, l, { phi }) });
}
/* Sửa một cách chạy cho hết vi phạm ràng buộc cứng, theo phía của mức đo; không được thì dùng cách của mô hình nếu nó đạt ràng buộc */
function repair(P, X, M) {
  const bad0 = hardCheck(P, X);
  let Q = ensureFloor(Object.assign({}, P, X.side > 0 ? { suoi: false } : {}, !X.h.fog.co ? { phun: false } : {}), X);
  const bad = hardCheck(Q, X), why = [];
  if (bad0.includes('san') && planQ(Q, X.h) > planQ(P, X.h)) why.push('đưa lên sàn khí (luật 3)');
  if (bad.some(b => b.startsWith('gian') || b === 'khong_co_phun')) { const Q2 = boGianTraiLuat(Q, X);
    if (Q2.gian) { Q = Q2; why.push(`chuyển bơm giàn bật / tắt theo ẩm chuồng (đang đo ${vn(X.meas.rh, 0)}%, luật 7 sửa)`); } else { Q.gian = false; Q.phun = false; Q.gianInfo = null; why.push('tắt giàn / phun (luật 7)'); } }
  if (bad.includes('suoi_khi_lam_mat')) {
    /* 27.6 (anh duyệt 28/12): "làm mát" theo nhu cầu gà, không theo nút chế độ. Gà không nóng, đang tunnel (không giàn / phun) + sưởi,
       cách chạy về cửa vách cùng lưu lượng mà không sưởi thì khí dưới mục tiêu (canSuoi) → cái sai là tunnel: về cửa vách cùng lưu lượng, GIỮ sưởi (tắt sưởi lúc trời lạnh làm gà con lạnh nhanh).
       Gà nóng, có giàn / phun, hoặc thời tiết không cần sưởi → tắt sưởi như cũ. */
    const Qv = X.side <= 0 && Q.fam === 'tunnel' && !P.gian && !P.phun && !Q.gian && !Q.phun ? Object.assign({}, Q, veCuaVach(Q, X.h)) : null;
    if (Qv && canSuoi(Qv, X)) { Q = Qv; why.push('gà không nóng — bỏ tunnel, về cửa vách cùng lượng gió, giữ sưởi (luật 8: sưởi không chạy cùng làm mát)'); }
    else { Q.suoi = false; why.push('tắt sưởi khi làm mát (luật 8)'); }
  }

  Q = ensureFloor(Q, X);
  /* tunnel + giàn chỉ vướng luật 6 đầu giàn (gà không lạnh): so "giữ giàn, bớt quạt" (k = n−1…1) với "tắt giàn, giữ số quạt" bằng phần vượt lớn nhất
     hai đầu theo lõi (đầu giàn dưới MT−2, đầu quạt trên vùng trên — gianTheoPhi), chọn cách nhỏ nhất; bằng nhau giữ cách gần cách đang chạy hơn.
     Số đo lệch dự báo lớn: chỉ bớt 1 quạt mỗi lượt (soát 14.104 v2, v3) */
  const bQ = hardCheck(Q, X);
  if (X.side >= 0 && Q.fam === 'tunnel' && Q.gian && !Q.phun && Q.n >= 1 && bQ.length && bQ.every(k => k === 'dau_gian_lanh')) {
    const up = C.upperBand(X.d), xau = P => { const r = C.gianTheoPhi(X.h, X.d, X.To, X.RHo, planQ(P, X.h), P.gian ? (phiGian(P) ?? 1) : 0); return Math.max(0, -2 - r.gin, r.gfan - up); };
    const ds = [], kMin = X.skipDauGian ? Q.n - 1 : 1;
    const tat = Object.assign({}, Q, { gian: false, phun: false, gianInfo: null });
    if (okPlan(tat, X)) ds.push({ P: tat, x: xau(tat), lo: 0, why: 'tắt giàn / phun (luật 6 đầu giàn)' });
    const gg = giamGian(Q, X); if (gg && okPlan(gg, X)) ds.push({ P: gg, x: xau(gg), lo: 0, why: 'bơm giàn bật / tắt theo nhiệt thay vì chạy liên tục (đầu giàn không quá lạnh — luật 6)' });
    for (let k = Q.n - 1; k >= kMin; k--) {
      let P = ensureFloor(Object.assign({}, Q, { n: k }), X); if (P.n !== k) break;
      if (P.gianInfo && P.gianInfo.doAm) P = boGianTraiLuat(Object.assign({}, P, { gianInfo: null }), X);
      if (P.gian && okPlan(P, X)) ds.push({ P, x: xau(P), lo: Q.n - k, why: `giữ giàn, bớt còn ${k} quạt (đầu giàn không quá lạnh — luật 6)` });
    }
    ds.sort((a, b) => (a.x - b.x > 0.05 ? 1 : b.x - a.x > 0.05 ? -1 : a.lo - b.lo));
    if (ds.length) return { P: ds[0].P, why: why.concat(ds[0].why) };
  }
  for (let i = 0; i < 8 && !okPlan(Q, X); i++) {
    const b = hardCheck(Q, X), dir = (b.includes('dau_gian_lanh') || b.includes('ga_con_tunnel')) ? -1 : +1;
    const s1 = stepPlan(Q, dir, X, { noTunnel: X.side <= 0, keepHeat: X.side < 0, noHeat: X.side > 0 }); if (s1.max) break; Q = s1.P; why.push(...s1.why);
  }
  if (okPlan(Q, X)) return { P: Q, why: why.length ? why : ['đưa về luật 8 / sàn khí'] };
  /* cách của mô hình chỉ dùng khi đạt ràng buộc và không ngược phía số đo (đo nóng → không sưởi) */
  if (okPlan(M, X) && !(X.side > 0 && M.suoi)) return { P: Object.assign({}, M, { fromModel: true }), why: ['theo cách chạy của mô hình'] };
  return { P: Q, why: why.concat('chưa đạt hết ràng buộc — kiểm lại thiết bị') };
}

/* B1 (14.102, anh duyệt 25/12): cách chạy cấp đủ lưu lượng qG cho khí độc — khí trước nhiệt, luật 6 / gà lạnh / sức chứa cửa vách nhường.
   Thứ tự: hẹn giờ dài hơn → liên tục → thêm quạt qua cửa vách → vượt sức chứa cửa thì chuyển tiếp (gió dư qua rèm tunnel, bơm tắt).
   Đang tunnel mà không lạnh: thêm quạt tunnel; tunnel làm đầu giàn quá lạnh (luật 6) thì chuyển tiếp để cửa vách trộn gió lạnh.
   Không giàn / phun khi lạnh. o.cold: hướng chỉnh lạnh / gà lạnh; o.heat: bật sưởi (cách không tunnel). */
function khiPlan(B, X, qG, o) {
  const h = X.h; let P = Object.assign({}, B, { keep: false, fromModel: false, l6: false });
  if ((P.gian || P.phun) && o.cold) P = Object.assign(P, { gian: false, phun: false, gianInfo: null }); else P = boGianTraiLuat(P, X);
  if (planQ(P, h) >= qG * 0.999) return { P, max: false };
  if (P.fam === 'tunnel' && !o.cold) {
    let n = Math.max(1, P.n || 1), hz = P.hz || 50;
    while (h.fans.vfd && hz < 50 && C.tunQ(h, n, hz) < qG * 0.999) hz = Math.min(50, hz + 1);
    while (n < h.fans.n && C.tunQ(h, n, hz) < qG * 0.999) n++;
    const Pt = Object.assign({}, P, { n, hz, T1: null, T2: null, suoi: false });
    if (!hardCheck(Pt, X).includes('dau_gian_lanh')) return { P: Pt, max: C.tunQ(h, n, hz) < qG * 0.999 };
  }
  const t = timerFor(qG, h);
  const fam = t.T1 == null && (t.n > 1 || P.fam !== 'toi_thieu') ? 'chuyen_tiep' : 'toi_thieu';
  P = Object.assign(P, t, { fam, gian: false, phun: false, gianInfo: null, suoi: !!o.heat });
  if (planQ(P, h) >= qG * 0.999) return { P, max: false };
  /* hết quạt qua cửa vách: tunnel đủ quạt cho nhiều gió hơn (áp thấp hơn) — chỉ khi không phải gà con (gà < 10 ngày không tunnel) */
  const Pt = Object.assign({}, P, { fam: 'tunnel', n: h.fans.n, hz: 50, T1: null, T2: null, suoi: false });
  if (X.d >= 10 && planQ(Pt, h) > planQ(P, h)) return { P: Pt, max: planQ(Pt, h) < qG * 0.999 };
  return { P, max: true };
}
/* Sưởi khi tăng gió cho khí (K3, quy ước): neo vào số đo, không dùng U / tổn thất mô hình (úm một phần chuồng làm mô hình lệch xa).
   Cần thêm = sưởi phần gió tươi thêm từ nhiệt ngoài lên nhiệt đang đo + (đang lạnh) phần thiếu tới mục tiêu − 0,5 (như lõi).
   Đang sưởi lúc đo: không biết máy còn dư bao nhiêu → chỉ chắc "thiếu" khi phần cần thêm vượt cả công suất máy (lõi coi kW là công suất cấp). */
function suoiKhi(P, R, X) {
  const h = X.h, m = R.meas; if (P.fam === 'tunnel' || m.t == null) return null;
  const qN = planQ(P, h), qS = R.S ? planQ(R.S, h) : qN, G = 0.335 * qN + h.U * h.Aenv;
  const need = Math.max(0, 0.335 * (qN - qS) * (m.t - X.To)) + Math.max(0, G * (R.mt - 0.5 - m.t)), kw = h.heater.kw;
  if (kw == null) return { need, kw: null, thieuC: null };
  const thieuW = Math.max(0, need - kw * 1000);
  return { need, kw, thieuC: thieuW / G, conDu: !!(R.S && R.S.suoi) && need > 0 && thieuW === 0 };
}

/* ---------- Mức theo khí đo được (luật 12) ---------- */
function gasLevel(co2, nh3) {
  let lv = 0; const notes = [];
  if (co2 != null) {
    if (co2 >= 3500) { lv = Math.max(lv, 3); notes.push(`🔴 CO₂ ${vn(co2, 0)} ppm ≥ 3.500 — tăng thông gió ngay.`); }
    else if (co2 >= 3000) { lv = Math.max(lv, 2); notes.push(`🟠 CO₂ ${vn(co2, 0)} ppm ≥ 3.000 — tăng thông gió.`); }
    else if (co2 >= 2500) { lv = Math.max(lv, 1); notes.push(`👁 CO₂ ${vn(co2, 0)} ppm: còn dưới 3.000 (đạt chuẩn Cobb) — theo dõi, đo cuối pha quạt nghỉ là đỉnh.`); }
  }
  if (nh3 != null) {
    if (nh3 >= 20) { lv = Math.max(lv, 3); notes.push(`🔴 NH₃ ${vn(nh3, 0)} ppm ≥ 20${nh3 > 25 ? ' — giảm tăng trọng' : ''}.`); }
    else if (nh3 >= 10) { lv = Math.max(lv, 2); notes.push(`🟠 NH₃ ${vn(nh3, 0)} ppm ≥ 10.`); }
  }
  return { lv, notes };
}

/* ---------- Tính ---------- */
let before = null, lastRes = null, tuChoiPhut = null, xacNhanTun = null;
/* dải hợp lý của số đo tay (quy ước 14.112): ngoài dải là gõ nhầm (mất dấu phẩy "28,5" → 285, dấu chấm nghìn "1.250" → 1,25) — báo, không tính */
const DAI_DO = { oT: ['Bước 2: nhiệt ngoài', '°C', -10, 50], oR: ['Bước 2: ẩm ngoài', '%', 1, 100], mT: ['Bước 4: nhiệt giữa chuồng', '°C', 5, 50], mR: ['Bước 4: ẩm giữa chuồng', '%', 1, 100],
  mTw: ['Bước 4: nhiệt kế ướt', '°C', 0, 50], mTp: ['Bước 4: nhiệt đầu giàn', '°C', 5, 50], mTf: ['Bước 4: nhiệt đầu quạt', '°C', 5, 50], mRf: ['Bước 4: ẩm đầu quạt', '%', 1, 100],
  mV1: ['Bước 4: gió trái', ' m/s', 0, 10], mV2: ['Bước 4: gió giữa', ' m/s', 0, 10], mV3: ['Bước 4: gió phải', ' m/s', 0, 10], mKhe: ['Bước 4: gió khe cửa vách', ' m/s', 0, 20],
  mCO2: ['Bước 4: CO₂', ' ppm', 300, 10000], mNH3: ['Bước 4: NH₃', ' ppm', 0, 100] };
function ngoaiDai(ids) {
  for (const id of ids) { const r = DAI_DO[id], raw = $(id) ? String($(id).value ?? '').trim() : ''; if (!r || raw === '') continue;
    if (!SO_DUNG.test(raw)) return `${r[0]}: "${raw}" không phải số viết đúng (ví dụ 28,5). Kiểm lại số.`;
    const x = num(id);
    if (x < r[2] || x > r[3]) return `${r[0]}: gõ "${raw}" → đọc được ${soVn(x)}${r[1]} — ngoài dải hợp lý ${soVn(r[2])}–${soVn(r[3])}${r[1]}. Kiểm lại số: dấu thập phân dùng phẩy hoặc chấm (28,5), không dùng dấu phân cách nghìn (CO₂ viết 1250).`; }
  return null;
}
async function calc() {
  /* chụp chuồng lúc bấm: sau await không đọc lại chuồng đang mở (CLAUDE.md) */
  const id0 = actId, p = prof(), h = C.house(toCore(p));
  { const loi = loiHoSo(p); if (loi) { await say(loi); return; } }
  { const loi = loiOSo([['age', 'Bước 1: ngày tuổi', true]]); if (loi) { await say(loi); return; } }
  const age = num('age');
  if (age == null || age < 1 || age > 56) { await say('Nhập ngày tuổi 1–56 (bước 1).'); return; }
  const d = Math.round(age); refreshCtx();
  const oT = num('oT'), oR = num('oR');
  if (oT == null && oR != null) { await say('Bước 2: có ẩm ngoài thì nhập cả nhiệt ngoài, hoặc để trống cả hai để dùng Open-Meteo.'); return; }
  { const loi = ngoaiDai(['oT', 'oR']); if (loi) { await say(loi); return; } }
  let To, RHo, src;
  if (oT != null && oR != null) { To = oT; RHo = oR; src = 'kestrel'; }
  else if (oT != null) {
    /* chỉ có nhiệt kế ngoài (14.99): ẩm ngoài theo GPS nếu có; mất mạng → kiểu trời (ước tính thô, quy ước 55 / 75 / 95%) */
    To = oT;
    /* giữ ẩm tuyệt đối của Open-Meteo, tính lại ẩm tương đối ở nhiệt kế (soát 14.99 v1 N5) */
    if (wx) { RHo = Math.max(1, Math.min(100, C.RHof(oT, C.AH(wx.t, wx.rh)))); src = 'nhiet_tay'; }
    else { const k = segVal('segAmNgoai'); if (!k) { await say('Bước 2: chưa có ẩm ngoài — bấm "Lấy thời tiết GPS", nhập ẩm, hoặc chọn kiểu trời (khô hanh / bình thường / nồm ẩm).'); return; }
      RHo = { kho: 55, tb: 75, nom: 95 }[k]; src = 'nhiet_tay_am_thu'; }
  } else if (wx) { To = wx.t; RHo = wx.rh; src = 'open_meteo'; } else { await say('Chưa có số thời tiết ngoài — bấm "Lấy thời tiết GPS" hoặc nhập nhiệt và ẩm ngoài bằng Kestrel.'); return; }
  if (RHo < 1 || RHo > 100) { await say('Ẩm ngoài phải trong 1–100%.'); return; }
  /* số GPS quá 3 giờ (quy ước) không dùng — luật "luôn lấy thời tiết thực" */
  if ((src === 'open_meteo' || src === 'nhiet_tay') && wx && wx.at && Date.now() - wx.at > 3 * 3600e3) { await say(`Số thời tiết GPS đã cũ (lấy lúc ${hhmm(wx.at)}) — bấm "Lấy thời tiết GPS" lại, hoặc nhập số ngoài trời.`); return; }
  /* 14.124: 24 giờ tới chụp cùng lúc với số ngoài (sau await không đọc lại); quá 3 giờ không dùng */
  const wxGio0 = wx && wx.gio && wx.at && Date.now() - wx.at <= 3 * 3600e3 ? { gio: wx.gio, at: wx.at, luc: Date.now() } : null;
  const isQuick = quick();
  let st = null;
  if (!isQuick) { const s = getState(p); if (s && s.err) { await say(s.err); return; } st = s; }

  /* 14.99 việc 1: nhiệt giữa chuồng bắt buộc; ẩm: máy đo → nhiệt kế khô–ướt → ước tính (trong compute) */
  const mT = num('mT'), mR0 = num('mR'), mTw = num('mTw');
  if (mT == null) { await say('Cần đo nhiệt giữa chuồng (tầm lưng gà) — đây là số bắt buộc.'); return; }
  { const tv = !isQuick && st && st.mode === 'tunnel', mv = !isQuick && st && st.mode !== 'tunnel';
    const loi = ngoaiDai(['mT', 'mR', 'mTw', 'mNH3', 'mCO2'].concat(tv ? ['mTp', 'mTf', 'mRf', 'mV1', 'mV2', 'mV3'] : [], mv ? ['mKhe'] : []));
    if (loi) { await say(loi); return; } }
  let mR = null, rhNguon = 'uoc_tinh';
  if (mR0 != null) { if (mR0 < 1 || mR0 > 100) { await say('Ẩm giữa chuồng phải trong 1–100%.'); return; } mR = mR0; rhNguon = 'do'; }
  else if (mTw != null) { const r = C.amTuKhoUot(mT, mTw); if (r == null) { await say('Nhiệt kế ướt phải thấp hơn hoặc bằng nhiệt giữa chuồng (nhiệt kế khô) — kiểm lại vải ướt và chỗ đặt.'); return; }
    if (r < 5) { await say('Ẩm tính từ khô–ướt dưới 5% — kiểm lại: vải có ướt đều, nước sạch, đủ gió thổi qua?'); return; } mR = Math.round(r); rhNguon = 'kho_uot'; }
  /* chỉ đọc ô đang hiện (lượt nhanh / chế độ khác không dùng số còn sót) */
  const tunVis = !isQuick && st && st.mode === 'tunnel', minVis = !isQuick && st && st.mode !== 'tunnel';
  const meas = { t: mT, rh: mR, rhNguon, rhUoc: false, ga: segVal('segGa'), khu: segVal('segKhu'), nh3: num('mNH3'), co2: num('mCO2'),
    dau_gian: tunVis ? num('mTp') : null, dau_quat: tunVis ? num('mTf') : null, rh_dau_quat: tunVis ? num('mRf') : null, khe: minVis ? num('mKhe') : null };
  const vs = tunVis ? ['mV1', 'mV2', 'mV3'].map(num).filter(x => x != null) : [];
  meas.gio_mat_cat = vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null;

  /* mục 5 (14.112): bộ điều khiển nhiều trại hiện phút — T1 / T2 ngắn bất thường thì hỏi đổi phút → giây.
     Hỏi sau khi đã chụp mọi số đo (soát 27.3 v1: sau await không đọc lại ô nhập); bấm "Không" thì không hỏi lại tới khi T1 / T2 đổi */
  if (st && st.T1 != null && st.T2 != null && (st.T1 < C.ON_MIN - 0.5 || st.T1 + st.T2 < 60) && st.T1 <= 30 && st.T2 <= 60 && tuChoiPhut !== id0 + '|' + st.T1 + '|' + st.T2) {
    const a1 = st.T1 * 60, a2 = st.T2 * 60;
    if (await ask(`Bước 3: quạt bật ${soVn(st.T1)} giây / nghỉ ${soVn(st.T2)} giây — ngắn bất thường. Bộ điều khiển đang ghi phút? Đồng ý = đổi thành bật ${soVn(a1)} / nghỉ ${soVn(a2)} giây.`)) {
      st = Object.assign({}, st, { T1: a1, T2: a2 }); if (actId === id0) { $('sT1').value = a1; $('sT2').value = a2; } }
    else tuChoiPhut = id0 + '|' + st.T1 + '|' + st.T2;
  }
  /* 27.7 (anh duyệt 28/12): nút "Đầu giàn (tunnel)" mà gà chưa nóng và có dấu hiệu đang thông gió tối thiểu (sưởi bật / quạt < 30 Hz / gà < 10 ngày)
     → hỏi gió thật sự vào qua đâu; "Không" (cửa vách hoặc không rõ) → tính như cửa vách (không trừ gió dọc chuồng). Đồng ý thì không hỏi lại cùng trạng thái. */
  if (st && st.mode === 'tunnel' && !st.gian && !st.phun && meas.ga !== 'nong' && meas.ga !== 'ratnong') {
    const sig = [id0, d, st.so_quat, st.hz, st.suoi ? 1 : 0].join('|');
    const chuaNong = mT <= C.target(d, mR ?? 60) + C.upperBand(d);
    const dh = [st.suoi ? 'sưởi đang bật' : '', p.vfd && st.hz < 30 ? `quạt ${soVn(st.hz)} Hz (dưới 30 Hz tối thiểu của tunnel)` : '', d < 10 ? `gà ${d} ngày` : ''].filter(Boolean);
    if (chuaNong && dh.length && xacNhanTun !== sig) {
      if (await ask(`Bước 3 chọn gió vào qua "Đầu giàn (tunnel)" nhưng ${dh.join(', ')} và gà chưa nóng — thường đây là thông gió tối thiểu. Gió có thật sự vào chuồng qua đầu giàn (rèm giàn / cửa tunnel mở, cửa vách đóng, gió thổi dọc chuồng)? Đồng ý = đúng, qua đầu giàn. Không = qua cửa vách hoặc không rõ → app tính như cửa vách.`)) xacNhanTun = sig;
      else {
        st = Object.assign({}, st, { mode: st.so_quat > 1 ? 'chuyen_tiep' : 'toi_thieu', cua: null, T1: null, T2: null, gian_he: false });
        meas.hoiTun = true; meas.dau_gian = null; meas.dau_quat = null; meas.rh_dau_quat = null; meas.gio_mat_cat = null;
        if (actId === id0) { seg('segMode', 'cua_vach'); for (const k of ['sT1', 'sT2', 'sInl']) if ($(k)) $(k).value = ''; if ($('sGianHe')) $('sGianHe').checked = false; toggleFields(); }
      }
    }
  }
  const btn = $('calcBtn'), old = btn.textContent; btn.textContent = '⏳ Đang tính…'; btn.disabled = true;
  await new Promise(r => setTimeout(r, 20));
  try {
    const R = compute(p, h, d, To, RHo, src, st, meas, isQuick);
    R.before = before; before = null; lastRes = R;
    R.chuongId = id0; R.wxGio = wxGio0;
    try { const t0 = histOf(id0)[0]; R.truoc = t0 && typeof t0.tuoi === 'number' && t0.tuoi <= d ? t0 : null; addHist(id0, banGhi(R)); } catch (e) { R.truoc = null; }
    if (!isQuick) saveLast({ date: Date.now(), age: d, state: st }, id0); else saveLast(Object.assign({}, lastOf(id0) || {}, { date: Date.now(), age: d }), id0);
    if (R.eta != null && src === 'kestrel') { p.eta_gian = { gia_tri: +R.eta.toFixed(3), ngay: new Date().toLocaleDateString('vi-VN') }; saveProfiles(); }
    if (R.heSoQuat != null) { p.he_so_quat = { gia_tri: +R.heSoQuat.toFixed(3), ngay: new Date().toLocaleDateString('vi-VN') }; saveProfiles(); }
    render();
  } finally { btn.textContent = old; btn.disabled = false; }
}
$('calcBtn').onclick = () => { calc(); };
LK.calc = calc;

function compute(p, h, d, To, RHo, src, st, meas, isQuick) {
  const R = { p, h, d, To, RHo, src, st, meas, quick: isQuick, notes: [], wxAt: src === 'open_meteo' && wx ? wx.at : null };
  CTX = { h, To, RHo, d, ong: laOng(p) ? { n: blank(p.ong_n) ? null : +p.ong_n, a1: aOng(p) } : null };
  let rec = C.recommend(h, d, To, RHo);
  /* cửa vách chạy dưới tần số tối thiểu: quạt không giữ được áp ném gió → điểm làm việc không tính tin được
     (đường quạt ngoại suy có thể ra ~0) → không dự báo, không chẩn đoán theo trạng thái này; chỉ báo 🟠 và khuyến cáo theo mô hình + sàn */
  R.duoiFmin = !!(st && st.mode !== 'tunnel' && st.so_quat > 0 && (st.hz || 50) < Math.min(50, Math.ceil(h.fmin - 1e-9)));
  const sim = st && !R.duoiFmin ? C.simulate(h, d, To, RHo, Object.assign({}, st, { gian_phi: phiGian(planFromState(st)) })) : null;
  R.sim = sim;
  /* 14.99 việc 1: chưa đo ẩm → ẩm ước tính ở nhiệt đo được, giữ ẩm tuyệt đối của mô hình (cách đang chạy; chưa ghi thì cách của mô hình) */
  if (meas.rh == null) {
    let rhE;
    if (sim && sim.t != null) rhE = C.RHof(meas.t, C.AH(sim.t, sim.rh));
    else if (sim && sim.Q) rhE = C.rhAtMeasuredT(h, d, To, RHo, sim.Q, meas.t);
    else { const k = rec.khi || {}, tt = k.giua ?? k.t, rr = k.rh_giua ?? k.rh;
      rhE = tt != null && rr != null ? C.RHof(meas.t, C.AH(tt, rr)) : C.rhAtMeasuredT(h, d, To, RHo, rec.Q_thuc || rec.Q, meas.t); }
    /* kẹp 20–95% (quy ước): ước tính sát bão hòa / quá khô kém tin, không để mục tiêu nhảy cực trị */
    meas.rh = Math.max(20, Math.min(95, Math.round(rhE))); meas.rhUoc = true; meas.rhNguon = 'uoc_tinh'; R.rhKep = rhE > 95 || rhE < 20;
  }
  /* --- chẩn đoán (chỉ khi có trạng thái tính được) --- */
  let dg = null;
  if (st && sim) {
    /* 27.6: tunnel + sưởi đang bật — mô hình tunnel không tính phần sưởi (dự báo như không sưởi) → không so nhiệt, chỉ so ẩm tại nhiệt đo như các trạng thái đang sưởi */
    if (sim.t != null && !(st.suoi && sim.mode === 'tunnel')) {
      dg = C.diagnose({ che_do: sim.mode === 'tunnel' ? 'tunnel' : 'x', khi: sim.mode === 'tunnel' ? { giua: sim.t, rh_giua: sim.rh, dau_quat: sim.dau_quat } : { t: sim.t, rh: sim.rh },
        gio: sim.gio, gian: st.gian && !st.phun, ngoai: { t: To, rh: RHo }, suoi_kw: 0, Q: sim.Q },
        /* giàn hẹn giờ: đầu giàn dao động theo chu kỳ khô — không tính hiệu suất giàn (soát 14.102 v2 N2) */
        Object.assign({}, meas, { dau_gian: (src === 'kestrel' && st.gian && !st.phun && !st.gian_nghi && !st.gian_nhiet) ? meas.dau_gian : null }, meas.rhUoc ? { rh: sim.rh } : {}), { nguonNgoai: src });
    } else {
      /* đang sưởi: nhiệt do máy giữ → so ẩm tại nhiệt đo; lạnh hơn mục tiêu −1,5°C khi đang sưởi → nghi sưởi thiếu */
      const r2 = C.rhAtMeasuredT(h, d, To, RHo, sim.Q, meas.t), dR = meas.rh - r2;
      dg = { chenh: { t: null, rh: dR }, khop: Math.abs(dR) <= (src === 'kestrel' ? 6 : 10), goi_y: [] };
      if (meas.t < C.target(d, meas.rh) - 1.5) dg.goi_y.push('suoi_thieu_gio_lua_chuong_ho');
      if (dR > 10) dg.goi_y.push('nen_uot_ro_nuoc_hoac_thong_gio_thuc_thap');
      if (dR < -10) dg.goi_y.push('thong_gio_thuc_cao_ro_khi');
    }
    if (meas.rhUoc) {
      /* ẩm ước tính: không chẩn đoán theo ẩm */
      dg.chenh = Object.assign({}, dg.chenh, { rh: null });
      dg.goi_y = dg.goi_y.filter(k => k !== 'nen_uot_ro_nuoc_hoac_thong_gio_thuc_thap' && k !== 'thong_gio_thuc_cao_ro_khi');
      if (dg.chenh.t != null) dg.khop = Math.abs(dg.chenh.t) <= (src === 'kestrel' ? 1 : 2);
      else dg.khop = false;
    }
    R.eta = dg.eta_gian ?? null;
    if (sim.mode === 'tunnel' && meas.gio_mat_cat != null && meas.gio_mat_cat >= 0.6 && sim.gio > 0) R.heSoQuat = meas.gio_mat_cat / sim.gio;
  }
  R.dg = dg;

  /* --- mức theo số đo (bậc 1) --- */
  const tun = st ? st.mode === 'tunnel' : famOf(rec.che_do) === 'tunnel';
  let v = 0, vSrc = '';
  if (meas.gio_mat_cat != null && meas.gio_mat_cat >= 0.6) { v = meas.gio_mat_cat; vSrc = 'gió đo'; }
  else if (st && sim) { v = sim.gio; vSrc = 'gió tính theo trạng thái'; }
  else if (tun) { v = rec.gio; vSrc = 'giả định gió theo khuyến cáo (chưa đo gió)'; }
  let Tl = meas.t, RHl = meas.rh, pos = 'giữa chuồng';
  if (tun) {
    if (meas.dau_quat != null) { Tl = meas.dau_quat; RHl = meas.rh_dau_quat ?? meas.rh; pos = 'đầu quạt'; }
    else {
      const rise = (st && sim && sim.dau_quat != null) ? sim.dau_quat - sim.t : (rec.khi.dau_quat != null ? rec.khi.dau_quat - rec.khi.giua : 0);
      Tl = meas.t + rise; pos = `đầu quạt suy từ giữa chuồng + độ tăng mô hình ${vn(rise)}°C`;
    }
  }
  const mt = C.target(d, RHl), cn = C.feel(Tl, v, d), lech = cn - mt, up = C.upperBand(d);
  /* "đã hết khả năng thiết bị" chỉ khi mô hình chạm trần VÀ (chưa ghi trạng thái hoặc trại đang chạy tối đa) */
  /* giàn hẹn giờ chưa phải tối đa, trừ khi ẩm đo > 85% (luật 7 sửa chỉ cho hẹn giờ) — soát 14.102 v2 C2 */
  const gianMax = st && ((st.gian && ((!st.gian_nghi && !st.gian_nhiet) || (!meas.rhUoc && meas.rh > 85))) || st.phun);
  const atMax = st ? (st.mode === 'tunnel' && st.so_quat >= h.fans.n && (st.hz || 50) >= 48 && (gianMax || To < 28)) : true;
  const capHot = lech > up && !!rec.cham_tran && famOf(rec.che_do) !== 'toi_thieu' && atMax;
  const lvT = C.level(lech, d, capHot);
  if (meas.rhUoc) {
    /* sai số ẩm ước tính ±10% (quy ước 14.99, hiệu chỉnh sau bằng lượt có Kestrel) → mục tiêu dạng khoảng; mức đổi trong khoảng → "chưa chắc" */
    const a = Math.min(100, RHl + 10), b = Math.max(1, RHl - 10);
    R.mtKhoang = [C.target(d, a), C.target(d, b)];
    const ds = [C.level(cn - R.mtKhoang[0], d, capHot), C.level(cn - R.mtKhoang[1], d, capHot)];
    const khac = ds.filter(x => x.muc !== lvT.muc || x.phia !== lvT.phia);
    R.chuaChac = khac.length ? [lvT, ...khac] : null;
  }
  R.lvSrc = `theo số đo (${pos}${vSrc && tun ? ' · ' + vSrc : ''})`; R.pos = pos.startsWith('đầu quạt') ? 'đầu quạt' : pos; R.mt = mt; R.cn = cn; R.rhMt = RHl; R.Tl = Tl; R.v = v; R.vDo = vSrc === 'gió đo';
  const gas = gasLevel(meas.co2, meas.nh3);
  const lvIdx = Math.max(LV[lvT.muc][2], gas.lv);
  R.lv = Object.assign({}, lvT, { muc: LV_BY[lvIdx], gasLead: gas.lv > LV[lvT.muc][2] });
  R.gasNotes = gas.notes;
  /* 28.3 (anh duyệt 1/1, điểm 3): trời lạnh, gà rải đều, số tính nóng CHỈ do ẩm > 70% (F10 hạ mục tiêu; ở ẩm 70% thì vẫn trong vùng) → không coi là nóng
     để chỉnh: áp luật lạnh + ẩm cao (gió ≤ 2 × sàn, sưởi giữ mục tiêu theo nhiệt) — không tắt sưởi, không chặn bớt quạt. Mức hiển thị vẫn theo số.
     Khí ở mức theo dõi / NH₃ 10–19 không bỏ ngoại lệ này (tắt sưởi không giúp khí); chỉ khí độc (CO₂ ≥ 3.000 / NH₃ ≥ 20) thì luật khí lo (soát 1/1 v2). */
  R.nongDoAm = !!(st && meas.ga === 'dat' && lvT.phia === 'nong' && RHl > 70 && To < mt && cn - C.target(d, 70) <= up && !((meas.co2 != null && meas.co2 >= 3000) || (meas.nh3 != null && meas.nh3 >= 20)));
  const side = R.nongDoAm ? 0 : lvT.phia === 'nong' ? 1 : lvT.phia === 'lanh' ? -1 : 0;
  /* 28.3 (anh duyệt 1/1, mục 1): đang sưởi, hồ sơ có kW — nhiệt cần để giữ nhiệt độ đo ở lưu lượng đã khai vượt xa công suất máy: nhiệt đo cao hơn
     mức máy sưởi chạy hết công suất nâng được > 4°C (cùng ngưỡng "kiểm lại trạng thái" của lõi diagnose; quy ước)
     → trạng thái không khớp (gió thực ít hơn khai / quạt yếu / nhiệt kế gần sưởi): kiểm 6 điểm trước, không khuyên đổi giàn / số quạt */
  /* gà < 14 ngày thường úm trong quây (một phần chuồng) — cân bằng cả chuồng không đúng → không kiểm (quy ước) */
  if (st && st.suoi && d >= 14 && h.heater.kw > 0 && sim && sim.Q) {
    try { const s0 = C.simulate(h, d, To, RHo, Object.assign({}, st, { suoi: false, gian_phi: phiGian(planFromState(st)) }));
      if (s0 && s0.t != null) { const need = 0.335 * sim.Q * (meas.t - s0.t) / 1000, tMax = s0.t + h.heater.kw * 1000 / (0.335 * sim.Q); if (meas.t - tMax > 4) R.khongKhopSuoi = { need, kw: h.heater.kw, q: sim.Q, t0: s0.t, tMax }; } } catch (e) { }
  }

  /* --- cách chỉnh --- */
  /* soát 24/12 v3: cửa vách dưới Hz tối thiểu → tính bước chỉnh từ cùng số quạt đưa lên Hz tối thiểu (quạt dưới mức này không ném được gió,
     không giữ, không chỉnh 1 nấc từ Hz thấp); bảng vẫn so với trạng thái thật */
  const S0 = st ? planFromState(st) : null, zMinV = Math.min(50, Math.ceil(h.fmin - 1e-9));
  /* 27.6 (anh duyệt 28/12): gà không nóng → đưa lên Hz tối thiểu nhưng hẹn giờ để lượng gió không nhiều hơn đang chạy
     (kéo thẳng lên Hz tối thiểu chạy liên tục làm gió tăng nhiều lần — gà lạnh, tốn sưởi); gà nóng giữ cách cũ (cùng số quạt × Hz tối thiểu) */
  const S = S0 && R.duoiFmin ? (side <= 0 ? ensureFloor(Object.assign({}, S0, timerFor(planQ(S0, h), h, true)), { h, floorQ: rec.san.Q }) : Object.assign({}, S0, { hz: zMinV })) : S0;
  R.duoiFminGiu = !!(S0 && R.duoiFmin && side <= 0);
  R.S = S0;
  let N, how = '';
  const khopT = !!(dg && dg.khop && dg.chenh.t != null);
  if (st && khopT && Math.abs(dg.chenh.t) > 0.3 && sim.Q) {
    /* bù phần nhiệt thừa đo tại chỗ (W), chỉ khi Q mới trong 0,5–2× Q đang chạy (ngưỡng |ΔT| > 0,3°C là quy ước) */
    const r2 = C.recommend(h, d, To, RHo, { extraW: dg.bu_nhiet_w ?? dg.chenh.t * 0.335 * sim.Q }), ratio = r2.Q / sim.Q;
    if (ratio >= 0.5 && ratio <= 2) { rec = r2; how = `Đã bù phần ${dg.chenh.t > 0 ? 'nhiệt thừa' : 'thiếu nhiệt'} đo tại chỗ (${vn(dg.chenh.t)}°C so dự báo).`; }
  }
  R.rec = rec;
  const M = Object.assign(planFromRec(rec, !!p.vfd), { fromModel: true });
  const X = { h, d, To, RHo, meas, floorQ: rec.san.Q, side, rec, recFam: M.fam, S: st ? planFromState(st) : null };
  R.X = X;
  N = M;
  if (S) {
    const inZone = lvT.muc === 'trong_muc_tieu' && gas.lv === 0;
    const qS = planQ(S, h), qM = planQ(M, h);
    const lechQuaLon = !!(dg && dg.goi_y.includes('kiem_lai_trang_thai_hoac_so_do'));
    const consFam = side > 0 ? (M.fam === 'tunnel' && S.fam !== 'tunnel' && !M.suoi) : side < 0 ? (M.fam !== 'tunnel' && S.fam === 'tunnel' && !(M.gian || M.phun)) : false;
    if (lechQuaLon && consFam && okPlan(M, X)) { N = M; how = 'Đổi chế độ theo luật 8 (cùng phía với số đo). Số đo lệch dự báo quá lớn — kiểm lại trạng thái (bước 3), chỉnh xong đo lại.'; }
    else if (lechQuaLon) {
      /* mô hình lệch số đo quá xa (nghi nhập trạng thái / đo sai): không theo mô hình; 🟠/🔴 vẫn chỉnh 1 nấc theo số đo, 👁 thì giữ */
      X.skipDauGian = true; R.skipDauGian = true;
      if (side !== 0 && LV[lvT.muc][2] >= 2) { const s1 = stepPlan(S, side, X); N = s1.P; R.maxed = !!s1.max; R.capHit = !!s1.capHit && side > 0; how = `Số đo lệch dự báo quá lớn — kiểm lại trạng thái (bước 3). Trước mắt chỉnh 1 nấc theo số đo: ${s1.why.join(', ')}, chờ rồi đo lại.`; }
      else { const r = okPlan(S, X) ? { P: Object.assign({}, S, { keep: true }), why: [] } : repair(S, X, M); N = r.P; how = 'Số đo lệch dự báo quá lớn — kiểm lại trạng thái (bước 3) hoặc đo lại trước khi chỉnh.' + (r.why.length ? ' Trước mắt: ' + r.why.join(', ') + '.' : ''); }
    } else if (inZone) {
      if (okPlan(S, X)) { N = Object.assign({}, S, { keep: true }); how = 'Số đo trong vùng tối ưu — giữ cách đang chạy (vùng đệm).'; }
      else { const r = repair(S, X, M); N = r.P; how = 'Số đo trong vùng tối ưu nhưng cách đang chạy vi phạm ràng buộc (sàn khí / giàn / đầu giàn) — ' + r.why.join(', ') + '.'; }
    } else if (side !== 0) {
      /* mô hình cùng phía với số đo? (nóng: không ít gió hơn, không bỏ làm mát, không sưởi; lạnh: không nhiều gió hơn, không làm mát, không đẩy sang tunnel) */
      /* B4 (14.104, anh duyệt 25/12): hướng làm ấm không tắt sưởi đang chạy — vẫn lấy phần gió của mô hình, giữ sưởi
         (mô hình tính không cần sưởi mà gà vẫn lạnh → mô hình đang sai ở chuồng này: gió lùa, chuồng hở, sưởi yếu) */
      const Mw = side < 0 && S.suoi && !M.suoi && M.fam !== 'tunnel' && !(M.gian || M.phun) ? Object.assign({}, M, { suoi: true, fromModel: false }) : M;
      const cons = side > 0
        ? (qM >= qS * 0.98 && !((S.gian || S.phun) && !(M.gian || M.phun)) && !M.suoi)
        : (qM <= qS * 1.02 && !(M.gian || M.phun) && !(M.fam === 'tunnel' && S.fam !== 'tunnel') && !(S.suoi && !Mw.suoi));
      if (cons && khopT && okPlan(Mw, X)) { N = Mw; if (Mw !== M) R.giuSuoi = true; }
      else if (cons && (nhom(Mw.fam) !== nhom(S.fam) || (Mw.fam !== S.fam && khacCach(Mw, S, h))) && okPlan(Mw, X)) { N = Mw; if (Mw !== M) R.giuSuoi = true; how = 'Đổi chế độ theo mô hình (cùng phía với số đo)' + (Mw !== M ? ', giữ sưởi vì gà đang lạnh' : '') + ' — chờ rồi đo lại.'; }
      /* G3 (14.96, anh duyệt 24/12): 🔴 nóng, mô hình cùng chiều số đo, không nghi nhập sai → chạy ngay theo mô hình, không chỉnh từng nấc */
      else if (side > 0 && LV[lvT.muc][2] >= 3 && S.fam === 'tunnel' && M.fam === 'tunnel' && qM > qS * 1.001 && !M.suoi && (() => {
        /* lấy số quạt / Hz của mô hình; làm mát lấy cách nào mát hơn (giàn liên tục đang chạy không đổi sang hẹn giờ) */
        const matM = (M.gian || M.phun) && (lamMatLienTuc(M) || !(S.gian || S.phun)), P = Object.assign({}, S, { n: M.n, hz: M.hz, keep: false, fromModel: false }, matM ? { gian: M.gian, phun: M.phun, gianInfo: M.gianInfo } : {});
        if (!okPlan(P, X)) return false;
        /* chặn trên: số quạt nhỏ nhất (từ S+1 tới số của mô hình) mà dự kiến đã ghép số đo về ≤ vùng trên (soát 14.96 v2) */
        const nn = neo(R);
        if (nn) {
          /* số quạt nhỏ nhất (từ S+1, tới hết quạt trong trần gió UGA) mà dự kiến đã ghép số đo về ≤ vùng trên; không có thì số quạt mát nhất, không ít hơn mô hình (soát 14.96 v2, v3) */
          let tot = null;
          for (let k = S.n + 1; k <= h.fans.n; k++) {
            const Pk = Object.assign({}, P, { n: k }); if (k > P.n && !trongTran(Pk, h, d)) break;
            const b = okPlan(Pk, X) ? duBao(R, Pk, nn) : null; if (!b) continue;
            if (b.cn - b.mt <= C.upperBand(d)) { N = Pk; return true; }
            if (!tot || b.cn < tot.cn - 0.05) tot = { P: Pk, cn: b.cn };
          }
          N = tot && tot.P.n >= P.n ? tot.P : P; return true;
        }
        N = P; return true; })()) how = 'Khẩn nóng, mô hình cùng chiều số đo — chạy ngay số quạt theo mô hình (không chỉnh từng nấc), chờ 5 phút rồi đo lại.';
      else {
        const s1 = stepPlan(S, side, X);
        N = s1.P; R.maxed = !!s1.max; R.capHit = !!s1.capHit && side > 0;
        how = N.gioiHanGian ? `Không còn nấc làm ấm tốt hơn cách đang chạy (dự báo neo số đo). ${s1.why.join(' ')}`
          : (!khopT ? 'Số đo chưa khớp mô hình' : 'Khuyến cáo mô hình ngược chiều số đo') + (s1.max ? ` — không còn nấc chỉnh trong ràng buộc: ${s1.why.join(', ')}.` : ` — chỉnh 1 nấc: ${s1.why.join(', ')}, chờ rồi đo lại.`);
      }
    } else N = Object.assign({}, S, { keep: true });
    if (R.duoiFmin) { if (N.keep) N = Object.assign({}, N, { keep: false }); how = `Quạt cửa vách đang dưới ${zMinV} Hz tối thiểu — trước hết đưa lên ≥ ${zMinV} Hz` + (R.duoiFminGiu ? ' nhưng giữ lượng gió không nhiều hơn đang chạy (gà không nóng: hẹn giờ hoặc bớt quạt)' : ` (tính từ ${S.n} quạt × ${zMinV} Hz)`) + (how ? '; ' + how.replace('giữ cách đang chạy (vùng đệm).', R.duoiFminGiu ? 'giữ lượng gió.' : 'giữ số quạt.') : '.'); }
    /* 14.99 việc 2 (anh duyệt 25/12): hành vi gà — gà quyết định hướng chỉnh, số tính quyết định độ lớn khi hai bên khớp.
       Khác nhau → chỉ 1 nấc (stepPlan, vẫn qua mọi ràng buộc cứng); không đổi mục tiêu. Nguồn: Aviagen (hành vi gà là chỉ báo tốt nhất, chỉnh rồi đánh giá lại). */
    if (meas.ga) {
      const gs = { lanh: -1, dat: 0, nong: 1, ratnong: 1 }[meas.ga];
      R.ga = { muc: meas.ga, side: gs, khop: gs === side };
      if (gs !== side) {
        /* phía các ràng buộc sau đó (luật giàn khi lạnh, sửa ràng buộc, vòng CO₂) theo hướng đang chỉnh — soát 14.99 v1 C1, C2 */
        const dir = gs !== 0 ? gs : side; X.side = dir; R.dirGa = dir;
        /* giàn / phun đang chạy trái luật giàn → bỏ khỏi gốc trước khi thử nấc (soát 14.99 v3 C1) */
        const gocGa = boGianTraiLuat(S, X);
        const s1 = stepPlan(gocGa, dir, X);
        N = s1.P; R.maxed = !!s1.max && dir > 0; R.gaMax = !!s1.max; R.capHit = !!s1.capHit && dir > 0;
        /* gà nóng, giàn đang chạy chỉ vướng điều kiện "khí > MT + 2,8°C" của gà < 25 ngày (số đo bị gà phủ định), mà gió đã ở trần có ích
           không bù được phần mát mất đi → giữ giàn đang chạy, không làm gà ấm hơn (14.104: B5 gặp soát 14.99 v3 C1b) */
        if (dir > 0 && S.fam === 'tunnel' && S.gian && !N.gian && planQ(N, h) <= planQ(S, h) * 1.001 && hardCheck(S, X).every(k => k === 'gian_ga_nho' || k === 'dau_gian_lanh')) {
          N = Object.assign({}, S, { keep: false, fromModel: false, gaGian: true }); R.giuGianGa = true; }
        /* gà nóng: cách tunnel chỉ vướng luật 6 đầu giàn → giữ tunnel, chấp nhận có cảnh báo (14.96 "không bớt quạt khi gà đang nóng"; soát 14.99 v2 C2) */
        if (dir > 0 && N.fam === 'tunnel') { const b = hardCheck(N, X); if (b.length && b.every(k => k === 'dau_gian_lanh')) { const g = dauGian(N, X); N = Object.assign({}, N, { l6: true }); R.l6 = { lech: g.lech, do: g.do, n: N.n }; } }
        const nghi = gs > 0 ? 'gió tới gà yếu hơn tính (quạt yếu, dây curoa, cửa chớp bẩn) hoặc ẩm cao hơn' : 'gió lùa, nền lạnh, nhiệt kế đặt gần sưởi';
        how = gs === 0 ? `Gà rải đều, ăn uống bình thường nhưng số tính ${side > 0 ? 'nóng' : 'lạnh'} — chỉ chỉnh 1 nấc rồi đo lại; nghi số đo / ẩm / chỗ đặt nhiệt kế.`
          : side === 0 ? `Số tính trong mục tiêu nhưng gà ${gs > 0 ? 'có dấu hiệu nóng' : 'dồn cục (lạnh)'} — theo gà chỉnh 1 nấc ${gs > 0 ? 'làm mát' : 'làm ấm'}; nghi ${nghi}.`
          : `Số tính ngược với gà — không theo số; kiểm lại nhiệt kế (tầm lưng gà, không nắng chiếu, không gần sưởi). Theo gà chỉnh 1 nấc ${gs > 0 ? 'làm mát' : 'làm ấm'}.`;
        if (s1.max) how += ` (${s1.why[0]})`;
      }
    }
    /* sàn chất lượng khí trước nhiệt (luật 3, 12; A2 14.85: giữ ≤ 3.000 ppm): CO₂ đo ≥ 3.000 → lưu lượng đưa CO₂ về 2.800
       (cân bằng khối lượng từ lưu lượng đang chạy; 2.800 = chừa 200 ppm dưới 3.000 — quy ước). 2.500–3.000 chỉ theo dõi. */
    /* B1 (14.102, anh duyệt 25/12): khí độc trước nhiệt — CO₂ ≥ 3.000 hoặc NH₃ ≥ 20 là sàn cứng: lưu lượng ≥ max(đang chạy, Q khí);
       luật 6, gà lạnh, sức chứa cửa vách chỉ còn là cảnh báo. Q CO₂: cân bằng khối lượng từ lưu lượng đang chạy, đưa về 2.800 (quy ước, chừa 200 ppm).
       NH₃ ≥ 20: +1 nấc (= +30% gió như nấc hẹn giờ, quy ước) tới trần thải ẩm (14.119: max(2 × sàn, 2 m³/h/kg)); nền ướt là nguyên nhân chính (MSU P2804: thông gió tối thiểu thường không kiềm được NH₃).
       Gà < 10 ngày mà sưởi không đủ / chưa có kW: chỉ tăng 1 nấc, đo lại CO₂ sau 10 phút. */
    let qCO2 = 0;
    const khiCao = (meas.co2 != null && meas.co2 >= 3000) || (meas.nh3 != null && meas.nh3 >= 20);
    let qKhi = 0;
    if (khiCao) {
      const dirK = R.dirGa ?? side, XK = Object.assign({}, X, { side: Math.min(dirK, 0) });
      /* quạt tắt hết / rất ít gió: cân bằng khối lượng từ Q đang chạy không dùng được → ít nhất sàn thông gió của mô hình, đo lại (soát 14.102 v1 N2) */
      if (meas.co2 != null && meas.co2 >= 3000) qCO2 = Math.max(qS * (meas.co2 - 420) / (2800 - 420), qS < X.floorQ * 0.5 ? X.floorQ : 0);
      const nac = q => Math.max(q * 1.3, q + 0.1 * h.qv);
      const qNH3 = meas.nh3 != null && meas.nh3 >= 20 && qS < tranAm(X) * 0.999 ? Math.min(tranAm(X), nac(qS)) : 0;
      const qG = Math.max(qCO2, qNH3, qS);
      const cold = dirK < 0, khongSuoi = h.heater.kw === 0, heatOK = dirK <= 0 && !khongSuoi;
      let r = khiPlan(N, XK, qG, { cold, heat: heatOK && (S.suoi || cold) });
      let sk = r.P.suoi ? suoiKhi(r.P, R, XK) : null;
      /* chưa sưởi mà tăng gió làm nguội dưới mục tiêu → bật sưởi (lạnh / trong vùng) */
      if (!r.P.suoi && heatOK && r.P.fam !== 'tunnel') { const s2 = suoiKhi(r.P, R, XK); if (s2 && s2.need > 500) { r.P = Object.assign({}, r.P, { suoi: true }); sk = s2; } }
      let tungNac = false;
      /* không có máy sưởi (kW = 0) là thiếu sưởi rõ nhất (soát 14.102 v1 N1) */
      if (d < 10 && dirK <= 0 && r.P.fam !== 'tunnel' && (khongSuoi || (sk && (sk.kw == null || sk.thieuC > 0.5))) && qG > nac(qS) * 1.001) {
        const r1 = khiPlan(N, XK, Math.max(qS, Math.min(qG, nac(qS))), { cold, heat: r.P.suoi }); r = r1; sk = r.P.suoi ? suoiKhi(r.P, R, XK) : null; tungNac = planQ(r.P, h) < qG * 0.999;
      }
      if (planQ(r.P, h) < qS * 0.999) r = { P: Object.assign({}, S, { keep: false }), max: true };
      qKhi = planQ(r.P, h);
      N = r.P;
      /* chẩn đoán quạt thực yếu khi mô hình dự báo CO₂ < ~2.500 ở lưu lượng đang chạy (Q ≥ 1,25 × sàn — quy ước, chừa sai số máy đo / đo cuối pha nghỉ) */
      R.khi = { qS, qG, qN: qKhi, suoiK: !!N.suoi, max: r.max && qKhi < qG * 0.999, sk, tungNac, khongSuoi, nh3Tran: !(qCO2 > 0) && qNH3 === 0, chanDoan: meas.co2 != null && meas.co2 >= 3000 && qS >= X.floorQ * 1.25 };
      const goal = Math.max(qCO2, qNH3);
      how = (R.dirGa != null && how ? how + ' ' : lechQuaLon ? 'Số đo lệch dự báo quá lớn — kiểm lại trạng thái (bước 3). ' : '') + `Khí độc ưu tiên trước nhiệt (${[meas.co2 >= 3000 ? `CO₂ ${vn(meas.co2, 0)} ppm` : '', meas.nh3 >= 20 ? `NH₃ ${vn(meas.nh3, 0)} ppm` : ''].filter(Boolean).join(', ')}) → `
        + (goal > qS * 1.001 ? `tăng thông gió lên ít nhất ~${vn(goal / 1000, 0)} nghìn m³/h` : R.khi.nh3Tran ? 'giữ thông gió (đã ở trần thải ẩm cho NH₃ — xử lý nền)' : 'giữ thông gió')
        + (tungNac ? ` — gà < 10 ngày, ${khongSuoi ? 'chuồng không có máy sưởi' : sk && sk.kw == null ? 'sưởi chưa có thông số' : 'sưởi không đủ cho mức gió đầy đủ'}: trước mắt tăng 1 nấc (~${vn(qKhi / 1000, 0)} nghìn m³/h), đo lại CO₂ sau 10 phút, còn ≥ 3.000 thì tăng tiếp` : '')
        + (N.suoi ? ', sưởi giữ nhiệt' : '') + (R.khi.max && !tungNac ? ' (hết quạt — chưa đạt, kiểm quạt / cửa vách)' : '') + '.';
    }
    /* luật 6 hai đầu (14.96): gà không lạnh, tunnel trong cuộc, cách đạt đủ luật 6 (A) đem so với các số quạt tunnel chỉ vướng đầu giàn.
       Khí độc cao: bỏ qua (khí trước luật 6 — B1 14.102) */
    if (!khiCao && side >= 0 && h.fans.n > 0 && (N.fam === 'tunnel' || S.fam === 'tunnel') && !(R.ga && !R.ga.khop)) {
      const rA = okPlan(N, X) ? { P: N, why: [] } : repair(N, X, M), A = rA.P;
      const c = chonQuatLuat6(R, X, A, S, qCO2, LV[lvT.muc][2]);
      const moTaA = A.fam === 'tunnel' ? `${A.n} quạt tunnel` : A.fam === 'chuyen_tiep' ? 'về chuyển tiếp qua cửa vách' : 'về thông gió tối thiểu';
      const chon = (P, g, tatGian) => { const giu = sameRun(P, S); N = Object.assign({}, giu ? Object.assign({}, S, { keep: true }) : P, { l6: true }); R.l6 = { lech: g.lech, do: g.do, n: P.n };
        how = (lechQuaLon ? 'Số đo lệch dự báo quá lớn — kiểm lại trạng thái (bước 3). ' : '') + (tatGian ? 'Tắt giàn / phun (luật 7). ' : '') +
          `Luật 6 hai đầu: đầu giàn ${g.do ? 'đo được' : 'ước tính'} lạnh hơn mục tiêu ${vn(-g.lech)}°C (cho phép 2°C), còn cách đạt luật 6 (${moTaA}) làm gà nóng hơn — ${giu ? 'giữ' : 'chạy'} tunnel ${P.n} quạt: phần vượt lớn nhất nhỏ nhất (quy ước 14.96).`; };
      if (c && c.P && c.cuaVach) { N = c.P; how = `Luật 6 hai đầu: tunnel làm gà đầu giàn quá lạnh — chạy chuyển tiếp qua cửa vách ${c.P.n} quạt (thêm quạt so với cách cùng lưu lượng): phần vượt lớn nhất nhỏ nhất (quy ước 14.96).`; }
      else if (c && c.P && c.canhBao) chon(c.P, c.g, !!(S.gian || S.phun) && !(c.P.gian || c.P.phun) && S.fam === 'tunnel');
      else if (c && c.P) { const giu = sameRun(c.P, S); N = giu ? Object.assign({}, S, { keep: true }) : c.P; how = `${giu ? 'Giữ' : 'Chạy'} tunnel ${c.P.n} quạt: đạt luật 6 cả hai đầu, phần vượt nhỏ nhất (quy ước 14.96).`; }
      else if (c && c.khongNeo && side > 0 && S.fam === 'tunnel' && (A.fam !== 'tunnel' || planQ(A, h) < planQ(S, h) * 0.999)) {
        /* không ghép được số đo: giữ tunnel đang chạy (tắt giàn nếu trái luật 7) khi phần vượt đầu giàn (khí vào = khí ngoài) không lớn hơn phần nóng đo được;
           đầu giàn vượt nhiều hơn (ngoài rất lạnh) thì theo A như luật 6 */
        const Sx = boGianTraiLuat(S, X), tatGian = !!(S.gian || S.phun) && !(Sx.gian || Sx.phun), g = dauGian(Sx, X);
        const vg = g.lech == null ? 0 : Math.max(0, -2 - g.lech), vn0 = Math.max(0, lech - up);
        /* B3′ (14.104, anh duyệt 25/12): so với phần nóng SAU khi đổi sang A, không chỉ phần nóng đang đo — ước tính A = số đo ở vị trí đánh giá,
           gió tầm gà theo A (cửa vách coi là 0; tunnel ít quạt hơn: gió đo × Q A / Q đang) — quy ước. Giữ tunnel khi phần vượt lớn nhất nhỏ hơn A (hơn 0,05°C). */
        const vA = A.fam === 'tunnel' ? R.v * planQ(A, h) / Math.max(1, planQ(S, h)) : 0, nA = Math.max(0, C.feel(R.Tl, vA, d) - mt - up);
        R.b3 = { vg, vn0, nA };
        if (hardCheck(Sx, X).every(k => k === 'dau_gian_lanh') && g.lech != null && g.lech < -2 && (vg <= vn0 || Math.max(vg, vn0) < nA - 0.05) && planQ(Sx, h) >= qCO2 * 0.999) {
          /* gà 🟠/🔴 nóng: thêm 1 quạt (1 nấc, như chính sách khi số đo lệch mô hình) nếu đầu giàn vẫn không vượt hơn phần nóng đo được */
          const S1 = Object.assign({}, Sx, { n: Sx.n + 1, keep: false }), g1 = S1.n <= h.fans.n ? dauGian(S1, X) : null;
          const ok1 = LV[lvT.muc][2] >= 2 && g1 && g1.lech != null && trongTran(S1, h, d) && Math.max(0, -2 - g1.lech) <= vn0 && hardCheck(S1, X).every(k => k === 'dau_gian_lanh');
          chon(ok1 ? S1 : Sx, ok1 ? g1 : g, tatGian);
        } else if (LV[lvT.muc][2] >= 3 && A.fam === 'chuyen_tiep' && !A.T1 && A.n < h.fans.n) {
          /* về cửa vách khi gà 🔴 nóng (🟠 giữ luật đợt 21/12: không vượt gió đang chạy): cùng lưu lượng thì mất gió → thêm 1 quạt cửa vách (1 nấc) nếu đạt ràng buộc và sức chứa cửa vách */
          const A1 = Object.assign({}, A, { n: A.n + 1, hz: 50, keep: false, fromModel: false });
          if (planQ(A1, h) <= h.inletCapQ * 1.05 && okPlan(A1, X)) { N = A1; how += (how ? ' ' : '') + 'Về cửa vách (luật 6: tunnel làm gà đầu giàn quá lạnh) và thêm 1 quạt vì gà đang nóng.'; }
        } else if (A.fam !== 'tunnel' && okPlan(A, X)) {
          /* câu chữ khớp bảng (B3′ 14.104): nói rõ vì sao bỏ tunnel khi gà đang nóng */
          N = Object.assign({}, A, { keep: false, fromModel: false });
          how = (lechQuaLon ? 'Số đo lệch dự báo quá lớn — kiểm lại trạng thái (bước 3). ' : '') + `Luật 6 hai đầu: tunnel làm gà đầu giàn lạnh dưới mục tiêu −2°C khoảng ${vn(vg)}°C, nhiều hơn phần gà giữa chuồng sẽ nóng thêm khi về cửa vách (~${vn(nA)}°C vượt vùng trên, ước tính) — về chuyển tiếp qua cửa vách, chờ rồi đo lại.`;
        }
      }
    }
    /* cách đã cân theo luật 6 hai đầu (N.l6): đầu giàn lạnh là chấp nhận có cảnh báo, không sửa lại */
    if (!hardCheck(N, X).every(k => (k === 'dau_gian_lanh' && (N.l6 || khiCao || N.gaGian)) || (k === 'gian_ga_nho' && N.gaGian) || (k === 'gian_khi_lanh' && N.giamGianLanh))) { const r = repair(N, X, M); N = r.P; if (r.why.length) how += (how ? ' ' : '') + 'Sửa theo ràng buộc: ' + r.why.join(', ') + '.'; }
    /* khí độc: sửa ràng buộc không được kéo lưu lượng dưới mức đã chọn cho khí (B1) */
    if (khiCao && planQ(N, h) < qKhi * 0.999) { const XK = Object.assign({}, X, { side: Math.min(R.dirGa ?? side, 0) }); N = khiPlan(N, XK, qKhi, { cold: (R.dirGa ?? side) < 0, heat: !!(R.khi && R.khi.suoiK) }).P; }
    if (khiCao && hardCheck(N, X).includes('dau_gian_lanh')) { const g = dauGian(N, X); R.l6 = { lech: g.lech, do: g.do, n: N.n }; }
    /* 28.2 (anh duyệt 28/12, mục A + B; soát v1): quạt chạy liên tục mà gió vượt sức chứa cửa vách ở 37 Pa (áp quạt chịu được, luật 11) —
       phần vượt phải đi qua giàn hé (bơm tắt). Đầu giàn ≥ MT −2°C → hé giàn (dòng Giàn khớp dòng Cửa vách).
       Đầu giàn lạnh → chọn số quạt (1 … số đang khuyên, ≥ sàn khí): trước hết giữa chuồng không nóng (trên MT + vùng trên; dự báo neo số đo khi ghép được,
       đang sưởi thì mô phỏng không sưởi), rồi đầu giàn ít lạnh nhất (dưới MT −2); bằng nhau chọn ít quạt.
       Không bớt quạt khi khí đo ≥ mức theo dõi, gà nóng, số đo lệch dự báo quá lớn, hoặc dưới sàn khí. Sưởi chỉ giữ nếu canSuoi (mục B). */
    if (N.fam !== 'tunnel' && !N.gian && !N.phun && !(N.T1 && N.T2 != null) && N.n >= 1) {
      const cap = sucChuaVach(h), cap37 = sucChuaVach(h, 37), qOn = planQ(N, h);
      /* 28.3 điểm 1: giàn đang hé mà cửa vách đủ chứa ở ≤ 37 Pa, khí ngoài vào đầu giàn lạnh dưới MT −2 (kể cả gió nhẹ), không có khí đo cần gió → đóng giàn */
      const heNay = N.keep ? !!S.gianHe : !!(N.quaGian || N.gianHe);
      if (qOn <= cap37 && heNay && !lechQuaLon && !khiCao && gas.lv === 0 && !quaGianOk(X, Math.max(qOn - cap, 0))) {
        N = Object.assign({}, N, { quaGian: false, gianHe: false, gianLanhCB: false, keep: false, fromModel: false }); R.doiVach = true;
        how = (how ? how + ' ' : '') + `Đóng giàn: cửa vách đủ chứa ~${vn(qOn / 1000, 0)} nghìn m³/h ở ≤ 37 Pa, mà khí ngoài ${vn(To)}°C vào đầu giàn sẽ lạnh dưới mục tiêu −2°C.`;
      }
      if (qOn > cap37) {
        const goc = N;
        if (quaGianOk(X, qOn - cap)) { if (!N.quaGian) { N = Object.assign({}, N, { quaGian: true }, N.keep && S.gianHe ? {} : { keep: false, fromModel: false }); R.doiVach = true; } }
        else {
          /* 28.3 (anh duyệt 1/1, điểm 1 + 2): đầu giàn lạnh → giàn chỉ hé khi là ngoại lệ sàn khí: khí đo ≥ mức theo dõi / khí độc, hoặc đóng giàn thì gió
             tụt dưới sàn khí (đóng giàn, gió vào được ít nhất bằng sức chứa cửa vách ở 37 Pa — dưới sàn chỉ khi sức chứa đó < sàn). R-M7 thu hẹp theo đó.
             Chọn số quạt + giàn theo "phần vượt lớn nhất nhỏ nhất" (như luật 6, 14.96): phía nóng = giữa chuồng trên MT + vùng trên (dự báo neo số đo,
             đang sưởi thì mô phỏng không sưởi); phía lạnh = đầu giàn dưới MT −2 khi hé giàn. Đóng giàn mà quạt vượt sức chứa thì gió thực ≈ sức chứa ở 37 Pa
             (quạt thêm gần như không thêm gió). Bằng nhau → ít quạt, rồi giàn đóng. Gà nóng theo số / lệch dự báo quá lớn → không bớt quạt. */
          if ((lechQuaLon || R.khongKhopSuoi) && N.n === S.n && N.fam === S.fam) {
            /* số đo lệch dự báo quá lớn / trạng thái không khớp (soát 1/1 C1, N1): không đổi số quạt / giàn theo lưu lượng đang bị nghi — giàn như đang chạy;
               giàn đang hé thì giữ; chỉ mở mới khi khí độc (CO₂ ≥ 3.000 / NH₃ ≥ 20) — soát 1/1 v2 */
            const he = !!S.gianHe || khiCao;
            N = Object.assign({}, N, { quaGian: he, gianLanhCB: he, khongHeGian: !he, gianHe: he }, he !== !!S.gianHe ? { keep: false, fromModel: false } : {}); R.doiVach = !N.keep;
            how = (how ? how + ' ' : '') + `Gió vượt sức chứa cửa vách (~${vn(cap / 1000, 0)} nghìn m³/h)${he ? ', phần vượt qua giàn hé — ⚠ đầu giàn lạnh' + (khiCao ? ' (giữ vì khí độc cần gió)' : '') : ', quạt chạy áp cao (> 37 Pa), không hé giàn (đầu giàn sẽ lạnh)'}; ${R.khongKhopSuoi ? 'trạng thái không khớp' : 'số đo lệch dự báo quá lớn'} nên chưa đổi số quạt / giàn — kiểm / đo lại trước.`;
          } else {
          const nn = neo(R), dir = R.dirGa ?? side, khiCan = khiCao || gas.lv > 0, moDuoc = khiCan || cap37 < X.floorQ * 0.98;
          const hzTheo = (k, q) => { let a = 10, b = 50; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (k * C.fanVach(h, m) > q) b = m; else a = m; } return b; };
          const xNongQ = (k, q) => { try { const P0 = Object.assign({}, N, { n: k, fam: k > 1 ? 'chuyen_tiep' : N.fam, hz: hzTheo(k, q), T1: null, T2: null, suoi: false, quaGian: false, gianHe: false });
            if (nn) { const b = duBao(R, P0, nn); if (b) return Math.max(0, b.cn - b.mt - up); }
            const sm = C.simulate(h, d, To, RHo, { mode: P0.fam, so_quat: k, hz: P0.hz, suoi: false }); return sm.t == null ? 0 : Math.max(0, sm.t - C.target(d, sm.rh) - up); } catch (e) { return 0; } };
          const xGian = q => q > cap37 ? Math.max(0, -2 - (C.feel(To, (q - cap) / (h.A * 3600), d) - C.target(d, RHo))) : 0;
          const mk = k => Object.assign({}, N, { n: k, fam: k > 1 ? 'chuyen_tiep' : N.fam });
          const kTu = dir > 0 || khiCan ? N.n : 1;
          let chon = null;
          for (let k = kTu; k <= N.n; k++) { const Pk = mk(k), q = planQ(Pk, h);
            if (!okPlan(Object.assign({}, Pk, { quaGian: false, gianHe: false }), X)) continue;
            /* khí đo ≥ mức theo dõi: sàn khí ưu tiên — không đóng giàn làm giảm gió (chỉ phương án hé) */
            const phuongAn = q > cap37 && khiCan ? [{ mo: true, qe: q }] : [{ mo: false, qe: Math.min(q, Math.max(cap37, 1)) }]; if (q > cap37 && moDuoc && !khiCan) phuongAn.push({ mo: true, qe: q });
            for (const pa of phuongAn) { if (pa.qe < X.floorQ * 0.98 && !pa.mo) continue;
              /* phía nóng ước theo lưu lượng danh định (như ô "Dự kiến sau chỉnh") — thận trọng, không bớt quạt khi chính app dự kiến nóng */
              const x = Math.max(xNongQ(k, q), pa.mo ? xGian(q) : 0);
              if (!chon || x < chon.x - 0.05) chon = { P: Pk, mo: pa.mo, x }; } }
          if (!chon) chon = { P: N, mo: false, x: 0, rong: true };
          const P = chon.P, vuot = planQ(P, h) > cap37, heGianCB = vuot && chon.mo === true;
          const kSan0 = (() => { for (let k = 1; k <= N.n; k++) if (planQ(mk(k), h) >= X.floorQ * 0.98) return k; return N.n; })();
          const kieu = chon.rong ? 'rb' : khiCan ? 'khi' : moDuoc && heGianCB ? 'san' : dir > 0 ? 'giu' : P.n < N.n ? 'bot' : kSan0 >= N.n ? 'duoiSan' : 'giuSo';
          const tatSuoi = !!N.suoi && meas.ga !== 'lanh' && !canSuoi(P, X);
          N = Object.assign({}, P, { quaGian: heGianCB, gianLanhCB: heGianCB, khongHeGian: vuot && !heGianCB, gianHe: heGianCB, suoi: !!N.suoi && !tatSuoi },
            P.n < goc.n || tatSuoi || heGianCB !== !!S.gianHe || !goc.keep ? { keep: false, fromModel: false } : {});
          if (heGianCB) R.gianLanhCB = true; if (P.n < goc.n) R.botQuatVach = { truoc: qOn, cap }; if (!N.keep) R.doiVach = true;
          const coLap = `lắp thêm ${CTX && CTX.ong ? 'ống' : 'cửa vách'} là cách bền`;
          const phan = P.n < goc.n ? `bớt còn ${P.n} quạt` : 'giữ số quạt';
          const tiep = heGianCB ? `, phần vượt qua giàn hé (bơm tắt) vì ${kieu === 'khi' ? 'khí đo đang ở mức theo dõi / khí độc cần lượng gió này' : 'đóng giàn thì gió tụt dưới sàn khí'} (sàn khí ưu tiên) — ⚠ đầu giàn lạnh; ${coLap}`
            : vuot ? `, đóng giàn (đầu giàn sẽ lạnh)${kieu === 'giu' ? (meas.ga === 'nong' || meas.ga === 'ratnong' ? ' — gà đang nóng nên không bớt quạt' : ' — số tính nóng nên không bớt quạt') : kieu === 'giuSo' ? ' — bớt quạt thì giữa chuồng nóng hơn' : kieu === 'duoiSan' ? ' — bớt quạt thì dưới sàn khí' : kieu === 'rb' ? ' — không có cách bớt quạt đạt các ràng buộc' : ''}: quạt chạy áp cao (> 37 Pa), gió thực ít hơn bảng, ~sức chứa cửa vách; ${coLap}` : ', đóng giàn';
          how = (how ? how + ' ' : '') + `Gió ${vn(qOn / 1000, 0)} nghìn m³/h vượt sức chứa cửa vách (~${vn(cap / 1000, 0)} nghìn): phần vượt phải đi qua giàn mà khí ngoài vào đầu giàn sẽ lạnh dưới mục tiêu −2°C — `
            + phan + tiep + (tatSuoi ? ', tắt sưởi (ở lượng gió này không sưởi vẫn đủ ấm)' : '') + (P.n < goc.n ? '; đo CO₂ / NH₃ sau chỉnh' : '') + '.';
          }
        }
      }
    }
    /* 27.7 soát v1 Chặn (lưới an toàn): gà không nóng, đang sưởi, cách cuối không còn làm mát (không tunnel / giàn / phun) mà ở lưu lượng này
       không sưởi thì khí dưới mục tiêu → không được tắt sưởi (mọi nhánh trước có thể đã tắt khi cách chạy còn là tunnel) */
    if (S.suoi && !N.suoi && (R.dirGa ?? side) <= 0 && N.fam !== 'tunnel' && !N.gian && !N.phun && canSuoi(N, X)) {
      N = Object.assign({}, N, { suoi: true, keep: false, fromModel: false });
      how = (how ? how + ' ' : '') + 'Giữ sưởi: gà không nóng và ở lượng gió này không sưởi thì chuồng tụt dưới mục tiêu (luật 8 chỉ tắt sưởi khi còn làm mát).';
    }
    /* 14.119 (anh duyệt 1/1/2027, R-G2 trong lượt kiểm): trời lạnh (ngoài < mục tiêu), ẩm đo > ẩm mục tiêu theo tuổi + 5% hoặc NH₃ 10–19,
       gà không nóng, không nồm (ẩm tuyệt đối ngoài < ẩm tuyệt đối ở mục tiêu; mục tiêu nhiệt = mục tiêu trên màn hình (ở ẩm đo; nóng do ẩm R-N11 thì ở 70%) — soát 1/1 v1 N5; ẩm dự kiến tính ở max(nhiệt đo, mục tiêu −0,5)), trạng thái khớp (R-N10), không làm mát, không khí độc
       → tăng gió 1 nấc, sưởi giữ mục tiêu, đo lại sau 15–20 phút. Trần = thấp hơn giữa mức máy sưởi còn giữ được mục tiêu và max(2 × sàn, 2 m³/h/kg).
       Nhiệt / ẩm neo số đo: hơi nước thật = (ẩm tuyệt đối đo − ngoài) × lưu lượng đang chạy (chuồng thật ẩm hơn mô hình, 14.118);
       nhiệt gà (+ nguồn khác) neo số đo khi không sưởi, đang sưởi thì theo mô phỏng không sưởi. */
    const rg2 = (() => {
      if (!st || R.khongKhopSuoi || khiCao || lechQuaLon || meas.rh == null || meas.rhUoc || S.fam === 'tunnel' || S.gian || S.phun) return null;
      /* soát v2 Chặn A: nhiệt giữ = mục tiêu ở ẩm SẼ ĐẠT sau thải ẩm (nguyên tắc "mục tiêu tính ở ẩm sau khi đã chạy"), không ở ẩm đo */
      const dir = R.dirGa ?? side, RHm = C.bird(d).RHm, Ts0 = C.target(d, RHm) - 0.5, nh3 = meas.nh3 != null && meas.nh3 >= 10 && meas.nh3 < 20;
      if (meas.ga === 'nong' || meas.ga === 'ratnong' || To >= Ts0 || !(RHl > RHm + 5 || nh3)) return null;
      const ahO = C.AH(To, RHo); if (ahO >= C.AH(Ts0, RHm)) return null;
      /* lưới 864 ca: gà đang lạnh theo số / theo gà (dir < 0) mà thêm gió thì lạnh thêm (máy sưởi đang chạy vẫn chưa đủ) → làm ấm trước, chỉ nhắc;
         nóng theo số (không phải nóng do ẩm R-N11) → luật nóng lo */
      if (dir !== 0 || meas.ga === 'lanh') { if (dir < 0 || meas.ga === 'lanh') R.rg2Cho = { rh: RHl, RHm, nh3 }; return null; }
      const UA = h.U * h.Aenv, q0 = planQ(S, h); if (!(q0 > 0)) return null;
      let Gb = (0.335 * q0 + UA) * (meas.t - To);
      /* đang sưởi: nhiệt gà theo mô phỏng không sưởi nhưng không cao hơn tổng nhiệt số đo cho phép (gồm cả sưởi) — soát v3 Chặn: mô hình tính dư nhiệt gà thì máy sưởi bị coi là còn dư */
      if (S.suoi) { try { const s0 = C.simulate(h, d, To, RHo, Object.assign({}, st, { suoi: false, gian_phi: 0 })); Gb = s0 && s0.t != null ? Math.min(Gb, (0.335 * q0 + UA) * (s0.t - To)) : 0; } catch (e) { Gb = 0; } }
      const W = Math.max(0, (C.AH(meas.t, RHl) - ahO) * q0), kwW = h.heater.kw == null ? 0 : h.heater.kw * 1000;
      const tranKg = tranAm(X), capV = sucChuaVach(h);
      /* soát v2 Chặn B: sức chứa cửa vách < 1 quạt — chỉ cho tăng trong hẹn giờ (chạy liên tục thì R-N8 đã chạy trước, không xét lại) */
      const capT = capV >= h.qv ? capV : h.qv * 0.98;
      const tinh = Ts => {
        const Tr = Math.max(meas.t, Ts), rhAt = q => Math.min(100, C.RHof(Tr, ahO + W / q)), need = q => Math.max(0, (0.335 * q + UA) * (Ts - To) - Gb);
        /* chưa có kW mà đang sưởi: không biết máy còn dư bao nhiêu → không tăng (luật đã chốt: chưa có kW sưởi thì giữ sàn) */
        let qSuoi = q0; if (need(q0) <= kwW && !(h.heater.kw == null && S.suoi)) { let a = q0, z = tranKg * 1.5; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (need(m) <= kwW) a = m; else z = m; } qSuoi = a; }
        const tran = Math.min(tranKg, qSuoi, capT), loai = tran >= tranKg * 0.999 ? 'kg' : tran >= capT * 0.999 ? 'cua' : 'suoi';
        let qGoal = tran; if (rhAt(tran) <= RHm) { let a = q0, z = tran; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (rhAt(m) <= RHm) z = m; else a = m; } qGoal = z; }
        if (nh3 && !(RHl > RHm + 5)) qGoal = tran;
        return { Ts, rhAt, need, tran, loai, qGoal };
      };
      /* ẩm sẽ đạt = max(ẩm mục tiêu, ẩm ở mức gió đích) → mục tiêu nhiệt ở ẩm đó; tính lại một lần */
      let a1 = tinh(Ts0), rhDat = RHm;
      /* soát v3 gợi ý: lặp có giảm chấn (trung bình hai vòng) để hội tụ, không dao động giữa hai giá trị */
      for (let i = 0; i < 8; i++) { const r2 = Math.max(RHm, a1.rhAt(Math.max(a1.qGoal, q0))); rhDat = i ? (rhDat + r2) / 2 : r2; a1 = tinh(C.target(d, rhDat) - 0.5); }
      return Object.assign({ dir, RHm, nh3, q0, W, kw: h.heater.kw, tranKg, capT, rhNow: RHl, rhDat }, a1);
    })();
    if (rg2) R.rg2 = rg2;
    /* 14.121: hệ số ẩm chuồng đo lúc này (chẩn đoán luôn hiện khi có ẩm đo + trạng thái cửa vách); đủ điều kiện (quy ước 14.120) thì cho lưu vào hồ sơ */
    if (st && meas.rh != null && !meas.rhUoc && S.fam !== 'tunnel' && !S.gian && !S.phun) {
      const qA = planQ(S, h), a = qA > 0 ? C.heSoAmDo(h, d, To, RHo, qA, meas.t, meas.rh) : null;
      if (a) {
        const ly = [];
        if (meas.rhNguon !== 'do') ly.push('ẩm trong chuồng chưa đo bằng máy (Kestrel)');
        if (src !== 'kestrel') ly.push('ẩm / nhiệt ngoài trời chưa đo bằng cùng máy Kestrel');
        if (p.mau) ly.push('hồ sơ đang là chuồng mẫu (lưu lượng quạt chưa đo)');
        if (S.suoi) ly.push('sưởi đang bật (không kiểm được lưu lượng bằng cân bằng nhiệt)');
        if (meas.rh < 50 || meas.rh > 95) ly.push('ẩm đo ngoài 50–95%');
        if (a.dA < 3) ly.push(`chênh ẩm tuyệt đối trong / ngoài ${vn(a.dA, 1)} g/m³ < 3 (ngoài trời ẩm / nồm — sai số lớn)`);
        let gioNghi = false;
        if (R.duoiFmin || !sim || sim.t == null) { ly.push('quạt biến tần dưới tần số tối thiểu / chưa mô phỏng được — lưu lượng thật chưa biết'); gioNghi = true; }
        else if (R.khongKhopSuoi || lechQuaLon || Math.abs(meas.t - sim.t) > 1.5) { ly.push('nhiệt đo lệch mô hình > 1,5°C (lưu lượng / trạng thái chưa chắc)'); gioNghi = true; }
        if (meas.hoiTun) { ly.push('gió vào qua đâu chưa rõ (bước 3)'); gioNghi = true; }
        if (a.k_do > 0 && a.sai / a.k_do > 0.25) ly.push(`sai số đo ±${vn(a.sai, 2)} quá 25% hệ số`);
        if (a.k_luu <= 1.005) ly.push(`chuồng không ẩm hơn mô hình (×${vn(a.k_do, 2)}) — không cần hệ số${p.am_chuong ? '; có thể xoá hệ số cũ ở Hồ sơ' : ''}`);
        R.amDo = Object.assign({ q: qA, du: ly.length === 0, lyDo: ly, gioNghi }, a);
      }
    }
    /* 27.7 (anh duyệt 28/12): đang sưởi, gà không nóng, khí đo không vượt ngưỡng theo dõi → gió không quá 2 × sàn (R-C4: trần thông gió thải ẩm = 2 × sàn, quy ước).
       Gió hơn mức này lúc trời lạnh chỉ tốn sưởi; khí đo (CO₂ ≥ 2.500 / NH₃ ≥ 10) thì giữ, theo luật khí. */
    /* chỉ khi thời tiết cần sưởi ở lưu lượng đang khuyên (canSuoi) và khí chuồng (không tính gió) chưa ấm hơn mục tiêu quá 1°C (quy ước):
       chuồng đã ấm thì việc là hạ nhiệt độ đặt sưởi, không cắt gió (cắt gió + sưởi → gà nóng) */
    if (!R.khongKhopSuoi && !khiCao && gas.lv === 0 && (R.dirGa ?? side) <= 0 && N.suoi && N.fam !== 'tunnel' && !N.gian && !N.phun && !N.quaGian && meas.t - (R.nongDoAm ? C.target(d, 70) : mt) <= 1 && planQ(N, h) > (rg2 ? Math.max(2 * X.floorQ, rg2.qGoal) : 2 * X.floorQ) * 1.02 && canSuoi(N, X)) {
      /* soát v2 Chặn: không cắt sâu tới mức mà không sưởi chuồng đã ấm hơn mục tiêu (cắt gió + giữ sưởi → gà nóng): bắt đầu ở 2 × sàn,
         tăng dần 15% / nấc (quy ước) tới khi ở lưu lượng đó vẫn cần sưởi (canSuoi); không có nấc nào thấp hơn đang khuyên thì giữ */
      const mk = q => { const t = timerFor(q, h, true); return Object.assign({}, N, t, { fam: t.T1 != null || t.n <= 1 ? 'toi_thieu' : 'chuyen_tiep', keep: false, fromModel: false }); };
      let q = rg2 ? Math.max(2 * X.floorQ, rg2.qGoal) : 2 * X.floorQ, Nb = mk(q);
      while (!canSuoi(Nb, X) && q < planQ(N, h)) { q *= 1.15; Nb = mk(Math.min(q, planQ(N, h))); }
      if (canSuoi(Nb, X) && okPlan(Nb, X) && planQ(Nb, h) < planQ(N, h) * 0.999) {
        R.giam2San = { truoc: planQ(N, h), sau: planQ(Nb, h), san: X.floorQ }; N = Nb;
        how = (how ? how + ' ' : '') + `Đang sưởi mà gió ~${vn(R.giam2San.truoc / 1000, 1)} nghìn m³/h, ${rg2 ? (rg2.rhAt(Math.max(2 * X.floorQ, rg2.qGoal)) <= rg2.RHm + 0.5 ? `quá mức cần để thải ẩm (~${vn(Math.max(2 * X.floorQ, rg2.qGoal) / 1000, 1)} nghìn)` : `quá trần thải ẩm (~${vn(Math.max(2 * X.floorQ, rg2.qGoal) / 1000, 1)} nghìn)`) : `quá 2 lần sàn khí (${vn(X.floorQ / 1000, 1)} nghìn)`} — giảm về ~${vn(R.giam2San.sau / 1000, 1)} nghìn m³/h (${rg2 ? 'R-G2' : 'R-C4: tối đa 2 × sàn'}${R.giam2San.sau > 2.1 * X.floorQ ? '; dừng ở mức sưởi vẫn cần chạy để chuồng không ấm quá' : ''}) để đỡ tốn sưởi; đo CO₂ / NH₃ sau chỉnh, CO₂ ≥ 2.500 thì tăng lại.`;
      }
    }
    if (rg2 && N.fam !== 'tunnel' && !N.gian && !N.phun) {
      const mkN = t => Object.assign({}, N, t);
      const qN = planQ(N, h), nacQ = q => Math.max(q * 1.3, q + 0.1 * h.qv);
      /* nấc dưới 10% gió đang chạy không đáng chỉnh ở trại (vài giây hẹn giờ) — quy ước */
      if (!R.giam2San && !R.duoiFmin && qN < rg2.qGoal / 1.1) {
        const qT = Math.min(rg2.qGoal, nacQ(Math.max(qN, rg2.q0)));
        /* không biến tần: số quạt nguyên — lấy nấc thiết bị lớn nhất không vượt trần (sưởi / 2 m³/h/kg / cửa vách); không có thì không tăng */
        const mkB = t => Object.assign({}, N, t, { fam: t.T1 != null || t.n <= 1 ? 'toi_thieu' : 'chuyen_tiep', keep: false, fromModel: false, quaGian: false, gianHe: false });
        const kwG = h.heater.kw == null ? 0 : h.heater.kw * 1000, Nb0 = [mkB(timerFor(qT, h)), mkB(timerFor(qT, h, true))].find(P => planQ(P, h) <= rg2.tran * 1.02 && planQ(P, h) > qN * 1.01 && rg2.need(planQ(P, h)) <= Math.max(kwG, rg2.need(rg2.q0)));
        const heat = !!Nb0 && rg2.need(planQ(Nb0, h)) > 500 && h.heater.kw !== 0, Nb = Nb0 && Object.assign({}, Nb0, { suoi: !!N.suoi || heat });
        if (Nb && okPlan(Object.assign({}, Nb, { quaGian: false, gianHe: false }), X)) {
          R.rg2.tang = { truoc: qN, sau: planQ(Nb, h), batSuoi: heat && !N.suoi, kwCan: rg2.need(planQ(Nb, h)) / 1000 }; N = Nb;
        }
      }
      /* nấc thiết bị kế tiếp vượt trần (không biến tần) cũng là chạm trần */
      const qNow = planQ(N, h), nextUp = planQ(mkN(timerFor(Math.max(qNow * 1.02, qNow + 0.05 * h.qv), h)), h);
      R.rg2.chamTran = rg2.rhAt(qNow) > rg2.RHm + 0.5 && (qNow >= rg2.tran * 0.9 || nextUp > rg2.tran * 1.02);
      R.rg2.qNow = qNow; R.rg2.nextUp = nextUp;
      /* không biến tần: chưa tới trần mà nấc quạt kế tiếp vượt — giới hạn là bước quạt, không phải trần / nền (soát v1 N3) */
      if (R.rg2.chamTran && qNow < rg2.tran * 0.9) R.rg2.loai = 'buoc';
      const g = R.rg2, kgQ = q => vn(q / (h.N * C.bird(d).m), 2), lyDo = `${g.rhNow > g.RHm + 5 ? `chuồng ẩm ${vn(g.rhNow, 0)}% (ẩm mục tiêu tuổi này ${vn(g.RHm, 0)}%)` : ''}${g.rhNow > g.RHm + 5 && g.nh3 ? ', ' : ''}${g.nh3 ? `NH₃ ${vn(meas.nh3, 0)} ppm` : ''}`;
      if (g.tang) how = (how ? how + ' ' : '') + `Trời lạnh mà ${lyDo} → tăng gió 1 nấc lên ~${vn(g.tang.sau / 1000, 1)} nghìn m³/h (${kgQ(g.tang.sau)} m³/h/kg)${g.tang.batSuoi ? ', bật sưởi' : ''}, sưởi giữ ~${vn(g.Ts + 0.5)}°C (mục tiêu khi ẩm về ~${vn(g.rhDat, 0)}%)${g.tang.kwCan >= 1 ? ` (ước cần ~${vn(g.tang.kwCan, 0)} kW)` : ''}; đo lại sau 15–20 phút.`
        + (g.qGoal > g.tang.sau * 1.01 && !g.chamTran && g.rhDat <= g.RHm + 0.5 ? ` Đủ gió thải ẩm ở ~${vn(g.qGoal / 1000, 1)} nghìn m³/h (ẩm về ~${vn(g.RHm, 0)}%).` : '');
      if (g.chamTran) how = (how ? how + ' ' : '') + `${g.tang ? 'Sau nấc này' : `Ẩm ${vn(g.rhNow, 0)}%:`} gió thải ẩm đã ở mức cao nhất cho phép (${g.qNow >= g.tran * 0.9 ? `đang ~${vn(g.qNow / 1000, 1)} nghìn m³/h, trần ~${vn(g.tran / 1000, 1)} nghìn` : `trần ~${vn(g.tran / 1000, 1)} nghìn m³/h; không biến tần, nấc quạt kế tiếp ~${vn(g.nextUp / 1000, 1)} nghìn vượt trần`}), ẩm dự kiến ở mức này còn ~${vn(g.rhAt(g.qNow), 0)}% (mục tiêu ẩm ${vn(g.RHm, 0)}%) — `
        + (g.loai === 'buoc' ? `ở ~${vn(g.tran / 1000, 1)} nghìn m³/h ẩm về được ~${vn(g.rhAt(g.tran), 0)}% — giới hạn ở bước quạt (không biến tần): lắp biến tần cho 1–2 quạt để chạy được mức giữa.`
          : g.loai === 'suoi' ? (g.kw == null ? (S.suoi ? 'đang sưởi mà chưa có thông số máy sưởi (kW) nên giữ gió — ghi kW sưởi ở Hồ sơ.' : 'chưa có thông số máy sưởi (kW) nên chỉ tăng gió tới mức không cần sưởi — ghi kW sưởi ở Hồ sơ.') : `giới hạn ở máy sưởi ${vn(g.kw, 0)} kW — thải ẩm tới ~${vn(Math.min(g.tranKg, g.capT) / 1000, 1)} nghìn m³/h cần ~${vn(g.need(Math.min(g.tranKg, g.capT)) / 1000, 0)} kW.`)
          : g.loai === 'cua' ? `giới hạn ở sức chứa cửa vách (~${vn(g.capT / 1000, 0)} nghìn m³/h) — lắp thêm cửa / ống.`
          : 'đã tới trần thải ẩm (2 m³/h/kg hoặc 2 × sàn) — ẩm do nền / núm uống / mật độ: kiểm núm uống rò, đảo / thay nền ướt.')
        + (g.loai !== 'kg' && g.rhAt(Math.min(g.tranKg, g.capT)) > g.RHm + 0.5 ? ` Ở cả mức ${vn(Math.min(g.tranKg, g.capT) / 1000, 1)} nghìn m³/h ẩm vẫn ~${vn(g.rhAt(Math.min(g.tranKg, g.capT)), 0)}% — ẩm do nền / núm uống / mật độ: kiểm núm uống rò, đảo / thay nền ướt.` : '');
    }
    if (R.rg2Cho) how = (how ? how + ' ' : '') + `${R.rg2Cho.rh > R.rg2Cho.RHm + 5 ? `Chuồng ẩm ${vn(R.rg2Cho.rh, 0)}% (ẩm mục tiêu ${vn(R.rg2Cho.RHm, 0)}%)` : `NH₃ ${vn(meas.nh3, 0)} ppm`} nhưng gà đang lạnh — làm ấm trước; đủ ấm rồi mới tăng gió thải ẩm (đo lại sau 15–20 phút).`;
    /* 28.3 mục 1 (soát lưới): trạng thái không khớp — không dùng lưu lượng đã khai để đổi số quạt / giàn theo sức chứa cửa vách hay cắt gió khi sưởi
       (hai khối trên đã bỏ qua); các bước chỉnh theo số đo (1 nấc) vẫn giữ. Báo và kiểm 6 điểm. */
    if (R.khongKhopSuoi) how = `Trạng thái không khớp: giữ ${vn(meas.t)}°C ở ~${vn(R.khongKhopSuoi.q / 1000, 0)} nghìn m³/h cần ~${vn(R.khongKhopSuoi.need, 0)} kW sưởi, máy ${vn(R.khongKhopSuoi.kw, 0)} kW chạy hết cũng chỉ tới ~${vn(R.khongKhopSuoi.tMax)}°C — gió thực ít hơn đã khai (quạt yếu / không quay / cửa kẹt) hoặc nhiệt kế gần sưởi. Kiểm 6 điểm rồi đo lại trước khi đổi giàn / số quạt theo lưu lượng.` + (how ? ' ' + how : '');
    /* 28.2: bước sau (bớt quạt theo sức chứa cửa vách / giảm gió khi sưởi) đã đổi cách "giữ" → bỏ câu "giữ cách đang chạy" cho khỏi ngược bảng */
    if (!N.keep && (R.botQuatVach || R.giam2San || R.doiVach || (R.rg2 && R.rg2.tang))) how = how.replace('Số đo trong vùng tối ưu — giữ cách đang chạy (vùng đệm).', 'Số đo trong vùng tối ưu.');
    /* 27.7: giữ sưởi mà khí chuồng (không tính gió) đã ấm hơn mục tiêu > 1°C → nhắc hạ nhiệt độ đặt sưởi (không tắt hẳn, không tăng gió để làm mát khi đang sưởi) */
    if (N.suoi && !R.khongKhopSuoi && (R.dirGa ?? side) <= 0 && meas.t - (R.rg2 ? R.rg2.Ts + 0.5 : R.nongDoAm ? C.target(d, 70) : mt) > 1) R.haSuoi = true;
    /* dòng cửa vách cho cách chạy không lấy từ mô hình: tính theo đúng lưu lượng của cách đó */
    if (!N.fromModel && N.fam !== 'tunnel') N.cua = C.inlets(h, (N.T1 && N.T2 != null) ? planQ(Object.assign({}, N, { T1: null, T2: null }), h) : Math.max(planQ(N, h), 1));
  } else {
    /* chưa ghi trạng thái: cách của mô hình vẫn phải đạt ràng buộc theo số đo (vd ẩm giữa chuồng > 85% → không giàn) */
    if (!okPlan(M, X)) { const r = repair(M, X, M); N = Object.assign({}, r.P, { fromModel: false }); how = 'Cách chạy theo mô hình chưa đạt ràng buộc với số đo — ' + r.why.join(', ') + '.'; }
    /* soát 14.99 v1 N2: chưa ghi trạng thái mà gà khác số → bảng mô hình không được đi ngược gà (gà nóng: không sưởi; gà lạnh: không giàn / phun) */
    /* gà nóng (theo số hoặc theo gà) mà bảng mô hình có sưởi → bỏ sưởi (soát 14.99 v3 C2) */
    { const gsH = meas.ga ? { lanh: -1, dat: 0, nong: 1, ratnong: 1 }[meas.ga] : null;
      if (N.suoi && (gsH > 0 || (side > 0 && gsH !== -1))) { X.side = 1; const r = repair(Object.assign({}, N, { suoi: false }), X, M); N = Object.assign({}, r.P, { fromModel: false });
        if (N.fam !== 'tunnel') N.cua = C.inlets(h, (N.T1 && N.T2 != null) ? planQ(Object.assign({}, N, { T1: null, T2: null }), h) : Math.max(planQ(N, h), 1));
        R.howGa = 'Gà / số đo đang nóng — bỏ sưởi khỏi bảng mô hình.'; how = (how ? how + ' ' : '') + R.howGa; } }
    if (meas.ga) { const gs = { lanh: -1, dat: 0, nong: 1, ratnong: 1 }[meas.ga];
      if (gs !== side && gs !== 0 && ((gs > 0 && N.suoi) || (gs < 0 && (N.gian || N.phun || N.fam === 'tunnel')))) {
        X.side = gs; let P0 = Object.assign({}, N, gs > 0 ? { suoi: false } : { gian: false, phun: false, gianInfo: null }, gs < 0 && N.fam === 'tunnel' ? { fam: 'chuyen_tiep', hz: 50 } : {});
        /* về cửa vách: số quạt trong sức chứa cửa vách (soát 14.99 v3 N1) */
        if (P0.fam === 'chuyen_tiep') while (P0.n > 1 && planQ(P0, h) > h.inletCapQ * 1.05) P0 = Object.assign({}, P0, { n: P0.n - 1 });
        const r = repair(P0, X, M);
        N = Object.assign({}, r.P, { fromModel: false }); if (N.fam !== 'tunnel') N.cua = C.inlets(h, (N.T1 && N.T2 != null) ? planQ(Object.assign({}, N, { T1: null, T2: null }), h) : Math.max(planQ(N, h), 1));
        R.howGa = `Gà ${gs > 0 ? 'có dấu hiệu nóng — bỏ sưởi' : 'dồn cục — bỏ làm mát / tunnel'} khỏi bảng mô hình.`; how = (how ? how + ' ' : '') + R.howGa; } }
  }
  if (!S && side !== 0) {
    const contra = side < 0 ? (M.fam === 'tunnel' || M.gian || M.phun) : M.suoi;
    if (contra) how = 'Bảng mô hình (theo thời tiết ngoài) ngược phía số đo — ghi trạng thái đang chạy (bước 3) để app tính bước chỉnh.' + (R.howGa ? ' ' + R.howGa : '');
  }
  /* 14.99 việc 3: phân rã giới hạn khi số đo nóng ≥ 🟠 — khí hậu / chuồng theo hồ sơ / phần lệch thực tế (đo − mô hình cùng cách chạy) */
  if (lvT.phia === 'nong' && LV[lvT.muc][2] >= 2 && h.fans.n > 0) {
    try { R.gh = C.gioiHan(h, d, To, RHo); } catch (e) { R.gh = null; }
    if (R.gh) {
      /* thiếu thông số chuồng → phần chuồng và phần thực tế không tính (không dùng số mặc định như số thật — soát 14.99 v1 N3) */
      const thieu = h.missing.filter(k => k !== 'may_suoi.kw' && k !== 'cua_vach.so_luong').map(k => MISS[k] || k);
      const kh = Math.max(0, R.gh.kh.lech - up), ch = R.gh.chuong && !thieu.length ? Math.max(0, R.gh.chuong.lech - up - kh) : null;
      let tt = null;
      if (!thieu.length && S0 && sim && sim.t != null && !R.duoiFmin && !(S0.suoi && sim.mode === 'tunnel')) { const a = tai(sim, S0.fam);
        if (a.t != null) { const cnM = C.feel(a.t, R.vDo ? R.v : a.v, d), mtM = C.target(d, a.rh); tt = (cn - mt) - (cnM - mtM); } }
      R.phanRa = { kh, ch, tt, thieu };
      /* phần lệch thực tế > 1,5°C (quy ước, trùng ngưỡng chẩn đoán) → kiểm 6 điểm trước khi kết luận "hết thiết bị";
         chỉ khi đang chạy tunnel và không nghi nhập sai trạng thái (soát 14.99 v1 N4) */
      R.canKiem = !isQuick && tt != null && tt > 1.5 && S0.fam === 'tunnel' && !(dg && dg.goi_y.includes('kiem_lai_trang_thai_hoac_so_do'));
    }
  }
  /* gà nóng hơn số tính mà tunnel đang chạy tối đa → nghi gió tới gà yếu (quạt) → kiểm 6 điểm trước khi nói "hết thiết bị" (soát 14.99 v1 N1) */
  if (R.ga && !R.ga.khop && R.ga.side > 0 && R.gaMax && S0 && S0.fam === 'tunnel' && S0.n >= h.fans.n && (S0.hz || 50) >= 48 && !isQuick) { R.canKiem = true; R.phanRa = R.phanRa || { kh: 0, ch: null, tt: null }; R.k6Ga = true; }
  /* 14.99 việc 2: mức theo gà — khớp số thì chỉ nâng (🥵); khác số thì phía theo gà, ít nhất 👁 (🥵: 🟠 khi số đạt, 🔴 khi số nóng / ngược) */
  R.lvSo = R.lv;
  if (meas.ga) {
    if (!R.ga) { const gs = { lanh: -1, dat: 0, nong: 1, ratnong: 1 }[meas.ga]; R.ga = { muc: meas.ga, side: gs, khop: gs === side };
      if (!R.ga.khop) how = (how ? how + ' ' : '') + (isQuick ? 'Hành vi gà khác số tính — chuyển sang kiểu "Đủ" và ghi cách đang chạy để app tính nấc chỉnh theo gà.' : 'Hành vi gà khác số tính — ghi cách đang chạy (bước 3) để app tính nấc chỉnh theo gà.'); }
    const lvGa = { lanh: { muc: 'theo_doi', phia: 'lanh' }, dat: null, nong: { muc: 'theo_doi', phia: 'nong' }, ratnong: { muc: side === 0 ? 'can_chu_y' : 'khan', phia: 'nong' } }[meas.ga];
    if (lvGa) {
      const iN = LV[lvT.muc][2], iG = LV[lvGa.muc][2];
      if (R.ga.khop) { if (iG > iN) R.lv = Object.assign({}, R.lv, { muc: LV_BY[Math.max(iG, gas.lv)], phia: lvGa.phia, gasLead: gas.lv > iG }); }
      else R.lv = Object.assign({}, R.lv, { muc: LV_BY[Math.max(iG, gas.lv)], phia: lvGa.phia, gasLead: gas.lv > iG, theoGa: true });
    }
  }
  /* câu "luật 6" ở việc cần làm chỉ khi thêm 1 quạt tunnel thật sự vướng đầu giàn (soát 14.99 v3 N2) */
  R.luat6Thuc = !!(S0 && S0.fam === 'tunnel' && S0.n < h.fans.n && hardCheck(Object.assign({}, S0, { n: S0.n + 1 }), X).includes('dau_gian_lanh'));
  N = nguongGian(N, { h, d, To, RHo, meas, S: S0 });
  R.N = N; R.S = S0; R.how = how;
  R.rows = rows(S0, N, rec);
  /* nấc chỉnh theo gà nhỏ hơn ngưỡng so (15 s / 2 Hz) vẫn phải hiện là "đổi" (soát 14.99 v1) */
  if (S0 && R.ga && !R.ga.khop && !sameRun(N, S0) && !R.rows.some(r => r.doi)) { const q = R.rows.find(r => r.key === 'quat'); if (q) q.doi = true; }
  R.M = M; R.khacMoHinh = S0 ? rows(S0, M, rec).some(r => r.doi) : null;
  return R;
}

/* "hết thiết bị" chỉ khi trạng thái ghi đang chạy tối đa thật (cùng điều kiện atMax); R.maxed do luật 6 là giới hạn khí hậu (soát UI vòng 3) */
const hetTB = R => !!R.S && R.S.fam === 'tunnel' && R.S.n >= R.h.fans.n && (R.S.hz || 50) >= 48 && ((R.S.gian && (kieuGian(R.S) !== 'hg' || (!R.meas.rhUoc && R.meas.rh > 85))) || R.S.phun || R.To < 28);
const toiDa = R => !!R.S && !R.canKiem && (R.lv.cham_tran || (R.maxed && hetTB(R)));
/* Giới hạn ngoài vận hành (anh duyệt 25/12, 14.108): thiết bị đang chạy tối đa, không còn bước đổi, gà nóng ≥ 🟠 khớp số,
   không do khí độc, không phải ca kiểm 6 điểm → không báo 🔴 vận hành; nhãn theo nguyên nhân chính (lõi phanLoaiGioiHan). Mức gà vẫn hiện. */
const LV_GH = { khi_hau: '🌡 Giới hạn thời tiết', chuong: '🏠 Giới hạn chuồng / thiết bị' };
const gioiHanLoai = R => {
  const lv = R.lv;
  /* "tối đa" gồm cả: đang chạy đúng cách tốt nhất của mô hình tunnel mà mô hình đã chạm trần (vd giàn bật / tắt vì trần ẩm 85%, gió ở trần theo tuổi) */
  const dungMoHinh = !!R.S && R.khacMoHinh === false && !!R.rec.cham_tran && famOf(R.rec.che_do) === 'tunnel';
  if (lv.phia !== 'nong' || lv.gasLead || gasLevel(R.meas.co2, R.meas.nh3).lv >= 2 || R.canKiem || !R.phanRa || (R.ga && !R.ga.khop) || LV[lv.muc][2] < 2 || !(toiDa(R) || dungMoHinh) || R.rows.some(r => r.doi)) return null;
  return C.phanLoaiGioiHan(R.cn - R.mt - C.upperBand(R.d), R.phanRa.kh, R.phanRa.ch);
};
const qlDanShown = R => toiDa(R) && R.lv.phia === 'nong' && LV[R.lv.muc][2] >= 2 && R.d >= 14;
/* ---------- Kết quả 3 tầng (14.94) ---------- */
/* Việc cần làm (lời của trại): khí và câu kiểm (lạnh / hết thiết bị) không bao giờ bị cắt; các dòng bảng phải đổi
   chiếm chỗ còn lại tới 3 việc, thừa thì gộp một dòng (soát 24/12 vòng 1 mục 1) */
function viec(R) {
  const lv = R.lv, N = R.N, d = R.d, m = R.meas, khi = [], kiem = [];
  const K = R.khi;
  if (m.co2 != null && m.co2 >= 2500) khi.push(m.co2 >= 3000
    ? (K ? `CO₂ ≥ 3.000: khí độc ưu tiên trước nhiệt — tăng gió ngay theo bảng${K.tungNac ? ' (1 nấc vì gà con thiếu sưởi)' : ''}, đo lại CO₂ sau 10 phút.` : 'CO₂ ≥ 3.000: rút thời gian nghỉ / thêm quạt ngay — ghi cách đang chạy (bước 3) để app tính lưu lượng cần.')
    : 'CO₂ 2.500–3.000: đạt chuẩn, theo dõi; đo lại cuối pha quạt nghỉ.');
  if (m.nh3 != null && m.nh3 >= 10) khi.push(m.nh3 >= 20 ? (K && K.nh3Tran ? 'NH₃ ≥ 20: gió đã ở trần thải ẩm (2 × sàn hoặc 2 m³/h/kg) — xử lý nền ướt, máng uống rò nước; thông gió một mình thường không đủ.' : 'NH₃ ≥ 20: tăng 1 nấc gió (bảng) và xử lý nền ướt, máng uống rò nước — thông gió một mình thường không đủ.')
    : d <= 14 && m.co2 != null && m.co2 >= 3000 ? 'NH₃ + CO₂ cao → thiếu thông gió: tăng thời gian bật.' : 'NH₃ cao: xử lý nền ướt, máng uống, rò nước.');
  if (K && K.khongSuoi && K.tungNac) kiem.push('Chuồng không có máy sưởi: tăng gió đẩy khí làm gà lạnh hơn — tăng từng nấc, xem gà có dồn cục không, đo lại CO₂ sau 10 phút.');
  else if (K && K.sk && K.sk.kw == null && N.suoi) kiem.push('Bật sưởi khi tăng gió đẩy khí — chưa có thông số kW máy sưởi nên app chưa biết đủ hay thiếu; xem gà có dồn cục không.');
  else if (K && K.sk && K.sk.thieuC > 0.5) kiem.push(`Sưởi không đủ khi tăng gió: gà lạnh hơn mục tiêu ~${vn(K.sk.thieuC)}°C trong lúc đẩy khí — giới hạn thiết bị: thiếu sưởi; giảm dần gió khi CO₂ về dưới 3.000.`);
  else if (K && K.sk && K.sk.conDu && N.suoi) kiem.push(`Tăng gió đẩy khí cần thêm ~${vn(K.sk.need / 1000, 0)} kW sưởi — kiểm máy sưởi còn dư công suất không (máy ${vn(K.sk.kw, 0)} kW đang chạy); gà dồn cục thì giảm 1 nấc gió.`);
  if (K && K.chanDoan) kiem.push('Lưu lượng đang chạy theo tính toán đủ giữ CO₂ dưới 3.000 mà đo vẫn cao → quạt thực cấp ít hơn khai báo: kiểm quạt bẩn / dây curoa chùng, cửa vách kẹt đóng, hẹn giờ có chạy không, máy sưởi rò khói.');
  const changed = R.rows.filter(r => r.doi), maxedHot = lv.phia === 'nong' && toiDa(R), luat6 = lv.phia === 'nong' && !!R.S && R.maxed && !toiDa(R) && !R.canKiem && !(R.ga && !R.ga.khop) && R.luat6Thuc;
  if (R.giuSuoi && lv.phia === 'lanh') kiem.push('Tính theo thời tiết thì không cần sưởi mà gà vẫn lạnh → giữ sưởi; kiểm gió lùa, chuồng hở, nhiệt kế (tầm lưng gà, không gần sưởi).');
  else if (lv.phia === 'lanh' && N.gioiHanGian && N.gian) kiem.push(gioiHanGianTxt(d));
  else if (lv.phia === 'lanh' && (N.gian || N.phun)) kiem.push('Gà lạnh khi đang làm mát: chỉnh giàn / phun theo bảng; không bật sưởi khi giàn / phun đang chạy (luật 8); kiểm gió lùa.');
  else if (lv.phia === 'lanh') kiem.push(d < 10 ? `Gà con bị lạnh — kiểm sưởi chạy đủ chưa, quây úm, gió lùa; xem gà có dồn cục không.${N.T1 ? ' Quạt chạy đúng hẹn giờ trong bảng.' : ''}` : 'Gà bị lạnh — kiểm gió lùa, chuồng hở.');
  else if (maxedHot) kiem.push('Đã hết khả năng thiết bị — giữ chạy tối đa như bảng' + (qlDanShown(R) ? '; áp dụng quản lý đàn khi nóng.' : '.'));
  if (R.meas.rhUoc && R.meas.rh > 80 && (N.gian || N.phun || (R.S && (R.S.gian || R.S.phun)) || (lv.phia === 'nong' && R.To >= 28 && R.h.pad.area > 0))) kiem.push(`Ẩm chưa đo (ước tính ~${vn(R.meas.rh, 0)}%) gần trần 85% của luật giàn — đo nhiệt kế khô–ướt: 85–90% bơm giàn chỉ bật / tắt theo nhiệt (không liên tục), trên 90% tắt giàn.`);
  if (N.gian && N.gianInfo && N.gianInfo.am_85_90) kiem.push('Ẩm chuồng 85–90% do ẩm ngoài cao: bơm giàn chỉ bật / tắt theo nhiệt đầu quạt (không liên tục), không tắt quạt nào khi giàn chạy; giàn phải khô hẳn ít nhất 1 lần/ngày; tối / đêm ngoài dưới 28°C thì tắt giàn.');
  if (R.giuGianGa) kiem.push('Gà có dấu hiệu nóng mà số đo chưa tới mốc bật giàn của gà nhỏ (khí > mục tiêu + 2,8°C) — giữ giàn đang chạy vì thêm quạt quá trần gió theo tuổi không mát thêm; kiểm nhiệt kế, theo dõi gà đầu giàn.');
  if (R.capHit && lv.phia === 'nong' && N.fam === 'tunnel' && !(N.gian || N.phun)) kiem.push(`Gió đã ở trần có ích theo tuổi (~${vn(tranGio(R.h, d), 2)} m/s, UGA / gió bão hòa): thêm quạt không làm gà mát thêm — ${R.To >= 28 ? 'làm mát bằng giàn / phun khi đủ điều kiện luật giàn' : 'ngoài dưới 28°C chưa dùng giàn'}; chuồng nóng hơn tính thì kiểm 6 điểm.`);
  if (R.canKiem && lv.phia === 'nong') kiem.push(R.phanRa.tt != null ? `Chuồng nóng hơn tính ~${vn(R.phanRa.tt)}°C với cách đang chạy — kiểm 6 điểm thiết bị trước khi kết luận (mục "Kiểm 6 điểm" bên dưới).` : 'Gà nóng mà tunnel đã chạy hết — kiểm 6 điểm thiết bị (quạt yếu, curoa, cửa chớp, giàn, khí đi tắt) trước khi kết luận.');
  if (R.l6 && lv.phia !== 'lanh') kiem.push(R.l6.do ? `Đầu giàn lạnh hơn mục tiêu ${vn(-R.l6.lech)}°C nhưng giảm gió thì gà nóng hơn — chạy ${R.l6.n} quạt tunnel, xem gà đầu giàn có dồn tụm không.` : `Đo nhiệt và gió ở đầu giàn bằng Kestrel (tầm lưng gà): app ước tính đầu giàn lạnh hơn mục tiêu ${vn(-R.l6.lech)}°C.`);
  else if (luat6) kiem.push('Không còn bước chỉnh qua được ràng buộc (luật 6: gió ngoài mát làm gà đầu giàn lạnh) — đo nhiệt đầu giàn để chắc; đây là giới hạn khí hậu, không phải thiếu quạt.');
  const cho = Math.max(1, 3 - khi.length - kiem.length);
  const doi = changed.length <= cho ? changed.map(r => ({ t: `${r.name}: ${r.nen}.`, doi: true }))
    : [...changed.slice(0, cho - 1).map(r => ({ t: `${r.name}: ${r.nen}.`, doi: true })), { t: (cho > 1 ? 'Chỉnh thêm — ' : 'Chỉnh — ') + changed.slice(cho - 1).map(r => `${r.name}: ${r.nen}`).join('; ') + '.', doi: true }];
  const out = [...khi.map(t => ({ t })), ...doi, ...kiem.map(t => ({ t }))];
  if (!out.length) out.push(N.keep || R.S ? { t: 'Giữ cách đang chạy.', doi: true } : { t: `Chạy theo bảng: ${R.rows[0].nen} · ${quatTxt(N)}.` });
  if (changed.length && !R.quick) out.push({ t: 'Chỉnh xong chờ ≥ 10 phút (tunnel ≥ 5 phút), đo lại cùng chỗ.' });
  return out;
}
/* câu việc cho tin gửi: bỏ các dòng đổi khi tin đã có dòng "Đổi: …" */
const actionText = (R, boDoi) => viec(R).filter(x => !(boDoi && x.doi)).map(x => x.t).join(' ');
/* câu đầu tin gửi (soát chữ 27/12): không lặp "đã hết khả năng thiết bị"; việc đổi nằm ở dòng "Đổi:" thì nói rõ thay vì mở đầu bằng "Chỉnh xong chờ…" */
function dauTin(R) {
  let t = actionText(R, !!R.S);
  const coDoi = !!R.S && R.rows.some(r => r.doi);
  if (coDoi && /^Chỉnh xong chờ/.test(t)) t = 'chỉnh theo dòng "Đổi" bên dưới. ' + t;
  return t;
}
/* 27.6 (anh duyệt 28/12): nói lý do cụ thể thay vì "(sàn khí / giàn / đầu giàn)" chung chung */
function lyDoSua(R) {
  let b = [];
  try { b = R.S && R.X ? hardCheck(R.S, R.X) : []; } catch (e) { b = []; }
  if (b.includes('ga_con_tunnel') && R.N && R.N.suoi) b = b.filter(k => k !== 'suoi_khi_lam_mat');
  const ds = [...new Set(b.map(k => BADTXT[k] || (k.startsWith('gian') || k === 'khong_co_phun' ? 'giàn / phun trái luật giàn' : k === 'hen_gio_bat_ngan' ? 'hẹn giờ bật ngắn hơn 45 giây' : null)).filter(Boolean))];
  if (R.duoiFmin) ds.push('quạt cửa vách dưới Hz tối thiểu');
  if (R.giam2San) ds.push('thừa gió khi đang sưởi');
  return ds.length ? ': ' + ds.join('; ') : ' (xem dòng "Đổi")';
}
/* Kết luận 4 ô: đạt / chưa đạt × giống / khác khuyến cáo */
function ketLuan(R) {
  const dat = R.lv.muc === 'trong_muc_tieu', changed = R.rows.some(r => r.doi);
  if (!R.S) return R.quick ? 'Lượt nhanh — chưa ghi cách đang chạy; bảng là cách chạy theo mô hình.' : 'Chưa ghi cách đang chạy — bảng là cách chạy theo mô hình.';
  if (dat) return changed ? 'Nhiệt đạt nhưng cách chạy cần sửa' + lyDoSua(R) + '.' : R.khacMoHinh ? 'Giữ được — cách đang chạy khác mô hình nhưng gà đang đạt.' : 'Cách đang chạy đúng khuyến cáo.';
  if (!changed && R.canKiem) return 'Chuồng nóng hơn số tính — kiểm thiết bị (6 điểm) trước khi kết luận giới hạn.';
  const gl = gioiHanLoai(R);
  if (gl) return gl === 'khi_hau' ? 'Vận hành đúng, thiết bị đã tối đa — phần còn nóng chủ yếu do thời tiết (nhiệt kế ướt cao), không phải lỗi vận hành.'
    : 'Vận hành đúng, thiết bị đã tối đa — phần còn nóng chủ yếu do chuồng / thiết bị (chiều dài, mật độ, số quạt, giàn): xem mục Giới hạn để biết đầu tư gì.';
  if (!changed) return toiDa(R) ? 'Đang chạy tối đa thiết bị mà chưa đạt.' : R.maxed ? 'Chưa đạt, không còn bước chỉnh qua được ràng buộc — theo dõi, đo lại.' : 'Cách đang chạy giữ nguyên — theo dõi, đo lại.';
  return 'Cách đang chạy cần chỉnh.';
}
/* Trạng thái lõi từ một cách chạy */
const stOf = P => ({ mode: P.fam, so_quat: P.n, hz: P.hz || 50, T1: P.T1, T2: P.T2, gian: !!P.gian && !P.phun, phun: !!P.phun, suoi: !!P.suoi, gian_phi: phiGian(P) });
/* Số mô hình ở đúng vị trí đánh giá mức (đầu quạt khi tunnel, giữa chuồng khi cửa vách) */
const tai = (sm, fam) => fam === 'tunnel' ? { t: sm.dau_quat, rh: sm.rh_dau_quat, v: sm.gio } : { t: sm.t, rh: sm.rh, v: sm.gio };
/* Ghép số đo: độ lệch (đo − dự báo) ở cách đang chạy coi như giữ nguyên khi đổi cách (quy ước) */
function neo(R) {
  if (!R.S || !R.sim || R.sim.t == null || R.S.suoi || R.duoiFmin) return null;
  if (R.dg && R.dg.goi_y.includes('kiem_lai_trang_thai_hoac_so_do')) return null;
  const a = tai(R.sim, R.S.fam); if (a.t == null) return null;
  return { dT: R.Tl - a.t, dRH: R.rhMt - a.rh, vS: a.v };
}
/* thiếu thông số làm số dự báo thành số mặc định → không ra số (CLAUDE.md: không dùng mặc định như số thật) */
function thieuDuBao(R) {
  const m = R.h.missing.filter(k => k !== 'may_suoi.kw' && k !== 'cua_vach.so_luong').map(k => MISS[k] || k), p = R.p;
  if (p.fog && (blank(p.fog_cap) || blank(p.fog_lpm))) m.push('cấp béc / lưu lượng béc phun sương');
  return m;
}
/* làm mát của cách chạy P chạy liên tục được không (hẹn giờ / phun theo cấp thì số trung bình nằm giữa bật và tắt) */
const lamMatLienTuc = P => !(P.gian || P.phun) || !P.gianInfo || P.gianInfo.kieu === 'gian_lien_tuc' || (P.gianInfo.phi != null && P.gianInfo.phi >= 0.98);
function duBao(R, P, nn) {
  if (P.suoi) return null;
  const sm = C.simulate(R.h, R.d, R.To, R.RHo, stOf(P)); if (sm.t == null) return null;
  const b = tai(sm, P.fam); if (b.t == null) return null;
  const T = b.t + (nn ? nn.dT : 0), rh = Math.max(0, Math.min(100, b.rh + (nn ? nn.dRH : 0)));
  const v = R.vDo && nn ? (nn.vS > 0 ? R.v * b.v / nn.vS : b.v) : b.v;
  const mt = C.target(R.d, rh), cn = C.feel(T, v, R.d), lv = C.level(cn - mt, R.d, false);
  return { t: T, rh, v, mt, cn, lv };
}
/* Dự kiến sau chỉnh (ước tính, chỉ khi ghép được số đo và không sưởi) */
function duKien(R) {
  if (!R.S || R.N.keep || !R.rows.some(r => r.doi)) return null;
  /* chỉnh theo hành vi gà (khác số tính): số dự báo dựa trên số đo đang bị nghi → không ra số */
  if (R.ga && !R.ga.khop) return { khong: 'chỉnh theo hành vi gà — xem lại gà và đo lại sau 10–15 phút' };
  const thieu = thieuDuBao(R);
  if (thieu.length) return { khong: 'chưa có thông số: ' + thieu.join(', ') };
  if ((R.S.fam === 'tunnel') !== (R.N.fam === 'tunnel')) return { khong: 'đổi giữa tunnel và cửa vách — vị trí đánh giá khác, đo lại sau chỉnh' };
  if (!lamMatLienTuc(R.N)) return { khong: (R.N.phun ? 'phun sương theo cấp' : 'bơm giàn bật / tắt') + ' — khí vào dao động, đo lại sau chỉnh' };
  if (R.S.suoi) return { khong: 'đang sưởi lúc đo — chưa ghép được số đo với mô hình, đo lại sau chỉnh' };
  if (R.N.suoi) return { khong: 'bảng bật sưởi — nhiệt do máy sưởi giữ, đo lại sau chỉnh' };
  const nn = neo(R); if (!nn) return { khong: 'chưa ghép được số đo với mô hình — đo lại sau chỉnh' };
  return duBao(R, R.N, nn) || { khong: 'chưa đủ số — đo lại sau chỉnh' };
}
const lvChu = lv => LV[lv.muc][0] + (lv.phia === 'nong' ? ' nóng' : lv.phia === 'lanh' ? ' lạnh' : '');
/* Thử nhanh số quạt tunnel: cùng Hz với bảng (biến tần), làm mát bật nếu ẩm sau làm mát ≤ 85% (luật giàn), không thì tắt */
const BADTXT = { san: 'dưới sàn thông gió (chất lượng khí)', dau_gian_lanh: 'gà đầu giàn lạnh hơn mục tiêu −2°C (luật 6)', ga_con_tunnel: 'gà < 10 ngày không chạy tunnel khi không nóng', khong_quat: 'không có quạt', suoi_khi_lam_mat: 'sưởi khi làm mát' };
const hzThu = R => R.N.fam === 'tunnel' && R.N.hz ? R.N.hz : 50;
function thuQuat(R, n) {
  const mat = !!(R.N.gian || R.N.phun), base = Object.assign({}, R.N, { fam: 'tunnel', n, hz: hzThu(R), T1: null, T2: null, suoi: false });
  const nn = R.S && R.S.fam === 'tunnel' ? neo(R) : null;
  if (R.S && R.S.fam === 'tunnel' && !nn) return { khongGhep: true, ghep: false, tatMat: false, bad: [], lv: { muc: 'khong_dung', phia: null } };
  let P = base, x = duBao(R, P, nn), tatMat = false;
  if (mat && x && (x.rh > 85 || hardCheck(P, R.X).some(k => k.startsWith('gian_') || k === 'khong_co_phun'))) { P = Object.assign({}, base, { gian: false, phun: false }); x = duBao(R, P, nn); tatMat = true; }
  /* ràng buộc cứng của cách thử (sàn khí, đầu giàn ≥ mục tiêu −2°C, gà con) — vi phạm thì không báo mức (soát UI vòng 2) */
  const bad = hardCheck(P, R.X).filter(k => !k.startsWith('gian_'));
  return Object.assign(x || {}, { ghep: !!nn, tatMat, bad }, bad.length && x ? { lv: { muc: 'khong_dung', phia: null } } : {});
}
function thuQuatHtml(R, n) {
  const thieu = thieuDuBao(R);
  if (thieu.length) return `<div class="hint">Chưa thử được — chưa có thông số: ${esc(thieu.join(', '))}.</div>`;
  if (thuQuat(R, n).khongGhep) return '<div class="note w">Đang chạy tunnel mà chưa ghép được số đo với mô hình (lệch dự báo quá lớn) — không thử được; kiểm lại trạng thái đang chạy, đo lại.</div>';
  const x = thuQuat(R, n), nMax = R.h.fans.n, y = thuQuat(R, nMax), cw = C.cobbWind(R.d), uw = C.ugaWind ? C.ugaWind(R.d) : null, hz = hzThu(R);
  if (x.cn == null) return '<div class="hint">Chưa đủ số để thử.</div>';
  let nb = nMax; for (let k = 1; k <= nMax; k++) { const z = thuQuat(R, k); if (z.cn - y.cn < 0.2) { nb = k; break; } }
  const matTxt = !(R.N.gian || R.N.phun) ? 'không làm mát' : x.tatMat ? 'làm mát TẮT (trái luật giàn hoặc ẩm sau giàn > 85%)' : (lamMatLienTuc(R.N) ? (R.N.phun ? 'phun sương liên tục' : 'giàn chạy liên tục') : (R.N.phun ? 'phun sương' : 'giàn') + ' tính như chạy liên tục — bảng cho bơm bật / tắt (hoặc phun theo cấp) nên thực tế nóng hơn');
  return `<div class="thu"><div><small>Gió</small><b>${vn(x.v, 2)}</b> m/s</div><div><small>Cảm nhận đầu quạt</small><b>${vn(x.cn)}</b>°C</div><div><small>Mức</small><b>${x.bad.length ? 'Không dùng' : esc(lvChu(x.lv))}</b></div></div>${x.bad.length ? `<div class="note w">Không dùng được: ${esc(x.bad.map(k => BADTXT[k] || k).join('; '))}.</div>` : ''}
   <div class="hint">${n} quạt × ${vn(hz, 0)} Hz · ${esc(matTxt)}. Mục tiêu ${vn(x.mt)}°C ở ẩm ${vn(x.rh, 0)}%${x.v > cw + 1e-9 ? ` · gió vượt mức Cobb ${vn(cw, 2)} m/s cho gà ${R.d} ngày (chỉ dùng khi cảm nhận vượt vùng trên)` : ''}${uw != null && x.v > uw + 1e-9 ? ` · vượt trần gió có ích UGA ${vn(uw, 1)} m/s` : ''}${nb < nMax ? ` · từ ${nb} quạt trở lên cảm nhận giảm thêm < 0,2°C` : ''}.</div>
   <div class="hint">${x.ghep ? 'Đã ghép số đo (giữ độ lệch đo − dự báo của tunnel đang chạy; quy ước).' : (R.S ? 'Theo mô hình, chưa ghép số đo (đang chạy cửa vách, không so được vị trí đầu quạt).' : 'Theo mô hình, chưa ghép số đo (chưa ghi trạng thái).')}</div>`;
}
/* Bản ghi lịch sử lượt kiểm (tóm tắt; số ngoài lúc đo chỉ để xem lại) */
function banGhi(R) {
  const m = R.meas, r1 = x => x == null || !isFinite(x) ? null : Math.round(x * 10) / 10;
  return { t: Date.now(), tuoi: R.d, luot: R.quick ? 'nhanh' : 'du', muc: R.lv.muc, phia: R.lv.phia || null, gioi_han: gioiHanLoai(R), cn: r1(R.cn), mt: r1(R.mt), am_mt: r1(R.rhMt),
    am_nguon: m.rhNguon || 'do', hanh_vi: m.ga || null, khu_trong: m.khu || null,
    do: { t: r1(m.t), rh: r1(m.rh), dau_quat: r1(m.dau_quat), dau_gian: r1(m.dau_gian), co2: m.co2 ?? null, nh3: m.nh3 ?? null },
    ngoai_luc_do: { t: r1(R.To), rh: r1(R.RHo), nguon: R.src },
    dang: R.S ? R.rows.map(r => `${r.name}: ${r.dang ?? 'chưa ghi'}`).join(' | ') : 'chưa ghi', nen: R.rows.map(r => `${r.name}: ${r.nen}`).join(' | '),
    viec: viec(R).map(x => x.t), app: APP_VERSION, he_so_am_do: R.amDo ? +R.amDo.k_do.toFixed(2) : null };
}
const ngayGio = t => { const x = new Date(t), p2 = n => String(n).padStart(2, '0'); return `${p2(x.getHours())}:${p2(x.getMinutes())} ${p2(x.getDate())}/${p2(x.getMonth() + 1)}`; };
const mucChu = r => (Object.prototype.hasOwnProperty.call(LV, r.muc) ? LV[r.muc][0] : '') + (r.phia === 'nong' ? ' nóng' : r.phia === 'lanh' ? ' lạnh' : '') + (Object.prototype.hasOwnProperty.call(LV_GH, r.gioi_han) ? ` (${LV_GH[r.gioi_han]})` : '');
function lichSuHtml(id) {
  const ds = histOf(id);
  if (!ds.length) return '<div class="hint">Chưa có lượt kiểm nào được lưu cho chuồng này.</div>';
  return '<table><tr><th>Lúc</th><th>Tuổi</th><th>Mức</th><th>Cảm nhận / MT</th><th>Ngoài lúc đo</th></tr>' +
    ds.slice(0, 10).map(r => `<tr><td>${esc(ngayGio(r.t))}</td><td>${esc(String(r.tuoi ?? ''))}</td><td>${esc(mucChu(r))}</td><td>${vn(r.cn)} / ${vn(r.mt)}°C</td><td>${vn(r.ngoai_luc_do && r.ngoai_luc_do.t)}°C · ${vn(r.ngoai_luc_do && r.ngoai_luc_do.rh, 0)}%</td></tr>`).join('') +
    `</table><div class="hint">${ds.length} lượt đã lưu trên máy này (giữ ${HIST_MAX} lượt gần nhất). Số ngoài trời là số lúc đo — chỉ để xem lại, không dùng để tính. Trình duyệt có thể xóa dữ liệu web khi dọn bộ nhớ: nên xuất file định kỳ.</div>`;
}
function xuatCSV(id) {
  const ds = histOf(id), q = v => '"' + (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" : '') + String(v ?? '').replace(/"/g, '""') + '"';
  const head = ['luc_gio_may', 'tuoi', 'luot', 'muc', 'phia', 'cam_nhan', 'muc_tieu', 'am_muc_tieu', 'do_t', 'do_rh', 'am_nguon', 'hanh_vi', 'khu_trong', 'dau_quat', 'dau_gian', 'co2', 'nh3', 'ngoai_t_luc_do', 'ngoai_rh_luc_do', 'nguon_ngoai', 'dang_chay', 'nen_chay', 'viec_can_lam', 'app', 'gioi_han', 'he_so_am_do'];
  const gioDP = t => { const x = new Date(t), p2 = n => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())} ${p2(x.getHours())}:${p2(x.getMinutes())}`; };
  const rows = ds.map(r => { const o = r.do || {}, ng = r.ngoai_luc_do || {};
    return [gioDP(r.t), r.tuoi, r.luot, r.muc, r.phia, r.cn, r.mt, r.am_mt, o.t, o.rh, r.am_nguon || 'do', r.hanh_vi || '', r.khu_trong || '', o.dau_quat, o.dau_gian, o.co2, o.nh3, ng.t, ng.rh, ng.nguon, r.dang, r.nen, Array.isArray(r.viec) ? r.viec.join(' / ') : '', r.app, r.gioi_han || '', r.he_so_am_do ?? ''].map(q).join(','); });
  return '\ufeff' + [head.join(','), ...rows].join('\n');
}
LK.lichSu = id => histOf(id ?? actId); LK.xuatCSV = id => xuatCSV(id ?? actId);
/* 14.99 việc 3: câu giới hạn có số + kiểm 6 điểm */
function gioiHanHtml(R) {
  const g = R.gh, p = R.phanRa, ds = [];
  if (p.kh > 0.3) ds.push(`khí hậu ~${vn(p.kh)}°C (nhiệt kế ướt ngoài ${vn(g.twb)}°C${R.src === 'nhiet_tay_am_thu' ? ', ẩm ngoài ước tính thô' : ''} — thiết bị tốt nhất cũng chỉ mát tới cảm nhận ${vn(g.kh.cn)}°C, mục tiêu ${vn(g.kh.mt)}°C)`);
  if (p.thieu && p.thieu.length) ds.push(`phần chuồng và phần thực tế: chưa có thông số (${p.thieu.join(', ')})`);
  if (p.ch != null && p.ch > 0.3) ds.push(`chuồng theo hồ sơ (số quạt, chiều dài, mái, mật độ) thêm ~${vn(p.ch)}°C`);
  if (p.tt != null && p.tt > 0.3) ds.push(`thực tế đo nóng hơn tính ~${vn(p.tt)}°C${R.canKiem ? ' — sửa được nếu do thiết bị' : ''}`);
  if (!ds.length) return '';
  const them = p.kh > 0.5 && !R.canKiem ? ' Phần khí hậu: giàn không hạ thấp hơn nhiệt kế ướt — còn quản lý đàn khi nóng, giảm mật độ mùa hè.' : '';
  return `<div class="du">Giới hạn ở đâu: ${esc(ds.join('; '))}.${esc(them)}<br><span class="hint">Khí hậu tính với giàn hiệu suất tốt nhất (UGA) và gió có ích tối đa theo tuổi — quy ước "thiết bị tốt".</span></div>`;
}
const K6 = ['Đếm quạt đang quay thật (quạt nào đứng)', 'Dây curoa chùng, cánh quay chậm, tiếng rít', 'Cửa chớp quạt mở hết, sạch; lưới không bám bụi', 'Giàn ướt đều cả mặt, không vệt khô; bơm, máng, rêu, cặn', 'Khí đi tắt: cửa vách / cửa ra vào / chỗ hở còn mở khi chạy tunnel', 'Nhiệt kế ở tầm lưng gà, không nắng chiếu, không sát tường / sưởi'];
function kiem6Html(R) {
  R.k6 = R.k6 || {};
  return `<div class="du" id="k6Box"><b>Kiểm 6 điểm trước khi kết luận</b> (${R.khongKhopSuoi ? `nhiệt đo cao hơn mức máy sưởi ${vn(R.khongKhopSuoi.kw, 0)} kW nâng được ~${vn(R.meas.t - R.khongKhopSuoi.tMax)}°C — gió thực ít hơn đã khai hoặc nhiệt kế gần sưởi` : R.phanRa && R.phanRa.tt != null ? `chuồng nóng hơn tính ~${vn(R.phanRa.tt)}°C` : 'gà nóng hơn số tính — nghi gió tới gà yếu'}):` +
    K6.map((t, i) => `<div class="k6"><span>${i + 1}. ${esc(t)}</span><div class="seg" id="k6_${i}"><button data-v="on" class="${R.k6[i] === 'on' ? 'on' : ''}">Ổn</button><button data-v="co" class="${R.k6[i] === 'co' ? 'on' : ''}">Có vấn đề</button></div></div>`).join('') +
    `<div class="k6"><span>Số quạt quay thật (nếu khác số đã ghi)</span><span><input id="k6N" type="text" inputmode="numeric" autocomplete="off" style="width:64px"> <button class="btn alt" id="k6Tinh" style="width:auto;padding:6px 10px">Tính lại</button></span></div>` +
    `<div class="hint" id="k6Ket">${esc(k6Ket(R))}</div></div>`;
}
function k6Ket(R) {
  const v = K6.map((_, i) => R.k6[i]), co = v.map((x, i) => x === 'co' ? i : -1).filter(i => i >= 0), on = v.filter(x => x === 'on').length;
  const tt = R.khongKhopSuoi ? 'phần nhiệt đo không khớp' : R.phanRa && R.phanRa.tt != null ? `~${vn(R.phanRa.tt)}°C` : 'phần gà nóng hơn số tính';
  if (co.length) return `Giới hạn: thiết bị / chuồng đang kém (${co.map(i => i + 1).join(', ')}) — sửa trước, gỡ được tới ${tt}; sửa xong đo lại.`;
  if (on === K6.length) return `Thiết bị kiểm ổn — phần lệch (${tt}) do hạ tầng (mái nóng / cách nhiệt / mật độ) hoặc số đo: cần kỹ thuật đo Kestrel đầu giàn và gió.`;
  return `Chưa kiểm xong (${on}/${K6.length} ổn) — chưa kết luận "hết thiết bị".`;
}
/* ---------- 14.124 (anh duyệt 2/1/2027, phương án A của 14.122–14.123; chỉ hiển thị, không đổi lõi) ----------
   Mô hình theo thời tiết không biết nền / núm uống thật → chuồng thật thường ẩm hơn. Khi ẩm chưa đo mà ẩm ước tính đã ≥ ẩm mục tiêu
   thải ẩm (điều kiện "ẩm chuồng cao" của luật 14.38–14.39), trời mát / lạnh (ngoài < 20°C, quy ước), gà > 7 ngày (như mốc ẩm A3)
   → nhắc chủ trại nhìn dấu hiệu nền và xử lý theo R-G2 (tăng gió 1 nấc ≤ 2 × sàn, sưởi giữ mục tiêu).
   Cùng phạm vi R-G2 / R-N12 (soát v1): không nồm (ẩm tuyệt đối ngoài < ở mục tiêu — nồm đã có câu "ẩm cao do thời tiết"), gà không nóng
   (trừ "nóng chỉ do ẩm" R-N11), không tunnel / giàn / phun (đang chạy hoặc nên chạy), không phải chuồng mẫu. */
function vungThaiAm(R) {
  if (!R || !R.meas || !(R.d > 7) || !(R.To < 20) || !isFinite(R.RHo) || (R.p && R.p.mau)) return false;
  const rhM = C.bird(R.d).RHm;
  if (!(C.AH(R.To, R.RHo) < C.AH(C.target(R.d, rhM), rhM))) return false;
  /* gà nóng theo số chỉ vì ẩm cao (ở ẩm 70% vẫn trong vùng — phần nhiệt của R-N11, không đòi trạng thái / hành vi gà) thì vẫn nhắc (soát v2) */
  if (R.lv && R.lv.phia === 'nong' && !R.nongDoAm && !(R.cn != null && R.cn - C.target(R.d, 70) <= C.upperBand(R.d) && R.meas.ga !== 'nong' && R.meas.ga !== 'ratnong')) return false;
  /* trạng thái không khớp (kiểm 6 điểm), hoặc số đo lệch dự báo quá lớn mà bảng giữ cách đang chạy → không gợi ý chỉnh gió (soát v2) */
  const lechLon = !!(R.dg && R.dg.goi_y && R.dg.goi_y.includes('kiem_lai_trang_thai_hoac_so_do')), giu = !!(R.rows && !R.rows.some(r => r.doi));
  if (R.khongKhopSuoi || (lechLon && giu)) return false;
  const lam = x => !!(x && (x.fam === 'tunnel' || x.mode === 'tunnel' || x.gian || x.phun));
  return !(lam(R.N) || lam(R.st));
}
function nhacAm(R) {
  if (!vungThaiAm(R) || R.meas.rhNguon !== 'uoc_tinh' || R.rhMt == null) return null;
  const rhM = C.bird(R.d).RHm;
  return R.rhMt >= rhM ? { rhM } : null;
}
/* ẩm đo (máy / khô–ướt) đã cao hơn mục tiêu + 5% lúc trời mát / lạnh → cũng gợi ý giờ thải ẩm */
function amDoCao(R) { return vungThaiAm(R) && R.meas.rh != null && R.meas.rhNguon !== 'uoc_tinh' && R.meas.rh > C.bird(R.d).RHm + 5; }
/* máy sưởi: 'co' (kW > 0) · 'khong' (khai 0) · 'chua' (chưa có thông số) */
const suoiKieu = R => R.h && R.h.heater && R.h.heater.kw > 0 ? 'co' : R.h && R.h.heater && R.h.heater.kw === 0 ? 'khong' : 'chua';
/* Giờ thải ẩm rẻ nhất 24 giờ tới (UGA: tăng gió thải ẩm lúc khí ngoài khô hơn — trước / sau đợt mưa lạnh — thì rẻ hơn).
   Mỗi m³ khí ra mang dA = AH(trong ở mục tiêu, ẩm mục tiêu) − AH(ngoài) g hơi nước; nhiệt mất cho m³ đó ∝ (nhiệt trong − ngoài), sàn 1°C.
   Hiệu quả e = dA / max(1, Ttrong − Tngoài); dA < 1 g/m³ coi như không làm khô (quy ước). Bây giờ còn làm khô thì giờ tốt nhất phải
   ≥ 1,3 × trung bình 24 giờ; khung = các giờ liền kề e ≥ 0,8 × lớn nhất, ≤ 6 giờ (quy ước). Phần tử đầu = bây giờ. */
function gioThaiAm(gio, d) {
  if (!Array.isArray(gio) || gio.length < 12) return null;
  const rhM = C.bird(d).RHm, Ti = C.target(d, rhM), Ai = C.AH(Ti, rhM);
  const ds = gio.map(g => { const dA = Ai - C.AH(g.t, g.rh); return { h: g.h, mai: g.mai, t: g.t, dA, e: dA >= 1 ? dA / Math.max(1, Ti - g.t) : 0 }; });
  let b = 0; ds.forEach((x, i) => { if (x.e > ds[b].e) b = i; });
  if (!(ds[b].e > 0)) return { khong: true };
  /* bây giờ còn làm khô mà không có giờ nào rẻ hơn rõ rệt (≥ 1,3 × trung bình 24 giờ, quy ước) → không gợi ý */
  if (ds[0].e > 0 && ds[b].e < 1.3 * ds.reduce((s, x) => s + x.e, 0) / ds.length) return null;
  let a = b, z = b; const lim = 0.8 * ds[b].e;
  while (z - a < 5 && (a > 0 && ds[a - 1].e >= lim || z < ds.length - 1 && ds[z + 1].e >= lim)) { if (a > 0 && ds[a - 1].e >= lim) a--; else z++; }
  const w = ds.slice(a, z + 1), tb = f => w.reduce((s, x) => s + f(x), 0) / w.length;
  return { tu: ds[a], den: ds[z], t: tb(x => x.t), dA: tb(x => x.dA), nayKho: ds[0].e > 0, tiLe: ds[0].e > 0 ? ds[b].e / ds[0].e : null, tuBayGio: a === 0 };
}
/* 24 giờ tính từ giờ bấm tính (bỏ các giờ đã qua kể từ lúc lấy dự báo — soát v1); cờ "mai" tính lại theo ngày của giờ bấm tính (soát v2).
   Số ngoài đo tại chỗ (Kestrel / nhiệt kế) thì giờ đầu thay bằng số đó; số GPS thì giữ số dự báo của giờ hiện tại.
   Làm tròn giờ theo mốc giờ của đồng hồ máy (ms chia hết 3.600.000) — đúng với múi giờ lệch chẵn giờ như VN (+7). */
function gioTuBayGio(R) {
  const w = R && R.wxGio; if (!w || !Array.isArray(w.gio)) return null;
  const k = Math.max(0, Math.floor((w.luc - (w.at - w.at % 3600e3)) / 3600e3));
  const g = w.gio.slice(k).map(x => Object.assign({}, x)); if (g.length < 12) return null;
  if (g[0].ngay) g.forEach(x => { x.mai = x.ngay !== g[0].ngay; });
  if (R.src !== 'open_meteo') Object.assign(g[0], { t: R.To, rh: R.RHo });
  return g;
}
const gioChu = x => `${x.mai ? 'mai ' : ''}${x.h}h`;
const gioHet = x => `${x.h === 23 ? (x.mai ? '0h ngày kia' : 'mai 0h') : `${x.mai ? 'mai ' : ''}${x.h + 1}h`}`;
/* gà lạnh (theo số hoặc dồn cục): R-N12 làm ấm trước, chỉ nhắc (soát v3) */
const gaLanh = R => !!(R && ((R.lv && R.lv.phia === 'lanh') || (R.meas && R.meas.ga === 'lanh')));
/* chênh ẩm tuyệt đối bây giờ giữa chuồng ở mục tiêu và ngoài — cùng mốc 1 g/m³ với gioThaiAm (soát v3) */
const dABayGio = R => { const rhM = C.bird(R.d).RHm; return C.AH(C.target(R.d, rhM), rhM) - C.AH(R.To, R.RHo); };
function nhacAmChu(R) {
  const n = nhacAm(R); if (!n) return null;
  const sk = suoiKieu(R);
  const suoi = sk === 'co' ? 'dùng sưởi giữ nhiệt mục tiêu khi tăng gió làm chuồng lạnh đi — không tắt sưởi lúc trời lạnh'
    : `${sk === 'khong' ? 'chuồng không có máy sưởi' : `chưa có thông số máy sưởi${R.st && R.st.suoi ? ' (đang sưởi — ghi kW máy sưởi ở Hồ sơ để app tính)' : ''}`}: chỉ tăng khi chuồng không lạnh dưới mục tiêu, gà dồn cục thì trả về`;
  const lam = gaLanh(R) ? 'gà đang lạnh — làm ấm trước theo bảng, đủ ấm rồi mới tăng gió 1 nấc thải ẩm (tối đa 2 × sàn)'
    : dABayGio(R) < 1 ? 'bây giờ khí ngoài ẩm gần bằng trong chuồng (chênh ẩm tuyệt đối < 1 g/m³), thêm gió gần như không làm khô — chưa tăng gió, đợi giờ khô hơn'
    : `tăng gió 1 nấc (tối đa 2 × sàn), ${suoi}`;
  return `Ẩm chuồng chưa đo — mô hình ước ~${vn(R.rhMt, 0)}%, đã ≥ ẩm mục tiêu ${n.rhM}% (trời ${vn(R.To)}°C, gà ${R.d} ngày). Mô hình chưa biết nền, núm uống thật nên chuồng có thể còn ẩm hơn. Nhìn chuồng: nền vón / dính chân, mùi khai cay mắt, đọng nước trên trần / vách, hoặc ẩm kế > ${n.rhM + 5}%? Có → ${lam}; đảo / thay nền ướt, kiểm núm uống rò; đo ẩm (máy hoặc nhiệt kế khô–ướt) rồi tính lại.`;
}
function gioThaiAmChu(R) {
  if (!R || !R.wxGio || !(nhacAm(R) || amDoCao(R))) return null;
  const g = gioThaiAm(gioTuBayGio(R), R.d); if (!g) return null;
  const nguon = ` (UGA: tăng gió thải ẩm lúc khí ngoài khô hơn thì rẻ hơn; dự báo Open-Meteo tại chỗ lấy GPS lúc ${hhmm(R.wxGio.at)})`;
  if (g.khong) return `24 giờ tới khí ngoài ẩm gần bằng trong chuồng (chênh ẩm tuyệt đối < 1 g/m³) — thêm gió gần như không làm khô: ưu tiên đảo / thay nền ướt, sửa núm uống${nguon}.`;
  const khung = `${gioChu(g.tu)}–${gioHet(g.den)} (ngoài ~${vn(g.t)}°C, mỗi m³ khí ra mang ~${vn(g.dA, 1)} g hơi nước)`;
  /* bảng đã tính gió thải ẩm theo số đo (R-G2) → không bảo tăng thêm / trả về, chỉ nói giữ nấc (soát v1) */
  if (R.rg2) return `Bảng đã tính gió thải ẩm theo số đo — giữ đúng nấc của bảng, không tăng thêm. ${g.tuBayGio ? `Từ bây giờ tới ${gioHet(g.den)}` : `Khung ${khung}`} là lúc thải ẩm rẻ nhất 24 giờ tới: nền còn ướt thì giữ đủ nấc trong khoảng này${nguon}.`;
  if (gaLanh(R)) return `Gà đang lạnh — làm ấm trước theo bảng. ${g.tuBayGio ? `Từ bây giờ tới ${gioHet(g.den)}` : `Khung ${khung}`} là lúc thải ẩm rẻ nhất 24 giờ tới: đủ ấm mà nền còn ướt thì tăng gió 1 nấc (tối đa 2 × sàn) trong khoảng này${nguon}.`;
  const hanh = suoiKieu(R) === 'co' ? 'tốn sưởi' : 'chuồng mất nhiệt';
  if (g.tuBayGio) return `Từ bây giờ tới ${gioHet(g.den)} là lúc thải ẩm rẻ nhất 24 giờ tới (ngoài ~${vn(g.t)}°C, mỗi m³ khí ra mang ~${vn(g.dA, 1)} g hơi nước) — nền ướt thì tăng gió 1 nấc (tối đa 2 × sàn) trong khoảng này${nguon}.`;
  if (!g.nayKho) return `Bây giờ thêm gió gần như không làm khô (khí ngoài ẩm gần bằng trong chuồng). Giờ thải ẩm rẻ nhất 24 giờ tới: ${khung} — nền ướt thì tăng gió 1 nấc (tối đa 2 × sàn) trong khoảng này rồi trả về${nguon}.`;
  if (g.tiLe >= 1.3) return `Giờ thải ẩm rẻ nhất 24 giờ tới: ${khung} — cùng lượng hơi nước, ${hanh} chỉ ~${Math.round(100 / g.tiLe)}% so với bây giờ. Nền ướt thì tăng gió 1 nấc (tối đa 2 × sàn) trong khoảng này rồi trả về${nguon}.`;
  return null;
}
LK.gioThaiAm = gioThaiAm; LK.doc24h = doc24h; LK.gioTuBayGio = gioTuBayGio;

function render() {
  const R = lastRes, rec = R.rec, lv = R.lv, gl = gioiHanLoai(R), [lt, cls] = gl ? [LV_GH[gl], 'gh'] : LV[lv.muc];
  const phia = lv.phia === 'nong' ? ' · nóng' : lv.phia === 'lanh' ? ' · lạnh' : '';
  const big = lv.theoGa && !lv.gasLead ? (lv.phia === 'nong' ? 'Gà có dấu hiệu nóng — theo hành vi gà' : 'Gà dồn cục, lạnh — theo hành vi gà') : lv.gasLead ? 'Khí chuồng chưa đạt' : lv.phia === 'nong' ? `Gà nóng hơn mục tiêu ${vn(R.cn - R.mt)}°C` : lv.phia === 'lanh' ? `Gà lạnh hơn mục tiêu ${vn(R.mt - R.cn)}°C` : lv.muc === 'trong_muc_tieu' ? 'Gà dễ chịu — trong mục tiêu' : `Lệch mục tiêu ${vn(lv.lech)}°C`;
  /* Tầng 1 — chủ trại đọc là đủ */
  let h = `<div class="t1 ${cls}"><span class="pill">${lt}${gl ? '' : lv.gasLead ? ' · khí' : phia}</span>${gl ? `<span class="tag">gà ${esc(LV[lv.muc][0])} nóng</span>` : ''}${toiDa(R) && lv.cham_tran ? '<span class="tag">đã hết khả năng thiết bị</span>' : ''}
   <div class="big">${esc(big)}</div>
   <div class="ket">Cảm nhận ${vn(R.cn)}°C · mục tiêu ${R.mtKhoang ? `${vn(R.mtKhoang[0])}–${vn(R.mtKhoang[1])}` : vn(R.mt)}°C (gà ${R.d} ngày, ẩm ${vn(R.rhMt, 0)}% ${esc(AM_NGUON[R.meas.rhNguon] || 'đo')})</div>
   ${R.ga ? `<div class="ket">Theo số: ${esc(lvChu(R.lvSo))} · Theo gà: ${esc(GA_TXT[R.meas.ga])}${R.ga.khop ? ' — khớp' : ' — <b>khác nhau</b>'}</div>` : ''}
   ${R.chuaChac && !R.meas.ga ? `<div class="du">Mức chưa chắc: ${esc(R.chuaChac.map(lvChu).join(' hoặc '))} — vì ẩm chưa đo. Chọn hành vi gà ở bước 4, hoặc đo nhiệt kế khô–ướt, rồi tính lại.</div>` : ''}
   <div class="ket"><b>${esc(ketLuan(R))}</b></div>
   <div class="lam">VIỆC CẦN LÀM</div><ol>${viec(R).map(x => `<li class="act">${esc(x.t)}</li>`).join('')}</ol>`;
  const dk = duKien(R);
  if (dk) h += dk.khong ? `<div class="du">Dự kiến sau chỉnh: chưa ước tính được (${esc(dk.khong)}).</div>`
    : `<div class="du">Dự kiến sau chỉnh: cảm nhận ~${vn(dk.cn)}°C · mục tiêu ${vn(dk.mt)}°C → <b>${esc(lvChu(dk.lv))}</b><br><span class="hint">Ước tính: giữ độ lệch đo − dự báo của cách đang chạy (quy ước); đo lại để chắc.</span></div>`;
  const iDk = dk && !dk.khong ? LV[dk.lv.muc][2] : -1, iNay = LV[lv.muc][2];
  if (iDk >= 2 && (iDk > iNay || (dk.lv.phia && lv.phia && dk.lv.phia !== lv.phia))) h += `<div class="du">⚠ Dự kiến sau chỉnh gà ${esc(lvChu(dk.lv))} — xấu hơn hiện tại${lv.muc === 'trong_muc_tieu' ? ' (sửa này để đạt ràng buộc, xem "Vì sao")' : ''}: chỉnh rồi đo lại ngay; nếu xấu đi thì quay về cách cũ và báo kỹ thuật.</div>`;
  if (R.how && ((R.ga && !R.ga.khop) || (LV[lv.muc][2] >= 2 && !R.N.fromModel))) h += `<div class="hint">${esc(R.how)}</div>`;
  if (R.phanRa && lv.phia === 'nong') h += gioiHanHtml(R);
  else if (toiDa(R) && lv.phia === 'nong') h += '<div class="du">Giới hạn: thiết bị đã chạy tối đa — còn nóng là do khí hậu / thiết bị / hạ tầng.</div>';
  if ((R.canKiem && lv.phia === 'nong') || R.khongKhopSuoi) h += kiem6Html(R);
  if (R.truoc && !R.before) h += `<div class="hint">Lần kiểm trước (${esc(ngayGio(R.truoc.t))}, gà ${esc(String(R.truoc.tuoi))} ngày): ${esc(mucChu(R.truoc))} · cảm nhận ${vn(R.truoc.cn)} / mục tiêu ${vn(R.truoc.mt)}°C.</div>`;
  if (R.before) {
    const b = R.before, samePos = b.pos === R.pos;
    h += `<div class="du">Trước chỉnh: ${LV[b.lv.muc][0]} (${vn(b.lv.lech)}°C) → sau chỉnh: ${LV[lv.muc][0]} (${vn(lv.lech)}°C)${samePos ? '' : ' — ⚠ hai lần tính ở vị trí khác nhau, đo cùng vị trí để so đúng'}</div>`;
  }
  h += '</div>';
  h += '<div class="row2"><button class="btn alt" id="redoBtn">Đo lại sau chỉnh</button><button class="btn blue" id="shareBtn">Gửi chủ trại</button></div>';
  /* Tầng 2 — kỹ thuật, mở từng mục */
  h += '<div class="tang">KỸ THUẬT — MỞ TỪNG MỤC</div>';
  const changed = R.rows.some(r => r.doi), tieuDe = !R.S ? 'Cách chạy theo mô hình' : changed ? 'Cần chỉnh: đang chạy → nên chạy' : 'Cách chạy: giữ nguyên';
  h += `<details class="sec" id="bangChay" open><summary>${tieuDe}</summary><div class="in"><table><tr><th></th>${R.S ? '<th>Đang chạy</th>' : ''}<th>Nên chạy</th></tr>` +
    R.rows.map(r => `<tr class="${r.doi ? 'chg' : ''}"><td>${r.name}</td>${R.S ? `<td>${esc(r.dang ?? 'chưa ghi')}</td>` : ''}<td>${esc(r.nen)}</td></tr>`).join('') + '</table>';
  if (!R.S) h += `<div class="hint">${R.quick ? 'Lượt nhanh' : 'Chưa ghi trạng thái'} — bảng là cách chạy theo mô hình, chưa so với đang chạy.</div>`;
  if (rec.gio > 0 && !R.N.keep) h += `<div class="hint">Gió mặt cắt khuyến cáo ${vn(rec.gio, 2)} m/s${rec.vuot_gio_cobb ? ' (vượt mức Cobb do nóng)' : ''}.</div>`;
  h += '</div></details>';
  h += `<details class="sec"><summary>Vì sao</summary><div class="in"><div class="hint">Mức ${esc(R.lvSrc)} · mục tiêu ${vn(R.mt)}°C · cảm nhận ${vn(R.cn)}°C.</div>${R.how ? `<div class="note">${esc(R.how)}</div>` : ''}</div></details>`;
  if (R.quick) h += '<div class="note">Lượt nhanh — chưa chẩn đoán.</div>';
  else {
    h += '<details class="sec"><summary>Nguyên nhân nghi — gợi ý kiểm tra</summary><div class="in">';
    if (!R.S) h += '<div class="hint">Cần ghi trạng thái (bước 3) để chẩn đoán.</div>';
    else if (R.duoiFmin) h += `<div class="note w">Quạt cửa vách dưới ${Math.min(50, Math.ceil(R.h.fmin - 1e-9))} Hz tối thiểu — chưa chẩn đoán được. Đưa quạt lên theo bảng rồi đo lại.</div>`;
    else if (R.dg) {
      const dg = R.dg;
      h += `<div class="kv"><span>Đo − dự báo</span><b>${dg.chenh.t != null ? vn(dg.chenh.t) + '°C · ' : ''}${dg.chenh.rh != null ? vn(dg.chenh.rh, 0) + '% ẩm' : 'ẩm chưa đo'}</b></div>
      <div class="kv"><span>Mô hình khớp số đo</span><b>${dg.khop ? 'Khớp' : 'Chưa khớp'}</b></div><div class="kv"><span>Số ngoài trời</span><b>${esc(nguonNgoai(R))}</b></div>`;
      if (R.eta != null) h += `<div class="kv"><span>Hiệu suất giàn đo được</span><b>${vn(R.eta, 2)}</b></div>`;
      if (R.heSoQuat != null) h += `<div class="kv"><span>Gió đo / gió tính</span><b>${vn(R.heSoQuat, 2)}</b></div>`;
      h += dg.goi_y.length ? dg.goi_y.map(g => `<div class="note w">${esc(DIAG[g] || g)}</div>`).join('') : '<div class="hint">Không thấy dấu hiệu bất thường thiết bị.</div>';
      h += '<div class="hint">Chẩn đoán là gợi ý kiểm tra, không nâng mức — tới khi đo thực địa hiệu chỉnh mô hình.</div>';
    }
    h += '</div></details>';
  }
  /* Lưu ý */
  /* 14.121: hệ số ẩm chuồng đo lúc này — chẩn đoán + lưu vào hồ sơ khi đủ điều kiện */
  if (R.amDo) { const a = R.amDo, q0 = R.p.am_chuong;
    const tinhDuoc = a.dA >= 3;
    h += `<details class="sec"${tinhDuoc && a.k_do >= 1.2 ? ' open' : ''}><summary>Hệ số ẩm chuồng (${tinhDuoc ? `đo lúc này ×${vn(a.k_do, 2)}` : 'chưa tính được'})</summary><div class="in">`;
    if (tinhDuoc) h += `<div class="hint">Hơi nước thật (ẩm tuyệt đối trong − ngoài ${vn(a.dA, 1)} g/m³ × gió ${vn(a.q / 1000, 1)} nghìn m³/h) so với hơi nước gà theo mô hình: ×${vn(a.k_do, 2)} (±${vn(a.sai, 2)} do máy đo ±1°C / ±3% ẩm).</div>`;
    if (tinhDuoc && a.k_do >= 1.2) h += a.gioNghi ? `<div class="note">Ẩm đo cao hơn mô hình ×${vn(a.k_do, 2)} nhưng chưa tin được — có thể gió thật ít hơn hồ sơ (quạt yếu, cửa kẹt): kiểm 6 điểm trước.</div>` : `<div class="note">Chuồng ẩm hơn mô hình ×${vn(a.k_do, 2)} — nguồn thêm thường là núm uống rò, nền ướt, mật độ cao: kiểm núm uống, đảo / thay nền ướt.</div>`;
    if (q0) h += `<div class="hint">Hồ sơ: ×${vn(q0.k, 2)} (đo ×${vn(q0.k_do, 2)} lúc gà ${esc(String(q0.tuoi))} ngày, ${esc(q0.ngay || '')})${amHieuLuc(R.p) ? '' : ` — hết hiệu lực (${esc(amLyDoHet(R.p))}), lõi không dùng`}.</div>`;
    if (a.du) h += `<button class="btn alt" id="amLuu">Lưu hệ số ẩm ×${vn(a.k_luu, 2)} vào hồ sơ (80% phần dư, áp gà ${amKhoang(R.d)} ngày)</button>`;
    else h += `<div class="hint">Chưa đủ điều kiện lưu: ${esc(a.lyDo.join('; '))}.</div>`;
    h += '</div></details>'; }
  const notes = [...R.gasNotes];
  { const kA = C.heSoAm(R.h, R.d); if (kA > 1.001) notes.push(`Mô hình đang dùng hệ số ẩm chuồng ×${vn(kA, 2)} (hồ sơ, đo lúc gà ${R.p.am_chuong ? esc(String(R.p.am_chuong.tuoi)) : '?'} ngày) — ẩm dự báo, mục tiêu và gió thải ẩm tính theo chuồng ẩm hơn mô hình.`); }
  const d = R.d, mR = R.meas.rh;
  const KHU = { dau_gian: 'Gà bỏ trống đầu giàn: gió lùa / đầu giàn lạnh — đo nhiệt đầu giàn (luật 6); lạnh thì giảm gió đầu giàn.', cua_vach: 'Gà bỏ trống dưới cửa vách: khí lạnh rơi xuống — kiểm tầm ném (áp, khe mở), cửa mở đều.', suoi: 'Gà bỏ trống quanh sưởi: nóng cục bộ — kiểm hướng thổi / công suất sưởi.', cuoi: 'Gà bỏ trống cuối chuồng: nóng / ngột cuối chuồng — kiểm quạt, khí đi tắt, cửa chớp.' };
  if (R.meas.khu && KHU[R.meas.khu]) notes.push(KHU[R.meas.khu]);
  if (R.rhKep) notes.push('Ẩm ước tính chạm giới hạn (20–95%) — mức có thể lệch hơn khoảng ±10%; đo nhiệt kế khô–ướt để chắc.');
  if (R.l6) notes.push(`Giới hạn ở luật 6: ngoài mát mà chuồng sinh nhiệt → đầu giàn lạnh, cuối chuồng nóng; không số quạt nào đạt cả hai đầu.${R.dg && R.dg.chenh && R.dg.chenh.t != null && R.dg.chenh.t > 1.5 ? ` Chuồng nóng hơn mô hình ${vn(R.dg.chenh.t)}°C — kiểm mái nắng / cách nhiệt.` : ''}`);
  if (d <= 7 && mR < 40) notes.push(`🟠 Khô: ẩm ${vn(mR, 0)}% < 40% ở gà ≤ 7 ngày (mốc quy ước).`); else if (d <= 7 && mR < 50) notes.push(`👁 Khô: ẩm ${vn(mR, 0)}% < 50% ở gà ≤ 7 ngày (mốc quy ước).`);
  /* A3 (14.85): mốc ẩm theo ẩm mục tiêu thải ẩm của tuổi — 👁 vượt +5%, 🟠 vượt +10% (quy ước) */
  const rhM = C.bird(d).RHm;
  /* cách chạy đang ghi: cửa vách dưới tần số tối thiểu → quạt không giữ được áp ném gió (lưu lượng tính ngoại suy đường quạt) */
  const zMin = Math.min(50, Math.ceil(R.h.fmin - 1e-9));
  if (R.duoiFmin) { R.duoiFminNote = `🟠 Quạt cửa vách đang ${vn(R.S.hz, 0)} Hz < ${zMin} Hz tối thiểu: quạt không giữ được áp ném gió, gió vào yếu và rơi xuống gà sát vách — không dự báo được cho cách chạy này. Đưa quạt lên ≥ ${zMin} Hz theo bảng.`; notes.push(R.duoiFminNote); }
  /* 28.3 điểm 3: số tính nóng chỉ do ẩm cao lúc trời lạnh */
  if (R.nongDoAm && !R.khongKhopSuoi && R.N && R.N.suoi) notes.push(`Số tính "nóng" chỉ vì ẩm ${vn(R.rhMt, 0)}% > 70% làm mục tiêu hạ còn ${vn(R.mt)}°C (ở ẩm 70% là ${vn(C.target(R.d, 70))}°C); trời lạnh, gà rải đều → không coi là nóng: giữ sưởi theo nhiệt (hạ nhiệt độ đặt về ~${vn(R.rg2 ? R.rg2.Ts + 0.5 : C.target(R.d, 70))}°C), thông gió thải ẩm tới trần (2 × sàn hoặc 2 m³/h/kg, không vượt sức máy sưởi), không mở giàn / thêm quạt để làm mát.`);
  /* 27.7: giữ sưởi mà khí chuồng đã ấm hơn mục tiêu > 1°C → nhắc hạ nhiệt độ đặt sưởi */
  if (R.haSuoi) notes.push(`Khí giữa chuồng ${vn(R.meas.t)}°C ấm hơn mục tiêu ${vn(R.rg2 ? R.rg2.Ts + 0.5 : R.nongDoAm ? C.target(R.d, 70) : R.mt)}°C quá 1°C khi không tính gió — hạ nhiệt độ đặt của máy sưởi (hoặc để bộ điều khiển tự giảm), không tắt hẳn sưởi lúc trời lạnh, không tăng gió để làm mát khi đang sưởi${R.rg2 && R.rg2.tang ? ' (nấc gió tăng trong bảng là để thải ẩm)' : ''}.`);
  /* 27.7 (anh duyệt 28/12): trại trả lời "Không" ở câu hỏi gió vào qua đâu → đã tính như cửa vách */
  if (R.meas.hoiTun) notes.push('Bước 3: gió không vào qua đầu giàn (hoặc không rõ) → app đã tính như cửa vách và đổi bước 3 sang "Cửa vách".');
  /* 27.7: cảm nhận tunnel trừ gió tính theo lưu lượng (chưa đo gió) — kết quả nhạy với chỗ gió vào; báo khi phần trừ > 0,5°C (quy ước) */
  if (R.S && R.S.fam === 'tunnel' && !R.vDo && R.Tl != null && R.cn != null && R.Tl - R.cn > 0.5) notes.push(`Cảm nhận đã trừ ${vn(R.Tl - R.cn)}°C do gió dọc chuồng ~${vn(R.v, 2)} m/s tính theo lưu lượng (chưa đo gió). Nếu gió thực vào qua cửa vách (không thổi dọc chuồng) thì cảm nhận giữa chuồng ~${vn(R.meas.t)}°C — kiểm lại bước 3, đo gió tầm lưng gà nếu ≥ 0,6 m/s.`);
  if (d > 7 && mR > rhM + 10) notes.push(`🟠 Ẩm ${vn(mR, 0)}% > ${rhM + 10}% (mục tiêu ${rhM}% + 10).`); else if (d > 7 && mR > rhM + 5) notes.push(`👁 Ẩm ${vn(mR, 0)}% > ${rhM + 5}% (mục tiêu ${rhM}% + 5).`);
  if (R.meas.nh3 != null && R.meas.nh3 >= 10) notes.push(d <= 14 && R.meas.co2 != null && R.meas.co2 >= 3000 ? 'NH₃ cao kèm CO₂ cao (úm) → thiếu thông gió: tăng thời gian bật.' : 'NH₃ cao: nguồn ở nền (nền ướt, máng uống, mật độ) — xử lý nền; tăng gió chỉ pha loãng.');
  if (R.meas.khe != null) {
    /* ống (14.113): áp = K·½ρv², K = 1/hệ số chảy² ≈ 1,78 (quy ước); cửa lật: khe hẹp như cũ */
    if (laOng(R.p)) { const P = 0.5 * 1.2 * Math.pow(R.meas.khe / CD_ONG, 2); notes.push(`Gió trong miệng ống ${vn(R.meas.khe)} m/s → áp ~${vn(P, 0)} Pa (cần ~${vn(R.h.Pthrow, 0)} Pa để ném gió tới giữa; hệ số ống quy ước, chưa hiệu chuẩn; đọc ở tâm ống thường cao hơn trung bình nên áp ước có thể hơi cao).`); }
    else { const P = 0.5 * 1.2 * Math.pow(R.meas.khe / 0.95, 2); notes.push(`Gió khe cửa ${vn(R.meas.khe)} m/s → áp ~${vn(P, 0)} Pa (cần ~${vn(R.h.Pthrow, 0)} Pa để ném gió tới giữa).`); } }
  { const c = R.N && CTX && CTX.ong ? cuaKQ(R.N, R.h) : null;
    if (c && (c.thieu_goc || c.khong_gian)) notes.push(`Ống không đủ cho lượng gió lúc quạt bật (cần ~${c.can} ống, có ${c.tong}) — lắp thêm ống là cách bền${c.thieu_goc ? '; hé giàn (bơm tắt) chỉ tạm, đầu giàn dễ lạnh với gà nhỏ' : ''}.`); }
  if (R.st && R.st.gian_he) notes.push(laOng(R.p) ? 'Đang hé giàn lấy gió: bảng tính ống ở áp ném gió, phần gió vượt sức chứa ống đi qua giàn; đầu giàn dễ lạnh với gà nhỏ.' : 'Đang hé giàn lấy gió: gió vào cả qua giàn — số cửa và áp ở bảng tính khi đóng giàn; đầu giàn dễ lạnh với gà nhỏ.');
  /* ngoài < 20°C (quy ước): gió vào lạnh, ống tròn thổi ngang chưa có nguồn tầm ném → nhắc đo gió tầm gà */
  if (laOng(R.p) && R.st && R.st.mode !== 'tunnel' && R.To < 20) notes.push('Ống thổi ngang: đo gió tầm lưng gà cách vách 1–3 m; vượt gió Cobb theo tuổi là gió lùa — bớt ống mở, giữ áp.');
  const thietBi = ['quat_toi_thieu_qua_to', 'so_quat_nguyen_thieu_gio', 'so_quat_nguyen_thua_gio'];   // ghi chú về cách chạy của mô hình: chỉ hiện khi bảng "Nên chạy" là cách đó
  const ghiChu = [...new Set(rec.ghi_chu)].filter(k => k !== 'quan_ly_dan_khi_nong' && k !== 'kho_ga_con' && !(thietBi.includes(k) && !(R.N && R.N.fromModel)) && !((k === 'dao_dong_khi_vao' || k === 'dao_dong_gian_ga_con_lap_phun_suong') && !(R.N && R.N.gian && R.N.gianInfo && R.N.gianInfo.kieu !== 'gian_lien_tuc' && !R.N.phun)) && !((k === 'am_cao_do_thoi_tiet' || k === 'am_cao_do_lam_mat' || k === 'am_cao_do_chuong') && !(d > 7 && mR > rhM + 5)) && !(k === 'gian_am_ngoai_75' && !(R.N && R.N.gian && !R.N.phun))).map(k => NOTE[k]).filter(Boolean);
  notes.push(...ghiChu);
  { const a = nhacAmChu(R), b = gioThaiAmChu(R); if (a) notes.push(a); if (b) notes.push(b); }
  if (R.wxAt && Date.now() - R.wxAt > 3600e3) notes.push(`Số thời tiết lúc ${hhmm(R.wxAt)} (đã ${Math.round((Date.now() - R.wxAt) / 60000)} phút) — bấm lấy lại.`);
  if (R.p.fog && (blank(R.p.fog_cap) || blank(R.p.fog_lpm))) notes.push('Phun sương: chưa có thông số cấp béc / lưu lượng béc.');
  if (notes.length) h += `<details class="sec" open><summary>Lưu ý (${notes.length})</summary><div class="in">${notes.map(n => `<div class="note">${esc(n)}</div>`).join('')}</div></details>`;
  if (qlDanShown(R)) h += `<details class="sec" open><summary>Quản lý đàn khi nóng</summary><div class="in">${QLDAN.map(t => `<div class="note">${esc(t)}</div>`).join('')}</div></details>`;
  if (R.lv.phia === 'nong' && R.h.fans.n > 0 && !R.quick && (R.N.fam === 'tunnel' || (R.S && R.S.fam === 'tunnel'))) { const n0 = R.N.fam === 'tunnel' ? R.N.n : Math.max(1, R.S && R.S.fam === 'tunnel' ? R.S.n : 1);
    h += `<details class="sec"><summary>Thử nhanh số quạt tunnel</summary><div class="in"><label>Số quạt: <b id="thuN">${n0}</b> / ${R.h.fans.n}</label><input type="range" id="thuQ" min="1" max="${R.h.fans.n}" step="1" value="${n0}"><div id="thuOut">${thuQuatHtml(R, n0)}</div></div></details>`; }
  h += `<details class="sec"><summary id="lsSum">Lịch sử chuồng này (${histOf(R.chuongId).length} lượt)</summary><div class="in" id="lsIn">${lichSuHtml(R.chuongId)}<div class="row2"><button class="btn alt" id="lsCsv">Xuất file CSV</button><button class="btn alt" id="lsXoa">Xóa lịch sử chuồng này</button></div></div></details>`;
  /* Tầng 3 — chi tiết */
  const miss = missText(R.h);
  h += `<details class="sec"><summary>Chi tiết tính toán</summary><div class="in">
   <div class="kv"><span>Ngoài trời (${esc(nguonNgoai(R))})</span><b>${vn(R.To)}°C · ${vn(R.RHo, 0)}%</b></div>
   <div class="kv"><span>Mục tiêu theo tuổi (Cobb 2021, tra ở ẩm ${vn(R.rhMt, 0)}% — ${esc(AM_NGUON[R.meas.rhNguon] || 'đo')})</span><b>${vn(R.mt)}°C${R.mtKhoang ? ` (khoảng ${vn(R.mtKhoang[0])}–${vn(R.mtKhoang[1])} nếu ẩm sai ±10%)` : ''}</b></div>
   <div class="kv"><span>Khí dự báo khi chạy theo mô hình</span><b>${rec.khi.t != null ? vn(rec.khi.t) + '°C · ' + vn(rec.khi.rh, 0) + '%' : 'đầu giàn ' + vn(rec.khi.dau_gian) + ' · giữa ' + vn(rec.khi.giua) + ' · đầu quạt ' + vn(rec.khi.dau_quat) + '°C'}</b></div>
   <div class="kv"><span>Sàn thông gió</span><b>${vn(rec.san.m3kgh, 2)} m³/kg/h</b></div>
   ${rec.co2 ? `<div class="kv"><span>CO₂ dự báo trung bình (cuối pha nghỉ cao hơn)</span><b>${vn(rec.co2, 0)} ppm${rec.co2 >= 2500 && rec.co2 < 3000 ? ' · mức sàn, đạt chuẩn ≤ 3.000' : ''}</b></div>` : ''}
   ${R.sim && R.sim.t != null ? `<div class="kv"><span>Dự báo cho trạng thái đang chạy</span><b>${vn(R.sim.t)}°C · ${vn(R.sim.rh, 0)}%</b></div>` : ''}
   <div class="hint">${miss.length ? 'Chưa có thông số: ' + esc(miss.join(', ')) + ' — app dùng mặc định an toàn' : 'Hồ sơ chuồng đủ thông số'}. Quy ước chưa đo thực địa: hệ số gió tầm gà k = 1; thời gian khô giàn; phun sương φ 0,6; mốc thang mức; ngưỡng bù 0,3°C. App ${APP_VERSION} · lõi ${C.VERSION}.</div>
  </div></details>`;
  $('result').innerHTML = h; if ($('result').scrollIntoView) $('result').scrollIntoView({ behavior: 'smooth' });
  $('redoBtn').onclick = () => {
    before = lastRes; ['mT', 'mR', 'mTw', 'mTp', 'mTf', 'mRf', 'mV1', 'mV2', 'mV3', 'mKhe', 'mCO2', 'mNH3'].forEach(i => { $(i).value = ''; }); seg('segGa', ''); seg('segKhu', '');
    if (window.scrollTo) window.scrollTo(0, 0);
    say('Chỉnh theo khuyến cáo, chờ ≥ 10 phút (tunnel ≥ 5 phút), ghi lại trạng thái mới rồi đo lại đúng các vị trí cũ và bấm Tính.');
  };
  $('shareBtn').onclick = share;
  /* chụp giá trị lúc bấm (sau await không đọc lại chuồng / kết quả đang mở) */
  if (R.amDo && R.amDo.du && $('amLuu')) { const idA = R.chuongId, rec = { k: +R.amDo.k_luu.toFixed(2), k_do: +R.amDo.k_do.toFixed(2), tuoi: R.d, at: Date.now(), ngay: new Date().toLocaleDateString('vi-VN'), moc: amMoc(R.p) };
    $('amLuu').onclick = async () => {
      if (!(await ask(`Lưu hệ số ẩm chuồng ×${vn(rec.k, 2)}? Chỉ đúng khi: đã ổn định ≥ 20 phút sau lần đổi quạt, không nắng chiếu (đêm / trời âm), lưu lượng quạt trong hồ sơ là số đo mặt quạt, máy Kestrel đã để cân bằng nhiệt trước khi đọc; chạy hẹn giờ thì đọc vài lần trong một chu kỳ rồi lấy trung bình.`))) return;
      const q = profs.find(x => x.id === idA); if (!q) return;
      q.am_chuong = rec; saveProfiles(); if (actId === idA) { renderTK(); }
      await say(`Đã lưu hệ số ẩm ×${vn(rec.k, 2)} — lõi dùng cho gà ${amKhoang(rec.tuoi)} ngày, trong ${AM_HAN_NGAY} ngày tới. Bấm "Đo lại sau chỉnh" / tính lại để thấy kết quả theo hệ số mới.`);
    }; }
  if ($('k6Box')) {
    K6.forEach((_, i) => { const b = $('k6_' + i); if (b) b.onclick = e => { const t = e.target.closest && e.target.closest('button'); if (!t) return; R.k6[i] = t.dataset.v; seg('k6_' + i, t.dataset.v); if ($('k6Ket')) $('k6Ket').textContent = k6Ket(R); }; });
    if ($('k6Tinh')) $('k6Tinh').onclick = async () => { const loi = loiOSo([['k6N', 'Số quạt quay thật', true]]); if (loi) { await say(loi); return; } const n = num('k6N'); if (n == null || n < 1 || n !== Math.round(n) || n > R.h.fans.n) { await say(`Nhập số quạt quay thật 1–${R.h.fans.n}.`); return; } $('sN').value = n; calc(); };
  }
  const idLs = R.chuongId;
  if ($('lsCsv')) $('lsCsv').onclick = () => { try { const b = new Blob([xuatCSV(idLs)], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'lich-su-luot-kiem.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } catch (e) { say('Không xuất được file trên máy này.'); } };
  if ($('lsXoa')) $('lsXoa').onclick = async () => { if (await ask('Xóa toàn bộ lịch sử lượt kiểm của chuồng này trên máy? Không lấy lại được.')) { clearHist(idLs); const box = $('lsIn'); if (box) { const t = box.querySelector ? box.querySelector('table') : null; if (t) t.remove(); const hi = box.querySelector ? box.querySelector('.hint') : null; if (hi) hi.textContent = 'Đã xóa lịch sử chuồng này trên máy.'; } if ($('lsSum')) $('lsSum').textContent = 'Lịch sử chuồng này (0 lượt)'; } };
  const tq = $('thuQ');
  if (tq) tq.oninput = () => { const n = +tq.value; $('thuN').textContent = n; $('thuOut').innerHTML = thuQuatHtml(R, n); };
}
const GA_TXT = { lanh: '🥶 dồn cục', dat: '🙂 rải đều', nong: '😮 há mỏ', ratnong: '🥵 xòe cánh, nằm bệt' };
const AM_NGUON = { do: 'đo', kho_uot: 'nhiệt kế khô–ướt', uoc_tinh: 'ước tính, chưa đo' };
function nguonNgoai(R) {
  const lucGps = R.wxAt || (wx && wx.at);
  return R.src === 'kestrel' ? 'Kestrel' : R.src === 'nhiet_tay' ? `nhiệt kế + ẩm GPS${lucGps ? ' lúc ' + hhmm(lucGps) : ''}` : R.src === 'nhiet_tay_am_thu' ? 'nhiệt kế + ẩm ước tính thô theo kiểu trời' : 'Open-Meteo' + (R.wxAt ? ' lúc ' + hhmm(R.wxAt) : '');
}
function shareText(R) {
  const lv = R.lv;
  const lines = [`${label(R.p)} · gà ${R.d} ngày · ${new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })} · ngoài ${vn(R.To)}°C/${vn(R.RHo, 0)}% (${nguonNgoai(R)})`,
    `${gioiHanLoai(R) ? LV_GH[gioiHanLoai(R)] + ' · gà ' : ''}${LV[lv.muc][0]}${lv.gasLead ? ' khí' : lv.phia === 'nong' ? ' nóng' : lv.phia === 'lanh' ? ' lạnh' : ''}${lv.theoGa ? ` (theo hành vi gà; số tính lệch ${vn(lv.lech)}°C)` : `: lệch ${vn(lv.lech)}°C`}${toiDa(R) && lv.cham_tran && !/^Đã hết khả năng thiết bị/.test(dauTin(R)) ? ' (đã hết khả năng thiết bị)' : ''}${dauTin(R) ? ' — ' + dauTin(R) : ''}`];
  if (R.S) { const ch = R.rows.filter(r => r.doi); lines.push(ch.length ? 'Đổi: ' + ch.map(r => `${r.name} ${r.dang} → ${r.nen}`).join('; ') : 'Giữ cách đang chạy.'); }
  else lines.push('Nên chạy: ' + R.rows.filter(r => r.nen !== '—' && r.nen !== 'Tắt').map(r => `${r.name} ${r.nen}`).join('; '));
  if (R.ga) lines.push(`Theo số: ${lvChu(R.lvSo)} · Theo gà: ${GA_TXT[R.meas.ga]}${R.ga.khop ? '' : R.S ? ' (khác nhau — chỉnh theo gà 1 nấc)' : ' (khác nhau)'}`);
  if (R.meas.rhNguon && R.meas.rhNguon !== 'do') lines.push(`Ẩm trong chuồng: ${vn(R.rhMt, 0)}% (${AM_NGUON[R.meas.rhNguon]})${R.mtKhoang ? ` → mục tiêu ${vn(R.mtKhoang[0])}–${vn(R.mtKhoang[1])}°C` : ''}.`);
  if (R.duoiFminNote) lines.push(R.duoiFminNote);
  { const a = nhacAmChu(R), b = gioThaiAmChu(R); if (a) lines.push(a); if (b) lines.push(b); }
  if (R.quick) lines.push('Lượt nhanh — chưa chẩn đoán.');
  else if (R.dg) lines.push(`Độ tin: mô hình ${R.dg.khop ? 'khớp' : 'chưa khớp'} số đo (số ngoài ${nguonNgoai(R)})` + (R.dg.goi_y.length ? ' · Gợi ý kiểm: ' + R.dg.goi_y.map(g => DIAG[g]).join(' ') : ''));
  R.gasNotes.forEach(n => lines.push(n));
  if (R.before) lines.push(`Trước chỉnh ${vn(R.before.lv.lech)}°C → sau chỉnh ${vn(lv.lech)}°C`);
  return lines.join('\n');
}
LK.shareText = () => lastRes && shareText(lastRes);
LK.thuQuat = () => lastRes && lastRes.lv.phia === 'nong' ? Array.from({ length: lastRes.h.fans.n }, (_, i) => thuQuat(lastRes, i + 1)) : null;
LK.duKien = () => lastRes && duKien(lastRes);
LK.debug = () => lastRes && { l6dbg: lastRes.l6dbg, how: lastRes.how, cn: lastRes.cn, mt: lastRes.mt, S: lastRes.S, N: lastRes.N, muc: lastRes.lv.muc, phia: lastRes.lv.phia, qS: lastRes.S ? planQ(lastRes.S, lastRes.h) : null, qN: planQ(lastRes.N, lastRes.h), san: lastRes.rec.san.Q, bad: hardCheck(lastRes.N, { h: lastRes.h, d: lastRes.d, To: lastRes.To, RHo: lastRes.RHo, meas: lastRes.meas, floorQ: lastRes.rec.san.Q, side: 0, rec: lastRes.rec, recFam: famOf(lastRes.rec.che_do), S: lastRes.S, skipDauGian: lastRes.skipDauGian }) };
function share() {
  const txt = shareText(lastRes);
  if (navigator.share) navigator.share({ text: txt }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => say('Đã chép — dán vào Zalo.'), () => say(txt));
  else say(txt);
}

/* ---------- Thiết kế (trong tab Hồ sơ) ---------- */
function renderTK() {
  const p = prof(), h = C.house(toCore(p)), padV = h.fans.n * h.fans.Qtun / (h.pad.area * 3600), geoQ1 = h.inlets.len * h.inlets.maxOpen * 13717 * Math.sqrt(h.Pthrow / 24.9);
  const kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
  const nThuc = h.inlets.n;
  let s = '<div class="card"><p class="step">Cửa gió vách — thiết kế De Heus (Combi) so với thực</p>' +
    kv('Lưu lượng cửa vách thiết kế', `${vn(h.inletDesignQ, 0)} m³/h (≈ ${vn(h.inletDesignQ / h.qv)} quạt)`) + kv('Số cửa thiết kế (loại ' + h.inlets.type + ')', h.inletDesignN + ' cửa') +
    kv('Số cửa thực', nThuc ?? 'chưa có thông số') +
    kv(nThuc != null ? 'Sức chứa cửa vách thực (theo kích thước cửa, ở ' + vn(h.Pthrow, 0) + ' Pa)' : 'Sức chứa cửa vách (giả định đủ số cửa thiết kế)', `${vn(h.inletCapQ / h.qv)} quạt`) +
    kv('1 cửa theo kích thước khai (dài × mở tối đa)', `${vn(geoQ1, 0)} m³/h`) +
    (nThuc != null && nThuc < h.inletDesignN ? `<div class="note w">Thiếu ${h.inletDesignN - nThuc} cửa so thiết kế — gà lớn ngày đông ấm (~19°C) cần tới ~4 quạt qua cửa vách.</div>` : '') +
    (geoQ1 < 0.8 * h.inlets.type ? `<div class="note w">Kích thước cửa khai (${vn(h.inlets.len, 2)} m × ${vn(h.inlets.maxOpen * 100)} cm) chỉ cho ~${vn(geoQ1, 0)} m³/h/cửa, thấp hơn loại ${h.inlets.type} m³/h — kiểm lại dài cửa / độ mở tối đa thực.</div>` : '') + '</div>';
  /* 14.113: chuồng dùng ống tròn — thay khung cửa lật bằng khung ống */
  if (laOng(p)) {
    const k = 13717 * Math.sqrt(h.Pthrow / 24.9), q1 = aOng(p) * k, can = 2 * Math.ceil(h.inletDesignQ / q1 / 2), n = blank(p.ong_n) ? null : +p.ong_n, q1q = 2 * Math.ceil(Math.max(0, h.qv - h.leak * k) / q1 / 2);
    s = '<div class="card"><p class="step">Ống gió vách — so với thiết kế De Heus (Combi)</p>' +
      kv('Ống', blank(p.ong_d) ? 'chưa có thông số — tạm tính Ø110 mm' : `Ø${vn(+p.ong_d, 0)} mm, lòng ~${vn(+p.ong_d - 2 * THANH_ONG_MM, 0)} mm`) +
      kv('1 ống ở ' + vn(h.Pthrow, 0) + ' Pa (hệ số ống quy ước ' + vn(CD_ONG, 2) + ')', `~${vn(q1, 0)} m³/h · ~${vn(3000 / q1, 0)} ống = 1 cửa 3.000`) +
      kv('Ống cần cho 1 quạt chạy cửa vách', `~${q1q} ống (${q1q / 2} mỗi bên)`) +
      kv('Lưu lượng cửa vách thiết kế', `${vn(h.inletDesignQ, 0)} m³/h → ~${can} ống`) +
      kv('Số ống thực (hai bên)', n ?? 'chưa có thông số') +
      kv('Sức chứa ống ở ' + vn(h.Pthrow, 0) + ' Pa', `${vn(h.inletCapQ / h.qv)} quạt`) +
      (n != null && n < can ? `<div class="note w">Thiếu ~${can - n} ống so thiết kế — gà lớn ngày đông ấm cần nhiều gió qua vách; thiếu thì phải hé giàn (bơm tắt) sớm.</div>` : '') +
      (n != null && n % 2 ? '<div class="note w">Tổng số ống lẻ — ống lắp đối xứng hai bên thường là số chẵn, kiểm lại.</div>' : '') +
      '<div class="hint">Hệ số chảy ống 0,75 là quy ước (ống thẳng, miệng nhô qua vách) — hiệu chuẩn bằng gió đo trong miệng ống.</div></div>';
  }
  s += '<div class="card"><p class="step">Áp suất & quạt</p>' + kv('Áp cần ném gió tới giữa (≤ 37 Pa)', vn(h.Pthrow, 1) + ' Pa') + kv('Tần số tối thiểu cửa vách', vn(h.fmin, 0) + ' Hz') +
    kv('Gió tunnel tối đa (hết quạt)', vn(h.vmax, 2) + ' m/s') + kv('Gió qua giàn khi hết quạt', vn(padV, 2) + ' m/s (UGA: giàn 15 cm ≤ 1,9 m/s)') +
    (h.Pthrow >= 37 ? '<div class="note w">Chuồng rộng: áp cần vượt ngưỡng 37 Pa → dùng quạt tuần hoàn + tấm hướng gió, không ép áp.</div>' : '') + '</div>';
  /* 14.121: hệ số ẩm chuồng (lưu từ lượt kiểm) */
  s += '<div class="card"><p class="step">Hệ số ẩm chuồng</p>' + (p.am_chuong
    ? kv('Đang lưu', `×${vn(Math.min(2, +p.am_chuong.k), 2)} (đo ×${vn(p.am_chuong.k_do, 2)} lúc gà ${esc(String(p.am_chuong.tuoi))} ngày, ${esc(p.am_chuong.ngay || '')})`) + `<div class="hint">${amHieuLuc(p) ? `Lõi nhân hơi nước gà thải với hệ số này cho gà ${amKhoang(p.am_chuong.tuoi)} ngày (giảm dần ở mép); ngoài khoảng đó dùng ×1.` : `Hết hiệu lực (${esc(amLyDoHet(p))}) — lõi dùng ×1. Đo lại ở lượt kiểm.`}</div>`
    : '<div class="hint">Chưa có — mô hình chỉ tính hơi nước gà thải (×1). Lượt kiểm đủ điều kiện (ẩm trong + ngoài đo bằng cùng Kestrel, sưởi tắt, cửa vách) sẽ cho lưu hệ số đo được.</div>') + '</div>';
  const miss = missText(h);
  s += `<div class="card"><p class="step">Thông số còn thiếu</p><div class="hint">${miss.length ? esc(miss.join(', ')) + ' — chưa có thông số, app đang dùng mặc định an toàn.' : 'Đủ thông số chính.'}</div></div>`;
  $('tkBody').innerHTML = s;
  $('appVer').textContent = `App ${APP_VERSION} · lõi ${C.VERSION}`;
}

/* ---------- Bản mới: báo, không tự tải lại giữa lúc đang nhập ---------- */
try {
  if (navigator.serviceWorker && navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      const b = $('lkBanner'); b.textContent = 'Có bản mới — bấm để dùng'; b.classList.add('on'); b.onclick = () => location.reload();
    });
  }
} catch (e) { /* trình duyệt không có service worker */ }

/* ---------- Khởi động ---------- */
try { if (document.body) document.body.classList.add('lkmode'); fillSelects(); renderForm(); applyLast(); toggleFields(); refreshCtx(); renderTK(); fetchWx(); window.__lkOK = true; }
catch (e) { console.error('Lượt kiểm:', e); }
})();
