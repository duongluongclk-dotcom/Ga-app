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
const cmt = ['index.html', 'sw.js', 'climate-core.js'].flatMap(f => check(R(f)));
ok(cmt.length === 0, 'Chú thích // không nuốt mã', cmt.slice(0, 5).join(' | '));
const kb = Buffer.byteLength(html) / 1024;
ok(kb <= 900, `Kích thước index.html ${kb.toFixed(0)} KB ≤ 900 KB`);
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
ok(dup.length === 0, 'Không trùng id', dup.join(', '));

// 2. Lõi nhúng đúng từng byte với climate-core.js
console.log('2. Lõi một nguồn');
const emb = (html.match(/<script id="climate-core">([\s\S]*?)<\/script>/) || [])[1];
ok(emb !== undefined && emb === coreSrc.replace(/<\/script/gi, '<\\/script'), `Lõi nhúng = climate-core.js (sha ${sha(coreSrc)})`, emb === undefined ? 'không thấy <script id="climate-core">' : `nhúng ${sha(emb)} — chạy node tools/build.js`);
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
console.log('4. Bảng kịch bản vàng v4 (22 ca)');
const gold = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/golden_v4.json'), 'utf8'));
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

// 5. Đối chiếu mô hình Python tham chiếu (320 ca, chuồng 200 cửa)
console.log('5. Đối chiếu Python (320 ca)');
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/py_ref.json'), 'utf8'));
const h = C.house({ fans: { vfd: true }, fog: { co: true }, heater: { kw: 40 }, inlets: { n: 200 } });
let st = { mode: 0, lech: 0, Q: 0 };
for (const r of ref) {
  const o = C.recommend(h, r.d, r.T, r.R);
  const mode = o.che_do.startsWith('tunnel') ? 'tunnel' : (o.che_do === 'chuyen_tiep' ? 'chuyen_tiep' : 'toi_thieu');
  if (mode !== r.mode) st.mode++;
  else { if (Math.abs(o.lech - r.lech) > 0.15) st.lech++; if (Math.abs(o.Q - r.Q) / Math.max(r.Q, 1) > 0.03) st.Q++; }
}
ok(st.mode + st.lech + st.Q === 0, `${ref.length} ca: lệch chế độ ${st.mode} · lệch nhiệt > 0,15 ${st.lech} · lệch Q > 3% ${st.Q}`);

console.log(`\nKết quả: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
