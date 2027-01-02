// Chạy 1 kịch bản lượt kiểm trên index.html bằng DOM giả lập (tiến trình con, có hạn giờ ở phía gọi).
// Dùng: node test/luot-kiem-chay.js <index.html> '<json kịch bản>'  → in JSON {html, msg, ctx}
'use strict';
const fs = require('fs'), vm = require('vm');
const [file, scJson] = process.argv.slice(2);
const sc = JSON.parse(scJson);
const html = fs.readFileSync(file, 'utf8');
/* chỉ chạy lõi + phần lượt kiểm (các khối của tab cũ đã có bài khoá riêng) */
const blocks = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].map(m => ({ attr: m[1], code: m[2] }));
const core = blocks.find(b => /id="climate-core"/.test(b.attr) || /climate-core\.js — lõi tính/.test(b.code));
const ui = blocks.find(b => /id="luot-kiem"/.test(b.attr)) || blocks.find(b => /Hồ sơ chuồng/.test(b.code) && /segLuot/.test(b.code));
const store = {}; const msgs = [];
function cl() { const s = new Set(); return { add: x => s.add(x), remove: x => s.delete(x), toggle: (x, f) => { (f === undefined ? !s.has(x) : f) ? s.add(x) : s.delete(x); }, contains: x => s.has(x) }; }
const els = {};
function mk(id) { return { id, value: '', checked: false, innerHTML: '', textContent: '', style: {}, classList: cl(), dataset: {}, disabled: false,
  addEventListener(t, f) { this['on' + t + '_'] = f; }, scrollIntoView() {}, querySelector() { return null; }, querySelectorAll(sel) { return this.btns && sel === 'button' ? this.btns : []; } }; }
