/* Profiles to PDF on the Claude dashboard: pick one player, a group or the whole team, then Share > Export > PDF prints one page per player. */
(function () {
const $ = id => document.getElementById(id);
let chosen = [];
const LIGHT = {"--color-border-line": "#e3e1dc", "--cds-chart-axis": "#9a978f", "--cds-chart-grid": "#e8e6e1", "--color-ok": "#2e7d32", "--color-bad": "#c62828", "--color-bg": "#ffffff", "--cds-border": "#d6d3cc", "--cds-text-secondary": "#5f5e5a", "--color-panel": "#f7f6f3", "--color-fg": "#1a1a1a", "--color-warn": "#b26a00", "--cds-surface-popover": "#ffffff", "--color-fg-muted": "#5f5e5a"};
function forceLight(on) { const nodes = [document.documentElement, ...document.querySelectorAll('.rv')]; nodes.forEach(n => { for (const k in LIGHT) { if (on) n.style.setProperty(k, LIGHT[k]); else n.style.removeProperty(k); } n.style.colorScheme = on ? 'light' : ''; }); }

function groups() { return [...$('pf-sel').querySelectorAll('optgroup')].map(g => ({ lab: g.label, opts: [...g.querySelectorAll('option')].map(o => ({ v: o.value, t: o.textContent })) })); }
function boxes() { return [...$('pf-pick').querySelectorAll('input[type=checkbox][data-p]')]; }
function hint(msg) { const h = $('pf-hint'); if (h) h.textContent = msg; }
const HOW = 'To save or print: Share (top right), then Export, then PDF.';
function status() {
  if (chosen.length) hint(`${chosen.length} profile${chosen.length > 1 ? 's' : ''} ready, one page each. ${HOW}`);
  else hint(`The PDF will be the profile on screen. ${HOW}`);
}
function count() {
  const n = boxes().filter(b => b.checked).length, go = $('pf-go');
  go.textContent = n ? `Use these ${n} for the PDF` : 'Pick players';
  go.disabled = !n;
}
function build() {
  const pick = $('pf-pick'), G = groups(); if (!G.length) return false;
  pick.textContent = '';
  const quick = document.createElement('div'); quick.className = 'pf-pick-q';
  const qb = (lab, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rv-preset'; b.textContent = lab; b.addEventListener('click', () => { boxes().forEach(x => { x.checked = fn(x); }); count(); }); quick.appendChild(b); };
  qb('Whole team', () => true); G.forEach(g => qb(g.lab, x => x.dataset.g === g.lab)); qb('Clear', () => false);
  pick.appendChild(quick);
  const cols = document.createElement('div'); cols.className = 'pf-pick-cols';
  G.forEach(g => {
    const fs = document.createElement('fieldset'); const lg = document.createElement('legend'); lg.textContent = g.lab; fs.appendChild(lg);
    g.opts.forEach(o => { const l = document.createElement('label'); const cb = document.createElement('input'); cb.type = 'checkbox'; cb.dataset.p = o.v; cb.dataset.g = g.lab; cb.checked = chosen.includes(o.v); cb.addEventListener('change', count); l.append(cb, document.createTextNode(' ' + o.t)); fs.appendChild(l); });
    cols.appendChild(fs);
  });
  pick.appendChild(cols);
  const row = document.createElement('div'); row.className = 'pf-pick-q';
  const go = document.createElement('button'); go.type = 'button'; go.className = 'rv-preset pf-go'; go.id = 'pf-go';
  go.addEventListener('click', () => { chosen = boxes().filter(b => b.checked).map(b => b.dataset.p); pick.hidden = true; $('pf-set').setAttribute('aria-expanded', 'false'); status(); });
  const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'rv-preset'; reset.textContent = 'Back to the profile on screen';
  reset.addEventListener('click', () => { chosen = []; boxes().forEach(b => { b.checked = false; }); count(); status(); });
  row.append(go, reset); pick.appendChild(row);
  count(); return true;
}
let wrap = null;
function before() {
  forceLight(true); { const s = document.getElementById('pf-sel'); if (s && s.value) s.dispatchEvent(new Event('change')); }
  const P = window.rvPF; if (!P || !chosen.length || wrap) return;
  const c = P.prep(); if (!c || c === 'error') return;
  const label = Object.fromEntries([...$('pf-sel').options].map(o => [o.value, o.textContent]));
  const date = new Date().toLocaleDateString('en-CA', { day: 'numeric', month: 'short', year: 'numeric' });
  wrap = document.createElement('div'); wrap.id = 'pf-printwrap';
  $('profiles').appendChild(wrap);
  chosen.forEach(nm => {
    const pg = document.createElement('div'); pg.className = 'pf-page';
    const hd = document.createElement('div'); hd.className = 'pf-print-head';
    const a = document.createElement('span'); a.textContent = 'Waterloo Ravens U18 AA · Player profile · ' + (label[nm] || nm);
    const d = document.createElement('span'); d.textContent = date; hd.append(a, d);
    const b = document.createElement('div'); b.className = 'pf-body';
    pg.append(hd, b); wrap.appendChild(pg);
    (c.GO.some(r => r.goalie === nm) ? P.goalie : P.skater)(c, nm, b);
  });
  document.documentElement.classList.add('pf-printing');
}
function after() { if (wrap) { wrap.remove(); wrap = null; } document.documentElement.classList.remove('pf-printing'); forceLight(false); { const s = document.getElementById('pf-sel'); if (s && s.value) s.dispatchEvent(new Event('change')); } }
function init() {
  const btn = $('pf-set'), pb = $('pf-print'); if (!btn || btn.dataset.ready) return; btn.dataset.ready = '1';
  btn.textContent = 'Several players';
  const h = document.createElement('p'); h.className = 'rv-sub pf-hint'; h.id = 'pf-hint'; h.setAttribute('role', 'status');
  $('pf-pick').before(h);
  if (pb) { pb.textContent = 'PDF'; document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('#pf-print'); if (!t) return; e.stopImmediatePropagation(); e.stopPropagation(); e.preventDefault(); chosen = []; status(); h.classList.add('pf-flash'); setTimeout(() => h.classList.remove('pf-flash'), 1200); }, true); }
  btn.addEventListener('click', () => { const pick = $('pf-pick'); if (!pick.dataset.built) { if (!build()) return; pick.dataset.built = '1'; } pick.hidden = !pick.hidden; btn.setAttribute('aria-expanded', String(!pick.hidden)); });
  window.addEventListener('beforeprint', before); window.addEventListener('afterprint', after);
  status();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
