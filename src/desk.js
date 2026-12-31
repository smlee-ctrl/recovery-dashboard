// ---------- desktop shell (Figma "myo-designs": Recovery, Training, CNS, Trends, Insights, Plan & Session, Strength Workout, You) ----------
// At 1100px and wider the app becomes a sidebar, a toolbar and two-column pages. Narrower screens keep the board.
// Every number on these pages comes from the same helpers the rest of the app uses; when a day has no data the page
// shows "—" or says what is missing. Sample data stays labelled by the demo bar.
var DESK_MQ = matchMedia('(min-width: 1100px)');
var DESK_PAGES = ['overview', 'physical', 'training', 'cns', 'trends', 'mind', 'perf', 'insights', 'plan', 'strength', 'memory', 'you'];
var DESK_ONLY = {insights: 'trends', plan: 'training', strength: 'training'};   // where a desk-only page lands on a narrow screen
var DESK_TITLE = {physical: 'Physical recovery', mind: 'Mindset & Performance', perf: 'Performance Readiness', overview: 'Recovery & Readiness', training: 'Training', cns: 'Central Nervous System', trends: 'Trends', insights: 'Insights', plan: 'Plan & Session', strength: 'Strength Workout', memory: 'Coach’s memory', you: 'You & Integrations'};
var DK = {range: 14, series: {rec: true, cns: true, sleep: true, hrv: true}, metric: 'hrv', span: 30, planDay: null, mgroup: null, timer: null, home: null};
const deskOn = () => document.body.classList.contains('desk-on');
const deskPage = () => deskOn() && DESK_PAGES.includes(S.view || 'overview');
VIEWS.cns = ['CNS', '']; VIEWS.insights = ['Insights', '']; VIEWS.plan = ['Plan & Session', '']; VIEWS.strength = ['Strength Workout', ''];
VIEW_BACK.page = 'you'; VIEW_BACK.apps = 'you';

