// Đợt 1/1/2027 lần 2 (hồ sơ 14.118 → 14.119, anh duyệt 1/1 "duyệt"): bản 2027-01-01.2.
// R-G2 trong lượt kiểm: trời lạnh, ẩm đo > ẩm mục tiêu theo tuổi + 5% hoặc NH₃ 10–19, gà không nóng, không nồm, trạng thái khớp
// → tăng gió 1 nấc, sưởi giữ mục tiêu; trần = thấp hơn giữa mức máy sưởi giữ được mục tiêu và max(2 × sàn, 2 m³/h/kg). NH₃ ≥ 20 dùng cùng trần thải ẩm.
// Chạy: node test/dot-0101b.js [đường dẫn index.html]
const path = require('path');
const { run } = require('./luot-kiem.js');
const F = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '../index.html');
const S2 = { trai: 'Trại A', ten: 'A1', W: 14, L: 90, H: 2, N: 12000, fans_n: 9, Qmin: 40700, Qtun: 38000, vfd: false, pad: 60, fog: false, kw: 40, inl_n: 20, inl_type: 3000, tight: 10 };
const R = (sc, p) => run(F, Object.assign({ prof: Object.assign({}, S2, p || {}), seg: { segGa: 'dat' }, yes: true, mode: 'cua_vach' }, sc));
const T = [], t = (n, f) => T.push([n, f]);
const coKQ = r => /id="bangChay"/.test(r.html);
const how = r => (r.dbg && r.dbg.how) || '';
const rows = h => { const o = {}; for (const m of h.matchAll(/<tr class="(chg)?"><td>([^<]+)<\/td>(?:<td>([^<]*)<\/td>)?<td>([^<]*)<\/td><\/tr>/g)) o[m[2]] = { doi: !!m[1], dang: m[3], nen: m[4] }; return o; };
const T1 = s => { const m = s.match(/bật (\d+) giây/); return m ? +m[1] : null; };
const RG2 = /Trời lạnh mà /;

t('21 ngày, 12°C/88%, hẹn giờ 90/210 + sưởi, đo 23/85 → tăng 1 nấc (bật lâu hơn), giữ sưởi, câu R-G2', () => {
  const r = R({ vals: { age: 21, oT: 12, oR: 88, sN: 1, sT1: 90, sT2: 210, sSuoi: true, sInl: 20, mT: 23, mR: 85 } }), x = rows(r.html);
  return coKQ(r) && RG2.test(how(r)) && T1(x['Quạt'].nen) > 90 && /^Bật/.test(x['Sưởi'].nen); });
t('30 ngày, 10°C/90%, hẹn giờ 199/101 không sưởi, đo 22/84 → 1 quạt chạy hết + bật sưởi (trần 2 m³/h/kg)', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 1, sT1: 199, sT2: 101, sSuoi: false, sInl: 20, mT: 22, mR: 84 } }), x = rows(r.html);
  return coKQ(r) && RG2.test(how(r)) && /^1 quạt chạy hết/.test(x['Quạt'].nen) && /^Bật/.test(x['Sưởi'].nen); });
t('30 ngày, 1 quạt + sưởi, đo 21/84, không biến tần → giữ 1 quạt (2 quạt vượt trần), báo đã ở mức cao nhất + kiểm nền / núm uống', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 1, sSuoi: true, sGianHe: false, sInl: 20, mT: 21, mR: 84 } }), x = rows(r.html);
  return coKQ(r) && /^1 quạt chạy hết/.test(x['Quạt'].nen) && /mức cao nhất cho phép/.test(how(r)) && /núm uống/.test(how(r)); });
t('Nồm 20°C/97% (ngoài ≥ mục tiêu) → không áp R-G2', () => {
  const r = R({ vals: { age: 30, oT: 20, oR: 97, sN: 1, sT1: 199, sT2: 101, sSuoi: false, sInl: 20, mT: 21.5, mR: 88 } }); return coKQ(r) && !RG2.test(how(r)) && !/mức cao nhất cho phép/.test(how(r)); });
t('Gà há mỏ (nóng theo gà) → không áp R-G2', () => {
  const r = R({ seg: { segGa: 'nong' }, vals: { age: 21, oT: 12, oR: 88, sN: 1, sT1: 90, sT2: 210, sSuoi: true, sInl: 20, mT: 23, mR: 85 } }); return coKQ(r) && !RG2.test(how(r)); });
