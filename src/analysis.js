// ═══════════ In-depth analysis under the recovery panel (Meridian fitness file, nodes 46:30 … 48:83) ═══════════
// Inserted by build.sh inside app.js's closure (at the @@ANALYSIS@@ marker). rpDetail (src/redesign.js) asks azSections
// for the reading selected in the ring carousel:
//   Readiness → What's driving it · Last 7 days
//   Sleep     → Details · Sleep stages · Last 7 nights
//   HRV       → Details · Last 7 days
//   Stress    → Details (resting heart rate) · Overnight heart rate (only when samples exist) · Last 7 days
// Every value is the user's own data. "Usual" is their 30-day average up to the day before, never a population range.
// "What's driving it" compares each input with that usual; it shows differences, not invented points.

const AZ_DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const AZ_DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const azClamp = v => Math.max(-1, Math.min(1, v));
const azUsual = (d, f) => rxAvg(dkWindow(30, addDays(d, -1)).map(f));
const azNight = x => { const q = nightData(x); return q ? q : null; };
const azHm = m => Math.round(m) < 60 ? Math.round(m) + 'm' : hm(m).replace(/ 00m$/, 'h');   // "56m", not "0h 56m"
const azTime = ts => new Date(ts).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'});

// where a value came from, and when it was imported ("Oura, 27 Dec 06:21")
function azSync(kind){
  if (DEMO.on) return 'Sample data';
  const nm = {whoop: 'WHOOP', apple: 'Apple Health', oura: 'Oura', garmin: 'Garmin', log: 'Your log'}[kind] || 'Your data';
  const im = IMPORT[kind];
  if (!im || !im.at) return kind === 'whoop' && BUILTIN.rows.length ? 'WHOOP export' : nm;
  const t = new Date(im.at);
  return nm + ', ' + t.toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}) + ' ' + azTime(t);
}
const azRowKind = r => r && r.src === 'oura' ? 'oura' : 'whoop';

// a value with a status dot in the reading's tone
function azVal(text, tone){
  const v = hx('span', 'rp-cur', hx('b', null, text));
  if (tone && tone !== 'none') { const dot = hx('i', 'rp-dot'); dot.style.background = RP_TONE[tone]; dot.setAttribute('aria-hidden', 'true'); v.append(dot); }
  return v;
}
function azRows(rows){
  return rows.map(([k, v]) => hx('div', 'rp-dr', hx('span', 'rp-dk', k), typeof v === 'string' ? hx('span', 'rp-dv', v) : v));
}

/* ---- Sleep stages: one bar split by stage, then a two-column legend ---- */
const AZ_STAGES = [['deep', 'Deep', 'var(--primary-ink)'], ['light', 'Light', 'var(--primary)'], ['rem', 'REM', 'var(--slate)'], ['awake', 'Awake', 'var(--destructive)']];
function azStages(n){
  const parts = AZ_STAGES.map(([k, name, c]) => [k, name, c, n && n[k] != null ? n[k] : null]).filter(p => p[3] != null && p[3] > 0);
  if (!n || parts.length < 3) return [hx('p', 'rp-p', 'Stages need a wearable that records them, such as WHOOP, Oura or an Apple Watch.')];
  const total = parts.reduce((s, p) => s + p[3], 0);
  const bar = hx('div', 'az-stagebar'); bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', 'Sleep stages: ' + parts.map(p => p[1] + ' ' + azHm(p[3])).join(', '));
  parts.forEach(p => { const s = hx('i'); s.style.flexGrow = String(p[3] / total); s.style.background = p[2]; bar.append(s); });
  const legend = hx('ul', 'az-legend', ...AZ_STAGES.map(([k, name, c]) => {
    const v = n[k];
    const dot = hx('i', 'rp-dot'); dot.style.background = c; dot.setAttribute('aria-hidden', 'true');
    return hx('li', null, dot, hx('span', 'az-lk', name), hx('b', null, v == null ? '—' : azHm(v)));
  }));
  return [bar, legend];
}