// ---------- small builders ----------
const DKC = {g: '#5F7553', a: '#e0962f', r: '#e0604a', b: '#5b6be0', p: '#d94477', v: '#8a55e6', w: '#171a21'};
const dkTone = v => v == null ? null : v >= 67 ? 'g' : v >= 34 ? 'a' : 'r';
const dkWord = v => v == null ? 'No data' : visualMapping.status(v);
const dkPct = v => v == null ? '—' : Math.round(v) + '%';
const dkN = v => v == null ? '—' : String(Math.round(v));
function hx(tag, cls, ...kids){ const e = el(tag, cls); kids.flat().forEach(k => { if (k == null || k === false) return; e.append(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k); }); return e; }
function dkBtn(cls, label, fn, aria){ const b = el('button', cls, label); b.type = 'button'; if (fn) b.onclick = fn; if (aria) b.setAttribute('aria-label', aria); return b; }
function dkPill(text, tone, cls){ const p = hx('span', 'dk-pill' + (tone ? ' t-' + tone : '') + (cls ? ' ' + cls : '')); if (tone) p.append(el('i')); p.append(text); return p; }
function dkIco(name, cls){ const i = el('img', cls || 'dk-ico'); i.src = 'assets/icons/desk/' + name + '.svg'; i.alt = ''; i.setAttribute('aria-hidden', 'true'); return i; }
const DK_ICO = {memory: '<circle cx="6" cy="7" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="17" r="2"/><path d="M8 7.5 16 6.5M7 9l4 6.3M17 8l-4 7"/>', chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>', drink: '<path d="M6 3h12l-1.5 8a4.5 4.5 0 0 1-9 0z"/><path d="M12 15.5V21M8.5 21h7"/>', chart: '<path d="M4 4v16h16"/><path d="m7 14 4-4 3 3 5-6"/>'};
function dkSico(k, tone){ const s = el('span', 'dk-sico' + (tone ? ' t-' + tone : '')); const p = SESS_ICO[k] || (typeof YICO !== 'undefined' && YICO[k]) || DK_ICO[k] || (k === 'moon' ? SESS_ICO.rest : SESS_ICO.cal);
  s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; return s; }
function dkCard(cls, ...kids){ return hx('section', 'dk-card' + (cls ? ' ' + cls : ''), ...kids); }
function dkHead(title, sub, aside){ const h = hx('header', 'dk-chead', hx('div', null, hx('h2', 'dk-ctitle', title), sub ? hx('p', 'dk-csub', sub) : null)); if (aside) h.append(aside); return h; }
function dkRing(frac, num, unit, label, tone, size, numPx){
  const color = DKC[tone] || 'rgba(132,132,124,0.68)', w = dotGauge(frac == null ? 0 : frac, num, unit, label, color, {size, num: numPx});
  w.classList.add('dk-ring'); w.style.color = color; return w;
}
function dkDelta(v, unit, digits, invert){   // "+8%" style, green when the change is good
  if (v == null || !isFinite(v)) return null;
  const good = invert ? v < 0 : v > 0, r = digits ? v.toFixed(digits) : String(Math.round(v));
  return hx('span', 'dk-delta ' + (Math.abs(v) < (digits ? .05 : .5) ? 'flat' : good ? 'up' : 'down'), (v > 0 ? '+' : v < 0 ? '−' : '±') + r.replace('-', '') + (unit || ''));
}
function dkTile(label, value, unit, delta, extra){
  const v = hx('div', 'dk-tval', hx('b', null, value)); if (unit) v.append(hx('span', 'dk-tunit', unit)); if (delta) v.append(delta);
  return hx('div', 'dk-tile', hx('span', 'dk-tlab', label), v, extra || null);
}
function dkScale(frac, labels, tones){
  const bar = hx('div', 'dk-scale' + (tones === 'load' ? ' load' : ''), el('i'));
  const m = el('b'); m.style.left = (frac == null ? 0 : clamp(frac, 0, 1) * 100) + '%'; m.hidden = frac == null; bar.append(m);
  const l = hx('div', 'dk-slabs', ...labels.map((t, i) => hx('span', i === labels.length - 1 ? 'hi' : null, t)));
  return hx('div', 'dk-scalewrap', bar, l);
}
// hero: big ring on the left, a scale and two readings on the right
function dkHero(o){
  const left = hx('div', 'dk-hl', hx('div', 'dk-hlhead', hx('h2', 'dk-ctitle', o.title), o.pill || null), dkRing(o.v == null ? 0 : o.v / 100, o.v == null ? '—' : Math.round(o.v), o.v == null ? '' : o.unit || '%', o.ring, o.tone || dkTone(o.v), 176, 44));
  const right = hx('div', 'dk-hr', hx('div', 'dk-hrhead', hx('h3', null, o.scaleTitle), o.scalePill || null), hx('p', 'dk-copy', o.copy), dkScale(o.frac, o.labels, o.scaleKind), hx('div', 'dk-tiles2', ...o.tiles));
  return dkCard('dk-hero', left, el('span', 'dk-vr'), right);
}
// the four ring cards
function dkRingCard(o){
  const tone = o.tone || dkTone(o.v), box = hx('div', 'dk-rbox', dkRing(o.v == null ? 0 : o.v / 100, o.v == null ? '—' : Math.round(o.v), '', o.ringLabel || (o.v == null ? 'No data' : dkWord(o.v)), tone, 94, 22));
  const big = hx('div', 'dk-rbig', hx('b', null, o.big)); if (o.unit) big.append(hx('span', null, o.unit));
  const det = hx('div', 'dk-rdet', hx('div', 'dk-rtop', hx('h3', null, o.title), o.pill === false ? null : dkPill(o.pill || dkWord(o.v), tone)), big, hx('p', 'dk-rsub', o.sub || ''));
  const c = dkCard('dk-rcard', box, det); if (o.go) { c.classList.add('dk-click'); c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', o.title + ': open'); c.onclick = o.go; c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.go(); } }; }
  return c;
}
// the bottom card: four small readouts with a bar
function dkSubs(title, sub, pill, items, empty){
  const grid = hx('div', 'dk-subs');
  if (!items.length) grid.append(hx('p', 'dk-empty', empty || 'No data yet.'));
  items.forEach(x => {
    const bar = hx('div', 'dk-meter', el('i')); bar.firstChild.style.width = (x.frac == null ? 0 : clamp(x.frac, 0, 1) * 100) + '%';
    if (x.barColor) bar.firstChild.style.background = x.barColor; else if (x.tone) bar.firstChild.style.background = x.tone === 'a' ? 'linear-gradient(90deg,#D8A477,#A6B89A)' : x.tone === 'r' ? 'linear-gradient(90deg,#C47F72,#f59384)' : DKC[x.tone];
    grid.append(hx('div', 'dk-sub', hx('div', 'dk-subtop', hx('span', null, x.name), x.tone ? (() => { const i = el('i', 'dk-dot'); i.style.background = DKC[x.tone]; return i; })() : null),
      hx('b', 'dk-subv', x.value), bar, hx('div', 'dk-subfoot', hx('span', 't-' + (x.footTone || x.tone || 'n'), x.foot || ''), hx('span', null, x.foot2 || ''))));
  });
  return dkCard('dk-subcard', dkHead(title, sub, pill), grid);
}
function dkEmptyCard(title, text, btn){ const c = dkCard('dk-emptycard', dkHead(title)); c.append(hx('p', 'dk-empty', text)); if (btn) c.append(dkBtn('dk-btn', btn[0], btn[1])); return c; }

// ---------- data helpers ----------
const dkDate = d => pD(d).toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'});
const dkShort = d => pD(d).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', timeZone: 'UTC'});
function dkSource(){
  if (DEMO.on) return 'Sample data';
  if (IMPORT.whoop) return 'WHOOP';
  if (BUILTIN.rows.length && WD.length) return 'WHOOP export';
  if (IMPORT.apple || Object.keys(APPLE.days).length) return 'Apple Health';
  return 'No wearable data';
}
const dkHave = () => DEMO.on || WD.length > 0 || Object.keys(APPLE.days).length > 0;
const dkPrevDay = d => { const i = DAYS.indexOf(d); return i > 0 ? DAYS[i - 1] : addDays(d, -1); };
function dkWindow(n, end){ const out = []; for (let i = n - 1; i >= 0; i--) out.push(addDays(end || S.sel, -i)); return out; }
const dkSleepScore = d => { const r = BYDATE[d]; if (r && r.sleepPerf != null) return clamp(r.sleepPerf, 0, 100); const n = nightData(d); return n && n.need ? clamp(100 * n.asleep / n.need, 0, 100) : null; };
const dkCns = d => { const b = BYDATE[d] ? brainScores(d) : null; return b && b.cog != null ? b.cog : null; };
const dkSd = a => { const m = meanOf(a); return a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length) : null; };
// muscle groups the pages read readiness from
const DK_GROUPS = {
  arms: {name: 'Shoulders & Arms', chip: 'Shoulders', m: ['shoulders', 'biceps', 'triceps', 'forearms']},
  chest: {name: 'Chest & Press', chip: 'Chest', m: ['chest', 'shoulders', 'triceps']},
  core: {name: 'Core & Trunk', chip: 'Core', m: ['abdominals', 'obliques']},
  lowback: {name: 'Lower Back', chip: 'Lower back', m: ['lowerback']},
  quads: {name: 'Quads & Glutes', chip: 'Quads', m: ['quads', 'glutes', 'hipflexors']},
  post: {name: 'Hamstrings & Calves', chip: 'Posterior', m: ['hamstrings', 'calves', 'glutes']}
};
const DK_LABEL_AT = {arms: ['shoulders', 'biceps'], chest: ['chest'], core: ['abdominals'], lowback: ['lowerback'], quads: ['quads'], post: ['hamstrings', 'calves']};
const dkGroupOf = (rd, ms) => rd ? meanOf(ms.map(m => rd[m]).filter(v => v != null)) : null;
const dkLift = (rd, ex) => { if (!rd || !SHARE[ex]) return null; let s = 0, w = 0; Object.entries(SHARE[ex]).forEach(([m, k]) => { if (rd[m] != null) { s += rd[m] * k; w += k; } }); return w ? s / w : null; };
function dkCorr(xs, ys){
  const p = xs.map((x, i) => [x, ys[i]]).filter(([a, b]) => a != null && b != null && isFinite(a) && isFinite(b)); if (p.length < 8) return null;
  const mx = meanOf(p.map(q => q[0])), my = meanOf(p.map(q => q[1]));
  let n = 0, a = 0, b = 0; p.forEach(([x, y]) => { n += (x - mx) * (y - my); a += (x - mx) ** 2; b += (y - my) ** 2; });
  return a && b ? {r: n / Math.sqrt(a * b), n: p.length} : null;
}

// ---------- shell ----------
function deskShell(){
  if ($('dkSide')) return;
  const side = hx('aside', 'dk-side', hx('div', 'dk-brand', hx('a', 'dk-logo', hx('b', null, 'Myo'), hx('span', null, 'Recovery & Training')),
    dkBtn('dk-toggle', null, () => { document.body.classList.toggle('dk-mini'); try { localStorage.setItem('myo.dkmini', document.body.classList.contains('dk-mini') ? '1' : ''); } catch (e) {} }, 'Collapse sidebar')));
  side.id = 'dkSide'; side.setAttribute('aria-label', 'Myo navigation');
  side.querySelector('.dk-toggle').append(dkIco('sidebar'));
  side.querySelector('.dk-logo').href = '/app'; side.querySelector('.dk-logo').setAttribute('aria-label', 'Myo: back to Overview'); side.querySelector('.dk-logo').onclick = e => { e.preventDefault(); setView('overview'); };
  const nav = el('nav', 'dk-nav'); nav.setAttribute('aria-label', 'Pages');
  const item = (v, ico, label) => { const b = dkBtn('dk-item', null, () => setView(v)); b.dataset.dk = v; b.append(dkIco(ico), hx('span', null, label)); return b; };
  const sitem = (v, ico, label) => { const b = dkBtn('dk-item', null, () => setView(v)); b.dataset.dk = v; b.append(dkSico(ico), hx('span', null, label)); return b; };
  nav.append(hx('p', 'dk-group', 'Recovery & Readiness'), item('overview', 'heart', 'Overview'), item('physical', 'run', 'Physical'), item('trends', 'chart', 'History'),
    hx('p', 'dk-group', 'Mindset & Performance'), sitem('mind', 'memory', 'Mindset'), sitem('perf', 'chart', 'Performance readiness'),
    hx('p', 'dk-group', 'Training'), item('plan', 'calendar', 'Plan & Session'), item('strength', 'dumbbell', 'Strength Workout'), item('insights', 'doc', 'Insights'));
  const ask = dkBtn('dk-item dk-ask', null, () => setView('coach')); ask.dataset.dk = 'coach'; ask.append(dkSico('chat'), hx('span', null, 'Ask Myo'));
  const mem = dkBtn('dk-item', null, () => setView('memory')); mem.dataset.dk = 'memory'; mem.append(dkSico('memory'), hx('span', null, 'Coach’s memory'));
  nav.append(ask, mem);
  const prof = dkBtn('dk-prof', null, () => setView('you')); prof.id = 'dkProf'; prof.dataset.dk = 'you';
  const feedback = dkBtn('dk-item feedback-open', null, () => window.openFeedback(), 'Feedback');
  feedback.title = 'Feedback';
  feedback.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Z"/><path d="M8 9h8M8 13h5"/></svg><span>Feedback</span>';
  side.append(nav, el('div', 'dk-sp'), feedback, el('hr', 'dk-hr'), prof);
  document.querySelector('.gw-stage').prepend(side);
  const desk = el('div', 'dk-page'); desk.id = 'desk'; desk.hidden = true;
  desk.append(hx('div', 'dk-bar', hx('div', 'dk-btitle', hx('h1', null, ''), el('span', 'dk-bdiv'), hx('p', null, '')), hx('div', 'dk-bact')), hx('div', 'dk-grid', hx('div', 'dk-l'), hx('div', 'dk-r')));
  document.querySelector('.gw-view-heading').after(desk);
  try { if (localStorage.getItem('myo.dkmini')) document.body.classList.add('dk-mini'); } catch (e) {}
  // the explorer's home on the board, so it can go back when the screen narrows
  const ex = document.querySelector('.ns-explore'); if (ex) DK.home = {parent: ex.parentElement, next: ex.nextSibling};
  // muscle-group labels and chips for the Training page live inside the explorer
  const stage = $('nsStage'); if (stage && !$('dkMus')) { const m = el('div', 'ns-marks dk-mus'); m.id = 'dkMus'; m.setAttribute('aria-hidden', 'true'); stage.append(m); }
  const chips = $('nsChips'); if (chips && !$('dkMusChips')) { const c = el('div', 'ns-chips dk-muschips'); c.id = 'dkMusChips'; c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Muscle groups'); chips.after(c); }
}
function deskToolbar(title, sub, pill){
  const bar = document.querySelector('#desk .dk-bar');
  bar.querySelector('h1').textContent = title; bar.querySelector('p').textContent = sub || ''; bar.querySelector('.dk-bdiv').hidden = !sub;
  const act = bar.querySelector('.dk-bact'); act.replaceChildren();
  if (pill) act.append(dkPill(pill[0], pill[1] || 'g', 'dk-tpill'));
  const date = hx('div', 'dk-tpill dk-date');
  function select(d, selector='.mc-date-trigger') {
    S.sel=d;
    renderAll();
    document.querySelector('.dk-date '+selector)?.focus({preventScroll:true});
  }
  const pv = dkBtn('dk-dnav','‹',()=>select(addDays(S.sel,-1),'.dk-dnav:first-child'),'Previous day');
  const nx = dkBtn('dk-dnav','›',()=>select(addDays(S.sel,1),'.dk-dnav:last-child'),'Next day');
  const open = dkBtn('mc-date-trigger',dkDate(S.sel),()=>openMyoCalendar(S.sel,select,false));
  open.setAttribute('aria-haspopup','dialog');
  date.append(pv,open,nx);
  const bell = dkBtn('dk-bell', null, () => openPage('notify'), 'Notifications'); bell.append(dkIco('bell'));
  act.append(date, bell);
}
function deskProfile(){
  const p = $('dkProf'); if (!p) return;
  const signed = $('acct').textContent === 'Sign out', nm = meName();
  const name = nm || (!SB_CFG ? 'This device' : signed ? 'Your account' : 'Not signed in');
  const sub = DEMO.on ? 'Sample data' : signed || !SB_CFG ? 'Free plan · ' + dkSource() : 'Sign in to save';
  const ch = p.querySelector('.rx-pchev');   // the redesign's up/down chevron stays
  p.replaceChildren(hx('span', 'dk-av', initialOf() || (signed ? '•' : '?')), hx('span', 'dk-pt', hx('b', null, name), hx('span', null, sub)), ...(ch ? [ch] : []));
  p.setAttribute('aria-label', name + '. You and integrations');
}
function deskSync(){   // turn the desk shell on or off with the window width
  const on = DESK_MQ.matches;
  if (on) deskShell();
  if (on === deskOn() && (on ? $('dkSide') : true)) return false;
  document.body.classList.toggle('desk-on', on);
  if (!on) {   // back to the board: the explorer and the notes card go home
    const ex = document.querySelector('.ns-explore'); if (ex && DK.home && ex.parentElement !== DK.home.parent) DK.home.parent.insertBefore(ex, DK.home.next && DK.home.next.parentElement === DK.home.parent ? DK.home.next : DK.home.parent.firstChild);
    const nt = $('tdNotes'), board = $('board'); if (nt && board && nt.parentElement !== board) board.append(nt);
    if (DESK_ONLY[S.view]) S.view = DESK_ONLY[S.view];
  }
  return true;
}
DESK_MQ.addEventListener('change', () => { if (deskSync()) setView(S.view || 'overview'); });

// ---------- render ----------
// Compare successive renders of the same page. Never interpolate between
// unrelated metrics or across incompatible series.
function dkMetricMotion(desk) {
  const paths = desk.querySelectorAll('.rx-svg path');
  const bars = desk.querySelectorAll('.ch-cols i');
  const gauges = desk.querySelectorAll('.dgauge');
  const timing = {duration:280, easing:'cubic-bezier(.22,.7,.25,1)'};
  return () => {
    desk.querySelectorAll('.rx-svg path').forEach((path,i) => {
      const old = paths[i], d = path.getAttribute('d');
      if (!old || old === path || !d || old.getAttribute('stroke') !== path.getAttribute('stroke')) return;
      const prior = old.getAttribute('d');
      if (!prior || prior === d) return;
      if (prior.split('L').length === d.split('L').length && CSS.supports('d','path("M0 0")')) {
        path.animate([{d:'path("'+prior+'")'},{d:'path("'+d+'")'}], timing);
      } else path.animate([{opacity:.4},{opacity:1}],timing);
    });
    desk.querySelectorAll('.ch-cols i').forEach((bar,i) => {
      const height = bars[i]?.style.height;
      if (height && bar.style.height && height !== bar.style.height) bar.animate([{height},{height:bar.style.height}],timing);
    });
    desk.querySelectorAll('.dgauge').forEach((g,i) => {
      const old = gauges[i];
      if (!old || old === g || old.querySelector('.dg-lab')?.textContent !== g.querySelector('.dg-lab')?.textContent) return;
      const a = old.querySelector('.dg-on'), b = g.querySelector('.dg-on');
      if (!a || !b) return;
      g.classList.add('dg-update');
      if (a.childElementCount !== b.childElementCount) b.animate([{opacity:.5},{opacity:1}],timing);
    });
  };
}
function renderDesk(){
  if (typeof DK === 'undefined' || !DK) return;
  if (!deskOn()) { if ($('desk')) $('desk').hidden = true; return; }
  const v = S.view || 'overview', main = document.querySelector('.gw-main'), page = DESK_PAGES.includes(v);
  main.classList.toggle('dk-paged', page);
  if (typeof rxSide === 'function') rxSide();
  if (typeof chReveal === 'function') chReveal();
  if (typeof rxCoach === 'function') rxCoach();
  if (typeof rxSideMeta === 'function') rxSideMeta();
  document.querySelectorAll('#dkSide [data-dk]').forEach(b => { const cur = (typeof rxCur === 'function' && rxCur(b.dataset.dk, v)) || b.dataset.dk === v || (v === 'page' || v === 'apps') && b.dataset.dk === 'you' || v === 'session' && b.dataset.dk === 'plan' || v === 'detail' && b.dataset.dk === 'overview'; if (cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  deskProfile();
  const desk = $('desk'); desk.hidden = !page;
  clearInterval(DK.timer); DK.timer = null;
  if (!page) { dkRescue(); return; }
  const updateMetrics = desk.dataset.p === v && !matchMedia('(prefers-reduced-motion: reduce)').matches ? dkMetricMotion(desk) : null;
  desk.dataset.p = v; desk.toggleAttribute('data-rx', typeof RX_FN !== 'undefined' && !!RX_FN[v]);
  const L = desk.querySelector('.dk-l'), R = desk.querySelector('.dk-r');
  const fn = {physical: (L, R) => dkMb(L, R, 'Physical recovery', 'Sleep, HRV, resting heart rate, strain and muscles', mbRecovery), mind: (L, R) => dkMb(L, R, 'Mindset & Performance', 'Self-reported · train your mind', mdMind), perf: (L, R) => dkMb(L, R, 'Performance Readiness', 'Physical and mental, side by side', mdPerf), overview: dkRecovery, training: dkTraining, cns: dkCNS, trends: dkTrends, insights: dkInsights, plan: dkPlan, strength: dkStrength, memory: dkMemory, you: dkYou}[v];
  const rxf = typeof RX_FN !== 'undefined' && RX_FN[v];
  try { (rxf || fn)(L, R); } catch (e) { console.warn('Myo desk page', v, e); R.replaceChildren(dkEmptyCard('Something went wrong', 'This page couldn’t be drawn. Try another day or reload.')); }
  if (updateMetrics) updateMetrics();
}
// pages shared with the phone: the same builders, laid out two-wide
function dkMb(L, R, title, sub, build){
  dkLeft(L); deskToolbar(title, sub);
  const old = R.querySelector('.dk-mb'), a = document.activeElement;
  if (old && old.contains(a) && a.matches('input:not([type=checkbox]),textarea,select')) return;   // don't redraw under someone typing
  const box = el('div', 'mob-page dk-mb'); box.append(...build().filter(Boolean)); R.replaceChildren(box);
}
// explorer pages keep the same left column; other pages get a fresh one
function dkExplorer(L, layer){
  const ex = document.querySelector('.ns-explore'); if (!ex) return;
  if (ex.parentElement !== L) { L.replaceChildren(ex); requestAnimationFrame(() => { nsMarks(); if (NSX.gl && NSX.gl.resize) NSX.gl.resize(); }); }
  if (NSX.layer !== layer) {
    NSX.layer = layer; if (NSX.gl) NSX.gl.set({layers: BX_LAYERS[layer]}); nsCtlButtons();
    $('nsHint').textContent = layer === 'cns' ? 'Drag to turn · hover a region to preview' : 'Muscles coloured by readiness · drag to turn';
  }
  if (NSX.glState === 'idle') nsMount();
  deskMarks();
}
function dkRescue(){   // a page without the explorer: put it back on the board so the next explorer page can take it
  const ex = document.querySelector('.ns-explore'); if (ex && DK.home && ex.parentElement !== DK.home.parent) DK.home.parent.insertBefore(ex, DK.home.parent.firstChild);
}
function dkLeft(L){ dkRescue(); L.replaceChildren(); return L; }
// muscle-group labels on the figure (Training)
function deskMarks(){
  const box = $('dkMus'), chips = $('dkMusChips'); if (!box || !chips) return;
  const training = deskPage() && S.view === 'training';
  $('nsTitle').textContent = training ? 'Muscular system' : 'Nervous system';
  if (training) $('nsSub').textContent = 'Tap a muscle group to see today’s loading capacity.';
  if (!training) return;
  const rd = nsReadyOn(S.sel), stage = $('nsStage'), W = stage.clientWidth, H = stage.clientHeight;
  const a = NSX.gl && NSX.gl.anchors ? NSX.gl.anchors('muscles') : null, cv = NSX.gl ? NSX.gl.canvas : null;
  const off = cv ? {x: cv.getBoundingClientRect().left - stage.getBoundingClientRect().left, y: cv.getBoundingClientRect().top - stage.getBoundingClientRect().top} : {x: 0, y: 0};
  const FALL = {arms: [36, 30], chest: [56, 27], core: [52, 38], lowback: [47, 44], quads: [56, 56], post: [45, 66]};
  const SIDE = {arms: 'l', chest: 'r', core: 'r', lowback: 'l', quads: 'r', post: 'l'};
  if (box.childElementCount !== 6) {
    box.replaceChildren(); Object.keys(DK_GROUPS).forEach(id => { const b = el('button', 'ns-mark ns-' + SIDE[id]); b.type = 'button'; b.tabIndex = -1; b.dataset.id = id; b.append(el('i', 'ns-dot'), el('span', 'ns-lead'), el('span', 'ns-pill')); b.onclick = () => { DK.mgroup = DK.mgroup === id ? null : id; deskMarks(); }; box.append(b); });
  }
  [...box.children].forEach(b => {
    const id = b.dataset.id, v = dkGroupOf(rd, DK_GROUPS[id].m);
    let p = {ok: false};
    if (a) { const pts = DK_LABEL_AT[id].map(m => a[m]).filter(Boolean); if (pts.length) p = {x: meanOf(pts.map(q => q.x)) + off.x, y: meanOf(pts.map(q => q.y)) + off.y, ok: true}; }
    else if (NSX.view === 'front') p = {x: FALL[id][0] / 100 * W, y: FALL[id][1] / 100 * H, ok: true};
    b.hidden = !(p.ok && p.x > 0 && p.x < W && p.y > 0 && p.y < H); if (b.hidden) return;
    b.style.transform = `translate(${Math.round(p.x)}px,${Math.round(p.y)}px)`; b.style.setProperty('--c', v == null ? 'rgba(132,132,124,0.54)' : DKC[dkTone(v)]);
    b.classList.toggle('on', DK.mgroup === id); b.classList.toggle('dim', !!DK.mgroup && DK.mgroup !== id);
    const txt = v == null ? '—' : Math.round(v) + '%';
    b.lastChild.replaceChildren(el('span', null, DK_GROUPS[id].name), el('b', null, txt));
  });
  const ids = ['all'].concat(Object.keys(DK_GROUPS)); chips.replaceChildren();
  ids.forEach(id => {
    const v = id === 'all' ? null : dkGroupOf(rd, DK_GROUPS[id].m), b = el('button', 'ns-chip'); b.type = 'button';
    b.setAttribute('aria-pressed', String(id === 'all' ? !DK.mgroup : DK.mgroup === id));
    if (id !== 'all') { const d = el('i'); d.style.background = v == null ? 'rgba(132,132,124,0.47)' : DKC[dkTone(v)]; b.append(d); b.setAttribute('aria-label', DK_GROUPS[id].name + ', ' + (v == null ? 'no data' : Math.round(v) + '%')); }
    b.append(el('span', null, id === 'all' ? 'Overview' : DK_GROUPS[id].chip));
    b.onclick = () => { DK.mgroup = id === 'all' ? null : id; deskMarks(); };
    chips.append(b);
  });
}

// ---------- Recovery ----------
function dkRecovery(L, R){
  dkRescue(); cnsxMount(L);   // Home leads with the anatomical CNS explorer; the 3D body stays on the Nervous system and Training pages
  const d = S.sel, r = BYDATE[d], C = NSX.ctx || nsCtx(), B = C.B, yd = dkPrevDay(d), ry = BYDATE[yd];
  deskToolbar('Recovery & Readiness', dkDate(d) + ' · ' + dkSource(), [dkSource(), dkHave() ? 'g' : 'a']);
  const rec = r && r.recovery != null ? r.recovery : null, pl = dayPlan(d);
  const dRec = rec != null && ry && ry.recovery != null ? rec - ry.recovery : null;
  const hrvD = r && r.hrv != null && r.hrv30 ? 100 * (r.hrv / r.hrv30 - 1) : null, rhrD = r && r.rhr != null && r.rhr30 != null ? r.rhr - r.rhr30 : null;
  const copy = rec == null ? 'No readiness score for this day. Import WHOOP or Apple Health data to see how recovered you are.'
    : (hrvD != null ? 'HRV is ' + (hrvD >= 0 ? Math.round(hrvD) + '% above' : Math.round(-hrvD) + '% below') + ' your 30-day average' + (rhrD != null ? ' and resting heart rate is ' + (rhrD === 0 ? 'on' : Math.abs(Math.round(rhrD)) + ' bpm ' + (rhrD < 0 ? 'under' : 'over')) + ' your normal. ' : '. ') : '') + (PLAN_ADVICE[pl] || '');
  const hero = dkHero({title: 'Overall Recovery', pill: rec == null ? null : dkPill(dkWord(rec), dkTone(rec)), v: rec, ring: 'Readiness',
    scaleTitle: 'Recovery scale', scalePill: dRec == null ? null : dkPill((dRec >= 0 ? '↑ ' : '↓ ') + Math.abs(Math.round(dRec)) + ' vs yesterday', dRec >= 0 ? 'g' : 'a'),
    copy, frac: rec == null ? null : rec / 100, labels: ['Fatigued', 'Moderate', 'Recovered'],
    tiles: [dkTile('HRV (Night)', r && r.hrv != null ? String(r.hrv) : '—', 'ms', hrvD == null ? null : dkDelta(hrvD, '% vs 30d')), dkTile('Resting HR', r && r.rhr != null ? String(r.rhr) : '—', 'bpm', rhrD == null ? null : dkDelta(rhrD, ' bpm', 0, true))]});
  const n = nightData(d), ss = dkSleepScore(d), st = stressOf(d), sv = st ? st.value / 3 * 100 : null, sw = st ? stressLabel(st.value) : null;
  const ssTone = ss == null ? null : ss >= 85 ? 'b' : ss >= 70 ? 'g' : 'a', ssWord = ss == null ? 'No data' : ss >= 85 ? 'Optimal' : ss >= 70 ? 'Good' : 'Short';
  const cards = hx('div', 'dk-quad',
    dkRingCard({title: 'Sleep', v: ss, tone: ssTone, ringLabel: ssWord, pill: ssWord, big: n ? hm(n.asleep) : '—', sub: n ? [n.deep != null ? 'Deep ' + hm(n.deep) : null, n.rem != null ? 'REM ' + hm(n.rem) : null].filter(Boolean).join(' · ') || n.src : 'No sleep recorded', go: () => setView('detail', 'sleep')}),
    dkRingCard({title: 'CNS', v: C.sc.overview, big: dkN(C.sc.overview), unit: C.sc.overview == null ? '' : ' / 100', sub: B ? 'Autonomic ' + dkPct(B.s.auto) + ' · Motor ' + dkPct(B.s.motor) : 'Needs that morning’s HRV and sleep', go: () => setView('cns')}),
    dkRingCard({title: 'Mental Clarity', v: B ? B.s.focus : null, tone: B && B.s.focus != null ? (B.s.focus >= 67 ? 'p' : 'a') : null, big: dkN(B ? B.s.focus : null), unit: B && B.s.focus != null ? ' / 100' : '', sub: B ? 'Focus & drive · Memory ' + dkPct(B.s.memory) : 'Needs that night’s sleep', go: () => setView('detail', 'clarity')}),
    dkRingCard({title: 'Stress', v: sv, tone: sv == null ? null : 'v', ringLabel: sw ? stressWord(sv) : 'No data', pill: sw ? stressWord(sv) : 'No data', big: sw || '—', unit: sw ? ' load' : '', sub: st ? 'Stress ' + st.value.toFixed(1) + ' / 3 · ' + stressWhy(st).replace(/\.$/, '') : 'Needs HRV and resting HR'}));
  const rd = C.ready, groups = [['quads', 'Quads & Glutes'], ['chest', 'Chest & Press'], ['postc', 'Posterior Chain'], ['lowback', 'Lower Back']];
  const GM = {quads: ['quads', 'glutes'], chest: ['chest', 'shoulders', 'triceps'], postc: ['hamstrings', 'glutes', 'calves'], lowback: ['lowerback']};
  const items = rd ? groups.map(([k, name]) => { const v = dkGroupOf(rd, GM[k]); return {name, value: dkPct(v), frac: v == null ? 0 : v / 100, tone: dkTone(v), foot: dkWord(v), foot2: v == null ? '' : v >= 67 ? 'Ready' : v >= 34 ? 'Go easy' : 'Rest'}; }) : [];
  const ready = items.filter(x => x.tone === 'g').length;
  R.replaceChildren(hero, cards, dkSubs('Muscle & Lift Recovery', 'Regional readiness for today’s session', rd ? dkPill(ready + ' of 4 ready to load', ready === 4 ? 'g' : 'a') : null, items, 'Muscle readiness needs your training from the week before. Log a lift or import WHOOP.'));
}

// ---------- Training ----------
function dkTraining(L, R){
  dkExplorer(L, 'muscles');
  const d = S.sel, r = BYDATE[d], rd = nsReadyOn(d), e = effSession(d), zs = zonesFor((maxHrOf() || {}).v);
  const musc = rd ? meanOf(MUS.map(m => rd[m]).filter(v => v != null)) : null;
  // daily strain against your own last 30 days
  const prior = priorOf(d, x => BYDATE[x] && BYDATE[x].strain != null ? BYDATE[x].strain : null);
  const lo = prior.length >= 5 ? pctl(prior, .25) : null, hi = prior.length >= 5 ? pctl(prior, .75) : null, sToday = r && r.strain != null ? r.strain : null;
  const sum = (a, b) => dkWindow(7, addDays(d, -a)).map(x => BYDATE[x] && BYDATE[x].strain).filter(v => v != null);
  const wk = sum(0), wkSum = wk.length ? wk.reduce((s, x) => s + x, 0) : null;
  const ch = [7, 14, 21].map(k => sum(k)).filter(a => a.length >= 4).map(a => a.reduce((s, x) => s + x, 0) / a.length * 7), chronic = ch.length ? meanOf(ch.concat(wkSum != null ? [wkSum] : [])) : null;
  const acwr = wkSum != null && chronic ? wkSum / chronic : null, acWord = acwr == null ? '' : acwr > 1.3 ? 'High' : acwr < 0.8 ? 'Low' : 'Sweet spot';
  const pl = dayPlan(d), tone = dkTone(musc);
  deskToolbar('Training', dkDate(d) + ' · ' + (pl ? PLAN_WORD[pl] : 'No readiness score'), [musc == null ? 'No muscle data' : Math.round(musc) + '% ready', tone || 'a']);
  const best = rd ? Object.entries(DK_GROUPS).map(([k, g]) => [g.name, dkGroupOf(rd, g.m)]).filter(x => x[1] != null).sort((a, b) => b[1] - a[1]) : [];
  const copy = !rd ? 'Muscle readiness needs your training from the week before. Log a lift or import WHOOP to see it.'
    : best[0][0] + ' are the freshest at ' + Math.round(best[0][1]) + '%' + (best.length > 1 ? '; ' + best[best.length - 1][0].toLowerCase() + ' are the most loaded at ' + Math.round(best[best.length - 1][1]) + '%.' : '.') + (pl ? ' ' + PLAN_ADVICE[pl] : '');
  const hero = dkHero({title: 'Training Readiness', pill: musc == null ? null : dkPill(musc >= 67 ? 'Primed' : musc >= 34 ? 'Moderate' : 'Loaded', musc >= 67 ? 'a' : 'r'), v: musc, ring: 'Muscles', tone: 'a',
    scaleTitle: 'Daily strain', scalePill: lo != null ? dkPill(lo.toFixed(1) + ' – ' + hi.toFixed(1) + ' usual', 'a') : null,
    copy, frac: sToday == null ? null : sToday / 21, labels: ['Low', 'Usual', 'Overreach'], scaleKind: 'load',
    tiles: [dkTile('Weekly Load', wkSum == null ? '—' : wkSum.toFixed(0), 'strain', wkSum != null && chronic ? dkDelta(100 * (wkSum / chronic - 1), '% vs avg') : null),
      dkTile('Acute : Chronic', acwr == null ? '—' : acwr.toFixed(2), '', acwr == null ? null : hx('span', 'dk-delta ' + (acWord === 'Sweet spot' ? 'up' : 'down'), acWord))]});
  const liftCard = (ex, title) => { const v = dkLift(rd, ex), sub = rd ? Object.entries(SHARE[ex]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([m]) => MNAME[m] + ' ' + dkPct(rd[m])).join(' · ') : 'Needs your recent training';
    return dkRingCard({title, v, ringLabel: v == null ? 'No data' : v >= 80 ? 'Prime' : v >= 67 ? 'Ready' : v >= 34 ? 'Moderate' : 'Fatigued', pill: v == null ? 'No data' : v >= 80 ? 'Heavy' : v >= 67 ? 'Normal' : v >= 34 ? 'Moderate' : 'Light', big: dkN(v), unit: v == null ? '' : ' / 100', sub}); };
  const z2 = zs ? zs[1] : null;
  const cards = hx('div', 'dk-quad', liftCard('squat', 'Squat'), liftCard('bench', 'Bench'), liftCard('deadlift', 'Deadlift'),
    dkRingCard({title: 'Conditioning', v: r ? r.recovery : null, tone: 'b', ringLabel: r && r.recovery != null ? (pl === 'full' ? 'Ready' : 'Steady') : 'No data', pill: 'Aerobic', big: pl === 'full' ? 'Any zone' : pl ? 'Zone 2' : '—', sub: z2 ? 'Zone 2 · ' + z2.lo + '–' + z2.hi + ' bpm' : 'Add your max heart rate for zones', go: () => setView('plan')}));
  let plan;
  if (!e) plan = dkEmptyCard('Today’s Session Plan', 'No plan for this week yet. Set up your week to get a session for each day.', ['Plan your week', () => setView('plan')]);
  else if (e.T.kind === 'rest') plan = dkEmptyCard('Today’s Session Plan', 'Rest day. A 20 minute walk is plenty.', ['Open the week', () => setView('plan')]);
  else {
    const items = e.T.kind === 'strength' ? (e.T.ex || []).slice(0, 4).map(k => { const x = DEFX[k] || DEFX.other, v = dkLift(rd, SHARE[k] ? k : 'other'); return {name: exName(k), value: Math.max(1, x.s + e.sets) + ' × ' + x.r, frac: v == null ? 0 : v / 100, tone: dkTone(v), foot: 'Rest ' + mmss(x.rest), foot2: x.bw ? 'Bodyweight' : ''}; })
      : blocksFor(e).slice(0, 4).map(b => ({name: b.n, value: b.min + ' min', frac: b.min / e.mins, barColor: ZCOL[b.z], tone: b.z >= 4 ? 'p' : b.z === 3 ? 'a' : b.z === 2 ? 'g' : 'b', foot: 'Z' + b.z, foot2: zs ? zRange(zs[b.z - 1]) + ' bpm' : ''}));
    plan = dkSubs('Today’s Session Plan', e.name + (e.ad ? ' · ' + e.ad.title : ''), dkPill(e.mins + ' min · ' + (e.T.kind === 'strength' ? 'Strength' : {1: 'Very easy', 2: 'Easy', 3: 'Steady', 4: 'Hard'}[e.zone] || 'Easy'), 'g'), items);
    plan.classList.add('dk-click'); plan.tabIndex = 0; plan.setAttribute('role', 'button'); plan.setAttribute('aria-label', 'Open ' + e.name);
    plan.onclick = () => setView(e.T.kind === 'strength' && d === TODAY ? 'strength' : 'plan');
  }
  R.replaceChildren(hero, cards, plan);
}

// ---------- CNS ----------
function dkCNS(L, R){
  dkExplorer(L, 'cns');
  const d = S.sel, r = BYDATE[d], C = NSX.ctx || nsCtx(), B = C.B, v = C.sc.overview, vy = C.scY.overview, dv = v != null && vy != null ? v - vy : null;
  const auto = B ? B.s.auto : null, para = auto == null ? '' : auto >= 60 ? 'Parasympathetic dominant' : auto >= 40 ? 'Balanced' : 'Sympathetic leaning';
  deskToolbar('Nervous system', dkDate(d) + (para ? ' · ' + para : ''), [v == null ? 'No CNS data' : Math.round(v) + '% CNS', dkTone(v) || 'a']);
  const regs = ['brain', 'cervical', 'thoracic', 'lumbar'].map(id => [id, C.sc[id]]).filter(x => x[1] != null).sort((a, b) => a[1] - b[1]);
  const copy = v == null ? 'CNS readiness needs that morning’s HRV, resting heart rate and sleep.' : 'CNS readiness is ' + Math.round(v) + '%.' + (regs.length ? ' ' + NS_LONG[regs[0][0]] + ' is the slowest to recover at ' + Math.round(regs[0][1]) + '%' + (regs.length > 1 ? ', ' + NS_LONG[regs[regs.length - 1][0]].toLowerCase() + ' the freshest at ' + Math.round(regs[regs.length - 1][1]) + '%.' : '.') : '');
  const hrvD = r && r.hrv != null && r.hrv30 ? 100 * (r.hrv / r.hrv30 - 1) : null;
  const tap = typeof rowsOn === 'function' ? rowsOn('tap_tests', d).sort((a, b) => a.ts < b.ts ? 1 : -1)[0] : null, tb = typeof tapBaseline === 'function' ? tapBaseline(d) : null;
  const hero = dkHero({title: 'CNS Readiness', pill: v == null ? null : dkPill(dkWord(v), dkTone(v)), v, ring: 'CNS', scaleTitle: 'Neural recovery scale', scalePill: dv == null ? null : dkPill((dv >= 0 ? '↑ ' : '↓ ') + Math.abs(Math.round(dv)) + ' vs yesterday', dv >= 0 ? 'g' : 'a'),
    copy, frac: v == null ? null : v / 100, labels: ['Fatigued', 'Steady', 'Recovered'],
    tiles: [dkTile('HRV (RMSSD)', r && r.hrv != null ? String(r.hrv) : '—', 'ms', hrvD == null ? null : dkDelta(hrvD, '% vs 30d')),
      dkTile('Tap test', tap ? String(tap.taps) : '—', tap ? 'taps / 10 s' : '', tap && tb ? dkDelta(tap.taps - tb, ' vs 4 wk') : null, tap ? null : hx('span', 'dk-tfoot', 'No tap test logged today'))]});
  const sv = stressOn(d);
  const cards = hx('div', 'dk-quad',
    dkRingCard({title: 'Autonomic', v: auto, pill: auto == null ? 'No data' : auto >= 60 ? 'Balanced' : auto >= 40 ? 'Mixed' : 'Strained', big: dkN(auto), unit: auto == null ? '' : ' / 100', sub: auto == null ? 'Needs HRV and resting HR' : para}),
    dkRingCard({title: 'Motor Drive', v: B ? B.s.motor : null, tone: B && B.s.motor != null ? 'a' : null, pill: B && B.s.motor != null ? (B.s.motor >= 67 ? 'Strong' : B.s.motor >= 34 ? 'Steady' : 'Low') : 'No data', big: dkN(B ? B.s.motor : null), unit: B && B.s.motor != null ? ' / 100' : '', sub: r && r.prevStrain != null ? 'Deep sleep after strain ' + r.prevStrain.toFixed(1) : 'Deep sleep against your usual'}),
    dkRingCard({title: 'Cognitive Focus', v: B ? B.s.focus : null, tone: B && B.s.focus != null ? 'p' : null, pill: B && B.s.focus != null ? (B.s.focus >= 67 ? 'Clear' : B.s.focus >= 34 ? 'Steady' : 'Foggy') : 'No data', big: dkN(B ? B.s.focus : null), unit: B && B.s.focus != null ? ' / 100' : '', sub: B && B.s.memory != null ? 'Memory ' + dkPct(B.s.memory) + ' · Body clock ' + dkPct(B.s.clock) : 'Sleep timing and debt'}),
    dkRingCard({title: 'Sympathetic', v: sv, tone: sv == null ? null : 'v', ringLabel: sv == null ? 'No data' : stressWord(sv), pill: sv == null ? 'No data' : stressWord(sv), big: dkN(sv), unit: sv == null ? '' : ' / 100', sub: sv == null ? 'Needs HRV and resting HR' : stressWhy(stressOf(d)).replace(/\.$/, '')}));
  const items = [['brain', 'Brain'], ['cervical', 'Cervical'], ['thoracic', 'Thoracic'], ['lumbar', 'Lumbar & Sacral']].map(([id, name]) => { const x = C.sc[id]; return {name, value: dkPct(x), frac: x == null ? 0 : x / 100, tone: dkTone(x), foot: dkWord(x), foot2: x == null ? '' : x >= 67 ? 'Ready' : x >= 34 ? 'Watch' : 'Deload'}; });
  const rec = items.filter(x => x.tone && x.tone !== 'g').length;
  R.replaceChildren(hero, cards, dkSubs('Spinal & Pathway Status', 'Regional neural recovery across segments · estimates', items.some(x => x.tone) ? dkPill(rec ? nOf(rec, 'region') + ' recovering' : 'All regions ready', rec ? 'a' : 'g') : null, items));
}

// ---------- Trends ----------
function dkTrends(L, R){
  const n = DK.range, ds = dkWindow(n), end = S.sel;
  const prior = d => priorOf(d, x => BYDATE[x] ? BYDATE[x].recovery : null);
  const ser = {rec: d => BYDATE[d] ? BYDATE[d].recovery : null, cns: dkCns, sleep: dkSleepScore, hrv: d => BYDATE[d] ? BYDATE[d].hrv : null};
  const vals = Object.fromEntries(Object.entries(ser).map(([k, f]) => [k, ds.map(f)]));
  const comp = ds.map((d, i) => { const a = [vals.rec[i], vals.cns[i], vals.sleep[i]].filter(v => v != null); return a.length ? meanOf(a) : null; });
  const have = a => a.filter(v => v != null), avg = a => have(a).length ? meanOf(have(a)) : null;
  deskToolbar('Recovery history', dkShort(ds[0]) + ' – ' + dkShort(end) + ' · ' + n + '-day window', [avg(comp) == null ? 'No data' : 'Composite ' + Math.round(avg(comp)), dkTone(avg(comp)) || 'a']);
  // left: chart
  dkLeft(L);
  const seg = hx('div', 'dk-seg'); [7, 14, 30, 90].forEach(k => { const b = dkBtn(null, k + 'D', () => { DK.range = k; renderDesk(); }); b.setAttribute('aria-pressed', String(DK.range === k)); seg.append(b); });
  const SN = {rec: ['Recovery', 'g'], cns: ['CNS', 'a'], sleep: ['Sleep', 'b'], hrv: ['HRV', 'p']};
  const pills = hx('div', 'dk-spills'); Object.entries(SN).forEach(([k, [t, tone]]) => { const b = dkBtn('dk-pill t-' + tone + ' dk-toggle-pill', null, () => { DK.series[k] = !DK.series[k]; renderDesk(); }); b.append(el('i'), t); b.setAttribute('aria-pressed', String(DK.series[k])); pills.append(b); });
  const base = meanOf(prior(ds[0]));
  const chart = dkChart(ds, Object.entries(SN).filter(([k]) => DK.series[k]).map(([k, [t, tone]]) => ({k, name: t, color: DKC[tone], vals: vals[k], unit: k === 'hrv' ? ' ms' : '%'})), {base, lo: 0, hi: 100, area: 'rec'});
  const green = have(vals.rec).filter(v => v >= 67).length, days = have(vals.rec).length;
  let streak = 0, best = 0, bestEnd = null; ds.forEach((d, i) => { if (vals.rec[i] != null && vals.rec[i] >= 67) { streak++; if (streak > best) { best = streak; bestEnd = i; } } else streak = 0; });
  const hrvNow = avg(vals.hrv), hrvPrior = meanOf(priorOf(ds[0], x => BYDATE[x] ? BYDATE[x].hrv : null));
  L.append(dkCard('dk-trendcard',
    hx('h2', 'dk-display', n + '-Day Trends'), hx('p', 'dk-csub', 'Recovery, CNS, sleep and HRV against your 30-day baseline.'),
    hx('div', 'dk-ctl', seg, pills),
    hx('div', 'dk-chartbox', hx('div', 'dk-chhead', hx('b', null, 'Composite readiness (0–100)'), hx('span', null, 'Daily scores · ' + dkShort(ds[0]) + ' – ' + dkShort(end))), chart),
    hx('div', 'dk-tiles3', dkTile('Green Days', days ? green + ' / ' + days : '—', '', null, hx('span', 'dk-tfoot t-g', days ? Math.round(100 * green / days) + '% in the green' : 'No readiness data')),
      dkTile('Best Streak', best ? nOf(best, 'day') : '—', '', null, hx('span', 'dk-tfoot', best ? dkShort(ds[bestEnd - best + 1]) + ' – ' + dkShort(ds[bestEnd]) : 'No green days yet')),
      dkTile('HRV Delta', hrvNow != null && hrvPrior != null ? (hrvNow - hrvPrior >= 0 ? '+' : '−') + Math.abs(Math.round(hrvNow - hrvPrior)) + ' ms' : '—', '', null, hx('span', 'dk-tfoot t-g', 'vs the 30 days before')))));
  // right
  const c = avg(comp), h1 = avg(comp.slice(0, Math.floor(n / 2))), h2 = avg(comp.slice(Math.floor(n / 2))), dm = h1 != null && h2 != null ? h2 - h1 : null;
  const trend = dm == null ? null : dm > 2 ? ['Trending up', 'g'] : dm < -2 ? ['Trending down', 'a'] : ['Holding steady', 'b'];
  const recA = avg(vals.rec), recP = base;
  const copy = c == null ? 'Not enough days in this window to show a trend.' : 'Recovery averaged ' + Math.round(recA) + (recP != null ? ', ' + (recA >= recP ? 'above' : 'below') + ' your 30-day baseline of ' + Math.round(recP) : '') + '.' + (hrvNow != null && hrvPrior != null ? ' HRV is ' + (hrvNow >= hrvPrior ? 'up ' : 'down ') + Math.abs(Math.round(hrvNow - hrvPrior)) + ' ms on the month before.' : '');
  const hero = dkHero({title: n + '-Day Momentum', pill: trend ? dkPill(trend[0], trend[1]) : null, v: c, ring: 'Composite', scaleTitle: 'Trend trajectory', scalePill: dm == null ? null : dkPill((dm >= 0 ? '↑ ' : '↓ ') + Math.abs(Math.round(dm)) + ' over ' + n + 'd', dm >= 0 ? 'g' : 'a'),
    copy, frac: dm == null ? null : clamp(.5 + dm / 30, 0, 1), labels: ['Declining', 'Baseline', 'Peaking'],
    tiles: [dkTile(n + 'd Avg Recovery', recA == null ? '—' : String(Math.round(recA)), '%', recA != null && recP != null ? dkDelta(recA - recP, ' vs 30d') : null), dkTile(n + 'd Avg HRV', hrvNow == null ? '—' : String(Math.round(hrvNow)), 'ms', hrvNow != null && hrvPrior != null ? dkDelta(hrvNow - hrvPrior, ' ms') : null)]});
  const sl = ds.map(d => nightData(d)).filter(Boolean), beds = ds.map(d => BYDATE[d] && BYDATE[d].bed).filter(v => v != null), bsd = dkSd(beds);
  const cn = have(vals.cns), csd = dkSd(cn), stv = have(ds.map(stressOn));
  const cards = hx('div', 'dk-quad',
    dkRingCard({title: 'Recovery Avg', v: recA, ringLabel: recA == null ? 'No data' : dkWord(recA), pill: recA != null && recP != null ? (recA - recP >= 0 ? '↑ ' : '↓ ') + Math.abs(Math.round(recA - recP)) : false, big: dkPct(recA), sub: days ? green + ' of ' + days + ' days in the green' : 'No readiness data'}),
    dkRingCard({title: 'Sleep Consistency', v: avg(vals.sleep), tone: 'b', ringLabel: bsd == null ? 'No data' : bsd < .5 ? 'Steady' : bsd < 1 ? 'Variable' : 'Irregular', pill: false, big: sl.length ? hm(meanOf(sl.map(x => x.asleep))) : '—', sub: bsd == null ? 'Needs three or more bedtimes' : 'Bedtime varies by ' + Math.round(bsd * 60) + ' min'}),
    dkRingCard({title: 'CNS Stability', v: avg(vals.cns), tone: 'a', ringLabel: csd == null ? 'No data' : csd < 8 ? 'Resilient' : csd < 15 ? 'Variable' : 'Volatile', pill: false, big: dkN(avg(vals.cns)), unit: cn.length ? ' / 100' : '', sub: csd == null ? 'Needs more days' : 'Day-to-day spread ±' + Math.round(csd)}),
    dkRingCard({title: 'Stress Load', v: stv.length ? meanOf(stv) : null, tone: 'v', ringLabel: stv.length ? stressWord(meanOf(stv)) : 'No data', pill: false, big: stv.length ? stressWord(meanOf(stv)) + ' avg' : '—', sub: stv.length ? 'Estimated from HRV, resting HR and sleep debt' : 'Needs HRV and resting HR'}));
  const top = (arr, f) => { let bi = -1, bv = null; arr.forEach((v, i) => { if (v != null && (bv == null || f(v, bv))) { bv = v; bi = i; } }); return bi < 0 ? null : {v: bv, d: ds[bi]}; };
  const pk = top(vals.rec, (a, b) => a > b), lw = top(vals.rec, (a, b) => a < b), bs = top(ds.map(d => { const x = nightData(d); return x ? x.asleep : null; }), (a, b) => a > b), hh = top(vals.hrv, (a, b) => a > b);
  const hl = [pk && {name: 'Peak Recovery', value: pk.v + '%', frac: pk.v / 100, tone: 'g', foot: dkShort(pk.d), foot2: 'High'},
    bs && {name: 'Best Sleep', value: hm(bs.v), frac: 1, tone: 'b', foot: dkShort(bs.d), foot2: 'Longest night'},
    hh && {name: 'HRV High', value: hh.v + ' ms', frac: 1, tone: 'g', foot: dkShort(hh.d), foot2: hrvPrior ? signed(hh.v - hrvPrior, ' ms') : ''},
    lw && {name: 'Watch: Low Day', value: lw.v + '%', frac: lw.v / 100, tone: dkTone(lw.v), foot: dkShort(lw.d), foot2: 'Lowest'}].filter(Boolean);
  const pos = hl.length - (lw ? 1 : 0);
  R.replaceChildren(hero, cards, dkSubs(n + '-Day Highlights', 'Notable peaks and days to watch', hl.length ? dkPill(pos + ' positive · ' + (hl.length - pos) + ' watch', 'g') : null, hl, 'No days with data in this window.'));
}
// line chart with a hover readout; o.area names the series that gets a fill
function dkChart(ds, series, o){
  const W = 460, H = 420, P = {l: 30, r: 12, t: 16, b: 30}, wrap = el('div', 'dk-chart');
  const all = series.flatMap(s => s.vals.filter(v => v != null));
  if (all.length < 2) { wrap.append(hx('p', 'dk-empty', 'Not enough days in this window to draw a chart.')); return wrap; }
  const lo = o.lo != null ? Math.min(o.lo, ...all) : Math.min(...all), hi = o.hi != null ? Math.max(o.hi, ...all) : Math.max(...all), span = hi - lo || 1;
  const X = i => P.l + i * (W - P.l - P.r) / Math.max(1, ds.length - 1), Y = v => P.t + (H - P.t - P.b) * (1 - (v - lo) / span);
  const svg = sv('svg', {viewBox: `0 0 ${W} ${H}`, class: 'dk-svg', role: 'img', 'aria-label': series.map(s => s.name).join(', ') + ' over ' + ds.length + ' days'});
  const ticks = o.ticks || [25, 50, 75, 100].filter(t => t >= lo && t <= hi);
  ticks.forEach(t => { svg.append(sv('line', {x1: P.l, x2: W - P.r, y1: Y(t), y2: Y(t), class: 'dk-gl'})); const tx = sv('text', {x: P.l - 8, y: Y(t) + 4, class: 'dk-ax', 'text-anchor': 'end'}); tx.textContent = t; svg.append(tx); });
  const lab = [0, .25, .5, .75, 1].map(f => Math.round(f * (ds.length - 1))).filter((v, i, a) => a.indexOf(v) === i);
  lab.forEach(i => { const tx = sv('text', {x: X(i), y: H - 8, class: 'dk-ax' + (i === ds.length - 1 ? ' on' : ''), 'text-anchor': i === 0 ? 'start' : i === ds.length - 1 ? 'end' : 'middle'}); tx.textContent = dkShort(ds[i]); svg.append(tx); });
  if (o.band) { const [a, b] = o.band; svg.append(sv('rect', {x: P.l, y: Y(b), width: W - P.l - P.r, height: Math.max(1, Y(a) - Y(b)), class: 'dk-band'})); }
  if (o.base != null) { const by = Y(o.base); svg.append(sv('line', {x1: P.l, x2: W - P.r, y1: by, y2: by, class: 'dk-baseline'})); }
  const path = pts => { let d = ''; pts.forEach((p, k) => { if (!k) d = `M${p.x},${p.y}`; else { const q = pts[k - 1], m = (q.x + p.x) / 2; d += ` C${m},${q.y} ${m},${p.y} ${p.x},${p.y}`; } }); return d; };
  series.forEach(s => {
    const pts = s.vals.map((v, i) => v == null ? null : {x: X(i), y: Y(v)}).filter(Boolean); if (pts.length < 2) return;
    if (o.area === s.k) { const g = 'dkg' + s.k + (DG_N++); const defs = sv('defs'); defs.innerHTML = `<linearGradient id="${g}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".14"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient>`; svg.append(defs);
      svg.append(sv('path', {d: path(pts) + ` L${pts[pts.length - 1].x},${H - P.b} L${pts[0].x},${H - P.b} Z`, fill: `url(#${g})`})); }
    if (o.dots === s.k) s.vals.forEach((v, i) => { if (v != null) svg.append(sv('circle', {cx: X(i), cy: Y(v), r: 2.4, fill: s.color, opacity: .8})); });
    svg.append(sv('path', {d: path(o.smooth && o.smooth[s.k] ? o.smooth[s.k].map((v, i) => v == null ? null : {x: X(i), y: Y(v)}).filter(Boolean) : pts), class: 'dk-line', stroke: s.color}));
    const lp = pts[pts.length - 1]; svg.append(sv('circle', {cx: lp.x, cy: lp.y, r: 4, fill: s.color, class: 'dk-end'}));
  });
  (o.notes || []).forEach(nt => { const x = X(nt.i), y = Y(nt.v); svg.append(sv('circle', {cx: x, cy: y, r: 4.5, class: 'dk-note', stroke: nt.color})); });
  if (o.base != null && o.baseLabel !== false) { const t = hx('span', 'dk-basetag', '30d baseline · ' + Math.round(o.base) + (o.baseUnit || '%')); t.style.top = (Y(o.base) / H * 100) + '%'; wrap.append(t); }
  (o.notes || []).forEach(nt => { const t = hx('span', 'dk-notetag t-' + nt.tone, hx('b', null, nt.text), nt.sub ? ' ' + nt.sub : ''); t.style.left = (X(nt.i) / W * 100) + '%'; t.style.top = (Y(nt.v) / H * 100) + '%'; t.classList.add(nt.below ? 'below' : 'above'); wrap.append(t); });
  // hover
  const tip = el('div', 'dk-tip'); tip.hidden = true; const vline = sv('line', {class: 'dk-vline', y1: P.t, y2: H - P.b}); vline.style.display = 'none'; svg.append(vline);
  const show = i => { vline.setAttribute('x1', X(i)); vline.setAttribute('x2', X(i)); vline.style.display = '';
    tip.replaceChildren(hx('b', null, dkDate(ds[i])), hx('div', 'dk-tiprow', ...series.map(s => hx('span', null, hx('small', null, s.name), (() => { const v = hx('em', null, s.vals[i] == null ? '—' : Math.round(s.vals[i]) + s.unit), sw = el('i', 'ch-sw'); sw.style.background = s.color; v.prepend(sw); return v; })()))));
    tip.hidden = false; tip.style.left = clamp(X(i) / W * 100, 18, 82) + '%'; };
  svg.addEventListener('pointermove', ev => { const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width; show(clamp(Math.round((x - P.l) / ((W - P.l - P.r) / Math.max(1, ds.length - 1))), 0, ds.length - 1)); });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; vline.style.display = 'none'; });
  svg.setAttribute('tabindex', '0'); let ki = ds.length - 1;
  svg.addEventListener('focus', () => show(ki)); svg.addEventListener('blur', () => { tip.hidden = true; vline.style.display = 'none'; });
  svg.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); ki = clamp(ki + (ev.key === 'ArrowLeft' ? -1 : 1), 0, ds.length - 1); show(ki); } });
  wrap.append(svg, tip, chTable(series.map(s => s.name).join(', ') + ' by day', ds, series.map(s => Object.assign({}, s, {unit: s.unit || ''})), v => Math.round(v)));
  return wrap;
}

