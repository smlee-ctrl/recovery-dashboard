// ---------- Coach's memory ----------
// What Myo knows about you: your goals, the rules you've set for its coaching, facts you've asked it to keep,
// your notes, and the training and recovery it reads. Rules and facts live in data/users/<uid>/memory and go
// to the coach with every question. Every number here is counted from real records and names its source;
// a card with nothing to show is left out rather than filled in.
const MEM = {rules: [], facts: [], loaded: false, msg: '', msgErr: false, play: true, cloud: null, ro: null, tipT: null};
const MEM_MAX = 20, MEM_LEN = 200;
const MEM_KIND = {workout: ['Workouts', DKC.g], note: ['Notes', DKC.a], plan: ['Plans', DKC.b], self: ['About you', DKC.v]};
const memReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const memClean = a => (Array.isArray(a) ? a : []).filter(x => x && typeof x.text === 'string' && x.text.trim()).slice(0, MEM_MAX)
  .map(x => ({id: String(x.id || Math.random().toString(36).slice(2)), text: x.text.trim().slice(0, MEM_LEN), at: x.at || null}));

function memLoad(){
  if (!S.memRef) return;
  S.memRef.get().then(d => { if (d.exists) { const x = d.data(); MEM.rules = memClean(x.rules); MEM.facts = memClean(x.facts); } })
    .catch(() => {}).finally(() => { MEM.loaded = true; memRefresh(); });
}
function memSave(){
  if (DEMO.on) { memSay('Sample data is showing, so changes aren’t saved.'); return; }
  if (!S.memRef) {
    if (S.lazy && !S.base) { ensureDb().then(ok => { if (ok && S.memRef) memSave(); else memSay('Sign in to save your coach’s memory.', true); }); return; }
    memSay('Sign in to save your coach’s memory.', true); return;
  }
  S.memRef.set({rules: MEM.rules, facts: MEM.facts, updated: new Date().toISOString()})
    .then(() => memSay('Saved. Myo reads this with every question.'))
    .catch(() => memSay('Couldn’t save. Check your connection and try again.', true));
}
function memSay(t, err){ MEM.msg = t; MEM.msgErr = !!err; const m = $('memMsg'); if (m) { m.textContent = t; m.classList.toggle('err', !!err); } }
// what the coach gets with each question
function memForCoach(){
  const P = plW();
  return {
    goals: (P.goals || []).filter(g => !g.date || g.date >= TODAY).slice(0, 10).map(g => ({name: g.name, date: g.date || null})),
    rules: MEM.rules.map(r => r.text),
    aboutMe: MEM.facts.map(f => f.text)
  };
}

// ---------- the records the page counts ----------
function memSrc(w){
  if (DEMO.on) return 'Sample data';
  if (w.source === 'sheets') return 'Google Sheets';
  if (w.source === 'garmin') return w.device ? 'Garmin ' + w.device.replace(/^garmin\s+/i, '') : 'Garmin device';
  if (w.source === 'apple' || w.src === 'apple') return 'Apple Health';
  if (w.source === 'oura') return 'Oura';
  return 'Myo log';
}
function memData(){
  const seen = new Set(), work = [];
  S.logs.workouts.concat(SHEETS.work, APPLE.workouts || []).forEach(w => {
    if (!w || !w.date || w.date > TODAY) return;
    const k = w.date + '|' + (w.name || w.type || '') + '|' + (w.source || '');
    if (seen.has(k)) return; seen.add(k); work.push(w);
  });
  work.sort((a, b) => a.date < b.date ? -1 : 1);
  const P = plW(), goals = (P.goals || []).filter(g => g && g.name).slice().sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1);
  const plans = [];
  for (let i = 0; i < 14; i++) { const d = addDays(TODAY, i), e = typeof effSession === 'function' ? effSession(d) : null; if (e && e.T && e.T.kind !== 'rest') plans.push({date: d, name: e.name, mins: e.mins}); }
  const notes = NOTES.me ? NOTES.rows.slice() : [];
  const chat = COACH.msgs.filter(m => m.role === 'user' && m.at && !m.pending);
  const recov = []; for (let i = 29; i >= 0; i--) { const d = addDays(TODAY, -i), r = BYDATE[d]; if (r && (r.hrv != null || r.rhr != null)) recov.push({date: d, hrv: r.hrv, rhr: r.rhr, hrv30: r.hrv30, rhr30: r.rhr30}); }
  const garmin = work.filter(w => w.source === 'garmin');
  const device = garmin.length ? memSrc(garmin[garmin.length - 1]) : null;
  const recent = work.filter(w => w.date > addDays(TODAY, -90));
  return {work, recent, goals, plans, notes, chat, recov, garmin: garmin.length > 0, device, rules: MEM.rules, facts: MEM.facts};
}
const memSources = list => [...new Set(list.map(memSrc))].join(' · ');
const memDay = d => pD(d).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', timeZone: 'UTC'});
const memWeekOf = d => { const x = pD(d), w = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - w); return iso(x); };

