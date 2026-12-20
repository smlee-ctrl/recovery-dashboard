// ---------- Today: nervous-system explorer and recovery bento (desktop-first; stacks on tablet and phone) ----------
// One selected region drives everything: the 3D body's highlight, the labels on the figure, the region chips and
// every card on the right. NS_SPEC says which cards each region shows, so a region's dashboard is configuration.
// What the numbers are matters: "Measured" comes straight from a wearable, "From training" from logged sessions,
// "Estimate" from Myo's models (no wearable measures a nerve or a spinal segment), "Myo's take" is a reading of the rest.
var NS_INIT = false;   // renderAll can run before this module's constants exist; it waits for the end of the file
const NSX = {sel: 'overview', mode: 'regions', hover: null, view: 'front', layer: 'cns', gl: null, glState: 'idle', fx: null, lastKey: ''};
const NS_ORDER = ['brain', 'cervical', 'thoracic', 'lumbar', 'peripheral', 'autonomic'];
const NS_NAME = {overview: 'Overview', brain: 'Brain', cervical: 'Cervical', thoracic: 'Thoracic', lumbar: 'Lumbar & sacral', peripheral: 'Peripheral', autonomic: 'Autonomic'};
const NS_LONG = {overview: 'Whole nervous system', brain: 'Brain', cervical: 'Cervical spinal cord', thoracic: 'Thoracic spinal cord', lumbar: 'Lumbar and sacral cord', peripheral: 'Peripheral nerves', autonomic: 'Autonomic nervous system'};
const NS_SUB = {
  overview: 'Tap a region on the figure, or pick one below, to see what is driving its recovery.',
  brain: 'Whole-body signals that track with mental fatigue: sleep, HRV, resting heart rate and stress.',
  cervical: 'Neck, shoulders and arms, estimated from your pressing and pulling.',
  thoracic: 'Trunk and mid-back, estimated from rows, hinges and core work.',
  lumbar: 'Lower back, hips and legs, estimated from squats, deadlifts and lower-body sessions.',
  peripheral: 'Limb nerves, estimated from upper- and lower-limb training load.',
  autonomic: 'The rest-and-recover versus fight-or-flight balance, read from HRV, resting HR, sleep and stress.'
};
// Muscles whose nerve roots leave each cord segment (as in src/body/regionMap.js), and the lifts that load them.
const NS_MUS = {
  cervical: ['shoulders', 'chest', 'biceps', 'triceps', 'forearms', 'traps', 'upperback', 'lats'],
  thoracic: ['abdominals', 'obliques', 'lowerback'],
  lumbar: ['hipflexors', 'quads', 'adductors', 'abductors', 'lowerback', 'glutes', 'hamstrings', 'calves'],
  peripheral: MUS
};
const NS_EX = {cervical: ['bench', 'ohp', 'row', 'pull', 'dip'], thoracic: ['row', 'deadlift', 'rdl'], lumbar: ['squat', 'deadlift', 'rdl', 'legpress', 'lunge'], peripheral: Object.keys(EXNAME)};
const NS_EXLAB = {cervical: 'Press + pull', thoracic: 'Rows + hinges', lumbar: 'Squat + deadlift', peripheral: 'All lifts'};
const NS_UPPER = ['shoulders', 'biceps', 'triceps', 'forearms'], NS_LOWER = ['quads', 'hamstrings', 'calves', 'glutes', 'adductors', 'abductors'];
// Systems mode: the five factors Myo already computes for CNS readiness, each tied to the body part it reads from.
const NS_SYS = {auto: 'autonomic', clock: 'brain', motor: 'peripheral', stress: 'autonomic', focus: 'brain'};
const NS_SYSNAME = Object.fromEntries(CNSF);
// Where the labels sit on the figure when the 3D body is not available (front view, % of the stage).
const NS_FALLBACK = {brain: [50, 9], cervical: [50, 17], thoracic: [50, 31], autonomic: [55, 33], lumbar: [50, 46], peripheral: [41, 64]};
const NS_SIDE = {brain: 'r', cervical: 'l', thoracic: 'l', autonomic: 'r', lumbar: 'l', peripheral: 'l'};
const NS_MUSCLE_TO = m => NS_MUS.cervical.includes(m) ? 'cervical' : ['abdominals', 'obliques'].includes(m) ? 'thoracic' : NS_MUS.lumbar.includes(m) ? 'lumbar' : 'peripheral';