t('Ẩm đo 78% ở 30 ngày (ẩm mục tiêu 75% + 5 = 80%) → không áp', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 1, sT1: 199, sT2: 101, sSuoi: false, sInl: 20, mT: 21.5, mR: 78 } }); return coKQ(r) && !RG2.test(how(r)); });
t('Chưa có kW sưởi, đang sưởi → không tăng gió, báo "chưa có thông số máy sưởi"', () => {
  const r = R({ vals: { age: 21, oT: 8, oR: 85, sN: 1, sT1: 90, sT2: 210, sSuoi: true, sInl: 20, mT: 22.5, mR: 86 } }, { kw: '' }), x = rows(r.html);
  return coKQ(r) && !RG2.test(how(r)) && /chưa có thông số máy sưởi/.test(how(r)) && T1(x['Quạt'].nen) <= 90; });
t('Chưa có kW sưởi, không sưởi, chuồng dư nhiệt → tăng gió tới mức không cần sưởi, không bật sưởi', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 1, sT1: 199, sT2: 101, sSuoi: false, sInl: 20, mT: 22, mR: 85 } }, { kw: '' }), x = rows(r.html);
  return coKQ(r) && RG2.test(how(r)) && T1(x['Quạt'].nen) > 199 && /^Tắt/.test(x['Sưởi'].nen) && /chưa có thông số máy sưởi/.test(how(r)); });
t('Chưa có kW sưởi, khí đo đúng mục tiêu (không dư nhiệt) → không tăng gió', () => {
  const r = R({ vals: { age: 21, oT: 8, oR: 85, sN: 1, sT1: 90, sT2: 210, sSuoi: true, sInl: 20, mT: 21.2, mR: 86 } }, { kw: '' }), x = rows(r.html);
  return coKQ(r) && !RG2.test(how(r)) && T1(x['Quạt'].nen) <= 90; });
t('NH₃ 15, 14 ngày, ẩm 70% (không cao) → vẫn tăng 1 nấc, câu nêu NH₃', () => {
  const r = R({ vals: { age: 14, oT: 10, oR: 85, sN: 1, sT1: 60, sT2: 240, sSuoi: true, sInl: 20, mT: 24, mR: 70, mNH3: 15 } }), x = rows(r.html);
  return coKQ(r) && RG2.test(how(r)) && /NH₃ 15/.test(how(r)) && T1(x['Quạt'].nen) > 60; });
t('NH₃ 25, 37 ngày, 1 quạt (~2 × sàn) → khí độc tăng 1 nấc quá 2 × sàn tới trần 2 m³/h/kg: 2 quạt', () => {
  const r = R({ vals: { age: 37, oT: 12, oR: 80, sN: 1, sSuoi: false, sInl: 20, mT: 21, mR: 75, mNH3: 25 } }), x = rows(r.html);
  return coKQ(r) && /^2 quạt/.test(x['Quạt'].nen); });
t('Trạng thái không khớp (3 quạt + sưởi 40 kW + hé giàn, đo 21/84) → không áp R-G2', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 3, sSuoi: true, sGianHe: true, sInl: 20, mT: 21, mR: 84 } }); return coKQ(r) && /Trạng thái không khớp/.test(how(r)) && !RG2.test(how(r)); });
t('Đang tunnel → không áp R-G2', () => {
  const r = R({ mode: 'tunnel', vals: { age: 30, oT: 12, oR: 90, sN: 1, sSuoi: false, mT: 21.5, mR: 86 } }); return coKQ(r) && !RG2.test(how(r)); });
t('Sưởi máy nhỏ 10 kW, 30 ngày, hẹn giờ 199/101 + sưởi, đo 21/86 → tăng không vượt mức máy sưởi giữ được', () => {
  const r = R({ vals: { age: 30, oT: 8, oR: 85, sN: 1, sT1: 199, sT2: 101, sSuoi: true, sInl: 20, mT: 21, mR: 86 } }, { kw: 10 }), x = rows(r.html);
  return coKQ(r) && !/^1 quạt chạy hết/.test(x['Quạt'].nen) && /máy sưởi 10 kW/.test(how(r)); });

