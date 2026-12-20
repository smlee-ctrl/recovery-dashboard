// ═══════════ Plan: this week, the session pages and the strength logger (Figma 1:904, 1:835, 1:1000) ═══════════
// Inserted by build.sh inside app.js's closure (at the @@PLAN@@ marker, after layout.js), so it shares $, el, S,
// TODAY, workOn, BYDATE, dayPlan, rangeOf and the rest.
// The week is a template you pick (Mon to Sun) plus one-off changes for a date. Status comes only from what was
// logged: a workout on a planned day is Done, a clearly shorter one is Adapted. With no plan the screen asks you to
// make one. With sample data on, a starter week is shown, and nothing you change there is saved.

Object.assign(SESS_ICO, {
  run: SESS_ICO.walk,
  ride: '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  cal: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  bed: '<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>',
  stretch: '<circle cx="12" cy="5" r="2"/><path d="M4 9.5 12 11l8-1.5M12 11v4l-3 5M12 15l3 5"/>'
});
Object.assign(EXNAME, {srow: 'Seated row', facepull: 'Face pulls', calf: 'Calf raise', legcurl: 'Leg curl'});
Object.assign(SHARE, {srow: {upperback: .36, lats: .3, biceps: .16, forearms: .08, shoulders: .1}, facepull: {shoulders: .45, upperback: .35, traps: .12, biceps: .08},
  calf: {calves: 1}, legcurl: {hamstrings: .9, calves: .1}});
const EXSHOW = {pull: 'Pull-ups'};
const exName = k => EXSHOW[k] || EXNAME[k] || k;

// session types: name, kind, the icon, planned minutes, and for cardio the main heart-rate zone
const ST = {
  upper: {name: 'Upper body strength', kind: 'strength', ico: 'lift', mins: 50, ex: ['bench', 'pull', 'ohp', 'srow', 'facepull']},
  lower: {name: 'Lower body strength', kind: 'strength', ico: 'lift', mins: 45, ex: ['squat', 'rdl', 'lunge', 'legcurl', 'calf']},
  full: {name: 'Full body strength', kind: 'strength', ico: 'lift', mins: 55, ex: ['squat', 'bench', 'row', 'rdl', 'ohp']},
  z2run: {name: 'Zone 2 run', kind: 'cardio', ico: 'run', mins: 40, zone: 2, sport: 'run'},
  z2ride: {name: 'Zone 2 ride', kind: 'cardio', ico: 'ride', mins: 60, zone: 2, sport: 'ride'},
  tempo: {name: 'Tempo ride', kind: 'cardio', ico: 'ride', mins: 45, zone: 3, sport: 'ride'},
  intervals: {name: 'Intervals', kind: 'cardio', ico: 'heart', mins: 40, zone: 4, sport: 'run', reps: 6, work: 3, easy: 2},
  mobility: {name: 'Mobility', kind: 'easy', ico: 'stretch', mins: 20},
  walk: {name: 'Easy walk', kind: 'easy', ico: 'walk', mins: 20, zone: 1},
  rest: {name: 'Rest day', kind: 'rest', ico: 'cal'}
};
const ST_PICK = ['upper', 'lower', 'full', 'z2run', 'z2ride', 'tempo', 'intervals', 'mobility', 'rest'];
const STARTER = ['upper', 'z2run', 'tempo', 'z2run', 'intervals', 'rest', 'lower'];
const WHY = {
  strength: 'Builds strength and keeps your joints and tendons used to load.',
  2: 'Builds your aerobic base without adding much fatigue, so it fits a lower-readiness day.',
  3: 'Raises the pace you can hold for a long time. Best on a day you feel fresh.',
  4: 'Short hard efforts lift your top-end fitness. Keep them for days you are well recovered.',
  1: 'Easy movement helps you recover more than sitting still does.',
  easy: 'Easy movement helps you recover more than sitting still does.'
};
// sets, reps and rest in seconds for each lift, used when there is no program or history to go on
const DEFX = {bench: {s: 4, r: 8, rest: 120}, squat: {s: 4, r: 6, rest: 150}, deadlift: {s: 3, r: 5, rest: 180}, ohp: {s: 3, r: 10, rest: 90}, row: {s: 3, r: 10, rest: 90},
  srow: {s: 3, r: 12, rest: 75}, pull: {s: 3, r: 8, rest: 90, bw: true}, rdl: {s: 3, r: 8, rest: 120}, lunge: {s: 3, r: 10, rest: 75}, legpress: {s: 3, r: 12, rest: 90},
  dip: {s: 3, r: 10, rest: 90, bw: true}, facepull: {s: 2, r: 15, rest: 60}, calf: {s: 3, r: 15, rest: 60}, legcurl: {s: 3, r: 12, rest: 60}, other: {s: 3, r: 10, rest: 90}};
const LOWER_EX = new Set(['squat', 'deadlift', 'rdl', 'legpress', 'lunge', 'calf', 'legcurl']);
const DEMO_KG = {bench: 57.5, ohp: 30, srow: 45, facepull: 15, squat: 80, rdl: 70, lunge: 20, legcurl: 35, calf: 40, row: 50};

// ---------- storage: this browser, and your account's preferences when signed in ----------
var PL = null;
const PL_KEY = 'myo.plan.v1';
const plDef = () => ({week: null, since: null, over: {}, adapt: {}, maxHr: null, goals: [], target: null, opts: {lateAvoid: true, calAdd: false}, notify: {}, gsheet: null, gcalId: null, live: null, run: null});
PL = plDef();
try { const saved = JSON.parse(localStorage.getItem(PL_KEY) || '{}'); Object.assign(PL, saved); PL.opts = {...plDef().opts, ...(saved.opts || {})}; } catch (e) {}
let PL_DEMO = null;
function plW(){
  if (!DEMO.on) return PL;
  if (!PL_DEMO) PL_DEMO = {...plDef(), week: STARTER.slice(), since: addDays(TODAY, -70), maxHr: 190, target: 5, goals: [{id: 'g1', name: 'Half marathon', date: addDays(TODAY, 124)}],
    gsheet: {id: null, name: 'Myo training log', write: true, read: true, demo: true}};
  return PL_DEMO;
}
function plSave(sync){
  if (DEMO.on) return;   // sample data: changes last until the page is closed
  try { localStorage.setItem(PL_KEY, JSON.stringify(PL)); } catch (e) {}
  if (sync !== false && S.prefsRef) savePrefs();
}
// what goes to the account: everything but the session in progress
function plPrefs(){ const {live, run, ...rest} = PL; return rest; }
function plRestore(p){
  if (!p || typeof p !== 'object') return;
  const {live, run} = PL; Object.assign(PL, plDef(), p, {live, run}); PL.opts = {...plDef().opts, ...(p.opts || {})};
  try { localStorage.setItem(PL_KEY, JSON.stringify(PL)); } catch (e) {}
  renderAll();
}

