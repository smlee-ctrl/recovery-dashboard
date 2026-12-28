// ---------- phone screens: Recovery & Readiness (Overview · Physical · Nervous system · History), Training, Mindset ----------
VIEWS.physical = ['Physical', '']; VIEWS.mind = ['Mindset & Performance', '']; VIEWS.perf = ['Performance Readiness', ''];
VIEW_BACK.perf = 'overview';
const RR_VIEWS = {overview: 1, physical: 1, cns: 1, trends: 1};   // the four tabs inside Recovery & Readiness
// Built from the "Mobile / … · Glass" Figma frames. Reads the same numbers the desktop pages use;
// anything missing shows "—" with a short hint, never a made-up value.
const MB = {range: 30, cns: 'front', legacy: false, home: null, region: null};
const MB_VIEWS = {overview: 1, physical: 1, cns: 1, trends: 1, training: 1, mind: 1, perf: 1};
const MBC = {g: '#5F7553', a: '#e0962f', r: '#e0604a', b: '#5b6be0', v: '#8a55e6', n: 'rgba(132,132,124,0.3)'};
const mbTone = v => v == null ? null : v >= 67 ? 'g' : v >= 34 ? 'a' : 'r';
const mbOn = () => !(typeof deskOn === 'function' && deskOn()) && !!MB_VIEWS[S.view || 'overview'] && !MB.legacy;
const mbIco = (name, cls) => { const i = el('span', 'mb-ico ' + (cls || '')); i.style.setProperty('--src', 'url("assets/mobile/' + name + '.svg")'); i.setAttribute('aria-hidden', 'true'); return i; };
const mbImg = (name, w, h) => { const i = el('img', 'mb-svg'); i.src = 'assets/mobile/' + name + '.svg'; i.alt = ''; i.width = w; i.height = h || w; return i; };
function mbPill(text, tone){ const p = hx('span', 'mb-pill t-' + (tone || 'n'), el('i'), text); return p; }
function mbCard(cls, ...kids){ return hx('section', 'mb-card ' + (cls || ''), ...kids); }
function mbHint(text){ return hx('p', 'mb-hint', text); }
function mbRing(v, num, label, tone, size, numPx){
  const color = MBC[tone] || 'rgba(132,132,124,0.68)';
  const w = dotGauge(v == null ? 0 : clamp(v, 0, 100) / 100, num, '', label, color, {size, num: numPx});
  w.classList.add('mb-ring'); w.style.color = color; return w;
}
function mbBar(frac, tone, cls){
  const b = hx('div', 'mb-bar ' + (cls || ''), el('i'));
  b.firstChild.style.width = (frac == null ? 0 : clamp(frac, 0, 1) * 100) + '%';
  if (tone && MBC[tone]) b.firstChild.style.background = MBC[tone];
  return b;
}
function mbTile(label, value, delta, tone){
  const v = hx('div', 'mb-tval', hx('b', null, value)); if (delta) v.append(hx('span', 't-' + (tone || 'g'), delta));
  return hx('div', 'mb-tile', hx('span', null, label), v);
}
function mbTap(node, label, go){
  node.classList.add('mb-tap'); node.tabIndex = 0; node.setAttribute('role', 'button'); node.setAttribute('aria-label', label);
  node.onclick = go; node.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  return node;
}
const mbSigned = (v, unit, dp) => v == null || !isFinite(v) ? null : (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(dp ? v : Math.round(v)).toFixed(dp || 0) + (unit || '');

// header: big serif title, date pill with the account initial; the CNS page gets a back arrow
function mbHead(title, back){
  const d = S.sel, has = !!BYDATE[d];
  const date = pD(d).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC'});
  const me = (typeof COACH_ME !== 'undefined' && COACH_ME.name && COACH_ME.name !== 'You') ? COACH_ME.name : '';
  const av = hx('span', 'mb-av', (me.trim()[0] || '·').toUpperCase());
  const pill = hx('button', 'mb-date', hx('i', has ? 'on' : null), hx('span', null, date));
  pill.type = 'button'; pill.setAttribute('aria-label', date + '. Pick another day'); pill.setAttribute('aria-expanded', String(document.body.classList.contains('mb-days')));
  pill.onclick = () => { const on = document.body.classList.toggle('mb-days'); pill.setAttribute('aria-expanded', String(on)); };
  const you = hx('button', 'mb-avbtn', av); you.type = 'button'; you.setAttribute('aria-label', 'You: account and settings'); you.onclick = () => setView('you');
  const h = hx('header', 'mb-head');
  if (back) { const b = hx('button', 'mb-back'); b.type = 'button'; b.setAttribute('aria-label', 'Back to Recovery'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; b.onclick = () => setView('overview'); h.append(b); }
  h.append(hx('h1', 'mb-title', title), hx('div', 'mb-dategrp', pill, you));
  return h;
}

// the Recovery & Readiness tabs
function rrTabs(){
  const seg = hx('div', 'mb-seg rr-tabs', ...[['overview', 'Overview'], ['physical', 'Physical'], ['trends', 'History']].map(([v, t]) => {
    const b = hx('button', null, t); b.type = 'button'; b.setAttribute('aria-pressed', String((S.view || 'overview') === v)); b.onclick = () => setView(v); return b; }));
  seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Recovery & Readiness sections'); return seg;
}
// acute : chronic strain, shared by Overview and Training
function mbLoad(d){
  const sum = k => dkWindow(7, addDays(d, -k)).map(x => BYDATE[x] && BYDATE[x].strain).filter(v => v != null);
  const wk = sum(0), wkSum = wk.length ? wk.reduce((s, x) => s + x, 0) : null;
  const ch = [7, 14, 21].map(k => sum(k)).filter(x => x.length >= 4).map(x => x.reduce((s, y) => s + y, 0) / x.length * 7), chronic = ch.length ? meanOf(ch.concat(wkSum != null ? [wkSum] : [])) : null;
  const acwr = wkSum != null && chronic ? wkSum / chronic : null;
  return {wkSum, chronic, acwr, word: acwr == null ? '' : acwr > 1.3 ? 'High' : acwr < 0.8 ? 'Low' : 'Optimal'};
}
// Myo's recommendation for the day, from the same signals the rest of the page shows
function mbAdvice(d){
  const r = BYDATE[d], pl = dayPlan(d), why = [];
  if (!r || r.recovery == null) return {text: 'Import WHOOP or Apple Health and Myo will suggest how hard to train each day.', why};
  if (r.hrv != null && r.hrv30) { const x = 100 * (r.hrv / r.hrv30 - 1); if (Math.abs(x) >= 5) why.push('HRV ' + (x > 0 ? Math.round(x) + '% above' : Math.round(-x) + '% below') + ' your 30-day average'); }
  if (r.rhr != null && r.rhr30 != null && Math.abs(r.rhr - r.rhr30) >= 3) why.push('resting heart rate ' + Math.abs(Math.round(r.rhr - r.rhr30)) + ' bpm ' + (r.rhr > r.rhr30 ? 'over' : 'under') + ' normal');
  const n = nightData(d); if (n && r.need && n.asleep < r.need * .9) why.push('short on sleep (' + hm(n.asleep) + ')');
  const L = mbLoad(d); if (L.acwr != null && L.word !== 'Optimal') why.push(L.word.toLowerCase() + ' training load lately');
  return {text: PLAN_ADVICE[pl] || 'Train as planned and see how the warm-up feels.', why};
}
// ---------- Recovery ----------
function mbRecovery(){
  const d = S.sel, r = BYDATE[d], C = NSX.ctx || nsCtx(), B = C.B;
  const rec = r && r.recovery != null ? r.recovery : null, tone = mbTone(rec);
  const hrvD = r && r.hrv != null && r.hrv30 ? 100 * (r.hrv / r.hrv30 - 1) : null, rhrD = r && r.rhr != null && r.rhr30 != null ? r.rhr - r.rhr30 : null;
  const scale = hx('div', 'mb-grad', el('i')); scale.firstChild.style.width = (rec == null ? 0 : rec) + '%';
  const hero = mbCard('mb-hero',
    mbRing(rec, rec == null ? '—' : Math.round(rec) + '%', rec == null ? 'No data' : 'Readiness', tone, 122, 22),
    hx('div', 'mb-hcol', hx('h2', 'mb-h', 'Overall Recovery'),
      rec == null ? mbHint('Import WHOOP or Apple Health to see readiness.') : mbPill(dkWord(rec), tone),
      scale,
      hx('div', 'mb-tiles', mbTile('HRV', r && r.hrv != null ? r.hrv + ' ms' : '—', mbSigned(hrvD, '%'), hrvD != null && hrvD < 0 ? 'r' : 'g'),
        mbTile('RHR', r && r.rhr != null ? r.rhr + ' bpm' : '—', mbSigned(rhrD), rhrD != null && rhrD > 0 ? 'r' : 'g'))));
  // nervous system preview
  const rows = [['brain', 'Brain'], ['cervical', 'Cervical'], ['lumbar', 'Lumbar & sacral']].map(([id, name]) => { const v = C.sc[id], t = mbTone(v);
    return hx('div', 'mb-nsrow', hx('div', 'mb-nstop', hx('span', null, name), hx('b', 't-' + (t || 'n'), dkPct(v))), mbBar(v == null ? 0 : v / 100, t)); });
  const well = hx('div', 'mb-well', (() => { const i = el('img'); i.src = 'assets/mobile/nerves-front.png'; i.alt = ''; i.width = 66; i.height = 136; return i; })());
  const explore = hx('button', 'mb-link', 'View in 3D ↑'); explore.type = 'button'; explore.onclick = () => setView('cns');
  const ns = mbCard('mb-nsprev', well, hx('div', 'mb-nscol', hx('div', 'mb-nshead', hx('h2', 'mb-h', 'Nervous system'), explore), ...rows,
    C.sc.overview == null ? mbHint('Needs that morning’s HRV, resting heart rate and sleep.') : null));
  // four small ring cards
  const n = nightData(d), ss = dkSleepScore(d), st = stressOf(d), sv = st ? st.value / 3 * 100 : null, cns = C.sc.overview, foc = B ? B.s.focus : null;
  const small = (title, v, tone, big, sub, go) => { const c = mbCard('mb-small', mbRing(v, v == null ? '—' : String(Math.round(v)), '', tone, 56, 17),
    hx('div', 'mb-scol', hx('span', 'mb-slab', title), hx('b', 'mb-sbig', big), hx('span', 'mb-ssub', sub))); return go ? mbTap(c, title + ': open', go) : c; };
  const grid = hx('div', 'mb-grid2',
    small('Sleep', ss, ss == null ? null : ss >= 85 ? 'b' : ss >= 70 ? 'g' : 'a', n ? hm(n.asleep) : '—', n ? (n.deep != null ? 'Deep ' + hm(n.deep) : n.src || '') : 'No sleep recorded', () => setView('detail', 'sleep')),
    small('CNS', cns, mbTone(cns), cns == null ? '—' : dkWord(cns), B ? 'Auto ' + dkN(B.s.auto) + ' · Motor ' + dkN(B.s.motor) : 'Needs HRV and sleep', () => setView('cns')),
    small('Clarity', foc, foc == null ? null : foc >= 67 ? 'v' : 'a', foc == null ? '—' : foc >= 67 ? 'Clear' : foc >= 34 ? 'Steady' : 'Foggy', foc == null ? 'Needs that night’s sleep' : 'Focus & drive', () => setView('detail', 'clarity')),
    small('Stress', sv, sv == null ? null : 'v', sv == null ? '—' : stressWord(sv), st ? stressWhy(st).replace(/\.$/, '') : 'Needs HRV and resting HR'));
  // muscle strip
  const rd = C.ready, GM = [['Quads', ['quads', 'glutes']], ['Chest', ['chest', 'shoulders', 'triceps']], ['Posterior', ['hamstrings', 'glutes', 'calves']], ['Back', ['lowerback']]];
  const strip = mbCard('mb-strip', hx('h2', 'mb-h sm', 'Muscle & Lift Recovery'),
    rd ? hx('div', 'mb-mus', ...GM.map(([name, ms]) => { const v = dkGroupOf(rd, ms), t = mbTone(v);
      return hx('div', 'mb-m', hx('div', 'mb-mtop', hx('span', null, name), hx('b', 't-' + (t || 'n'), dkPct(v))), mbBar(v == null ? 0 : v / 100, t)); }))
      : mbHint('Needs your training from the week before. Log a lift or import WHOOP.'));
  if (S.view === 'physical') return mbPhysical(strip);
  // Overview: readiness first, then the mind-and-body card, Myo's take and four key readings
  const L = mbLoad(d), rdm = rd ? meanOf(Object.values(rd).filter(v => v != null)) : null, fat = rdm == null ? null : 100 - rdm;
  const adv = mbAdvice(d), act = hx('button', 'mb-link', 'Open today’s session →'); act.type = 'button'; act.onclick = () => setView('training');
  const take = mbCard('mb-take', hx('div', 'mb-takehead', hx('span', 'mb-tag', 'Myo’s take'), act), hx('p', 'mb-taketext', adv.text),
    adv.why.length ? hx('p', 'mb-hint', 'Based on ' + adv.why.join(', ') + '.') : null);
  const quad = hx('div', 'mb-grid2',
    small('Sleep', ss, ss == null ? null : ss >= 85 ? 'b' : ss >= 70 ? 'g' : 'a', n ? hm(n.asleep) : '—', n ? (n.deep != null ? 'Deep ' + hm(n.deep) : n.src || '') : 'No sleep recorded', () => setView('physical')),
    small('CNS', cns, mbTone(cns), cns == null ? '—' : dkWord(cns), B ? 'Auto ' + dkN(B.s.auto) + ' · Motor ' + dkN(B.s.motor) : 'Needs HRV and sleep', () => setView('cns')),
    small('Training load', L.acwr == null ? null : clamp(L.acwr / 1.6 * 100, 0, 100), L.acwr == null ? null : L.word === 'Optimal' ? 'g' : L.word === 'High' ? 'r' : 'b', L.acwr == null ? '—' : L.acwr.toFixed(2), L.acwr == null ? 'Needs two weeks of strain' : L.word + ' · 7d / 28d', () => setView('training')),
    small('Fatigue', fat, fat == null ? null : fat < 34 ? 'g' : fat < 60 ? 'a' : 'r', fat == null ? '—' : fat < 34 ? 'Low' : fat < 60 ? 'Moderate' : 'High', fat == null ? 'Needs your recent training' : 'Estimate from training', () => setView('physical')));
  // the anatomical CNS explorer leads the tab: full width, no card around it (the 3D body lives on the Nervous system tab)
  const body3d = hx('div', 'mb-cnsx'); cnsxMount(body3d);
  well.remove();
  return [mbHead('Recovery'), rrTabs(), typeof suNudge === 'function' ? suNudge() : null, rpPanel(d), typeof actsCard === 'function' ? actsCard() : null, body3d, asStats(d, 'phone', {noKpis: true}), typeof mdPerfCard === 'function' ? mdPerfCard() : null, ns, mbNSCards()].filter(Boolean);
}
// ---------- Physical ----------
function mbSpark(title, vals, fmt, tone, note){
  const have = vals.filter(v => v != null), last = [...vals].reverse().find(v => v != null);
  const W = 140, H = 36, mn = Math.min(...have), mx = Math.max(...have), sp = mx - mn || 1;
  const pts = vals.map((v, i) => v == null ? null : [i / Math.max(1, vals.length - 1) * W, H - 3 - (v - mn) / sp * (H - 6)]).filter(Boolean);
  const box = el('div', 'mb-spark');
  if (pts.length >= 2) box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${MBC[tone]}" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
  return mbCard('mb-stat', hx('div', 'mb-stlab', (() => { const i = el('i'); i.style.background = MBC[tone]; return i; })(), title), hx('b', 'mb-stval', last == null ? '—' : fmt(last)), box, hx('span', 'mb-stsub', have.length ? note : 'No readings in the last 7 days'));
}
function mbPhysical(strip){
  const d = S.sel, ds = dkWindow(7), r = BYDATE[d];
  const sl = ds.map(x => { const n = nightData(x); return n ? n.asleep : null; }), hv = ds.map(x => BYDATE[x] ? BYDATE[x].hrv : null), rh = ds.map(x => BYDATE[x] ? BYDATE[x].rhr : null);
  const avg = a => { const h = a.filter(v => v != null); return h.length ? meanOf(h) : null; };
  const sleep = mbSpark('Sleep · 7 days', sl, v => hm(v), 'b', avg(sl) == null ? '' : 'Average ' + hm(avg(sl)) + (r && r.need ? ' · need ' + hm(r.need) : ''));
  sleep.classList.add('mb-wide');
  const hrv = mbSpark('HRV', hv, v => v + ' ms', 'g', r && r.hrv30 ? '30-day avg ' + Math.round(r.hrv30) + ' ms' : 'Measured overnight');
  const rhr = mbSpark('Resting HR', rh, v => v + ' bpm', 'a', r && r.rhr30 != null ? '30-day avg ' + Math.round(r.rhr30) + ' bpm' : 'Measured overnight');
  const rows = ds.slice().reverse().map(x => { const info = typeof dayInfo === 'function' ? dayInfo(x) : null, ws = workOn(x), st = BYDATE[x] && BYDATE[x].strain;
    const name = ws.length ? (ws[0].name || ws[0].type || 'Workout') + (ws.length > 1 ? ' +' + (ws.length - 1) : '') : info && info.kind !== 'rest' ? info.name : info ? 'Rest day' : '—';
    return hx('div', 'mb-hrow', hx('span', 'mb-hdate', pD(x).toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', timeZone: 'UTC'})), hx('span', 'mb-hname', name),
      hx('b', st == null ? 't-n' : st >= 14 ? 't-r' : st >= 10 ? 't-a' : 't-g', st == null ? '—' : st.toFixed(1))); });
  const hist = mbCard('mb-hist', hx('div', 'mb-chead', hx('h2', 'mb-h sm', 'Training history'), hx('span', 'mb-hint', 'Strain')), ...rows);
  return [mbHead('Recovery'), rrTabs(), mbStrainHero(d), sleep, hx('div', 'mb-grid2', hrv, rhr), strip, hist];
}

// ---------- Training ----------
function mbStrainHero(d, e){
  const r = BYDATE[d];
  if (e === undefined) e = typeof effSession === 'function' ? effSession(d) : null;
  const prior = priorOf(d, x => BYDATE[x] && BYDATE[x].strain != null ? BYDATE[x].strain : null);
  const lo = prior.length >= 5 ? pctl(prior, .25) : null, hi = prior.length >= 5 ? pctl(prior, .75) : null, sT = r && r.strain != null ? r.strain : null;
  const onT = sT == null || lo == null ? null : sT > hi ? ['Above your usual', 'r'] : sT < lo ? ['Below your usual', 'b'] : ['On target', 'a'];
  const a = typeof appleDay === 'function' ? appleDay(d) : null, kcal = a && a.activeKcal != null ? a.activeKcal : null;
  const target = !e ? '—' : e.T.kind === 'rest' ? 'Rest day' : e.T.kind === 'strength' ? 'Lift · ' + e.mins + 'm' : 'Zone ' + (e.zone || 2) + ' · ' + e.mins + 'm';
  const hero = mbCard('mb-hero',
    mbRing(sT == null ? null : sT / 21 * 100, sT == null ? '—' : Math.round(sT / 21 * 100) + '%', sT == null ? 'No data' : 'Strain', 'a', 122, 22),
    hx('div', 'mb-hcol', hx('h2', 'mb-hserif', 'Daily Strain' + (sT == null ? '' : ' · ' + sT.toFixed(1))),
      onT ? mbPill(onT[0], onT[1]) : mbHint(sT == null ? 'No strain recorded for this day.' : 'Needs five days of strain to set your usual.'),
      hx('div', 'mb-tiles', mbTile('Target', target), mbTile('Active', kcal == null ? '—' : Math.round(kcal).toLocaleString() + ' kcal'))));
  return hero;
}
function mbTraining(){
  const d = S.sel, r = BYDATE[d], e = typeof effSession === 'function' ? effSession(d) : null, zs = typeof zonesFor === 'function' ? zonesFor((maxHrOf() || {}).v) : null;
  const hero = mbStrainHero(d, e);
  // today's session
  let sess;
  if (!e || e.T.kind === 'rest') {
    const btn = hx('button', 'mb-light', !e ? 'Plan your week' : 'Open the week'); btn.type = 'button'; btn.onclick = () => { MB.legacy = true; renderAll(); window.scrollTo({top: 0}); };
    sess = mbCard('mb-sess', hx('div', 'mb-shead', hx('div', 'mb-sicon t-b', mbImg('icon-run', 16)), hx('div', 'mb-stext', hx('b', null, !e ? 'No session planned' : 'Rest day'), hx('span', null, !e ? 'Set up your week to get a session for each day.' : 'A 20 minute walk is plenty.'))), btn);
  } else {
    const str = e.T.kind === 'strength', base = e.T && ST[e.base] ? ST[e.base].mins : null;
    const pill = e.ad && base && base !== e.mins ? mbPill(base + ' → ' + e.mins + 'm', 'a') : null;
    const segs = str ? (e.T.ex || []).slice(0, 4).map(k => ({n: exName(k), min: 1, c: MBC.a})) : blocksFor(e).map(b => ({n: b.min + 'm Z' + b.z + ' ' + b.n.toLowerCase(), min: b.min, c: b.z >= 4 ? MBC.r : b.z === 3 ? MBC.a : b.z === 2 ? MBC.g : MBC.b, main: b.z >= 2}));
    const bar = hx('div', 'mb-segs', ...segs.map(s => { const i = el('i'); i.style.flex = s.min + ' 1 0'; i.style.background = s.c; return i; }));
    const show = segs.length > 3 ? [segs[0], segs[Math.floor(segs.length / 2)], segs[segs.length - 1]] : segs;
    const labs = hx('div', 'mb-seglabs', ...show.map(s => hx('span', s.main ? 'on' : null, s.n)));
    const start = hx('button', 'mb-light', mbImg('icon-play', 12), 'Start session'); start.type = 'button'; start.onclick = () => openSess(d);
    sess = mbCard('mb-sess', hx('div', 'mb-shead', hx('div', 'mb-sicon', mbImg(str ? 'icon-dumbbell' : 'icon-run', 16)),
      hx('div', 'mb-stext', hx('b', null, e.name + ' · ' + e.mins + ' min'), hx('span', null, e.ad ? (e.ad.title || 'Adapted for today’s readiness') : str ? (e.T.ex || []).length + ' exercises' : (PLAN_ADVICE[dayPlan(d)] || 'As planned'))), pill),
      hx('div', 'mb-segwrap', bar, labs), d >= TODAY ? start : null);
  }
  // four stat cards
  const sum = k => dkWindow(7, addDays(d, -k)).map(x => BYDATE[x] && BYDATE[x].strain).filter(v => v != null);
  const wk = sum(0), wkSum = wk.length ? wk.reduce((s, x) => s + x, 0) : null;
  const ch = [7, 14, 21].map(k => sum(k)).filter(x => x.length >= 4).map(x => x.reduce((s, y) => s + y, 0) / x.length * 7), chronic = ch.length ? meanOf(ch.concat(wkSum != null ? [wkSum] : [])) : null;
  const acwr = wkSum != null && chronic ? wkSum / chronic : null, acW = acwr == null ? '' : acwr > 1.3 ? 'High' : acwr < 0.8 ? 'Low' : 'Optimal';
  const vol = k => dkWindow(7, addDays(d, -k)).reduce((s, x) => s + workOn(x).reduce((t, w) => t + (w.entries || []).reduce((u, en) => u + (Number(en.load) || 0) * (Number(en.reps) || 0) * (Number(en.sets) || 1), 0), 0), 0);
  const v0 = vol(0), v1 = vol(7), vd = v0 && v1 ? 100 * (v0 / v1 - 1) : null;
  let last = null; for (let i = 0; i < 28 && last == null; i++) { const x = addDays(d, -i); if (workOn(x).length || (BYDATE[x] && BYDATE[x].strain != null && BYDATE[x].strain >= 10)) last = i; }
  const z2 = zs ? zs[1] : null;
  const stat = (title, tone, value, sub) => mbCard('mb-stat', hx('div', 'mb-stlab', (() => { const i = el('i'); i.style.background = MBC[tone]; return i; })(), title), hx('b', 'mb-stval', value), hx('span', 'mb-stsub', sub));
  const stats = hx('div', 'mb-grid2',
    stat('Acute Load', 'a', acwr == null ? '—' : acwr.toFixed(2), acwr == null ? 'Needs two weeks of strain' : acW + ' · 7d/28d ratio'),
    stat('HR Zones', 'r', z2 ? z2.lo + '–' + z2.hi : '—', z2 ? 'bpm · Z2 aerobic base' : 'Add your max heart rate'),
    stat('Strength Vol', 'v', v0 ? Math.round(v0).toLocaleString() + ' kg' : '—', v0 ? (vd == null ? 'This week' : mbSigned(vd, '%') + ' vs last week') : 'No lifts logged this week'),
    stat('Recovery Win', 'g', last == null ? '—' : last === 0 ? 'Today' : nOf(last, 'day'), last == null ? 'No hard session in 4 weeks' : last === 0 ? 'Trained today' : 'Since your last session'));
  // weekly consistency
  const wds = typeof weekDates === 'function' ? weekDates(d) : [], infos = wds.map(x => typeof dayInfo === 'function' ? dayInfo(x) : null);
  const ws = typeof weekStats === 'function' ? weekStats(d) : {done: 0, total: 0};
  const days = hx('div', 'mb-days', ...wds.map((x, i) => { const s = infos[i] ? infos[i].status : null;
    const c = x === TODAY ? 'today' : s === 'done' || s === 'adapted' ? 'done' : '';
    const b = hx('span', 'mb-day ' + c, 'MTWTFSS'[i]); b.title = fmtDay(x) + (s ? ' · ' + (BADGE[s] || s) : ''); return b; }));
  const week = mbTap(mbCard('mb-week', hx('div', 'mb-whead', hx('h2', 'mb-h sm', 'Weekly consistency'),
    hx('span', 'mb-wstat', ws.total ? ws.done + ' of ' + ws.total + ' sessions · ' + Math.round(100 * ws.done / ws.total) + '%' : 'No plan this week')), days),
    'Weekly consistency: open this week’s plan', () => { MB.legacy = true; renderAll(); window.scrollTo({top: 0}); });
  return [mbHead('Training'), hero, sess, stats, week];
}

// ---------- CNS ----------
function mbCNS(){
  const d = S.sel, r = BYDATE[d], C = NSX.ctx || nsCtx(), B = C.B, v = C.sc.overview, tone = mbTone(v);
  const copy = v == null ? 'CNS readiness needs that morning’s HRV, resting heart rate and sleep.' : v >= 67 ? 'Green light for heavy compound work and neural power.' : v >= 34 ? 'Keep intensity moderate and skip max-effort lifts today.' : 'Favour rest and easy movement while your system recovers.';
  const hero = mbCard('mb-hero mb-cnshero',
    mbRing(v, v == null ? '—' : String(Math.round(v)), v == null ? 'No data' : dkWord(v), tone, 116, 22),
    hx('div', 'mb-hcol', v == null ? null : mbPill(dkWord(v), tone), hx('b', 'mb-hsub', B ? 'Autonomic ' + dkPct(B.s.auto) + ' · Motor ' + dkPct(B.s.motor) : 'Autonomic — · Motor —'), hx('p', 'mb-copy', copy)));
  // figure with callouts, or the live 3D body for side and back
  const seg = hx('div', 'mb-seg sm', ...[['front', 'Front'], ['side', 'Side'], ['back', 'Back']].map(([k, t]) => { const b = hx('button', null, t); b.type = 'button'; b.setAttribute('aria-pressed', String(MB.cns === k)); b.onclick = () => { MB.cns = k; mbRender(); }; return b; }));
  const fig = hx('div', 'mb-fig');
  if (MB.cns === 'front') {
    mbHome();
    const img = el('img', 'mb-body'); img.src = 'assets/mobile/nerves-front.png'; img.alt = 'Nervous system, front view'; img.width = 125; img.height = 258; fig.append(img);
    [['brain', 'Brain', 'r', 58, 72, 59], ['cervical', 'Cervical', 'l', -80, 100, 79], ['thoracic', 'Thoracic', 'r', 57, 138, 52], ['lumbar', 'Lumbar', 'l', -82, 178, 81]].forEach(([id, name, side, x, y, w]) => {
      const val = C.sc[id], t = mbTone(val) || 'n', col = MBC[t];
      const line = el('i', 'mb-lead'); line.style.cssText = `top:${y}px;width:${w}px;left:calc(50% + ${side === 'r' ? x - w : x}px);background:${col}`;
      const dot = el('i', 'mb-node'); dot.style.cssText = `top:${y - 6}px;left:calc(50% + ${side === 'r' ? x - w - 6 : x + w - 6}px);--c:${col}`;
      const tag = hx('span', 'mb-call ' + side + ' t-' + t, hx('span', null, name), hx('b', null, dkPct(val)));
      tag.style.top = (y - 12) + 'px'; if (side === 'r') tag.style.left = `calc(50% + ${x}px)`;
      fig.append(line, dot, tag);
    });
  } else mbEmbed(fig);
  const ex = mbCard('mb-explorer', hx('div', 'mb-exhead', hx('h2', 'mb-h', 'Nervous system'), seg), fig);
  return [mbHead('Recovery'), rrTabs(), hero, ex, mbNSCards()];
}
// two nervous system readouts: parasympathetic (HRV) and neuromuscular (tap test or motor drive)
function mbNSCards(){
  const d = S.sel, r = BYDATE[d], C = NSX.ctx || nsCtx(), B = C.B, v = C.sc.overview;
  const hrvD = r && r.hrv != null && r.hrv30 ? 100 * (r.hrv / r.hrv30 - 1) : null;
  const tap = typeof rowsOn === 'function' ? rowsOn('tap_tests', d).sort((x, y) => x.ts < y.ts ? 1 : -1)[0] : null, tb = typeof tapBaseline === 'function' ? tapBaseline(d) : null;
  const vag = hrvD == null ? null : hrvD >= 5 ? ['Vagal tone High', 'g'] : hrvD <= -10 ? ['Vagal tone Low', 'r'] : ['Vagal tone Normal', 'a'];
  const fat = v == null ? null : v >= 67 ? ['CNS fatigue Low', 'g'] : v >= 34 ? ['CNS fatigue Moderate', 'a'] : ['CNS fatigue High', 'r'];
  const two = (title, value, sub, pill) => mbCard('mb-read', hx('span', 'mb-rlab', title), hx('b', 'mb-rval', value), hx('span', 'mb-stsub', sub), pill ? mbPill(pill[0], pill[1]) : null);
  const motor = B ? B.s.motor : null;
  const cards = hx('div', 'mb-grid2',
    two('Parasympathetic', r && r.hrv != null ? r.hrv + ' ms' : '—', r && r.hrv != null ? 'HRV' + (hrvD == null ? '' : ' · ' + mbSigned(hrvD, '%') + ' vs 30d') : 'Needs that morning’s HRV', vag),
    tap ? two('Neuromuscular', tap.taps + ' taps', 'Tap test' + (tb ? ' · ' + mbSigned(tap.taps - tb) + ' vs 4 wk' : ' · 10 s'), fat)
      : two('Neuromuscular', motor == null ? '—' : Math.round(motor) + ' / 100', motor == null ? 'Needs HRV and sleep' : 'Motor drive · estimate', fat));
  return cards;
}
// the 3D explorer lives on the Today board; borrow it for the side and back views, and put it back after
function mbEmbed(box){
  const ex = document.querySelector('.ns-explore'); if (!ex) { box.append(mbHint('The 3D body is still loading.')); return; }
  if (!MB.home) MB.home = {parent: ex.parentElement, next: ex.nextSibling};
  box.classList.add('live'); box.append(ex);
  const b = document.querySelector('#nsView button[data-view="' + MB.cns + '"]'); if (b && NSX.view !== MB.cns) b.click();
  if (NSX.glState === 'idle' && typeof nsMount === 'function') nsMount();
  const fit = () => { if (MB.cns === 'front' || !NSX.gl) return; NSX.view = MB.cns; if (NSX.gl.resize) NSX.gl.resize(); if (NSX.gl.setView) NSX.gl.setView(MB.cns); if (typeof nsCtlButtons === 'function') nsCtlButtons(); if (typeof nsMarks === 'function') nsMarks(); };
  requestAnimationFrame(fit); setTimeout(fit, 1200);
}
function mbHome(){
  if (!MB.home) return; const ex = document.querySelector('.ns-explore');
  if (ex && ex.parentElement !== MB.home.parent) MB.home.parent.insertBefore(ex, MB.home.next && MB.home.next.parentElement === MB.home.parent ? MB.home.next : MB.home.parent.firstChild);
  MB.home = null; requestAnimationFrame(() => { if (NSX.gl && NSX.gl.resize) NSX.gl.resize(); });
}

// ---------- Trends ----------
function mbTrends(){
  const n = MB.range, ds = dkWindow(n), end = S.sel, hrv = x => BYDATE[x] && BYDATE[x].hrv != null ? BYDATE[x].hrv : null;
  const vals = ds.map(hrv), have = vals.filter(x => x != null), avg = have.length ? meanOf(have) : null;
  const prev = dkWindow(n, addDays(ds[0], -1)).map(hrv).filter(x => x != null), pAvg = prev.length >= 3 ? meanOf(prev) : null;
  const base = dkWindow(60, addDays(ds[0], -1)).map(hrv).filter(x => x != null).concat(have), lo = base.length >= 10 ? pctl(base, .25) : null, hi = base.length >= 10 ? pctl(base, .75) : null;
  const dm = avg != null && pAvg != null ? avg - pAvg : null, trend = dm == null ? '' : Math.abs(dm) < 2 ? 'Steady trend' : dm > 0 ? 'Trending up' : 'Trending down';
  const seg = hx('div', 'mb-seg', ...[7, 30, 90].map(k => { const b = hx('button', null, k + 'd'); b.type = 'button'; b.setAttribute('aria-pressed', String(n === k)); b.onclick = () => { MB.range = k; mbRender(); }; return b; }));
  const inR = avg != null && lo != null ? have.filter(x => x >= lo && x <= hi).length / have.length * 100 : null;
  const hero = mbCard('mb-hero mb-trhero',
    mbRing(inR, avg == null ? '—' : String(Math.round(avg)), avg == null ? 'No data' : 'ms avg', 'g', 82, 20),
    hx('div', 'mb-hcol', hx('h2', 'mb-h lg', n + '-day average HRV'),
      lo != null ? mbPill('Usual range ' + Math.round(lo) + '–' + Math.round(hi) + ' ms', 'g') : mbHint('Needs ten nights of HRV to set your usual range.'),
      hx('span', 'mb-hsub2', dm == null ? (avg == null ? 'No HRV in this window' : 'Not enough earlier nights to compare') : mbSigned(dm, ' ms') + ' vs prior ' + n + ' days · ' + trend)));
  const today = [...vals].reverse().find(x => x != null);
  const chart = mbCard('mb-chartcard', hx('div', 'mb-chead', hx('h2', 'mb-h sm', 'HRV · Last ' + n + ' days'), today != null ? mbPill((vals[vals.length - 1] != null ? 'Today' : 'Latest') + ' · ' + today + ' ms', 'g') : null),
    have.length >= 2 ? mbPlot(ds, vals, avg, lo, hi) : mbHint('Not enough HRV readings in this window to draw a chart.'));
  // what moves your HRV, from your own last 90 days
  const d90 = dkWindow(90), y = d90.map(hrv);
  const drv = [
    {ico: 'icon-bed', name: 'Bedtime before 23:30', test: x => { const r = BYDATE[x]; return r && r.bed != null ? r.bed < -0.5 : null; }},
    {ico: 'icon-cup', name: 'Alcohol logged', test: x => { const r = BYDATE[x]; return r ? !!r.alcohol || (foodTotals(addDays(x, -1)).alcohol || 0) > 0 : null; }},
    {ico: 'icon-dumbbell', name: 'Hard session prior day', test: x => { const r = BYDATE[x]; return r && r.prevStrain != null ? r.prevStrain >= 14 : null; }}
  ].map(x => { const on = [], off = []; d90.forEach((dd, i) => { const t = x.test(dd), v = y[i]; if (t == null || v == null) return; (t ? on : off).push(v); });
    return {...x, eff: on.length >= 3 && off.length >= 3 ? meanOf(on) - meanOf(off) : null, n: on.length}; });
  const big = Math.max(1, ...drv.map(x => x.eff == null ? 0 : Math.abs(x.eff)));
  const moves = mbCard('mb-moves', hx('h2', 'mb-h sm', 'What moves your HRV'), ...drv.map(x => {
    const t = x.eff == null ? 'n' : x.eff >= 0 ? 'g' : x.eff <= -6 ? 'r' : 'a';
    return hx('div', 'mb-move', hx('div', 'mb-micon t-' + t, mbImg(x.ico, 14)), hx('div', 'mb-mcol',
      hx('div', 'mb-mtop2', hx('span', null, x.name), hx('b', 't-' + t, x.eff == null ? '—' : mbSigned(x.eff, ' ms'))),
      x.eff == null ? hx('span', 'mb-msub', 'Needs 3+ ' + (x.n ? 'more ' : '') + 'nights with and without') : mbBar(Math.abs(x.eff) / big * .9, t)));
  }));
  return [mbHead('Recovery'), rrTabs(), seg, hero, chart, moves];
}
// HRV line chart in the design's 334 × 230 plot well
function mbPlot(ds, vals, avg, lo, hi){
  const W = 334, H = 230, L = 32, R = 318, T = 28, Bt = 196, have = vals.filter(v => v != null);
  const mn = Math.min(...have, lo == null ? Infinity : lo), mx = Math.max(...have, hi == null ? -Infinity : hi), pad = Math.max(4, (mx - mn) * .15);
  const y0 = Math.floor((mn - pad) / 5) * 5, y1 = Math.ceil((mx + pad) / 5) * 5, Y = v => Bt - (v - y0) / (y1 - y0) * (Bt - T), X = i => L + (ds.length < 2 ? 0 : i / (ds.length - 1) * (R - L));
  const f = v => Math.round(v * 10) / 10, s = el('div', 'mb-plot');
  let g = '';
  if (lo != null) g += `<rect x="${L}" y="${f(Y(hi))}" width="${R - L}" height="${f(Y(lo) - Y(hi))}" fill="rgba(98,237,208,.08)"/>`;
  const ticks = [y1, lo != null ? Math.round(hi) : null, lo != null ? Math.round(lo) : null, y0].filter(v => v != null);
  ticks.forEach(v => { g += `<line x1="${L}" x2="${R}" y1="${f(Y(v))}" y2="${f(Y(v))}" stroke="rgba(132,132,124,0.11)"/><text x="8" y="${f(Y(v) + 3.5)}" class="ax">${v}</text>`; });
  if (avg != null) g += `<line x1="${L}" x2="${R}" y1="${f(Y(avg))}" y2="${f(Y(avg))}" stroke="rgba(244,244,237,.35)" stroke-dasharray="3 3"/><text x="${L + 6}" y="${f(Y(avg) - 4)}" class="ax">${Math.round(avg)} ms avg</text>`;
  const pts = vals.map((v, i) => v == null ? null : [X(i), Y(v)]), seq = pts.filter(Boolean);
  const line = seq.map((p, i) => (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1])).join(' ');
  g += `<path d="${line} L${f(seq[seq.length - 1][0])} ${Bt} L${f(seq[0][0])} ${Bt} Z" fill="url(#mbfill)"/><path d="${line}" fill="none" stroke="#62edd0" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  if (ds.length <= 45) seq.forEach(p => { g += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="2" fill="#62edd0"/>`; });
  let pk = -1, lw = -1; vals.forEach((v, i) => { if (v == null) return; if (pk < 0 || v > vals[pk]) pk = i; if (lw < 0 || v < vals[lw]) lw = i; });
  const tag = (i, up, col) => { const x = X(i), y = Y(vals[i]), t = dkShort(ds[i]) + ' · ' + vals[i] + ' ms', w = t.length * 4.6 + 14, bx = clamp(x - w / 2, 2, W - w - 2), by = up ? y - 26 : y + 12;
    return `<circle cx="${f(x)}" cy="${f(y)}" r="3.5" fill="${col}" stroke="#0d0c0b" stroke-width="1.5"/><rect x="${f(bx)}" y="${f(by)}" width="${f(w)}" height="16" rx="8" fill="rgba(13,12,11,.8)" stroke="${col}" stroke-opacity=".4"/><text x="${f(bx + w / 2)}" y="${f(by + 11)}" text-anchor="middle" class="tg">${t}</text>`; };
  const last = seq[seq.length - 1];
  g += `<line x1="${f(last[0])}" x2="${f(last[0])}" y1="${f(last[1])}" y2="${Bt}" stroke="rgba(98,237,208,.4)"/><circle cx="${f(last[0])}" cy="${f(last[1])}" r="7" fill="rgba(98,237,208,.25)"/><circle cx="${f(last[0])}" cy="${f(last[1])}" r="3.5" fill="#62edd0"/>`;
  if (pk >= 0 && pk !== lw) g += tag(pk, true, '#62edd0') + tag(lw, false, '#f5827a');
  [0, Math.round((ds.length - 1) / 3), Math.round((ds.length - 1) * 2 / 3)].forEach((i, k) => { g += `<text x="${f(X(i))}" y="214" class="ax"${k ? ' text-anchor="middle"' : ''}>${dkShort(ds[i])}</text>`; });
  g += `<text x="${R}" y="214" class="ax" text-anchor="end">${ds[ds.length - 1] === TODAY ? 'Today' : dkShort(ds[ds.length - 1])}</text>`;
  s.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="HRV over the last ${ds.length} days, average ${avg == null ? 'unknown' : Math.round(avg) + ' ms'}"><defs><linearGradient id="mbfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#62edd0" stop-opacity=".28"/><stop offset="1" stop-color="#62edd0" stop-opacity="0"/></linearGradient></defs>${g}</svg>`;
  return s;
}

// ---------- render ----------
function mbRender(){
  const box = $('mobPage'); if (!box) return;
  document.body.classList.toggle('mb-on', mbOn());
  if (typeof chReveal === 'function') chReveal();
  if (!mbOn()) { mbHome(); if (box.childElementCount) box.replaceChildren(); return; }
  if (S.view !== 'cns' && ['training', 'trends', 'mind', 'perf', 'physical'].includes(S.view)) mbHome();   // Recovery and CNS borrow the 3D body
  const fa = document.activeElement; if (box.contains(fa) && fa.matches('input:not([type=checkbox]),textarea,select')) return;   // don't redraw under someone typing
  const parts = S.view === 'training' ? mbTraining() : S.view === 'trends' ? mbTrends() : S.view === 'cns' ? mbCNS() : S.view === 'mind' ? mdMind() : S.view === 'perf' ? mdPerf() : mbRecovery();
  box.replaceChildren(...parts);
}
addEventListener('resize', () => { if (MB_VIEWS[S.view || 'overview'] && document.body.classList.contains('mb-on') !== mbOn()) mbRender(); });
