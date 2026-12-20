// Chạy app (DOM giả lập, không mạng) trên 56 ca khoá đợt 1 và trả kết quả từng khối hiển thị.
// 56 ca = 2 chuồng × tuổi 1/7/14/21/28/35/42 × 4 thời tiết (số giả định, không phải số trại thật).
'use strict';
const fs = require('fs');

function run(file, cases) {
  const html = fs.readFileSync(file, 'utf8');
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const init = {};
  for (const m of html.matchAll(/<input[^>]*id="([^"]+)"[^>]*>/g)) { const v = /value="([^"]*)"/.exec(m[0]); init[m[1]] = v ? v[1] : ''; }
  for (const m of html.matchAll(/<select id="([^"]+)">([\s\S]*?)<\/select>/g)) { const s = /<option value="([^"]+)" selected/.exec(m[2]) || /<option value="([^"]+)"/.exec(m[2]); init[m[1]] = s ? s[1] : ''; }
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
  const mk = (id) => {
    const e = { id, value: init[id] ?? '', textContent: '', _html: '', style: {}, dataset: {}, disabled: false, className: '',
      classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, f) { (f ?? !this._s.has(c)) ? this._s.add(c) : this._s.delete(c); }, contains(c) { return this._s.has(c); } },
      children: [], appendChild(c) { this.children.push(c); }, addEventListener() {}, _q: {}, querySelector(sel) { return this._q[sel] || (this._q[sel] = mk(id + sel)); }, querySelectorAll() { return []; }, remove() {}, setAttribute() {}, scrollIntoView() {} };
    Object.defineProperty(e, 'innerHTML', { get() { return this._html; }, set(v) { this._html = v; this.children = []; } });
    return e;
  };
  const els = {}; ids.forEach(id => { els[id] = mk(id); });
  const document = { getElementById: id => els[id] || (els[id] = mk(id)), querySelectorAll: () => [], querySelector: () => null, createElement: () => mk('_'), addEventListener() {}, body: mk('body') };
  const window = { addEventListener() {}, scrollTo() {} };
  const navigator = {}; const localStorage = { getItem: () => null, setItem() {} };
  const fn = new Function('document', 'window', 'navigator', 'localStorage', 'fetch', 'alert', 'confirm', 'module', 'self', '__cases', '__ids',
    scripts.join('\n;\n') + `
    ;const __out=[];
    for(const c of __cases){ for(const k in c){ const e=document.getElementById(k); if(e) e.value=String(c[k]); }
      try{ compute(); }catch(err){ __out.push({err:String(err)}); continue; }
      const o={}; for(const id of __ids){ const e=document.getElementById(id); const kids=e.children.map(x=>x._html||x.textContent).join('|')+Object.values(e._q).map(q=>q._html+q.children.map(x=>x._html).join('|')).join('#');
        const t=(e._html||'')+'§'+(e.textContent||'')+'§'+kids+'§'+[...e.classList._s].join(','); if(t!=='§§§') o[id]=t; }
      __out.push(o); }
    return __out;`);
  return fn(document, window, navigator, localStorage, () => Promise.reject(new Error('không mạng')), () => {}, () => true, undefined, window, cases, ids);
}

function cases() {
  const out = []; const W = [[16, 80, 24, 62], [25, 70, 27, 68], [33, 65, 31, 74], [36, 50, 33, 60]];
  const H = [{ 'in-w': 13, 'in-h': 2.1, 'in-l': 120, 'in-n': 18000 }, { 'in-w': 14, 'in-h': 2.0, 'in-l': 90, 'in-n': 12600, 'in-fans': 9, 'in-fancap': 40700 }];
  for (const h of H) for (const a of [1, 7, 14, 21, 28, 35, 42]) for (const [to, ho, ti, hi] of W) out.push(Object.assign({}, h, { 'in-age': a, 'in-tout': to, 'in-hout': ho, 'in-tinm': ti, 'in-hinm': hi }));
  return out;
}

module.exports = { run, cases };