// ---------- the week ----------
const dow = d => (pD(d).getUTCDay() + 6) % 7;   // Monday 0 … Sunday 6
const weekDates = (d = TODAY) => { const m = addDays(d, -dow(d)); return [0, 1, 2, 3, 4, 5, 6].map(i => addDays(m, i)); };
const dShort = d => pD(d).toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', timeZone: 'UTC'});
const dLong = d => pD(d).toLocaleDateString('en-GB', {weekday: 'long', timeZone: 'UTC'});
const dDay = d => pD(d).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', timeZone: 'UTC'});
function planType(d){
  const P = plW(); if (!P.week) return null;
  const o = P.over[d]; if (o) return o.replace(/^!/, '');
  return P.week[dow(d)] || 'rest';
}
const planSkipped = d => /^!/.test(plW().over[d] || '');
const hasPlan = () => !!plW().week;
// a planned session on a day, as logged: any workout counts, and WHOOP lifting sessions do too
function loggedOn(d){
  if (DEMO.on && d === TODAY) return S.logs.workouts.filter(w => w.date === d);   // sample data: today is still to do
  const ws = workOn(d).filter(w => !/walk/i.test(w.type || '') || (w.minutes || 0) >= 30);
  if (!ws.length && SESS.some(s => s.date === d)) return SESS.filter(s => s.date === d).map(s => ({minutes: s.minutes, kind: 'strength', name: 'WHOOP session'}));
  return ws;
}
function maxHrOf(){
  const P = plW(); if (P.maxHr) return {v: P.maxHr, src: DEMO.on ? 'sample data' : 'you'};
  const g = APPLE.workouts.map(w => w.maxHr).filter(v => v > 120 && v < 230);
  return g.length ? {v: Math.max(...g), src: 'your Garmin workouts'} : null;
}
// five zones as a share of max heart rate
function zonesFor(max){
  if (!max) return null;
  const b = [.63, .765, .842, .916].map(f => Math.round(max * f));
  return [{z: 1, lo: null, hi: b[0]}, {z: 2, lo: b[0], hi: b[1]}, {z: 3, lo: b[1] + 1, hi: b[2]}, {z: 4, lo: b[2] + 1, hi: b[3]}, {z: 5, lo: b[3] + 1, hi: null}];
}
const ZCOL = {1: '#7c8cff', 2: '#3de0b5', 3: '#e1c383', 4: '#ff9f6b', 5: '#ff5e8a'};
const zRange = z => z.lo == null ? '< ' + z.hi : z.hi == null ? z.lo + '+' : z.lo + '–' + z.hi;
const zBpm = z => z.lo == null ? '< ' + z.hi + ' bpm' : z.hi == null ? z.lo + '+ bpm' : z.lo + ' – ' + z.hi + ' bpm';
const r5 = m => Math.max(10, Math.round(m / 5) * 5);
// today's change to the plan, from readiness against your usual range
function adaptFor(d, t){
  const T = ST[t]; if (d !== TODAY || !T || T.kind === 'rest' || T.kind === 'easy') return null;
  const P = plW(); if (P.adapt[d] && P.adapt[d].keep) return null;
  const pl = dayPlan(d); if (!pl || pl === 'full') return null;
  const r = BYDATE[d], rg = rangeOf(d, x => BYDATE[x] && BYDATE[x].recovery);
  const lead = 'Readiness is ' + r.recovery + ' today, ' + (rg ? 'below your usual ' + rg[0] + '–' + rg[1] : pl === 'rest' ? 'low' : 'on the low side') + '.';
  const zs = zonesFor((maxHrOf() || {}).v), z2hi = zs ? ' Keep your heart rate under ' + zs[1].hi + '.' : '';
  if (pl === 'rest') return {to: 'walk', name: 'Easy walk', mins: 20, zone: 1, title: T.name + ' swapped for a 20 min walk', why: lead + ' Easy movement helps more than hard work today.'};
  if (T.kind === 'strength') return {sets: -1, mins: r5(T.mins * .8), title: 'One set less on each lift', why: lead + ' Keep your loads and stop each set two reps short of failure.'};
  if (T.zone >= 3) { const m = r5(T.mins * .8), to = T.sport === 'ride' ? 'z2ride' : 'z2run'; return {to, name: ST[to].name, zone: 2, mins: m, title: T.name + ' swapped for Zone 2, ' + m + ' min', why: lead + z2hi}; }
  const m = r5(T.mins * .85); return m < T.mins ? {mins: m, title: 'Shortened from ' + T.mins + ' to ' + m + ' min', why: lead + z2hi} : null;
}
// the session for a day, with today's change applied
function effSession(d){
  const t = planType(d); if (!t) return null;
  const T = ST[t] || ST.rest, ad = adaptFor(d, t), to = ad && ad.to ? ST[ad.to] : T;
  return {t: ad && ad.to ? ad.to : t, base: t, T: to, name: ad && ad.name || to.name, mins: ad && ad.mins || to.mins, zone: ad && ad.zone || to.zone, sets: ad && ad.sets || 0, ad};
}
function slotFor(d, mins){
  if (typeof calDay !== 'function' || !calSrc()) return null;
  let sl = freeSlots(d, mins); if (!sl || !sl.length) return sl;
  const prev = calDay(addDays(d, -1));
  if (plW().opts.lateAvoid && prev && prev.last != null && prev.last >= 22) sl = sl.filter(x => hourOf(x.s, d) >= 10);
  return sl;
}
function dayInfo(d){
  const t = planType(d); if (!t) return null;
  const T = ST[t] || ST.rest, e = effSession(d), logs = DEMO.on && d === TODAY ? S.logs.workouts.filter(w => w.date === d) : loggedOn(d), mins = logs.reduce((a, w) => a + (w.minutes || 0), 0), P = plW();
  const info = {d, t, T, e, logs, kind: T.kind, name: e.name, ico: e.T.ico};
  const plainSub = x => x.T.kind === 'strength' ? x.mins + ' min · ' + (x.T.ex || []).length + ' exercises' : x.T.reps ? x.T.reps + ' × ' + x.T.work + ' min' : x.mins + ' min · ' + ({1: 'Very easy', 2: 'Easy', 3: 'Steady', 4: 'Hard'}[x.zone] || 'Easy');
  if (T.kind === 'rest') {
    const cd = typeof calDay === 'function' ? calDay(d) : null, busy = cd && cd.mins >= 360;
    Object.assign(info, {status: logs.length ? 'done' : 'rest', name: busy ? 'Busy day' : 'Rest day', sub: logs.length ? 'Extra session logged' : 'Rest, or a 20 min walk if you can'});
    return info;
  }
  if (planSkipped(d)) return Object.assign(info, {status: 'skipped', sub: 'Skipped this week'});
  const ad = P.adapt[d];
  if (DEMO.on && d < TODAY) { const a = dow(d) === 2; return Object.assign(info, {status: a ? 'adapted' : 'done', sub: a ? 'Cut to ' + r5(T.mins * .67) + ' min · Low readiness' : plainSub(e)}); }
  if (logs.length) {
    const short = mins && mins < e.mins * .85;
    return Object.assign(info, {status: (ad && ad.applied) || short ? 'adapted' : 'done', sub: short ? 'Cut to ' + mins + ' min' + (ad && ad.why ? ' · Low readiness' : '') : (mins ? mins + ' min' : 'Logged') + (logs[0].name && logs[0].name !== e.name ? ' · ' + logs[0].name : '')});
  }
  if (d < TODAY && P.since && d < P.since) return Object.assign(info, {status: 'before', sub: plainSub(e) + ' · Before your plan started'});
  if (d < TODAY) return Object.assign(info, {status: 'missed', sub: plainSub(e) + ' · Not logged'});
  const sl = slotFor(d, e.mins);
  if (d === TODAY) return Object.assign(info, {status: 'today', sub: e.mins + ' min' + (sl && sl.length ? ' · ' + h24(hourOf(sl[0].s, d)) : '')});
  let sub = plainSub(e);
  if (sl && !sl.length) { const free = weekDates(d).find(x => x > d && planType(x) === 'rest'); sub += free ? ' · Move to ' + pD(free).toLocaleDateString('en-GB', {weekday: 'short', timeZone: 'UTC'}) + '?' : ' · Calendar is full'; }
  return Object.assign(info, {status: 'planned', sub});
}
const BADGE = {done: 'Done', adapted: 'Adapted', today: 'Today', planned: 'Planned', missed: 'Missed', skipped: 'Skipped'};
function weekStats(d = TODAY){
  const xs = weekDates(d).map(dayInfo).filter(x => x && x.kind !== 'rest' && x.status !== 'skipped' && x.status !== 'before');
  return {done: xs.filter(x => x.status === 'done' || x.status === 'adapted').length, total: xs.length};
}
// days in a row you kept to the plan (sessions logged, rest days rested); with no plan, days in a row you trained
function streakDays(){
  const P = plW(), since = P.since || TODAY;
  const kept = d => {
    const did = DEMO.on && d < TODAY && d >= since ? true : loggedOn(d).length > 0;
    if (!P.week || d < since) return did;
    const t = planType(d); return t === 'rest' || planSkipped(d) || did;
  };
  let d = kept(TODAY) && (loggedOn(TODAY).length || planType(TODAY) === 'rest') ? TODAY : addDays(TODAY, -1), n = 0;
  for (let i = 0; i < 730 && d >= FIRST; i++, d = addDays(d, -1)) { if (!kept(d)) break; n++; }
  return n;
}
function totalSessions(){
  const keys = new Set(S.logs.workouts.map(w => w.appleKey).filter(Boolean));
  const ws = S.logs.workouts.length + APPLE.workouts.filter(w => !keys.has(typeof wkKey === 'function' ? wkKey(w) : '')).length + SHEETS.work.length;
  const logged = new Set(S.logs.workouts.map(w => w.date).concat(APPLE.workouts.map(w => w.date)));
  return ws + SESS.filter(s => !logged.has(s.date)).length;
}
function planSubText(){
  const ds = weekDates(), st = weekStats();
  return dDay(ds[0]) + ' – ' + dDay(ds[6]) + (hasPlan() ? ' · ' + st.done + ' of ' + st.total + ' sessions' : '');
}

