// ---------- Today and the detail pages (Figma "Myo app / App screens") ----------
// Every number comes from the days in BYDATE: the user's imports, or the labelled sample data. Where a day has
// no score the card says so or stays hidden instead of drawing a placeholder.
S.ins = S.ins || 'hrv';
S.detail = S.detail || 'readiness';
S.tdRing = S.tdRing || 'readiness';
const isSmall = () => matchMedia('(max-width: 600px)').matches;
const meanOf = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
// the 30 days before d, for "usual" comparisons that don't include the day itself
const priorOf = (d, f) => { const i = DAYS.indexOf(d); return DAYS.slice(Math.max(0, i - 30), Math.max(0, i)).map(x => f(x)).filter(v => v != null); };
function usualOf(d, f){ return meanOf(priorOf(d, x => BYDATE[x] ? f(BYDATE[x]) : null)); }
const pctl = (a, q) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
// usual range: the middle half of the last 30 days
function rangeOf(d, f){ const v = priorOf(d, f); return v.length >= 5 ? [Math.round(pctl(v, .25)), Math.round(pctl(v, .75)), meanOf(v)] : null; }
const SIG = {sleep: '#7c8cff', readiness: '#3de0b5', clarity: '#ff5e8a', stress: '#b07cff', activity: '#ffb547'};
const TONE = {good: '#91d5b0', caution: '#e1c383', bad: '#ff8a7a'};
// mental clarity: the brain page's cognitive score (sleep timing and debt, REM and deep, stress, body clock)
const clarityOn = d => { const b = BYDATE[d] ? brainScores(d) : null; return b && b.cog != null ? Math.round(b.cog) : null; };
const stressOn = d => { const s = stressOf(d); return s ? Math.round(s.value / 3 * 100) : null; };
const stressWord = v => v < 34 ? 'Calm' : v < 67 ? 'Moderate' : 'High';
function dayPlan(d){ const r = BYDATE[d]; if (!r || r.recovery == null) return null; const rg = rangeOf(d, x => BYDATE[x] && BYDATE[x].recovery);
  return r.recovery < 34 ? 'rest' : r.recovery >= 67 && !(rg && r.recovery < rg[0] - 2) ? 'full' : 'easy'; }