const text = h => h.replace(/<[^>]+>/g, ' ');
const C = require(path.join(__dirname, '../climate-core.js'));
/* ---- soát 1/1 lần 2, v1 (bài của người soát) ---- */
t('Soát v1 Chặn 1a — gà dồn cục (lạnh), 21 ngày, 12°C/88%, hẹn giờ 90/210 + sưởi, đo 23/85 → không được tăng gió quá mức đang chạy', () => {
  const r = R({ seg: { segGa: 'lanh' }, vals: { age: 21, oT: 12, oR: 88, sN: 1, sT1: 90, sT2: 210, sSuoi: true, sInl: 20, mT: 23, mR: 85 } });
  return r.dbg && r.dbg.qN <= r.dbg.qS * 1.001; });
t('Soát v1 Chặn 1b — gà dồn cục (lạnh), 30 ngày, 10°C/90%, hẹn giờ 199/101 + sưởi, đo 19/88 → không được tăng gió quá mức đang chạy', () => {
  const r = R({ seg: { segGa: 'lanh' }, vals: { age: 30, oT: 10, oR: 90, sN: 1, sT1: 199, sT2: 101, sSuoi: true, sInl: 20, mT: 19, mR: 88 } });
  return r.dbg && r.dbg.qN <= r.dbg.qS * 1.001; });
t('Soát v1 Chặn 1c — số đo lạnh khi đang sưởi (30 ngày, 10°C/90%, 199/101 + sưởi, đo 17/88, chưa chọn hành vi gà): giữ bước làm ấm, không có câu "tăng gió 1 nấc"', () => {
  const r = R({ seg: { segGa: '' }, vals: { age: 30, oT: 10, oR: 90, sN: 1, sT1: 199, sT2: 101, sSuoi: true, sInl: 20, mT: 17, mR: 88 } });
  return r.dbg && r.dbg.qN < r.dbg.qS * 0.999 && !/tăng gió 1 nấc/.test(how(r)); });
t('Soát v1 Chặn 1d — gà 4 ngày dồn cục, 17°C/90%, 60/240 + sưởi, đo 27,4/76: câu "tăng gió 1 nấc" thì dòng Quạt phải tăng so với đang chạy', () => {
  const r = R({ seg: { segGa: 'lanh' }, vals: { age: 4, oT: 17, oR: 90, sN: 1, sT1: 60, sT2: 240, sSuoi: true, sInl: 20, mT: 27.4, mR: 76 } });
  return r.dbg && !(/tăng gió 1 nấc/.test(how(r)) && r.dbg.qN <= r.dbg.qS * 1.001); });
t('Soát v1 Nên sửa 2 — R-N4 + R-G2, gà 1 ngày, 5°C/75%, 60/240 + sưởi, đo 28,2/76: không được nói "quá mức cần để thải ẩm" khi ở lưu lượng mới chính mô hình dự ẩm > mục tiêu', () => {
  const v = { age: 1, oT: 5, oR: 75, sN: 1, sT1: 60, sT2: 240, sSuoi: true, sInl: 20, mT: 28.2, mR: 76 };
  const r = R({ vals: v }); if (!r.dbg) return false;
  const RHm = C.bird(v.age).RHm, Ts = C.target(v.age, Math.min(RHm, 70)) - 0.5, ahO = C.AH(v.oT, v.oR), W = (C.AH(v.mT, v.mR) - ahO) * r.dbg.qS;
  const rhMoi = C.RHof(Ts, ahO + W / r.dbg.qN);
  return !(/quá mức cần để thải ẩm/.test(how(r)) && rhMoi > RHm + 5); });
t('Soát v1 Nên sửa 3 — 40 ngày, 12°C/90%, 1 quạt + sưởi (không biến tần), đo 21/86: gió mới ~1,2 m³/h/kg, không được nói "đã tới trần thải ẩm (2 m³/h/kg…) — ẩm do nền"', () => {
  const r = R({ vals: { age: 40, oT: 12, oR: 90, sN: 1, sSuoi: true, sInl: 20, mT: 21, mR: 86 } }); if (!r.dbg) return false;
  const kg = 2 * S2.N * C.bird(40).m;
  return !(/đã tới trần thải ẩm/.test(how(r)) && r.dbg.qN < 0.8 * kg); });
t('Soát v1 Nên sửa 4 — không đo ẩm (ẩm ước tính, kẹp 95%), 21 ngày, 12°C/95%, 60/240 + sưởi, đo 22,5: R-G2 không áp theo ẩm ước tính / không gọi là "chuồng ẩm 95%"', () => {
  const r = R({ vals: { age: 21, oT: 12, oR: 95, sN: 1, sT1: 60, sT2: 240, sSuoi: true, sInl: 20, mT: 22.5, mR: '' } });
  return r.dbg && !/Trời lạnh mà chuồng ẩm/.test(how(r)); });
