// Kiểm chú thích "//" nuốt mã: chỉ cho phép "//" trên dòng riêng hoặc sau câu lệnh đã đóng (; { } ,).
// Dùng: node tools/kiem-chu-thich.js <file.js|file.html> ...  → in lỗi, mã thoát 1 nếu có lỗi.
'use strict';
const fs = require('fs');

// Tách mã JS: file .html lấy nội dung các thẻ <script>
function jsBlocks(file) {
  const src = fs.readFileSync(file, 'utf8');
  if (!/\.html?$/i.test(file)) return [{ code: src, line0: 0 }];
  const out = [];
  const re = /<script[^>]*>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(src))) out.push({ code: m[1], line0: src.slice(0, m.index + m[0].indexOf('>') + 1).split('\n').length - 1 });
  return out;
}

// Quét từng ký tự, bỏ qua chuỗi '…' "…" `…`, regex và chú thích khối; trả các vị trí "//" là chú thích dòng
function lineComments(code) {
  const hits = [];
  let i = 0, line = 0, lineStart = 0, tpl = 0;
  const n = code.length;
  let prevSig = '';
  const regexPrev = '(,=:[!&|?{};+-*%<>~^';
  while (i < n) {
    const c = code[i], d = code[i + 1];
    if (c === '\n') { line++; lineStart = i + 1; i++; continue; }
    if (c === '/' && d === '*') { const e = code.indexOf('*/', i + 2); const seg = code.slice(i, e < 0 ? n : e + 2); line += (seg.match(/\n/g) || []).length; if (seg.includes('\n')) lineStart = i + seg.lastIndexOf('\n') + 1; i += seg.length; continue; }
    if (c === '/' && d === '/') {
      const before = code.slice(lineStart, i).trim();
      hits.push({ line, before });
      const e = code.indexOf('\n', i); i = e < 0 ? n : e; continue;
    }
    if (c === '"' || c === "'") { i++; while (i < n && code[i] !== c && code[i] !== '\n') { if (code[i] === '\\') i++; i++; } i++; prevSig = 'a'; continue; }
    if (c === '`') {
      // chuỗi mẫu, bỏ qua cả phần ${…} lồng đơn giản
      i++; let depth = 0;
      while (i < n) { const ch = code[i]; if (ch === '\\') { i += 2; continue; } if (ch === '\n') { line++; lineStart = i + 1; }
        if (depth === 0 && ch === '`') break; if (ch === '$' && code[i + 1] === '{') { depth++; i += 2; continue; } if (depth > 0 && ch === '}') { depth--; } i++; }
      i++; prevSig = 'a'; continue;
    }
    if (c === '/' && (prevSig === '' || regexPrev.includes(prevSig) || /\b(return|typeof|case|in|of)$/.test(code.slice(lineStart, i).trimEnd()))) {
      i++; let cls = false; while (i < n && code[i] !== '\n') { const ch = code[i]; if (ch === '\\') { i += 2; continue; } if (ch === '[') cls = true; else if (ch === ']') cls = false; else if (ch === '/' && !cls) break; i++; }
      i++; prevSig = 'a'; continue;
    }
    if (!/\s/.test(c)) prevSig = c;
    i++;
  }
  return hits;
}

function check(file) {
  const errs = [];
  for (const b of jsBlocks(file)) {
    for (const h of lineComments(b.code)) {
      if (h.before === '' || /[;{},]$/.test(h.before)) continue;
      errs.push(`${file}:${b.line0 + h.line + 1}: "//" sau mã chưa đóng → "${h.before.slice(-60)}"`);
    }
  }
  return errs;
}

if (require.main === module) {
  const errs = process.argv.slice(2).flatMap(check);
  errs.forEach(e => console.log(e));
  console.log(errs.length ? `❌ ${errs.length} chỗ chú thích có thể nuốt mã` : '✅ Chú thích: không có chỗ nuốt mã');
  process.exit(errs.length ? 1 : 0);
}
module.exports = { check };
