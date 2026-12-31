// ═══════════ Desktop pages from the "Myo Unified Redesign — Recovery, Mindset & AI Coach" Figma section ═══════════
// Inserted by build.sh inside app.js's closure (at the @@REDESIGN@@ marker), after desk.js, mobile.js and mindset.js.
// Desktop only (body.desk-on). Every number comes from the same helpers the rest of the app uses; anything missing
// shows "—" or a short hint. Wearable, training-derived and self-reported values are labelled as such.

const RX = {open: {}, range: 30, region: null, cat: null, jd: {}};
const RX_MIND = {mind: 'today', mprep: 'prep', mlib: 'library', mjournal: 'journal', minsights: 'journal'};
const RX_RR = [['overview', 'Overview'], ['physical', 'Physical'], ['trends', 'History']];   // the nervous system is part of Today (Overview)
const RX_MT = [['mind', 'Daily mental readiness'], ['mprep', 'Competition preparation'], ['mlib', 'Mental training library'], ['mjournal', 'Journal and insights']];
const RXC = {good: '#1e9165', warn: '#e67b62', bad: '#e0604a', blue: '#35a4c8', mint: '#5F7553', violet: '#8a55e6'};
['mprep', 'mlib', 'mjournal', 'minsights'].forEach(v => { VIEWS[v] = ['Mindset & Performance', '']; });
DESK_PAGES.push('mprep', 'mlib', 'mjournal', 'minsights');
Object.assign(DESK_ONLY, {mprep: 'mind', mlib: 'mind', mjournal: 'mind', minsights: 'mind'});
Object.assign(DESK_TITLE, {mprep: 'Competition preparation', mlib: 'Mental training library', mjournal: 'Performance journal', minsights: 'Psychological insights', perf: 'Performance Readiness', mind: 'Daily mental readiness'});

/* ---------- design-system pieces ---------- */
const rxTone = (good) => good == null ? 'n' : good ? 'good' : 'warn';
function rxCard(cls, ...kids){ return hx('section', 'rx-card' + (cls ? ' ' + cls : ''), ...kids); }
function rxBtn(label, fn, kind, aria){ const b = hx('button', 'rx-btn' + (kind ? ' ' + kind : ''), label); b.type = 'button'; if (fn) b.onclick = fn; if (aria) b.setAttribute('aria-label', aria); return b; }
function rxLink(label, fn){ return rxBtn(label, fn, 'rx-link'); }
const rxSrc = (...t) => hx('p', 'rx-src', ...t.filter(Boolean).flatMap((x, i) => i ? [hx('i', 'rx-sep', '·'), x] : [x]));
function rxHead(title, sub, aside){ return hx('header', 'rx-head', hx('div', null, hx('h2', 'rx-title', title), sub ? hx('p', 'rx-sub', sub) : null), aside || null); }
function rxSection(title, sub){ return hx('div', 'rx-section', hx('h2', 'rx-title', title), sub ? hx('p', 'rx-sub', sub) : null); }
function rxMetric(label, delta, tone, value, caption, unit){
  return rxCard('rx-metric', hx('div', 'rx-mhead', hx('span', null, label), delta ? hx('span', 'rx-d t-' + (tone || 'n'), delta) : null),
    hx('p', 'rx-mval', value == null ? '—' : value, unit && value != null ? hx('small', null, unit) : null), caption ? hx('p', 'rx-cap', caption) : null);
}
// rows; a value that starts with a percentage also gets a gradient bar (Figma "Spectral Power" list)
function rxRows(rows){ return hx('div', 'rx-rows', ...rows.map(([k, v]) => {
  const m = typeof v === 'string' && v.match(/^(\d+(?:\.\d+)?)%(?:\s*·\s*(.+))?$/);
  if (!m) return hx('div', 'rx-row', hx('span', null, k), hx('b', null, v == null ? '—' : v));
  const p = clamp(+m[1], 0, 100), tone = p >= 67 ? 'good' : p >= 34 ? 'warn' : 'bad';
  const bar = hx('div', 'rx-bar', el('i')); bar.dataset.tone = tone; bar.firstChild.style.width = p + '%';
  const chip = m[2] ? hx('span', 'rx-chip', m[2]) : null; if (chip) chip.dataset.tone = tone;
  const row = hx('div', 'rx-row has-bar', hx('span', 'rx-rk', k), bar, hx('span', 'rx-rv', hx('b', null, Math.round(p) + '%'), chip));
  row.setAttribute('aria-label', k + ' ' + Math.round(p) + '%' + (m[2] ? ', ' + m[2] : '')); return row; })); }