t('Soát v1 Nên sửa 5 — 7 ngày, 8°C/85%, 45/255 + sưởi, đo 29/78: không được vừa "sưởi giữ mục tiêu 28,5°C" vừa "hạ nhiệt độ đặt … mục tiêu 27,0°C"', () => {
  const r = R({ vals: { age: 7, oT: 8, oR: 85, sN: 1, sT1: 45, sT2: 255, sSuoi: true, sInl: 20, mT: 29, mR: 78 } });
  const g = how(r).match(/sưởi giữ mục tiêu ([\d,]+)°C/), hs = text(r.html).match(/ấm hơn mục tiêu ([\d,]+)°C quá 1°C[^.]*hạ nhiệt độ đặt/);
  return r.dbg && !(g && hs && Math.abs(parseFloat(g[1].replace(',', '.')) - parseFloat(hs[1].replace(',', '.'))) > 1); });

t('Soát v1 Nên sửa 4b — không đo ẩm, 21 ngày, 12°C/95%, 90/210 + sưởi, đo 22,5 (còn đỏ ở 73ff600)', () => {
  const r = R({ vals: { age: 21, oT: 12, oR: 95, sN: 1, sT1: 90, sT2: 210, sSuoi: true, sInl: 20, mT: 22.5, mR: '' } });
  return r.dbg && !/Trời lạnh mà chuồng ẩm/.test(how(r)); });
t('Soát v1 Nên sửa 5b — 9 ngày, 8°C/85%, 45/255 + sưởi, đo 28/80: "sưởi giữ mục tiêu" và "hạ nhiệt độ đặt … mục tiêu" lệch nhau > 1°C (còn đỏ ở 73ff600)', () => {
  const r = R({ vals: { age: 9, oT: 8, oR: 85, sN: 1, sT1: 45, sT2: 255, sSuoi: true, sInl: 20, mT: 28, mR: 80 } });
  const g = how(r).match(/sưởi giữ mục tiêu ([\d,]+)°C/), hs = text(r.html).match(/ấm hơn mục tiêu ([\d,]+)°C quá 1°C[^.]*hạ nhiệt độ đặt/);
  return r.dbg && !(g && hs && Math.abs(parseFloat(g[1].replace(',', '.')) - parseFloat(hs[1].replace(',', '.'))) > 1); });


/* ---- soát 1/1 lần 2, v2 ---- */

t('Soát v2 Chặn A — 21 ngày, 12°C/88%, 90/210 + sưởi, đo 21/88: nhiệt độ đặt R-G2 phải không làm gà lạnh khi ẩm đã về mức app hứa (≥ mục tiêu ở ẩm đó − 1°C)', () => {
  const r = R({ vals: { age: 21, oT: 12, oR: 88, sN: 1, sT1: 90, sT2: 210, sSuoi: true, sInl: 20, mT: 21, mR: 88 } });
  const g = how(r).match(/sưởi giữ mục tiêu ([\d,]+)°C/), v = how(r).match(/ẩm về ~(\d+)%/); if (!r.dbg) return false; if (!g) return true;
  const rhHua = v ? +v[1] : C.bird(21).RHm; return num(g[1]) >= C.target(21, rhHua) - 1; });
t('Soát v2 Chặn B — chuồng 40 ống (sức chứa < 1 quạt), 30 ngày, 10°C/90%, 199/101 + sưởi, đo 21/86: R-G2 không được đẩy lên 1 quạt chạy liên tục rồi hé giàn khí 10°C (R-N8)', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 1, sT1: 199, sT2: 101, sSuoi: true, mT: 21, mR: 86 } }, { inl_kieu: 'ong', ong_d: 110, ong_n: 40 });
  const x = rows(r.html); return r.dbg && !/Hé giàn/.test((x['Giàn / phun'] || {}).nen || ''); });
t('Soát v2 Chặn B2 — 4 cửa vách, cùng ca: không đẩy từ hẹn giờ lên chạy liên tục ở > 37 Pa', () => {
  const r = R({ vals: { age: 30, oT: 10, oR: 90, sN: 1, sT1: 199, sT2: 101, sSuoi: true, sInl: 4, mT: 21, mR: 86 } }, { inl_n: 4 });
  const x = rows(r.html), q = x['Quạt'] || {}, c = (x['Cửa vách'] || {}).nen || '';
  return r.dbg && !(/chạy hết/.test(q.nen || '') && /T1/.test(q.dang || '') && /&gt; 37|> 37/.test(c)); });