const get = id => els[id] || (els[id] = mk(id));
for (const m of html.matchAll(/id="([^"$]+)"/g)) get(m[1]);
for (const m of html.matchAll(/<input[^>]*id="([^"]+)"[^>]*>/g)) { const v = /value="([^"]*)"/.exec(m[0]); if (v) get(m[1]).value = v[1]; if (/checked/.test(m[0])) get(m[1]).checked = true; }
for (const sid of ['segLuot', 'segMode', 'segAmNgoai', 'segGa', 'segKhu']) {
  const blk = (html.match(new RegExp('id="' + sid + '"[^>]*>([\\s\\S]*?)</div>')) || [])[1] || '';
  get(sid).btns = [...blk.matchAll(/data-v="([^"]*)"( class="on")?/g)].map(m => { const b = mk(); b.dataset.v = m[1]; if (m[2]) b.classList.add('on'); return b; });
}
if (sc.prof) store['khga_v2_chuong'] = JSON.stringify([Object.assign({ id: 'c1' }, sc.prof)]);
store['khga_v2_active'] = JSON.stringify('c1');
const document = { getElementById: get, querySelector: () => null, querySelectorAll: () => [], body: mk('body') };
if (sc.store) Object.assign(store, sc.store);
/* 14.124: sc.wxJson → giả định vị + Open-Meteo trả JSON này (tọa độ 0,0 giả định) */
const nav = sc.wxJson ? { geolocation: { getCurrentPosition: cb => cb({ coords: { latitude: 0, longitude: 0 } }) } } : {};
/* soát 14.124 v1: sc.lechPhut → đồng hồ của app chạy trước sc.lechPhut phút sau khi lấy thời tiết (bấm tính muộn so với lúc lấy dự báo) */
const OFF = { v: 0 }; class D2 extends Date { constructor(...a) { if (a.length) super(...a); else super(Date.now() + OFF.v); } static now() { return Date.now() + OFF.v; } }
const ctx = { document, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, navigator: nav, fetch: sc.wxJson ? async () => ({ ok: true, json: async () => sc.wxJson }) : undefined, console: { error() {}, log() {} },
  alert: m => msgs.push(String(m)), confirm: () => true, prompt: () => {}, setTimeout, clearTimeout, Date: sc.lechPhut ? D2 : Date, Math, JSON, isFinite, parseFloat, String, Set, Object, Array, Number, Promise, Error, AbortController, location: { reload() {} } };
ctx.window = ctx; ctx.self = ctx; ctx.scrollTo = () => {};
vm.createContext(ctx);
vm.runInContext(core.code, ctx);
vm.runInContext(ui.code, ctx);
const setSeg = (id, v) => get(id).btns.forEach(b => b.classList.toggle('on', b.dataset.v === v));
setSeg('segLuot', sc.luot || 'A');
/* 7B (14.112): tên cũ Tối thiểu / Chuyển tiếp → nút "Cửa vách" khi trang không còn nút tên cũ */
if (sc.mode !== undefined) { const has = get('segMode').btns.some(b => b.dataset.v === sc.mode); setSeg('segMode', has || !/^(toi_thieu|chuyen_tiep)$/.test(sc.mode) ? sc.mode : 'cua_vach'); }
for (const [k, v] of Object.entries(sc.seg || {})) setSeg(k, v);
const set = (o) => { for (const [k, v] of Object.entries(o || {})) { if (typeof v === 'boolean') get(k).checked = v; else get(k).value = v == null ? '' : String(v); } };
/* bấm nút trước khi điền (ví dụ newBtn → chuồng mới) */
for (const id of sc.click || []) { const b = get(id); if (b.onclick) b.onclick(); }
set(sc.vals);
(async () => {
  if (sc.wxJson) await new Promise(r => setTimeout(r, 50));
  OFF.v = (sc.lechPhut || 0) * 60000;
  get('calcBtn').onclick();
  await new Promise(r => setTimeout(r, 300));
  /* hộp hỏi: sc.yes → bấm Đồng ý (ví dụ hỏi đổi phút → giây) */
  if (sc.yes) { const y = get('lkYes'); if (y.onclick) { y.onclick(); await new Promise(r => setTimeout(r, 300)); } }
  /* sc.no → bấm Không (27.7: câu hỏi gió vào qua đâu) */
  if (sc.no) { const n = get('lkNo'); if (n.onclick) { n.onclick(); await new Promise(r => setTimeout(r, 300)); } }
  /* sau khi tính: điền ô rồi bấm nút trong kết quả (ví dụ Kiểm 6 điểm → Tính lại) */
  if (sc.after) { set(sc.after.vals); const b = get(sc.after.click); if (b.onclick) { b.onclick(); await new Promise(r => setTimeout(r, 300)); } }
  /* 14.121: hộp hỏi sau nút trong kết quả (ví dụ Lưu hệ số ẩm) → Đồng ý */
  if (sc.afterYes) { const y = get('lkYes'); if (y.onclick) { y.onclick(); await new Promise(r => setTimeout(r, 300)); } }
  if (sc.redo) {
    get('redoBtn').onclick && get('redoBtn').onclick();
    set(sc.redo); for (const [k, v] of Object.entries(sc.redoSeg || {})) setSeg(k, v); get('calcBtn').onclick(); await new Promise(r => setTimeout(r, 300));
  }
  const box = get('lkBox').innerHTML;
  if (box) msgs.push(box.replace(/<[^>]+>/g, ' '));
  process.stdout.write(JSON.stringify({ profs: store['khga_v2_chuong'] || null, html: get('result').innerHTML, msg: msgs.join(' | '), ctx: get('ctx').textContent, share: ctx.LK && ctx.LK.shareText ? ctx.LK.shareText() : null, thu: ctx.LK && ctx.LK.thuQuat ? ctx.LK.thuQuat() : null, lichSu: ctx.LK && ctx.LK.lichSu ? ctx.LK.lichSu() : null, csv: ctx.LK && ctx.LK.xuatCSV ? ctx.LK.xuatCSV() : null, duKien: ctx.LK && ctx.LK.duKien ? ctx.LK.duKien() : null, dbg: ctx.LK && ctx.LK.debug ? ctx.LK.debug() : null }));
  process.exit(0);
})();