/* ---- Last 7 days / nights: bars from a zero baseline, the selected day lit in the reading's tone ---- */
function azBars(d, f, fmt, tone, what){
  const ds = dkWindow(7, d), vals = ds.map(f), have = vals.filter(v => v != null);
  if (!have.length) return [hx('p', 'rp-p', 'No ' + what + ' recorded in the last 7 days.')];
  const max = Math.max(...have) || 1, lit = RP_TONE[tone] === 'var(--fg-3)' ? 'var(--fg-2)' : RP_TONE[tone];
  const plot = hx('div', 'az-bars'); plot.setAttribute('aria-hidden', 'true');
  ds.forEach((x, i) => {
    const v = vals[i], on = i === ds.length - 1;
    const bar = hx('i', 'az-bar' + (on ? ' on' : '') + (v == null ? ' none' : ''));
    bar.style.height = v == null ? '10%' : Math.max(8, v / max * 100).toFixed(1) + '%';
    if (on && v != null) bar.style.background = lit;
    const col = hx('span', 'az-col', on ? hx('b', 'az-top', v == null ? 'No data' : fmt(v)) : null, bar);
    plot.append(hx('span', 'az-slot', col, hx('span', 'az-dow' + (on ? ' on' : ''), AZ_DOW[pD(x).getUTCDay()])));
  });
  // the same numbers as text for screen readers
  const list = hx('ul', 'sr-only', ...ds.map((x, i) => hx('li', null, AZ_DAY[pD(x).getUTCDay()] + ' ' + dkShort(x) + ': ' + (vals[i] == null ? 'no data' : fmt(vals[i])))));
  return [plot, list];
}

/* ---- What's driving it: each input against the user's own 30-day usual ---- */
function azDrivers(d){
  const r = BYDATE[d], n = nightData(d), prev = addDays(d, -1), out = [];
  const uS = azUsual(d, x => { const q = azNight(x); return q ? q.asleep : null; });
  if (n && uS != null) {
    const df = n.asleep - uS, same = Math.abs(df) < 10;
    out.push({k: 'Sleep', sub: azHm(n.asleep) + ', ' + (same ? 'about your usual' : azHm(Math.abs(df)) + (df < 0 ? ' short' : ' more than usual')), val: same ? 'Usual' : (df < 0 ? '−' : '+') + azHm(Math.abs(df)), s: azClamp(df / 90)});
  }
  // body clock: shown only when last night's bedtime moved at least 20 minutes from the usual one
  const uB = azUsual(d, x => { const q = azNight(x); return q && q.bed != null ? q.bed : null; });
  if (n && n.bed != null && uB != null) {
    const sh = Math.round((n.bed - uB) * 60);
    if (Math.abs(sh) >= 20) out.push({k: 'Body clock', sub: 'Bedtime ' + azHm(Math.abs(sh)) + (sh > 0 ? ' later' : ' earlier') + ' than usual', val: (sh > 0 ? '+' : '−') + azHm(Math.abs(sh)), s: -Math.min(1, Math.abs(sh) / 120)});
  }
  const uR = azUsual(d, x => BYDATE[x] && BYDATE[x].rhr != null ? BYDATE[x].rhr : null);
  if (r && r.rhr != null && uR != null) {
    const df = Math.round(r.rhr - uR);
    out.push({k: 'Resting HR', sub: Math.round(r.rhr) + ' bpm, ' + (df === 0 ? 'your usual' : Math.abs(df) + (df > 0 ? ' above' : ' below') + ' usual'), val: df === 0 ? 'Usual' : (df > 0 ? '+' : '−') + Math.abs(df) + ' bpm', s: azClamp(-df / 6)});
  }
  if (r && r.hrv != null && r.hrv30) {
    const p = Math.round((r.hrv / r.hrv30 - 1) * 100);
    out.push({k: 'HRV', sub: Math.round(r.hrv) + ' ms, ' + (Math.abs(p) < 5 ? 'steady' : Math.abs(p) + '% ' + (p > 0 ? 'above' : 'below') + ' usual'), val: Math.abs(p) < 5 ? 'Steady' : (p > 0 ? '+' : '−') + Math.abs(p) + '%', s: azClamp(p / 20)});
  }
  const y = BYDATE[prev] && BYDATE[prev].strain != null ? +BYDATE[prev].strain : null;
  const uL = azUsual(prev, x => BYDATE[x] && BYDATE[x].strain != null ? +BYDATE[x].strain : null);
  if (y != null && uL) {
    const word = y < uL * .8 ? 'Light' : y > uL * 1.2 ? 'Hard' : 'Usual';
    out.push({k: 'Training load', sub: word + ' day yesterday, strain ' + y.toFixed(1), val: (y - uL >= 0 ? '+' : '−') + Math.abs(y - uL).toFixed(1), s: azClamp((uL - y) / (uL * .5))});
  }
  return out;
}
function azDriverRows(d){
  const rows = azDrivers(d);
  if (!rows.length) return [hx('p', 'rp-p', 'Not enough history yet. This compares each input with your own 30-day usual, so it fills in after a few days of data.')];
  const head = hx('div', 'az-dhead', hx('span', null, 'Input'), hx('span', null, 'Against your 30-day usual'));
  const items = rows.map(x => {
    const tone = x.s >= .05 ? 'good' : x.s > -.05 ? 'none' : x.s > -.35 ? 'warn' : 'low';
    const bar = hx('span', 'az-dbar' + (x.s < 0 ? ' neg' : ''), hx('i'));
    bar.style.setProperty('--w', (Math.abs(x.s) * 50).toFixed(1) + '%');
    bar.style.setProperty('--c', tone === 'none' ? 'var(--fg-3)' : RP_TONE[tone]);
    bar.setAttribute('aria-hidden', 'true');
    return hx('li', 'az-drv', hx('div', 'az-dtop', hx('div', null, hx('b', null, x.k), hx('span', null, x.sub)), hx('span', 'az-dval', x.val)), bar);
  });
  return [head, hx('ul', 'az-dlist', ...items)];
}