let RX_GID = 0;
// progressive-disclosure accordion; the first one on a page starts open
function rxAcc(id, title, meta, body, first){
  if (RX.open[id] == null) RX.open[id] = !!first;
  const open = RX.open[id], bid = 'rxacc-' + id;
  const btn = hx('button', 'rx-acchead', hx('span', 'rx-acct', title), hx('span', 'rx-accmeta', meta ? hx('span', null, meta) : null, el('i', 'rx-chev')));
  btn.type = 'button'; btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-controls', bid);
  btn.onclick = () => { RX.open[id] = !open; renderDesk(); };
  const box = hx('div', 'rx-acc' + (open ? ' open' : ''), btn);
  if (open) { const b = hx('div', 'rx-accbody', el('hr', 'rx-hair'), ...[].concat(body).filter(Boolean)); b.id = bid; box.append(b); }
  return box;
}
const rxP = t => hx('p', 'rx-p', t);
function rxSubnav(items, cur, label){
  const nav = hx('div', 'rx-subnav', ...items.map(([v, t]) => { const b = hx('button', null, t); b.type = 'button'; if (v === cur) b.setAttribute('aria-current', 'page'); b.onclick = () => setView(v); return b; }));
  nav.setAttribute('role', 'navigation'); nav.setAttribute('aria-label', label);
  requestAnimationFrame(() => { if (window.MyoGlass && nav.isConnected) MyoGlass.lens(nav, {items: 'button', key: 'rx-subnav-' + label, mesh: true, cls: 'lq-seg-lens'}); });
  return nav;
}
// toolbar: serif title, quiet subtitle, segmented sub-navigation on the right
function rxBar(title, sub, items, cur, label){
  deskToolbar(title, sub);
  const act = document.querySelector('#desk .dk-bact');
  if (items) act.prepend(rxSubnav(items, cur, label));
  if (items === RX_MT) { const b = act.querySelector('.dk-bell'); if (b) b.remove(); }   // four long tabs: keep the day picker, drop the bell
}
function rxPage(L, R, cls, kids, keepLeft){
  if (!keepLeft) dkLeft(L);
  const old = R.querySelector('.rx-page'), a = document.activeElement;
  if (old && old.contains(a) && a.matches('input:not([type=checkbox]),textarea,select')) return false;   // don't redraw under someone typing
  R.replaceChildren(hx('div', 'rx-page ' + (cls || ''), ...kids.filter(Boolean)));
  return true;
}
const rxDate = d => pD(d).toLocaleDateString('en-US', {weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC'});
const rxSub = d => rxDate(d) + (dkHave() ? ' · ' + dkSource() : ' · No wearable data');
const rx5 = v => v == null ? null : Math.round((v / 100 * 4 + 1) * 10) / 10;   // 0–100 check-in score back onto the 1–5 scale
const rxTime = ts => { if (!ts) return ''; const t = new Date(ts); return isNaN(t) ? '' : t.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'}); };

// wide line/bar chart, Layro rules: 2px lines, a light area wash, hairline grid, bars ≤24px with 4px ends,
// value text in text colours with a swatch for identity, a tooltip and a hidden data table on every chart
function rxChart(ds, series, o){
  o = o || {}; const W = 1000, H = o.h || 160, pad = 6;
  const box = hx('div', 'rx-chart ch'); box.style.setProperty('--h', H + 'px');
  const all = series.flatMap(s => s.vals.filter(v => v != null)), bars = o.bars || [];
  if (series.every(s => s.vals.filter(v => v != null).length < 2) && !bars.some(b => b.vals.some(v => v != null))) { box.append(hx('p', 'rx-empty', o.empty || 'Not enough days to draw this yet.')); return box; }
  const lo = o.lo != null ? o.lo : Math.min(...all), hi = o.hi != null ? o.hi : Math.max(...all), span = hi - lo || 1;
  const X = i => ds.length < 2 ? W / 2 : i * W / (ds.length - 1), Y = v => pad + (H - 2 * pad) * (1 - (v - lo) / span);
  const fmt = o.fmt || (v => Math.abs(v) < 10 && v % 1 ? v.toFixed(1) : Math.round(v).toLocaleString('en-GB'));
  const svg = sv('svg', {viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', class: 'rx-svg', 'aria-hidden': 'true'});
  [0, .5, 1].forEach(f => svg.append(sv('line', {x1: 0, x2: W, y1: pad + (H - 2 * pad) * f, y2: pad + (H - 2 * pad) * f, class: 'rx-gl'})));
  const defs = sv('defs', {}); svg.append(defs);
  const grad = color => { const id = 'rxg' + (++RX_GID), g = sv('linearGradient', {id, x1: 0, y1: 0, x2: 0, y2: 1});
    g.append(sv('stop', {offset: 0, 'stop-color': color, 'stop-opacity': .14}), sv('stop', {offset: 1, 'stop-color': color, 'stop-opacity': .02})); defs.append(g); return 'url(#' + id + ')'; };
  series.forEach((s, si) => {
    const pts = s.vals.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean); if (pts.length < 2) return;
    const d = pts.map((p, k) => (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    if (si === 0 || series.length < 3) svg.append(sv('path', {d: d + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + H + ' L' + pts[0][0].toFixed(1) + ' ' + H + ' Z', fill: grad(s.color), stroke: 'none', class: 'ch-area'}));
    svg.append(sv('path', {d, fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', class: 'ch-line'}));
  });
  // bars are HTML so they keep a true 24px cap and 4px rounded ends however wide the card is
  const plot = hx('div', 'ch-plot', svg);
  if (bars.length) plot.append(hx('div', 'ch-cols', ...ds.map((x, i) => hx('span', null, ...bars.map(b => { const v = b.vals[i], c = el('i');
    if (v == null) c.className = 'nil'; else { c.style.height = clamp(v / b.max, 0, 1) * 100 + '%'; c.style.background = b.color; } c.style.setProperty('--i', i); return c; })))));
  const s0 = series.find(s => s.vals.filter(v => v != null).length > 1);
  if (s0) { let li = s0.vals.length - 1; while (li > 0 && s0.vals[li] == null) li--; const dot = hx('i', 'ch-end'); dot.style.left = X(li) / W * 100 + '%'; dot.style.top = Y(s0.vals[li]) / H * 100 + '%'; dot.style.background = s0.color; plot.append(dot); }
  const all2 = series.concat(bars), tip = hx('div', 'ch-tip'), cur = hx('i', 'ch-cur'); tip.hidden = cur.hidden = true; plot.append(cur, tip);
  const show = i => { const f = ds.length < 2 ? .5 : i / (ds.length - 1); cur.hidden = tip.hidden = false; cur.style.left = f * 100 + '%';
    tip.replaceChildren(hx('p', null, dkDate(ds[i])), hx('ul', null, ...all2.map(s => { const sw = el('i'); sw.style.background = s.color; const v = s.vals[i];
      return hx('li', null, hx('span', null, sw, s.name), hx('b', null, v == null ? '—' : fmt(v) + (s.unit || ''))); })));
    tip.style.left = clamp(f * 100, 12, 88) + '%'; };
  let ki = ds.length - 1; plot.tabIndex = 0; plot.setAttribute('role', 'img'); plot.setAttribute('aria-label', (o.label || all2.map(s => s.name).join(', ')) + '. Arrow keys read each day.');
  plot.onpointermove = e => { const r = plot.getBoundingClientRect(); ki = clamp(Math.round((e.clientX - r.left) / r.width * (ds.length - 1)), 0, ds.length - 1); show(ki); };
  plot.onpointerleave = plot.onblur = () => { tip.hidden = cur.hidden = true; };
  plot.onfocus = () => show(ki);
  plot.onkeydown = e => { const k = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (!k) return; e.preventDefault(); ki = clamp(ki + k, 0, ds.length - 1); show(ki); };
  const ax = series.length ? hx('div', 'ch-ax', ...[hi, (hi + lo) / 2, lo].map(v => hx('span', null, fmt(v)))) : null;
  if (all2.length > 1) box.append(hx('div', 'rx-legend', ...all2.map(s => { const i = el('i'); i.style.background = s.color; return hx('span', null, i, s.name); })));
  box.append(ax ? hx('div', 'ch-frame', ax, plot) : hx('div', 'ch-frame solo', plot));
  const lab = [0, Math.floor((ds.length - 1) / 2), ds.length - 1].filter((v, i, a) => a.indexOf(v) === i);
  box.append(hx('div', 'rx-dates', ...lab.map(i => hx('span', null, dkShort(ds[i])))), chTable(o.label || all2.map(s => s.name).join(', '), ds, all2, fmt));
  return box;
}
// visually hidden table, so no reading depends on colour or hover
function chTable(caption, ds, series, fmt){
  const t = el('table'); t.append(hx('caption', null, caption), hx('thead', null, hx('tr', null, hx('th', null, 'Date'), ...series.map(s => hx('th', null, s.name)))),
    hx('tbody', null, ...ds.map((x, i) => hx('tr', null, hx('th', null, dkDate(x)), ...series.map(s => hx('td', null, s.vals[i] == null ? '—' : fmt(s.vals[i]) + (s.unit || '')))))));
  [...t.querySelectorAll('thead th')].forEach(h => h.scope = 'col'); [...t.querySelectorAll('tbody th')].forEach(h => h.scope = 'row');
  return hx('div', 'sr-only', t);
}
// entrance motion: plays on the first visit and whenever the data changes, never on ordinary navigation
let CH_SIG = null;
function chReveal(){
  const ks = typeof BYDATE === 'object' ? Object.keys(BYDATE) : []; if (!ks.length) return;
  const sig = ks.length + ':' + ks.reduce((a, b) => a > b ? a : b) + ':' + (typeof DEMO !== 'undefined' && DEMO ? 1 : 0);
  if (CH_SIG == null) { try { CH_SIG = localStorage.getItem('myo.chSig'); } catch (e) { CH_SIG = ''; } }
  if (sig === CH_SIG) return; CH_SIG = sig; try { localStorage.setItem('myo.chSig', sig); } catch (e) {}
  const h = document.documentElement; h.classList.remove('ch-reveal'); void h.offsetWidth; h.classList.add('ch-reveal');
  clearTimeout(chReveal.t); chReveal.t = setTimeout(() => h.classList.remove('ch-reveal'), 1800);
}
const rxAvg = a => { const h = a.filter(v => v != null); return h.length ? meanOf(h) : null; };
const rxRec = d => BYDATE[d] && BYDATE[d].recovery != null ? BYDATE[d].recovery : null;
function rxHeroRing(v, label, tone, size){ return mbRing(v, v == null ? '—' : Math.round(v) + '', label, tone, size || 164, 34); }

/* ---------- 1. Recovery & Readiness · Overview ---------- */
// Recovery / Today, Figma 462:54611. Read only the selected day's measurements.
function myoHealthMonitor(record){
  const section = document.createElement('section');
  section.className = 'today-health';
  const heading = document.createElement('h2');
  heading.textContent = 'Health monitor';
  section.append(heading);
  for (const [label, key, unit, digits] of [
    ['Resting heart rate', 'rhr', 'bpm', 0], ['HRV', 'hrv', 'ms', 0],
    ['Respiratory rate', 'resp', 'rpm', 1], ['Skin temperature', 'temp', '°C', 1]
  ]) {
    const tile = document.createElement('div');
    const value = document.createElement('strong');
    const baseline = document.createElement('span');
    const reading = record?.[key], usual = record?.[key + '30'];
    value.textContent = Number.isFinite(reading) ? reading.toFixed(digits) + ' ' + unit : '—';
    if (Number.isFinite(usual)) baseline.textContent = '30-day avg ' + usual.toFixed(digits);
    tile.append(label, value, baseline);
    section.append(tile);
  }
  return section;
}

window.myoHealthMonitor = myoHealthMonitor;
function rxOverview(L, R){
  const d = S.sel, r = BYDATE[d], rec = rxRec(d), C = NSX.ctx || nsCtx(), adv = mbAdvice(d), e = typeof effSession === 'function' ? effSession(d) : null;
  rxBar('Neurological Recovery', rxSub(d), RX_RR, 'overview', 'Neurological Recovery sections');
  // mental check-in summary (self-reported)
  const c = mdCheck(d), M = mdScore(c);
  const ment = c
    ? rxCard('rx-mental', hx('div', 'rx-mhead2', hx('h3', 'rx-title', 'Mental readiness'), hx('b', 'rx-gold', rx5(M) + ' / 5')),
      rxP('Motivation (' + c.motivation + '/5) and focus (' + c.focus + '/5)' + ', confidence ' + c.confidence + '/5, stress ' + c.stress + '/5. ' + (M >= 70 ? 'Your head looks ready for the work.' : 'Lowest today: ' + mdLowest(c) + '. A short routine before you train may help.')),
      hx('p', 'rx-blue', 'Self-reported' + (rxTime(c.ts) ? ' at ' + rxTime(c.ts) : ''), hx('i', 'rx-sep', '·'), rxLink('Update check-in', () => setView('mind'))))
    : rxCard('rx-mental', hx('div', 'rx-mhead2', hx('h3', 'rx-title', 'Mental readiness'), hx('b', 'rx-gold', '— / 5')),
      rxP('No check-in for this day. Five quick ratings (motivation, confidence, focus, stress and mental fatigue) show whether your head is in the same place as your body.'),
      hx('p', 'rx-blue', 'Self-reported', hx('i', 'rx-sep', '·'), rxLink('Take the check-in', () => setView('mind'))));
  // key drivers
  const n = nightData(d), sl7 = rxAvg(dkWindow(7, addDays(d, -1)).map(x => { const q = nightData(x); return q ? q.asleep : null; }));
  const ss = dkSleepScore(d), hrvD = r && r.hrv != null && r.hrv30 ? 100 * (r.hrv / r.hrv30 - 1) : null, rhrD = r && r.rhr != null && r.rhr30 != null ? r.rhr - r.rhr30 : null;
  const cns = C.sc.overview, cnsD = cns != null && C.scY.overview != null ? cns - C.scY.overview : null;
  // accordions
  const ds14 = dkWindow(14), rec14 = ds14.map(rxRec), last7 = rec14.slice(-7).filter(v => v != null), avg7 = rxAvg(rec14.slice(-7)), Ld = mbLoad(d);
  const traj = rxAcc('ov-traj', '14-day recovery and fatigue trajectory', avg7 == null ? 'No recovery data' : '7-day average ' + Math.round(avg7) + '%' + (Ld.acwr != null ? ', load ' + Ld.word.toLowerCase() : ''), [
    rxP(avg7 == null ? 'Import WHOOP or Apple Health to see how recovery and training load move together.' : 'Recovery was 67% or higher on ' + last7.filter(v => v >= 67).length + ' of the last ' + last7.length + ' days.' + (Ld.acwr != null ? ' Acute-to-chronic workload is ' + Ld.acwr.toFixed(2) + ' (' + Ld.word.toLowerCase() + ').' : ' Log more training to see your workload ratio.')),
    rxSrc(dkHave() ? 'Measured via ' + dkSource() + ' and logged training load' : 'Training-derived')], true);
  const regs = ['brain', 'cervical', 'thoracic', 'lumbar'].map(id => [id, C.sc[id]]).filter(x => x[1] != null).sort((a, b) => a[1] - b[1]);
  const rd = C.ready, groups = Object.values(DK_GROUPS).map(g => dkGroupOf(rd, g.m)).filter(v => v != null), readyN = groups.filter(v => v >= 67).length;
  const ns = rxAcc('ov-ns', 'Nervous system and regional muscle breakdown', regs.length ? NS_LONG[regs[0][0]].split(' ')[0] + ' ' + Math.round(regs[0][1]) + '% ' + (regs[0][1] >= 67 ? 'ready' : 'recovering') + (groups.length ? ', ' + readyN + ' of ' + groups.length + ' muscle groups ready' : '') : 'Needs recent training', [
    regs.length ? rxRows(regs.map(([id, v]) => [NS_LONG[id], Math.round(v) + '% · ' + dkWord(v)])) : rxP('Regional estimates need your training from the week before and that morning’s HRV.'),
    rd ? rxRows(Object.values(DK_GROUPS).map(g => [g.name, dkPct(dkGroupOf(rd, g.m))])) : null,
    hx('div', 'rx-act', rxBtn('Show in the explorer', () => setView('cns'), 'rx-ghost')), rxSrc('Training-derived estimates')]);
  const S0 = mdState(d);
  const mix = rxAcc('ov-mix', 'How physical and mental readiness interact today', S0.s.t, [rxP(S0.s.x), hx('div', 'rx-act', rxBtn('Open performance readiness', () => setView('perf'), 'rx-ghost')),
    rxSrc('Physical: measured', 'Mental: self-reported')]);
  // Today and the nervous system on one page: the 3D explorer on the left, the recovery panel leading the right
  dkRescue(); cnsxMount(L);
  rxPage(L, R, 'rx-overview', [typeof suNudge === 'function' ? suNudge() : null, rpPanel(d), typeof actsCard === 'function' ? actsCard() : null, asStats(d, 'desk', {noKpis: true}), myoHealthMonitor(r), ...flLiftRow(d), hx('div', 'rx-accs', traj, ns, mix),
    rxSection('Nervous system', 'Spinal pathways, reaction time and autonomic balance · estimates'), ...rxNSParts(d),
    rxSection('Mental performance', 'Self-reported check-in and today’s card'), hx('div', 'rx-g2 fl-gpair', typeof flMind === 'function' ? flMind(d) : ment, flMental()), flInsight(d)], true);
}

/* ---------- 2. Physical ---------- */
function rxPhysical(L, R){
  const d = S.sel, r = BYDATE[d], n = nightData(d);
  rxBar('Neurological Recovery', rxSub(d), RX_RR, 'physical', 'Neurological Recovery sections');
  const hrvD = r && r.hrv != null && r.hrv30 ? 100 * (r.hrv / r.hrv30 - 1) : null, rhrD = r && r.rhr != null && r.rhr30 != null ? r.rhr - r.rhr30 : null;
  const need = n && n.need ? n.asleep - n.need : null;
  const metrics = hx('div', 'rx-g3',
    rxMetric('Sleep duration', need == null ? null : signedHm(need) + ' vs need', need == null ? null : rxTone(need >= 0), n ? hm(n.asleep) : null, n ? (n.need ? Math.round(100 * n.asleep / n.need) + '% of your ' + hm(n.need) + ' need' : n.src) + ' · Measured' : 'No sleep recorded'),
    rxMetric('HRV', hrvD == null ? null : signed(hrvD, '% vs 30d'), hrvD == null ? null : rxTone(hrvD >= 0), r && r.hrv != null ? String(r.hrv) : null, r && r.hrv30 ? '30-day avg ' + Math.round(r.hrv30) + ' ms · Measured' : 'Needs a night of HRV', ' ms'),
    rxMetric('Resting heart rate', rhrD == null ? null : signed(rhrD, ' bpm'), rhrD == null ? null : rxTone(rhrD <= 0), r && r.rhr != null ? String(r.rhr) : null, r && r.rhr30 != null ? '30-day avg ' + Math.round(r.rhr30) + ' bpm · Measured' : 'Needs resting HR', ' bpm'));
  // sleep architecture
  const st = n ? [['Light', n.light, '#C9D2DA'], ['REM', n.rem, '#8C9BAA'], ['Deep', n.deep, '#5F7553']].filter(x => x[1] != null && x[1] > 0) : [];
  const tot = st.reduce((s, x) => s + x[1], 0);
  const bar = st.length ? hx('div', 'rx-stages', ...st.map(([k, v, c]) => { const i = el('i'); i.style.flex = String(v); i.style.background = c; i.title = k + ' ' + hm(v); return i; })) : null;
  const legend = st.length ? hx('div', 'rx-legend', ...st.map(([k, v, c]) => { const i = el('i'); i.style.background = c; return hx('span', null, i, k + ' ' + hm(v) + ' (' + Math.round(100 * v / tot) + '%)'); })) : null;
  const ds = dkWindow(14), hrs = ds.map(x => { const q = nightData(x); return q ? q.asleep / 60 : null; });
  const arch = rxCard('rx-focal', rxHead('Sleep architecture', n ? hm(n.asleep) + ' asleep · ' + n.src : 'No sleep recorded', st.length ? null : hx('span', 'rx-cap', 'Stages need WHOOP or Apple Health')),
    bar, legend, rxChart(ds, [{name: 'Hours asleep', color: RXC.blue, vals: hrs}], {h: 128, lo: 0, label: 'Hours asleep over 14 nights', empty: 'Sleep needs a wearable import or a logged bedtime.'}));
  // accordions
  const rd = nsReadyOn(d);
  const lifts = [['squat', 'Squat'], ['bench', 'Bench press'], ['deadlift', 'Deadlift']].map(([k, t]) => [t, dkLift(rd, k)]);
  const muscle = rxAcc('ph-mus', 'Muscle and lift readiness', rd ? lifts.map(([t, v]) => t.split(' ')[0] + ' ' + dkPct(v)).join(', ') : 'Needs recent training', [
    rd ? rxRows(lifts.map(([t, v]) => [t, v == null ? '—' : Math.round(v) + '% · ' + dkWord(v)]).concat(Object.values(DK_GROUPS).map(g => [g.name, dkPct(dkGroupOf(rd, g.m))]))) : rxP('Muscle readiness needs your training from the week before. Log a lift or import WHOOP.'),
    rxSrc('Training-derived estimates')], true);
  const wk = dkWindow(7).flatMap(x => workOn(x).map(w => [x, w])).reverse();
  const hist = rxAcc('ph-hist', 'Recent training history', wk.length ? nOf(wk.length, 'session') + ' in 7 days' : 'Nothing logged in 7 days', [
    wk.length ? rxRows(wk.slice(0, 8).map(([x, w]) => [dkDate(x), (w.name || w.type || w.kind || 'Workout') + (w.minutes ? ' · ' + w.minutes + ' min' : '') + (w.strain != null ? ' · strain ' + (+w.strain).toFixed(1) : '')])) : rxP('Log a session or import workouts to see your recent training here.'),
    hx('div', 'rx-act', rxBtn('Open training', () => setView('training'), 'rx-ghost'))]);
  const debt = dkWindow(7).map(x => { const q = nightData(x); return q && q.need ? q.need - q.asleep : null; }).filter(v => v != null), dsum = debt.length ? debt.reduce((s, x) => s + x, 0) : null;
  const resp = rxAcc('ph-resp', 'Respiratory rate and sleep debt', [r && r.resp != null ? r.resp.toFixed(1) + ' rpm' : null, dsum != null ? (dsum > 0 ? hm(dsum) + ' debt' : 'No sleep debt') : null].filter(Boolean).join(', ') || 'No data', [
    rxRows([['Respiratory rate', r && r.resp != null ? r.resp.toFixed(1) + ' rpm' + (r.resp30 != null ? ' (30-day ' + r.resp30.toFixed(1) + ')' : '') : null], ['Sleep debt, last 7 nights', dsum == null ? null : dsum > 0 ? hm(dsum) : 'None'], ['Nights counted', debt.length ? String(debt.length) : null]]),
    rxSrc(dkHave() ? 'Measured via ' + dkSource() : 'Measured')]);
  rxPage(L, R, 'rx-physical', [metrics, arch, hx('div', 'rx-accs', muscle, hist, resp)]);
}

/* ---------- 3. Nervous System ---------- */
const rxRegion = (id, d) => { if (id === 'brain') { const b = BYDATE[d] ? brainScores(d) : null; return b && b.cog != null ? b.cog : null; } const rd = nsReadyOn(d); return rd ? nsMean(NS_MUS[id].map(m => rd[m])) : null; };
function rxCNS(L, R){ rxOverview(L, R); }   // old links: the nervous system lives on Today
function rxNSParts(d){
  const C = NSX.ctx || nsCtx(), B = C.B, v = C.sc.overview;
  const ids = ['brain', 'cervical', 'thoracic', 'lumbar'], have = ids.filter(id => C.sc[id] != null);
  const sel = RX.region && C.sc[RX.region] != null ? RX.region : have.slice().sort((a, b) => C.sc[a] - C.sc[b])[0] || 'brain';
  const sv0 = C.sc[sel], ds = dkWindow(14), series = ds.map(x => rxRegion(sel, x));
  const chips = hx('div', 'rx-chips', ...ids.map(id => { const b = rxBtn(NS_LONG[id].replace(' spinal cord', '').replace(' and sacral cord', ' & sacral'), () => { RX.region = id; renderDesk(); }, 'rx-chip'); b.setAttribute('aria-pressed', String(id === sel)); return b; }));
  const focal = rxCard('rx-focal', hx('div', 'rx-rhead', hx('div', null, hx('h2', 'rx-display sm', NS_LONG[sel]), hx('p', 'rx-sub', 'Selected pathway')),
      hx('div', 'rx-rval', hx('b', null, dkPct(sv0)), hx('span', 't-' + (sv0 == null ? 'n' : sv0 >= 67 ? 'good' : 'warn'), sv0 == null ? 'No data' : sv0 >= 67 ? 'Ready' : sv0 >= 34 ? 'Recovering' : 'Fatigued'))),
    chips, rxP(sv0 == null ? 'This region needs your recent training and that morning’s HRV to estimate.' : NS_LONG[sel] + ' is at ' + Math.round(sv0) + '% today. ' + (sel === 'brain' ? 'It follows sleep and HRV most closely.' : 'It follows the lifts that load it, mostly over the last 72 hours.')),
    rxChart(ds, [{name: NS_LONG[sel], color: RXC.warn, vals: series}], {h: 118, lo: 0, hi: 100, label: NS_LONG[sel] + ' over 14 days', empty: 'Not enough days with data for this region.'}));
  const tap = rowsOn('tap_tests', d).sort((a, b) => a.ts < b.ts ? 1 : -1)[0], tb = tapBaseline(d), sym = stressOn(d);
  const cnsD = v != null && C.scY.overview != null ? v - C.scY.overview : null;
  const metrics = hx('div', 'rx-g2',   // CNS readiness itself is already in the key drivers above
    rxMetric('Reaction time', tap && tb ? signed(tap.taps - tb, ' vs 4 wk') : null, tap && tb ? rxTone(tap.taps >= tb) : null, tap ? String(tap.taps) : null, tap ? 'Taps in 10 s · Your test' : 'No tap test logged today', ' taps'),
    rxMetric('Sympathetic load', null, null, sym == null ? null : stressWord(sym), sym == null ? 'Needs HRV and resting HR' : 'Estimated from HRV, resting HR and sleep'));
  const accs = hx('div', 'rx-accs',
    rxAcc('ns-path', 'Brain and spinal cord pathways', have.length ? have.length + ' of 4 regions estimated' : 'Needs recent training', [rxRows(ids.map(id => [NS_LONG[id], C.sc[id] == null ? '—' : Math.round(C.sc[id]) + '% · ' + dkWord(C.sc[id])])), rxSrc('Training-derived estimates')], true),
    rxAcc('ns-auto', 'Autonomic and peripheral balance', B && B.s.auto != null ? 'Autonomic ' + Math.round(B.s.auto) + '%' : 'No data', [rxRows([['Autonomic balance', B && B.s.auto != null ? Math.round(B.s.auto) + ' / 100' : null], ['Motor drive', B && B.s.motor != null ? Math.round(B.s.motor) + ' / 100' : null], ['Cognitive focus', B && B.s.focus != null ? Math.round(B.s.focus) + ' / 100' : null], ['Peripheral nerves', C.sc.peripheral == null ? null : Math.round(C.sc.peripheral) + '%']]), rxSrc('Estimated from measured HRV, resting HR and sleep')]),
    rxAcc('ns-how', 'How regional recovery is estimated', 'Method', [rxP('Brain readiness comes from that night’s sleep and the morning HRV. Each spinal region follows the muscles it serves: the lifts you logged load those muscles, and the load fades over about three days. These are estimates to plan training with, not measurements of your nervous system.')]));
  return [focal, metrics, accs];
}

/* ---------- 4. History ---------- */
function rxHistory(L, R){
  const d = S.sel, n = RX.range, ds = dkWindow(n), r = BYDATE[d];
  rxBar('Neurological Recovery', rxSub(d), RX_RR, 'trends', 'Neurological Recovery sections');
  const a7 = rxAvg(dkWindow(7).map(rxRec)), a30 = rxAvg(dkWindow(30).map(rxRec)), p30 = rxAvg(dkWindow(30, addDays(d, -30)).map(rxRec));
  const metrics = hx('div', 'rx-g3',
    rxMetric('7-day average', a7 != null && a30 != null ? signed(a7 - a30, ' vs 30d') : null, a7 != null && a30 != null ? rxTone(a7 >= a30) : null, a7 == null ? null : Math.round(a7) + '%', 'Recovery · Measured'),
    rxMetric('30-day average', a30 != null && p30 != null ? signed(a30 - p30, ' vs prior 30d') : null, a30 != null && p30 != null ? rxTone(a30 >= p30) : null, a30 == null ? null : Math.round(a30) + '%', 'Recovery · Measured'),
    rxMetric('30-day HRV baseline', r && r.hrv7 && r.hrv30 ? signed(100 * (r.hrv7 / r.hrv30 - 1), '% this week') : null, r && r.hrv7 && r.hrv30 ? rxTone(r.hrv7 >= r.hrv30) : null, r && r.hrv30 ? String(Math.round(r.hrv30)) : null, 'Rolling average · Measured', ' ms'));
  const seg = hx('div', 'rx-subnav sm', ...[7, 30, 90].map(k => { const b = hx('button', null, k + ' days'); b.type = 'button'; if (k === n) b.setAttribute('aria-pressed', 'true'); else b.setAttribute('aria-pressed', 'false'); b.onclick = () => { RX.range = k; renderDesk(); }; return b; }));
  const chart = rxCard('rx-focal', rxHead(n + '-day recovery and training strain', dkShort(ds[0]) + ' – ' + dkShort(d), seg),
    rxChart(ds, [{name: 'Recovery %', color: RXC.mint, vals: ds.map(rxRec)}], {h: 220, lo: 0, hi: 100, bars: [{name: 'Strain (0–21)', color: RXC.warn, max: 21, vals: ds.map(x => BYDATE[x] && BYDATE[x].strain != null ? BYDATE[x].strain : null)}], label: 'Recovery and strain over ' + n + ' days', empty: 'Recovery history needs a wearable import.'}));
  // relationships in your own data
  const all = dkWindow(90), next = x => rxRec(addDays(x, 1));
  const cs = dkCorr(all.map(x => { const q = nightData(x); return q ? q.asleep : null; }), all.map(next)), cst = dkCorr(all.map(x => BYDATE[x] && BYDATE[x].strain != null ? BYDATE[x].strain : null), all.map(next));
  const word = c => !c ? null : Math.abs(c.r) >= .5 ? 'fairly consistent' : Math.abs(c.r) >= .3 ? 'loose' : 'no clear';
  const rel = rxAcc('hi-rel', 'Observed training and recovery relationships', cs || cst ? 'From ' + Math.max(cs ? cs.n : 0, cst ? cst.n : 0) + ' days' : 'Needs 8+ days', [
    rxP(cs ? 'Sleep and next-day recovery: ' + word(cs) + (word(cs) === 'no clear' ? ' link so far.' : ' pattern; longer nights tended to come before ' + (cs.r > 0 ? 'higher' : 'lower') + ' recovery.') : 'Sleep and next-day recovery: needs at least 8 days with both.'),
    rxP(cst ? 'Strain and next-day recovery: ' + word(cst) + (word(cst) === 'no clear' ? ' link so far.' : ' pattern; harder days tended to come before ' + (cst.r < 0 ? 'lower' : 'higher') + ' recovery.') : 'Strain and next-day recovery: needs at least 8 days with both.'),
    rxSrc('Associations in your own data, not proof of cause')], true);
  const weeks = [0, 1, 2, 3].map(k => { const w = dkWindow(7, addDays(d, -7 * k)); return [dkShort(w[0]) + ' – ' + dkShort(w[6]), rxAvg(w.map(rxRec)), rxAvg(w.map(x => BYDATE[x] && BYDATE[x].strain != null ? BYDATE[x].strain : null))]; });
  const blocks = rxAcc('hi-wk', 'Weekly recovery blocks', weeks[0][1] == null ? 'No data' : 'This week ' + Math.round(weeks[0][1]) + '%', [rxRows(weeks.map(([t, a, s]) => [t, a == null ? '—' : Math.round(a) + '% recovery' + (s != null ? ' · strain ' + s.toFixed(1) : '')]))]);
  const Ld = mbLoad(d);
  const acwr = rxAcc('hi-acwr', 'Acute-to-chronic workload ratio', Ld.acwr == null ? 'Needs 4 weeks of strain' : Ld.acwr.toFixed(2) + ' · ' + Ld.word, [
    rxRows([['This week’s strain', Ld.wkSum == null ? null : Ld.wkSum.toFixed(0)], ['4-week weekly average', Ld.chronic == null ? null : Ld.chronic.toFixed(0)], ['Ratio', Ld.acwr == null ? null : Ld.acwr.toFixed(2)]]),
    rxP('Between 0.8 and 1.3 is the usual target: enough work to adapt without piling on fatigue.'), rxSrc('Training-derived')]);
  rxPage(L, R, 'rx-history', [metrics, chart, hx('div', 'rx-accs', rel, blocks, acwr)]);
}

/* ---------- 5. Performance Readiness ---------- */
function rxPerf(L, R){
  const d = S.sel, S0 = mdState(d), r = BYDATE[d], C = NSX.ctx || nsCtx(), n = nightData(d), c = S0.c;
  rxBar('Neurological Recovery', rxSub(d), RX_RR, 'perf', 'Neurological Recovery sections');
  const hrvD = r && r.hrv != null && r.hrv30 ? 100 * (r.hrv / r.hrv30 - 1) : null, ss = dkSleepScore(d);
  const phys = rxCard('rx-dual', rxHead('Physical readiness', null, hx('span', 'rx-tag t-good', 'Measured')),
    hx('div', 'rx-dualbody', mbRing(S0.P, S0.P == null ? '—' : Math.round(S0.P) + '%', 'Physical', mbTone(S0.P), 148, 28),
      rxRows([['HRV overnight', r && r.hrv != null ? r.hrv + ' ms' + (hrvD != null ? ' (' + signed(hrvD, '%') + ')' : '') : null], ['Sleep performance', ss != null ? Math.round(ss) + '%' + (n ? ' (' + hm(n.asleep) + ')' : '') : null]])));
  const ment = rxCard('rx-dual rx-mentalc', rxHead('Mental readiness', null, hx('span', 'rx-tag t-blue', 'Self-reported')),
    hx('div', 'rx-dualbody', mbRing(S0.M, S0.M == null ? '—' : rx5(S0.M) + '', '/ 5', 'b', 148, 28),
      rxRows([['Motivation', c ? c.motivation + ' / 5' : null], ['Focus', c ? c.focus + ' / 5' : null], ['Confidence', c ? c.confidence + ' / 5' : null]])));
  const act = mdAction(S0);
  if (act) { act.className = 'rx-btn rx-primary'; }
  const rec = rxCard('rx-rec', hx('span', 'rx-tag', 'Recommendation'), hx('h2', 'rx-display sm', S0.s.t), rxP(S0.s.x), rxSrc('Planned: ' + S0.plan),
    hx('div', 'rx-act', act, rxBtn('Discuss with Myo Coach', () => { setView('coach'); const t = $('coachText'); if (t && !t.value) { t.value = 'Today Myo says: “' + S0.s.t + '”. What should I focus on?'; t.dispatchEvent(new Event('input')); } }, 'rx-ghost')));
  const days = dkWindow(14).map(x => { const s = mdState(x); return [x, s.P, s.M]; }), both = days.filter(x => x[1] != null && x[2] != null), aligned = both.filter(x => (x[1] >= 60) === (x[2] >= 60)).length;
  const accs = hx('div', 'rx-accs',
    rxAcc('pf-states', 'The four readiness states', 'Where today sits', [rxRows([['Body ready, mind ready', 'Follow the plan'], ['Body ready, mind behind', 'Short mental routine first'], ['Mind ready, body behind', 'Cap the intensity'], ['Both low', 'Take an easier day']]),
      rxP(S0.P != null && S0.M != null ? 'Today: physical ' + Math.round(S0.P) + '%, mental ' + rx5(S0.M) + ' / 5.' : 'Today needs both a recovery reading and a check-in to place.')], true),
    rxAcc('pf-align', '14-day alignment', both.length ? aligned + ' of ' + both.length + ' days aligned' : 'Needs check-ins', [both.length ? rxRows(both.slice().reverse().map(([x, P, M]) => [dkDate(x), 'Physical ' + Math.round(P) + '% · Mental ' + rx5(M) + '/5'])) : rxP('Check in on a few days with recovery data to see how body and mind line up.')]),
    rxAcc('pf-check', 'Full check-in breakdown', c ? 'Self-reported' + (rxTime(c.ts) ? ' at ' + rxTime(c.ts) : '') : 'No check-in', [c ? rxRows(MD_KEYS.map(([k, name]) => [name, c[k] + ' / 5'])) : rxP('No check-in for this day.'), hx('div', 'rx-act', rxBtn(c ? 'Update check-in' : 'Take the check-in', () => setView('mind'), 'rx-ghost'))]));
  const B = pmPerfCards('md');
  rxPage(L, R, 'rx-perf', [hx('div', 'rx-g2', phys, ment), rec,
    rxSection('Readiness breakdown', 'How each part has moved. Pick a period, switch between curve and bars, and hover for a day.'),
    B.pvm, hx('div', 'rx-g2 pm-g2', B.phys, B.ment), hx('div', 'rx-g2 pm-g2', B.hrv, B.sleep), accs]);
}

/* ---------- 6. Mindset · Daily mental readiness ---------- */
function rxCheckRow(key, name, value, onPick){
  const g = hx('div', 'rx-scale'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', name);
  for (let i = 1; i <= 5; i++) { const b = hx('button', null, String(i)); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(value === i)); b.setAttribute('aria-label', name + ' ' + i + ' of 5'); b.onclick = () => onPick(i); g.append(b); }
  return hx('div', 'rx-checkrow', hx('span', null, name), g);
}
function rxMind(L, R){
  const d = S.sel, c = mdCheck(d); MD.tab = 'today';
  rxBar('Mental Performance', '', RX_MT, 'mind', 'Mental Performance sections');
  if (MD.rxDay !== d) { MD.draft = {}; MD.rxDay = d; }
  const D = MD.draft; if (c) MD_KEYS.forEach(([k]) => { if (D[k] == null) D[k] = c[k]; });
  const done = MD_KEYS.every(([k]) => D[k]), changed = !c || MD_KEYS.some(([k]) => D[k] !== c[k]);
  const save = rxBtn(c ? 'Update check-in' : 'Save check-in', async () => { const row = {date: d}; MD_KEYS.forEach(([k]) => { row[k] = D[k]; }); if (c) await msPatch('mental_checkins', c.id, row); else await msAdd('mental_checkins', row); MD.draft = {}; mdRefresh(); }, 'rx-primary');
  save.disabled = !done || !changed;
  const check = rxCard('rx-checkin', rxHead('Daily mental check-in', c ? 'Saved' + (rxTime(c.ts) ? ' at ' + rxTime(c.ts) : '') + ' · change any rating to update' : '1 is low, 5 is high · stress and fatigue: 5 is most'),
    ...MD_KEYS.map(([k, name]) => rxCheckRow(k, name, D[k], i => { D[k] = i; renderDesk(); })),
    hx('div', 'rx-foot', save, hx('span', 'rx-cap', 'Training preparation tool, not a clinical assessment')));
  const M = mdScore(c), ds = dkWindow(30), conf = ds.map(x => { const q = mdCheck(x); return q ? q.confidence : null; }), foc = ds.map(x => { const q = mdCheck(x); return q ? q.focus : null; });
  const sum = rxCard('rx-mentalc rx-summary', rxHead('Mental readiness', '30-day confidence and focus', hx('b', 'rx-big', M == null ? '— / 5' : rx5(M) + ' / 5')),
    rxChart(ds, [{name: 'Confidence', color: RXC.blue, vals: conf}, {name: 'Focus', color: RXC.violet, vals: foc}], {h: 200, lo: 1, hi: 5, label: 'Confidence and focus over 30 days', empty: 'Your confidence and focus will chart here after a few check-ins.'}),
    rxSrc(nOf(ds.filter(x => mdCheck(x)).length, 'check-in') + ' in 30 days', 'Self-reported'));
  const ins = mdInsights(), ready = ins.slice(1).filter(x => !x.classList.contains('dim')).length, total = ready + +((ins.find(x => x.classList.contains('md-progress')) || {dataset: {}}).dataset.waiting || 0);
  const past = dkWindow(7).map(x => [x, mdCheck(x)]).reverse();
  const accs = hx('div', 'rx-accs',
    rxAcc('md-pat', 'Observed patterns', ready ? ready + ' of ' + total + ' have enough data' : 'Needs more check-ins', [hx('div', 'mob-page rx-embed', ...ins.slice(1)), rxSrc('Associations, not causes')], true),
    rxAcc('md-past', 'Past 7 check-ins', nOf(past.filter(x => x[1]).length, 'check-in'), [rxRows(past.map(([x, q]) => [dkDate(x), q ? MD_KEYS.map(([k, name]) => name.split(' ').pop()[0].toUpperCase() + q[k]).join(' ') + ' · ' + rx5(mdScore(q)) + '/5' : '—']))]),
    rxAcc('md-ctx', 'Training context note', mdState(d).s.t, [rxP(mdState(d).s.x), rxP('Your check-in is your own read on yourself. It is kept apart from wearable data on purpose, and it is not a mental-health assessment. If you are struggling, talk to someone you trust or a qualified professional.')]));
  rxPage(L, R, 'rx-mind', [mdReminder(), typeof moWeek === 'function' ? moWeek() : null, hx('div', 'rx-g2 wide mo-g', mbCheckin(d, c, D, save), mbMoodCard()), accs]);
}

/* ---------- 7. Competition preparation ---------- */
function rxComp(L, R){
  const d = S.sel; MD.tab = 'prep';
  rxBar('Mental Performance', '', RX_MT, 'mprep', 'Mental Performance sections');
  const m = mdNextMeet();
  if (!m) { const card = mdMeetCard(); card.classList.add('rx-embedcard'); rxPage(L, R, 'rx-comp', [hx('div', 'mob-page rx-embed', card), hx('div', 'rx-accs', rxAcc('cp-rt', 'Pre-performance routines', nOf(mdRows('prep_routines').length, 'routine'), [hx('div', 'mob-page rx-embed', ...mdRoutines())], true), rxAcc('cp-goals', 'Mental goals', nOf(mdRows('psych_goals').filter(g => !g.done).length, 'open goal'), [hx('div', 'mob-page rx-embed', mdGoals())]))]); return; }
  const n = mdDaysTo(m.meet_date), A = m.attempts || {}, CK = m.checklist || {}, rem = Array.isArray(m.reminders) ? m.reminders : [7, 1], cues = A.cues || {};
  const save = patch => { Object.assign(m, patch); msPatch('meets', m.id, patch); };
  const tot = ['squat', 'bench', 'deadlift'].map(l => (A[l] || []).filter(Boolean).slice(-1)[0] || null), total = tot.every(Boolean) ? tot.reduce((s, x) => s + +x, 0) : null;
  const hero = rxCard('rx-comphero', hx('div', 'rx-event', hx('span', 'rx-tag t-blue', n <= 0 ? 'Meet day' : n + ' days out'), hx('h2', 'rx-display', m.name), hx('p', 'rx-sub', mdDay(m.meet_date) + (total ? ' · Projected total ' + total + ' kg' : ' · Fill in thirds for a projected total'))),
    rxBtn('Rehearse attempt flow', () => mdOpenEx('attempt'), 'rx-primary'));
  const rows = ['squat', 'bench', 'deadlift'].map(l => {
    const row = (A[l] || [null, null, null]).slice(0, 3), nm = l === 'bench' ? 'Bench press' : l[0].toUpperCase() + l.slice(1);
    const cells = ['Opener', 'Second', 'Third'].map((t, i) => { const inp = el('input', 'rx-in'); inp.type = 'number'; inp.inputMode = 'decimal'; inp.min = 0; inp.max = 600; inp.step = 0.5; inp.placeholder = '—'; inp.value = row[i] ?? '';
      inp.setAttribute('aria-label', nm + ' ' + t.toLowerCase() + ' in kilograms'); inp.onchange = () => { const v = parseFloat(inp.value); row[i] = isFinite(v) && v > 0 ? v : null; A[l] = row; save({attempts: {...A, [l]: row}}); }; return inp; });
    const cue = el('input', 'rx-in cue'); cue.maxLength = 40; cue.placeholder = 'Cue word'; cue.value = cues[l] || ''; cue.setAttribute('aria-label', nm + ' cue');
    cue.onchange = () => { const nc = {...(A.cues || {}), [l]: cue.value.trim()}; A.cues = nc; save({attempts: {...A, cues: nc}}); };
    return hx('div', 'rx-trow', hx('b', null, nm), ...cells, cue);
  });
  const plan = rxCard('rx-attempts', rxHead('Attempt plan', 'Kilograms · saved as you type'), hx('div', 'rx-trow rx-thead', ...['Lift', 'Opener', 'Second', 'Third', 'Cue'].map(t => hx('span', null, t))), ...rows,
    rxSrc('Openers you would make on a bad day are a common rule of thumb'));
  const list = mdRows('prep_routines').slice().sort((a, b) => a.ts < b.ts ? 1 : -1), rt = list.find(x => x.kind === 'competition') || list[0];
  const routine = MD.run ? rxCard('rx-routine', hx('div', 'mob-page rx-embed', ...mdRoutines()))
    : rt ? rxCard('rx-routine', rxHead(rt.name, (rt.kind === 'competition' ? 'Competition' : 'Training') + ' routine · ' + nOf((rt.steps || []).length, 'step')), hx('ol', 'rx-steps', ...(rt.steps || []).map(s => hx('li', null, s))),
      hx('div', 'rx-act', rxBtn('Run routine', () => { MD.run = {id: rt.id, i: 0}; renderDesk(); }, 'rx-ghost')))
    : rxCard('rx-routine', rxHead('Active routine', 'None yet'), rxP('A routine is the same short sequence before every heavy attempt. Build one below from the pre-squat, pre-bench, pre-deadlift or meet-day examples.'));
  const doneN = MD_CHECK.filter(([k]) => CK[k]).length;
  const checks = MD_CHECK.map(([k, t]) => { const lab = el('label', 'rx-chk'), box = el('input'); box.type = 'checkbox'; box.checked = !!CK[k]; box.onchange = () => { save({checklist: {...(m.checklist || {}), [k]: box.checked}}); renderDesk(); }; lab.append(box, hx('span', null, t)); return lab; });
  const tools = MD_EX.filter(x => x.cat === 'arousal' || x.cat === 'confidence' || x.cat === 'pressure');
  const chips = [14, 7, 3, 1].map(k => { const b = rxBtn(k + 'd', () => { save({reminders: rem.includes(k) ? rem.filter(x => x !== k) : rem.concat(k).sort((a, b) => b - a)}); renderDesk(); }, 'rx-chip'); b.setAttribute('aria-pressed', String(rem.includes(k))); b.setAttribute('aria-label', 'Remind ' + k + ' days before'); return b; });
  const accs = hx('div', 'rx-accs',
    rxAcc('cp-check', 'Pre-competition checklist', doneN + ' of ' + MD_CHECK.length + ' done', [hx('div', 'rx-checks', ...checks)], true),
    rxAcc('cp-tool', 'Anxiety and confidence toolkit', nOf(tools.length, 'exercise'), [rxRows(tools.map(x => [x.name, x.mins + ' min'])), hx('div', 'rx-act', ...tools.slice(0, 4).map(x => rxBtn(x.name, () => mdOpenEx(x.id), 'rx-ghost')))]),
    rxAcc('cp-rem', 'Reminders', rem.length ? rem.map(x => x + 'd').join(', ') + ' before' : 'None set', [rxP('Myo shows a reminder at the top of Mindset on these days. Add them to your phone’s calendar to get a notification too.'), hx('div', 'rx-chips', ...chips), hx('div', 'rx-act', rxBtn('Add to calendar (.ics)', () => mdIcs(m), 'rx-ghost'), rxLink('Remove meet', async () => { if (!confirm('Remove ' + m.name + '?')) return; await msRemove('meets', m.id); mdRefresh(); }))]),
    rxAcc('cp-all', 'All routines and mental goals', nOf(list.length, 'routine'), [hx('div', 'mob-page rx-embed', ...(MD.run ? [] : mdRoutines()), mdGoals())]));
  rxPage(L, R, 'rx-comp', [hero, hx('div', 'rx-g2 comp', plan, routine), accs]);
}

/* ---------- 8. Mental training library ---------- */
function rxLib(L, R){
  const d = S.sel; MD.tab = 'library';
  rxBar('Mental Performance', '', RX_MT, 'mlib', 'Mental Performance sections');
  if (window.MindScreens && !MD.ex) {
    dkLeft(L);
    R.replaceChildren(window.MindScreens.mlib(true));
    return;
  }
  const log = mdRows('mental_exercise_log'), cur = MD.ex ? MD_EX.find(x => x.id === MD.ex) : null;
  const cat = cur ? cur.cat : RX.cat || MD_CATS[0][0];
  const cats = rxCard('rx-cats', hx('h2', 'rx-title', 'Categories'), ...MD_CATS.map(([k, name]) => { const b = hx('button', 'rx-cat', hx('b', null, name), hx('span', null, nOf(MD_EX.filter(e => e.cat === k).length, 'exercise')));
    b.type = 'button'; if (k === cat) b.setAttribute('aria-current', 'true'); b.onclick = () => { RX.cat = k; MD.ex = null; mdStop(); renderDesk(); }; return b; }));
  let main;
  if (cur) { main = hx('div', 'mob-page rx-embed rx-player', ...mdPlayer(cur)); }
  else {
    const ex = MD_EX.filter(e => e.cat === cat), x = ex.find(e => e.id === RX.pick) || ex[0], nDone = log.filter(r => r.exercise === x.name).length;
    main = rxCard('rx-featured', hx('div', 'rx-rhead', hx('div', null, hx('span', 'rx-tag t-blue', MD_CATS.find(c => c[0] === cat)[1]), hx('h2', 'rx-display sm', x.name), hx('p', 'rx-sub', x.goal + ' · ' + x.mins + ' min' + (nDone ? ' · done ' + nDone + '×' : ''))),
        rxBtn('Start guided session', () => mdOpenEx(x.id), 'rx-primary')),
      hx('ol', 'rx-steps timed', ...x.steps.map(([t, s]) => hx('li', null, hx('span', null, t), hx('small', null, s >= 60 ? Math.round(s / 60) + ' min' : s + ' s')))), rxP(x.how));
  }
  const last = log.filter(r => r.reflection).sort((a, b) => a.ts < b.ts ? 1 : -1)[0], hist = log.slice().sort((a, b) => a.ts < b.ts ? 1 : -1);
  const more = MD_EX.filter(e => e.cat === cat);
  const accs = hx('div', 'rx-accs',
    rxAcc('lb-last', 'Last reflection', last ? last.exercise + ' · ' + mdDay(last.date) : 'None yet', [last ? rxP('“' + last.reflection + '”' + (last.helpful ? ' — usefulness ' + last.helpful + '/5' : '')) : rxP('Finish an exercise and add a reflection to see it here.')], true),
    rxAcc('lb-more', 'More exercises in this category', nOf(more.length, 'exercise'), [hx('div', 'rx-exlist', ...more.map(e => { const b = hx('button', 'rx-exrow', hx('b', null, e.name), hx('span', null, e.goal), hx('small', null, e.mins + ' min')); b.type = 'button'; b.onclick = () => { RX.pick = e.id; MD.ex = null; mdStop(); renderDesk(); }; return b; }))]),
    rxAcc('lb-hist', 'Completion history', hist.filter(r => r.date > addDays(TODAY, -7)).length + ' in the last 7 days', [hist.length ? rxRows(hist.slice(0, 10).map(r => [mdDay(r.date), r.exercise + (r.helpful ? ' · ' + r.helpful + '/5' : '')])) : rxP('Nothing completed yet.')]));
  rxPage(L, R, 'rx-lib', [hx('div', 'rx-libgrid', cats, hx('div', 'rx-col', main, accs))]);
}

/* ---------- 9. Journal & insights ---------- */
function rxJournal(L, R, insightsFirst){
  const d = S.sel, J = RX.jd; MD.tab = insightsFirst ? 'insights' : 'journal';
  rxBar('Mental Performance', '', RX_MT, 'mjournal', 'Mental Performance sections');
  if (J.session == null) J.session = mdSessionName(d);
  const field = (k, label, ph, rows) => { const t = el(rows ? 'textarea' : 'input', 'rx-in'); if (rows) t.rows = rows; else t.maxLength = 120; t.maxLength = rows ? 4000 : 120; t.placeholder = ph; t.value = J[k] || ''; t.oninput = () => { J[k] = t.value; }; t.setAttribute('aria-label', label); return hx('label', 'rx-field', hx('span', null, label), t); };
  const rate = (k, name) => rxCheckRow(k, name, J[k], i => { J[k] = J[k] === i ? null : i; renderDesk(); });
  const msg = hx('p', 'rx-cap', '');
  const save = rxBtn('Log session', async () => {
    if (!J.effort && !J.pre_state && !J.emotion && !J.satisfaction && !J.went_well && !J.improve && !J.notes) { msg.textContent = 'Pick an effort, or add a rating or a few words first.'; return; }
    await msAdd('performance_journal', {date: d, session: (J.session || '').trim() || null, effort: J.effort || null, pre_state: J.pre_state || null, emotion: J.emotion || null, satisfaction: J.satisfaction || null, confidence: J.confidence || null, focus: J.focus || null, motivation: J.motivation || null, went_well: (J.went_well || '').trim() || null, improve: (J.improve || '').trim() || null, notes: (J.notes || '').trim() || null});
    RX.jd = {}; mdRefresh();
  }, 'rx-primary');
  const form = rxCard('rx-reflect', rxHead('Post-training reflection', d === TODAY ? 'While today’s session is fresh' : 'Entry for ' + mdDay(d)), field('session', 'Session', 'e.g. Heavy squat day'),
    field('went_well', 'What went well', 'One thing that worked', 2), field('improve', 'What could improve', 'One thing to change next time', 2), field('notes', 'Reflection', 'Anything else you noticed', 2),
    rate('confidence', 'Confidence'), rate('focus', 'Focus'), rate('motivation', 'Motivation'), hx('div', 'rx-foot', save, msg));
  // six weekly averages from check-ins and journal ratings
  const weeks = [5, 4, 3, 2, 1, 0].map(k => dkWindow(7, addDays(d, -7 * k)));
  const wk = key => weeks.map(w => { const v = w.flatMap(x => { const c = mdCheck(x); return [c ? c[key] : null].concat(mdRows('performance_journal').filter(e => e.date === x).map(e => e[key])); }).filter(v => v != null); return v.length ? meanOf(v) : null; });
  const trend = rxCard('rx-mentalc', rxHead('6-week trends', 'Weekly averages, 1–5'),
    rxChart(weeks.map(w => w[6]), [{name: 'Confidence', color: RXC.blue, vals: wk('confidence')}, {name: 'Focus', color: RXC.violet, vals: wk('focus')}, {name: 'Motivation', color: RXC.warn, vals: wk('motivation')}], {h: 240, lo: 1, hi: 5, label: 'Confidence, focus and motivation by week', empty: 'Your weekly trends appear after a couple of weeks of check-ins or journal entries.'}),
    rxSrc('From your check-ins and journal', 'Self-reported'));
  const ins = mdInsights(), ready = ins.slice(1).filter(x => !x.classList.contains('dim')).length, total = ready + +((ins.find(x => x.classList.contains('md-progress')) || {dataset: {}}).dataset.waiting || 0);
  const all = mdRows('performance_journal').slice().sort((a, b) => a.date < b.date ? 1 : -1);
  const obs = rxAcc('jr-obs', 'Longitudinal observations', ready ? ready + ' of ' + total + ' have enough data' : 'Needs more entries', [hx('div', 'mob-page rx-embed', ...ins.slice(1)), rxSrc('Associations in your own data, not causes')], true);
  if (insightsFirst && RX.open['jr-obs'] === false && !RX.insForced) { RX.open['jr-obs'] = true; RX.insForced = true; }
  const rowsInspect = rxAcc('jr-raw', 'Inspect underlying observations', nOf(mdRows('mental_checkins').length, 'check-in') + ', ' + nOf(all.length, 'entry').replace('entrys', 'entries'), [
    rxRows(mdRows('mental_checkins').slice().sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 12).map(c => [mdDay(c.date), MD_KEYS.map(([k, name]) => name.split(' ').pop() + ' ' + c[k]).join(' · ')]))]);
  const older = rxAcc('jr-old', 'Older entries', nOf(all.length, 'entry').replace('entrys', 'entries'), [all.length ? hx('div', 'rx-entries', ...all.slice(0, 15).map(e => hx('div', 'rx-entry', hx('b', null, (e.session || 'Training') + ' · ' + mdDay(e.date) + (e.effort ? ' · RPE ' + e.effort : '') + (e.emotion ? ' · ' + e.emotion : '')),
    e.went_well ? rxP('Went well: ' + e.went_well) : null, e.improve ? rxP('To improve: ' + e.improve) : null, e.notes ? rxP(e.notes) : null,
    rxLink('Delete entry', async () => { if (!confirm('Delete this journal entry?')) return; await msRemove('performance_journal', e.id); mdRefresh(); })))) : rxP('No entries yet.')]);
  const trends = rxAcc('jr-trend', '6-week mental trends', 'Confidence, focus, motivation', [trend]);
  rxPage(L, R, 'rx-journal', [hx('div', 'rx-g2 wide mo-g', mbStressForm(d, J, save, msg), mbStressCard()), hx('div', 'rx-accs', obs, trends, rowsInspect, older)]);
  if (insightsFirst && !RX.insScrolled) { RX.insScrolled = true; requestAnimationFrame(() => { const a = document.querySelector('#desk .rx-acc'); if (a) a.scrollIntoView({block: 'start', behavior: 'smooth'}); }); }
}

/* ---------- 10. Myo AI Coach: data provenance above the chat ---------- */
function rxCoach(){
  const box = $('coach'); if (!box) return;
  let strip = $('rxProv');
  if (!deskOn()) { if (strip) strip.hidden = true; const a = $('rxBounds'); if (a) a.hidden = true; return; }
  if (!strip) { strip = hx('div', 'rx-prov'); strip.id = 'rxProv'; box.querySelector('.coachhead').after(strip); }
  strip.hidden = false;
  const d = S.sel, r = BYDATE[d], n = nightData(d), C = NSX.ctx || nsCtx(), c = mdCheck(d), M = mdScore(c), low = ['brain', 'cervical', 'thoracic', 'lumbar'].map(id => [id, C.sc[id]]).filter(x => x[1] != null).sort((a, b) => a[1] - b[1])[0];
  const w = [r && r.recovery != null ? r.recovery + '% recovery' : null, r && r.hrv != null ? r.hrv + ' ms HRV' : null, n ? hm(n.asleep) + ' sleep' : null].filter(Boolean);
  const t = [C.sc.overview != null ? Math.round(C.sc.overview) + '/100 CNS' : null, low ? Math.round(low[1]) + '% ' + NS_LONG[low[0]].split(' ')[0].toLowerCase() : null].filter(Boolean);
  const s = [M != null ? rx5(M) + '/5 mental' : null, c ? c.confidence + '/5 confidence' : null].filter(Boolean);
  strip.replaceChildren(hx('p', 't-good', 'Wearable (' + (dkHave() ? dkSource() : 'none') + '): ' + (w.join(', ') || 'no data')), hx('p', 't-warn', 'Training-derived: ' + (t.join(', ') || 'no data')), hx('p', 't-blue', 'Self-reported: ' + (s.join(', ') || 'no check-in')));
  strip.setAttribute('aria-label', 'What the coach can see today');
  let acc = $('rxBounds');
  if (!acc) {
    acc = el('details', 'rx-acc rx-bounds'); acc.id = 'rxBounds';
    const sm = el('summary', 'rx-acchead'); sm.append(hx('span', 'rx-acct', 'Full coaching context and boundaries'), hx('span', 'rx-accmeta', hx('span', null, 'What Myo reads and won’t do'), el('i', 'rx-chev')));
    acc.append(sm, hx('div', 'rx-accbody', el('hr', 'rx-hair'), rxP('Myo reads your wearable recovery, sleep and HRV; estimates derived from your logged training; and what you report in check-ins and your journal. It keeps these apart and says which is which.'),
      rxP('Myo gives training guidance, not medical advice. It doesn’t diagnose, and it isn’t a substitute for a doctor, physiotherapist or mental-health professional. If you’re in pain or struggling, please talk to one.')));
    box.querySelector('.coachbox').after(acc);
  }
  acc.hidden = false;
}

/* ---------- sidebar, routing ---------- */
function rxSide(){
  const side = $('dkSide'); if (!side || side.dataset.rx) return; side.dataset.rx = '1';
  const ico = n => dkIco(n, 'rx-sico');
  const logo = side.querySelector('.dk-logo'); if (logo) { const img = el('img', 'rx-logo'); img.src = 'assets/redesign/logo.png'; img.alt = ''; img.width = 34; img.height = 34; logo.prepend(img); }
  const nav = side.querySelector('.dk-nav'); nav.replaceChildren();
  // a count at the right of an item (filled by rxSideMeta, only from data the app holds)
  const item = (v, icon, label, dk, n) => { const b = dkBtn('dk-item', null, () => setView(v)); b.dataset.dk = dk || v; b.setAttribute('aria-label', label); b.title = label; b.append(typeof icon === 'string' && icon.startsWith('rx:') ? ico(icon.slice(3)) : dkIco(icon), hx('span', null, label)); if (n) { const c = el('em', 'rx-sn'); c.dataset.n = n; c.hidden = true; b.append(c); } return b; };
  const head = (t, extra) => hx('div', 'rx-shead', hx('p', 'dk-group', t), extra || null);
  const clock = el('span', 'rx-shico'); clock.setAttribute('aria-hidden', 'true');
  clock.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
  const hist = el('div', 'rx-hist'); hist.id = 'rxHist';
  flSide(nav, item, head, clock, hist);
  const p = $('dkProf'); if (p && !p.querySelector('.rx-pchev')) { const c = el('span', 'rx-pchev'); c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m8 9 4-4 4 4M8 15l4 4 4-4"/></svg>'; p.append(c); }
}
// counts and recent coach questions in the sidebar; real data only, hidden when there is none
function rxAgo(iso){
  const t = Date.parse(iso); if (!t) return '';
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  return m < 1 ? 'now' : m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : m < 10080 ? Math.round(m / 1440) + 'd' : Math.round(m / 10080) + 'w';
}
function rxSideMeta(){
  const side = $('dkSide'); if (!side || !side.dataset.rx) return;
  const n = {jr: typeof mdRows === 'function' ? mdRows('performance_journal').length : null,
    mem: typeof MEM !== 'undefined' && MEM.loaded ? MEM.rules.length + MEM.facts.length : null};
  side.querySelectorAll('.rx-sn').forEach(c => { const v = n[c.dataset.n]; c.hidden = !v; c.textContent = v ? String(v) : ''; });
  const box = $('rxHist'); if (!box) return;
  const qs = (typeof COACH !== 'undefined' ? COACH.msgs : []).filter(m => m.role === 'user' && m.text && !m.pending).slice(-3).reverse();
  const key = qs.map(m => m.id + (m.at || '')).join('|') + '|' + new Date().getMinutes();
  if (box.dataset.key === key) return; box.dataset.key = key;
  box.replaceChildren(...(qs.length ? qs.map(m => {
    const b = dkBtn('dk-item rx-hrow', null, () => { setView('coach'); requestAnimationFrame(() => { const r = document.querySelector('#coachLog [data-mid="' + m.id + '"]'); if (r) r.scrollIntoView({block: 'center'}); }); });
    b.append(dkSico('chat'), hx('span', null, m.text.replace(/\s+/g, ' ').trim()), hx('em', 'rx-sn', rxAgo(m.at)));
    b.title = m.text.slice(0, 200); return b;
  }) : [hx('p', 'rx-hnone', 'Questions you ask Myo show here.')]));
}
const rxCur = (dk, v) => flCur(dk, v) || dk === v || (dk === 'rr' && ['overview', 'physical', 'cns', 'trends', 'detail'].includes(v)) || (dk === 'you' && (v === 'page' || v === 'apps')) || (dk === 'plan' && v === 'session');
const RX_FN = {overview: rxOverview, physical: rxPhysical, cns: rxCNS, trends: rxHistory, perf: rxPerf, mind: rxMind, mprep: rxComp, mlib: rxLib, mjournal: (L, R) => rxJournal(L, R, false), minsights: (L, R) => { RX.open['jr-obs'] = true; rxJournal(L, R, true); }};
// mindset's player and runner come back to the desktop page they started from
const rxMdOpenEx = mdOpenEx;
mdOpenEx = function(id){ if (deskOn()) { MD.tab = 'library'; MD.ex = id; MD.step = 0; MD.reflect = false; mdStop(); if (S.view !== 'mlib') setView('mlib'); else renderDesk(); } else rxMdOpenEx(id); };

/* ---------- Progress metric card ----------
   Plain-JS port of the ProgressMetricCard (React/Tailwind) brief: headline, curve/bars toggle, period picker,
   hover read-out, peak/low/avg footer. Every number comes from the series passed in; a series with fewer than
   two readings in the period shows an empty state, never a made-up line. */
const PM_PERIODS = [['Past 7 days', 7], ['Past 14 days', 14], ['Past 30 days', 30]];
const PM_ACC = {up: ['#5F7553', '#12836d'], down: ['#e0604a', '#c14a35'], flat: ['#8a93a3', '#5d6472']};
const PM_SER = ['#5F7553', '#5b6be0', '#e0962f', '#8a55e6'];
const PM = {period: {}, view: {}};
const PM_NS = 'http://www.w3.org/2000/svg';
function pmSvg(tag, attrs){ const e = document.createElementNS(PM_NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
// o: {id, title, tag, tagTone, series: [{name, vals(dates) -> [number|null], color?}], fmt, fmtFull, higherIsBetter,
//     total, delta, deltaLabel, percent, trend, empty, size, defaultView}
function pmCard(o){
  const ends = dkWindow(30), per = PM.period[o.id] || 14, view = PM.view[o.id] || o.defaultView || 'curve';
  const dates = ends.slice(-per), fmt = o.fmt || (v => String(Math.round(v))), fmtFull = o.fmtFull || fmt;
  const series = o.series.map((s, i) => ({name: s.name, vals: s.vals(dates), color: s.color || (o.series.length > 1 ? PM_SER[i % PM_SER.length] : null)}));
  const P = series[0], have = P.vals.map((v, i) => [i, v]).filter(x => x[1] != null);
  const card = hx('section', 'pm-card pm-' + (o.size || 'md')); card.dataset.pm = o.id;
  const head = hx('div', 'pm-titlerow', hx('h3', 'pm-title', o.title), o.tag ? hx('span', 'rx-tag t-' + (o.tagTone || 'good'), o.tag) : null);
  if (have.length < 2) {
    card.classList.add('pm-empty');
    card.append(hx('div', 'pm-top', head), hx('div', 'pm-none', hx('b', null, 'No data yet'), hx('p', null, o.empty || 'This chart fills in once there are two or more readings in the period.')));
    return card;
  }
  // stats on the primary series (props win when given, as in the React card)
  const vals = have.map(x => x[1]), first = vals[0], last = vals[vals.length - 1], prev = vals.length > 1 ? vals[vals.length - 2] : first;
  const net = last - first, pct = first ? net / Math.abs(first) * 100 : 0, step = last - prev;
  const peak = Math.max(...vals), low = Math.min(...vals), mean = vals.reduce((s, v) => s + v, 0) / vals.length;
  let dir = o.trend || (Math.abs(pct) < .5 ? 'flat' : net >= 0 ? 'up' : 'down');
  const good = dir === 'flat' ? 'flat' : (dir === 'up') === (o.higherIsBetter !== false) ? 'up' : 'down';
  const [stroke, text] = PM_ACC[good];
  series.forEach(s => { if (!s.color) s.color = stroke; });
  const sign = v => (v >= 0 ? '+' : '−') + fmt(Math.abs(v));
  // header: title + view toggle · trend % + period
  const tog = hx('div', 'pm-tog'); tog.setAttribute('role', 'group'); tog.setAttribute('aria-label', 'Chart style');
  [['curve', 'Curve', 'M2 11c3-6 5-6 7-2s4 3 7-5'], ['bars', 'Bars', 'M3 14V9M8 14V4M13 14V7']].forEach(([k, lab, d]) => {
    const b = hx('button', null); b.type = 'button'; b.setAttribute('aria-label', lab); b.setAttribute('aria-pressed', String(view === k)); b.title = lab;
    b.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="' + d + '" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.onclick = () => { PM.view[o.id] = k; card.replaceWith(pmCard(o)); }; tog.append(b);
  });
  const sel = hx('select', 'pm-period'); sel.setAttribute('aria-label', o.title + ' period');
  PM_PERIODS.forEach(([lab, n]) => { const op = hx('option', null, lab); op.value = String(n); op.selected = n === per; sel.append(op); });
  sel.onchange = () => { PM.period[o.id] = +sel.value; const nc = pmCard(o); card.replaceWith(nc); const s2 = nc.querySelector('.pm-period'); if (s2) s2.focus(); };
  const arrow = {up: 'M8 13V3M3.5 7.5 8 3l4.5 4.5', down: 'M8 3v10M3.5 8.5 8 13l4.5-4.5', flat: 'M3 8h10M8.5 3.5 13 8l-4.5 4.5'}[dir];
  const pctEl = o.percent === null ? null : hx('span', 'pm-pct');
  if (pctEl) { pctEl.style.color = text; pctEl.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="' + arrow + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; pctEl.append(o.percent || Math.abs(pct).toFixed(1) + '%'); pctEl.title = 'Change from the first to the latest reading in the period'; }
  const top = hx('div', 'pm-top', hx('div', 'pm-tl', head, tog), hx('div', 'pm-tr', pctEl, sel));
  const legend = series.length > 1 ? hx('div', 'pm-legend', ...series.map(s => { const i = el('i'); i.style.background = s.color; return hx('span', null, i, s.name); })) : null;
  const headline = hx('div', 'pm-head', o.total != null ? o.total : fmt(last)); if (headline.textContent.length > 5) headline.classList.add('long');
  // chart: right 62% of the card, dotted grid fading in from the left, accent wash
  const region = hx('div', 'pm-region'); region.style.setProperty('--pm-acc', stroke);
  const all = series.flatMap(s => s.vals).filter(v => v != null);
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * .18 || Math.abs(hi) * .1 || 1; lo -= pad; hi += pad;
  if (view === 'bars') lo = Math.min(0, lo);
  const W = 400, H = 100, n = dates.length, xAt = i => n === 1 ? W / 2 : (view === 'bars' ? (i + .5) / n : i / (n - 1)) * W, yAt = v => H - (v - lo) / (hi - lo) * H;
  const svg = pmSvg('svg', {viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', class: 'pm-svg', 'aria-hidden': 'true'});
  const gid = 'pmg-' + o.id + '-' + (++RX_GID);
  const defs = pmSvg('defs', {}), lg = pmSvg('linearGradient', {id: gid, x1: 0, y1: 0, x2: 0, y2: 1});
  lg.append(pmSvg('stop', {offset: 0, 'stop-color': series[0].color, 'stop-opacity': .22}), pmSvg('stop', {offset: 1, 'stop-color': series[0].color, 'stop-opacity': 0}));
  defs.append(lg); svg.append(defs);
  if (view === 'bars') {
    const bw = W / n / (series.length + 1);
    series.forEach((s, k) => s.vals.forEach((v, i) => { if (v == null) return; const x = xAt(i) - bw * series.length / 2 + bw * k, y = yAt(v);
      svg.append(pmSvg('rect', {x: x + bw * .12, y, width: bw * .76, height: Math.max(1, yAt(lo) - y), rx: 1.5, fill: s.color, 'fill-opacity': k ? .55 : .85})); }));
  } else {
    series.forEach((s, k) => {
      let d = '', area = '', run = [];
      const flush = () => { if (run.length > 1 && k === 0) area += 'M' + run[0][0] + ',' + H + run.map(p => 'L' + p[0] + ',' + p[1]).join('') + 'L' + run[run.length - 1][0] + ',' + H + 'Z'; run = []; };
      s.vals.forEach((v, i) => { if (v == null) { flush(); return; } const p = [xAt(i).toFixed(1), yAt(v).toFixed(1)]; d += (run.length ? 'L' : 'M') + p[0] + ',' + p[1]; run.push(p); });
      flush();
      if (area) svg.append(pmSvg('path', {d: area, fill: 'url(#' + gid + ')'}));
      svg.append(pmSvg('path', {d, fill: 'none', stroke: s.color, 'stroke-width': k ? 1.6 : 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke', 'stroke-opacity': k ? .8 : 1}));
    });
  }
  const plot = hx('div', 'pm-plot', svg), guide = hx('i', 'pm-guide'), tip = hx('div', 'pm-tip');
  const dots = series.map(s => { const dd = hx('i', 'pm-dot'); dd.style.background = s.color; return dd; });
  plot.append(guide, ...dots, tip);
  const show = i => {
    const xp = xAt(i) / W * 100; guide.style.left = xp + '%';
    dots.forEach((dd, k) => { const v = series[k].vals[i]; dd.hidden = v == null || view === 'bars'; if (v != null) { dd.style.left = xp + '%'; dd.style.top = yAt(v) / H * 100 + '%'; } });
    tip.replaceChildren(hx('span', 'pm-tdate', dkDate(dates[i])), ...series.map(s => hx('span', 'pm-trow', (() => { const b = el('i'); b.style.background = s.color; return b; })(), series.length > 1 ? s.name + ' ' : '', hx('b', null, s.vals[i] == null ? '—' : fmtFull(s.vals[i])))));
    tip.classList.toggle('right', xp < 40); tip.style.left = xp + '%';
  };
  const lastIdx = have[have.length - 1][0];
  show(lastIdx);
  plot.addEventListener('pointermove', e => { const r = plot.getBoundingClientRect(), f = clamp((e.clientX - r.left) / r.width, 0, 1); show(clamp(Math.round(view === 'bars' ? f * n - .5 : f * (n - 1)), 0, n - 1)); });
  plot.addEventListener('pointerleave', () => show(lastIdx));
  region.append(hx('div', 'pm-wash'), hx('div', 'pm-grid'), plot);
  // footer: delta on the left, peak / low / avg on the right
  const dEl = hx('b', null, o.delta != null ? o.delta : sign(step)); dEl.style.color = text;
  const foot = hx('div', 'pm-foot', hx('div', 'pm-delta', dEl, ' ', hx('span', null, o.deltaLabel != null ? o.deltaLabel : 'vs the reading before')),
    hx('div', 'pm-stats', hx('span', null, hx('b', null, fmt(peak)), ' peak'), hx('i', null, '·'), hx('span', null, hx('b', null, fmt(low)), ' low'), hx('i', null, '·'), hx('span', null, hx('b', null, fmt(mean)), ' avg')));
  card.setAttribute('aria-label', o.title + ': latest ' + fmtFull(last) + ', ' + (dir === 'flat' ? 'steady' : dir) + ' ' + Math.abs(pct).toFixed(1) + '% over the ' + PM_PERIODS.find(p => p[1] === per)[0].toLowerCase());
  card.append(region, hx('div', 'pm-body', top, legend, headline), foot);
  return card;
}

/* Performance readiness breakdown: series built from the same readings as the rings */
const PM_MIN = v => v == null ? null : v / 60;
function pmPerfCards(size){
  const P = ds => ds.map(x => mdState(x).P), M = ds => ds.map(x => mdState(x).M);
  const k5 = key => ds => ds.map(x => { const c = mdCheck(x); return c ? c[key] : null; });
  const pct = v => Math.round(v) + '%', five = v => (Math.round(v * 10) / 10) + '', hrs = v => hm(v * 60);
  const today = mdState(S.sel);
  const gap = today.P != null && today.M != null ? Math.round(today.P - today.M) : null;
  const both = (() => { const ds = dkWindow(14).map(x => mdState(x)).filter(s => s.P != null && s.M != null); return ds.length ? ds.filter(s => (s.P >= 60) === (s.M >= 60)).length + ' of ' + ds.length : null; })();
  return {
    pvm: pmCard({id: 'pvm', title: 'Physical vs mental', tag: 'Measured + self-reported', tagTone: 'blue', size: size || 'lg',
      series: [{name: 'Physical (recovery)', vals: P, color: '#849A76'}, {name: 'Mental (check-in)', vals: M, color: '#8C9BAA'}], fmt: pct,
      total: gap == null ? (today.P != null ? pct(today.P) : today.M != null ? pct(today.M) : '—') : (gap === 0 ? 'Level' : (gap > 0 ? 'Body +' : 'Mind +') + Math.abs(gap)),
      percent: both ? both + ' aligned' : null, trend: 'flat', delta: gap == null ? (today.M == null ? 'No check-in today' : 'No recovery reading today') : pct(today.P) + ' · ' + pct(today.M), deltaLabel: gap == null ? '' : 'physical · mental today',
      empty: 'Needs recovery data and a few mental check-ins in the same period.'}),
    phys: pmCard({id: 'phys', title: 'Physical readiness', tag: 'Measured', size, series: [{name: 'Physical', vals: P}], fmt: pct,
      empty: 'Import WHOOP or Apple Health to see daily recovery here.'}),
    ment: pmCard({id: 'ment', title: 'Mental readiness', tag: 'Self-reported', tagTone: 'blue', size,
      series: [{name: 'Overall', vals: ds => M(ds).map(v => v == null ? null : 1 + v / 25)}, {name: 'Motivation', vals: k5('motivation')}, {name: 'Confidence', vals: k5('confidence')}, {name: 'Focus', vals: k5('focus')}],
      fmt: five, fmtFull: v => five(v) + ' / 5', total: today.M == null ? undefined : rx5(today.M) + ' / 5', empty: 'Take the 30-second check-in on a few days to see your trend.'}),
    hrv: pmCard({id: 'hrv', title: 'HRV', tag: 'Measured', size, series: [{name: 'HRV', vals: ds => ds.map(x => BYDATE[x] && BYDATE[x].hrv != null ? BYDATE[x].hrv : null)}],
      fmt: v => String(Math.round(v)), fmtFull: v => Math.round(v) + ' ms', total: undefined, empty: 'Needs two or more nights of HRV.'}),
    sleep: pmCard({id: 'sleep', title: 'Sleep', tag: 'Measured', size, series: [{name: 'Asleep', vals: ds => ds.map(x => { const q = nightData(x); return q ? PM_MIN(q.asleep) : null; })}],
      fmt: hrs, defaultView: 'bars', empty: 'Needs two or more recorded nights.'})
  };
}

/* ---------- Key recovery drivers (Figma "Dynamic KPI" tiles) ---------- */
const RX_DRV_ART = {nested: ['rings-nested', 169, 68], drift: ['rings-drift', 169, 68], ecg: ['ecg-pqrst', 140, 66], spike: ['spike-trace', 169, 68], brain: ['brain-asymmetry', 140, 72], filter: ['ica-filter', 140, 62]};
// line art drawn in one theme colour: the SVG is used as a mask, so it follows light and dark mode
function rxMask(file, w, h, cls){ const m = el('span', 'rx-mask' + (cls ? ' ' + cls : '')); m.setAttribute('aria-hidden', 'true'); m.style.width = w + 'px'; m.style.height = h + 'px'; m.style.setProperty('--m', 'url(assets/drivers/' + file + '.svg)'); return m; }
function rxDriver(o){
  const [f, w, h] = RX_DRV_ART[o.art], img = rxMask(f, w, h);
  const go = hx('button', 'rx-drvgo'); go.type = 'button'; go.setAttribute('aria-label', 'Open ' + o.name);
  go.append(rxMask('arrow-up-right', 12, 12)); go.onclick = o.open;
  const val = hx('p', 'rx-drvval', o.value == null ? '—' : o.value, o.value != null && o.unit ? hx('small', null, o.unit) : null);
  return hx('section', 'rx-drv t-' + o.tone, hx('header', 'rx-drvhead', hx('h3', null, o.label[0], el('br'), o.label[1]), go),
    hx('div', 'rx-drvart', img), hx('footer', 'rx-drvfoot', val, hx('div', 'rx-drvmeta', hx('span', 'rx-drvpill', o.pill), hx('p', null, o.cap))));
}
function rxDrivers(d){
  const r = BYDATE[d], n = nightData(d), C = NSX.ctx || nsCtx();
  const sl7 = rxAvg(dkWindow(7, addDays(d, -1)).map(x => { const q = nightData(x); return q ? q.asleep : null; })), ss = dkSleepScore(d);
  const hrvD = r && r.hrv != null && r.hrv30 ? 100 * (r.hrv / r.hrv30 - 1) : null, rhrD = r && r.rhr != null && r.rhr30 != null ? r.rhr - r.rhr30 : null;
  const cns = C.sc.overview, cnsD = cns != null && C.scY.overview != null ? cns - C.scY.overview : null;
  const slUp = n && sl7 != null ? n.asleep >= sl7 : null;
  const tiles = hx('div', 'rx-drvs',
    rxDriver({name: 'sleep details', label: ['Sleep', 'last night'], tone: slUp === false ? 'blue' : 'teal', art: slUp === false ? 'drift' : 'nested', open: () => setView('physical'),
      value: n ? hm(n.asleep) : null, pill: !n ? 'No data' : sl7 == null ? n.src : slUp ? 'Above 7d' : 'Below 7d',
      cap: !n ? 'No sleep recorded' : (sl7 != null ? signedHm(n.asleep - sl7) + ' vs 7d' : (ss != null ? Math.round(ss) + '% performance' : 'Measured')) + ' · Measured'}),
    rxDriver({name: 'HRV details', label: ['HRV', 'overnight'], tone: 'light', art: 'ecg', open: () => setView('physical'),
      value: r && r.hrv != null ? String(r.hrv) : null, unit: 'ms', pill: hrvD == null ? 'No data' : Math.abs(hrvD) < 5 ? 'Typical' : hrvD > 0 ? 'Above 30d' : 'Below 30d',
      cap: hrvD == null ? 'Needs a night of HRV' : signed(hrvD, '% vs 30d') + ' · Measured'}),
    rxDriver({name: 'resting heart rate details', label: ['Resting', 'heart rate'], tone: 'rose', art: 'spike', open: () => setView('physical'),
      value: r && r.rhr != null ? String(r.rhr) : null, unit: 'bpm', pill: rhrD == null ? 'No data' : Math.abs(rhrD) < 2 ? 'Typical' : rhrD < 0 ? 'Lower' : 'Higher',
      cap: rhrD == null ? 'Needs resting HR' : signed(rhrD, ' bpm vs 30d') + ' · Measured'}),
    rxDriver({name: 'the nervous system explorer', label: ['CNS', 'readiness'], tone: 'coral', art: 'brain', open: () => setView('cns'),
      value: cns == null ? null : String(Math.round(cns)), unit: '/100', pill: cns == null ? 'No data' : cns >= 67 ? 'Ready' : cns >= 34 ? 'Recovering' : 'Low',
      cap: cnsD == null ? (cns == null ? 'Needs HRV and sleep' : 'Estimated') : signed(cnsD, ' vs yesterday') + ' · Estimated'}));
  return hx('div', 'rx-drvwrap', tiles, rxDriverStrip(d));
}
// 14-day strip: HRV and resting HR against their own 30-day averages, with the biggest combined shift marked
function rxDriverStrip(d){
  const ds = dkWindow(14, d), rows = ds.map(x => { const q = BYDATE[x]; return {x, h: q && q.hrv != null && q.hrv30 ? 100 * (q.hrv / q.hrv30 - 1) : null, r: q && q.rhr != null && q.rhr30 != null ? q.rhr - q.rhr30 : null}; });
  const measured = rows.filter(v => v.h != null || v.r != null).length;
  const scored = rows.map((v, i) => [i, (v.h != null ? -v.h / 10 : 0) + (v.r != null ? v.r / 3 : 0), v]).filter(x => x[2].h != null || x[2].r != null);
  const worst = scored.length ? scored.reduce((a, b) => b[1] > a[1] ? b : a) : null;
  const trace = (key, inv) => {
    const vs = rows.map(v => v[key]), have = vs.filter(v => v != null); if (have.length < 2) return null;
    const m = Math.max(...have.map(Math.abs), 1), svg = pmSvg('svg', {viewBox: '0 0 300 40', preserveAspectRatio: 'none', 'aria-hidden': 'true'});
    let p = ''; vs.forEach((v, i) => { if (v == null) return; const y = 20 - (inv ? -v : v) / m * 16; p += (p && vs[i - 1] != null ? 'L' : 'M') + (i / 13 * 300).toFixed(1) + ',' + y.toFixed(1); });
    svg.append(pmSvg('path', {d: p, fill: 'none', stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke'}));
    return svg;
  };
  const th = trace('h'), tr = trace('r', true);
  const bg = rxMask('strip-rings', 356, 136, 'rx-strbg');
  const panel = hx('div', 'rx-strpanel', bg);
  if (th || tr) {
    if (worst && worst[1] > .5) { const win = hx('i', 'rx-strwin'); win.style.left = 'calc(116px + (100% - 160px) * ' + (worst[0] / 13).toFixed(3) + ')'; panel.append(win); }
    panel.append(hx('div', 'rx-strrow', hx('span', null, 'HRV'), th || hx('em', null, 'Not enough nights')), hx('div', 'rx-strrow dim', hx('span', null, 'Resting HR'), tr || hx('em', null, 'Not enough nights')));
  } else panel.append(hx('p', 'rx-strnone', 'No measured nights in the last 14 days. Import WHOOP or Apple Health to see how HRV and resting heart rate move together.'));
  const w = worst && worst[1] > .5 ? worst[2] : null;
  const note = w ? 'Biggest shift ' + dkShort(w.x) + ': ' + [w.h != null ? 'HRV ' + signed(w.h, '%') : null, w.r != null ? 'resting HR ' + signed(w.r, ' bpm') : null].filter(Boolean).join(', ') + ' vs 30-day average'
    : measured ? 'No large shifts from your 30-day averages in the last 14 days' : 'Waiting for measured nights';
  const strip = hx('section', 'rx-strip', hx('header', null, hx('h3', null, 'Driver trends'), hx('span', 'rx-strchip', '14 days · to ' + dkShort(d))), panel,
    hx('footer', null, hx('span', null, note), rxLink('Open history →', () => setView('trends'))));
  strip.setAttribute('aria-label', 'Driver trends: ' + note);
  const cover = rxDriver({name: 'history', label: ['Measured', 'nights'], tone: 'clean', art: 'filter', open: () => setView('trends'),
    value: String(measured), unit: '/14', pill: measured >= 12 ? 'Clean' : measured >= 7 ? 'Partial' : 'Sparse', cap: 'Nights with HRV or resting HR · Measured'});
  return hx('div', 'rx-strwrap', strip, cover);
}

/* ---------- Advanced stats: readiness chart, this week, Myo's take, four readings ----------
   The 21st.dev "Advanced Stats" layout, rebuilt in plain DOM for both the desktop Overview and the phone Recovery tab.
   Every figure comes from BYDATE; a missing reading shows "—", never a made-up number. */
const AS_SEEN = new Set();   // the staggered reveal plays once per surface per page load, not on every re-render
const asHeadline = rec => rec == null ? 'No readiness score yet' : rec >= 67 ? 'Ready for planned training' : rec >= 34 ? 'Train, but keep it controlled' : 'Recovery comes first today';
const asTone = (good, warn) => good ? 't-good' : warn ? 't-warn' : 't-bad';
function asChartCard(d, surface){
  const n = S.asRange === 30 ? 30 : 14, ds = dkWindow(n, d), vals = ds.map(rxRec), have = vals.filter(v => v != null);
  const last = vals.length - 1 - [...vals].reverse().findIndex(v => v != null), lastOk = have.length ? last : -1;
  const avg7 = rxAvg(dkWindow(7, addDays(d, -1)).map(rxRec));
  const num = hx('b', 'as-num'), when = hx('p', 'as-when'), chip = hx('span', 'as-chip');
  const show = i => {
    const v = i < 0 ? null : vals[i];
    num.replaceChildren(v == null ? '—' : String(Math.round(v)), v == null ? '' : hx('small', null, '%'));
    when.textContent = i < 0 ? 'No reading in this period' : (ds[i] === TODAY ? 'Today' : dkShort(ds[i])) + ' · ' + (v == null ? '' : dkWord(v));
    const dv = i === lastOk && v != null && avg7 != null ? v - avg7 : null;
    chip.hidden = dv == null; if (dv != null) { chip.textContent = signed(dv, ' vs 7-day avg'); chip.className = 'as-chip ' + (Math.abs(dv) < 3 ? 't-none' : dv > 0 ? 't-good' : 't-warn'); }
  };
  const seg = hx('div', 'as-seg', ...[14, 30].map(k => { const b = hx('button', null, k + ' days'); b.type = 'button'; b.setAttribute('aria-pressed', String(n === k));
    b.onclick = () => { S.asRange = k; const card = b.closest('.as-chart'); if (card) card.replaceWith(asChartCard(d, surface)); }; return b; }));
  seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Chart period');
  requestAnimationFrame(() => { if (window.MyoGlass && seg.isConnected) MyoGlass.lens(seg, {items: 'button', key: 'as-seg-' + surface, current: x => x.getAttribute('aria-pressed') === 'true', mesh: true, cls: 'lq-seg-lens'}); });
  const head = hx('header', 'as-chead', hx('div', null, hx('p', 'as-kick', 'Readiness'), hx('div', 'as-bigrow', num, chip), when), seg);
  let plot;
  if (have.length < 2) plot = hx('p', 'as-none', have.length ? 'One reading so far. The trend appears after a second day.' : 'No readiness scores in this period. Import WHOOP or Apple Health to see the trend.');
  else {
    const W = 600, H = 200, X = i => i / (n - 1) * W, Y = v => H - v / 100 * H, gid = 'as-g-' + surface, cid = 'as-c-' + surface;
    const svg = pmSvg('svg', {viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', class: 'as-svg', 'aria-hidden': 'true'});
    const defs = pmSvg('defs', {}), grad = pmSvg('linearGradient', {id: gid, x1: 0, y1: 0, x2: 0, y2: 1});
    grad.append(pmSvg('stop', {offset: '0', class: 'as-st0'}), pmSvg('stop', {offset: '1', class: 'as-st1'}));
    const clip = pmSvg('clipPath', {id: cid}), rect = pmSvg('rect', {x: 0, y: -20, width: W, height: H + 40}); clip.append(rect); defs.append(grad, clip);
    const runs = []; let cur = []; vals.forEach((v, i) => { if (v == null) { if (cur.length) runs.push(cur); cur = []; } else cur.push(i); }); if (cur.length) runs.push(cur);
    const paint = g => runs.forEach(r => {
      if (r.length < 2) { g.append(pmSvg('path', {d: `M${X(r[0])},${Y(vals[r[0]])}h.01`, class: 'as-line', 'vector-effect': 'non-scaling-stroke'})); return; }
      const line = r.map((i, k) => (k ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(vals[i]).toFixed(1)).join('');
      g.append(pmSvg('path', {d: line + `L${X(r[r.length - 1]).toFixed(1)},${H}L${X(r[0]).toFixed(1)},${H}Z`, fill: `url(#${gid})`, class: 'as-area'}),
        pmSvg('path', {d: line, class: 'as-line', 'vector-effect': 'non-scaling-stroke'}));
    });
    const dim = pmSvg('g', {class: 'as-dim'}), hi = pmSvg('g', {'clip-path': `url(#${cid})`}); paint(dim); paint(hi);
    [67, 34].forEach(t => svg.append(pmSvg('line', {x1: 0, x2: W, y1: Y(t), y2: Y(t), class: 'as-thr', 'vector-effect': 'non-scaling-stroke'})));
    svg.append(defs, dim, hi);
    const guide = hx('i', 'as-guide'), dot = hx('i', 'as-dot'), lab = (t, v) => { const s = hx('span', 'as-tl', t); s.style.top = (100 - v) + '%'; return s; };
    plot = hx('div', 'as-plot', svg, lab('Ready', 67), lab('Low', 34), guide, dot);
    plot.tabIndex = 0; plot.setAttribute('role', 'group');
    plot.setAttribute('aria-label', 'Readiness over the last ' + n + ' days, ' + have.length + ' readings, average ' + Math.round(rxAvg(vals)) + '%. Use the arrow keys to read a day.');
    let at = lastOk;
    const near = i => { for (let k = 0; k < n; k++) { if (vals[i - k] != null) return i - k; if (vals[i + k] != null) return i + k; } return lastOk; };
    const go = (i, live) => { at = i; const f = i / (n - 1);
      rect.setAttribute('width', live ? X(i) : W); plot.classList.toggle('live', !!live);
      guide.style.left = dot.style.left = (f * 100) + '%'; dot.style.top = (100 - vals[i]) + '%'; show(i); };
    plot.onpointermove = e => { const b = plot.getBoundingClientRect(); go(near(Math.round(clamp((e.clientX - b.left) / b.width, 0, 1) * (n - 1))), true); };
    plot.onpointerleave = () => go(lastOk, false);
    plot.onkeydown = e => { const k = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (!k) return; e.preventDefault();
      let i = at + k; while (i >= 0 && i < n && vals[i] == null) i += k; if (i >= 0 && i < n) go(i, true); };
    plot.onblur = () => go(lastOk, false);
    requestAnimationFrame(() => go(lastOk, false)); go(lastOk, false);
  }
  show(lastOk);
  const axis = have.length >= 2 ? hx('div', 'as-axis', hx('span', null, dkShort(ds[0])), hx('span', null, ds[n - 1] === TODAY ? 'Today' : dkShort(ds[n - 1]))) : null;
  return hx('article', 'as-card as-chart as-rv', head, plot, axis, rxSrc(dkHave() ? 'Recovery score via ' + dkSource() : 'Import WHOOP or Apple Health', have.length ? have.length + ' of ' + n + ' days measured' : null));
}
function asStats(d, surface, o){
  const r = BYDATE[d], rec = rxRec(d), adv = mbAdvice(d), n = nightData(d);
  // this week: ready days among the measured ones, against the 7- and 30-day averages
  const w7 = dkWindow(7, d).map(rxRec), m7 = w7.filter(v => v != null), ready = m7.filter(v => v >= 67).length, avg7 = rxAvg(w7), avg30 = rxAvg(dkWindow(30, d).map(rxRec));
  const bar = hx('div', 'as-bar', hx('i')); bar.firstChild.style.width = (m7.length ? ready / m7.length * 100 : 0) + '%';
  bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', m7.length ? ready + ' of ' + m7.length + ' measured days ready' : 'No readings this week');
  const goal = hx('article', 'as-card as-goal as-rv',
    hx('div', null, hx('p', 'as-kick', 'Last 7 days'), hx('h3', 'as-gtitle', 'Ready days')),
    hx('div', null, hx('div', 'as-grow', hx('b', 'as-gnum', m7.length ? ready + ' of ' + m7.length : '—'), hx('span', 'as-gmeta', avg30 != null ? '30-day avg ' + Math.round(avg30) + '%' : 'No 30-day average')),
      bar, hx('p', 'as-gcap', avg7 != null ? '7-day average ' + Math.round(avg7) + '% · ready means 67% or higher' : 'No readings this week')));
  // Myo's take: the same advice the old hero carried
  const body = rec == null ? adv.text : (adv.why.length ? adv.why[0][0].toUpperCase() + adv.why.join(', ').slice(1) + '. ' : '') + adv.text;
  const face = el('img', 'as-face'); face.src = 'assets/myo/sprites/thumb-body.png'; face.alt = ''; face.width = 32; face.height = 36;
  const note = hx('article', 'as-card as-note as-rv', hx('div', 'as-nhead', face, hx('div', null, hx('p', 'as-kick', 'Myo’s take'), hx('h3', 'as-ntitle', asHeadline(rec)))),
    hx('p', 'as-ntext', body),
    hx('div', 'as-nact', rxBtn('Ask the coach about today', () => askMyo('Given my recovery today, should I train normally, reduce intensity, focus on technique or rest?'), 'rx-primary'),
      rxLink('Today’s session', () => setView('training'))));
  // four readings against their usual
  const sl7 = rxAvg(dkWindow(7, addDays(d, -1)).map(x => { const q = nightData(x); return q ? q.asleep : null; }));
  const hrvD = r && r.hrv != null && r.hrv30 ? 100 * (r.hrv / r.hrv30 - 1) : null, rhrD = r && r.rhr != null && r.rhr30 != null ? r.rhr - r.rhr30 : null, st = stressOn(d);
  const slD = n && sl7 != null ? n.asleep - sl7 : null;
  const kpi = (label, value, unit, delta, tone, cap, go) => {
    const b = hx('button', 'as-kpi as-rv ' + (value == null || delta == null ? 't-none' : tone), hx('span', 'as-klab', label),
      hx('span', 'as-krow', hx('b', 'as-kval', value == null ? '—' : value, value != null && unit ? hx('small', null, unit) : null), delta && value != null ? hx('span', 'as-kchip', delta) : null),
      hx('span', 'as-kcap', cap));
    b.type = 'button'; b.onclick = go; b.setAttribute('aria-label', label + ' ' + (value == null ? 'no data' : value + (unit ? ' ' + unit : '') + (delta ? ', ' + delta : '')) + '. ' + cap + '. Open details');
    return b;
  };
  const kpis = hx('div', 'as-kpis',
    kpi('Sleep', n ? hm(n.asleep) : null, '', slD == null ? null : signedHm(slD), asTone(slD == null || slD >= -15, slD >= -60), n ? (sl7 != null ? 'vs your 7-day average' : 'Measured') : 'No sleep recorded', () => setView('physical')),
    kpi('HRV', r && r.hrv != null ? String(r.hrv) : null, 'ms', hrvD == null ? null : signed(hrvD, '%'), asTone(hrvD == null || hrvD >= -5, hrvD >= -15), hrvD == null ? (r && r.hrv != null ? 'Measured' : 'Needs a night of HRV') : 'vs your 30-day average', () => setView('physical')),
    kpi('Resting HR', r && r.rhr != null ? String(r.rhr) : null, 'bpm', rhrD == null ? null : signed(rhrD), asTone(rhrD == null || rhrD <= 2, rhrD <= 5), rhrD == null ? (r && r.rhr != null ? 'Measured' : 'Needs resting HR') : 'bpm vs your 30-day average', () => setView('physical')),
    kpi('Stress', st == null ? null : String(st), '/100', st == null ? null : stressWord(st), asTone(st == null || st < 34, st < 67), st == null ? 'Needs HRV and resting HR' : 'Estimated from HRV and resting HR', () => setView('physical')));
  const wrap = hx('section', 'as' + (AS_SEEN.has(surface) ? ' in' : ' as-anim'), hx('h2', 'sr-only', 'Readiness and key readings'),
    o && o.noChart ? hx('div', 'as-grid as-nochart', hx('div', 'as-side', goal, note)) : hx('div', 'as-grid', asChartCard(d, surface), hx('div', 'as-side', goal, note)), o && o.noKpis ? null : kpis);
  wrap.querySelectorAll('.as-rv').forEach((x, i) => x.style.setProperty('--i', i));
  if (!AS_SEEN.has(surface)) {
    AS_SEEN.add(surface);
    const reveal = () => wrap.classList.add('in');
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { reveal(); io.disconnect(); } }, {threshold: .15}); requestAnimationFrame(() => io.observe(wrap)); }
    setTimeout(reveal, 1200);   // hidden or throttled tabs: never leave the cards invisible
  }
  return wrap;
}

/* ---------- 11. Mood breakdown and training stress (check-in + journal pages) ----------
   Hierarchy, top to bottom: one state sentence → the one thing to do → the breakdown → detail.
   Mood bands come from the daily check-in's readiness score (mdScore, 0–100). They describe how the athlete
   rated themselves; they are not a mood or mental-health measurement. Effort is session RPE (1–10). */
const MB_BANDS = [['low', 'Low', 0], ['mixed', 'Mixed', 45], ['good', 'Good', 70], ['great', 'Great', 85]];
const mbBand = v => v == null ? null : v >= 85 ? 'great' : v >= 70 ? 'good' : v >= 45 ? 'mixed' : 'low';
const MB_ZONES = [['easy', 'Easy', 1, 4], ['mod', 'Moderate', 5, 7], ['hard', 'Hard', 8, 10]];
const mbZone = e => e == null ? null : e >= 8 ? 'hard' : e >= 5 ? 'mod' : 'easy';
const MB_DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MB_TOD = [['Morning', 5, 12], ['Afternoon', 12, 17], ['Evening', 17, 22], ['Late night', 22, 29]];
const mbDow = d => (pD(d).getUTCDay() + 6) % 7;
const mbHour = ts => { if (!ts) return null; const h = new Date(ts).getHours(); return h < 5 ? h + 24 : h; };
// sample-data mode shows made-up rows for display only; nothing here is written to the athlete's storage
function mbRows(t){
  if (!DEMO.on) return mdRows(t);
  if (!RX.mbDemo) {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, ck = [], jr = [];
    for (let i = 364; i >= 1; i--) {
      const d = addDays(TODAY, -i), wd = mbDow(d), base = 3 + Math.sin(i / 9) * .8 + (wd >= 5 ? .4 : 0);
      if (rnd() < .72) { const r = () => clamp(Math.round(base + (rnd() - .5) * 2.2), 1, 5), h = rnd() < .6 ? 7 + Math.floor(rnd() * 3) : rnd() < .6 ? 19 + Math.floor(rnd() * 3) : 13 + Math.floor(rnd() * 3);
        ck.push({id: 'mbd-c' + i, date: d, ts: d + 'T' + String(h).padStart(2, '0') + ':' + String(Math.floor(rnd() * 59)).padStart(2, '0') + ':00', motivation: r(), confidence: r(), focus: r(), stress: 6 - r(), fatigue: 6 - r()}); }
      if ([0, 2, 4, 5].includes(wd) && rnd() < .85) jr.push({id: 'mbd-j' + i, date: d, session: ['Heavy squat', 'Bench volume', 'Deadlift singles', 'Accessories'][wd % 4], effort: clamp(Math.round(6.4 + (wd === 4 ? 1.4 : 0) + (rnd() - .5) * 3), 3, 10), pre_state: clamp(Math.round(base + (rnd() - .5) * 2), 1, 5), satisfaction: clamp(Math.round(base + (rnd() - .4) * 2), 1, 5), emotion: MD_EMO[Math.floor(rnd() * MD_EMO.length)]});
    }
    RX.mbDemo = {mental_checkins: ck, performance_journal: jr};
  }
  return RX.mbDemo[t] || [];
}
function mbFace(level, size){   // 1 (rough) … 5 (great): a soft round face, no emoji
  const mouth = ['M9 17.5q3-2.6 6 0', 'M9 17q3-1.4 6 0', 'M9 16.2h6', 'M9 15.4q3 2 6 0', 'M8.6 14.8q3.4 3.6 6.8 0'][level - 1];
  const eyes = level === 1 ? '<path d="M8 10.6l2 .8M16 10.6l-2 .8" stroke-linecap="round"/>' : '<circle cx="9.3" cy="11" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.7" cy="11" r="1.1" fill="currentColor" stroke="none"/>';
  const s = el('span', 'mo-face'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<svg viewBox="0 0 24 24" width="' + (size || 28) + '" height="' + (size || 28) + '" fill="none" stroke="currentColor" stroke-width="1.6">' + eyes + '<path d="' + mouth + '" stroke-linecap="round"/></svg>';
  return s;
}
const MB_FACE_OF = {low: 2, mixed: 3, good: 4, great: 5};
function mbPeriod(){
  const P = RX.mbP || 7, seg = hx('div', 'mo-period', ...[[7, '7 days'], [30, '1 month'], [365, '1 year']].map(([n, t]) => { const b = hx('button', null, t); b.type = 'button'; b.setAttribute('aria-pressed', String(P === n)); b.onclick = () => { RX.mbP = n; renderDesk(); }; return b; }));
  seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Period'); return seg;
}
function mbRange(n){ const end = S.sel, start = addDays(end, -(n - 1)); return {start, end, label: mdDay(start) + ' – ' + mdDay(end)}; }
// a split bar: parts [[key, label, count]], keys map to CSS colours
function mbSplit(parts, aria, thin){
  const tot = parts.reduce((s, p) => s + p[2], 0), bar = hx('div', 'mo-split' + (thin ? ' thin' : ''));
  bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', aria + ': ' + (tot ? parts.filter(p => p[2]).map(p => p[1] + ' ' + Math.round(p[2] / tot * 100) + '%').join(', ') : 'no records'));
  if (!tot) bar.append(hx('i', 'k-none')); else parts.forEach(p => { if (!p[2]) return; const i = hx('i', 'k-' + p[0]); i.style.flexGrow = p[2]; bar.append(i); });
  return bar;
}
function mbLegend(parts){
  const tot = parts.reduce((s, p) => s + p[2], 0);
  return hx('ul', 'mo-legend', ...parts.map(p => hx('li', null, hx('i', 'k-' + p[0]), hx('span', null, p[1]), hx('b', null, tot ? Math.round(p[2] / tot * 100) + '%' : '—'))));
}
// stacked weekday columns
function mbWeek(rows, keyOf, keys, aria){
  const by = MB_DOW.map(() => ({})); rows.forEach(r => { const k = keyOf(r); if (k) { const o = by[mbDow(r.date)]; o[k] = (o[k] || 0) + 1; } });
  const max = Math.max(1, ...by.map(o => keys.reduce((s, k) => s + (o[k[0]] || 0), 0)));
  const wrap = hx('div', 'mo-week'); wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', aria + '. ' + MB_DOW.map((d, i) => d + ': ' + (keys.map(k => by[i][k[0]] ? k[1] + ' ' + by[i][k[0]] : null).filter(Boolean).join(', ') || 'none')).join('; '));
  MB_DOW.forEach((d, i) => { const o = by[i], n = keys.reduce((s, k) => s + (o[k[0]] || 0), 0), col = hx('div', 'mo-col'), stack = hx('div', 'mo-stack');
    stack.style.height = (n ? 18 + 82 * n / max : 100) + '%';
    if (!n) stack.append(hx('i', 'k-none')); else keys.slice().reverse().forEach(k => { if (o[k[0]]) { const i2 = hx('i', 'k-' + k[0]); i2.style.flexGrow = o[k[0]]; stack.append(i2); } });
    col.append(hx('div', 'mo-colbox', stack), hx('span', null, d[0])); wrap.append(col); });
  return wrap;
}
function mbMoodCard(){
  const P = RX.mbP || 7, R = mbRange(P), rows = mbRows('mental_checkins').filter(r => r.date >= R.start && r.date <= R.end);
  const latest = {}; rows.forEach(r => { if (!latest[r.date] || latest[r.date].ts < r.ts) latest[r.date] = r; });
  const days = Object.values(latest), band = r => mbBand(mdScore(r));
  const parts = MB_BANDS.map(([k, t]) => [k, t, days.filter(r => band(r) === k).length]);
  const tod = MB_TOD.map(([t, a, b]) => { const rs = rows.filter(r => { const h = mbHour(r.ts); return h != null && h >= a && h < b; }); return [t, rs, MB_BANDS.map(([k, l]) => [k, l, rs.filter(r => band(r) === k).length])]; });
  return rxCard('mo-card mo-mood', rxHead('Mood breakdown', R.label, mbPeriod()),
    hx('div', 'mo-block', hx('div', 'mo-bhead', hx('h3', null, 'Overall'), hx('span', null, nOf(days.length, 'day') + ' checked in')), mbSplit(parts, 'Overall mood'), mbLegend(parts)),
    hx('div', 'mo-block', hx('div', 'mo-bhead', hx('h3', null, 'During the day')), ...tod.map(([t, rs, ps]) => hx('div', 'mo-tod', hx('div', 'mo-todhead', hx('span', null, t), hx('small', null, nOf(rs.length, 'record'))), mbSplit(ps, t + ' mood', true)))),
    hx('div', 'mo-block', hx('div', 'mo-bhead', hx('h3', null, 'During the week')), mbWeek(days, band, MB_BANDS, 'Mood by weekday')),
    rxSrc('From your daily check-ins'));
}
// the check-in hero: state sentence first, then the five ratings
function mbCheckin(d, c, D, save){
  const v = mdScore(c), b = mbBand(v), when = c && c.ts ? (mbHour(c.ts) < 12 ? 'this morning' : mbHour(c.ts) < 17 ? 'this afternoon' : 'this evening') : d === TODAY ? 'today' : 'on ' + mdDay(d);
  const word = {low: 'low', mixed: 'mixed', good: 'good', great: 'great'}[b];
  const top = c
    ? hx('div', 'mo-hero', hx('span', 'mo-heroface k-' + b, mbFace(MB_FACE_OF[b], 40)), hx('h2', 'mo-state', 'You’re feeling ' + word + ' ' + when), hx('p', 'mo-done', 'Checked in' + (rxTime(c.ts) ? ' at ' + rxTime(c.ts) : '') + ' · ' + rx5(v) + ' / 5'))
    : hx('div', 'mo-hero', hx('h2', 'mo-state', 'How are you feeling ' + when + '?'), hx('p', 'mo-done', 'Five quick ratings, about 20 seconds'));
  const rows = MD_KEYS.map(([k, name, lo, hi]) => {
    const g = hx('div', 'mo-pills'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', name + ', ' + lo + ' to ' + hi);
    for (let i = 1; i <= 5; i++) { const btn = hx('button', null, String(i)); btn.type = 'button'; btn.setAttribute('role', 'radio'); btn.setAttribute('aria-checked', String(D[k] === i)); btn.setAttribute('aria-label', name + ' ' + i + ' of 5'); btn.onclick = () => { D[k] = i; renderDesk(); }; g.append(btn); }
    return hx('div', 'mo-q', hx('div', 'mo-qlabel', hx('span', null, name), hx('small', null, lo + ' → ' + hi)), g);
  });
  return rxCard('mo-card mo-checkin', top, hx('div', 'mo-qs', ...rows), hx('div', 'rx-foot', save));
}
// training stress: effort first, then how you felt, then the optional words
function mbStressForm(d, J, save, msg){
  const sel = (k, v) => { J[k] = J[k] === v ? null : v; renderDesk(); };
  const rpe = hx('div', 'mo-rpe'); rpe.setAttribute('role', 'radiogroup'); rpe.setAttribute('aria-label', 'Session effort, RPE 1 to 10');
  for (let i = 1; i <= 10; i++) { const btn = hx('button', 'z-' + mbZone(i), String(i)); btn.type = 'button'; btn.setAttribute('role', 'radio'); btn.setAttribute('aria-checked', String(J.effort === i)); btn.setAttribute('aria-label', 'RPE ' + i); btn.onclick = () => sel('effort', i); rpe.append(btn); }
  const zone = MB_ZONES.find(z => z[0] === mbZone(J.effort));
  const faces = hx('div', 'mo-faces'); faces.setAttribute('role', 'radiogroup'); faces.setAttribute('aria-label', 'How you felt going in');
  ['Rough', 'Low', 'Okay', 'Good', 'Great'].forEach((t, i) => { const btn = hx('button', null, mbFace(i + 1, 30), hx('span', null, t)); btn.type = 'button'; btn.setAttribute('role', 'radio'); btn.setAttribute('aria-checked', String(J.pre_state === i + 1)); btn.onclick = () => sel('pre_state', i + 1); faces.append(btn); });
  const chips = hx('div', 'mo-chips', ...MD_EMO.map(t => { const btn = hx('button', null, t); btn.type = 'button'; btn.setAttribute('aria-pressed', String(J.emotion === t)); btn.onclick = () => sel('emotion', t); return btn; }));
  const sat = hx('div', 'mo-pills'); sat.setAttribute('role', 'radiogroup'); sat.setAttribute('aria-label', 'Satisfaction with the session, 1 to 5');
  for (let i = 1; i <= 5; i++) { const btn = hx('button', null, String(i)); btn.type = 'button'; btn.setAttribute('role', 'radio'); btn.setAttribute('aria-checked', String(J.satisfaction === i)); btn.setAttribute('aria-label', 'Satisfaction ' + i + ' of 5'); btn.onclick = () => sel('satisfaction', i); sat.append(btn); }
  const field = (k, label, ph) => { const t = el('textarea', 'rx-in'); t.rows = 2; t.maxLength = 4000; t.placeholder = ph; t.value = J[k] || ''; t.oninput = () => { J[k] = t.value; }; t.setAttribute('aria-label', label); return hx('label', 'rx-field', hx('span', null, label), t); };
  const name = el('input', 'rx-in mo-session'); name.maxLength = 120; name.value = J.session || ''; name.placeholder = 'e.g. Heavy squat day'; name.oninput = () => { J.session = name.value; }; name.setAttribute('aria-label', 'Session name');
  const more = hx('details', 'mo-more', hx('summary', null, 'Add notes'), field('went_well', 'What went well', 'One thing that worked'), field('improve', 'What to change', 'One thing for next time'), field('notes', 'Anything else', 'Anything you noticed'));
  if (J.went_well || J.improve || J.notes) more.open = true;
  return rxCard('mo-card mo-stressform',
    hx('div', 'mo-hero', hx('h2', 'mo-state', d === TODAY ? 'How hard was today’s session?' : 'How hard was the session on ' + mdDay(d) + '?'), name),
    hx('div', 'mo-field', hx('div', 'mo-qlabel', hx('span', null, 'Effort (RPE)'), hx('b', 'mo-zone z-' + (zone ? zone[0] : 'none'), zone ? zone[1] + ' · ' + J.effort + '/10' : 'Pick 1–10')), rpe, hx('div', 'mo-rpeends', hx('small', null, 'Very easy'), hx('small', null, 'Max effort'))),
    hx('div', 'mo-field', hx('div', 'mo-qlabel', hx('span', null, 'How you felt going in')), faces),
    hx('div', 'mo-split2', hx('div', 'mo-field', hx('div', 'mo-qlabel', hx('span', null, 'Main feeling')), chips), hx('div', 'mo-field', hx('div', 'mo-qlabel', hx('span', null, 'Happy with it?'), hx('small', null, 'Not at all → Very')), sat)),
    more, hx('div', 'rx-foot', save, msg));
}
function mbStressCard(){
  const P = RX.mbP || 7, R = mbRange(P), rows = mbRows('performance_journal').filter(r => r.date >= R.start && r.date <= R.end && r.effort != null);
  const parts = MB_ZONES.map(([k, t]) => [k, t, rows.filter(r => mbZone(r.effort) === k).length]);
  const avg = rows.length ? meanOf(rows.map(r => +r.effort)) : null, hard = parts[2][2];
  return rxCard('mo-card mo-stress', rxHead('Training stress', R.label, mbPeriod()),
    hx('div', 'mo-kpis', hx('div', null, hx('b', null, avg == null ? '—' : avg.toFixed(1)), hx('span', null, 'Average effort')), hx('div', null, hx('b', null, String(rows.length)), hx('span', null, rows.length === 1 ? 'Session' : 'Sessions')), hx('div', null, hx('b', null, String(hard)), hx('span', null, 'Hard (RPE 8+)'))),
    hx('div', 'mo-block', hx('div', 'mo-bhead', hx('h3', null, 'Effort mix'), hx('span', null, nOf(rows.length, 'session'))), mbSplit(parts, 'Effort mix'), mbLegend(parts)),
    hx('div', 'mo-block', hx('div', 'mo-bhead', hx('h3', null, 'During the week')), mbWeek(rows, r => mbZone(r.effort), MB_ZONES, 'Sessions by weekday and effort')),
    rxSrc('From your session logs', 'Effort is how hard it felt (RPE)'));
}

/* ---------- 12. Recovery panel: a ring carousel (Readiness, Sleep, HRV, Stress, Nervous system) ----------
   The selected reading is the large ring in the middle, its neighbours sit small either side, and the chevrons,
   the small rings and the arrow keys step through them. Every number comes from the day's data; a reading
   without data shows an empty ring and says what it needs. Shared by the phone Recovery tab and desktop Today. */
const RP_TONE = {good: 'var(--primary)', warn: 'var(--warning)', low: 'var(--destructive)', none: 'var(--fg-3)'};
const rpPct = (v, lo, hi) => v == null ? null : Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100));
function rpItems(d){
  const r = BYDATE[d], n = nightData(d), C = NSX.ctx || nsCtx(), rec = rxRec(d), st = stressOn(d), cns = C.sc.overview;
  const avg7 = rxAvg(dkWindow(7, addDays(d, -1)).map(rxRec));
  const sl7 = rxAvg(dkWindow(7, addDays(d, -1)).map(x => { const q = nightData(x); return q ? q.asleep : null; }));
  const tone3 = v => v == null ? 'none' : v >= 67 ? 'good' : v >= 34 ? 'warn' : 'low';
  const hrvR = r && r.hrv != null && r.hrv30 ? r.hrv / r.hrv30 : null;
  const slD = n && sl7 != null ? n.asleep - sl7 : null;
  return [
    {id: 'ready', label: 'Readiness', fill: rec, tone: tone3(rec), big: rec == null ? '—' : String(Math.round(rec)), unit: rec == null ? '' : '%',
      word: rec == null ? 'No score yet' : dkWord(rec),
      text: rec == null ? 'Readiness needs a night of sleep and the morning’s HRV and resting heart rate.' : asHeadline(rec) + '.' + (avg7 != null ? ' Your 7-day average is ' + Math.round(avg7) + '%.' : ''),
      act: ['Open the breakdown', () => setView('perf')]},
    {id: 'sleep', label: 'Sleep', fill: n && n.need ? Math.min(100, n.asleep / n.need * 100) : null, tone: !n ? 'none' : slD == null || slD >= -15 ? 'good' : slD >= -60 ? 'warn' : 'low',
      big: n ? hm(n.asleep).replace(/ 00m$/, '') : '—', unit: '', sm: n ? (n.asleep / 60).toFixed(1) : null, smUnit: 'h', word: !n ? 'No data' : slD == null ? 'Measured' : slD >= -15 ? 'On track' : 'Short',
      text: !n ? 'No sleep recorded for last night.' : hm(n.asleep) + ' asleep' + (slD != null ? ', ' + signedHm(slD) + ' against your 7-day average' : '') + '.' + (n.need ? ' Your sleep need was ' + hm(n.need) + '.' : ''),
      act: ['Open sleep & strain', () => setView('physical')]},
    {id: 'hrv', label: 'HRV', fill: hrvR == null ? null : Math.min(100, hrvR / 1.25 * 100), tone: hrvR == null ? 'none' : hrvR >= .95 ? 'good' : hrvR >= .85 ? 'warn' : 'low',
      big: r && r.hrv != null ? String(r.hrv) : '—', unit: r && r.hrv != null ? 'ms' : '', word: hrvR == null ? (r && r.hrv != null ? 'Measured' : 'No data') : hrvR >= 1 ? 'Above usual' : hrvR >= .95 ? 'Usual' : 'Below usual',
      text: r && r.hrv != null ? r.hrv + ' ms' + (hrvR != null ? ', ' + Math.abs(Math.round((hrvR - 1) * 100)) + '% ' + (hrvR >= 1 ? 'above' : 'below') + ' your 30-day average of ' + Math.round(r.hrv30) + ' ms.' : '.') + ' The ring is full at 25% above your average.' : 'Needs a night of HRV from your wearable.',
      act: ['Open sleep & strain', () => setView('physical')]},
    {id: 'stress', label: 'Stress', fill: st, tone: st == null ? 'none' : st < 34 ? 'good' : st < 67 ? 'warn' : 'low', big: st == null ? '—' : String(st), unit: st == null ? '' : '/100',
      word: st == null ? 'No data' : stressWord(st),
      text: st == null ? 'Stress needs HRV and resting heart rate.' : stressWord(st) + ' body stress, estimated from HRV and resting heart rate. It isn’t a measure of mood.',
      act: ['Open sleep & strain', () => setView('physical')]},
    {id: 'cns', label: 'Nervous system', fill: cns, tone: tone3(cns), big: cns == null ? '—' : String(Math.round(cns)), unit: cns == null ? '' : '%', word: dkWord(cns),
      text: cns == null ? 'The nervous system estimate needs that night’s sleep and HRV.' : 'Central nervous system readiness, estimated from sleep, HRV and your recent training.',
      act: ['Explore the nervous system', () => setView('cns')]}
  ];
}
function rpRing(it, size){
  // the same particle ring as the mental check-in (Figma "Myo/Particle ring"): a track of faint dots, the reading lit in its tone
  const w = hx('span', 'rp-pr'); w.style.setProperty('--mr-sig', RP_TONE[it.tone]);
  w.append(moodRingSvg(it.fill == null ? null : Math.max(2, it.fill), size));
  return w;
}
function rpPanel(d){
  const items = rpItems(d), N = items.length;
  let i = Math.max(0, items.findIndex(x => x.id === S.rpSel));
  const card = hx('section', 'rp-card'); card.setAttribute('aria-label', 'Recovery readings');
  const detail = hx('div', 'rp-detail'); detail.setAttribute('aria-live', 'polite');
  const draw = dir => {
    const it = items[i], prev = items[(i + N - 1) % N], next = items[(i + 1) % N];
    const head = hx('h2', 'rp-title', it.label + ': ' + it.big + (it.unit && it.unit !== 'ms' ? it.unit : it.unit ? ' ' + it.unit : '') + ' · ' + it.word);
    head.id = 'rpTitle';
    const small = (x, k) => {
      const b = hx('button', 'rp-ring rp-sm', hx('span', 'rp-dial', rpRing(x, 64), hx('span', 'rp-val', hx('b', null, x.sm || x.big), x.sm ? hx('small', null, x.smUnit) : x.unit && x.unit !== '/100' ? hx('small', null, x.unit) : null)), hx('span', 'rp-lab', x.label));
      b.type = 'button'; b.setAttribute('aria-label', x.label + ' ' + (x.big === '—' ? 'no data' : x.big + (x.unit ? ' ' + x.unit : '')) + '. Show'); b.onclick = () => go(k); return b;
    };
    const big = hx('div', 'rp-ring rp-lg', hx('span', 'rp-dial', rpRing(it, 136), hx('span', 'rp-val', hx('b', null, it.big), it.unit ? hx('small', null, it.unit) : null)), hx('span', 'rp-lab', it.label));
    const chev = (k, lab, cls) => { const b = hx('button', 'rp-chev ' + cls); b.type = 'button'; b.setAttribute('aria-label', lab); b.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>'; b.onclick = () => go(k); return b; };
    const row = hx('div', 'rp-row' + (dir ? ' rp-in-' + (dir > 0 ? 'next' : 'prev') : ''), chev(-1, 'Previous: ' + prev.label, 'rp-back'), small(prev, -1), big, small(next, 1), chev(1, 'Next: ' + next.label, 'rp-fwd'));
    const dots = hx('div', 'rp-dots', ...items.map((x, k) => el('i', k === i ? 'on' : ''))); dots.setAttribute('aria-hidden', 'true');
    const act = rxLink(it.act[0], it.act[1]);
    const body = hx('div', 'rp-body', act);
    body.setAttribute('aria-live', 'polite');
    card.replaceChildren(head, row, dots, body);
    detail.replaceChildren(...rpDetail(d, it));
  };
  const go = step => { i = (i + step + N) % N; S.rpSel = items[i].id; draw(step); const f = card.querySelector(step > 0 ? '.rp-fwd' : '.rp-back'); if (f) f.focus({preventScroll: true}); };
  card.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1); } });
  draw(0);
  return hx('div', 'rp-wrap', card, detail);
}


/* ---------- 13. Reading detail: Details · trend · What this means · What to do (under the recovery panel) ----------
   Four sections for the reading selected in the panel, in the reference's order and hierarchy: a 16px section title,
   then a quiet card (rows with hairline dividers, a line chart, a paragraph, a short list). Values come from the day's
   data; "usual" is the user's own average, not a population range. */
function rpSeries(id, ds){
  if (id === 'ready') return ds.map(rxRec);
  if (id === 'sleep') return ds.map(x => { const q = nightData(x); return q ? q.asleep / 60 : null; });
  if (id === 'hrv') return ds.map(x => BYDATE[x] && BYDATE[x].hrv != null ? BYDATE[x].hrv : null);
  if (id === 'stress') return ds.map(x => stressOn(x));
  return ds.map(x => { const v = ['brain', 'cervical', 'thoracic', 'lumbar'].map(k => rxRegion(k, x)).filter(y => y != null); return v.length ? v.reduce((s, y) => s + y, 0) / v.length : null; });
}
function rpSpark(vals, ds, color, label){
  const W = 320, H = 80, pad = 4, have = vals.filter(v => v != null);
  const box = hx('div', 'rp-spark');
  if (have.length < 2) { box.append(hx('p', 'rp-p', 'Not enough days with data for a trend yet.')); return box; }
  let lo = Math.min(...have), hi = Math.max(...have); if (hi - lo < 1e-6) { lo -= 1; hi += 1; }
  const x = i => pad + i * (W - 2 * pad) / (vals.length - 1), y = v => pad + (1 - (v - lo) / (hi - lo)) * (H - 2 * pad);
  let dPath = '', pen = false;
  vals.forEach((v, i) => { if (v == null) { pen = false; return; } dPath += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); pen = true; });
  const li = vals.length - 1 - [...vals].reverse().findIndex(v => v != null);
  const svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + dPath + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>'
    + '<i class="rp-sdot" style="left:' + (x(li) / W * 100).toFixed(2) + '%;top:' + (y(vals[li]) / H * 100).toFixed(2) + '%;background:' + color + '"></i>';
  const plot = hx('div', 'rp-splot'); plot.innerHTML = svg; plot.setAttribute('role', 'img'); plot.setAttribute('aria-label', label);
  const mid = Math.floor((ds.length - 1) / 2);
  box.append(plot, hx('div', 'rp-axis', hx('span', null, dkShort(ds[0])), hx('span', null, dkShort(ds[mid])), hx('span', null, 'Today')));
  return box;
}
function rpDetail(d, it){
  const r = BYDATE[d], n = nightData(d), C = NSX.ctx || nsCtx(), src = dkHave() ? dkSource() : null;
  const ds = dkWindow(14, d), vals = rpSeries(it.id, ds), color = RP_TONE[it.tone] === 'var(--fg-3)' ? 'var(--fg-2)' : RP_TONE[it.tone];
  const avg = (k, f) => rxAvg(dkWindow(k, addDays(d, -1)).map(f));
  const dot = hx('i', 'rp-dot'); dot.style.background = RP_TONE[it.tone];
  const cur = hx('span', 'rp-cur', hx('b', null, it.big === '—' ? 'No data' : it.big + (it.unit === 'ms' ? ' ms' : it.unit)), it.big === '—' ? null : dot);
  let rows, means, todo;
  const tone = it.tone;
  if (it.id === 'ready') {
    const a7 = avg(7, rxRec), a30 = avg(30, rxRec);
    rows = [['Today', cur], ['7-day average', a7 == null ? '—' : Math.round(a7) + '%'], ['30-day average', a30 == null ? '—' : Math.round(a30) + '%'], ['Ready means', '67% or higher']];
    means = 'Readiness combines last night’s sleep with this morning’s HRV and resting heart rate against your own usual levels. ' + (it.fill == null ? 'There isn’t enough data for a score today.' : 'At ' + Math.round(it.fill) + '% you are ' + (tone === 'good' ? 'in your ready range.' : tone === 'warn' ? 'part-way recovered.' : 'below your usual recovery.'));
    todo = tone === 'good' ? ['Train as planned', 'Keep warm-ups thorough before heavy sets', 'Protect tonight’s sleep to carry it into tomorrow'] : tone === 'warn' ? ['Keep the session but cap the intensity', 'Favour technique and moderate volume', 'Aim for an earlier night'] : tone === 'low' ? ['Choose rest or easy movement today', 'Mobility and light aerobic work suit days like this', 'Check in with how you feel before training tomorrow'] : ['Wear your device overnight to get a score'];
  } else if (it.id === 'sleep') {
    const a7 = avg(7, x => { const q = nightData(x); return q ? q.asleep : null; });
    rows = [['Last night', cur], ['7-day average', a7 == null ? '—' : hm(a7)], ['Sleep need', n && n.need ? hm(n.need) : '—'], ['Deep sleep', n && n.deep != null ? hm(n.deep) : '—']];
    means = !n ? 'No sleep was recorded for last night.' : 'You slept ' + hm(n.asleep) + (a7 != null ? ', ' + signedHm(n.asleep - a7) + ' against your 7-day average' : '') + '. Sleep is when most physical repair happens, so a short night tends to show up in readiness the next morning.';
    todo = tone === 'good' ? ['Keep a similar bedtime tonight', 'Morning daylight helps hold your rhythm'] : ['Aim to be in bed 30–45 minutes earlier tonight', 'Easy aerobic work suits a short night better than hard intervals', 'Keep caffeine to the morning'];
  } else if (it.id === 'hrv') {
    rows = [['This morning', cur], ['30-day average', r && r.hrv30 ? Math.round(r.hrv30) + ' ms' : '—'], ['Difference', r && r.hrv != null && r.hrv30 ? signed(100 * (r.hrv / r.hrv30 - 1), '%') : '—'], ['Measured', src ? 'via ' + src : '—']];
    means = r && r.hrv != null ? 'HRV is the small variation between heartbeats. Higher than your own usual often lines up with good recovery; lower can follow hard training, short sleep, alcohol or illness. Compare it only with your own average, not other people’s.' : 'HRV needs a night of data from your wearable.';
    todo = tone === 'good' ? ['A good day for planned hard work', 'Keep recovery habits that got you here'] : ['Keep intensity moderate today', 'Prioritise sleep and hydration', 'If it stays low for several days, ease your training load'];
  } else if (it.id === 'stress') {
    const st = stressOn(d);
    rows = [['Today', cur], ['Level', st == null ? '—' : stressWord(st)], ['Resting HR', r && r.rhr != null ? r.rhr + ' bpm' : '—'], ['Estimated from', 'HRV and resting HR']];
    means = st == null ? 'Stress needs HRV and resting heart rate.' : 'This is body stress, estimated from how your HRV and resting heart rate compare with your usual. It isn’t a measure of mood or mental health.';
    todo = tone === 'good' ? ['Train as planned'] : ['A few minutes of slow breathing before training can help settle', 'Keep the session controlled', 'Leave hard intervals for a calmer day'];
  } else {
    const ids = ['brain', 'cervical', 'thoracic', 'lumbar'].filter(k => C.sc[k] != null).sort((a, b) => C.sc[a] - C.sc[b]);
    rows = [['Today', cur], ['Lowest region', ids.length ? NS_LONG[ids[0]] + ' ' + Math.round(C.sc[ids[0]]) + '%' : '—'], ['Highest region', ids.length ? NS_LONG[ids[ids.length - 1]] + ' ' + Math.round(C.sc[ids[ids.length - 1]]) + '%' : '—'], ['Estimated from', 'Sleep, HRV, training']];
    means = 'An estimate of how recovered your brain and spinal pathways are. The brain follows sleep and HRV; each spinal region follows the lifts that load the muscles it serves, fading over about 72 hours. It is not a clinical measurement.';
    todo = tone === 'good' ? ['Heavy or technical lifts suit today'] : ['Train the regions that are recovered', 'Lighter loads for muscles served by the lowest region', 'Explore the regions in the 3D view below'];
  }
  const sec = (title, body) => hx('section', 'rp-sec', hx('h3', 'rp-sh', title), hx('div', 'rp-box', ...body));
  const rowEls = rows.map(([k, v]) => hx('div', 'rp-dr', hx('span', 'rp-dk', k), typeof v === 'string' ? hx('span', 'rp-dv', v) : v));
  const trendLabel = it.label + ' over the last 14 days' + (vals.filter(v => v != null).length ? '' : ': no data');
  const deep = typeof azSections === 'function' ? azSections(d, it) : null;   // src/analysis.js
  return [
    ...(deep || [sec('Details', rowEls), sec('14-day trend', [rpSpark(vals, ds, color, trendLabel)])]),
    sec('What this means', [hx('p', 'rp-p', means)]),
    sec('What to do', [hx('ul', 'rp-list', ...todo.map(t => hx('li', null, t)))])
  ];
}
