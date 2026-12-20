// Nhúng mã nguồn vào index.html theo thẻ <script id="…">, đúng từng byte để mã kiểm khớp.
// Dùng: node tools/build.js   (sửa ở climate-core.js / src/luot-kiem.js, không sửa trong index.html)
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const PARTS = { 'climate-core': 'climate-core.js', 'luot-kiem': 'src/luot-kiem.js' };
const file = path.join(root, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const orig = html;
for (const [id, src] of Object.entries(PARTS)) {
  const code = fs.readFileSync(path.join(root, src), 'utf8');
  const open = `<script id="${id}">`;
  const a = html.indexOf(open);
  if (a < 0) { console.error(`Không thấy ${open} trong index.html`); process.exit(1); }
  const b = html.indexOf('</script>', a);
  html = html.slice(0, a + open.length) + code.replace(/<\/script/gi, '<\\/script') + html.slice(b);
}
// Bộ giữ app: tên CACHE theo phiên bản app
const ver = (fs.readFileSync(path.join(root, 'src/luot-kiem.js'), 'utf8').match(/APP_VERSION = '([^']+)'/) || [])[1];
const swf = path.join(root, 'sw.js');
const sw = fs.readFileSync(swf, 'utf8').replace(/const CACHE = '[^']*';/, `const CACHE = 'ga-app-${ver}';`);
fs.writeFileSync(swf, sw);
if (html !== orig) { fs.writeFileSync(file, html); console.log('Đã nhúng lõi + lượt kiểm vào index.html; sw.js CACHE = ga-app-' + ver); }
else console.log('index.html đã khớp nguồn; sw.js CACHE = ga-app-' + ver);