// ---------- a small menu, anchored to its button ----------
let MENU = null;
function closeMenu(){ if (!MENU) return; const {m, anchor} = MENU; MENU = null; m.remove(); document.removeEventListener('pointerdown', menuAway, true); if (anchor && anchor.isConnected) anchor.focus({preventScroll: true}); }
function menuAway(e){ if (MENU && !MENU.m.contains(e.target) && e.target !== MENU.anchor) closeMenu(); }
function openMenu(anchor, items, label){
  closeMenu();
  const m = el('div', 'my-menu'); m.setAttribute('role', 'menu'); m.setAttribute('aria-label', label || 'Options');
  const fill = (list, back) => {
    m.replaceChildren();
    if (back) { const b = el('button', 'my-mi back', '‹ ' + back.label); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.onclick = () => fill(back.list, back.back); m.append(b); }
    list.filter(Boolean).forEach(it => {
      const b = el('button', 'my-mi' + (it.danger ? ' danger' : '') + (it.on ? ' on' : ''), it.label); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.disabled = !!it.disabled;
      if (it.sub) b.append(el('span', 'my-mi-more', '›'));
      b.onclick = () => { if (it.sub) { fill(it.sub, {label: it.label, list, back}); const f = m.querySelector('button'); if (f) f.focus(); return; } closeMenu(); if (it.run) it.run(); };
      m.append(b);
    });
  };
  fill(items);
  document.body.append(m);
  const r = anchor.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
  m.style.top = (r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  MENU = {m, anchor};
  setTimeout(() => document.addEventListener('pointerdown', menuAway, true), 0);
  m.addEventListener('keydown', e => {
    const bs = [...m.querySelectorAll('button:not(:disabled)')], i = bs.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); }
    else if (e.key === 'Tab') closeMenu();
  });
  const f = m.querySelector('button:not(:disabled)'); if (f) f.focus({preventScroll: true});
}
window.addEventListener('scroll', () => { if (MENU) closeMenu(); }, {passive: true});