// ---------- small builders ----------
// sv(tag, attrs) makes an SVG element (defined with the nervous-system dashboard)
function memNum(v, digits){ const b = el('b', 'mem-num'); b.dataset.to = v; b.dataset.dig = digits || 0; b.textContent = MEM.play && !memReduced() ? '0' : (digits ? v.toFixed(digits) : String(v)); return b; }
function memFoot(src, garmin, device){
  const f = hx('footer', 'mem-foot', hx('span', 'mem-src', el('i'), src));
  if (device) f.append(hx('span', 'mem-garmin', device));
  if (garmin) f.append(hx('span', 'mem-derived', 'Derived in part from Garmin device data'));
  return f;
}
function memCard(o){
  const head = hx('header', 'mem-head', hx('h2', 'mem-title', o.title), o.pill ? dkPill(o.pill[0], o.pill[1]) : null);
  const big = o.big == null ? null : hx('div', 'mem-big', memNum(o.big, o.dig), o.unit ? hx('span', 'mem-unit', o.unit) : null, o.bigSub ? hx('span', 'mem-bigsub', o.bigSub) : null);
  const body = hx('div', 'mem-body', ...(o.body || []));
  const c = hx('section', 'mem-card', head, big, body, memFoot(o.src, o.garmin, o.device));
  c.dataset.w = o.w || 1; c.dataset.h = o.h || 1; if (o.cls) c.classList.add(o.cls);
  c.setAttribute('aria-label', o.title);
  return c;
}
// one tooltip per card, kept inside it
function memTip(card, lines, x, y){
  let t = card.querySelector('.mem-tip'); if (!t) { t = el('div', 'mem-tip'); t.setAttribute('role', 'status'); card.append(t); }
  t.replaceChildren(...lines.map(([s, c], i) => { const r = el('div', i === 0 ? 'mem-tipd' : 'mem-tipv'); if (c) { const dot = el('i'); dot.style.background = c; r.append(dot); } r.append(s); return r; }));
  t.hidden = false;
  const W = card.clientWidth, w = t.offsetWidth, h = t.offsetHeight;
  t.style.left = clamp(x - w / 2, 8, Math.max(8, W - w - 8)) + 'px';
  t.style.top = (y - h - 12 < 4 ? y + 16 : y - h - 12) + 'px';
}
function memTipOff(card){ const t = card.querySelector('.mem-tip'); if (t) t.hidden = true; }
const memAt = (card, e) => { const r = card.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const memAtEl = (card, node) => { const r = card.getBoundingClientRect(), b = node.getBoundingClientRect(); return [b.left + b.width / 2 - r.left, b.top - r.top]; };
// a chart mark that shows its tooltip on hover and on keyboard focus
function memMark(node, card, lines, label){
  node.setAttribute('tabindex', '0'); node.setAttribute('role', 'img'); node.setAttribute('aria-label', label);
  node.addEventListener('pointerenter', e => { node.classList.add('on'); memTip(card, lines, ...memAt(card, e)); });
  node.addEventListener('pointermove', e => memTip(card, lines, ...memAt(card, e)));
  node.addEventListener('pointerleave', () => { node.classList.remove('on'); memTipOff(card); });
  node.addEventListener('focus', () => { node.classList.add('on'); memTip(card, lines, ...memAtEl(card, node)); });
  node.addEventListener('blur', () => { node.classList.remove('on'); memTipOff(card); });
}

// ---------- charts ----------
// line chart with a crosshair: series = [{name, color, pts: [{date, v}]}], same dates in each
function memLine(card, series, o){
  const W = 520, H = o.h || 150, pad = {l: 30, r: 10, t: 10, b: 22}, dates = series[0].pts.map(p => p.date);
  const all = series.flatMap(s => s.pts.map(p => p.v)).filter(v => v != null);
  let lo = o.zero ? 0 : Math.min(...all), hi = Math.max(...all); if (o.base != null) { lo = Math.min(lo, o.base); hi = Math.max(hi, o.base); }
  if (hi === lo) { hi += 1; lo = Math.max(0, lo - 1); }
  const X = i => pad.l + (dates.length < 2 ? 0 : i / (dates.length - 1)) * (W - pad.l - pad.r), Y = v => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const s = sv('svg', {viewBox: `0 0 ${W} ${H}`, class: 'mem-svg', preserveAspectRatio: 'none', role: 'img', 'aria-label': o.label});
  [...new Set([lo, (lo + hi) / 2, hi].map(v => o.zero ? Math.round(v) : v))].forEach(v => { s.append(sv('line', {x1: pad.l, x2: W - pad.r, y1: Y(v), y2: Y(v), class: 'mem-gl'})); const t = sv('text', {x: pad.l - 6, y: Y(v) + 3, class: 'mem-axis', 'text-anchor': 'end'}); t.textContent = Math.round(v); s.append(t); });
  [0, Math.floor((dates.length - 1) / 2), dates.length - 1].forEach(i => { const t = sv('text', {x: X(i), y: H - 6, class: 'mem-axis', 'text-anchor': i === 0 ? 'start' : i === dates.length - 1 ? 'end' : 'middle'}); t.textContent = memDay(dates[i]); s.append(t); });
  if (o.base != null) s.append(sv('line', {x1: pad.l, x2: W - pad.r, y1: Y(o.base), y2: Y(o.base), class: 'mem-base'}));
  series.forEach(se => {
    let d = '', pen = false;
    se.pts.forEach((p, i) => { if (p.v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1); pen = true; });
    if (d) s.append(sv('path', {d, class: 'mem-path', stroke: se.color, pathLength: 1}));
  });
  const cross = sv('line', {y1: pad.t, y2: H - pad.b, class: 'mem-cross', visibility: 'hidden'}); s.append(cross);
  const dots = series.map(se => { const c = sv('circle', {r: 4, fill: se.color, class: 'mem-dot', visibility: 'hidden'}); s.append(c); return c; });
  const hit = sv('rect', {x: pad.l, y: 0, width: W - pad.l - pad.r, height: H, fill: 'transparent', class: 'mem-hit'}); s.append(hit);
  const show = i => {
    cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('visibility', 'visible');
    const lines = [[o.dateLabel ? o.dateLabel(dates[i]) : fmtDay(dates[i])]];
    series.forEach((se, k) => { const v = se.pts[i].v; if (v == null) { dots[k].setAttribute('visibility', 'hidden'); lines.push([se.name + ': no data', se.color]); return; }
      dots[k].setAttribute('cx', X(i)); dots[k].setAttribute('cy', Y(v)); dots[k].setAttribute('visibility', 'visible'); lines.push([se.name + ': ' + (o.fmt ? o.fmt(v) : Math.round(v)), se.color]); });
    const box = s.getBoundingClientRect(), cr = card.getBoundingClientRect();
    memTip(card, lines, box.left - cr.left + X(i) / W * box.width, box.top - cr.top + Math.min(...series.map(se => se.pts[i].v == null ? H : Y(se.pts[i].v))) / H * box.height);
  };
  const hide = () => { cross.setAttribute('visibility', 'hidden'); dots.forEach(d => d.setAttribute('visibility', 'hidden')); memTipOff(card); };
  const idx = e => { const b = s.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W; return clamp(Math.round((x - pad.l) / (W - pad.l - pad.r) * (dates.length - 1)), 0, dates.length - 1); };
  hit.addEventListener('pointermove', e => show(idx(e))); hit.addEventListener('pointerleave', hide);
  // keyboard: arrow keys step through the days
  let ki = dates.length - 1; s.setAttribute('tabindex', '0');
  s.addEventListener('focus', () => show(ki)); s.addEventListener('blur', hide);
  s.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); ki = clamp(ki + (e.key === 'ArrowRight' ? 1 : -1), 0, dates.length - 1); show(ki); } });
  return s;
}
// vertical bars: [{label, v, tip}]
function memBars(card, bars, o){
  const W = 260, H = o.h || 120, pad = {t: 8, b: 20}, n = bars.length, gap = 6, bw = (W - gap * (n - 1)) / n, hi = Math.max(1, ...bars.map(b => b.v));
  const s = sv('svg', {viewBox: `0 0 ${W} ${H}`, class: 'mem-svg', preserveAspectRatio: 'none', role: 'group', 'aria-label': o.label});
  bars.forEach((b, i) => {
    const h = b.v / hi * (H - pad.t - pad.b), x = i * (bw + gap), y = H - pad.b - h;
    s.append(sv('rect', {x: x + (bw - Math.min(bw, 24)) / 2, y: pad.t, width: Math.min(bw, 24), height: H - pad.t - pad.b, rx: 4, class: 'mem-track'}));
    const cw = Math.min(bw, 24), cx = x + (bw - cw) / 2, hh = Math.max(h, b.v ? 2 : 0), r = sv('path', {d: chCol(cx, H - pad.b - hh, cw, hh, Math.min(4, hh)), class: 'mem-bar ch-col', fill: o.color, style: `--i:${i}`});
    s.append(r); memMark(r, card, [[b.tip], [b.v + ' ' + (b.v === 1 ? o.unit[0] : o.unit[1]), o.color]], b.tip + ': ' + b.v + ' ' + (b.v === 1 ? o.unit[0] : o.unit[1]));
    if (i === 0 || i === n - 1) { const t = sv('text', {x: i === 0 ? x : x + bw, y: H - 5, class: 'mem-axis', 'text-anchor': i === 0 ? 'start' : 'end'}); t.textContent = b.label; s.append(t); }
  });
  return s;
}
// donut: [{name, v, color}]
function memDonut(card, parts, total, label){
  const R = 52, r = 34, C = 64, s = sv('svg', {viewBox: '0 0 128 128', class: 'mem-donut', role: 'group', 'aria-label': label});
  let a0 = -Math.PI / 2;
  parts.filter(p => p.v > 0).forEach((p, i) => {
    const a1 = a0 + p.v / total * Math.PI * 2 - (parts.length > 1 ? .03 : 0), big = a1 - a0 > Math.PI ? 1 : 0;
    const P = (rad, a) => (C + rad * Math.cos(a)).toFixed(2) + ' ' + (C + rad * Math.sin(a)).toFixed(2);
    const d = p.v >= total ? `M${P(R, 0)}A${R} ${R} 0 1 1 ${P(R, Math.PI)}A${R} ${R} 0 1 1 ${P(R, 0)}M${P(r, 0)}A${r} ${r} 0 1 0 ${P(r, Math.PI)}A${r} ${r} 0 1 0 ${P(r, 0)}Z`
      : `M${P(R, a0)}A${R} ${R} 0 ${big} 1 ${P(R, a1)}L${P(r, a1)}A${r} ${r} 0 ${big} 0 ${P(r, a0)}Z`;
    const path = sv('path', {d, fill: p.color, class: 'mem-slice', 'fill-rule': 'evenodd', style: `--i:${i}`});
    s.append(path); memMark(path, card, [[p.name], [p.v + ' of ' + total + ' · ' + Math.round(p.v / total * 100) + '%', p.color]], p.name + ': ' + p.v + ' of ' + total);
    a0 = a1 + (parts.length > 1 ? .03 : 0);
  });
  return s;
}
// ring that sweeps to its value
function memRing(card, v, color, tip, label){
  const R = 46, L = 2 * Math.PI * R, s = sv('svg', {viewBox: '0 0 112 112', class: 'mem-ring'});
  s.append(sv('circle', {cx: 56, cy: 56, r: R, class: 'mem-ringtrack'}));
  const arc = sv('circle', {cx: 56, cy: 56, r: R, class: 'mem-ringarc', stroke: color, 'stroke-dasharray': L, 'stroke-dashoffset': MEM.play && !memReduced() ? L : L * (1 - v / 100), transform: 'rotate(-90 56 56)'});
  arc.dataset.to = L * (1 - v / 100); s.append(arc);
  memMark(s, card, tip, label);
  return s;
}

