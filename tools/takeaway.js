/* Dashboard opening lines, rewritten from the data on every load: games covered, games waiting on InStat, and a takeaway on form, process vs finishing, keys to winning and the stat moving most. */
(function () {
const $ = id => document.getElementById(id);
const enc = s => encodeURIComponent(s);
const dm = d => new Date(d + 'T12:00:00').toLocaleDateString('en-CA', { day: 'numeric', month: 'short' });
const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
function mark(src, where, field, text) { const s = document.createElement('span'); s.setAttribute('data-source', src); if (where) s.setAttribute('data-where', where); s.setAttribute('data-field', field); s.textContent = text; return s; }
function put(el, parts) { el.textContent = ''; parts.forEach(p => el.append(typeof p === 'string' ? document.createTextNode(p) : p)); el.classList.remove('dash-skeleton'); }
const ptsPct = r => { const w = +r.w, l = +r.l, t = +r.t, n = w + l + t; return n ? (2 * w + t) / (2 * n) : null; };
{ const t0 = document.getElementById('takeaway'); if (t0) t0.classList.add('rv-multi'); }
function draw() {
  const G = dash.data('games'), S = dash.data('splits');
  const head = document.querySelector('#dashboard .rv-head .rv-sub'), tk = $('takeaway');
  if (!head || !tk) return;
  tk.classList.add('rv-multi');
  // line 1: through date and games waiting on InStat
  if (G.status === 'ok' && G.data.length) {
    const played = G.data.filter(g => g.result).sort((a, b) => +a.game - +b.game), last = played[played.length - 1];
    const wait = played.filter(g => g.tracked !== 'yes');
    const parts = ['Through ' + dm(last.date) + ' · ', mark('splits', 'split=Season', 'gp', S.status === 'ok' ? (S.data.find(r => r.split === 'Season') || {}).gp : '—'), ' games'];
    if (wait.length) parts.push(' (' + wait.map(g => g.opponent + ' ' + dm(g.date)).join(', ').replace(/, ([^,]*)$/, ' and $1') + (wait.length === 1 ? ' has' : ' have') + ' results only until ' + (wait.length === 1 ? 'its InStat report is' : 'their InStat reports are') + ' in)');
    put(head, parts);
  }
  // takeaway
  const K = dash.data('kpis'), T = dash.data('trend_summary');
  if (S.status !== 'ok') return;
  const sp = k => S.data.find(r => r.split === k) || {};
  const se = sp('Season'), l5 = sp('Last 5 games'), l10 = sp('Last 10 games');
  const W = k => 'split=' + enc(k);
  const out = [];
  const ps = ptsPct(se), p10 = ptsPct(l10);
  const form = p10 == null || ps == null ? '' : p10 >= ps + 0.1 ? 'Hot run: ' : p10 <= ps - 0.1 ? 'Cooling off: ' : 'Steady: ';
  out.push(form, mark('splits', W('Last 5 games'), 'record', l5.record), ' over the last 5 and ', mark('splits', W('Last 10 games'), 'record', l10.record), ' over the last 10 (', mark('splits', W('Season'), 'record', se.record), ' on the season). ');
  const c5 = +l5.corsi_pct, cs = +se.corsi_pct, h5 = +l5.shooting_pct, hs = +se.shooting_pct;
  if (!isNaN(c5) && !isNaN(h5)) {
    const cU = c5 >= cs + 3, cD = c5 <= cs - 3, hU = h5 >= hs + 2, hD = h5 <= hs - 2;
    const cor = [mark('splits', W('Last 5 games'), 'corsi_pct', f1(c5)), '% Corsi (season ', mark('splits', W('Season'), 'corsi_pct', f1(cs)), '%)'];
    const sho = [mark('splits', W('Last 5 games'), 'shooting_pct', f1(h5)), '% shooting (season ', mark('splits', W('Season'), 'shooting_pct', f1(hs)), '%)'];
    if (cU && hU) out.push('The process and the finishing are both up: ', ...cor, ' and ', ...sho, '. ');
    else if (cU) out.push('Driven by possession: ', ...cor, ', with ', ...sho, '. ');
    else if (hU && !cU) out.push('The finishing is carrying it more than the process: ', ...sho, ' against ', ...cor, ', so expect some of that to even out. ');
    else if (cD && hD) out.push('Both the process and the finishing have dipped: ', ...cor, ', ', ...sho, '. ');
    else if (cD) out.push('Possession has slipped: ', ...cor, '. ');
    else if (hD) out.push('The process is holding but the pucks are not going in: ', ...sho, ' with ', ...cor, '. ');
    else out.push('The process and the finishing are close to season form: ', ...cor, ', ', ...sho, '. ');
  }
  if (K.status === 'ok' && K.data.length) {
    const on = K.data.filter(r => r.status === 'On target'), off = K.data.filter(r => r.status !== 'On target');
    out.push(`${on.length} of ${K.data.length} keys to winning are on target over the last 5`);
    if (off.length) { out.push('; off: '); off.forEach((r, i) => { out.push(i ? ', ' : '', mark('kpis', 'kpi=' + enc(r.kpi), 'label', r.label.toLowerCase())); }); }
    out.push('. ');
  }
  if (T.status === 'ok' && T.data.length) {
    const fm = (r, v) => r.unit === 'sv' ? d3.format('.3f')(v).replace(/^0/, '') : r.unit === 'xg' ? d3.format('.2f')(v) : r.unit === 'pct' ? f1(v) + '%' : f1(v);
    const sl = T.data.filter(r => r.direction === 'Slipping').sort((a, b) => a.rank - b.rank)[0], im = T.data.filter(r => r.direction === 'Improving').sort((a, b) => a.rank - b.rank)[0];
    const say = (r, word) => { out.push(word, mark('trend_summary', 'metric=' + enc(r.metric), 'label', r.label.replace(/ \/game$/, '')), ' at ', mark('trend_summary', 'metric=' + enc(r.metric), 'last5', fm(r, +r.last5)), ' over the last 5, from ', mark('trend_summary', 'metric=' + enc(r.metric), 'prev5', fm(r, +r.prev5)), ' the 5 before. '); };
    if (sl) say(sl, 'Watch: '); if (im) say(im, 'Biggest gain: ');
  }
  put(tk, out);
}
dash.onData(draw);
})();