const PLAN_WORD = {full: 'Train as planned', easy: 'Train light', rest: 'Rest day'};
const PLAN_ADVICE = {full: 'A good day for a full session.', easy: 'Easy aerobic work is fine; save hard intervals for later in the week.', rest: 'Keep today to easy movement and an early night.'};
const signed = (n, u) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(Math.round(n)) + (u || '');
const signedHm = m => (m < 0 ? '−' : '+') + hm(Math.abs(m)).replace(/^0h /, '');
const lc = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : '';
// a cause's evidence, unless it leans on an average there isn't enough history for yet
const evOf = c => c && c.ev && !/—/.test(c.ev) ? ' ' + c.ev : '';
const h24 = h => { const x = ((h % 24) + 24) % 24; let H = Math.floor(x), M = Math.round((x - H) * 60); if (M === 60) { H = (H + 1) % 24; M = 0; } return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0'); };
const SESS_ICO = {
  lift: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="m9 20 3-6 3 3v4"/><path d="m6 8 4-2 3 2 2 3 3 1"/><path d="m10 6-2 6 4 2"/>',
  rest: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'
};
const sico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SESS_ICO[k]}</svg>`;

// a particle ring in a signal colour: serif value in the middle, the label in the ring's colour under it
function sigRing(frac, num, label, color, size){
  const g = dotGauge(frac, num, '', label, color, {size, num: size >= 150 ? 46 : size >= 100 ? 40 : 15});
  const k = 300 / size, t = g.querySelectorAll('text');
  t[0].style.fontFamily = 'var(--serif)'; t[0].style.fontWeight = '500'; t[0].style.letterSpacing = '0';
  t[1].style.fill = color; t[1].style.fontWeight = '500'; t[1].style.fontSize = (size >= 150 ? 12 : 7.5) * k + 'px';
  // the SVG blur filter drops the lit dots inside the glass cards in some browsers; a CSS glow on the ring doesn't
  const on = g.querySelector('.dg-on'); if (on) on.removeAttribute('filter');
  const svg = g.querySelector('svg'); svg.setAttribute('aria-hidden', 'true'); svg.style.filter = 'drop-shadow(0 0 ' + (size >= 150 ? 5 : 3) + 'px ' + color + '66)';
  return g;
}
// the three scores the Today card can put in the middle, each with what it says about the day
function scoreFor(kind, d){
  const r = BYDATE[d]; if (!r) return null;
  if (kind === 'readiness') return r.recovery == null ? null : {kind, frac: r.recovery / 100, num: String(r.recovery), label: 'Readiness', small: 'Ready', color: SIG.readiness, text: readinessText(d)};
  if (kind === 'sleep') {
    if (r.asleep == null) return null;
    const base = usualOf(d, x => x.asleep) || r.need; if (!base) return null;
    const p = Math.round(100 * r.asleep / base);
    return {kind, frac: Math.min(1, r.asleep / base), num: p + '%', label: 'Sleep', small: 'Sleep', color: SIG.sleep, text: sleepText(d)};
  }
  if (kind === 'clarity') { const c = clarityOn(d); return c == null ? null : {kind, frac: c / 100, num: String(c), label: 'Mental clarity', small: 'Clarity', color: SIG.clarity, text: clarityText(d)}; }
  return null;
}
function sleepShort(r){ const u = r.need || null; return u && r.asleep != null ? u - r.asleep : null; }
function readinessText(d){
  const r = BYDATE[d], short = sleepShort(r), st = stressOn(d), q = r.hrv != null && r.hrv30 ? r.hrv / r.hrv30 : null;
  const sleepBit = short == null ? null : short > 15 ? 'Sleep ran ' + hm(short).replace(/^0h /, '') + ' short' : 'Sleep covered what you needed';
  const rest = [];
  if (q != null) rest.push('HRV is ' + (q < .9 ? 'below its usual range' : q > 1.1 ? 'above its usual range' : 'holding steady'));
  if (st != null) rest.push('stress is ' + (st < 34 ? 'calm' : st < 67 ? 'moderate' : 'high'));
  const good = (q == null || q >= .9) && (st == null || st < 34);
  const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  let s;
  if (sleepBit && short > 15 && good && rest.length) s = sleepBit + ', but ' + list(rest) + ', so your head should feel clear. ';
  else if (sleepBit || rest.length) s = list([sleepBit].concat(rest).filter(Boolean)) + '. ';
  else s = '';
  const pl = dayPlan(d); s += pl === 'full' ? 'A good day to train as planned.' : pl === 'easy' ? 'Keep today easy and you should be back in range soon.' : 'Make it a recovery day: easy movement and an early night.';
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function sleepText(d){
  const r = BYDATE[d], u = usualOf(d, x => x.asleep), ub = usualOf(d, x => x.bed);
  let s = 'You slept ' + hm(r.asleep) + (u ? ', ' + Math.round(100 * r.asleep / u) + '% of your usual ' + hm(u) + '.' : '.');
  if (r.bed != null) { const late = ub != null ? Math.round((r.bed - ub) * 60) : 0; s += ' You fell asleep at ' + h24(r.bed) + (Math.abs(late) >= 20 ? ', about ' + Math.abs(late) + ' minutes ' + (late > 0 ? 'later' : 'earlier') + ' than usual.' : ', close to your usual time.'); }
  const ud = usualOf(d, x => x.deep);
  if (r.deep != null && ud) s += r.deep >= ud * .9 ? ' Deep sleep held up well' + (u && r.asleep < u * .9 ? ', so the short night mostly cost you light and REM sleep.' : '.') : ' Deep sleep ran under your usual, which slows physical recovery.';
  return s;
}
function clarityText(d){
  const st = stressOn(d), r = BYDATE[d], short = sleepShort(r), c = clarityOn(d), rg = rangeOf(d, clarityOn);
  let s = st != null ? 'Stress is at ' + st + ', ' + (st < 34 ? 'in your calm range' : st < 67 ? 'moderate' : 'running high') : 'Mental clarity ' + c;
  if (short != null && short > 15) s += (st != null && st < 34 ? ', but a short night is taking the edge off' : ', and a short night adds to it');
  s += '.';
  if (rg) s += c < rg[0] ? ' Short breaks between demanding tasks should help today.' : c > rg[1] ? ' A good day for focused, demanding work.' : ' About where you usually are.';
  return s;
}

// ---------- Today ----------
function renderToday(){
  const card = $('tdCard'), sess = $('tdSess'); if (!card) return;
  const d = S.sel, r = BYDATE[d], has = !!(r && r.recovery != null);
  card.classList.toggle('is-empty', !has); sess.classList.toggle('is-empty', !has);   // a class: applyLayout resets [hidden] on tiles
  renderSync(); renderDetect(); renderNoticed();
  if (!has) return;
  // the score carousel: one ring in the middle, the other two at its sides; arrows or a tap rotate them
  const order = ['sleep', 'readiness', 'clarity'].map(k => scoreFor(k, d)).filter(Boolean);
  if (!order.some(x => x.kind === S.tdRing)) S.tdRing = 'readiness';
  const ci = order.findIndex(x => x.kind === S.tdRing), mid = order[ci], n = order.length;
  const left = n > 2 ? order[(ci + n - 1) % n] : n === 2 && ci === 1 ? order[0] : null, right = n > 2 ? order[(ci + 1) % n] : n === 2 && ci === 0 ? order[1] : null;
  const sm = 68, big = 156;
  const ringBtn = (x, size, centre) => {
    if (!x) return el('span', 'td-ringgap');
    const b = el('button', 'td-ring' + (centre ? ' centre' : '')); b.type = 'button';
    b.append(sigRing(x.frac, x.num, centre ? x.label : x.small, x.color, size));
    if (centre) { b.dataset.detail = x.kind; b.setAttribute('aria-label', x.label + ' ' + x.num + '. Open ' + x.label.toLowerCase() + ' details'); }
    else { b.setAttribute('aria-label', 'Show ' + x.label.toLowerCase() + ', ' + x.num); b.onclick = () => { S.tdRing = x.kind; renderToday(); }; }
    return b;
  };
  $('tdRings').replaceChildren(ringBtn(left, sm), ringBtn(mid, big, true), ringBtn(right, sm));
  $('tdTitle').textContent = mid.label; $('tdInfo').dataset.detail = mid.kind; $('tdInfo').setAttribute('aria-label', mid.label + ' details');
  const step = dir => { S.tdRing = order[(ci + dir + n) % n].kind; renderToday(); };
  $('tdPrevRing').onclick = () => step(-1); $('tdNextRing').onclick = () => step(1);
  $('tdPrevRing').hidden = $('tdNextRing').hidden = n < 2;
  $('tdPager').replaceChildren(...order.map(x => el('i', x.kind === mid.kind ? 'on' : null)));
  $('tdSummary').textContent = mid.text;
  // three signals with how each compares to the usual
  const stats = $('tdStats'); stats.replaceChildren();
  const stat = (kind, name, val, txt, tone, arrow) => { const b = el('button', 'td-stat'); b.type = 'button'; b.dataset.detail = kind; const s = el('span', 'td-st'); s.style.color = TONE[tone]; s.textContent = arrow + ' ' + txt; b.append(el('span', 'td-sn', name), el('b', 'td-sv', val), s); stats.append(b); };
  if (r.asleep != null) { const short = sleepShort(r); stat('sleep', 'Sleep', hm(r.asleep), short != null && short > 15 ? 'Short' : 'Enough', short != null && short > 15 ? 'caution' : 'good', short != null && short > 15 ? '↓' : '↔'); }
  if (r.hrv != null) { const q = r.hrv30 ? r.hrv / r.hrv30 : 1; stat('readiness', 'HRV', r.hrv + ' ms', q < .9 ? 'Low' : q > 1.1 ? 'High' : 'Steady', q < .9 ? 'caution' : 'good', q < .9 ? '↓' : q > 1.1 ? '↑' : '↔'); }
  const st = stressOn(d); if (st != null) stat('clarity', 'Stress', String(st), stressWord(st), st < 34 ? 'good' : st < 67 ? 'caution' : 'bad', st < 34 ? '↓' : '↑');
  // the session: what the sheet plans, else what was logged, else what readiness suggests
  const plan = (SHEETS.plan && SHEETS.plan[d]) || [], ws = workOn(d), today = d === TODAY;
  let ico = 'lift', name, sub;
  if (plan.length) { name = plan.length + (plan.length > 1 ? ' exercises' : ' exercise') + ' from your sheet'; sub = plan.slice(0, 3).map(x => x.name).join(', '); }
  else if (ws.length) { const w = ws[0]; name = w.name || KIND[w.kind]; sub = (w.minutes ? w.minutes + ' min, ' : '') + (ws.length > 1 ? ws.length + ' workouts logged' : 'logged'); ico = w.kind === 'cardio' ? 'walk' : 'lift'; }
  else if (dayPlan(d) === 'full') { name = 'Train as planned'; sub = 'Readiness ' + r.recovery + ' supports a full session'; }
  else if (dayPlan(d) === 'easy') { name = 'Zone 2 or steady work'; sub = 'Readiness ' + r.recovery + ': easy aerobic work, no max efforts'; ico = 'walk'; }
  else { name = 'Recovery day'; sub = 'Readiness ' + r.recovery + ': easy movement and an early night'; ico = 'rest'; }
  $('tdSessTitle').textContent = today ? 'Today’s session' : 'Session, ' + fmtShort(d);
  $('tdSessIco').innerHTML = sico(ico); $('tdSessName').textContent = name; $('tdSessSub').textContent = sub;
  // the calendar: an early first event is worth planning around
  const cd = typeof calDay === 'function' ? calDay(d) : null, note = $('tdCalNote');
  note.hidden = !(cd && cd.first != null && cd.first < 11);
  if (!note.hidden) $('tdCalText').textContent = 'First event at ' + h24(cd.first) + '. Finish by ' + h24(cd.first - .25) + ' to keep the start of your day clear.';
}
$('tdStart').addEventListener('click', () => { if (typeof hasPlan === 'function' && hasPlan() && planType(TODAY) !== 'rest') openSess(TODAY); else setView('training'); });
$('whyAsk').addEventListener('click', () => {
  const c = causes(S.sel)[0];
  askMyo(c ? 'Myo noticed: ' + c.t.toLowerCase() + '. How should I adjust today?' : 'What is holding my readiness back?');
});
// carousel swipe on touch
(() => { const host = $('tdRings'); if (!host) return; let x0 = null;
  host.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  host.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) (dx < 0 ? $('tdNextRing') : $('tdPrevRing')).click(); });
})();

// "Workout detected": an Apple Health workout on the day before that isn't in the log yet
const WK_WORD = {Cycling: 'ride', Running: 'run', Walking: 'walk', Hiking: 'hike', Swimming: 'swim', Rowing: 'row', TraditionalStrengthTraining: 'strength session', FunctionalStrengthTraining: 'strength session', HighIntensityIntervalTraining: 'interval session', Yoga: 'yoga session'};
const wkKey = w => w.date + '|' + (w.type || '') + '|' + w.minutes;
const wkSeen = () => { try { return JSON.parse(localStorage.getItem('myo.wkSeen') || '[]'); } catch (e) { return []; } };
function detectedOn(d){
  const y = addDays(d, -1), seen = wkSeen();
  return APPLE.workouts.filter(w => (w.date === y || w.date === d) && w.minutes >= 10 && !seen.includes(wkKey(w)) && !S.logs.workouts.some(l => l.date === w.date && l.appleKey === wkKey(w)))[0] || null;
}
function renderDetect(){
  const box = $('tdDetect'); if (!box) return;
  const w = detectedOn(S.sel); box.classList.toggle('is-empty', !w); if (!w) return;
  const word = WK_WORD[w.type] || (w.type ? lc(w.type.replace(/([a-z])([A-Z])/g, '$1 $2')) : 'workout');
  $('tdDetWhen').textContent = (w.date === S.sel ? 'Today' : 'Yesterday') + (w.start ? ', ' + w.start : '');
  $('tdDetTitle').textContent = 'Looks like a ' + w.minutes + ' min ' + word;
  $('tdDetBody').textContent = 'It wasn’t in your plan. Confirm it to count it toward your training load. Found in Apple Health' + (w.demo ? ' (sample data).' : '.');
  const m = $('tdDetMetrics'); m.replaceChildren();
  const met = (v, k) => { const c = el('div'); c.append(el('b', null, v), el('span', null, k)); m.append(c); };
  met(w.minutes + ' min', 'Duration');
  if (w.hr) { met(w.hr + ' bpm', 'Avg heart rate'); met(w.hr < 115 ? 'Zone 1' : w.hr < 135 ? 'Zone 2' : w.hr < 155 ? 'Zone 3' : 'Zone 4', 'Effort'); }
  $('tdDetMsg').textContent = '';
  const done = (msg) => { try { localStorage.setItem('myo.wkSeen', JSON.stringify(wkSeen().concat(wkKey(w)).slice(-200))); } catch (e) {} flash('tdDetMsg', msg); setTimeout(renderDetect, 1200); };
  $('tdDetOk').onclick = async () => {
    if (w.demo) { done('Sample workout: nothing was saved.'); return; }
    $('tdDetOk').disabled = true;
    try { await addLog('workouts', {date: w.date, kind: /Strength/.test(w.type || '') ? 'strength' : 'cardio', name: word.charAt(0).toUpperCase() + word.slice(1), source: 'apple', appleKey: wkKey(w), minutes: w.minutes, effort: null, entries: []}); done('Added to your log.'); renderAll(); }
    catch (e) { flash('tdDetMsg', saveErr(e), true); } finally { $('tdDetOk').disabled = false; }
  };
  $('tdDetEdit').onclick = () => openSheet('workout', null, {kind: /Strength/.test(w.type || '') ? 'strength' : 'cardio'});
  $('tdDetNo').onclick = () => done('Hidden. It won’t count toward your training load.');
}

// "Myo noticed": the biggest thing holding the day back, with the evidence from your own history
function renderNoticed(){
  const box = $('tdNoticed'); if (!box) return;
  const r = BYDATE[S.sel], c = r && r.recovery != null ? causes(S.sel)[0] : null;
  box.classList.toggle('is-empty', !c); if (!c) return;
  $('tdNotTitle').textContent = c.fix || c.now;
  $('tdNotWhy').textContent = 'Why: ' + lc(c.now) + evOf(c);
}

// the quiet line under Today: where the data comes from and how far it runs
function renderSync(){
  const p = $('tdSync'); if (!p) return; p.replaceChildren();
  const parts = [];
  if (DEMO.on) parts.push('Sample data, every number is made up');
  else { if (WD.length) parts.push('WHOOP data to ' + fmtShort(LASTW)); if (Object.keys(APPLE.days).length) parts.push('Apple Health imported'); }
  if (!parts.length) { p.hidden = true; return; }
  p.hidden = false;
  if (!(BYDATE[S.sel] && BYDATE[S.sel].recovery != null)) parts.unshift('No readiness score for this day');
  p.append(document.createTextNode(parts.join(' · ')));
  if (WD.length && S.sel !== LASTW) { const b = el('button', 'td-link', 'Go to latest'); b.type = 'button'; b.onclick = () => { S.sel = LASTW; renderAll(); }; p.append(b); }
  if (DEMO.on) { const b = el('button', 'td-link', 'Turn off'); b.type = 'button'; b.onclick = () => setDemo(false); p.append(b); }
  else { const c = el('button', 'td-link', 'Connections'); c.type = 'button'; c.dataset.goto = 'apps'; p.append(c); }
}

// ---------- detail pages ----------
const card = (title, ...kids) => { const c = el('div', 'glass dense card my-card'); if (title) { const h = el('div', 'my-chead'); h.append(el('h2', 'my-ctitle', title)); c.append(h); } c.append(...kids.filter(Boolean)); return c; };
const headCard = (title, aside, ...kids) => { const c = card(title, ...kids); if (aside) c.querySelector('.my-chead').append(el('span', 'my-caside', aside)); return c; };
function rows(items){   // [label, value, dotColor?]
  const d = el('div', 'my-rows');
  items.forEach(([k, v, dot]) => { const r = el('div', 'my-row'); const b = el('b'); if (dot) { const i = el('i', 'my-dot'); i.style.background = dot; b.append(i); } b.append(document.createTextNode(v)); r.append(el('span', null, k), b); d.append(r); });
  return d;
}
// last seven days as bars; the day shown is lit in the signal colour and its value is bright
function bars(days, val, fmt, color){
  const wrap = el('div', 'my-bars'), vals = days.map(d => BYDATE[d] ? val(BYDATE[d], d) : null), have = vals.filter(v => v != null);
  const max = Math.max(1, ...have), min = Math.min(...have, max);
  days.forEach((d, i) => {
    const v = vals[i], on = d === S.sel, c = el('div', 'my-bar' + (on ? ' on' : ''));
    const col = el('i'); col.style.height = (v == null ? 0 : 40 + 60 * (max === min ? 1 : (v - min * .8) / (max - min * .8))) + '%';
    if (on) col.style.background = color;
    c.append(el('span', 'my-bv', v == null ? '' : fmt(v)), el('span', 'my-col'), el('span', 'my-bd', pD(d).toLocaleDateString('en-US', {weekday: 'narrow', timeZone: 'UTC'})));
    c.querySelector('.my-col').append(col);
    c.setAttribute('aria-label', fmtDay(d) + ': ' + (v == null ? 'no data' : fmt(v)));
    wrap.append(c);
  });
  wrap.setAttribute('role', 'img'); wrap.setAttribute('aria-label', 'Last 7 days');
  return wrap;
}
const avgOf = (days, val) => meanOf(days.map(d => BYDATE[d] ? val(BYDATE[d], d) : null).filter(v => v != null));
function summary(ring, title, usual, delta, tone, text){
  const c = el('div', 'glass dense card my-card my-summary');
  ring.classList.add('my-sring'); c.append(ring, el('h2', 'my-stitle', title));
  if (usual || delta) { const dl = el('div', 'my-delta'); if (usual) dl.append(el('span', null, usual)); if (delta) { const p = el('span', 'my-pill', delta); p.style.color = TONE[tone] || TONE.good; dl.append(p); } c.append(dl); }
  if (text) c.append(el('p', 'my-stext', text));
  return c;
}
let DET_CHAR = null;
function noticed(title, why){
  const c = el('div', 'card my-noticed'), h = el('div', 'my-nhead');
  if (!DET_CHAR) { DET_CHAR = el('span', 'my-nchar big mc-host'); DET_CHAR.setAttribute('aria-hidden', 'true'); if (window.MyoCompanion) MyoCompanion.create(DET_CHAR, {size: 44, still: true}); }
  h.append(DET_CHAR, el('span', 'td-sage', 'Myo noticed'));
  c.append(h, el('h3', 'td-h', title)); if (why) c.append(el('p', 'my-why', 'Why: ' + lc(why)));
  return c;
}
// estimated readiness points each factor moved today, against your usual
function drivers(d){
  const r = BYDATE[d], out = [];
  const ua = usualOf(d, x => x.asleep), ub = usualOf(d, x => x.bed);
  if (r.asleep != null && ua) { const diff = r.asleep - ua; out.push(['Sleep', Math.abs(diff) < 10 ? 'About your usual' : hm(Math.abs(diff)).replace(/^0h /, '') + (diff < 0 ? ' short' : ' extra'), diff / ua * 40]); }
  if (r.bed != null && ub != null) { const late = (r.bed - ub) * 60; out.push(['Body clock', Math.abs(late) < 15 ? 'Bedtime on time' : 'Bedtime ' + Math.round(Math.abs(late)) + ' min ' + (late > 0 ? 'late' : 'early'), -Math.max(0, late) / 60 * 5]); }
  if (r.rhr != null && r.rhr30 != null) out.push(['Resting HR', r.rhr + ' bpm, usual ' + Math.round(r.rhr30), -(r.rhr - r.rhr30) * .8]);
  if (r.hrv != null && r.hrv30) { const q = r.hrv / r.hrv30; out.push(['HRV', r.hrv + ' ms, ' + (q < .9 ? 'low' : q > 1.1 ? 'high' : 'steady'), (q - 1) * 40]); }
  const i = WD.indexOf(r);
  if (i >= 3) { const s3 = meanOf(WD.slice(i - 3, i).map(x => x.strain).filter(v => v != null)), s30 = meanOf(WD.slice(Math.max(0, i - 30), i).map(x => x.strain).filter(v => v != null));
    if (s3 != null && s30) out.push(['Training load', (s3 < s30 * .9 ? 'Light' : s3 > s30 * 1.1 ? 'Heavy' : 'Steady') + ' last 3 days', (s30 - s3) / s30 * 12]); }
  return out.map(([n, s, p]) => [n, s, Math.round(clamp(p, -15, 15))]);
}
function driverList(items){
  const box = el('div', 'my-drv');
  items.forEach(([name, sub, p]) => {
    const row = el('div', 'my-drow'), t = el('div', 'my-dtext'); t.append(el('b', null, name), el('span', null, sub));
    const tr = el('div', 'my-track'), v = el('i'), tone = p < 0 ? TONE.caution : TONE.good, w = Math.abs(p) / 15 * 50;
    v.style.cssText = `background:${tone};width:${Math.max(p === 0 ? 0 : 4, w)}%;${p < 0 ? 'right:50%' : 'left:50%'}`; tr.append(el('span', 'my-mid'), v);
    const n = el('b', 'my-dval', p === 0 ? '0' : signed(p)); n.style.color = p < 0 ? TONE.caution : TONE.good;
    row.append(t, tr, n); row.setAttribute('aria-label', name + ': ' + sub + ', ' + (p === 0 ? 'no change' : signed(p) + ' points'));
    box.append(row);
  });
  return box;
}
// the stress line for the day (sample data only: WHOOP and Apple Health exports have no intraday stress)
function stressChart(pts){
  const W = 329, H = 130, x = m => (m - pts[0].min) / (pts[pts.length - 1].min - pts[0].min) * W, y = v => H - 10 - v / 100 * (H - 20);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + x(p.min).toFixed(1) + ',' + y(p.v).toFixed(1)).join(' ');
  const lo = pts.reduce((a, p) => p.v < a.v ? p : a), hi = pts.reduce((a, p) => p.v > a.v ? p : a);
  const t = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const box = el('div', 'my-line');
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    ${[.25, .5, .75].map(f => `<line x1="0" x2="${W}" y1="${(H * f).toFixed(0)}" y2="${(H * f).toFixed(0)}" stroke="rgba(244,244,237,.12)" stroke-dasharray="3 4"/>`).join('')}
    <path d="${line} L${W},${H} L0,${H} Z" fill="${SIG.clarity}" opacity=".18"/><path d="${line}" fill="none" stroke="${SIG.clarity}" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="${x(lo.min).toFixed(1)}" cy="${y(lo.v).toFixed(1)}" r="5" fill="#f4f4ed" stroke="${SIG.clarity}" stroke-width="2"/></svg>`;
  const ax = el('div', 'my-axis'); [0, 1 / 3, 2 / 3, 1].forEach(f => ax.append(el('span', null, t(pts[Math.round(f * (pts.length - 1))].min))));
  const st = el('div', 'my-tstats'), s = (k, v) => { const c = el('div'); c.append(el('span', null, k), el('b', null, v)); st.append(c); };
  s('Calmest', lo.v + ' · ' + t(lo.min)); s('Average', String(Math.round(meanOf(pts.map(p => p.v))))); s('Peak', hi.v + ' · ' + t(hi.min));
  box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Stress through the day: calmest ' + lo.v + ' at ' + t(lo.min) + ', peak ' + hi.v + ' at ' + t(hi.min));
  return [box, ax, st];
}
const lastSync = () => DEMO.on ? 'Sample data' : WD.length ? 'WHOOP, ' + fmtShort(LASTW) : Object.keys(APPLE.days).length ? 'Apple Health' : '—';
function renderDetail(){
  const box = $('detail'); if (!box) return;
  box.replaceChildren();
  if (S.view !== 'detail') return;
  const d = S.sel, r = BYDATE[d], days = last7(), k = S.detail, sz = 180;
  if (!r) { box.append(card(null, el('p', 'my-stext', 'No data for this day. Pick another day on Today, or import a newer export in Connections.'))); return; }
  const top = causes(d)[0];
  if (k === 'readiness') {
    if (r.recovery == null) { box.append(card(null, el('p', 'my-stext', 'No readiness score for this day.'))); return; }
    const rg = rangeOf(d, x => BYDATE[x] && BYDATE[x].recovery), dl = rg ? r.recovery - rg[2] : null;
    box.append(summary(sigRing(r.recovery / 100, String(r.recovery), PLAN_WORD[dayPlan(d)], SIG.readiness, sz), 'Readiness ' + r.recovery,
      rg ? 'Usual ' + rg[0] + ' – ' + rg[1] : '', dl != null ? signed(dl) + ' vs usual' : '', dl != null && dl < -3 ? 'caution' : 'good',
      (rg && r.recovery < rg[0] ? 'Below your usual range' + (top ? ', mostly because of ' + lc(top.t) + '. ' : '. ') : rg && r.recovery > rg[1] ? 'Above your usual range. ' : rg ? 'Inside your usual range. ' : '') + PLAN_ADVICE[dayPlan(d)]));
    if (top) box.append(noticed(top.fix || top.now, top.now + evOf(top)));
    const drv = drivers(d);
    if (drv.length) box.append(headCard('What’s driving it', 'Estimated points vs usual', driverList(drv)));
    box.append(headCard('Last 7 days', 'Avg ' + Math.round(avgOf(days, x => x.recovery)), bars(days, x => x.recovery, v => String(v), SIG.readiness)));
  }
  if (k === 'sleep') {
    if (r.asleep == null) { box.append(card(null, el('p', 'my-stext', 'No sleep recorded for this night.'))); return; }
    const u = usualOf(d, x => x.asleep), p = u ? Math.round(100 * r.asleep / u) : null, diff = u ? r.asleep - u : null;
    box.append(summary(sigRing(u ? Math.min(1, r.asleep / u) : 0, hm(r.asleep).replace(/ 0(\d)m$/, ' $1m'), 'Asleep', SIG.sleep, sz), p != null ? p + '% of your usual' : hm(r.asleep) + ' asleep',
      u ? 'Usual ' + hm(u) : '', diff != null && Math.abs(diff) >= 5 ? signedHm(diff) : '', diff != null && diff < -15 ? 'caution' : 'good', sleepText(d)));
    const sc = causes(d).find(c => /sleep|bedtime|night/i.test(c.t));
    if (sc) box.append(noticed(sc.fix || sc.now, sc.now + evOf(sc)));
    const items = [['Last night', hm(r.asleep), SIG.sleep]];
    if (u) items.push(['Your usual', hm(u)]);
    if (r.deep != null) items.push(['Deep sleep', hm(r.deep), '#91d5b0']);
    if (r.bed != null) items.push(['Bedtime', h24(r.bed)]);
    items.push(['Last synced', lastSync()]);
    box.append(card('Details', rows(items)));
    if (r.deep != null) {
      const st = [['Awake', r.awake, '#e1c383'], ['REM', r.rem, '#b07cff'], ['Light', r.light, '#7c8cff'], ['Deep', r.deep, '#3de0b5']].filter(x => x[1] != null);
      const tot = st.reduce((a, x) => a + x[1], 0) || 1, bar = el('div', 'my-stages'), leg = el('div', 'my-legend');
      st.forEach(([n, m, c]) => { const i = el('i'); i.style.cssText = 'flex:' + (m / tot) + ' 1 0;background:' + c; bar.append(i); const l = el('div'); const sw = el('i'); sw.style.background = c; l.append(sw, el('span', null, n), el('b', null, hm(m).replace(/^0h /, ''))); leg.append(l); });
      bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', st.map(([n, m]) => n + ' ' + hm(m)).join(', '));
      const wake = r.bed != null ? h24(r.bed + (r.asleep + (r.awake || 0)) / 60) : null;
      box.append(headCard('Sleep stages', r.bed != null ? h24(r.bed) + ' – ' + wake : '', bar, leg));
    }
    box.append(headCard('Last 7 nights', 'Avg ' + hm(avgOf(days, x => x.asleep)), bars(days, x => x.asleep, v => (v / 60).toFixed(1), SIG.sleep)));
  }
  if (k === 'clarity') {
    const c = clarityOn(d); if (c == null) { box.append(card(null, el('p', 'my-stext', 'Mental clarity needs that night’s sleep and the morning’s HRV and resting heart rate.'))); return; }
    const rg = rangeOf(d, clarityOn), dl = rg ? c - rg[2] : null, st = stressOn(d);
    box.append(summary(sigRing(c / 100, String(c), st != null ? stressWord(st) : 'Clarity', SIG.clarity, sz), 'Mental clarity ' + c,
      rg ? 'Usual ' + rg[0] + ' – ' + rg[1] : '', dl != null ? signed(dl) + ' vs usual' : '', dl != null && dl < -3 ? 'caution' : 'good', clarityText(d)));
    const s = stressOf(d), up = s && s.parts.find(p => p.v > .05);
    if (up) box.append(noticed(st < 34 ? 'Stress is calm. A short break before your first demanding task helps keep it there.' : 'Stress is up today. Short breaks and slow breathing help bring it down.', up.txt + '.'));
    const items = [['Right now', String(c), SIG.clarity]];
    if (rg) items.push(['Your usual', String(Math.round(rg[2]))]);
    if (st != null) items.push(['Stress', st + ' · ' + stressWord(st)]);
    items.push(['Last synced', lastSync()]);
    box.append(card('Details', rows(items)));
    if (DEMO.on && DEMO.stressDay && d === TODAY) box.append(headCard('Stress through the day', '0–100', ...stressChart(DEMO.stressDay)));
    box.append(headCard('Last 7 days', 'Avg ' + Math.round(avgOf(days, (x, dd) => clarityOn(dd))), bars(days, (x, dd) => clarityOn(dd), v => String(v), SIG.clarity)));
  }
  if (k === 'heart') {
    if (r.rhr == null) { box.append(card(null, el('p', 'my-stext', 'No resting heart rate for this day.'))); return; }
    const dd = r.rhr30 != null ? r.rhr - r.rhr30 : null;
    box.append(summary(sigRing(clamp(r.rhr / 100, 0, 1), String(r.rhr), 'bpm', '#ff8a7a', sz), 'Resting heart rate ' + r.rhr,
      r.rhr30 != null ? 'Usual ' + Math.round(r.rhr30) + ' bpm' : '', dd != null ? signed(dd) + ' vs usual' : '', dd != null && dd >= 3 ? 'caution' : 'good',
      dd == null ? '' : Math.abs(dd) < 1 ? 'Right at your 30-day average.' : Math.abs(Math.round(dd)) + ' bpm ' + (dd > 0 ? 'above' : 'below') + ' your 30-day average.'));
    const items = [['Resting heart rate', r.rhr + ' bpm', '#ff8a7a']];
    if (r.hrv != null) items.push(['HRV', r.hrv + ' ms']);
    if (r.resp != null) items.push(['Respiratory rate', r.resp.toFixed(1) + ' rpm']);
    items.push(['Last synced', lastSync()]);
    box.append(card('Details', rows(items)));
    box.append(headCard('Last 7 days', 'Avg ' + Math.round(avgOf(days, x => x.rhr)), bars(days, x => x.rhr, v => String(v), '#ff8a7a')));
  }
}