// ---------- Insights ----------
const DK_MET = {
  hrv: {name: 'HRV', long: 'HRV', unit: 'ms', f: d => BYDATE[d] ? BYDATE[d].hrv : null, good: 1},
  sleep: {name: 'Sleep', long: 'sleep', unit: 'h', f: d => { const n = nightData(d); return n ? n.asleep / 60 : null; }, good: 1, fmt: v => hm(v * 60)},
  rhr: {name: 'Resting HR', long: 'resting heart rate', unit: 'bpm', f: d => BYDATE[d] ? BYDATE[d].rhr : null, good: -1},
  rec: {name: 'Readiness', long: 'readiness', unit: '%', f: d => BYDATE[d] ? BYDATE[d].recovery : null, good: 1}
};
function dkInsights(L, R){
  const M = DK_MET[DK.metric], n = DK.span, ds = dkWindow(n), vals = ds.map(M.f), have = vals.filter(v => v != null);
  const fmt = v => v == null ? '—' : M.fmt ? M.fmt(v) : String(Math.round(v)), u = M.fmt ? '' : M.unit;
  const avgV = have.length ? meanOf(have) : null, rg = have.length >= 5 ? [pctl(have, .25), pctl(have, .75)] : null;
  const today = vals[vals.length - 1], inR = rg && today != null ? today >= rg[0] && today <= rg[1] : null;
  const prevAvg = meanOf(dkWindow(n, addDays(ds[0], -1)).map(M.f).filter(v => v != null));
  deskToolbar('Insights', 'Last ' + n + ' days · ' + M.name + ' ' + fmt(avgV) + (u ? ' ' + u : '') + ' avg', [avgV != null && prevAvg != null ? M.name + ' ' + signed(M.fmt ? (avgV - prevAvg) * 60 : avgV - prevAvg, M.fmt ? ' min' : ' ' + M.unit) : M.name, 'g']);
  dkLeft(L);
  const tabs = hx('div', 'dk-tabs'); Object.entries(DK_MET).forEach(([k, m]) => { const b = dkBtn(null, m.name, () => { DK.metric = k; renderDesk(); }); b.setAttribute('aria-pressed', String(DK.metric === k)); tabs.append(b); });
  const seg = hx('div', 'dk-seg sm'); [30, 90].forEach(k => { const b = dkBtn(null, k + ' d', () => { DK.span = k; renderDesk(); }); b.setAttribute('aria-pressed', String(DK.span === k)); seg.append(b); });
  const sm = vals.map((v, i) => { const w = vals.slice(Math.max(0, i - 6), i + 1).filter(x => x != null); return w.length >= 3 ? meanOf(w) : null; });
  let hiI = -1, loI = -1; vals.forEach((v, i) => { if (v == null) return; if (hiI < 0 || v > vals[hiI]) hiI = i; if (loI < 0 || v < vals[loI]) loI = i; });
  const why = i => { const r = BYDATE[ds[i]]; if (!r) return ''; if (r.alcohol) return 'Alcohol logged'; if (r.bed != null && r.bed > 0.5) return 'Late night'; if (r.prevStrain != null && r.prevStrain >= 14) return 'After a hard day'; if (r.prevStrain != null && r.prevStrain < 6) return 'After a rest day'; return ''; };
  const notes = []; if (hiI >= 0) notes.push({i: hiI, v: vals[hiI], tone: 'g', color: DKC.g, text: dkShort(ds[hiI]) + ' · ' + fmt(vals[hiI]) + (u ? ' ' + u : ''), sub: why(hiI)});
  if (loI >= 0 && loI !== hiI) notes.push({i: loI, v: vals[loI], tone: 'r', color: DKC.p, text: dkShort(ds[loI]) + ' · ' + fmt(vals[loI]) + (u ? ' ' + u : ''), sub: why(loI), below: true});
  const lo = have.length ? Math.min(...have) : 0, hi = have.length ? Math.max(...have) : 1, pad = (hi - lo) * .25 || 1;
  const chart = dkChart(ds, [{k: 'm', name: M.name, color: DKC.g, vals, unit: u ? ' ' + u : ''}], {lo: Math.floor(lo - pad), hi: Math.ceil(hi + pad), ticks: rg ? [Math.round(lo), Math.round(rg[0]), Math.round(rg[1]), Math.round(hi)] : [], band: rg, base: avgV, baseLabel: false, dots: 'm', smooth: {m: sm}, notes});
  const legend = hx('div', 'dk-legend', hx('span', null, el('i', 'dot'), 'Daily ' + M.name), hx('span', null, el('i', 'line'), '7-day avg'), hx('span', null, el('i', 'band'), rg ? 'Usual ' + fmt(rg[0]) + '–' + fmt(rg[1]) + (u ? ' ' + u : '') : 'Usual range'));
  const todayTag = today != null ? dkPill('Today · ' + fmt(today) + (u ? ' ' + u : '') + (inR == null ? '' : inR ? ' · Within usual range' : ' · Outside usual range'), inR ? 'g' : 'a', 'dk-today') : null;
  const big = hx('div', 'dk-bignum', hx('b', null, fmt(avgV)), u ? hx('span', null, u) : null);
  const inCount = rg ? have.filter(v => v >= rg[0] && v <= rg[1]).length : 0;
  L.append(dkCard('dk-inscard', hx('div', 'dk-inshead', hx('div', 'dk-institle', dkSico('chart', 'g'), hx('h2', 'dk-display', 'Insights')), seg), tabs,
    hx('div', 'dk-insbig', hx('div', null, big, hx('p', 'dk-csub', n + '-day average ' + M.long)), rg ? dkPill('Usual range ' + fmt(rg[0]) + '–' + fmt(rg[1]) + (u ? ' ' + u : ''), 'g') : null),
    hx('div', 'dk-chartbox', hx('div', 'dk-chhead', legend, todayTag), chart),
    hx('div', 'dk-tiles3', dkTile(n + 'd Low', loI >= 0 ? fmt(vals[loI]) : '—', u, null, loI >= 0 ? hx('span', 'dk-tfoot t-p', dkShort(ds[loI]) + (why(loI) ? ' · ' + why(loI) : '')) : null),
      dkTile('Usual Range', rg ? fmt(rg[0]) + '–' + fmt(rg[1]) : '—', u, null, rg ? hx('span', 'dk-tfoot t-g', Math.round(100 * inCount / have.length) + '% of days') : null),
      dkTile(n + 'd High', hiI >= 0 ? fmt(vals[hiI]) : '—', u, null, hiI >= 0 ? hx('span', 'dk-tfoot t-g', dkShort(ds[hiI]) + (why(hiI) ? ' · ' + why(hiI) : '')) : null))));
  // right: what moves the metric, from your own last 90 days
  const d90 = dkWindow(90), y = d90.map(M.f), y0 = y.filter(v => v != null), sd = dkSd(y0) || 1;
  const drv = [
    {k: 'bed', ico: 'bed', name: 'Bedtime before 23:30', test: d => { const r = BYDATE[d]; return r && r.bed != null ? r.bed < -0.5 : null; }, unit: 'nights'},
    {k: 'alc', ico: 'drink', name: 'Alcohol logged', test: d => { const r = BYDATE[d]; return r ? !!r.alcohol || (foodTotals(addDays(d, -1)).alcohol || 0) > 0 : null; }, unit: 'evenings'},
    {k: 'hard', ico: 'lift', name: 'Hard day before (strain 14+)', test: d => { const r = BYDATE[d]; return r && r.prevStrain != null ? r.prevStrain >= 14 : null; }, unit: 'days'},
    {k: 'need', ico: 'moon', name: 'Slept your full need', test: d => { const r = BYDATE[d]; return r && r.asleep && r.need ? r.asleep >= r.need : null; }, unit: 'nights'}
  ].map(x => {
    const on = [], off = []; d90.forEach((d, i) => { const t = x.test(d), v = y[i]; if (t == null || v == null) return; (t ? on : off).push(v); });
    if (on.length < 3 || off.length < 3) return {...x, eff: null, n: on.length};
    const eff = meanOf(on) - meanOf(off), z = Math.abs(eff) / sd * Math.sqrt(Math.min(on.length, off.length));
    return {...x, eff, n: on.length, str: z > 2.5 ? 'Strong' : z > 1.2 ? 'Moderate' : 'Weak', z};
  });
  const fmtE = e => M.fmt ? signedHm(e * 60) : signed(e, ' ' + M.unit);
  const goodE = e => e * M.good > 0;
  const known = drv.filter(x => x.eff != null).sort((a, b) => Math.abs(b.eff) - Math.abs(a.eff));
  const posD = known.filter(x => goodE(x.eff))[0], negD = known.filter(x => !goodE(x.eff))[0];
  const stab = rg ? Math.round(100 * inCount / have.length) : null;
  const stabCopy = !known.length ? 'Not enough nights yet to see what moves your ' + M.long + '. Keep logging sleep, alcohol and training.' : (posD ? posD.name + ' goes with ' + fmtE(posD.eff) + ' next morning' : '') + (posD && negD ? ', while ' : '') + (negD ? lc(negD.name) + ' goes with ' + fmtE(negD.eff) : '') + '.';
  const ringV = avgV == null ? null : Math.round(avgV);
  const stabCard = dkCard('dk-hero dk-stab', hx('div', 'dk-hl', dkRing(stab == null ? 0 : stab / 100, M.fmt ? fmt(avgV) : ringV == null ? '—' : String(ringV), M.fmt ? '' : ' ' + M.unit, stab == null ? 'No data' : inR === false ? 'Out of range' : 'In range', 'g', 150, 36)), el('span', 'dk-vr'),
    hx('div', 'dk-hr', hx('div', 'dk-hrhead', hx('h2', 'dk-ctitle lg', M.name + ' Stability'), dkPill('Last 90 days', 'g')), hx('p', 'dk-copy', stabCopy),
      hx('div', 'dk-tiles2', dkTile('Top Positive Driver', posD ? fmtE(posD.eff) : '—', '', null, hx('span', 'dk-tfoot', posD ? posD.name : 'Not enough data')), dkTile('Top Negative Driver', negD ? fmtE(negD.eff) : '—', '', null, hx('span', 'dk-tfoot', negD ? negD.name : 'Not enough data')))));
  const rows = hx('div', 'dk-drivers', ...drv.map(x => {
    const tone = x.eff == null ? null : goodE(x.eff) ? (x.str === 'Weak' ? 'n' : 'g') : x.str === 'Strong' ? 'p' : 'a', bar = hx('div', 'dk-dbar', el('i'));
    bar.firstChild.style.width = x.eff == null ? '0%' : clamp(30 + (x.z || 0) * 18, 15, 100) + '%'; bar.firstChild.style.background = tone && DKC[tone] ? DKC[tone] : 'rgba(132,132,124,0.68)';
    return hx('div', 'dk-drow', dkSico(x.ico, tone), hx('div', 'dk-dtext', hx('b', null, x.name), hx('span', null, x.eff == null ? 'n = ' + x.n + ' · needs at least 3' : fmtE(x.eff) + ' next morning · n = ' + x.n + ' ' + x.unit)), bar, x.eff == null ? dkPill('Too few', null) : dkPill(x.str, tone === 'n' ? null : tone));
  }));
  const moves = dkCard('dk-movecard', dkHead('What moves your ' + M.name, 'Patterns from your own data, not medical advice.', hx('span', 'dk-cmeta', 'Last 90 days')), rows);
  const pairs = [['Sleep', d => { const x = nightData(d); return x ? x.asleep : null; }], ['Resting HR', d => BYDATE[d] ? BYDATE[d].rhr : null], ['Readiness', d => BYDATE[d] ? BYDATE[d].recovery : null], ['Prior-day strain', d => BYDATE[d] ? BYDATE[d].prevStrain : null], ['HRV', d => BYDATE[d] ? BYDATE[d].hrv : null]].filter(([nm]) => nm !== M.name && !(nm === 'Sleep' && DK.metric === 'sleep')).slice(0, 4);
  const corr = hx('div', 'dk-corrs', ...pairs.map(([nm, f]) => { const c = dkCorr(y, d90.map(f)), r = c ? c.r : null;
    const word = r == null ? 'Not enough data' : Math.abs(r) < .2 ? 'Little link' : (Math.abs(r) >= .5 ? 'Strong ' : 'Moderate ') + (r > 0 ? 'positive' : 'inverse');
    return hx('div', 'dk-corr', hx('span', null, nm), hx('b', null, r == null ? 'r = —' : 'r = ' + (r >= 0 ? '+' : '−') + Math.abs(r).toFixed(2)), hx('small', 't-' + (r == null ? 'n' : r > 0 ? 'g' : 'b'), word)); }));
  R.replaceChildren(stabCard, moves, dkCard('dk-corrcard', dkHead('Metric Correlations', null, hx('span', 'dk-cmeta', '90-day relationship with ' + M.name)), corr));
}