t('Soát v2 Nên sửa C — gà 1 ngày, 5°C/75%, 60/240 + sưởi, đo 28,2/76 (R-N4 cắt 8,2 → 3,1 nghìn): "ẩm dự kiến còn" phải tính ở lưu lượng mới', () => {
  const v = { age: 1, oT: 5, oR: 75, sN: 1, sT1: 60, sT2: 240, sSuoi: true, sInl: 20, mT: 28.2, mR: 76 };
  const r = R({ vals: v }); if (!r.dbg) return false; const m = how(r).match(/dự kiến còn ~(\d+)%/); if (!m) return true;
  const ahO = C.AH(v.oT, v.oR), W = (C.AH(v.mT, v.mR) - ahO) * r.dbg.qS, Tr = Math.max(v.mT, r.dbg.mt - 0.5);
  const rhMoi = Math.min(100, C.RHof(Tr, ahO + W / r.dbg.qN)); return Math.abs(+m[1] - rhMoi) <= 10; });


t('Soát v2 Chặn A (bước 2, theo lời khuyên mới) — 21 ngày, 12°C/88%, làm theo bước 1 (139/161 + sưởi giữ ~22,4°C, ẩm về 75%) → trong mục tiêu, không giảm gió', () => {
  const r = R({ vals: { age: 21, oT: 12, oR: 88, sN: 1, sT1: 139, sT2: 161, sSuoi: true, sInl: 20, mT: 22.4, mR: 75 } }), x = rows(r.html);
  return coKQ(r) && r.dbg.phia !== 'lanh' && T1(x['Quạt'].nen) >= 139; });

/* ---- soát 1/1 lần 2, v3 ---- */
const num = s => parseFloat(s.replace(',', '.'));
/* cận dưới nhiệt máy sưởi phải cấp thêm, neo số đo (không dùng mô hình): giữ Ts ở q mới so với đang giữ T đo ở q cũ, cùng nhiệt gà; bỏ phần vỏ chuồng (UA·(Ts − T) ≥ 0) */
const canDuoi = (v, r, Ts) => (0.335 * r.dbg.qN * (Ts - v.oT) - 0.335 * r.dbg.qS * (v.mT - v.oT)) / 1000;
const ca = (ten, v, kw) => t(ten, () => {
  const r = R({ vals: v }, { kw }); if (!r.dbg) return false; const m = how(r).match(/sưởi giữ ~?([\d,]+)°C/);
  if (!/tăng gió 1 nấc/.test(how(r)) || !m) return true; return canDuoi(v, r, num(m[1]) - 0.5) <= kw * 1.05; });
ca('Soát v3 Chặn — 21 ngày, 15°C/90%, 150/150 + sưởi, máy 10 kW, đo 20,1/90: tăng gió + "sưởi giữ ~22,4°C" cần ≥ ~26 kW (neo số đo) > 10 kW',
  { age: 21, oT: 15, oR: 90, sN: 1, sT1: 150, sT2: 150, sSuoi: true, sInl: 20, mT: 20.1, mR: 90 }, 10);
ca('Soát v3 Chặn — 28 ngày, 10°C/90%, 150/150 + sưởi, máy 10 kW, đo 18,1/90: cần ≥ ~28 kW > 10 kW',
  { age: 28, oT: 10, oR: 90, sN: 1, sT1: 150, sT2: 150, sSuoi: true, sInl: 20, mT: 18.1, mR: 90 }, 10);
ca('Soát v3 Chặn — 28 ngày, 15°C/90%, 150/150 + sưởi, máy 20 kW, đo 18,1/90 (máy cỡ thường)',
  { age: 28, oT: 15, oR: 90, sN: 1, sT1: 150, sT2: 150, sSuoi: true, sInl: 20, mT: 18.1, mR: 90 }, 20);

function runAll(ok) { for (const [n, f] of T) { let p = false; try { p = f(); } catch (e) { p = false; } ok(p, n); } }
module.exports = { runAll };
if (require.main === module) { let red = 0; runAll((c, n) => { if (!c) red++; console.log((c ? '  xanh ' : '  ĐỎ   ') + n); }); console.log(`${red}/${T.length} đỏ`); process.exit(red ? 1 : 0); }
