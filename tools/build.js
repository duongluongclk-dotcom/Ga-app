// Nhúng climate-core.js vào index.html (thẻ <script id="climate-core">), đúng từng byte để mã kiểm khớp.
// Dùng: node tools/build.js   (sửa lõi ở climate-core.js, không sửa trong index.html)
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const core = fs.readFileSync(path.join(root, 'climate-core.js'), 'utf8');
const file = path.join(root, 'index.html');
const html = fs.readFileSync(file, 'utf8');
const open = '<script id="climate-core">';
const a = html.indexOf(open);
if (a < 0) { console.error('Không thấy <script id="climate-core"> trong index.html'); process.exit(1); }
const b = html.indexOf('</script>', a);
const out = html.slice(0, a + open.length) + core.replace(/<\/script/gi, '<\\/script') + html.slice(b);
if (out !== html) { fs.writeFileSync(file, out); console.log('Đã nhúng lõi vào index.html'); } else console.log('index.html đã khớp lõi');