// ---------- changes to the plan ----------
function setOver(d, t){ const P = plW(); if (t == null) delete P.over[d]; else P.over[d] = t; plSave(); renderAll(); }
function moveSession(a, b){   // swap two days of this week
  const ta = planType(a), tb = planType(b), P = plW(); P.over[a] = tb; P.over[b] = ta; plSave(); renderAll();
}
function startPlan(template){
  const P = plW(); P.week = template ? template.slice() : Array(7).fill('rest'); P.since = P.since || TODAY; P.over = {}; P.target = P.week.filter(t => t !== 'rest').length;
  plSave(); renderAll();
}
async function logPlanSession(d, x){   // the session as planned, logged in one tap
  const e = x.e || effSession(d);
  if (DEMO.on) { flash('weekMsg', 'Sample data: nothing was saved.'); return; }
  try { await addLog('workouts', {date: d, kind: e.T.kind === 'strength' ? 'strength' : 'cardio', name: e.name, source: 'plan', minutes: e.mins, effort: null, entries: []});
    if (e.ad) { plW().adapt[d] = {applied: true, why: e.ad.why}; plSave(); }
    flash('weekMsg', e.name + ' logged for ' + dLong(d) + '.'); renderAll(); }
  catch (err) { flash('weekMsg', saveErr(err), true); }
}
function dayMenu(btn, x){
  const d = x.d, days = weekDates(d).filter(y => y !== d), past = d < TODAY;
  const typeList = ST_PICK.filter(k => k !== x.t).map(k => ({label: ST[k].name, run: () => setOver(d, k)}));
  const items = x.kind === 'rest' ? [
    {label: 'Add a session', sub: typeList.filter(i => i.label !== 'Rest day')},
    {label: 'Log a workout', run: () => openSheet('workout', null, {kind: 'strength', date: d})}
  ] : [
    !past && x.status !== 'done' && x.status !== 'adapted' ? {label: 'Open session', run: () => openSess(d)} : null,
    d <= TODAY && x.status !== 'done' && x.status !== 'adapted' ? {label: 'Mark as done', run: () => logPlanSession(d, x)} : null,
    {label: 'Log with details', run: () => openSheet('workout', null, {kind: x.kind === 'strength' ? 'strength' : 'cardio', date: d})},
    !past ? {label: 'Move to…', sub: days.map(y => ({label: dLong(y) + ' · ' + (ST[planType(y)] || ST.rest).name, run: () => moveSession(d, y)}))} : null,
    {label: 'Change session', sub: typeList},
    !past && x.status !== 'skipped' ? {label: 'Skip this week', run: () => setOver(d, '!' + x.t)} : null,
    x.status === 'skipped' ? {label: 'Bring it back', run: () => setOver(d, null)} : null,
    plW().over[d] && x.status !== 'skipped' ? {label: 'Back to your usual plan', run: () => setOver(d, null)} : null
  ];
  openMenu(btn, items, 'Options for ' + dLong(d));
}
const moreSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>';

// ---------- Plan screen ----------
function renderWeekPlan(){
  const box = $('weekList'); if (!box) return;
  const P = plW(), ds = weekDates();
  $('weekEmpty').hidden = hasPlan(); box.hidden = $('weekBars').hidden = !hasPlan();
  $('weekEdit').hidden = !hasPlan();
  if (!hasPlan()) return;
  const infos = ds.map(dayInfo), sess = infos.filter(x => x.kind !== 'rest' && x.status !== 'skipped' && x.status !== 'before');
  $('weekBars').replaceChildren(...sess.map(x => el('i', x.status === 'done' || x.status === 'adapted' ? 'on' : x.status === 'today' ? 'now' : null)));
  $('weekBars').setAttribute('aria-label', weekStats().done + ' of ' + sess.length + ' sessions done this week');
  box.replaceChildren(...infos.map(x => {
    const wrap = el('div', 'pl-day'), today = x.d === TODAY;
    wrap.append(el('span', 'pl-date', dShort(x.d)));
    const c = el('div', 'glass dense pl-card ' + (x.kind === 'rest' ? 'rest' : x.status));
    const main = el('button', 'pl-main'); main.type = 'button';
    main.innerHTML = '<span class="td-sessico">' + sico(x.kind === 'rest' ? (x.name === 'Busy day' ? 'cal' : 'bed') : x.ico) + '</span>';
    const tx = el('span', 'pl-text'); tx.append(el('b', null, x.name), el('span', null, x.sub)); main.append(tx);
    if (x.kind === 'rest') { main.setAttribute('aria-label', dLong(x.d) + ': ' + x.name + '. ' + x.sub); main.onclick = () => dayMenu(more, x); }
    else { main.setAttribute('aria-label', dLong(x.d) + ': ' + x.name + ', ' + x.sub + ', ' + BADGE[x.status] + '. Open session'); main.onclick = () => openSess(x.d); }
    c.append(main);
    if (BADGE[x.status] && x.kind !== 'rest') c.append(el('span', 'pl-badge ' + x.status, BADGE[x.status]));
    const more = el('button', 'pl-more'); more.type = 'button'; more.innerHTML = moreSvg; more.setAttribute('aria-label', 'Options for ' + dLong(x.d)); more.setAttribute('aria-haspopup', 'menu');
    more.onclick = () => dayMenu(more, x);
    c.append(more);
    if (today) c.setAttribute('aria-current', 'date');
    wrap.append(c);
    return wrap;
  }));
}
$('weekStarter').addEventListener('click', () => startPlan(STARTER));
$('weekBlank').addEventListener('click', () => { startPlan(null); flash('weekMsg', 'Every day starts as rest. Tap ⋯ on a day to add a session.'); });
$('weekEdit').addEventListener('click', () => {
  const P = plW(), days = [0, 1, 2, 3, 4, 5, 6];
  openMenu($('weekEdit'), [
    {label: 'Usual week', sub: days.map(i => ({label: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i] + ' · ' + ST[P.week[i] || 'rest'].name,
      sub: ST_PICK.map(k => ({label: ST[k].name, on: P.week[i] === k, run: () => { P.week[i] = k; P.target = P.week.filter(t => t !== 'rest').length; plSave(); renderAll(); }}))}))},
    {label: 'Reset this week’s changes', disabled: !weekDates().some(d => P.over[d]), run: () => { weekDates().forEach(d => delete P.over[d]); plSave(); renderAll(); }},
    {label: 'Use the starter week', run: () => startPlan(STARTER)},
    {label: 'Clear the plan', danger: true, run: () => { P.week = null; P.over = {}; plSave(); renderAll(); }}
  ], 'Edit your week');
});