// ---------- data ----------
const nsMean = a => { const v = a.filter(x => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
function nsReadyOn(d){   // muscle readiness on day d, or null if the training before it is unknown
  model();   // makes sure the reference loads (REF) exist
  if (!visualMapping.musclesKnown(d)) return null;
  const day = runModel(S.logs.workouts.concat(SHEETS.work))[d]; if (!day) return null;
  return Object.fromEntries(MUS.map(m => [m, 100 * Math.exp(-day.F[m] / REF[m])]));
}
function nsCtx(){
  const d = S.sel, yd = addDays(d, -1), r = BYDATE[d] || null, B = brainScores(d), By = brainScores(yd);
  const ready = nsReadyOn(d), readyY = nsReadyOn(yd), M = model();
  const score = (id, rd, b) => id === 'brain' ? (b && b.cog != null ? b.cog : null) : id === 'autonomic' ? (b && b.s.auto != null ? b.s.auto : null)
    : rd ? nsMean(NS_MUS[id].map(m => rd[m])) : null;
  const sc = {}, scY = {};
  NS_ORDER.forEach(id => { sc[id] = score(id, ready, B); scY[id] = score(id, readyY, By); });
  sc.overview = B && B.cog != null ? B.cog : null; scY.overview = By && By.cog != null ? By.cog : null;
  const days = n => { const out = []; for (let i = n - 1; i >= 0; i--) out.push(addDays(d, -i)); return out; };
  return {d, r, B, ready, M, sc, scY, days, logs: S.logs.workouts.concat(SHEETS.work)};
}
// strength sets for a region's lifts, newest first: [{date, ex, load, reps, sets, rpe}]
function nsSets(C, id, from){
  const want = new Set(NS_EX[id] || []), out = [];
  C.logs.forEach(w => { if (w.kind !== 'strength' || w.date > C.d || (from && w.date < from)) return; (w.entries || []).forEach(x => { if (want.has(x.ex)) out.push({date: w.date, ...x}); }); });
  return out.sort((a, b) => a.date < b.date ? 1 : -1);
}
const nsTonnes = x => (+x.load || 0) * (+x.reps || 0) * (+x.sets || 1) / 1000;
function nsStatus(v){ return v == null ? 'No data' : visualMapping.status(v); }
// days until the slowest muscle in a region is back above 80%, from the same decay the readiness model uses
function nsBackIn(C, id){
  if (!C.ready || !NS_MUS[id]) return null;
  const m = NS_MUS[id].slice().sort((a, b) => C.ready[a] - C.ready[b])[0], h = hoursBack(C.ready[m], m);
  return {m, v: C.ready[m], days: h / 24};
}
function nsProject(v, m, n){   // readiness for the next n days with easy days, same time constants as runModel
  const rec = C_REC(), mod = .6 + .8 * rec / 100, x = -Math.log(Math.max(v, .1) / 100), out = [];
  for (let k = 0; k <= n; k++) out.push(100 * Math.exp(-x * Math.exp(-k * mod / TAU[m])));
  return out;
}
function C_REC(){ const r = BYDATE[S.sel]; return r && r.rec30 != null ? r.rec30 : r && r.recovery != null ? r.recovery : 60; }

// ---------- small building blocks ----------
const NS_TAG = {measured: 'Measured', training: 'From training', estimate: 'Estimate', myo: 'Myo’s take'};
function nsTag(kind, short){ const t = el('span', 'ns-tag ns-tag-' + kind, short && kind === 'training' ? 'Training' : NS_TAG[kind]); t.title = {measured: 'Read directly from your wearable.', training: 'Calculated from the sessions you logged.', estimate: 'Estimated by Myo from wearable and training data. Not a medical measurement.', myo: 'Myo’s interpretation of the numbers on this page.'}[kind]; return t; }
function nsCard(size, title, kind, extra){
  const c = el('article', 'ns-card ns-' + size + (extra ? ' ' + extra : '')), h = el('header', 'ns-ch');
  h.append(el('h3', null, title)); if (kind) h.append(nsTag(kind, size === 's' || size === 't'));
  c.appendChild(h); return c;
}
function nsBig(v, unit, delta, dcls){
  const w = el('div', 'ns-big'); w.append(el('b', null, v)); if (unit) w.append(el('span', 'ns-unit', unit));
  if (delta) w.append(el('span', 'ns-delta ' + (dcls || ''), delta)); return w;
}
function nsEmpty(card, text, action){
  const p = el('div', 'ns-empty'); p.append(el('p', null, text));
  if (action) { const b = el('button', 'pill', action[0]); b.type = 'button'; b.onclick = action[1]; p.appendChild(b); }
  card.appendChild(p); return card;
}
const NS_IMPORT = ['Import WHOOP or Apple Health', () => setView('apps')];
const NS_LOG = ['Log a lift', () => openSheet('workout', null, {kind: 'strength'})];
const NSVG = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs) => { const e = document.createElementNS(NSVG, tag); Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
// hover readout shared by every chart: nearest point, exact value and date
function nsHover(wrap, svg, pts, fmt){
  const tip = el('div', 'ns-tip'), dot = sv('circle', {r: 4, class: 'ns-hdot'}); tip.hidden = true; dot.style.display = 'none';
  svg.appendChild(dot); wrap.appendChild(tip);
  const show = i => { const p = pts[i]; if (!p) return; dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); dot.style.display = p.dot === false ? 'none' : ''; tip.textContent = fmt(i); tip.hidden = false;
    const r = svg.getBoundingClientRect(), k = r.width / +svg.getAttribute('viewBox').split(' ')[2]; tip.style.left = clamp(p.x * k, 30, r.width - 30) + 'px'; tip.style.top = (p.y * k) + 'px'; };
  svg.addEventListener('pointermove', e => { const r = svg.getBoundingClientRect(), k = +svg.getAttribute('viewBox').split(' ')[2] / r.width, x = (e.clientX - r.left) * k;
    let bi = 0, bd = Infinity; pts.forEach((p, i) => { const dd = Math.abs(p.x - x); if (dd < bd) { bd = dd; bi = i; } }); show(bi); });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; dot.style.display = 'none'; });
  svg.setAttribute('tabindex', '0'); svg.addEventListener('focus', () => show(pts.length - 1)); svg.addEventListener('blur', () => { tip.hidden = true; dot.style.display = 'none'; });
}
function nsLine(vals, dates, o){
  o = o || {}; const W = 260, H = o.h || 56, P = 4, wrap = el('div', 'ns-chart');
  const have = vals.map((v, i) => [v, i]).filter(([v]) => v != null);
  if (have.length < 2) { wrap.appendChild(el('p', 'ns-nochart', 'Not enough days to draw a trend yet.')); return wrap; }
  const all = have.map(([v]) => v).concat(o.base != null ? [o.base] : []), lo = o.lo ?? Math.min(...all), hi = o.hi ?? Math.max(...all), span = hi - lo || 1;
  const X = i => P + i * (W - 2 * P) / (vals.length - 1), Y = v => P + (H - 2 * P) * (1 - (v - lo) / span);
  const svg = sv('svg', {viewBox: `0 0 ${W} ${H}`, class: 'ns-svg', role: 'img', 'aria-label': o.label || 'Trend'});
  const pts = have.map(([v, i]) => ({x: X(i), y: Y(v), i}));
  let dpath = ''; pts.forEach((p, k) => { if (!k) dpath = `M${p.x},${p.y}`; else { const q = pts[k - 1], m = (q.x + p.x) / 2; dpath += ` C${m},${q.y} ${m},${p.y} ${p.x},${p.y}`; } });
  if (o.area) svg.appendChild(sv('path', {d: dpath + ` L${pts[pts.length - 1].x},${H} L${pts[0].x},${H} Z`, class: 'ns-area', style: `fill:${o.color}`}));
  if (o.base != null) { const by = Y(o.base); svg.appendChild(sv('line', {x1: P, x2: W - P, y1: by, y2: by, class: 'ns-base'})); }
  const line = sv('path', {d: dpath, class: 'ns-line' + (o.dash ? ' dash' : ''), style: `stroke:${o.color}`}); svg.appendChild(line);
  const last = pts[pts.length - 1]; svg.appendChild(sv('circle', {cx: last.x, cy: last.y, r: 3.5, class: 'ns-end', style: `fill:${o.color}`}));
  wrap.appendChild(svg);
  if (o.base != null && o.baseLabel) wrap.appendChild(el('span', 'ns-baselab', o.baseLabel));
  nsHover(wrap, svg, pts, k => { const p = pts[k]; return (dates ? fmtShort(dates[p.i]) + ' · ' : '') + o.fmt(vals[p.i]); });
  return wrap;
}
function nsBars(series, dates, o){
  o = o || {}; const W = 260, H = o.h || 70, n = series.length, gap = o.gap ?? 6, bw = (W - gap * (n - 1)) / n, wrap = el('div', 'ns-chart');
  const tot = series.map(v => Array.isArray(v) ? v.reduce((a, b) => a + (b || 0), 0) : v);
  if (tot.every(v => v == null || v === 0) && !o.allowZero) { wrap.appendChild(el('p', 'ns-nochart', o.empty || 'Nothing to show for these days.')); return wrap; }
  const hi = o.hi ?? Math.max(...tot.map(v => v || 0), 1e-6), svg = sv('svg', {viewBox: `0 0 ${W} ${H}`, class: 'ns-svg', role: 'img', 'aria-label': o.label || 'Bars'}), pts = [];
  series.forEach((v, i) => {
    const parts = Array.isArray(v) ? v : [v]; let acc = 0; const x = i * (bw + gap);
    parts.forEach((pv, j) => { if (pv == null) return; const bh = Math.max(pv > 0 ? 2 : 0, pv / hi * (H - 2)); const col = typeof o.color === 'function' ? o.color(i, j, pv) : (o.colors ? o.colors[j] : o.color);
      svg.appendChild(sv('rect', {x, y: H - acc - bh, width: bw, height: bh, rx: Math.min(4, bw / 3), style: `fill:${col};opacity:${o.dim && o.dim(i) ? .45 : 1}`})); acc += bh; });
    if (v == null) svg.appendChild(sv('rect', {x, y: H - 2, width: bw, height: 2, rx: 1, class: 'ns-nobar'}));
    pts.push({x: x + bw / 2, y: H - acc, dot: false, i});
  });
  wrap.appendChild(svg);
  if (o.labels) { const lab = el('div', 'ns-xlab'); o.labels.forEach(t => lab.appendChild(el('span', null, t))); wrap.appendChild(lab); }
  nsHover(wrap, svg, pts, k => (dates ? (o.dateFmt || fmtShort)(dates[k]) + ' · ' : '') + o.fmt(series[k], k));
  return wrap;
}
function nsRing(v, size, col){
  const r = size / 2 - 7, c = 2 * Math.PI * r, svg = sv('svg', {viewBox: `0 0 ${size} ${size}`, class: 'ns-ring', 'aria-hidden': 'true'});
  svg.appendChild(sv('circle', {cx: size / 2, cy: size / 2, r, class: 'ns-ring-bg'}));
  if (v != null) { const a = sv('circle', {cx: size / 2, cy: size / 2, r, class: 'ns-ring-fg', style: `stroke:${col};stroke-dasharray:${c * v / 100} ${c}`, transform: `rotate(-90 ${size / 2} ${size / 2})`}); svg.appendChild(a); }
  return svg;
}
const nsDelta = (a, b, unit, good) => { if (a == null || b == null) return null; const d = Math.round(a - b); if (!d) return ['No change since yesterday', '']; return [(d > 0 ? '↑ ' : '↓ ') + Math.abs(d) + (unit || '') + ' since yesterday', (d > 0) === (good !== false) ? 'up' : 'down']; };
const nsCol = v => v == null ? 'rgba(255,255,255,.3)' : heatColor(v);
const NSDOW = d => pD(d).toLocaleDateString('en-US', {weekday: 'narrow', timeZone: 'UTC'});