// ---------- Plan & Session ----------
function dkPlan(L, R){
  const ds = weekDates(), nextUp = ds.find(x => x >= TODAY && (ST[planType(x)] || ST.rest).kind !== 'rest' && !planSkipped(x)) || TODAY, d = DK.planDay && ds.includes(DK.planDay) ? DK.planDay : nextUp;
  const st = weekStats();
  const e0 = effSession(TODAY);
  deskToolbar('Plan & Session', dkShort(ds[0]) + ' – ' + dkShort(ds[6]) + (hasPlan() ? ' · ' + st.done + ' of ' + st.total + ' sessions' : ''), [e0 && e0.T.kind !== 'rest' ? e0.name + ' today' : hasPlan() ? 'Rest today' : 'No plan yet', e0 && e0.T.kind !== 'rest' ? 'g' : 'b']);
  dkLeft(L);
  const card = dkCard('dk-weekcard', hx('div', 'dk-whead', hx('h2', 'dk-display', 'This week'), hasPlan() ? dkPill(st.done + ' of ' + st.total + ' sessions', 'g') : null), hx('p', 'dk-csub', dkShort(ds[0]) + ' – ' + dkShort(ds[6]) + ' · Adapted to daily readiness'));
  if (!hasPlan()) {
    card.append(hx('p', 'dk-empty', 'No plan yet. Start from a balanced week and change any day, or start blank.'), hx('div', 'dk-btns', dkBtn('dk-btn primary', 'Use the starter week', () => startPlan(STARTER)), dkBtn('dk-btn', 'Start blank', () => startPlan(null))));
    L.append(card); R.replaceChildren(dkEmptyCard('Your session', 'Plan your week to see each day’s session, its blocks and your heart-rate zones here.')); return;
  }
  const pct = st.total ? Math.round(100 * st.done / st.total) : 0, bar = hx('div', 'dk-wbar', el('i')); bar.firstChild.style.width = pct + '%';
  card.append(hx('div', 'dk-wprog', hx('span', null, 'Weekly completion'), hx('span', 't-g', pct + '% complete')), bar);
  const BT = {done: 'g', adapted: 'a', today: 'w', planned: 'b', missed: 'r', skipped: null, rest: null, before: null};
  const list = hx('div', 'dk-week');
  ds.forEach(x => {
    const info = dayInfo(x); if (!info) return;
    const row = el('div', 'dk-wrow' + (x === TODAY ? ' today' : '') + (x === d ? ' sel' : ''));
    const main = dkBtn('dk-wmain', null, () => { DK.planDay = x; renderDesk(); });
    main.append(hx('span', 'dk-wdate', pD(x).toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', timeZone: 'UTC'})), dkSico(info.kind === 'rest' ? (info.name === 'Busy day' ? 'cal' : 'cal') : info.ico, info.kind === 'rest' ? null : x === TODAY ? 'a' : null),
      hx('span', 'dk-wtext', hx('b', null, info.name), hx('span', null, info.sub)));
    main.setAttribute('aria-label', dLong(x) + ': ' + info.name + ', ' + info.sub + (BADGE[info.status] ? ', ' + BADGE[info.status] : ''));
    if (x === d) main.setAttribute('aria-current', 'true');
    const badge = info.kind === 'rest' ? dkPill('Rest', null, 'dk-badge') : BADGE[info.status] ? dkPill(BADGE[info.status], BT[info.status], 'dk-badge' + (info.status === 'today' ? ' solid' : '')) : null;
    const more = dkBtn('dk-wmore', null, null, 'Options for ' + dLong(x)); more.innerHTML = moreSvg; more.setAttribute('aria-haspopup', 'menu'); more.onclick = () => dayMenu(more, info);
    row.append(main, badge || el('span'), more); list.append(row);
  });
  const msg = el('p', 'msgline'); msg.id = 'dkWeekMsg'; msg.setAttribute('aria-live', 'polite');
  card.append(list, msg); L.append(card);
  // right: the selected day's session
  const x = dayInfo(d), e = x && x.e, r = BYDATE[d], rec = r && r.recovery != null ? r.recovery : null, rg = rangeOf(d, y => BYDATE[y] && BYDATE[y].recovery);
  if (!x || x.kind === 'rest' || !e) { R.replaceChildren(dkEmptyCard(dLong(d) + ': ' + (x ? x.name : 'Rest'), x ? x.sub + '.' : 'Nothing planned.', [x && x.kind === 'rest' ? 'Add a session' : 'Edit the week', () => dayMenu(document.querySelector('.dk-wrow.sel .dk-wmore') || $('dkSide'), x)])); return; }
  const T = e.T, zs = zonesFor((maxHrOf() || {}).v), logs = x.logs || [];
  const head = hx('div', 'dk-shead', dkSico(x.ico, 'a'), hx('h2', 'dk-ctitle lg', e.name), e.ad ? dkPill(e.ad.title, 'a') : BADGE[x.status] ? dkPill(BADGE[x.status], BT[x.status] === 'w' ? 'g' : BT[x.status]) : null);
  const sub = hx('p', 'dk-ssub', dLong(d) + ' · ' + e.mins + ' min · ' + (T.kind === 'strength' ? (T.ex || []).length + ' exercises' : {1: 'Very easy', 2: 'Easy aerobic', 3: 'Steady', 4: 'Hard intervals'}[e.zone] || 'Easy'));
  const why = hx('div', 'dk-why', hx('b', null, 'Why this session'), hx('p', null, WHY[T.kind === 'strength' ? 'strength' : T.kind === 'easy' ? 'easy' : e.zone] || WHY[2]));
  const top = dkCard('dk-hero dk-sess', hx('div', 'dk-hl center', dkRing(rec == null ? 0 : rec / 100, rec == null ? '—' : String(rec), rec == null ? '' : '%', 'Readiness', 'g', 160, 40), hx('span', 'dk-ringfoot', rg ? 'Usual range ' + rg[0] + '–' + rg[1] : d > TODAY ? 'Readiness shows on the day' : 'No usual range yet')), el('span', 'dk-vr'),
    hx('div', 'dk-hr', head, sub, e.ad ? hx('p', 'dk-copy', e.ad.why) : null, why));
  let blocks;
  if (T.kind === 'strength') {
    blocks = dkCard('dk-blocks', dkHead('Exercises', null, hx('span', 'dk-cmeta', e.mins + ' min')), hx('div', 'dk-brows', ...(T.ex || []).map(k => { const q = DEFX[k] || DEFX.other; return hx('div', 'dk-brow', hx('span', 'dk-z', dkSico('lift')), hx('b', null, exName(k)), hx('span', 'dk-bsub', 'Rest ' + mmss(q.rest)), hx('em', null, Math.max(1, q.s + e.sets) + ' × ' + q.r)); })));
  } else {
    const bl = blocksFor(e), tot = bl.reduce((a, b) => a + b.min, 0), seg = hx('div', 'dk-bseg');
    bl.forEach(b => { const i = el('i'); i.style.flex = b.min; i.style.background = ZCOL[b.z]; seg.append(i); }); seg.setAttribute('role', 'img'); seg.setAttribute('aria-label', bl.map(b => b.n + ' ' + b.min + ' min, zone ' + b.z).join('; '));
    const merged = bl.length > 7 ? [bl[0], {n: T.reps + ' × ' + T.work + ' min hard, ' + T.easy + ' min easy', z: 4, min: bl.slice(1, -1).reduce((a, b) => a + b.min, 0)}, bl[bl.length - 1]] : bl;
    blocks = dkCard('dk-blocks', dkHead('Session Blocks', null, hx('span', 'dk-cmeta', tot + ':00 total')), seg, hx('div', 'dk-brows', ...merged.map(b => { const z = zs && zs[b.z - 1], chip = hx('span', 'dk-z', 'Z' + b.z); chip.style.color = ZCOL[b.z]; chip.style.background = ZCOL[b.z] + '26'; chip.style.borderColor = ZCOL[b.z] + '55';
      return hx('div', 'dk-brow', chip, hx('b', null, b.n), hx('span', 'dk-bsub', z ? zBpm(z) : 'Zone ' + b.z), hx('em', null, b.min + ':00')); })));
  }
  const zc = dkCard('dk-zones', dkHead('Your heart rate zones', null, hx('span', 'dk-cmeta', (maxHrOf() || {}).src ? 'From ' + maxHrOf().src : '')));
  if (zs) zc.append(hx('div', 'dk-ztiles', ...zs.map(z => { const t = hx('div', 'dk-zt' + (z.z === e.zone ? ' on' : ''), hx('b', null, 'Z' + z.z), hx('span', null, zRange(z) + ' bpm')); t.style.setProperty('--zc', ZCOL[z.z]); return t; })));
  else zc.append(hx('p', 'dk-empty', 'Add your max heart rate to see your five zones.'), dkBtn('dk-btn', 'Add max heart rate', () => openSess(d)));
  const act = hx('div', 'dk-actions', hx('span', 'dk-target', zs && e.zone ? 'Target HR ' + zBpm(zs[e.zone - 1]) : ''));
  const adapt = dkBtn('dk-btn', 'Adapt', null); adapt.setAttribute('aria-haspopup', 'menu');
  adapt.onclick = () => openMenu(adapt, [
    e.ad ? {label: 'Keep the original (' + ST[e.base].mins + ' min)', run: () => { plW().adapt[d] = {keep: true}; plSave(); renderAll(); }} : null,
    !e.ad && plW().adapt[d] && plW().adapt[d].keep ? {label: 'Use Myo’s suggestion again', run: () => { delete plW().adapt[d]; plSave(); renderAll(); }} : null,
    {label: 'Change session', sub: ST_PICK.filter(k => k !== e.base && k !== 'rest').map(k => ({label: ST[k].name, run: () => setOver(d, k)}))},
    d >= TODAY ? {label: 'Move to…', sub: weekDates(d).filter(y => y !== d && y >= TODAY).map(y => ({label: dLong(y) + ' · ' + (ST[planType(y)] || ST.rest).name, run: () => { moveSession(d, y); DK.planDay = y; renderDesk(); }}))} : null,
    {label: 'Ask Myo', run: () => askMyo('How should I adapt today’s ' + e.name.toLowerCase() + '?')}
  ], 'Adapt this session');
  act.append(adapt);
  if (d <= TODAY && !logs.length) act.append(dkBtn('dk-btn', 'Log as done', async () => { await logPlanSession(d, x); const m = $('weekMsg'); if (m && m.textContent) flash('dkWeekMsg', m.textContent, m.classList.contains('err')); }));
  if (d === TODAY && !logs.length) { const s = dkBtn('dk-btn primary', null, () => { if (T.kind === 'strength') setView('strength'); else { if (!PL.run) { PL.run = {date: d, name: e.name, start: Date.now(), blocks: blocksFor(e)}; plSave(false); } openSess(d); } }); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'; s.append(T.kind === 'strength' ? 'Start workout' : PL.run && PL.run.date === d ? 'Resume' : 'Start'); act.append(s); }
  if (logs.length) act.append(dkPill('Logged · ' + logs.reduce((a, w) => a + (w.minutes || 0), 0) + ' min', 'g'));
  zc.append(act);
  R.replaceChildren(top, blocks, zc);
}

// ---------- Strength Workout ----------
function dkStrength(L, R){
  const d = TODAY, e = effSession(d), logs = loggedOn(d), B = brainScores(d), rd = nsReadyOn(d);
  dkLeft(L);
  const live = PL.live && PL.live.date === d ? PL.live : null;
  if (!e || e.T.kind !== 'strength' || (logs.length && !live)) {
    deskToolbar('Strength Workout', dkDate(d), [live ? 'In progress' : 'No lift today', 'b']);
    const next = weekDates().find(x => x > d && (ST[planType(x)] || {}).kind === 'strength');
    L.append(dkEmptyCard(e && e.T.kind === 'strength' && logs.length ? e.name + ' is logged' : 'No strength session today', e && e.T.kind === 'strength' && logs.length ? 'Today’s lift is saved. Nice work.' : hasPlan() ? (next ? 'Next strength session: ' + (ST[planType(next)] || {}).name + ' on ' + dLong(next) + '.' : 'There is no strength session left this week.') : 'Plan your week to get strength sessions with sets, reps and loads.', ['Open the week', () => setView('plan')]));
    R.replaceChildren(dkEmptyCard('Log a lift instead', 'Log any strength session with exercises, sets, reps and load.', ['Log a lift', () => openSheet('workout', null, {kind: 'strength'})]));
    return;
  }
  if (!live || live.base !== e.base) { PL.live = liftInit(d, e); plSave(false); }
  const W = PL.live, sets = W.ex.flatMap(x => x.sets), done = sets.filter(s => s.done), started = !!W.start;
  const vol = done.reduce((a, s) => a + (s.kg || 0) * (s.reps || 0), 0), rests = done.map(s => s.rest).filter(Boolean);
  const nextIdx = W.ex.findIndex(x => x.sets.some(s => !s.done));
  if (W.open == null || W.open >= W.ex.length) W.open = Math.max(0, nextIdx);
  const X = W.ex[W.open], el2 = () => started ? hmmss((Date.now() - W.start) / 1000) : '0:00';
  deskToolbar('Strength Workout', dkDate(d) + ' · ' + e.name + ' · ' + el2() + (started ? ' elapsed' : ''), [started ? 'In progress' : 'Ready to start', started ? 'g' : 'b']);
  const lastVol = (() => { const w = S.logs.workouts.filter(w => w.kind === 'strength' && w.name === W.name && w.date < d).sort((a, b) => a.date < b.date ? 1 : -1)[0]; return w ? (w.entries || []).reduce((a, x) => a + (x.load || 0) * (x.reps || 0) * (x.sets || 1), 0) : null; })();
  const summary = dkCard('dk-wsum', dkRing(sets.length ? done.length / sets.length : 0, sets.length ? Math.round(100 * done.length / sets.length) : 0, '%', done.length + ' of ' + sets.length, 'a', 120, 28),
    hx('div', 'dk-wstats', dkTile('Total Volume', vol ? vol.toLocaleString('en-GB') : '0', 'kg', lastVol && vol ? dkDelta(100 * (vol / lastVol - 1), '% vs last') : null),
      dkTile('Avg Rest', rests.length ? mmss(meanOf(rests)) : '—', rests.length ? 'min' : '', rests.length ? hx('span', 'dk-delta up', 'Planned') : null),
      (() => { const t = dkTile('Elapsed', el2(), '', null); t.querySelector('.dk-tval b').dataset.tick = 'dkElapsed'; return t; })()));
  const queue = hx('div', 'dk-queue');
  W.ex.forEach((x, i) => {
    const n = x.sets.filter(s => s.done).length, all = n === x.sets.length, active = i === W.open;
    const upnext = !all && !active && i === (nextIdx === W.open ? W.ex.findIndex((y, j) => j > W.open && y.sets.some(s => !s.done)) : nextIdx);
    const b = dkBtn('dk-qrow' + (active ? ' on' : ''), null, () => { W.open = i; plSave(false); renderDesk(); });
    b.append(dkSico('lift', active ? 'p' : null), hx('span', 'dk-qtext', hx('b', null, x.name), hx('span', null, x.sets.length + ' sets · ' + x.sets[0].reps + ' reps · ' + (x.bw ? 'Bodyweight' : x.sets[0].kg ? x.sets[0].kg + ' kg' : 'Add load') + (x.chip ? ' · Load up' : ''))),
      active ? dkPill('Active', null, 'dk-badge solid') : all ? dkPill('Done', 'g') : upnext ? dkPill('Up next', 'a') : dkPill(n ? n + ' of ' + x.sets.length : 'Queued', null));
    if (active) b.setAttribute('aria-current', 'true');
    queue.append(b);
  });
  const nx = W.ex.find(x => x.sets.some(s => !s.done)), pl = dayPlan(d);
  const tip = !nx ? 'All sets done. Finish to save the session.' : X && X.chip ? X.chip + '.' : pl === 'easy' ? 'Readiness is on the low side: stop each set two reps short of failure.' : 'Up next: ' + nx.name + ', ' + nx.sets.filter(s => !s.done).length + ' × ' + nx.sets[0].reps + '.';
  const cue = dkBtn('dk-cue', null, () => askMyo(nx ? 'Suggest a swap for ' + nx.name.toLowerCase() + ' in today’s ' + e.name.toLowerCase() + '.' : 'How did today’s ' + e.name.toLowerCase() + ' go against my plan?'));
  cue.append(dkIco('sparkle', 'dk-ico sm'), hx('span', null, hx('b', null, 'Coach cue: '), tip)); cue.setAttribute('aria-label', 'Coach cue: ' + tip + ' Ask Myo');
  const addEx = dkBtn('dk-link', '+ Add an exercise', null); addEx.setAttribute('aria-haspopup', 'menu');
  addEx.onclick = () => openMenu(addEx, Object.keys(DEFX).filter(k => k !== 'other' && !W.ex.some(x => x.ex === k)).map(k => ({label: exName(k), run: () => {
    const def = DEFX[k], last = lastEntry(k); W.ex.push({ex: k, name: exName(k), bw: !!def.bw, chip: null, sets: [...Array(def.s)].map((_, i) => ({reps: def.r, kg: def.bw ? null : last ? last.load : null, rest: i < def.s - 1 ? def.rest : null, done: false}))});
    W.open = W.ex.length - 1; plSave(false); renderDesk(); }})), 'Add an exercise');
  L.append(dkCard('dk-liftcard', hx('div', 'dk-whead', hx('h2', 'dk-display', e.name), dkPill(started ? 'In progress' : 'Not started', started ? 'g' : 'b')),
    hx('p', 'dk-csub', dLong(d) + ' · ' + (started ? el2() + ' elapsed' : e.mins + ' min planned') + (e.ad ? ' · ' + e.ad.title : '')), summary,
    hx('div', 'dk-qhead', hx('span', null, 'Exercise Queue'), addEx), queue, cue));
  // right: the open exercise
  if (!X) { R.replaceChildren(dkEmptyCard('No exercises', 'Add an exercise to start logging sets.')); return; }
  const def = DEFX[X.ex] || DEFX.other, xDone = X.sets.filter(s => s.done), nextSet = X.sets.findIndex(s => !s.done);
  const restLeft = W.rest && W.rest > Date.now() ? (W.rest - Date.now()) / 1000 : null;
  const head = dkCard('dk-exhead', hx('div', 'dk-whead', hx('div', 'dk-institle', dkSico('lift', 'p'), hx('h2', 'dk-display sm', X.name)), X.chip ? dkPill('Progressive overload', 'g') : null),
    hx('p', 'dk-csub', X.sets.length + ' sets · ' + X.sets[0].reps + ' reps · Rest ' + mmss(def.rest)),
    hx('div', 'dk-tiles3', dkTile('Working Load', xDone.length ? (xDone[xDone.length - 1].kg != null ? String(xDone[xDone.length - 1].kg) : 'BW') : X.sets[0].kg != null ? String(X.sets[0].kg) : X.bw ? 'BW' : '—', X.bw && !X.sets[0].kg ? '' : 'kg', hx('span', 'dk-delta up', xDone.length ? 'Sets 1–' + xDone.length + ' done' : 'No sets yet')),
      dkTile(nextSet >= 0 ? 'Target Set ' + (nextSet + 1) : 'All sets', nextSet >= 0 ? (X.sets[nextSet].kg != null ? String(X.sets[nextSet].kg) : X.bw ? 'BW' : '—') : '✓', nextSet >= 0 && X.sets[nextSet].kg != null ? 'kg' : '', nextSet > 0 && X.sets[nextSet].kg != null && X.sets[nextSet - 1].kg != null && X.sets[nextSet].kg > X.sets[nextSet - 1].kg ? hx('span', 'dk-delta warn', '+' + (X.sets[nextSet].kg - X.sets[nextSet - 1].kg) + ' kg cue') : null),
      (() => { const t = dkTile('Rest Timer', restLeft != null ? mmss(restLeft) : '—', restLeft != null ? 'left' : '', hx('span', 'dk-delta blue', mmss(def.rest) + ' target')); t.querySelector('.dk-tval b').dataset.tick = 'dkRest'; return t; })()));
  const tbl = el('table', 'dk-sets'); tbl.innerHTML = '<thead><tr><th scope="col">Set</th><th scope="col">Rest</th><th scope="col">Reps</th><th scope="col">kg</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Done</span></th></tr></thead>';
  const tb = el('tbody');
  X.sets.forEach((s, j) => {
    const tr = el('tr', s.done ? 'done' : j === nextSet ? 'next' : null);
    const num = (v, k, lab, step) => { const inp = el('input'); inp.type = 'number'; inp.inputMode = 'decimal'; inp.step = step; inp.min = 0; inp.value = v == null ? '' : v; inp.placeholder = k === 'kg' && X.bw ? 'BW' : '–'; inp.setAttribute('aria-label', lab + ', set ' + (j + 1));
      inp.onchange = () => { const n = inp.value === '' ? null : +inp.value; s[k] = n; if (k === 'kg') X.sets.forEach((o, m) => { if (m > j && !o.done && (o.kg == null || o.kg === v)) o.kg = n; }); plSave(false); renderDesk(); }; return inp; };
    const td = k => { const c = el('td'); if (typeof k === 'string') c.textContent = k; else c.append(k); return c; };
    const chk = el('button', 'dk-check' + (s.done ? ' on' : '')); chk.type = 'button'; chk.setAttribute('aria-pressed', String(s.done)); chk.setAttribute('aria-label', 'Set ' + (j + 1) + ' done');
    chk.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12 4 4 8-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    chk.onclick = () => dkToggleSet(W, X, s);
    tr.append(td(String(j + 1)), td(s.rest ? mmss(s.rest) : '—'), td(num(s.reps, 'reps', 'Reps', 1)), td(num(s.kg, 'kg', 'Load in kg', 2.5)), td(s.done ? dkPill('Done', 'g') : j === nextSet ? dkPill('Up next', 'a') : dkPill('Planned', null)), td(chk));
    tb.append(tr);
  });
  tbl.append(tb);
  const addSet = dkBtn('dk-btn', '+ Add set', () => { const l = X.sets[X.sets.length - 1]; if (l) l.rest = l.rest || def.rest; X.sets.push({reps: l ? l.reps : def.r, kg: l ? l.kg : null, rest: null, done: false}); plSave(false); renderDesk(); });
  const foot = hx('div', 'dk-setfoot', addSet, dkBtn('dk-link muted', 'Remove exercise', () => { W.ex.splice(W.open, 1); W.open = 0; plSave(false); renderDesk(); }));
  if (nextSet >= 0) foot.append(dkBtn('dk-btn primary', 'Log set ' + (nextSet + 1) + (X.sets[nextSet].kg != null ? ' · ' + X.sets[nextSet].kg + ' kg' : ''), () => dkToggleSet(W, X, X.sets[nextSet])));
  else foot.append(dkBtn('dk-btn primary', 'Finish and save', () => finishLift()));
  const logCard = dkCard('dk-setlog', dkHead('Set Log', null, X.chip ? hx('span', 'dk-cmeta t-a', '✦ ' + X.chip) : null), tbl, foot);
  const msg = el('p', 'msgline'); msg.id = 'sessMsg'; msg.setAttribute('aria-live', 'polite'); logCard.append(msg);
  const last = DEMO.on ? (DEMO_KG[X.ex] ? {load: DEMO_KG[X.ex], reps: X.sets[0].reps, rpe: 7.5, date: addDays(d, -7)} : null) : lastEntry(X.ex);
  const one = last && last.load ? e1rm(last.load, last.reps || 1, last.rpe || 9) : null, motor = B ? B.s.motor : null;
  const lr = SHARE[X.ex] ? dkLift(rd, X.ex) : null;
  const hist = dkCard('dk-hist', dkHead('Exercise Readiness & History', null, lr != null ? dkPill('Muscles ' + Math.round(lr) + '%', dkTone(lr)) : null),
    hx('div', 'dk-tiles3', dkTile('Last Session', last && last.load ? String(last.load) : '—', last && last.load ? 'kg' : '', null, hx('span', 'dk-tfoot', last ? (last.sets || '') + (last.sets ? ' × ' : '') + (last.reps || '') + ' · ' + dkShort(last.date) : 'No earlier log')),
      dkTile('Est. 1RM', one ? one.toFixed(1) : '—', one ? 'kg' : '', null, hx('span', 'dk-tfoot t-g', one ? 'From your last top set' : 'Needs a logged set')),
      dkTile('CNS Impact', motor == null ? '—' : motor >= 67 ? 'Low' : motor >= 34 ? 'Moderate' : 'High', '', null, hx('span', 'dk-tfoot t-a', motor == null ? 'Needs sleep data' : 'Motor drive ' + Math.round(motor) + '%'))));
  R.replaceChildren(head, logCard, hist);
  // the clock and the rest timer tick here; finishing a rest just re-labels it
  DK.timer = setInterval(() => {
    if (S.view !== 'strength' || !deskOn()) { clearInterval(DK.timer); return; }
    const L2 = PL.live; if (!L2) return;
    document.querySelectorAll('[data-tick="dkElapsed"]').forEach(x => x.textContent = L2.start ? hmmss((Date.now() - L2.start) / 1000) : '0:00');
    document.querySelectorAll('[data-tick="dkRest"]').forEach(x => { x.textContent = L2.rest && L2.rest > Date.now() ? mmss((L2.rest - Date.now()) / 1000) : '—'; });
    if (L2.start) document.querySelector('#desk .dk-bar p').textContent = dkDate(TODAY) + ' · ' + L2.name + ' · ' + hmmss((Date.now() - L2.start) / 1000) + ' elapsed';
  }, 1000);
}
function dkToggleSet(W, X, s){
  s.done = !s.done;
  if (s.done) { if (!W.start) W.start = Date.now(); W.rest = s.rest ? Date.now() + s.rest * 1000 : null; if (X.sets.every(o => o.done)) { const n = W.ex.findIndex(y => y.sets.some(o => !o.done)); if (n >= 0) W.open = n; W.rest = null; } }
  plSave(false); renderDesk();
}

// ---------- You & Integrations ----------
function dkYou(L, R){
  const signed = $('acct').textContent === 'Sign out', nm = meName(), P = plW(), st = weekStats(), g = P.gsheet, calOn = !!(CAL.imported || CAL.live);
  const w = IMPORT.whoop, a = IMPORT.apple, o = IMPORT.oura, gm = IMPORT.garmin, demo = DEMO.on;
  const devs = [WD.length > 0 && (w || BUILTIN.rows.length || demo), Object.keys(APPLE.days).length > 0 || APPLE.workouts.length > 0, !!o, !!gm].filter(Boolean).length;
  deskToolbar('You & Integrations', (nm || (signed ? 'Your account' : SB_CFG ? 'Not signed in' : 'This device')) + ' · ' + nOf(devs, 'data source') + ' connected', [devs ? nOf(devs, 'source') + ' live' : 'Nothing connected', devs ? 'g' : 'a']);
  dkLeft(L);
  const prof = dkCard('dk-profile', hx('div', 'dk-ptop', hx('span', 'dk-bigav', initialOf() || '·'), hx('div', null, hx('h2', 'dk-display', nm || (!SB_CFG ? 'This device' : signed ? 'Your account' : 'Not signed in')), hx('p', 'dk-csub', signed || !SB_CFG ? 'Free plan · early access' : 'Sign in to save what you add')),
    signed || !SB_CFG || demo ? dkPill(demo ? 'Sample data' : 'Active', 'g') : SB_CFG ? dkBtn('dk-btn primary', 'Sign in', () => sbSignIn()) : null));
  const stats = hx('div', 'dk-tiles3 dk-ystats', dkTile('', String(streakDays()), '', null, hx('span', 'dk-tfoot t-a', 'Day streak')), dkTile('', hasPlan() ? st.done + ' of ' + st.total : String(weekDates().reduce((x, d) => x + loggedOn(d).length, 0)), '', null, hx('span', 'dk-tfoot t-g', 'This week')), dkTile('', String(demo ? 142 : totalSessions()), '', null, hx('span', 'dk-tfoot t-b', 'Sessions')));
  const goal = (P.goals || []).filter(x => !x.date || x.date >= TODAY).sort((x, y) => (x.date || '9') < (y.date || '9') ? -1 : 1)[0];
  const wk = st.total ? st.done / st.total : null;
  const goalCard = dkCard('dk-goal dk-click', dkRing(wk == null ? 0 : wk, wk == null ? '—' : Math.round(wk * 100), wk == null ? '' : '%', 'Weekly', 'g', 104, 22),
    hx('div', null, hx('span', 'dk-eyebrow', goal ? 'Active goal' : 'No goal yet'), hx('h3', 'dk-ctitle', goal ? goal.name + (goal.date ? ' · ' + pD(goal.date).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', timeZone: 'UTC'}) : '') : 'Add a goal'),
      hx('p', 'dk-csub', (hasPlan() ? st.done + ' of ' + st.total + ' sessions done this week.' : 'Plan your week to track sessions.') + (goal && goal.date ? ' ' + nOf(Math.max(0, Math.ceil((pD(goal.date) - pD(TODAY)) / 864e5 / 7)), 'week') + ' to go.' : ''))));
  goalCard.tabIndex = 0; goalCard.setAttribute('role', 'button'); goalCard.setAttribute('aria-label', 'Goals'); goalCard.onclick = () => openPage('goals');
  const coach = dkCard('dk-coachcard', dkSico('chat', 'g'), hx('div', null, hx('span', 'dk-eyebrow', 'Coaching · Myo'), hx('h3', 'dk-ctitle', 'Ask your recovery coach'), hx('p', 'dk-csub', 'Questions about training load, sleep trends or today’s plan, answered from your data.')), dkBtn('dk-btn primary', 'Open coach', () => setView('coach')));
  const src = (ico, title, sub, pill, fn) => { const b = dkBtn('dk-srcrow', null, fn); b.append(dkSico(ico, 'g'), hx('span', 'dk-wtext', hx('b', null, title), hx('span', null, sub)), pill); return b; };
  const sources = hx('div', 'dk-srcs',
    src('watch', 'Devices & data', [w || demo || BUILTIN.rows.length ? 'WHOOP' : null, a || Object.keys(APPLE.days).length ? 'Apple Health' : null, o ? 'Oura' : null, gm ? 'Garmin' : null].filter(Boolean).join(', ') || 'Nothing connected yet', dkPill(devs ? devs + ' active' : 'Connect', devs ? 'g' : 'a'), () => openPage('devices')),
    src('cal', 'Calendar', calOn ? [CAL.imported ? 'Apple Calendar (.ics)' : null, CAL.live ? 'Google Calendar' : null].filter(Boolean).join(' · ') + ' · busy times only' : 'Not connected', dkPill(calOn ? 'Connected' : 'Connect', calOn ? 'g' : 'a'), () => openPage('calendar')),
    src('sheet', 'Google Sheets', g ? g.name + (g.read ? ' · two-way' : ' · writing') : 'Training log · not connected', dkPill(g ? (g.read ? 'Two-way' : 'Writing') : 'Connect', g ? 'b' : 'a'), () => openPage('gsheets')),
    SB_CFG && !demo ? src('cal', 'Connected apps', 'Google Calendar & Sheets · read-only sync', dkPill('Manage', null), () => openPage('apps')) : null,
    src('flag', 'Goals', goal ? goal.name : 'Add a goal', dkPill('Edit', null), () => openPage('goals')),
    src('lock', 'Privacy & your data', 'Download or delete what Myo stores', dkPill('Open', null), () => openPage('privacy')));
  L.append(prof, stats, goalCard, coach, hx('p', 'dk-label', 'Data sources'), sources);
  // right: devices
  const dev = (ico, name, on, sub, btn) => hx('div', 'dk-dev', hx('div', 'dk-devtop', dkSico(ico, on ? 'g' : null), hx('b', null, name), on ? dkPill(on, 'g') : btn), hx('p', null, sub));
  const conn = (label, fn) => dkBtn('dk-btn sm', label, fn);
  const thru = x => 'Data through ' + dkShort(x);
  const devices = dkCard('dk-devices', dkHead('Devices & data', null, dkPill(devs ? nOf(devs, 'source') + ' live' : 'None connected', devs ? 'g' : 'a')), hx('div', 'dk-devgrid',
    dev('band', 'WHOOP', w || demo || BUILTIN.rows.length ? (demo ? 'Sample' : 'Connected') : null, w ? thru(w.to) : demo ? 'Sample data, made up' : BUILTIN.rows.length ? 'Built-in export' : 'Import your WHOOP export (ZIP or CSV)', conn('Connect', () => kxOpenId('whoop'))),
    dev('watch', 'Apple Watch', a ? 'Connected' : demo ? 'Sample' : null, a && a.workouts.length ? nOf(a.workouts.length, 'workout') + ' · ' + thru(a.to) : demo ? 'Sample data, made up' : 'Through an Apple Health export', conn('Connect', () => kxOpenId('apple'))),
    dev('ring', 'Oura Ring', o ? 'Connected' : null, o ? thru(o.to) : 'Sleep and temperature', conn('Connect', () => kxOpenId('oura'))),
    dev('run', 'Garmin', gm ? 'Connected' : null, gm ? thru(gm.to) : 'Runs, rides and training load', conn('Connect', () => kxOpenId('garmin')))));
  devices.append(dkBtn('dk-link', 'Manage devices', () => openPage('devices')));
  // calendar
  const imp = CAL.imported, liv = CAL.live;
  const calRow = (name, on, sub, btn) => hx('div', 'dk-calrow', hx('div', null, hx('b', null, name), hx('span', null, sub)), on ? dkPill('Connected', 'g') : btn);
  const gBtn = conn(liv ? 'Refresh' : 'Connect', async () => { gBtn.disabled = true; let say = null; try { if (SB_CFG && !gReady()) { const r = await appsCalButton(); if (r === 'redirect') return; say = [r]; } else { if (gReady()) await gcalFetch(); else await calFetch(true); const l = $('calLive'); if (l && l.textContent) say = [l.textContent, l.classList.contains('err')]; } } catch (err) { say = [err.message, true]; } gBtn.disabled = false; renderDesk(); if (say) flash('dkCalMsg', ...say); });
  const tog = (label, sub, val, set) => { const b = dkBtn('dk-toggle-row', null, () => { set(!val); plSave(); renderDesk(); }); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(!!val)); b.append(hx('span', null, hx('b', null, label), hx('small', null, sub)), el('i', 'dk-switch')); return b; };
  const calMsg = el('p', 'msgline'); calMsg.id = 'dkCalMsg'; calMsg.setAttribute('aria-live', 'polite');
  const cal = dkCard('dk-calcard', hx('div', 'dk-ihead', dkSico('cal', 'g'), dkHead('Plan around your calendar', 'Myo reads when you are busy, never what the event is.', dkPill(calOn ? 'Connected' : 'Not connected', calOn ? 'g' : 'a'))),
    hx('div', 'dk-two', calRow('Apple Calendar', !!imp, imp ? nOf(imp.events.length, 'busy time') + ' · from an .ics file' : 'Import an .ics file', conn('Import', () => $('calFile').click())), calRow('Google Calendar', !!liv, liv ? nOf(liv.events.length, 'busy time') + ' · busy times only' : gReady() || SB_CFG ? 'Busy times only' : 'Needs Google sign-in on this site', gBtn)),
    tog('Avoid early sessions after late events', 'Anything ending after 22:00', P.opts.lateAvoid, v => { P.opts.lateAvoid = v; }),
    tog('Add sessions to my calendar', liv && liv.google ? 'As private “Training” events' : 'As an .ics file you add', P.opts.calAdd, v => { P.opts.calAdd = v; }), calMsg);
  // sheets
  const sh = dkCard('dk-sheetcard', hx('div', 'dk-ihead', dkSico('sheet', 'b'), dkHead('Google Sheets · ' + (g && g.read ? 'Two-way sync' : 'Training log'), g ? g.name + ' · My Drive' + (g.at ? ' · edited ' + dkShort(localDate(new Date(g.at).getTime())) : '') : 'Keep a training log in a spreadsheet you own.', g ? dkBtn('dk-btn sm', 'Change', () => openPage('gsheets')) : null)));
  if (g) sh.append(hx('div', 'dk-two', tog('Write sessions to sheet', 'New rows after each session', g.write, v => { g.write = v; }), tog('Read my edits back', 'Checked every 15 minutes', g.read, v => { g.read = v; if (v) gsheetRead().catch(() => {}); })));
  else sh.append(gReady() ? dkBtn('dk-btn primary', 'Create “Myo training log” in my Drive', async ev => { ev.currentTarget.disabled = true; try { await gsheetCreate(); } catch (err) { flash('dkSheetMsg', err.message, true); } renderDesk(); }) : dkBtn('dk-btn', 'Download training log (.csv)', () => download('Myo training log.csv', trainingCsv(), 'text/csv')));
  const shMsg = el('p', 'msgline'); shMsg.id = 'dkSheetMsg'; shMsg.setAttribute('aria-live', 'polite');
  sh.append(hx('div', 'dk-cols', ...LOG_COLS.map(([n, c]) => hx('div', 'dk-col', hx('span', null, n), hx('b', null, 'Col ' + c)))), shMsg, hx('p', 'dk-foot', 'Rows you add by hand are imported as sessions. Deleting a row in the sheet does not delete it from Myo.'));
  R.replaceChildren(devices, cal, sh);
}
// start in the right shell for this window
deskSync();
