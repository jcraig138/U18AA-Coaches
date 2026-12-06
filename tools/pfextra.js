/* Player keys: scorecards in the style of Keys to winning, one per player metric. Big number is the last 5 games; bars are every game, green when the target was hit. */
(function () {
const ok = v => v != null && !isNaN(v);
const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
function rec(gs, c) {
  let w = 0, l = 0, t = 0;
  gs.forEach(g => { const r = ((c.games.get(g) || {}).result || '').charAt(0); if (r === 'W') w++; else if (r === 'L') l++; else if (r === 'T') t++; });
  const n = w + l + t; return { txt: `${w}-${l}-${t}`, pct: n ? Math.round(100 * (2 * w + t) / (2 * n)) + '%' : '—' };
}
function card(P, c, k) {
  // k: {label, fmt, target, tlab, hi, per: [{g, v, hit}], last5, season, def}
  const per = k.per, n = per.length, l5 = per.slice(-5);
  const meets = v => k.hi ? v >= k.target : v <= k.target;
  const close = v => k.hi ? v >= k.target * 0.9 : v <= k.target * 1.1;
  const st = !ok(k.last5) ? ['No data', 'warn'] : meets(k.last5) ? ['On target', 'good'] : close(k.last5) ? ['Close', 'warn'] : ['Off target', 'bad'];
  const cd = P.el('div', 'rv-tr rv-key ' + st[1]);
  const top = P.el('div', 'rv-trtop'); const lb = P.el('span', 'lab', k.label); if (k.def) lb.title = k.def; top.append(lb, P.el('span', 'rv-trdir', st[0]));
  const big = P.el('div', 'rv-trbig'); const unit = P.el('span', 'rv-ptunit'); unit.append(document.createTextNode('last 5 · target '), P.el('span', 'rv-keytgt', k.tlab));
  big.append(P.el('span', '', ok(k.last5) ? k.fmt(k.last5) : '—'), unit);
  const hitG = per.filter(d => d.hit).map(d => d.g), missG = per.filter(d => !d.hit).map(d => d.g), h = rec(hitG, c), m = rec(missG, c);
  const cmp = P.el('div', 'rv-trcmp', `Season ${ok(k.season) ? k.fmt(k.season) : '—'} · hit in ${hitG.length} of ${n} · last 5: ${l5.filter(d => d.hit).length} of ${l5.length}`);
  const cmp2 = P.el('div', 'rv-trcmp rv-keyrec'); const b = P.el('b', '', `Hit: ${h.txt} (${h.pct} pts)`); cmp2.append(b, document.createTextNode(` · Missed: ${m.txt} (${m.pct} pts)`));
  const sp = P.el('div', 'rv-trsp rv-keych'); sp.style.height = '84px';
  cd.append(top, big, cmp, cmp2, sp);
  return [cd, () => {
    const W = sp.clientWidth || 260, H = 84, mg = { t: 10, r: 38, b: 0, l: 4 };
    const x = d3.scaleBand(per.map(d => d.g), [mg.l, W - mg.r]).padding(0.22);
    const vmin = k.floor != null ? k.floor : 0, vmax = Math.max(d3.max(per, d => d.v), k.target) * 1.06;
    const y = d3.scaleLinear([vmin, vmax], [H - mg.b, mg.t]).clamp(true);
    const svg = d3.select(sp).append('svg').attr('width', '100%').attr('height', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', `${k.label} by game against the target`);
    const okc = P.css('--color-ok'), bad = P.css('--color-bad');
    svg.append('g').selectAll('rect').data(per).join('rect').attr('x', d => x(d.g)).attr('width', x.bandwidth()).attr('y', d => y(d.v)).attr('height', d => Math.max(1.5, y(vmin) - y(d.v))).attr('rx', 2)
      .style('fill', d => d.hit ? okc : bad).attr('opacity', (d, i) => i >= n - 5 ? 1 : .42).append('title').text(d => `${P.gl(c, d.g)}: ${k.fmt(d.v)}`);
    svg.append('line').attr('x1', mg.l).attr('x2', W - mg.r).attr('y1', y(k.target)).attr('y2', y(k.target)).style('stroke', P.css('--color-fg')).attr('stroke-width', 1.5).attr('stroke-dasharray', '5 3');
    svg.append('text').attr('x', W - 2).attr('text-anchor', 'end').attr('y', Math.max(12, Math.min(H - 5, y(k.target) + 4))).attr('font-size', 11).attr('font-weight', 600).style('fill', P.css('--color-fg')).text(k.fmt(k.target));
  }];
}
const f1 = v => d3.format('.1f')(v), f0 = v => d3.format('.0f')(v), pc = v => d3.format('.1f')(v) + '%', sv = v => d3.format('.3f')(v).replace(/^0/, '');
function skaterKeys(c, p) {
  const me = c.stats.get(p); if (!me) return [];
  const rows = me.rows, peers = [...c.stats.values()].filter(r => r.pos === me.pos && r.gp >= 6), pn = me.pos === 'D' ? 'defence' : 'forwards';
  const K = [];
  const ratio = (rs, a, b) => { const A = d3.sum(rs, r => +r[a]), B = d3.sum(rs, r => +r[b]); return A + B > 0 ? 100 * A / (A + B) : NaN; };
  const idxT = Math.round(mean(peers.map(r => r.idx)));
  K.push({ label: 'InStat Index', def: "InStat's rating of each game. Target is the Ravens " + pn + ' average.', fmt: f0, target: idxT, tlab: idxT + '+', hi: 1, floor: 60,
    per: rows.map(r => ({ g: +r.game, v: +r.idx, hit: +r.idx >= idxT })), last5: mean(rows.slice(-5).map(r => +r.idx)), season: mean(rows.map(r => +r.idx)) });
  const cr = rows.filter(r => +r.cf + +r.ca > 0);
  K.push({ label: 'Corsi', def: 'Share of shot attempts that were ours with her on the ice.', fmt: pc, target: 50, tlab: '50%+', hi: 1,
    per: cr.map(r => { const v = 100 * r.cf / (+r.cf + +r.ca); return { g: +r.game, v, hit: v >= 50 }; }), last5: ratio(cr.slice(-5), 'cf', 'ca'), season: ratio(cr, 'cf', 'ca') });
  const xr = rows.filter(r => +r.xgf_on + +r.xga_on > 0);
  K.push({ label: 'xG share', def: 'Share of expected goals that were ours with her on the ice.', fmt: pc, target: 50, tlab: '50%+', hi: 1,
    per: xr.map(r => { const v = 100 * r.xgf_on / (+r.xgf_on + +r.xga_on); return { g: +r.game, v, hit: v >= 50 }; }), last5: ratio(xr.slice(-5), 'xgf_on', 'xga_on'), season: ratio(xr, 'xgf_on', 'xga_on') });
  const sogT = Math.round(10 * mean(peers.map(r => r.sog))) / 10;
  K.push({ label: 'Shots on goal', def: 'Her shots on goal per game. Target is the Ravens ' + pn + ' average.', fmt: f1, target: sogT, tlab: f1(sogT) + '+', hi: 1,
    per: rows.map(r => ({ g: +r.game, v: +r.sog, hit: +r.sog >= sogT })), last5: mean(rows.slice(-5).map(r => +r.sog)), season: mean(rows.map(r => +r.sog)) });
  const u = window.dash && dash.data('unit5_players');
  if (u && u.status === 'ok') {
    const sc = d3.rollup(u.data, v => d3.sum(v, r => +r.sc), r => r.player, r => +r.game);
    const peerSc = peers.map(r => { const m = sc.get([...c.stats.entries()].find(([n, s]) => s === r)[0]); return m ? mean(r.rows.map(x => m.get(+x.game) || 0)) : NaN; }).filter(ok);
    const mine = sc.get(p);
    if (mine && peerSc.length >= 3) {
      const scT = Math.round(10 * mean(peerSc)) / 10, per = rows.map(r => { const v = mine.get(+r.game) || 0; return { g: +r.game, v, hit: v >= scT }; });
      K.push({ label: 'Scoring chances', def: 'Her own scoring chances at 5-on-5 per game (from InStat shot locations). Target is the Ravens ' + pn + ' average.', fmt: f1, target: scT, tlab: f1(scT) + '+', hi: 1,
        per, last5: mean(per.slice(-5).map(d => d.v)), season: mean(per.map(d => d.v)) });
    }
  }
  K.push({ label: 'Points', def: 'Goals plus assists. Target is at least one point in a game.', fmt: f1, target: 1, tlab: '1+ a game', hi: 1,
    per: rows.map(r => { const v = +r.g + +r.a; return { g: +r.game, v, hit: v >= 1 }; }), last5: mean(rows.slice(-5).map(r => +r.g + +r.a)), season: mean(rows.map(r => +r.g + +r.a)) });
  return K;
}
function goalieKeys(c, p) {
  const rows = c.GG.filter(r => r.goalie === p && +r.shots_against > 0).sort((a, b) => a.game - b.game); if (rows.length < 3) return [];
  const svOf = rs => { const a = d3.sum(rs, r => +r.shots_against); return a ? d3.sum(rs, r => +r.saves) / a : NaN; };
  const K = [];
  K.push({ label: 'Save %', def: 'Saves ÷ shots on goal.', fmt: sv, target: 0.9, tlab: '.900+', hi: 1, floor: 0.75,
    per: rows.map(r => { const v = +r.saves / +r.shots_against; return { g: +r.game, v, hit: v >= 0.9 }; }), last5: svOf(rows.slice(-5)), season: svOf(rows) });
  K.push({ label: 'Goals against', def: 'Goals against in the game.', fmt: f1, target: 2, tlab: '2 or less', hi: 0,
    per: rows.map(r => ({ g: +r.game, v: +r.goals_against, hit: +r.goals_against <= 2 })), last5: mean(rows.slice(-5).map(r => +r.goals_against)), season: mean(rows.map(r => +r.goals_against)) });
  const ir = rows.filter(r => +r.instat > 0);
  if (ir.length >= 3) K.push({ label: 'InStat Index', def: "InStat's rating of each game. Around 100 is a solid game.", fmt: f0, target: 100, tlab: '100+', hi: 1, floor: 60,
    per: ir.map(r => ({ g: +r.game, v: +r.instat, hit: +r.instat >= 100 })), last5: mean(ir.slice(-5).map(r => +r.instat)), season: mean(ir.map(r => +r.instat)) });
  return K;
}
window.rvPFExtra = function (c, p, body, kind) {
  const P = window.rvPF; if (!P || !P.el || !window.d3) return;
  const K = kind === 'G' ? goalieKeys(c, p) : skaterKeys(c, p); if (!K.length) return;
  const sec = P.el('div', 'rv-card pf-keys');
  const hd = P.el('div', 'rv-trhead'); hd.append(P.el('h3', '', 'Her keys'), P.el('span', 'rv-sub', 'The big number is her last 5 games; bars are every game, green when she hit the target. Hit and Missed are the team record in those games.'));
  const grid = P.el('div', 'rv-trgrid pf-kgrid'); sec.append(hd, grid); body.appendChild(sec);
  const draws = K.map(k => { const [cd, f] = card(P, c, k); grid.appendChild(cd); return f; });
  draws.forEach(f => f());
};
{ const s = document.getElementById('pf-sel'); if (s && s.value) s.dispatchEvent(new Event('change')); }
})();
