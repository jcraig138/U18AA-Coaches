/* Profiles as PDF: one player, the whole team, a position group, or any picked players: whole team, a position group, or any picked players. One page per player. */
(function () {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let built = false;
const LIGHT = {"--color-border-line": "#e3e1dc", "--cds-chart-axis": "#9a978f", "--cds-chart-grid": "#e8e6e1", "--color-ok": "#2e7d32", "--color-bad": "#c62828", "--color-bg": "#ffffff", "--cds-border": "#d6d3cc", "--cds-text-secondary": "#5f5e5a", "--color-panel": "#f7f6f3", "--color-fg": "#1a1a1a", "--color-warn": "#b26a00", "--cds-surface-popover": "#ffffff", "--color-fg-muted": "#5f5e5a"};
function forceLight(on) { const nodes = [document.documentElement, ...document.querySelectorAll('.rv')]; nodes.forEach(n => { for (const k in LIGHT) { if (on) n.style.setProperty(k, LIGHT[k]); else n.style.removeProperty(k); } n.style.colorScheme = on ? 'light' : ''; }); }

function groups() {
  return [...$('pf-sel').querySelectorAll('optgroup')].map(g => ({ lab: g.label, opts: [...g.querySelectorAll('option')].map(o => ({ v: o.value, t: o.textContent })) }));
}
function boxes() { return [...$('pf-pick').querySelectorAll('input[type=checkbox][data-p]')]; }
function count() {
  const n = boxes().filter(b => b.checked).length, go = $('pf-go');
  go.textContent = n ? `Make PDF (${n} player${n > 1 ? 's' : ''})` : 'Pick players';
  go.disabled = !n;
}
function build() {
  const pick = $('pf-pick'), G = groups();
  if (!G.length) return false;
  pick.textContent = '';
  const quick = document.createElement('div'); quick.className = 'pf-pick-q';
  const qb = (lab, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rv-preset'; b.textContent = lab; b.addEventListener('click', () => { boxes().forEach(x => { x.checked = fn(x); }); count(); }); quick.appendChild(b); };
  qb('Whole team', () => true);
  G.forEach(g => qb(g.lab, x => x.dataset.g === g.lab));
  qb('Clear', () => false);
  pick.appendChild(quick);
  const cols = document.createElement('div'); cols.className = 'pf-pick-cols';
  G.forEach(g => {
    const fs = document.createElement('fieldset'); const lg = document.createElement('legend'); lg.textContent = g.lab; fs.appendChild(lg);
    g.opts.forEach(o => {
      const l = document.createElement('label'); const cb = document.createElement('input'); cb.type = 'checkbox'; cb.dataset.p = o.v; cb.dataset.g = g.lab;
      cb.addEventListener('change', count); l.append(cb, document.createTextNode(' ' + o.t)); fs.appendChild(l);
    });
    cols.appendChild(fs);
  });
  pick.appendChild(cols);
  const row = document.createElement('div'); row.className = 'pf-pick-q';
  const go = document.createElement('button'); go.type = 'button'; go.className = 'rv-preset pf-go'; go.id = 'pf-go'; go.addEventListener('click', () => run()); row.appendChild(go);
  const note = document.createElement('span'); note.className = 'rv-sub'; note.id = 'pf-pick-note'; note.textContent = 'One PDF, one page per player. Works on phone and computer.'; row.appendChild(note);
  pick.appendChild(row);
  count(); return true;
}
function loadH2C() {
  if (window.html2canvas) return Promise.resolve();
  return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = window.RV_H2C_SRC || 'h2c.js'; sc.onload = () => window.html2canvas ? res() : rej(new Error('renderer missing')); sc.onerror = () => rej(new Error('could not load the page renderer')); document.head.appendChild(sc); });
}
function b64bytes(d) { const s = atob(d.split(',')[1]); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function makePdf(imgs) {
  const W = 612, H = 792, M = 24, enc = new TextEncoder(), parts = [], offs = [];
  let len = 0; const push = x => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; };
  const obj = (n, body) => { offs[n] = len; push(n + ' 0 obj\n'); body(); push('\nendobj\n'); };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const n = imgs.length, kids = [];
  for (let i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => push('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>'));
  imgs.forEach((im, i) => {
    const p = 3 + i * 3, c = p + 1, x = p + 2;
    let w = W - 2 * M, h = w * im.h / im.w; if (h > H - 2 * M) { h = H - 2 * M; w = h * im.w / im.h; }
    const tx = (W - w) / 2, ty = H - M - h;
    const cs = 'q ' + w.toFixed(2) + ' 0 0 ' + h.toFixed(2) + ' ' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ' cm /Im0 Do Q';
    obj(p, () => push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + x + ' 0 R >> >> /Contents ' + c + ' 0 R >>'));
    obj(c, () => { push('<< /Length ' + cs.length + ' >>\nstream\n'); push(cs); push('\nendstream'); });
    obj(x, () => { push('<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.bytes.length + ' >>\nstream\n'); push(im.bytes); push('\nendstream'); });
  });
  const total = 3 + n * 3, xref = len;
  let t = 'xref\n0 ' + total + '\n0000000000 65535 f \n'; for (let i = 1; i < total; i++) t += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  push(t + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}
let busy = false;
async function run(list, btn) {
  const P = window.rvPF; if (!P || busy) return;
  const names = list || boxes().filter(b => b.checked).map(b => b.dataset.p); if (!names.length) return;
  busy = true;
  const go = btn || $('pf-go'), old = go.textContent; go.disabled = true; go.textContent = 'Preparing…';
  const note = $('pf-pick-note');
  const root = document.documentElement, prevT = root.getAttribute('data-theme');
  const stage = document.createElement('div'); stage.id = 'pf-stage'; stage.setAttribute('aria-hidden', 'true');
  stage.style.cssText = 'position:absolute;left:-20000px;top:0;width:1000px;';
  $('profiles').appendChild(stage);
  try {
    await loadH2C();
    forceLight(true); { const s = document.getElementById('pf-sel'); if (s && s.value) s.dispatchEvent(new Event('change')); }
    const c = P.prep(); if (!c || c === 'error') throw new Error('data not loaded');
    const label = Object.fromEntries([...$('pf-sel').options].map(o => [o.value, o.textContent]));
    const date = new Date().toLocaleDateString('en-CA', { day: 'numeric', month: 'short', year: 'numeric' });
    const imgs = [];
    for (let i = 0; i < names.length; i++) {
      const nm = names[i];
      go.textContent = names.length > 1 ? `Preparing ${i + 1} of ${names.length}…` : 'Preparing…';
      const pg = document.createElement('div'); pg.className = 'pf-page';
      pg.style.cssText = 'background:#fff;color:#141414;padding:16px;display:flex;flex-direction:column;gap:12px;';
      const hd = document.createElement('div'); hd.className = 'pf-print-head';
      hd.style.cssText = 'display:flex;justify-content:space-between;align-items:baseline;border-bottom:3px solid #F7CE46;padding-bottom:6px;font-size:13px;color:#555';
      const l1 = document.createElement('span'); l1.textContent = 'Waterloo Ravens U18 AA · Player profile · ' + (label[nm] || nm);
      const l2 = document.createElement('span'); l2.textContent = date; hd.append(l1, l2);
      const b = document.createElement('div'); b.className = 'pf-body';
      pg.append(hd, b); stage.appendChild(pg);
      (c.GO.some(r => r.goalie === nm) ? P.goalie : P.skater)(c, nm, b);
      await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
      const cv = await window.html2canvas(pg, { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true, windowWidth: 1300,
        onclone: d => { const s = d.getElementById('pf-stage'); if (s) s.style.left = '0px'; const st = d.createElement('style'); st.textContent = '#pf-stage .pf-good,#pf-stage .pf-work{box-shadow:none!important}#pf-stage .pf-good{border-left:4px solid #2e7d32!important}#pf-stage .pf-work{border-left:4px solid #F7CE46!important}'; d.head.appendChild(st); } });
      imgs.push({ w: cv.width, h: cv.height, bytes: b64bytes(cv.toDataURL('image/jpeg', 0.9)) });
      pg.remove();
    }
    const pdf = makePdf(imgs);
    const file = (names.length === 1 ? 'Ravens profile - ' + (label[names[0]] || names[0]) : `Ravens profiles - ${names.length} players`).replace(/[\\/:*?"<>|#]+/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
    let dl = null;
    try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
    if (dl) { try { await dl.save({ filename: file, data: pdf }); } catch (e) { if (!e || (e.code !== 'declined' && e.code !== 'rate_limited')) fallback(pdf, file); } }
    else fallback(pdf, file);
  } catch (e) {
    const msg = 'Could not build the PDF: ' + (e && e.message || e);
    if (note) note.textContent = msg; else alertless(msg);
  } finally {
    forceLight(false); { const s = document.getElementById('pf-sel'); if (s && s.value) s.dispatchEvent(new Event('change')); }
    stage.remove(); go.textContent = old; go.disabled = false; busy = false; if ($('pf-go')) count();
  }
}
function alertless(msg) { const s = $('pf-sel'); if (s) s.title = msg; console.warn(msg); }
function fallback(blob, file) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function init() {
  const pb = $('pf-print');
  if (pb && !pb.dataset.pdf) { pb.dataset.pdf = '1'; pb.textContent = 'PDF'; document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('#pf-print'); if (!t) return; e.stopImmediatePropagation(); e.stopPropagation(); e.preventDefault(); const v = $('pf-sel').value; if (v) run([v], t); }, true); }
  const btn = $('pf-set');
  if (btn) btn.textContent = 'PDF of several'; if (!btn || btn.dataset.ready) return; btn.dataset.ready = '1';
  btn.addEventListener('click', () => {
    const pick = $('pf-pick');
    if (!built) built = build();
    if (!built) { $('pf-sel').focus(); return; }
    pick.hidden = !pick.hidden; btn.setAttribute('aria-expanded', String(!pick.hidden));
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