/* ---- Overnight heart rate: samples kept by the Apple Health import (src/app.js); hidden when there are none ---- */
function azOvernight(n){
  const h = n && n.hr;
  if (!h || !h.v || h.v.filter(v => v != null).length < 12) return null;
  const pts = h.v.map((v, i) => v == null ? null : [i, v]).filter(Boolean);
  const vs = pts.map(p => p[1]), lo = Math.min(...vs), hi = Math.max(...vs), mean = Math.round(vs.reduce((a, b) => a + b, 0) / vs.length);
  const W = 320, H = 96, pad = 6, N = Math.max(1, h.v.length - 1), span = Math.max(4, hi - lo);
  const X = i => pad + i / N * (W - 2 * pad), Y = v => pad + (1 - (v - (lo - span * .15)) / (span * 1.3)) * (H - 2 * pad);
  let path = '', pen = false, prevI = -2;
  pts.forEach(([i, v]) => { path += (pen && i - prevI <= 3 ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; prevI = i; });
  const minP = pts.find(p => p[1] === lo), minAt = azTime(h.t0 + minP[0] * h.step * 60000);
  const plot = hx('div', 'az-hr');
  plot.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + path + '" fill="none" stroke="var(--destructive)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
  const dot = hx('i', 'az-hrdot'); dot.style.left = (X(minP[0]) / W * 100).toFixed(2) + '%'; dot.style.top = (Y(lo) / H * 100).toFixed(2) + '%';
  const tag = hx('span', 'az-hrtag', hx('b', null, lo + ' bpm'), ' at ' + minAt); tag.style.left = Math.min(78, Math.max(22, X(minP[0]) / W * 100)).toFixed(2) + '%';
  plot.append(dot, tag);
  plot.setAttribute('role', 'img');
  plot.setAttribute('aria-label', 'Overnight heart rate from ' + azTime(h.t0) + ' to ' + azTime(h.t0 + N * h.step * 60000) + '. Lowest ' + lo + ' bpm at ' + minAt + ', average ' + mean + ', highest ' + hi + '.');
  return [plot,
    hx('div', 'rp-axis', hx('span', null, azTime(h.t0)), hx('span', null, azTime(h.t0 + N * h.step * 60000))),
    hx('div', 'az-hrsum', hx('span', null, 'Average ', hx('b', null, mean + ' bpm')), hx('span', null, 'Highest ', hx('b', null, hi + ' bpm')))];
}

/* ---- the sections for each reading ---- */
function azSections(d, it){
  const r = BYDATE[d], n = nightData(d);
  const sec = (title, body) => hx('section', 'rp-sec', hx('h3', 'rp-sh', title), hx('div', 'rp-box', ...body));
  const tn = v => v == null ? 'none' : v;
  if (it.id === 'ready') {
    return [
      sec('What’s driving it', azDriverRows(d)),
      sec('Last 7 days', azBars(d, rxRec, v => Math.round(v) + '%', it.tone, 'readiness scores'))
    ];
  }
  if (it.id === 'sleep') {
    const uS = azUsual(d, x => { const q = azNight(x); return q ? q.asleep : null; });
    const uD = azUsual(d, x => { const q = azNight(x); return q && q.deep != null ? q.deep : null; });
    const dr = n && n.deep != null && uD ? n.deep / uD : null;
    const deepTone = dr == null ? 'none' : dr >= .9 ? 'good' : dr >= .75 ? 'warn' : 'low';
    return [
      sec('Details', azRows([
        ['Last night', n ? azVal(azHm(n.asleep), tn(it.tone)) : 'No data'],
        ['Usual (30 days)', uS == null ? '—' : azHm(uS)],
        ['Deep sleep', n && n.deep != null ? azVal(azHm(n.deep) + (dr == null ? '' : dr > 1.1 ? ', above usual' : dr >= .9 ? ', usual' : dr >= .75 ? ', a little low' : ', low'), deepTone) : '—'],
        ['Last import', n ? azSync(n.kind) : '—']
      ])),
      sec('Sleep stages', azStages(n)),
      sec('Last 7 nights', azBars(d, x => { const q = azNight(x); return q ? q.asleep : null; }, v => azHm(v), it.tone, 'sleep'))
    ];
  }
  if (it.id === 'hrv') {
    const uR = azUsual(d, x => BYDATE[x] && BYDATE[x].rhr != null ? BYDATE[x].rhr : null);
    const rd = r && r.rhr != null && uR != null ? Math.round(r.rhr - uR) : null;
    return [
      sec('Details', azRows([
        ['This morning', r && r.hrv != null ? azVal(Math.round(r.hrv) + ' ms', tn(it.tone)) : 'No data'],
        ['Usual (30 days)', r && r.hrv30 ? Math.round(r.hrv30) + ' ms' : '—'],
        ['Resting HR', r && r.rhr != null ? azVal(Math.round(r.rhr) + ' bpm' + (rd == null ? '' : rd <= 1 ? ', usual' : ', ' + rd + ' above usual'), rd == null ? 'none' : rd <= 1 ? 'good' : rd <= 4 ? 'warn' : 'low') : '—'],
        ['Last import', r ? azSync(azRowKind(r)) : '—']
      ])),
      sec('Last 7 days', azBars(d, x => BYDATE[x] && BYDATE[x].hrv != null ? BYDATE[x].hrv : null, v => Math.round(v) + ' ms', it.tone, 'HRV'))
    ];
  }
  if (it.id === 'stress') {
    const uR = azUsual(d, x => BYDATE[x] && BYDATE[x].rhr != null ? BYDATE[x].rhr : null);
    const rd = r && r.rhr != null && uR != null ? Math.round(r.rhr - uR) : null;
    const rTone = rd == null ? 'none' : rd <= 1 ? 'good' : rd <= 4 ? 'warn' : 'low';
    const hp = r && r.hrv != null && r.hrv30 ? Math.round((r.hrv / r.hrv30 - 1) * 100) : null;
    const over = azOvernight(n);
    return [
      sec('Details', azRows([
        ['Resting HR', r && r.rhr != null ? azVal(Math.round(r.rhr) + ' bpm', rTone) : 'No data'],
        ['Usual (30 days)', uR == null ? '—' : Math.round(uR) + ' bpm'],
        ['HRV', r && r.hrv != null ? azVal(Math.round(r.hrv) + ' ms' + (hp == null ? '' : Math.abs(hp) < 5 ? ', steady' : hp > 0 ? ', above usual' : ', below usual'), hp == null ? 'none' : hp >= -5 ? 'good' : hp >= -15 ? 'warn' : 'low') : '—'],
        ['Last import', r ? azSync(azRowKind(r)) : '—']
      ])),
      over ? sec('Overnight heart rate', over) : null,
      sec('Last 7 days', azBars(d, x => BYDATE[x] && BYDATE[x].rhr != null ? BYDATE[x].rhr : null, v => Math.round(v) + ' bpm', rTone, 'resting heart rate'))
    ].filter(Boolean);
  }
  return null;
}