// ---------- the session page ----------
const VIEW_SESS = {d: null};
function openSess(d){
  VIEW_SESS.d = d; VIEW_BACK.session = S.view === 'overview' ? 'overview' : 'training';
  setView('session');
}
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const hmmss = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600); return h ? h + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') : mmss(s); };
function blocksFor(e){
  const T = e.T, m = e.mins;
  if (T.kind === 'easy') return [{n: T.name, z: e.zone || 1, min: m}];
  if (T.reps && e.t === 'intervals') { const out = [{n: 'Warm-up', z: 1, min: 10}]; for (let i = 0; i < T.reps; i++) { out.push({n: 'Hard ' + (i + 1), z: 4, min: T.work}); if (i < T.reps - 1) out.push({n: 'Easy', z: 1, min: T.easy}); } const used = out.reduce((a, b) => a + b.min, 0); out.push({n: 'Cool-down', z: 1, min: Math.max(5, m - used)}); return out; }
  if (e.zone === 3) { const w = 10, c = 10; return [{n: 'Warm-up', z: 1, min: w}, {n: 'Tempo', z: 3, min: Math.max(10, m - w - c)}, {n: 'Cool-down', z: 1, min: c}]; }
  return [{n: 'Warm-up', z: 1, min: 5}, {n: 'Steady', z: e.zone || 2, min: Math.max(5, m - 10)}, {n: 'Cool-down', z: 1, min: 5}];
}
function sessHeading(){
  const d = VIEW_SESS.d || TODAY, e = effSession(d), L = PL.live && PL.live.date === d;
  if (e && e.T.kind === 'strength' && d === TODAY && !(loggedOn(d).length && !L)) {
    const t0 = L && PL.live.start;
    return [e.name, pD(d).toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC'}) + ' · ' + (t0 ? hmmss((Date.now() - t0) / 1000) : '0:00'), true];
  }
  return ['Session', '', false];
}
function renderSess(){
  const box = $('sessPage'); if (!box || S.view !== 'session') return;
  const d = VIEW_SESS.d || TODAY, e = effSession(d);
  box.replaceChildren();
  if (!e) { box.append(card(null, el('p', 'td-body', 'There is no plan for this day yet.'), (() => { const b = el('button', 'my-btn primary', 'Plan your week'); b.type = 'button'; b.onclick = () => setView('training'); return b; })())); return; }
  const logs = loggedOn(d);
  if (e.T.kind === 'strength' && d === TODAY && !(logs.length && !(PL.live && PL.live.date === d))) return renderLift(box, d, e);
  renderCardio(box, d, e, logs);
}
function renderCardio(box, d, e, logs){
  const T = e.T, P = plW(), zs = zonesFor((maxHrOf() || {}).v);
  const head = el('div', 'ss-head');
  head.append(el('h2', 'ss-title', e.name), el('p', 'ss-sub', dLong(d) + ' · ' + e.mins + ' min · ' + (T.kind === 'strength' ? (T.ex || []).length + ' exercises' : {1: 'Very easy', 2: 'Easy aerobic', 3: 'Steady', 4: 'Hard intervals'}[e.zone] || 'Easy')));
  box.append(head);
  // in progress
  const run = PL.run && PL.run.date === d ? PL.run : null;
  if (run) box.append(liveRunCard(run));
  if (logs.length && !run) {
    box.append(card('Logged', rows(logs.map(w => [w.name || (w.type || 'Workout'), (w.minutes ? w.minutes + ' min' : 'Done') + (w.hr ? ' · ' + w.hr + ' bpm' : '')]))));
  }
  const why = card(null, el('span', 'td-label', 'Why this session'), el('p', 'ss-why', WHY[T.kind === 'strength' ? 'strength' : T.kind === 'easy' ? 'easy' : e.zone] || WHY[2]));
  why.classList.add('ss-whycard'); box.append(why);
  if (e.ad && !logs.length) {
    const n = el('div', 'card ss-adapt'), ch = el('span', 'my-nchar mc-host'); ch.setAttribute('aria-hidden', 'true');
    if (window.MyoCompanion) MyoCompanion.create(ch, {size: 36, still: true});
    const t = el('div', 'ss-adtext'); t.append(el('b', null, e.ad.title), el('span', null, e.ad.why));
    n.append(ch, t); box.append(n);
  }
  if (T.kind !== 'strength') {
    const bl = blocksFor(e), tot = bl.reduce((a, b) => a + b.min, 0);
    const bar = el('div', 'ss-seg'); bl.forEach(b => { const i = el('i'); i.style.flex = b.min; i.style.background = ZCOL[b.z]; bar.append(i); });
    bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', bl.map(b => b.n + ' ' + b.min + ' min, zone ' + b.z).join('; '));
    const list = el('div', 'ss-blocks');
    const merged = bl.length > 7 ? [bl[0], {n: T.reps + ' × ' + T.work + ' min hard, ' + T.easy + ' min easy', z: 4, min: bl.slice(1, -1).reduce((a, b) => a + b.min, 0), multi: true}, bl[bl.length - 1]] : bl;
    merged.forEach(b => {
      const r = el('div', 'ss-block'), chip = el('span', 'ss-z', 'Z' + b.z); chip.style.background = ZCOL[b.z] + '33'; chip.style.color = ZCOL[b.z];
      const z = zs && zs[b.z - 1], tx = el('span', 'ss-btext'); tx.append(el('b', null, b.n), el('span', null, z ? zBpm(z) : 'Zone ' + b.z));
      r.append(chip, tx, el('b', 'ss-bmin', b.min + ':00')); list.append(r);
    });
    box.append(headCard('Blocks', tot + ':00', bar, list));
    box.append(zonesCard(e.zone));
  } else {
    box.append(card('Exercises', rows((T.ex || []).map(k => { const x = DEFX[k] || DEFX.other; return [exName(k), Math.max(1, x.s + e.sets) + ' × ' + x.r]; }))));
  }
  // actions
  const act = el('div', 'ss-actions');
  if (d === TODAY && T.kind !== 'strength' && !run && !logs.length) { const s = el('button', 'my-btn primary', 'Start session'); s.type = 'button'; s.onclick = () => { PL.run = {date: d, name: e.name, start: Date.now(), blocks: blocksFor(e)}; plSave(false); renderSess(); sessTick(); }; act.append(s); }
  const two = el('div', 'ss-two');
  if (d <= TODAY && !logs.length && !run) { const l = el('button', 'my-btn secondary', 'Log as done'); l.type = 'button'; l.onclick = async () => { await logPlanSession(d, {e}); renderSess(); }; two.append(l); }
  const a = el('button', 'my-btn secondary', 'Adapt'); a.type = 'button'; a.setAttribute('aria-haspopup', 'menu');
  a.onclick = () => openMenu(a, [
    e.ad ? {label: 'Keep the original (' + ST[e.base].mins + ' min)', run: () => { plW().adapt[d] = {keep: true}; plSave(); renderAll(); }} : null,
    !e.ad && P.adapt[d] && P.adapt[d].keep ? {label: 'Use Myo’s suggestion again', run: () => { delete plW().adapt[d]; plSave(); renderAll(); }} : null,
    {label: 'Change session', sub: ST_PICK.filter(k => k !== e.base && k !== 'rest').map(k => ({label: ST[k].name, run: () => setOver(d, k)}))},
    d >= TODAY ? {label: 'Move to…', sub: weekDates(d).filter(y => y !== d && y >= TODAY).map(y => ({label: dLong(y) + ' · ' + (ST[planType(y)] || ST.rest).name, run: () => { moveSession(d, y); VIEW_SESS.d = y; renderSess(); }}))} : null,
    {label: 'Ask Myo', run: () => askMyo('How should I adapt today’s ' + e.name.toLowerCase() + '?')}
  ], 'Adapt this session');
  two.append(a); act.append(two);
  box.append(act);
  const msg = el('p', 'msgline'); msg.id = 'sessMsg'; msg.setAttribute('aria-live', 'polite'); box.append(msg);
}
function zonesCard(active){
  const mh = maxHrOf(), zs = zonesFor(mh && mh.v), c = card('Your heart rate zones');
  if (zs) {
    const g = el('div', 'ss-zones');
    zs.forEach(z => { const t = el('div', 'ss-zt' + (z.z === active ? ' on' : '')); t.style.setProperty('--zc', ZCOL[z.z]); t.append(el('b', null, 'Z' + z.z), el('span', null, zRange(z))); g.append(t); });
    c.append(g);
  }
  const note = el('p', 'ss-note', zs ? 'From your max heart rate, ' + mh.v + ' bpm (' + mh.src + '). ' : 'Add your max heart rate to see your five zones. ');
  const edit = el('button', 'td-link', zs ? 'Edit' : 'Add max heart rate'); edit.type = 'button'; note.append(edit); c.append(note);
  const form = el('form', 'ss-hrform'); form.hidden = true;
  const inp = el('input'); inp.type = 'number'; inp.min = 120; inp.max = 230; inp.inputMode = 'numeric'; inp.id = 'maxHrIn'; inp.value = mh ? mh.v : '';
  const lab = el('label', null, 'Max heart rate (bpm)'); lab.htmlFor = 'maxHrIn';
  const save = el('button', 'my-btn primary sm', 'Save'); save.type = 'submit';
  form.append(lab, inp, save); c.append(form);
  edit.onclick = () => { form.hidden = !form.hidden; if (!form.hidden) inp.focus(); };
  form.onsubmit = ev => { ev.preventDefault(); const v = Math.round(+inp.value); if (!(v >= 120 && v <= 230)) { inp.setCustomValidity('Between 120 and 230'); inp.reportValidity(); return; } inp.setCustomValidity(''); plW().maxHr = v; plSave(); renderSess(); };
  return c;
}
function liveRunCard(run){
  const c = card(null); c.classList.add('ss-live');
  const big = el('b', 'ss-clock'); big.dataset.tick = 'run'; const blk = el('span', 'ss-now'); blk.dataset.tick = 'block';
  const prog = el('div', 'ss-prog'); prog.append(el('i')); prog.dataset.tick = 'prog';
  const fin = el('button', 'my-btn primary', 'Finish and save'); fin.type = 'button';
  fin.onclick = async () => {
    const mins = Math.max(1, Math.round((Date.now() - run.start) / 60000)), name = run.name;
    PL.run = null; plSave(false);
    if (DEMO.on) { renderSess(); flash('sessMsg', 'Sample data: nothing was saved.'); return; }
    try { await addLog('workouts', {date: run.date, kind: 'cardio', name, source: 'plan', minutes: mins, effort: null, entries: []}); renderAll(); flash('sessMsg', name + ' saved, ' + mins + ' min.'); }
    catch (err) { flash('sessMsg', saveErr(err), true); }
  };
  const can = el('button', 'my-btn secondary', 'Cancel'); can.type = 'button'; can.onclick = () => { PL.run = null; plSave(false); renderSess(); };
  const two = el('div', 'ss-two'); two.append(can, fin);
  c.append(el('span', 'td-label', 'In progress'), big, blk, prog, two);
  return c;
}
function tickRun(){
  const run = PL.run; if (!run) return;
  const s = (Date.now() - run.start) / 1000; let acc = 0, cur = run.blocks[run.blocks.length - 1], left = 0;
  for (const b of run.blocks) { if (s < (acc + b.min) * 60) { cur = b; left = (acc + b.min) * 60 - s; break; } acc += b.min; }
  const tot = run.blocks.reduce((a, b) => a + b.min, 0) * 60;
  document.querySelectorAll('[data-tick="run"]').forEach(x => x.textContent = hmmss(s));
  document.querySelectorAll('[data-tick="block"]').forEach(x => x.textContent = s >= tot ? 'All blocks done. Finish when you are ready.' : cur.n + ' · Zone ' + cur.z + ' · ' + mmss(left) + ' left');
  document.querySelectorAll('[data-tick="prog"] i').forEach(x => x.style.width = Math.min(100, s / tot * 100) + '%');
}

// ---------- the strength logger ----------
function lastEntry(ex){
  let best = null;
  S.logs.workouts.concat(SHEETS.work).forEach(w => (w.entries || []).forEach(x => { if (x.ex === ex && x.load && (!best || w.date > best.date)) best = {...x, date: w.date}; }));
  return best;
}
function liftInit(d, e){
  const prog = (SHEETS.plan && SHEETS.plan[d]) || [];
  const list = prog.length ? prog.map(x => ({ex: x.ex || 'other', name: x.name, s: x.sets || 3, r: +x.reps || 8, kg: x.load || null}))
    : (e.T.ex || []).map(k => { const x = DEFX[k] || DEFX.other; return {ex: k, s: x.s, r: x.r, kg: null}; });
  return {date: d, base: e.base, name: e.name, start: null, rest: null, open: 0, ex: list.map(x => {
    const def = DEFX[x.ex] || DEFX.other, n = Math.max(1, x.s + (e.sets || 0)), last = DEMO.on ? (DEMO_KG[x.ex] ? {load: DEMO_KG[x.ex], reps: x.r, rpe: 7.5} : null) : lastEntry(x.ex);
    let kg = x.kg || (last && last.load) || null, chip = null, from = n;
    if (!x.kg && last && last.load && !def.bw && (last.rpe == null || last.rpe <= 8) && (last.reps || 0) >= x.r && n >= 2) {
      const up = last.load + (LOWER_EX.has(x.ex) ? 5 : 2.5); from = Math.min(n - 1, Math.ceil(n / 2)); chip = 'Try ' + last.load + ' → ' + up + ' kg on set ' + (from + 1);
      return {ex: x.ex, name: x.name || exName(x.ex), bw: !!def.bw, chip, sets: [...Array(n)].map((_, i) => ({reps: x.r, kg: i < from ? last.load : up, rest: i < n - 1 ? def.rest : null, done: false}))};
    }
    return {ex: x.ex, name: x.name || exName(x.ex), bw: !!def.bw, chip, sets: [...Array(n)].map((_, i) => ({reps: x.r, kg: def.bw ? null : kg, rest: i < n - 1 ? def.rest : null, done: false}))};
  })};
}
function renderLift(box, d, e){
  if (!PL.live || PL.live.date !== d || PL.live.base !== e.base) { PL.live = liftInit(d, e); plSave(false); }
  const L = PL.live;
  const nextIdx = L.ex.findIndex(x => x.sets.some(s => !s.done));
  if (L.open == null || L.open >= L.ex.length) L.open = Math.max(0, nextIdx);
  if (e.ad) { const n = el('p', 'ss-liftnote'); n.textContent = e.ad.title + '. ' + e.ad.why; box.append(n); }
  L.ex.forEach((x, i) => {
    if (i === L.open) { box.append(liftCard(L, x, i)); return; }
    const r = el('button', 'glass dense ss-exrow'); r.type = 'button';
    const done = x.sets.filter(s => s.done).length;
    r.innerHTML = '<span class="td-sessico">' + sico('lift') + '</span>';
    const t = el('span', 'pl-text'); t.append(el('b', null, x.name), el('span', null, x.sets.length + ' sets · ' + x.sets[0].reps + ' reps · ' + (x.bw ? 'Bodyweight' : x.sets[0].kg ? x.sets[0].kg + ' kg' : 'Add load')));
    r.append(t);
    if (done === x.sets.length) r.append(el('span', 'pl-badge done', 'Done'));
    else if (i === (nextIdx === L.open ? L.ex.findIndex((y, j) => j > L.open && y.sets.some(s => !s.done)) : nextIdx)) r.append(el('span', 'ss-upnext', 'Up next'));
    r.insertAdjacentHTML('beforeend', '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    r.onclick = () => { L.open = i; plSave(false); renderSess(); };
    box.append(r);
  });
  // Myo's bar: what to do next, or how to adjust; the + adds an exercise
  const bar = el('div', 'ss-myobar'), ch = el('span', 'my-nchar mc-host'); ch.setAttribute('aria-hidden', 'true');
  if (window.MyoCompanion) MyoCompanion.create(ch, {size: 30, still: true});
  const nx = L.ex.find(x => x.sets.some(s => !s.done)), pl = dayPlan(d);
  const tip = !nx ? 'All sets done. Finish to save the session.' : pl === 'easy' ? 'Readiness is on the low side: stop each set two reps short of failure.' : 'Up next: ' + nx.name + ', ' + nx.sets.filter(s => !s.done).length + ' × ' + nx.sets[0].reps + '.';
  const ask = el('button', 'ss-myotext', tip); ask.type = 'button'; ask.setAttribute('aria-label', tip + ' Ask Myo about this session');
  ask.onclick = () => askMyo(nx ? 'Suggest a swap for ' + nx.name.toLowerCase() + ' in today’s ' + e.name.toLowerCase() + '.' : 'How did today’s ' + e.name.toLowerCase() + ' go against my plan?');
  const add = el('button', 'ss-add'); add.type = 'button'; add.setAttribute('aria-label', 'Add an exercise'); add.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  add.onclick = () => openMenu(add, Object.keys(DEFX).filter(k => k !== 'other' && !L.ex.some(x => x.ex === k)).map(k => ({label: exName(k), run: () => {
    const def = DEFX[k], last = lastEntry(k); L.ex.push({ex: k, name: exName(k), bw: !!def.bw, chip: null, sets: [...Array(def.s)].map((_, i) => ({reps: def.r, kg: def.bw ? null : last ? last.load : null, rest: i < def.s - 1 ? def.rest : null, done: false}))});
    L.open = L.ex.length - 1; plSave(false); renderSess(); }})), 'Add an exercise');
  bar.append(ch, ask, add); box.append(bar);
  const msg = el('p', 'msgline'); msg.id = 'sessMsg'; msg.setAttribute('aria-live', 'polite'); box.append(msg);
}
function liftCard(L, x, i){
  const c = el('div', 'glass dense card my-card ss-lift');
  const h = el('div', 'ss-lhead'), ico = el('span', 'td-sessico ss-lico'); ico.innerHTML = sico('lift');
  const tx = el('span', 'pl-text'); const def = DEFX[x.ex] || DEFX.other;
  tx.append(el('b', null, x.name), el('span', null, x.sets.length + ' sets · ' + x.sets[0].reps + ' reps · Rest ' + mmss(def.rest)));
  h.append(ico, tx); c.append(h);
  const chip = el('p', 'ss-chip'); chip.dataset.tick = 'rest';
  if (x.chip) chip.textContent = '✦ ' + x.chip; else chip.hidden = !L.rest;
  c.append(chip);
  const t = el('table', 'ss-sets'); t.innerHTML = '<thead><tr><th scope="col">Set</th><th scope="col">Rest</th><th scope="col">Reps</th><th scope="col">kg</th><th scope="col"><span class="sr">Done</span></th></tr></thead>';
  const tb = el('tbody');
  x.sets.forEach((s, j) => {
    const tr = el('tr', s.done ? 'done' : null);
    const num = (v, k, lab, step) => { const inp = el('input'); inp.type = 'number'; inp.inputMode = 'decimal'; inp.step = step; inp.min = 0; inp.value = v == null ? '' : v; inp.placeholder = k === 'kg' && x.bw ? 'BW' : '–'; inp.setAttribute('aria-label', lab + ', set ' + (j + 1));
      inp.onchange = () => { const n = inp.value === '' ? null : +inp.value; s[k] = n; if (k === 'kg') x.sets.forEach((o, m) => { if (m > j && !o.done && (o.kg == null || o.kg === v)) o.kg = n; }); plSave(false); }; return inp; };
    const td = (kid) => { const c = el('td'); if (typeof kid === 'string') c.textContent = kid; else c.append(kid); return c; };
    const chk = el('button', 'ss-check' + (s.done ? ' on' : '')); chk.type = 'button'; chk.setAttribute('aria-pressed', String(s.done)); chk.setAttribute('aria-label', 'Set ' + (j + 1) + ' done');
    chk.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12 4 4 8-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    chk.onclick = () => {
      s.done = !s.done;
      if (s.done) { if (!L.start) L.start = Date.now(); L.rest = s.rest ? Date.now() + s.rest * 1000 : null; if (x.sets.every(o => o.done)) { const n = L.ex.findIndex(y => y.sets.some(o => !o.done)); if (n >= 0) L.open = n; L.rest = null; } }
      plSave(false); renderSess(); viewHeading(); sessTick();
    };
    tr.append(td(String(j + 1)), td(s.rest ? mmss(s.rest) : '—'), td(num(s.reps, 'reps', 'Reps', 1)), td(num(s.kg, 'kg', 'Load in kg', 2.5)), td(chk));
    tb.append(tr);
  });
  t.append(tb); c.append(t);
  const row = el('div', 'ss-lfoot');
  const addSet = el('button', 'td-link', '+ Add a set'); addSet.type = 'button'; addSet.onclick = () => { const l = x.sets[x.sets.length - 1]; if (l) l.rest = l.rest || def.rest; x.sets.push({reps: l ? l.reps : def.r, kg: l ? l.kg : null, rest: null, done: false}); plSave(false); renderSess(); };
  const rm = el('button', 'td-link muted', 'Remove exercise'); rm.type = 'button'; rm.onclick = () => { L.ex.splice(i, 1); L.open = 0; plSave(false); renderSess(); };
  row.append(addSet, rm); c.append(row);
  return c;
}
function liftMenu(btn){
  const L = PL.live; if (!L) return;
  const doneSets = L.ex.reduce((a, x) => a + x.sets.filter(s => s.done).length, 0);
  openMenu(btn, [
    {label: 'Finish and save', disabled: !doneSets, run: finishLift},
    {label: 'Ask Myo', run: () => askMyo('How should I adjust the rest of today’s ' + L.name.toLowerCase() + '?')},
    {label: 'Discard this workout', danger: true, run: () => { PL.live = null; plSave(false); setView(VIEW_BACK.session || 'training'); }}
  ], 'Workout options');
}
async function finishLift(){
  const L = PL.live; if (!L) return;
  const entries = [];
  L.ex.forEach(x => { const groups = new Map(); x.sets.filter(s => s.done).forEach(s => { const k = (s.kg || 0) + '|' + (s.reps || 0); groups.set(k, (groups.get(k) || 0) + 1); });
    groups.forEach((n, k) => { const [kg, reps] = k.split('|').map(Number); entries.push({ex: EXNAME[x.ex] ? x.ex : 'other', load: kg || 0, reps, rpe: null, sets: n, loss: null}); }); });
  const mins = L.start ? Math.max(1, Math.round((Date.now() - L.start) / 60000)) : null;
  PL.live = null; plSave(false);
  if (DEMO.on) { setView('training'); flash('weekMsg', 'Sample data: the workout was not saved.'); return; }
  try { await addLog('workouts', {date: L.date, kind: 'strength', name: L.name, source: 'plan', minutes: mins, effort: null, entries}); setView('training'); flash('weekMsg', L.name + ' saved' + (mins ? ', ' + mins + ' min' : '') + '.'); }
  catch (err) { PL.live = L; plSave(false); flash('sessMsg', saveErr(err), true); }
}
$('viewMore').addEventListener('click', () => liftMenu($('viewMore')));
let SESS_TIMER = null;
function sessTick(){
  clearInterval(SESS_TIMER);
  const need = () => S.view === 'session' && ((PL.live && PL.live.start) || PL.run);
  if (!need()) return;
  SESS_TIMER = setInterval(() => {
    if (!need()) { clearInterval(SESS_TIMER); return; }
    if (PL.live && PL.live.start) { const h = sessHeading(); $('viewSub').textContent = h[1]; }
    const r = PL.live && PL.live.rest, chip = document.querySelector('[data-tick="rest"]');
    if (chip) { if (r && r > Date.now()) { chip.hidden = false; chip.textContent = 'Rest ' + mmss((r - Date.now()) / 1000); chip.classList.add('rest'); }
      else if (r) { PL.live.rest = null; chip.textContent = 'Rest over: next set when you are ready'; chip.classList.remove('rest'); } }
    tickRun();
  }, 1000);
  tickRun();
}
// the Today card's session comes from the plan when there is one
function planToday(d){
  if (!PL || !hasPlan()) return null;
  const x = dayInfo(d); if (!x) return null;
  return x;
}