// ---------- Insights ----------
const INS_M = {
  hrv: {name: 'HRV', v: r => r.hrv, fmt: v => Math.round(v) + ' ms', big: v => [Math.round(v), 'ms'], color: () => css('--hrv') || '#91d5b0'},
  sleep: {name: 'Sleep', v: r => r.asleep, fmt: v => hm(v), big: v => [hm(v), ''], color: () => css('--deep') || '#7d9bff'},
  rhr: {name: 'Resting HR', v: r => r.rhr, fmt: v => Math.round(v) + ' bpm', big: v => [Math.round(v), 'bpm'], color: () => css('--rhr') || '#ff7a7a'},
  rec: {name: 'Readiness', v: r => r.recovery, fmt: v => Math.round(v) + '%', big: v => [Math.round(v), '%'], color: () => css('--gw-accent') || '#91d5b0'}
};
document.querySelectorAll('[data-ins]').forEach(b => b.addEventListener('click', () => {
  S.ins = b.dataset.ins; document.querySelectorAll('[data-ins]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); renderInsights();
}));
function renderInsights(){
  const box = $('c-ins'); if (!box) return;
  const M = INS_M[S.ins], all = windowDays(), pts = all.filter(r => M.v(r) != null);
  box.replaceChildren(); $('insLegend').replaceChildren();
  $('insCorrTitle').textContent = 'What moves your ' + (S.ins === 'hrv' ? 'HRV' : S.ins === 'rec' ? 'readiness' : S.ins === 'rhr' ? 'resting heart rate' : 'sleep');
  if (pts.length < 3) { $('insLede').textContent = 'Not enough ' + M.name + ' data yet. Import WHOOP or Apple Health in Connections.'; $('insAvg').textContent = '—'; $('insAvgLab').textContent = ''; renderCorr(); return; }
  const vals = pts.map(M.v).sort((a, b) => a - b), q1 = d3.quantile(vals, .25), q3 = d3.quantile(vals, .75), m = meanOf(vals);
  const inside = pts.filter(r => M.v(r) >= q1 && M.v(r) <= q3).length, last = pts[pts.length - 1], lv = M.v(last);
  const span = S.range ? S.range + '-day' : 'All-time';
  $('insLede').textContent = M.name + ' sat inside your usual range on ' + inside + ' of ' + pts.length + ' days. ' + (lv > q3 ? 'The latest, ' + M.fmt(lv) + ', is above it.' : lv < q1 ? 'The latest, ' + M.fmt(lv) + ', is below it.' : 'The latest, ' + M.fmt(lv) + ', is inside it.');
  const [n, u] = M.big(m); $('insAvg').textContent = n + (u ? ' ' + u : ''); $('insAvgLab').textContent = span + ' average ' + (S.ins === 'hrv' ? 'HRV' : M.name.toLowerCase());
  const color = M.color(), W = box.clientWidth || 600, H = 150, L = 6, R = 6, T = 10;
  const x = d3.scalePoint(all.map(r => r.date), [L, W - R]), lo = d3.min(vals), hi = d3.max(vals), pad = (hi - lo) * .15 || 1;
  const y = d3.scaleLinear([lo - pad, hi + pad], [T + H, T]);
  const svg = d3.select(box).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H + T + 24}`).attr('role', 'img').attr('aria-label', M.name + ' over the last ' + pts.length + ' days, usual range ' + M.fmt(q1) + ' to ' + M.fmt(q3));
  svg.append('rect').attr('x', L).attr('width', W - L - R).attr('y', y(q3)).attr('height', Math.max(1, y(q1) - y(q3))).attr('rx', 6).attr('fill', color).attr('fill-opacity', .12);
  svg.append('path').attr('d', d3.line().x(r => x(r.date)).y(r => y(M.v(r))).curve(d3.curveMonotoneX)(pts)).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 2).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
  if (pts.length <= 45) svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', r => x(r.date)).attr('cy', r => y(M.v(r))).attr('r', 2.2).attr('fill', color);
  const cur = pts.find(r => r.date === S.sel) || last;
  svg.append('circle').attr('cx', x(cur.date)).attr('cy', y(M.v(cur))).attr('r', 4.5).attr('fill', color).attr('stroke', '#1d1a16').attr('stroke-width', 2);
  const ticks = [0, 1, 2, 3].map(k => all[Math.round(k * (all.length - 1) / 3)].date);
  ticks.forEach((d, k) => svg.append('text').attr('x', x(d)).attr('y', T + H + 20).attr('text-anchor', k === 0 ? 'start' : k === 3 ? 'end' : 'middle').attr('font-size', 12).attr('fill', 'rgba(208,201,191,.7)').text(d === TODAY ? 'Today' : fmtShort(d)));
  const t = tip(box);
  svg.append('rect').attr('x', L).attr('y', T).attr('width', W - L - R).attr('height', H).attr('fill', 'transparent').style('cursor', 'pointer')
    .on('mousemove', e => { const b = box.getBoundingClientRect(), px = (e.clientX - b.left) * W / b.width, r = pts.reduce((a, p) => Math.abs(x(p.date) - px) < Math.abs(x(a.date) - px) ? p : a, pts[0]); showTip(box, t, [[fmtDay(r.date), 'd'], [M.fmt(M.v(r))]], x(r.date) * b.width / W, y(M.v(r)) * b.width / W); })
    .on('mouseleave', () => t.hidden = true);
  const lg = $('insLegend'), a = el('span', 'ins-lg'), b2 = el('span', 'ins-lg band');
  a.style.setProperty('--c', color); b2.style.setProperty('--c', color);
  a.append(el('i'), document.createTextNode('Your ' + (S.ins === 'hrv' ? 'HRV' : M.name.toLowerCase())));
  b2.append(el('i'), document.createTextNode('Usual range ' + M.fmt(q1).replace(/ (\w+)$/, '') + '–' + M.fmt(q3)));
  lg.append(a, b2);
  renderCorr();
}
// what goes with a higher or lower value of the chosen metric, over the last 90 days of your own data;
// a factor needs at least 5 days on each side, and the badge comes from the effect size (Cohen's d)
const INS_DIFF = {hrv: v => signed(Math.round(v), ' ms'), rhr: v => signed(Math.round(v), ' bpm'), rec: v => signed(Math.round(v), ' points'), sleep: v => (v >= 0 ? '+' : '−') + Math.round(Math.abs(v)) + ' min'};
function renderCorr(){
  const box = $('insCorr'); if (!box) return; box.replaceChildren();
  const M = INS_M[S.ins], rowsAll = WD.slice(-90), val = r => M.v(r);
  const sd = a => { const m = meanOf(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, a.length - 1)); };
  const out = [];
  const add = (name, inA, inB) => {
    const A = rowsAll.filter(r => val(r) != null && inA(r)).map(val), B = rowsAll.filter(r => val(r) != null && inB(r)).map(val);
    if (A.length < 5 || B.length < 5) return;
    const diff = meanOf(A) - meanOf(B), pooled = Math.sqrt(((A.length - 1) * sd(A) ** 2 + (B.length - 1) * sd(B) ** 2) / (A.length + B.length - 2)) || 1, d = Math.abs(diff) / pooled;
    out.push({name, diff, n: A.length, d, level: d >= .5 && A.length >= 15 ? 'Strong' : d >= .25 ? 'Moderate' : 'Weak'});
  };
  add('Bedtime before 23:30', r => r.bed != null && r.bed < -.5, r => r.bed != null && r.bed >= -.5);
  add('Alcohol logged', r => r.alcohol === true, r => r.alcohol === false);
  add('Hard session the day before', r => r.prevStrain != null && r.prevStrain > 14, r => r.prevStrain != null && r.prevStrain <= 10);
  if (S.ins !== 'sleep') add('7 hours or more asleep', r => r.asleep != null && r.asleep >= 420, r => r.asleep != null && r.asleep < 360);
  out.sort((a, b) => b.d - a.d);
  if (!out.length) { box.append(el('p', 'td-body muted', 'Patterns show up here once there are at least 5 days on each side of a comparison, for example 5 nights with an early bedtime and 5 without.')); return; }
  out.forEach(c => {
    const row = el('div', 'ins-frow'), good = S.ins === 'rhr' ? c.diff < 0 : c.diff > 0;
    const tx = el('div', 'ins-ftext'); tx.append(el('b', null, c.name), el('span', null, 'n=' + c.n + (c.n === 1 ? ' day' : ' days')));
    const fx = el('b', 'ins-fx ' + (Math.abs(c.diff) < .5 ? '' : good ? 'up' : 'down'), INS_DIFF[S.ins](c.diff));
    row.append(tx, fx, el('span', 'ins-lvl ' + c.level.toLowerCase(), c.level));
    row.setAttribute('aria-label', c.name + ': ' + INS_DIFF[S.ins](c.diff) + ' on average, ' + c.n + ' days, ' + c.level.toLowerCase() + ' pattern');
    box.append(row);
  });
}

// ---------- You ----------
let YOU_DATA = false;
function renderYou(){
  if (!$('you')) return;
  const signed = $('acct').textContent === 'Sign out';
  if (!YOU_DATA && $('yourData')) { $('youData').append($('yourData')); YOU_DATA = true; }
  $('youName').textContent = !SB_CFG ? 'This device' : signed ? 'Signed in' : 'Not signed in';
  $('youSub').textContent = !SB_CFG ? 'Saved in this browser' : signed ? 'Your logs, imports and chats are saved to your account.' : 'Sign in to save what you add.';
  const b = $('youSign'); b.hidden = !SB_CFG; b.textContent = signed ? 'Sign out' : 'Sign in';
  const n = [WD.length > 0, Object.keys(APPLE.days).length > 0, !!(CAL.imported || CAL.live), SHEETS.list.length > 0].filter(Boolean).length;
  $('youConn').textContent = n ? n + ' connected' : 'Nothing connected yet';
  if (!$('youCoachIco').firstChild && window.MyoCompanion) MyoCompanion.create($('youCoachIco'), {size: 36, still: true});
  if (!$('youLookIco').firstChild && window.MyoCompanion) {
    MyoCompanion.create($('youLookIco'), {size: 36, still: true});
    document.querySelectorAll('.you-looks button[data-look]').forEach(b => MyoCompanion.create(b.querySelector('.you-lookfig'), {size: 80, still: true, look: b.dataset.look}));
    paintLook();
  }
}
// Myo's look: three drawings of the torchbearer (Figma frames 1-4, 1-5, 1-6); the choice is kept in this browser.
function paintLook(){
  if (!window.MyoCompanion) return;
  const btns = [...document.querySelectorAll('.you-looks button[data-look]')];
  btns.forEach(b => { const on = b.dataset.look === MyoCompanion.look; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  $('youLookSub').textContent = 'How Myo is drawn across the app: ' + MyoCompanion.LOOKS[MyoCompanion.look].name.toLowerCase() + '.';
}
document.querySelectorAll('.you-looks button[data-look]').forEach((b, i, list) => {
  b.addEventListener('click', () => { MyoCompanion.setLook(b.dataset.look); paintLook(); });
  // arrow keys move through the three, as in any radio group
  b.addEventListener('keydown', e => {
    const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!step) return;
    e.preventDefault(); const n = list[(i + step + list.length) % list.length]; n.focus(); n.click();
  });
});
$('youSign').addEventListener('click', () => $('acct').click());
$('youIntro').addEventListener('click', () => { try { localStorage.removeItem('myo.onboarded'); } catch (e) {} if (window.MyoOnboarding) MyoOnboarding.open(); });