// ---------- cards ----------
const NS_CARDS = {
  hero(C, size, id){
    const v = NSX.mode === 'systems' && NSX.sel !== 'overview' ? null : C.sc[id], sys = NSX.mode === 'systems' && NSX.sel !== 'overview';
    if (sys) return NS_CARDS.factor(C, NSX.sel);
    const kind = id === 'overview' || id === 'brain' || id === 'autonomic' ? 'estimate' : 'estimate';
    const c = nsCard('l', id === 'overview' ? 'Overall CNS readiness' : id === 'brain' ? 'Neural recovery' : id === 'autonomic' ? 'Autonomic balance' : 'Estimated ' + NS_NAME[id].toLowerCase() + ' recovery', kind, 'ns-hero ns-hero-' + (id === 'overview' || id === 'brain' || id === 'autonomic' ? 'calm' : 'load'));
    const body = el('div', 'ns-herobody'), ringW = el('div', 'ns-ringwrap');
    const ringSize = id === 'overview' ? 164 : 124;
    const ringCol = id === 'brain' ? '#3de0b5' : id === 'lumbar' ? '#ff5e8a' : id === 'overview' ? '#ffb547' : nsCol(v);
    const ringLab = id === 'brain' && v != null && v >= 67 ? 'Steady' : nsStatus(v);
    const ring = sigRing(v == null ? 0 : v / 100, v == null ? '—' : String(Math.round(v)), ringLab, ringCol, ringSize);
    const ringLabel = ring.querySelector('.dg-lab'); if (ringLabel && ringSize < 150) ringLabel.style.fontSize = (10 * 300 / ringSize) + 'px';
    ringW.append(ring);
    const txt = el('div', 'ns-herotxt'), dl = nsDelta(v, C.scY[id]);
    txt.append(el('h4', null, ringLab));
    if (dl) txt.append(el('span', 'ns-delta ' + dl[1], dl[0]));
    txt.append(el('p', null, nsExplain(C, id)));
    body.append(ringW, txt); c.appendChild(body);
    const back = NS_MUS[id] ? nsBackIn(C, id) : null;
    if (back && back.days > .05) {
      const tl = el('div', 'ns-timeline'); tl.append(el('span', 'ns-mini', 'Projected with easy days · ' + MNAME[back.m] + ' is the slowest'));
      const proj = nsProject(back.v, back.m, 5), dates = [0, 1, 2, 3, 4, 5].map(k => addDays(C.d, k));
      tl.append(nsLine(proj, dates, {color: 'var(--ok)', dash: true, base: 80, baseLabel: '80%', lo: Math.min(40, Math.floor(back.v / 10) * 10), hi: 100, h: 46, fmt: x => Math.round(x) + '%', label: 'Projected recovery'}));
      c.appendChild(tl);
    }
    c.appendChild(el('p', 'ns-foot', id === 'overview' ? 'Blends autonomic balance, sleep and body clock, motor drive, stress and focus.' : NS_MUS[id] ? 'From logged load, reps and RPE plus WHOOP strain. Not a measurement of nerve or tissue state.' : 'From wearable trends. Not a clinical reading.'));
    return c;
  },
  factor(C, f){
    const v = C.B ? C.B.s[f] : null, c = nsCard('l', NS_SYSNAME[f], 'estimate', 'ns-hero ns-hero-calm'), body = el('div', 'ns-herobody'), ringW = el('div', 'ns-ringwrap');
    ringW.append(sigRing(v == null ? 0 : v / 100, v == null ? '—' : String(Math.round(v)), nsStatus(v), nsCol(v), 124));
    const By = brainScores(addDays(C.d, -1)), dl = nsDelta(v, By ? By.s[f] : null), txt = el('div', 'ns-herotxt');
    txt.append(el('h4', null, nsStatus(v))); if (dl) txt.append(el('span', 'ns-delta ' + dl[1], dl[0]));
    txt.append(el('p', null, C.B ? C.B.why[f] : 'Needs that morning’s WHOOP data.'));
    body.append(ringW, txt); c.append(body, el('p', 'ns-foot', 'Tip: ' + TIPS[f]));
    return c;
  },
  hrv(C, size){
    const c = nsCard(size || 's', 'HRV', 'measured'), r = C.r; if (!r || r.hrv == null) return nsEmpty(c, 'No HRV for this day.', NS_IMPORT);
    const dv = r.hrv30 != null ? r.hrv - r.hrv30 : null;
    c.append(nsBig(String(r.hrv), 'ms', dv == null ? '' : (dv >= 0 ? '↑ ' : '↓ ') + Math.abs(Math.round(dv)) + ' vs 30-day ' + Math.round(r.hrv30), dv == null ? '' : dv >= 0 ? 'up' : 'down'));
    const ds = C.days(7); c.append(nsLine(ds.map(d => BYDATE[d] ? BYDATE[d].hrv : null), ds, {color: 'var(--ok)', area: true, base: r.hrv30, baseLabel: 'Baseline', fmt: x => x + ' ms', label: 'HRV, last 7 days'}));
    if (size === 'm') c.append(el('p', 'ns-note', dv == null ? '' : dv >= 3 ? 'Above your baseline: the recover side is in charge.' : dv <= -5 ? 'Below your baseline: go easier until it rebounds.' : 'Close to your baseline.'));
    return c;
  },
  rhr(C, size){
    const c = nsCard(size || 's', 'RHR', 'measured'), r = C.r; if (!r || r.rhr == null) return nsEmpty(c, 'No resting heart rate for this day.', NS_IMPORT);
    const dv = r.rhr30 != null ? r.rhr - r.rhr30 : null;
    c.append(nsBig(String(r.rhr), 'bpm', dv == null ? '' : sgn(Math.round(dv), 0) + ' vs normal', dv == null ? '' : dv <= 0 ? 'up' : 'down'));
    const ds = C.days(7); c.append(nsLine(ds.map(d => BYDATE[d] ? BYDATE[d].rhr : null), ds, {color: 'var(--rhr)', base: r.rhr30, baseLabel: 'Normal', fmt: x => x + ' bpm', label: 'Resting heart rate, last 7 days'}));
    if (size === 'm') c.append(el('p', 'ns-note', dv == null ? '' : dv >= 3 ? 'Higher than usual, often a sign of fatigue, stress or illness.' : 'Within your usual range.'));
    return c;
  },
  sleep(C, size){
    const c = nsCard(size || 'm', 'Sleep', 'measured', 'ns-tint-blue'), r = C.r; if (!r || r.asleep == null) return nsEmpty(c, 'No sleep data for this night.', NS_IMPORT);
    c.append(nsBig(hm(r.asleep), '', r.need ? 'need ' + hm(r.need) : '', ''));
    const ds = C.days(7); c.append(nsBars(ds.map(d => { const x = BYDATE[d]; return x && x.asleep != null ? [x.deep || 0, x.asleep - (x.deep || 0)] : null; }), ds,
      {colors: ['var(--deep)', 'rgba(125,155,255,.38)'], labels: ds.map(NSDOW), dim: i => i < 6, h: 64, fmt: v => v ? hm(v[0] + v[1]) + ', deep ' + hm(v[0]) : 'No data', label: 'Sleep, last 7 nights'}));
    const beds = ds.map(d => BYDATE[d] && BYDATE[d].bed).filter(x => x != null), m = nsMean(beds), sd = beds.length >= 3 ? Math.sqrt(beds.reduce((a, b) => a + (b - m) ** 2, 0) / beds.length) : null;
    const st = el('div', 'ns-stats'); st.append(kvs('Debt', r.debt ? hm(r.debt) : 'None'), kvs('Bedtime', sd == null ? '—' : '±' + Math.round(sd * 60) + ' min'), kvs('Last night', r.bed == null ? '—' : clock(r.bed)));
    c.appendChild(st); return c;
  },
  strain(C, size){
    const c = nsCard(size || 'm', 'Training strain', 'training', 'ns-tint-amber'), ds = C.days(7), w = ds.map(d => BYDATE[d] && BYDATE[d].strain != null ? BYDATE[d].strain : null);
    if (w.every(x => x == null)) return nsEmpty(c, 'No strain data for this week.', NS_IMPORT);
    const sum = w.reduce((a, b) => a + (b || 0), 0), prev = [1, 2, 3, 4].map(k => C.days(7 + 7 * k).slice(0, 7).reduce((a, d) => a + (BYDATE[d] && BYDATE[d].strain || 0), 0)), avg4 = nsMean(prev.filter(x => x > 0));
    const pctv = avg4 ? Math.round((sum / avg4 - 1) * 100) : null;
    c.append(nsBig(sum.toFixed(1), 'this week', pctv == null ? '' : (pctv >= 0 ? '+' : '−') + Math.abs(pctv) + '% vs 4-wk avg', pctv == null ? '' : pctv > 15 ? 'down' : 'up'));
    c.append(nsBars(w, ds, {color: 'var(--warn)', labels: ds.map(NSDOW), h: 60, fmt: v => v == null ? 'No data' : 'Strain ' + v.toFixed(1), label: 'Daily strain, last 7 days'}));
    const from = addDays(C.d, -27), ss = SESS.filter(s => s.date >= from && s.date <= C.d), e = ss.filter(s => s.strain < 10).length, m = ss.filter(s => s.strain >= 10 && s.strain < 14).length, h = ss.filter(s => s.strain >= 14).length, n = ss.length;
    if (n) { const dist = el('div', 'ns-dist'); [[e, 'var(--ok)', 'Easy'], [m, 'var(--warn)', 'Moderate'], [h, 'var(--bad)', 'Hard']].forEach(([k, col]) => { const i = el('i'); i.style.flex = String(k || .0001); i.style.background = col; dist.appendChild(i); }); c.append(dist, el('p', 'ns-mini', `Last 4 weeks: ${Math.round(e / n * 100)}% easy · ${Math.round(m / n * 100)}% moderate · ${Math.round(h / n * 100)}% hard`)); }
    return c;
  },
  auto(C, size){
    const c = nsCard(size || 'm', 'Autonomic balance', 'estimate'), v = C.B ? C.B.s.auto : null, r = C.r;
    if (v == null) return nsEmpty(c, 'Needs HRV and resting heart rate for this morning.', NS_IMPORT);
    c.append(el('p', 'ns-lead', Math.round(v) + ' · ' + (v >= 60 ? 'leaning toward recovery' : v >= 40 ? 'balanced' : 'leaning toward activation')));
    const bal = el('div', 'ns-bal'), k = el('i'); k.style.left = clamp(v, 2, 98) + '%'; bal.appendChild(k);
    const lab = el('div', 'ns-ballab'); lab.append(el('span', null, 'Activation'), el('span', null, 'Recovery'));
    const st = stressOf(C.d);
    c.append(bal, lab, el('p', 'ns-note', 'HRV ' + r.hrv + ' ms' + (r.hrv30 ? (r.hrv >= r.hrv30 ? ' ↑' : ' ↓') : '') + ' · resting HR ' + r.rhr + (r.rhr30 != null ? ' (' + sgn(Math.round(r.rhr - r.rhr30), 0) + ')' : '') + (st ? ' · stress ' + st.value.toFixed(1) + ' of 3' : '') + '. A wearable trend, not a clinical reading of your sympathetic or parasympathetic system.'));
    return c;
  },
  history(C, size){
    const c = nsCard(size || 'm', 'Last 14 days', 'estimate'), ds = C.days(14), v = ds.map(d => { const b = brainScores(d); return b && b.cog != null ? b.cog : null; });
    if (v.every(x => x == null)) return nsEmpty(c, 'No CNS readiness history yet.', NS_IMPORT);
    const lo = v.map((x, i) => [x, i]).filter(([x]) => x != null).sort((a, b) => a[0] - b[0])[0];
    c.append(el('p', 'ns-note', 'CNS readiness by day. Lowest: ' + fmtShort(ds[lo[1]]) + ' at ' + Math.round(lo[0]) + '.'));
    c.append(nsBars(v.map(x => x == null ? null : Math.max(4, x - 30)), ds, {color: (i) => nsCol(v[i]), h: 64, gap: 4, fmt: (_, i) => v[i] == null ? 'No data' : Math.round(v[i]) + ' · ' + nsStatus(v[i]), labels: [fmtShort(ds[0]), '', '', '', '', '', '', '', '', '', '', '', '', 'Today'].map((t, i) => i === 13 && C.d !== TODAY ? fmtShort(C.d) : t), label: 'CNS readiness, last 14 days'}));
    return c;
  },
  stress(C, size){
    const c = nsCard(size || 'm', 'Stress', 'estimate'), ds = C.days(7), v = ds.map(d => { const s = stressOf(d); return s ? s.value : null; }), now = v[6];
    if (v.every(x => x == null)) return nsEmpty(c, 'Needs HRV and resting heart rate to estimate stress.', NS_IMPORT);
    c.append(nsBig(now == null ? '—' : now.toFixed(1), 'of 3', now == null ? '' : stressLabel(now).toLowerCase(), now != null && now >= 2 ? 'down' : ''));
    c.append(nsBars(v, ds, {color: (i) => v[i] != null && v[i] >= 2 ? 'var(--bad)' : 'var(--warn)', hi: 3, labels: ds.map(NSDOW), dim: i => i < 6, h: 60, fmt: x => x == null ? 'No data' : x.toFixed(1) + ' of 3 · ' + stressLabel(x).toLowerCase(), label: 'Stress, last 7 days'}));
    return c;
  },
  muscles(C, size, id){
    const c = nsCard(size || 't', 'Muscle readiness', 'training'); if (!C.ready) return nsEmpty(c, 'No training data before this day. Log sessions or import WHOOP to see readiness.', NS_LOG);
    const list = el('ul', 'ns-mlist'), ms = id === 'peripheral' ? null : NS_MUS[id].slice().sort((a, b) => C.ready[a] - C.ready[b]);
    const rows = ms ? ms.map(m => [MNAME[m], C.ready[m]]) : [['Upper limbs', nsMean(NS_UPPER.map(m => C.ready[m]))], ['Lower limbs', nsMean(NS_LOWER.map(m => C.ready[m]))]].concat(MUS.slice().sort((a, b) => C.ready[a] - C.ready[b]).slice(0, 4).map(m => [MNAME[m], C.ready[m]]));
    rows.slice(0, 7).forEach(([n, v]) => { const li = el('li'), b = el('span', 'ns-mbar'), i = el('i'); i.style.width = Math.round(v) + '%'; i.style.background = nsCol(v); b.appendChild(i); li.append(el('span', null, n), b, el('b', null, Math.round(v) + '%')); list.appendChild(li); });
    c.appendChild(list); return c;
  },
  volume(C, size, id){
    const c = nsCard(size || 't', NS_EXLAB[id] + ' volume', 'training'), weeks = [3, 2, 1, 0].map(k => addDays(C.d, -7 * k - 6));
    const sets = nsSets(C, id, weeks[0]), per = weeks.map(w0 => sets.filter(x => x.date >= w0 && x.date <= addDays(w0, 6)).reduce((a, x) => a + nsTonnes(x), 0));
    if (!sets.length) return nsEmpty(c, 'No ' + NS_EXLAB[id].toLowerCase() + ' logged in the last 4 weeks.', NS_LOG);
    const avg3 = nsMean(per.slice(0, 3).filter(x => x > 0)), now = per[3], p = avg3 ? Math.round((now / avg3 - 1) * 100) : null;
    c.append(nsBig(now.toFixed(1), 't this week', p == null ? '' : (p >= 0 ? '+' : '−') + Math.abs(p) + '% vs avg', p != null && p > 15 ? 'down' : 'up'));
    c.append(nsBars(per, weeks, {color: 'var(--warn)', labels: ['3 wk ago', '2 wk', 'Last', 'This'], h: size === 't' ? 120 : 64, gap: 12, dateFmt: d => 'Week of ' + fmtShort(d), fmt: v => v.toFixed(1) + ' t lifted', label: 'Weekly volume', allowZero: true}));
    return c;
  },
  rpe(C, size, id){
    const c = nsCard(size || 'm', 'Top-set RPE', 'training'), sets = nsSets(C, id).filter(x => x.rpe);
    if (!sets.length) return nsEmpty(c, 'Log RPE with your ' + NS_EXLAB[id].toLowerCase() + ' to see how hard they feel over time.', NS_LOG);
    const byDay = {}; sets.forEach(x => { byDay[x.date] = Math.max(byDay[x.date] || 0, +x.rpe); });
    const days = Object.keys(byDay).sort().slice(-8), vals = days.map(d => byDay[d]), avgv = nsMean(vals);
    c.append(nsBig(vals[vals.length - 1].toFixed(1), 'last session', 'avg ' + avgv.toFixed(1), vals[vals.length - 1] > avgv + .4 ? 'down' : 'up'));
    c.append(nsLine(vals, days, {color: 'var(--warn)', base: avgv, baseLabel: 'Average', lo: 5, hi: 10, fmt: x => 'RPE ' + x, label: 'Top-set RPE by session'}));
    return c;
  },
  freq(C, size, id){
    const c = nsCard(size || 'm', 'Training days', 'training'), from = addDays(C.d, -27), sets = nsSets(C, id, from), on = new Set(sets.map(x => x.date));
    if (!sets.length) return nsEmpty(c, 'No ' + NS_EXLAB[id].toLowerCase() + ' days in the last 4 weeks.', NS_LOG);
    c.append(nsBig((on.size / 4).toFixed(1).replace(/\.0$/, '') + '×', 'per week', on.size + ' days in 4 weeks', ''));
    const g = el('div', 'ns-freq'); for (let i = 0; i < 28; i++) { const d = addDays(from, i), b = el('i'); if (on.has(d)) b.className = 'on'; b.title = fmtDay(d) + (on.has(d) ? ': trained' : ''); g.appendChild(b); }
    c.appendChild(g); return c;
  },
  sessions(C, size, id){
    const c = nsCard(size || 'm', 'Recent sessions', 'training'), sets = nsSets(C, id);
    if (!sets.length) {
      // without logged lifts, the unlogged WHOOP sessions that fed the estimate are still worth showing
      const src = C.M && NS_MUS[id] ? NS_MUS[id].flatMap(m => (C.M.src[m] || []).map(s => ({...s, m}))).sort((a, b) => a.d < b.d ? 1 : -1) : [];
      const seen = new Set(), rows = src.filter(s => { const k = s.d + s.txt; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 4);
      if (!rows.length) return nsEmpty(c, 'No sessions loaded these muscles recently.', NS_LOG);
      const ul = el('ul', 'ns-sess'); rows.forEach(s => { const li = el('li'); li.append(el('span', 'ns-sdot'), el('span', 'ns-sdate', fmtShort(s.d)), el('span', null, s.txt)); ul.appendChild(li); });
      c.append(ul, el('p', 'ns-mini', 'Log exercises to see load and RPE here.')); return c;
    }
    const byDay = {}; sets.forEach(x => (byDay[x.date] = byDay[x.date] || []).push(x));
    const ul = el('ul', 'ns-sess'); Object.keys(byDay).sort().reverse().slice(0, 4).forEach(d => {
      const xs = byDay[d], top = Math.max(...xs.map(x => +x.rpe || 0)), li = el('li'), dot = el('span', 'ns-sdot'); dot.style.background = top ? (top >= 9 ? 'var(--bad)' : top >= 8 ? 'var(--warn)' : 'var(--ok)') : 'rgba(255,255,255,.3)';
      li.append(dot, el('span', 'ns-sdate', fmtShort(d)), el('span', null, xs.slice(0, 2).map(x => EXNAME[x.ex] + ' ' + (x.sets > 1 ? x.sets + '×' : '') + x.reps + ' @ ' + x.load + ' kg').join(' · ')), el('b', null, top ? 'RPE ' + top : ''));
      ul.appendChild(li);
    });
    c.appendChild(ul); return c;
  },
  context(C, size){
    const c = nsCard(size || 's', 'Whole-body context', 'measured'), r = C.r; if (!r) return nsEmpty(c, 'No wearable data for this day.', NS_IMPORT);
    const st = el('div', 'ns-stats');
    st.append(kvs('HRV', r.hrv == null ? '—' : r.hrv + ' ms' + (r.hrv30 ? (r.hrv >= r.hrv30 ? ' ↑' : ' ↓') : '')), kvs('Sleep', r.asleep == null ? '—' : hm(r.asleep) + (r.need && r.asleep < r.need - 30 ? ' ↓' : '')));
    c.append(st, el('p', 'ns-note', (r.need && r.asleep < r.need - 30 ? 'Short sleep slows tissue recovery. ' : 'Sleep is on track. ') + (r.hrv30 && r.hrv < r.hrv30 * .9 ? 'HRV is low, so recovery may run slower than the estimate.' : 'HRV says your system is coping.')));
    return c;
  },
  factors(C, size){
    const c = nsCard(size || 'm', 'What makes up CNS readiness', 'estimate'); if (!C.B) return nsEmpty(c, 'Needs that morning’s WHOOP data.', NS_IMPORT);
    const list = el('ul', 'ns-mlist'); CNSF.forEach(([f, n]) => { const v = C.B.s[f], li = el('li'), b = el('span', 'ns-mbar'), i = el('i'); i.style.width = (v || 0) + '%'; i.style.background = nsCol(v); b.appendChild(i);
      const btn = el('button', 'ns-flink', n); btn.type = 'button'; btn.onclick = () => nsSelect(f, 'systems'); li.append(btn, b, el('b', null, v == null ? '—' : Math.round(v) + '')); list.appendChild(li); });
    c.appendChild(list); return c;
  },
  rec(C, size, id){
    const R = nsRec(C, id), c = el('article', 'ns-card ns-w ns-rec'), face = el('span', 'ns-face mc-host'); face.setAttribute('aria-hidden', 'true');
    const body = el('div', 'ns-recbody'), h = el('div', 'ns-rechead'); h.append(el('h3', null, R.title), nsTag('myo'));
    const why = el('p', 'ns-why'); why.append(el('b', null, 'Why: ')); why.append(document.createTextNode(R.why.join(' · ')));
    const acts = el('div', 'ns-acts'); R.actions.forEach(([t, fn], i) => { const b = el('button', 'my-btn ' + (i ? 'secondary' : 'primary') + ' sm', t); b.type = 'button'; b.onclick = fn; acts.appendChild(b); });
    body.append(h, why, acts); c.append(face, body);
    if (window.MyoCompanion) try { MyoCompanion.create(face, {size: 52, state: R.mood || 'idle', still: true, label: ''}); } catch (e) {}
    return c;
  }
};
function kvs(k, v){ const d = el('div'); d.append(el('span', null, k), el('b', null, v)); return d; }
function nsExplain(C, id){
  const r = C.r, B = C.B;
  if (id === 'overview' || id === 'brain') {
    if (!B) return 'Needs that morning’s WHOOP data.';
    const s = B.s, low = CNSF.filter(([f]) => s[f] != null).sort((a, b) => s[a[0]] - s[b[0]]), hiF = low.slice(-2).map(x => x[1].toLowerCase()), loF = low.slice(0, 2).filter(([f]) => s[f] < 70).map(x => x[1].toLowerCase());
    return (hiF.length ? hiF.join(' and ').replace(/^./, x => x.toUpperCase()) + (hiF.length > 1 ? ' are' : ' is') + ' holding up well.' : '') + (loF.length ? ' ' + loF.join(' and ').replace(/^./, x => x.toUpperCase()) + ' ' + (loF.length > 1 ? 'are' : 'is') + ' what keeps it from going higher.' : '');
  }
  if (id === 'autonomic') return B ? B.why.auto : 'Needs HRV and resting heart rate.';
  const b = nsBackIn(C, id); if (!b) return 'Needs logged training or WHOOP sessions from the last week.';
  return b.days < .1 ? 'Every muscle in this region is above 80%. Ready for normal training.' : MNAME[b.m] + ' is the slowest at ' + Math.round(b.v) + '%. Back above 80% in about ' + (b.days < 1 ? Math.max(1, Math.round(b.days * 24)) + ' hours' : b.days.toFixed(1) + ' days') + ' with easy days.';
}
// The recommendation is built from the same numbers the cards show, and lists them as its reasons.
function nsRec(C, id){
  const r = C.r, why = [], ask = q => () => askMyo(q), plan = () => setView('training');
  const short = r && r.need && r.asleep != null ? r.need - r.asleep : 0, dh = r && r.hrv30 ? r.hrv - r.hrv30 : 0, dr = r && r.rhr30 != null ? r.rhr - r.rhr30 : 0;
  if (short >= 30) why.push('sleep ran ' + hm(short) + ' short of your need');
  if (dr >= 2) why.push('resting HR is ' + Math.round(dr) + ' bpm above normal');
  if (r && r.hrv30) why.push('HRV is ' + (dh >= 0 ? 'above' : 'below') + ' baseline (' + r.hrv + ' vs ' + Math.round(r.hrv30) + ' ms)');
  const ds = C.days(7), wk = ds.reduce((a, d) => a + (BYDATE[d] && BYDATE[d].strain || 0), 0), prev = nsMean([1, 2, 3, 4].map(k => C.days(7 + 7 * k).slice(0, 7).reduce((a, d) => a + (BYDATE[d] && BYDATE[d].strain || 0), 0)).filter(x => x > 0));
  const loadUp = prev && wk > prev * 1.15;
  if (!r && !C.ready) return {title: 'Bring in data to get a recommendation.', why: ['Myo needs wearable or training data for this day'], actions: [['Import data', () => setView('apps')], ['Ask Myo', ask()]]};
  if (NS_MUS[id] && id !== 'peripheral' || id === 'peripheral') {
    const b = nsBackIn(C, id), name = NS_NAME[id].toLowerCase(), sets = nsSets(C, id, addDays(C.d, -13));
    if (b) why.unshift(MNAME[b.m].toLowerCase() + ' is at ' + Math.round(b.v) + '%');
    if (sets.length) { const rp = sets.filter(x => x.rpe).map(x => +x.rpe); if (rp.length) why.push('top RPE ' + Math.max(...rp) + ' in the last two weeks'); }
    if (loadUp) why.push('training load is ' + Math.round((wk / prev - 1) * 100) + '% above your 4-week average');
    const title = !b ? 'Not enough training data for this region yet.' : b.days > 2 ? 'Keep heavy ' + (id === 'lumbar' ? 'squats and hinges' : id === 'cervical' ? 'pressing and pulling' : id === 'thoracic' ? 'rows and hinges' : 'work') + ' off the plan for about ' + Math.ceil(b.days) + ' days.'
      : b.days > .1 ? 'Train ' + name + ' at moderate intensity today.' : 'This region is ready for normal training.';
    return {title, why: why.slice(0, 4), mood: b && b.days > 2 ? 'rest' : 'idle', actions: [['Adjust this week’s plan', plan], ['Ask Myo', ask('How should I train around my ' + NS_LONG[id].toLowerCase() + ' recovery today?')]]};
  }
  if (id === 'brain' || NSX.mode === 'systems' && ['focus', 'clock'].includes(NSX.sel)) {
    const B = C.B, beds = ds.map(d => BYDATE[d] && BYDATE[d].bed).filter(x => x != null), m = nsMean(beds), late = r && r.bed != null && m != null ? Math.round((r.bed - m) * 60) : 0;
    if (late > 15) why.unshift('bedtime drifted ' + late + ' min later than your usual');
    const title = short >= 30 || late > 15 ? 'Wind down 30 minutes earlier tonight.' : B && B.cog != null && B.cog < 50 ? 'Keep demanding work light today.' : 'Your brain-related signals are close to baseline.';
    return {title, why: why.slice(0, 4), mood: 'idle', actions: [['Ask Myo', ask('What would help my focus and sleep tonight?')], ['See sleep', () => setView('detail', 'sleep')]]};
  }
  if (id === 'autonomic' || NSX.mode === 'systems' && ['auto', 'stress'].includes(NSX.sel)) {
    const st = stressOf(C.d); if (st) why.push('stress ' + st.value.toFixed(1) + ' of 3');
    const title = dh < -5 || dr >= 3 ? 'Keep intensity low until HRV rebounds.' : st && st.value >= 2 ? 'Add five minutes of slow breathing today.' : 'Autonomic signals are close to your baseline.';
    return {title, why: why.slice(0, 4), mood: 'idle', actions: [['Ask Myo', ask('What is my HRV and resting heart rate telling me today?')], ['See heart rate', () => setView('detail', 'heart')]]};
  }
  if (loadUp) why.push('training load is ' + Math.round((wk / prev - 1) * 100) + '% above your 4-week average');
  const title = short >= 45 ? 'Prioritize sleep tonight.' : loadUp ? 'Your recent training load is elevated. Consider reducing intensity.' : dh < -5 || dr >= 3 ? 'Keep today light.' : short >= 30 ? 'Keep today easy and protect tonight’s sleep.' : 'Recovery indicators are close to your baseline.';
  return {title, why: why.slice(0, 4), mood: short >= 45 || loadUp ? 'rest' : 'idle', actions: [['Ask Myo', ask()], ['Open this week', plan]]};
}
// which cards each selection shows, and how big; sizes: l (feature, 4 cols × 2 rows), t (2 × 2), m (3), s (2), w (6)
const NS_SPEC = {
  overview: [['hero', 'l'], ['hrv', 's'], ['rhr', 's'], ['sleep', 'm'], ['strain', 'm'], ['rec', 'w'], ['auto', 'm'], ['history', 'm']],
  brain: [['hero', 'l'], ['hrv', 's'], ['rhr', 's'], ['sleep', 'm'], ['stress', 'm'], ['factors', 'm'], ['history', 'm'], ['rec', 'w']],
  cervical: [['hero', 'l'], ['volume', 't'], ['sessions', 'm'], ['freq', 'm'], ['muscles', 'm'], ['context', 'm'], ['rec', 'w']],
  thoracic: [['hero', 'l'], ['muscles', 't'], ['volume', 'm'], ['sessions', 'm'], ['rpe', 'm'], ['context', 'm'], ['rec', 'w']],
  lumbar: [['hero', 'l'], ['volume', 't'], ['rpe', 'm'], ['freq', 'm'], ['sessions', 'm'], ['context', 'm'], ['rec', 'w']],
  peripheral: [['hero', 'l'], ['muscles', 't'], ['volume', 'm'], ['rpe', 'm'], ['sessions', 'm'], ['strain', 'm'], ['rec', 'w']],
  autonomic: [['hero', 'l'], ['hrv', 's'], ['rhr', 's'], ['sleep', 'm'], ['stress', 'm'], ['history', 'w'], ['rec', 'w']]
};
const NS_SYSSPEC = {auto: [['hrv', 's'], ['rhr', 's'], ['stress', 'm'], ['history', 'm']], clock: [['sleep', 's2'], ['history', 'm'], ['factors', 'm']], motor: [['sleep', 's2'], ['strain', 'm'], ['factors', 'm']], stress: [['stress', 's2'], ['rhr', 'm'], ['hrv', 'm']], focus: [['sleep', 's2'], ['history', 'm'], ['factors', 'm']]};

// ---------- selection ----------
const nsBodyRegion = () => NSX.sel === 'overview' ? null : NSX.mode === 'systems' ? NS_SYS[NSX.sel] : NSX.sel;
function nsSelect(id, mode){
  if (mode && mode !== NSX.mode) { NSX.mode = mode; nsModeButtons(); }
  NSX.sel = id || 'overview'; NSX.hover = null;
  const reg = nsBodyRegion();
  if (NSX.gl) { NSX.gl.set({ns: reg, nsHover: null}); NSX.gl.frameNS(reg); }
  renderNS(true);
}
function nsModeButtons(){ document.querySelectorAll('#nsMode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === NSX.mode))); }
function nsTipText(id){ const C = NSX.ctx; const v = C ? C.sc[id] : null; return NS_LONG[id] + ' · ' + (v == null ? 'No data' : Math.round(v) + '% · ' + nsStatus(v)) + ' · click to explore'; }
function nsHoverRegion(id){ NSX.hover = id; nsMarks(); document.querySelectorAll('#nsChips button').forEach(b => b.classList.toggle('hov', !!id && (NSX.mode === 'regions' ? b.dataset.id === id : NS_SYS[b.dataset.id] === id))); }

// ---------- figure: 3D body (lazy) or the 2D fallback, plus the labels on it ----------
function nsGLState(C){
  const st = visualMapping.state(C.d, C.M);
  st.brain = C.sc.brain; st.nerves = C.sc.peripheral;
  st.cord = {cervical: C.sc.cervical, thoracic: C.sc.thoracic, lumbar: C.sc.lumbar, sacral: C.sc.lumbar};
  return {...st, ns: nsBodyRegion(), layers: BX_LAYERS[NSX.layer]};
}
function nsMount(){
  const host = $('nsBody'); if (!host || NSX.glState !== 'idle') return;
  if (!glSupported()) { NSX.glState = 'failed'; nsFallback(); return; }
  if (!window.MyoBody3DImport) { nsFallback(); return; }   // the import hook is set by a later script; window load retries
  NSX.glState = 'waiting';
  nsFallback();
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); nsLoad(host); }, {rootMargin: '300px 0px'});
  io.observe(host);
}
function nsFallback(){
  const host = $('nsBody'); if (NSX.fx || !window.MyoFX || !host) return;
  const M = model(), cns = cnsValue();
  NSX.fx = MyoFX.nerve(host, {heat: k => M.ready[k] != null ? heatColor(M.ready[k]) : null, cns: cns == null ? null : heatColor(cns), sel: null, onPick: m => { if (MNAME[m]) nsSelect(NS_MUSCLE_TO(m), 'regions'); }});
}
async function nsLoad(host){
  NSX.glState = 'loading'; host.classList.add('loading');
  try {
    await window.MyoBody3DImport();
    const C = NSX.ctx || nsCtx();
    const gl = MyoBody3D.mount(host, {...nsGLState(C), ui: false, nsPick: true, nsOrder: NS_ORDER, nsTip: nsTipText, nsOfMuscle: NS_MUSCLE_TO, names: MNAME, status: visualMapping.status, modelBytes: window.MyoBodyBytes,
      onNSPick: id => nsSelect(id ? (NSX.mode === 'systems' ? (Object.keys(NS_SYS).find(f => NS_SYS[f] === id) || 'overview') : id) : 'overview'),
      onNSHover: id => nsHoverRegion(id), onRender: () => nsMarks(), onView: v => { NSX.view = v; nsCtlButtons(); },
      onLost: () => { NSX.glState = 'failed'; gl.destroy(); NSX.gl = null; host.classList.remove('gl'); nsFallback(); nsMarks(); }});
    await gl.ready;
    if (NSX.fx) { NSX.fx.destroy(); NSX.fx = null; }
    NSX.gl = gl; NSX.glState = 'ready'; host.classList.remove('loading'); host.classList.add('gl');
    host.setAttribute('role', 'group'); host.setAttribute('aria-label', '3D nervous system. Left and right arrows turn it, up and down arrows step through regions, Enter selects, Escape returns to the overview.');
    gl.setView(NSX.view, 0); gl.frameNS(nsBodyRegion()); nsMarks();
  } catch (e) { NSX.glState = 'failed'; host.classList.remove('loading'); nsFallback(); }
}
function nsMarks(){
  const box = $('nsMarks'), stage = $('nsStage'); if (!box || !stage) return;
  const C = NSX.ctx; if (!C) return;
  const a = NSX.gl ? NSX.gl.anchors() : null, W = stage.clientWidth, H = stage.clientHeight, cv = NSX.gl ? NSX.gl.canvas : null;
  const off = cv ? {x: cv.getBoundingClientRect().left - stage.getBoundingClientRect().left, y: cv.getBoundingClientRect().top - stage.getBoundingClientRect().top} : {x: 0, y: 0};
  const reg = nsBodyRegion(), showAll = NSX.layer === 'cns';
  if (box.childElementCount !== NS_ORDER.length) {
    box.replaceChildren(); NS_ORDER.forEach(id => { const b = el('button', 'ns-mark ns-' + NS_SIDE[id]); b.type = 'button'; b.tabIndex = -1; b.dataset.id = id;
      b.append(el('i', 'ns-dot'), el('span', 'ns-lead'), el('span', 'ns-pill')); b.onclick = () => nsSelect(NSX.mode === 'systems' ? (Object.keys(NS_SYS).find(f => NS_SYS[f] === id) || 'overview') : id);
      b.onpointerenter = () => { if (NSX.gl) NSX.gl.set({nsHover: id}); nsHoverRegion(id); }; b.onpointerleave = () => { if (NSX.gl) NSX.gl.set({nsHover: null}); nsHoverRegion(null); };
      box.appendChild(b); });
  }
  [...box.children].forEach(b => {
    const id = b.dataset.id, v = C.sc[id], p = a && a[id] ? {x: a[id].x + off.x, y: a[id].y + off.y, ok: a[id].front} : NS_FALLBACK[id] && NSX.view === 'front' ? {x: NS_FALLBACK[id][0] / 100 * W, y: NS_FALLBACK[id][1] / 100 * H, ok: true} : {ok: false};
    const inside = p.ok && p.x > 0 && p.x < W && p.y > 0 && p.y < H;
    b.hidden = !inside || !showAll && id !== reg; if (b.hidden) return;
    b.style.transform = `translate(${Math.round(p.x)}px,${Math.round(p.y)}px)`;
    b.style.setProperty('--c', nsCol(v));
    b.classList.toggle('on', reg === id); b.classList.toggle('dim', !!reg && reg !== id); b.classList.toggle('hov', NSX.hover === id);
    const pill = b.lastChild, txt = v == null ? '—' : Math.round(v) + '%';
    if (pill.dataset.t !== txt) { pill.dataset.t = txt; pill.replaceChildren(el('span', null, NS_NAME[id]), el('b', null, txt)); }
  });
  if (typeof deskMarks === 'function' && document.body.classList.contains('desk-on')) deskMarks();
}
function nsCtlButtons(){
  document.querySelectorAll('#nsView button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === NSX.view)));
  document.querySelectorAll('#nsLayer button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.layer === NSX.layer)));
}
document.querySelectorAll('#nsView button').forEach(b => b.addEventListener('click', () => { NSX.view = b.dataset.view; if (NSX.gl) NSX.gl.setView(NSX.view); nsCtlButtons(); requestAnimationFrame(nsMarks); }));
document.querySelectorAll('#nsLayer button').forEach(b => b.addEventListener('click', () => { NSX.layer = b.dataset.layer; if (NSX.gl) NSX.gl.set({layers: BX_LAYERS[NSX.layer]}); nsCtlButtons(); nsMarks();
  $('nsHint').textContent = NSX.layer === 'cns' ? 'Drag to turn · hover a region to preview' : NSX.layer === 'muscles' ? 'Muscles coloured by readiness · tap one to open its region' : 'Skin only · switch to CNS to pick regions on the figure'; }));
document.querySelectorAll('#nsMode button').forEach(b => b.addEventListener('click', () => { if (b.dataset.mode === NSX.mode) return; NSX.mode = b.dataset.mode; nsModeButtons(); nsSelect('overview'); }));
if ('ResizeObserver' in window && $('nsStage')) { let rt; new ResizeObserver(() => { nsMarks(); clearTimeout(rt); rt = setTimeout(() => { requestAnimationFrame(() => requestAnimationFrame(nsMarks)); }, 120); }).observe($('nsStage')); }

// ---------- render ----------
// the explorer shows on Today, and on the desktop's Recovery, Training and CNS pages
const nsHere = () => { const v = S.view || 'overview'; return v === 'overview' || document.body.classList.contains('desk-on') && (v === 'training' || v === 'cns'); };
function renderNS(changed){
  if (!NS_INIT) return;
  const sec = $('nsDash'); if (!sec || !nsHere()) return;
  const C = NSX.ctx = nsCtx(), key = [C.d, NSX.sel, NSX.mode, S.logs.workouts.length, SHEETS.work.length, DEMO.on, WD.length].join('|');
  nsMount();
  if (NSX.gl) NSX.gl.set(nsGLState(C));
  // chips
  const chips = $('nsChips'), ids = ['overview'].concat(NSX.mode === 'systems' ? CNSF.map(x => x[0]) : NS_ORDER);
  chips.setAttribute('aria-label', NSX.mode === 'systems' ? 'Systems' : 'Regions'); chips.replaceChildren();
  ids.forEach(id => {
    const v = id === 'overview' ? null : NSX.mode === 'systems' ? (C.B ? C.B.s[id] : null) : C.sc[id], b = el('button', 'ns-chip'); b.type = 'button'; b.dataset.id = id;
    b.setAttribute('aria-pressed', String(NSX.sel === id));
    if (id !== 'overview') { const dt = el('i'); dt.style.background = nsCol(v); b.appendChild(dt); }
    b.append(el('span', null, id === 'overview' ? 'Overview' : NSX.mode === 'systems' ? NS_SYSNAME[id] : NS_NAME[id]));
    if (id !== 'overview') b.setAttribute('aria-label', (NSX.mode === 'systems' ? NS_SYSNAME[id] : NS_LONG[id]) + ', ' + (v == null ? 'no data' : Math.round(v) + '%, ' + nsStatus(v).toLowerCase()));
    b.onclick = () => nsSelect(id);
    chips.appendChild(b);
  });
  $('nsSub').textContent = NSX.mode === 'systems' && NSX.sel !== 'overview' ? NS_SYSNAME[NSX.sel] + ': one of the five parts of CNS readiness, shown on the body part it reads from.' : NS_SUB[NSX.sel];
  nsModeButtons(); nsCtlButtons(); nsMarks();
  if (document.body.classList.contains('desk-on')) return;   // the desktop pages draw their own cards
  if (key === NSX.lastKey && !changed) return;
  NSX.lastKey = key;
  // bento
  const bento = $('nsBento'), out = [];
  if (NSX.sel !== 'overview') {
    const hd = el('div', 'ns-rhead ns-w'), back = el('button', 'pill ns-back', '← Overview'); back.type = 'button'; back.onclick = () => nsSelect('overview');
    hd.append(back, el('h3', null, NSX.mode === 'systems' ? NS_SYSNAME[NSX.sel] : NS_LONG[NSX.sel])); out.push(hd);
  }
  const spec = NSX.mode === 'systems' && NSX.sel !== 'overview' ? [['hero', 'l']].concat(NS_SYSSPEC[NSX.sel].map(([k, s]) => [k, s === 's2' ? 't' : s])).concat([['rec', 'w']]) : NS_SPEC[NSX.sel];
  const id = NSX.mode === 'systems' && NSX.sel !== 'overview' ? (NS_SYS[NSX.sel] === 'brain' ? 'brain' : NS_SYS[NSX.sel]) : NSX.sel;
  spec.forEach(([k, size]) => { try { out.push(NS_CARDS[k](C, size, id)); } catch (e) { console.warn('Myo card', k, e); const c = nsCard(size, k, null); nsEmpty(c, 'This card couldn’t be drawn.'); out.push(c); } });
  const swap = () => { bento.replaceChildren(...out); bento.dataset.sel = NSX.sel; };
  if (changed && !REDUCE && bento.childElementCount) { bento.classList.add('ns-out'); setTimeout(() => { swap(); bento.classList.remove('ns-out'); bento.classList.add('ns-in'); requestAnimationFrame(() => requestAnimationFrame(() => bento.classList.remove('ns-in'))); }, 140); }
  else swap();
}
NS_INIT = true;
renderNS();
window.addEventListener('load', () => { if (NSX.glState === 'idle' && nsHere()) nsMount(); });