// ---------- cards ----------
function memCards(D){
  const out = [], P = plW();
  const total = D.recent.length + D.notes.length + D.plans.length + D.goals.length + D.rules.length + D.facts.length;
  // 1. the memory cloud
  const nodes = memNodes(D);
  if (nodes.length) {
    const cv = el('canvas', 'mem-cloud'); cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', 'Memory map: ' + Object.entries(MEM_KIND).map(([k, [n]]) => nodes.filter(x => x.kind === k).length + ' ' + n.toLowerCase()).join(', ') + '. Hover a dot to read it.');
    const legend = hx('div', 'mem-legend', ...Object.entries(MEM_KIND).map(([k, [n, c]]) => { const cnt = nodes.filter(x => x.kind === k).length; if (!cnt) return null; const i = el('i'); i.style.background = c; return hx('span', null, i, n + ' ' + cnt); }));
    const c = memCard({title: 'Memory map', pill: [matchMedia('(hover: hover)').matches ? 'Hover a dot' : 'Tap a dot', null], big: nodes.length, bigSub: nodes.length === 1 ? 'thing Myo remembers' : 'things Myo remembers', w: 2, h: 2, cls: 'mem-cloudcard',
      body: [hx('div', 'mem-cloudbox', cv, el('div', 'mem-cloudlabel')), legend],
      src: ['Myo log', D.notes.length ? 'Notes' : null, D.goals.length || D.plans.length ? 'Your plan' : null, D.work.some(w => w.source === 'sheets') ? 'Google Sheets' : null].filter(Boolean).join(' · '), garmin: D.garmin && nodes.some(n => n.garmin), device: D.garmin ? D.device : null});
    c.dataset.cloud = '1'; MEM.nodes = nodes; out.push(c);
  }
  // 2. goals
  {
    const up = D.goals.filter(g => !g.date || g.date >= TODAY), next = up.find(g => g.date);
    const days = next ? Math.round((pD(next.date) - pD(TODAY)) / 864e5) : null;
    const body = [];
    if (up.length) {
      const dated = up.filter(g => g.date), end = dated.length ? dated[dated.length - 1].date : null;
      if (end) {
        const span = Math.max(1, (pD(end) - pD(TODAY)) / 864e5), tl = hx('div', 'mem-timeline', hx('span', 'mem-tlnow', 'Today'));
        dated.forEach(g => { const b = el('button', 'mem-tldot'); b.type = 'button'; b.style.left = ((pD(g.date) - pD(TODAY)) / 864e5 / span * 100) + '%'; b._g = g; tl.append(b); });
        body.push(tl);
      }
      body.push(hx('ul', 'mem-list', ...up.slice(0, 4).map(g => hx('li', null, hx('span', null, g.name), g.date ? hx('time', null, memDay(g.date)) : hx('time', null, 'No date')))));
    } else body.push(hx('p', 'mem-empty', 'No goals yet. Myo plans around a goal date when you add one.'));
    const edit = dkBtn('mem-btn', up.length ? 'Edit goals' : 'Add a goal', () => openPage('goals')); body.push(edit);
    const c = memCard({title: 'Goals', pill: next ? [days === 0 ? 'Today' : 'In ' + days + ' day' + (days === 1 ? '' : 's'), days <= 21 ? 'a' : 'g'] : up.length ? ['No date set', null] : null,
      big: up.length, bigSub: up.length === 1 ? 'goal ahead' : 'goals ahead', body, src: DEMO.on ? 'Sample data' : 'Your plan'});
    c.querySelectorAll('.mem-tldot').forEach(b => { const g = b._g, d = Math.round((pD(g.date) - pD(TODAY)) / 864e5); memMark(b, c, [[fmtDay(g.date)], [g.name + ' · in ' + d + ' day' + (d === 1 ? '' : 's'), DKC.p]], g.name + ', ' + fmtDay(g.date)); });
    out.push(c);
  }
  // 3. latest readiness: what Myo starts every answer from
  const lr = latestReadiness();
  if (lr && lr.v != null) {
    const tone = dkTone(lr.v), col = DKC[tone];
    const c = memCard({title: 'Latest readiness', pill: [dkWord(lr.v), tone], big: Math.round(lr.v), unit: '%', bigSub: lr.d && lr.d !== TODAY ? memDay(lr.d) : 'today', body: [], src: dkSource()});
    c.querySelector('.mem-body').append(hx('div', 'mem-ringbox', memRing(c, lr.v, col, [[fmtDay(lr.d || TODAY)], ['Readiness ' + Math.round(lr.v) + '%', col]], 'Readiness ' + Math.round(lr.v) + ' percent on ' + fmtDay(lr.d || TODAY))));
    out.push(c);
  }
  // 4. what Myo knows, by kind
  if (total) {
    const parts = [['Workouts (90 days)', D.recent.length, DKC.g], ['Notes', D.notes.length, DKC.a], ['Planned sessions', D.plans.length, DKC.b], ['Goals', D.goals.length, DKC.p], ['Rules & facts', D.rules.length + D.facts.length, DKC.v]].map(([name, v, color]) => ({name, v, color}));
    const c = memCard({title: 'What Myo knows', pill: ['By kind', null], big: total, bigSub: 'records', body: [], src: memSources(D.recent.length ? D.recent : [{}]) + (D.notes.length ? ' · Notes' : ''), garmin: D.recent.some(w => w.source === 'garmin')});
    c.querySelector('.mem-body').append(hx('div', 'mem-donutbox', memDonut(c, parts, total, 'What Myo knows, by kind'), hx('ul', 'mem-keys', ...parts.filter(p => p.v).map(p => { const i = el('i'); i.style.background = p.color; return hx('li', null, i, hx('span', null, p.name), hx('b', null, String(p.v))); }))));
    out.push(c);
  }
  // 5. baselines Myo compares you against
  const hv = D.recov.filter(r => r.hrv != null);
  if (hv.length >= 3) {
    const base = Math.round(meanOf(hv.map(r => r.hrv))), last = hv[hv.length - 1], rh = D.recov.filter(r => r.rhr != null);
    const c = memCard({title: 'Your baselines', pill: ['Baseline ' + base + ' ms', 'b'], big: base, unit: 'ms', bigSub: 'HRV, 30-day average', body: [], src: dkSource(), w: 2});
    const pts = D.recov.map(r => ({date: r.date, v: r.hrv}));
    c.querySelector('.mem-body').append(memLine(c, [{name: 'HRV', color: DKC.b, pts}], {label: 'Heart rate variability, last 30 days, against a ' + base + ' ms average', base, fmt: v => Math.round(v) + ' ms', h: 120}),
      hx('p', 'mem-note', 'Last reading ' + Math.round(last.hrv) + ' ms on ' + memDay(last.date) + (rh.length >= 3 ? ' · Resting heart rate average ' + Math.round(meanOf(rh.map(r => r.rhr))) + ' bpm' : '') + '. Dashed line is the average.'));
    out.push(c);
  }
  // 6. memory over time: what was added each week
  {
    const weeks = []; for (let i = 11; i >= 0; i--) weeks.push(memWeekOf(addDays(TODAY, -7 * i)));
    const cnt = (list, dateOf) => weeks.map(w => ({date: w, v: list.filter(x => { const d = dateOf(x); return d && memWeekOf(d) === w; }).length}));
    const wk = cnt(D.work, w => w.date), talk = cnt(D.notes.map(n => n.created_at.slice(0, 10)).concat(D.chat.map(m => m.at.slice(0, 10))), d => d);
    const any = wk.some(p => p.v) || talk.some(p => p.v);
    if (any) {
      const last7 = D.work.filter(w => w.date > addDays(TODAY, -7)).length + D.notes.filter(n => n.created_at.slice(0, 10) > addDays(TODAY, -7)).length + D.chat.filter(m => m.at.slice(0, 10) > addDays(TODAY, -7)).length;
      const c = memCard({title: 'Memory over time', pill: ['Last 12 weeks', null], big: last7, bigSub: 'added this week', body: [], w: 2,
        src: [D.work.length ? memSources(D.work.filter(w => w.date >= weeks[0])) : null, D.notes.length ? 'Notes' : null, D.chat.length ? 'Coach chat' : null].filter(Boolean).join(' · ') || 'Myo log', garmin: D.work.some(w => w.source === 'garmin' && w.date >= weeks[0])});
      c.querySelector('.mem-body').append(memLine(c, [{name: 'Workouts', color: DKC.g, pts: wk}, {name: 'Notes & questions', color: DKC.a, pts: talk}],
        {label: 'Workouts and notes or questions added per week, last 12 weeks', zero: true, dateLabel: d => 'Week of ' + memDay(d), h: 130}));
      out.push(c);
    }
  }
  // 7. training memory: sessions per week
  {
    const weeks = []; for (let i = 7; i >= 0; i--) weeks.push(memWeekOf(addDays(TODAY, -7 * i)));
    const bars = weeks.map(w => ({label: memDay(w), tip: 'Week of ' + memDay(w), v: D.work.filter(x => memWeekOf(x.date) === w).length}));
    if (bars.some(b => b.v)) {
      const m30 = D.work.filter(w => w.date > addDays(TODAY, -30)), inWin = D.work.filter(w => w.date >= weeks[0]);
      const c = memCard({title: 'Training memory', pill: ['8 weeks', 'g'], big: m30.length, bigSub: 'sessions in 30 days', body: [], src: memSources(inWin), garmin: inWin.some(w => w.source === 'garmin')});
      c.querySelector('.mem-body').append(memBars(c, bars, {label: 'Sessions logged per week, last 8 weeks', color: DKC.g, unit: ['session', 'sessions']}));
      out.push(c);
    }
  }
  // 8. coaching rules (editable)
  out.push(memEditCard('rules', 'Coaching rules', 'Myo follows these in every reply, as long as they’re safe.', 'e.g. No running the day after heavy squats', ['Used in every reply', 'g']));
  // 9. about me (editable)
  out.push(memEditCard('facts', 'What Myo knows about me', 'Things to keep in mind: injuries, schedule, preferences. Treated as what you told it, not as measurements.', 'e.g. Left knee is sore on deep squats', ['You told Myo', 'v']));
  // 10. notes (the same notes as Today)
  if (SB_CFG) out.push(memNotesCard(D));
  return {cards: out, total, D};
}
function memEditCard(key, title, lede, ph, pill){
  const list = MEM[key], ul = hx('ul', 'mem-list mem-edit');
  list.forEach(item => {
    const del = dkBtn('mem-del', null, () => { MEM[key] = MEM[key].filter(x => x.id !== item.id); memSave(); memRefresh(true); }, 'Remove: ' + item.text.slice(0, 60));
    del.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    ul.append(hx('li', null, hx('span', null, item.text), item.at ? hx('time', null, memDay(item.at.slice(0, 10))) : null, del));
  });
  const inp = el('input', 'mem-input'); inp.type = 'text'; inp.maxLength = MEM_LEN; inp.placeholder = ph; inp.setAttribute('aria-label', 'Add to ' + title.toLowerCase());
  const add = el('button', 'mem-btn primary', 'Add'); add.type = 'submit';
  const form = hx('form', 'mem-form', inp, add);
  form.onsubmit = e => {
    e.preventDefault(); const t = inp.value.trim().slice(0, MEM_LEN);
    if (!t) { memSay('Write something first.', true); inp.focus(); return; }
    if (MEM[key].length >= MEM_MAX) { memSay('That list is full (' + MEM_MAX + '). Remove one first.', true); return; }
    MEM[key] = MEM[key].concat({id: Math.random().toString(36).slice(2), text: t, at: new Date().toISOString()});
    memSave(); memRefresh(true, key);
  };
  form.dataset.key = key;
  const body = [hx('p', 'mem-lede', lede), list.length ? ul : hx('p', 'mem-empty', 'Nothing here yet.'), form];
  return memCard({title, pill, big: list.length, bigSub: list.length === 1 ? (key === 'rules' ? 'rule' : 'fact') : (key === 'rules' ? 'rules' : 'facts'), body, w: 2, src: DEMO.on ? 'Sample data · not saved' : S.memRef ? 'You · saved to your account' : 'You · sign in to save', cls: 'mem-editcard'});
}
function memNotesCard(D){
  const signed = !!NOTES.me, ul = hx('ul', 'mem-list mem-edit');
  D.notes.forEach(n => {
    const del = dkBtn('mem-del', null, async () => { await notesDelete(n.id, del); memRefresh(true); }, 'Delete note: ' + n.body.slice(0, 40));
    del.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    ul.append(hx('li', null, hx('span', null, n.body), hx('time', null, memDay(n.created_at.slice(0, 10))), del));
  });
  const body = [];
  if (!signed) body.push(hx('p', 'mem-empty', 'Sign in to keep notes with your account.'), dkBtn('mem-btn', 'Sign in', () => sbSignIn()));
  else {
    body.push(D.notes.length ? ul : hx('p', 'mem-empty', 'No notes yet.'));
    if (NOTES.count != null && NOTES.count >= NOTE_LIMIT) body.push(hx('p', 'mem-lede', 'All ' + NOTE_LIMIT + ' free notes are used. Delete one to add another.'));
    else {
      const inp = el('input', 'mem-input'); inp.type = 'text'; inp.maxLength = 500; inp.placeholder = 'Write a note'; inp.setAttribute('aria-label', 'New note');
      const add = el('button', 'mem-btn primary', 'Add'); add.type = 'submit';
      const form = hx('form', 'mem-form', inp, add); form.dataset.key = 'notes';
      form.onsubmit = async e => {
        e.preventDefault(); const t = inp.value.trim(); if (!t) { memSay('Write something first.', true); inp.focus(); return; }
        const c = sbClient(); if (!c) return; add.disabled = true;
        try {
          if (await notesCount(c, NOTES.me.id) >= NOTE_LIMIT) { notesLimit(); return; }
          const {error} = await c.from('notes').insert({body: t});
          if (error) { if (error.hint === 'free_plan_limit' || /limit reached/i.test(error.message)) notesLimit(); else memSay('Couldn’t save the note: ' + error.message, true); return; }
          await notesLoad(); memSay('Note saved.'); memRefresh(true, 'notes');
        } catch (err) { memSay('Couldn’t save the note. Try again.', true); } finally { add.disabled = false; }
      };
      body.push(form);
    }
  }
  return memCard({title: 'Notes', pill: signed && NOTES.count != null ? [Math.min(NOTES.count, NOTE_LIMIT) + ' of ' + NOTE_LIMIT + ' used', NOTES.count >= NOTE_LIMIT ? 'a' : null] : ['Free plan · ' + NOTE_LIMIT, null],
    big: signed ? D.notes.length : null, bigSub: D.notes.length === 1 ? 'note' : 'notes', body, src: 'Notes · saved to your account', cls: 'mem-editcard'});
}

