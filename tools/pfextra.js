/* Extra player-profile charts: ice time, shot share and partners for skaters; workload for goalies. */
(function () {
const ok = v => v != null && !isNaN(v);
function card(P, title, sub) { const cc = P.el('div', 'rv-card'); cc.appendChild(P.el('h3', '', title)); if (sub) cc.appendChild(P.el('p', 'rv-sub', sub)); const box = P.el('div', 'rv-chart short'); cc.appendChild(box); return [cc, box]; }
function axisStyle(P, g) { g.attr('font-size', null).attr('font-family', null); g.selectAll('text').attr('fill', P.css('--color-fg-muted')).style('font-size', 'var(--cds-font-size-caption)'); g.selectAll('line').attr('stroke', P.css('--cds-chart-grid')); g.select('.domain').remove(); }
function bars(P, box, items, ref, label) {
  const W = box.clientWidth || 320, rowH = 30, m = { t: 6, r: 44, b: 22, l: 118 }, H = m.t + m.b + items.length * rowH;
  const x = d3.scaleLinear([Math.min(35, d3.min(items, d => d.v) - 5), Math.max(70, d3.max(items, d => d.v) + 5)], [m.l, W - m.r]);
  const y = d3.scaleBand(items.map(d => d.k), [m.t, H - m.b]).padding(0.3);
  const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('role', 'img').attr('aria-label', label);
  const xa = svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(4).tickSize(-(H - m.t - m.b)).tickFormat(v => v + '%')); axisStyle(P, xa);
  svg.append('g').selectAll('rect').data(items).join('rect').attr('x', x.range()[0]).attr('y', d => y(d.k)).attr('height', y.bandwidth()).attr('width', d => Math.max(0, x(d.v) - x.range()[0]))
    .style('fill', d => d.v >= ref ? '#F7CE46' : P.css('--cds-chart-grid')).attr('stroke', '#141414').attr('stroke-width', .6);
  svg.append('g').selectAll('text').data(items).join('text').attr('x', m.l - 6).attr('y', d => y(d.k) + y.bandwidth() / 2).attr('dy', '.35em').attr('text-anchor', 'end').attr('fill', P.css('--color-fg')).style('font-size', 'var(--cds-font-size-caption)').text(d => d.k);
  svg.append('g').selectAll('text').data(items).join('text').attr('x', d => x(d.v) + 4).attr('y', d => y(d.k) + y.bandwidth() / 2).attr('dy', '.35em').attr('fill', P.css('--color-fg-muted')).style('font-size', 'var(--cds-font-size-caption)').text(d => d.v.toFixed(1) + '%');
  if (ok(ref)) svg.append('line').attr('x1', x(ref)).attr('x2', x(ref)).attr('y1', m.t).attr('y2', H - m.b).attr('stroke', P.css('--color-fg')).attr('stroke-dasharray', '4 3');
}
function scatter(P, box, pts, label) {
  const W = box.clientWidth || 320, H = 180, m = { t: 10, r: 10, b: 30, l: 40 };
  const x = d3.scaleLinear([0, d3.max(pts, d => d.x) + 3], [m.l, W - m.r]).nice();
  const y = d3.scaleLinear([Math.min(0.8, d3.min(pts, d => d.y) - 0.02), 1], [H - m.b, m.t]);
  const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('role', 'img').attr('aria-label', label);
  const ya = svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat(v => d3.format('.3f')(v).replace(/^0/, ''))); axisStyle(P, ya);
  const xa = svg.append('g').attr('transform', `translate(0,${H - m.b + 4})`).call(d3.axisBottom(x).ticks(5).tickSize(0)); axisStyle(P, xa);
  svg.append('text').attr('x', W - m.r).attr('y', H - 2).attr('text-anchor', 'end').attr('fill', P.css('--color-fg-muted')).style('font-size', 'var(--cds-font-size-caption)').text('Shots faced');
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(0.9)).attr('y2', y(0.9)).attr('stroke', P.css('--color-fg-muted')).attr('stroke-dasharray', '4 3');
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', d => x(d.x)).attr('cy', d => y(d.y)).attr('r', 4.5).attr('fill', '#F7CE46').attr('stroke', '#141414').attr('stroke-width', .75)
    .append('title').text(d => d.t);
}
window.rvPFExtra = function (c, p, body, kind) {
  const P = window.rvPF; if (!P || !P.chart || !window.d3) return;
  const grid = P.el('div', 'pf-xg'); body.appendChild(grid);
  const charts = [];
  if (kind === 'G') {
    const rows = c.GG.filter(r => r.goalie === p && +r.shots_against > 0).sort((a, b) => a.game - b.game);
    if (rows.length < 3) { grid.remove(); return; }
    const avgSA = d3.mean(rows, r => +r.shots_against);
    const [c1, b1] = card(P, 'Shots faced by game', `Dots are games, the line is her 5-game average, the dashed line her season average (${avgSA.toFixed(1)}).`); grid.appendChild(c1);
    charts.push(() => P.chart(b1, rows.map(r => ({ g: +r.game, v: +r.shots_against, t: P.gl(c, +r.game), r })), { pad: 3, ref: avgSA, tick: d => d, label: 'Shots faced by game', tip: q => `${q.r.shots_against} shots, ${q.r.goals_against} against` }));
    const [c2, b2] = card(P, 'Workload and save %', 'Each dot is a game: shots faced across, save % up. The dashed line is .900.'); grid.appendChild(c2);
    charts.push(() => scatter(P, b2, rows.map(r => ({ x: +r.shots_against, y: +r.saves / +r.shots_against, t: `${P.gl(c, +r.game)}: ${r.saves} saves on ${r.shots_against}` })), 'Save percentage against shots faced'));
  } else {
    const me = c.stats.get(p); if (!me) { grid.remove(); return; }
    const rows = me.rows, peers = [...c.stats.values()].filter(r => r.pos === me.pos && r.gp >= 6);
    const pn = me.pos === 'D' ? 'defence' : 'forward';
    const toiRef = d3.mean(peers, r => r.toi);
    const [c1, b1] = card(P, 'Ice time by game', `Minutes per game. The line is her 5-game average, the dashed line the ${pn} average (${toiRef.toFixed(1)}).`); grid.appendChild(c1);
    charts.push(() => P.chart(b1, rows.map(r => ({ g: +r.game, v: +r.toi_s / 60, t: P.gl(c, +r.game) })), { pad: 2, ref: toiRef, tick: d => d, label: 'Ice time by game', tip: q => `${q.v.toFixed(1)} min` }));
    const sh = rows.filter(r => +r.cf + +r.ca >= 5);
    if (sh.length >= 3) {
      const [c2, b2] = card(P, 'Shot share by game', 'Share of shot attempts that were ours with her on the ice. Above 50% means we had the puck more.'); grid.appendChild(c2);
      charts.push(() => P.chart(b2, sh.map(r => ({ g: +r.game, v: 100 * r.cf / (+r.cf + +r.ca), t: P.gl(c, +r.game), r })), { pad: 5, ref: 50, tick: d => d + '%', label: 'On-ice shot share by game', tip: q => `${q.r.cf} attempts for, ${q.r.ca} against` }));
    }
    const pc = window.dash && dash.data('pair_chem');
    if (pc && pc.status === 'ok') {
      const sn = p.split(' ').slice(-1)[0], is = n => n === p || n === sn;
      const mine = pc.data.filter(r => (is(r.player_a) || is(r.player_b)) && +r.toi_min >= 10).sort((a, b) => b.toi_min - a.toi_min).slice(0, 5)
        .map(r => { const o = is(r.player_a) ? r.player_b : r.player_a; return { k: `${o.split(' ').slice(-1)[0]} (${Math.round(+r.toi_min)} min)`, v: +r.corsi_pct }; });
      if (mine.length >= 2) {
        const own = me.cfp;
        const [c3, b3] = card(P, 'Shot share with each partner', `Her most-used partners at even strength. Gold bars beat her own ${ok(own) ? own.toFixed(1) + '%' : ''} (dashed line).`); grid.appendChild(c3);
        charts.push(() => bars(P, b3, mine, own, 'Shot share with each partner'));
      }
    }
  }
  charts.forEach(f => f());
};
{ const s = document.getElementById('pf-sel'); if (s && s.value) s.dispatchEvent(new Event('change')); }
})();