// ---------- the 3D cloud ----------
function memNodes(D){
  const n = [];
  D.recent.slice(-60).forEach(w => n.push({kind: 'workout', date: w.date, label: (w.name || w.type || 'Workout') + (w.minutes ? ' · ' + w.minutes + ' min' : ''), src: memSrc(w), garmin: w.source === 'garmin'}));
  D.notes.forEach(x => n.push({kind: 'note', date: x.created_at.slice(0, 10), label: x.body.length > 60 ? x.body.slice(0, 58) + '…' : x.body, src: 'Notes'}));
  D.goals.forEach(g => n.push({kind: 'plan', date: g.date || null, label: 'Goal: ' + g.name, src: 'Your plan'}));
  D.plans.forEach(p => n.push({kind: 'plan', date: p.date, label: p.name + ' · ' + p.mins + ' min', src: 'Your plan'}));
  D.rules.forEach(r => n.push({kind: 'self', date: r.at ? r.at.slice(0, 10) : null, label: 'Rule: ' + r.text.slice(0, 60), src: 'You'}));
  D.facts.forEach(f => n.push({kind: 'self', date: f.at ? f.at.slice(0, 10) : null, label: f.text.slice(0, 60), src: 'You'}));
  // each kind gathers round its own direction on a sphere, so the colours read as groups
  const dirs = {workout: [1, .2, .3], note: [-.8, .5, .4], plan: [-.2, -.7, -.6], self: [.3, .9, -.5]};
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  n.forEach(p => {
    const d = dirs[p.kind], L = Math.hypot(...d), j = 1.5;
    let x = d[0] / L + (rnd() - .5) * j * 2, y = d[1] / L + (rnd() - .5) * j * 2, z = d[2] / L + (rnd() - .5) * j * 2;
    const m = Math.hypot(x, y, z) || 1, rad = .55 + rnd() * .45; p.x = x / m * rad; p.y = y / m * rad; p.z = z / m * rad; p.links = [];
  });
  // links: the two nearest of the same kind, and anything from the same day
  n.forEach((p, i) => {
    const same = n.map((q, k) => ({k, d: k === i || q.kind !== p.kind ? Infinity : (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2})).sort((a, b) => a.d - b.d).slice(0, 2).filter(o => o.d < Infinity);
    same.forEach(o => { if (!p.links.includes(o.k)) { p.links.push(o.k); n[o.k].links.push(i); } });
    if (p.date) n.forEach((q, k) => { if (k > i && q.date === p.date && q.kind !== p.kind && !p.links.includes(k)) { p.links.push(k); q.links.push(i); } });
  });
  return n;
}
function memCloud(card){
  const cv = card.querySelector('canvas'), box = card.querySelector('.mem-cloudbox'), lab = card.querySelector('.mem-cloudlabel'), N = MEM.nodes || [];
  if (MEM.cloud) MEM.cloud.stop();
  const ctx = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, ang = 0, tilt = -.35, speed = .12, target = .12, hover = -1, raf = 0, last = 0, alive = true, born = performance.now();
  const reduced = memReduced(), proj = new Array(N.length);
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = box.clientWidth; H = box.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; };
  const rgba = (hex, a) => { const v = parseInt(hex.slice(1), 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})`; };
  const draw = t => {
    if (!alive || !cv.isConnected) { stop(); return; }
    const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    speed += (target - speed) * Math.min(1, dt * 4); if (!reduced) ang += speed * dt;
    const grow = reduced || !MEM.playCloud ? 1 : Math.min(1, (t - born) / 900), ease = 1 - Math.pow(1 - grow, 3);
    const R = Math.min(W, H) * .42 * ease, cx = W / 2, cy = H / 2, ca = Math.cos(ang), sa = Math.sin(ang), ct = Math.cos(tilt), st = Math.sin(tilt);
    N.forEach((p, i) => { const x = p.x * ca + p.z * sa, z0 = -p.x * sa + p.z * ca, y = p.y * ct - z0 * st, z = p.y * st + z0 * ct, s = 2.4 / (2.4 + z); proj[i] = {x: cx + x * R * s, y: cy + y * R * s, z, s}; });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const hl = hover >= 0 ? new Set([hover, ...N[hover].links]) : null;
    ctx.lineWidth = 1;
    N.forEach((p, i) => p.links.forEach(k => { if (k < i) return; const a = proj[i], b = proj[k], on = hl && (i === hover || k === hover);
      ctx.strokeStyle = on ? rgba(MEM_KIND[p.kind][1], .85) : `rgba(244,244,237,${hl ? .05 : .13 * (1.2 - (a.z + b.z) / 4)})`; ctx.lineWidth = on ? 1.4 : 1;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }));
    const order = N.map((_, i) => i).sort((a, b) => proj[b].z - proj[a].z);
    order.forEach(i => { const q = proj[i], c = MEM_KIND[N[i].kind][1], on = i === hover, dim = hl && !hl.has(i);
      const r = (on ? 6 : 3.2) * q.s * (.6 + .4 * ease), a = dim ? .18 : clamp(.95 - q.z * .35, .35, 1);
      if (on) { ctx.fillStyle = rgba(c, .22); ctx.beginPath(); ctx.arc(q.x, q.y, r * 2.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = rgba(c, a); ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fill(); });
    if (hover >= 0) { const q = proj[hover], lw = lab.offsetWidth / 2 + 6, below = q.y - lab.offsetHeight - 16 < 0;
      lab.style.transform = `translate(${Math.round(clamp(q.x, lw, Math.max(lw, W - lw)))}px,${Math.round(below ? q.y + 16 : q.y - 14)}px) translate(-50%,${below ? '0' : '-100%'})`; }
    raf = requestAnimationFrame(draw);
  };
  const pick = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = 14 * 14;
    proj.forEach((q, i) => { if (!q) return; const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd && (best < 0 || q.z < proj[best].z + .3)) { bd = d; best = i; } }); return best; };
  const setHover = i => {
    hover = i; target = i >= 0 ? .015 : .12; cv.style.cursor = i >= 0 ? 'pointer' : 'default';
    if (i < 0) { lab.hidden = true; return; }
    const p = N[i]; lab.hidden = false; lab.replaceChildren(hx('b', null, MEM_KIND[p.kind][0].replace(/s$/, '')), hx('span', null, p.label), hx('small', null, (p.date ? memDay(p.date) + ' · ' : '') + p.src));
    lab.style.setProperty('--c', MEM_KIND[p.kind][1]);
  };
  cv.addEventListener('pointermove', e => { const i = pick(e); if (i !== hover) setHover(i); });
  cv.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') setHover(-1); });
  // touch: a tap shows a dot's label until the next tap
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setHover(pick(e)); });
  // keyboard: the canvas is focusable, arrows step through the dots
  cv.tabIndex = 0; let ki = -1;
  cv.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) || !N.length) return; e.preventDefault(); ki = (ki + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : N.length - 1)) % N.length; setHover(ki); });
  cv.addEventListener('blur', () => setHover(-1));
  const ro = new ResizeObserver(size); ro.observe(box); size();
  const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && alive) { last = 0; raf = requestAnimationFrame(draw); } };
  document.addEventListener('visibilitychange', vis);
  function stop(){ alive = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', vis); }
  lab.hidden = true; raf = requestAnimationFrame(draw);
  MEM.cloud = {stop};
}

// ---------- layout: a 4-column grid with no gaps ----------
// Places cards first-fit, then widens a card into any empty cells left at the end of its row.
function memPack(grid){
  const cols = innerWidth < 700 ? 1 : innerWidth < 1100 && !deskOn() ? 2 : 4, cards = [...grid.children];
  grid.style.setProperty('--cols', cols);
  if (cols === 1) { cards.forEach(c => { c.style.gridColumn = ''; c.style.gridRow = ''; }); return; }
  const occ = [], at = (r, c) => occ[r] && occ[r][c], put = (r, c, card) => { (occ[r] = occ[r] || [])[c] = card; };
  const place = [];
  cards.forEach(card => {
    const w = Math.min(cols, +card.dataset.w || 1), h = cols < 4 ? 1 : +card.dataset.h || 1;
    for (let r = 0; ; r++) { let ok = false;
      for (let c = 0; c + w <= cols; c++) { let free = true; for (let y = r; y < r + h && free; y++) for (let x = c; x < c + w; x++) if (at(y, x)) { free = false; break; }
        if (free) { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) put(y, x, card); place.push({card, r, c, w, h}); ok = true; break; } }
      if (ok) break; }
  });
  // fill holes: a card grows right into empty cells beside it, or down into empty cells under it
  place.forEach(p => {
    const rowsFree = x => { for (let y = p.r; y < p.r + p.h; y++) if (at(y, x)) return false; return true; };
    while (p.c + p.w < cols && rowsFree(p.c + p.w)) { for (let y = p.r; y < p.r + p.h; y++) put(y, p.c + p.w, p.card); p.w++; }
  });
  const rows = occ.length;
  place.forEach(p => {
    const colsFree = y => { if (y >= rows) return false; for (let x = p.c; x < p.c + p.w; x++) if (at(y, x)) return false; return true; };
    while (colsFree(p.r + p.h)) { for (let x = p.c; x < p.c + p.w; x++) put(p.r + p.h, x, p.card); p.h++; }
    p.card.style.gridColumn = (p.c + 1) + ' / span ' + p.w; p.card.style.gridRow = (p.r + 1) + ' / span ' + p.h;
  });
}

// ---------- motion ----------
function memIntro(root){
  const cards = [...root.querySelectorAll('.mem-card')], play = MEM.play && !memReduced();
  cards.forEach((c, i) => { c.style.setProperty('--d', (i * 50) + 'ms'); c.classList.toggle('mem-in', play); });
  if (!play) return;
  // numbers count up from zero
  const nums = [...root.querySelectorAll('.mem-num')], t0 = performance.now() + 120, dur = 800;
  const tick = t => { const k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
    nums.forEach(n => { const to = +n.dataset.to, dig = +n.dataset.dig; n.textContent = dig ? (to * e).toFixed(dig) : String(Math.round(to * e)); });
    if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  // rings sweep, after their card has faded in
  requestAnimationFrame(() => requestAnimationFrame(() => root.querySelectorAll('.mem-ringarc').forEach(a => a.setAttribute('stroke-dashoffset', a.dataset.to))));
}
// lift and tilt toward the cursor, with a light that follows it
function memTilt(root){
  if (memReduced() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  root.querySelectorAll('.mem-card').forEach(c => {
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      c.style.setProperty('--rx', ((.5 - y) * 5).toFixed(2) + 'deg'); c.style.setProperty('--ry', ((x - .5) * 5).toFixed(2) + 'deg'); c.classList.add('mem-hov'); });
    c.addEventListener('pointerleave', () => { c.classList.remove('mem-hov'); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
}

// ---------- render ----------
function memHeadline(R){
  const D = R.D, up = D.goals.filter(g => g.date && g.date >= TODAY), next = up[0];
  const days = next ? Math.round((pD(next.date) - pD(TODAY)) / 864e5) : null;
  let a, b;
  if (!R.total) { a = 'Myo doesn’t know much about you yet.'; b = 'Add a goal or a rule to start.'; }
  else {
    a = 'Myo remembers ' + R.total + (R.total === 1 ? ' thing' : ' things') + ' about you.';
    b = next ? next.name + ' is ' + (days === 0 ? 'today.' : days + (days === 1 ? ' day' : ' days') + ' out.')
      : D.rules.length ? D.rules.length + (D.rules.length === 1 ? ' rule shapes' : ' rules shape') + ' every reply.'
      : 'Add a rule to shape its advice.';
  }
  const facts = [D.recent.length + (D.recent.length === 1 ? ' workout' : ' workouts') + ' in 90 days', D.notes.length + (D.notes.length === 1 ? ' note' : ' notes'), D.rules.length + D.facts.length + ' rules and facts'];
  return hx('header', 'mem-hero',
    hx('p', 'mem-date', new Date().toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'}) + (DEMO.on ? ' · Sample data' : '')),
    hx('h1', 'mem-h1', a + ' ', hx('em', null, b)),
    hx('p', 'mem-facts', ...facts.flatMap((f, i) => i ? [hx('span', 'mem-slash', '/'), f] : [f])));
}
function memRender(box){
  if (!box) return;
  if (MEM.cloud) { MEM.cloud.stop(); MEM.cloud = null; }
  if (SB_CFG && NOTES.count == null && !MEM.notesAsked) { MEM.notesAsked = true; notesLoad().then(() => memRefresh()).catch(() => {}); }
  const R = memCards(memData()), grid = hx('div', 'mem-grid', ...R.cards), msg = el('p', 'msgline mem-msg', MEM.msg); msg.id = 'memMsg'; msg.setAttribute('aria-live', 'polite'); if (MEM.msgErr) msg.classList.add('err');
  box.replaceChildren(memHeadline(R), grid, msg);
  memPack(grid);
  memIntro(box); memTilt(box);
  const cc = grid.querySelector('[data-cloud]'); MEM.playCloud = MEM.play; if (cc) memCloud(cc);
  MEM.play = false;
}
// redraw in place without the entrance (after an edit); keep focus in the form that was used
function memRefresh(quiet, focusKey){
  const box = memBox(); if (!box || !box.isConnected || S.view !== 'memory') return;
  MEM.play = !quiet && MEM.play;
  memRender(box);
  if (focusKey) { const f = box.querySelector(`form[data-key="${focusKey}"] input`); if (f) f.focus({preventScroll: true}); }
}
function memBox(){ return deskOn() ? document.querySelector('#desk .dk-memory') : $('memPage'); }
// the desktop page: one full-width column
function dkMemory(L, R){
  dkLeft(L);
  deskToolbar('Coach’s memory', 'What Myo knows about you');
  const old = R.querySelector('.dk-memory');
  // don't redraw under someone typing: a data refresh can wait for the next visit or edit
  if (old && !MEM.play && old.contains(document.activeElement) && document.activeElement.matches('input')) return;
  const box = el('div', 'dk-memory mem-page'); R.replaceChildren(box);
  memRender(box);
}
addEventListener('resize', () => { const g = document.querySelector('.mem-page .mem-grid'); if (g && S.view === 'memory') memPack(g); });
