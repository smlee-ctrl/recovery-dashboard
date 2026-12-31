// ═══════════ Four destinations: Neurological Recovery, Mental Performance, AI Coach, Workout Log ═══════════
// Inserted by build.sh after redesign.js, inside app.js's closure. Features that were cut (meal logging, the weekly
// planner and calendar, standalone notes, tile arranging, the separate body explorer) are taken out of navigation
// only: their code and anything saved with them stay, so nothing is lost. Every number here comes from logged or
// imported data; lift readiness is an estimate from training load and is always labelled as one.

/* ---------- navigation ---------- */
RX_RR.splice(0, RX_RR.length, ['overview', 'Today'], ['lifts', 'Lift readiness'], ['physical', 'Sleep & strain'], ['perf', 'Breakdown'], ['trends', 'History']);
RX_MT.splice(0, RX_MT.length, ['mind', 'Check-in'], ['mcards', 'Cards'], ['mlib', 'Exercises'], ['mprep', 'Competition'], ['mjournal', 'Journal']);
VIEWS.wlog = ['Workout Log', '']; VIEWS.lifts = ['Lift readiness', '']; VIEWS.mcards = ['Mental Performance', ''];
DESK_PAGES.push('wlog', 'lifts', 'mcards');
Object.assign(DESK_ONLY, {wlog: 'training', lifts: 'overview', mcards: 'mind', plan: 'training', strength: 'training', insights: 'training'});
Object.assign(DESK_TITLE, {overview: 'Neurological Recovery', wlog: 'Workout Log', lifts: 'Lift readiness', mcards: 'Motivation cards', physical: 'Sleep & strain', mind: 'Mental Performance'});
var FL_NAV = {rr: ['overview', 'physical', 'cns', 'trends', 'detail', 'perf', 'lifts'], mt: ['mind', 'mprep', 'mlib', 'mjournal', 'minsights', 'mcards'],
  co: ['coach', 'memory'], wl: ['wlog', 'plan', 'strength', 'insights', 'session', 'training']};
// The sidebar holds the sub-pages too: Neurological Recovery and Mental Performance open like a notebook, with their
// pages listed under them on a tree line. The group you're in opens by itself; its arrow folds it away.
const FL_KIDS = {rr: [['overview', 'heart', 'Today'], ['lifts', 'shield', 'Lift readiness', 'lift'], ['physical', 'bed', 'Sleep & strain'], ['perf', 'chart', 'Breakdown'], ['trends', 'calendar', 'History']],
  mt: [['mind', 'pencil', 'Check-in', 'ck'], ['mcards', 'doc', 'Cards', 'cards'], ['mlib', 'bed', 'Exercises'], ['mprep', 'calendar', 'Competition'], ['mjournal', 'chart', 'Journal', 'jr']]};
var FL_OPEN = {}, FL_LASTV = null;
// One selection surface for the sidebar. Measure in scroll coordinates so
// scrolling and accordion reflow never detach it from the selected row.
function flGlass(nav) {
  const lens = el('div', 'myo-lens');
  lens.setAttribute('aria-hidden', 'true');
  nav.prepend(lens);
  const side = nav.closest('#dkSide');
  let frame, last, page;
  function place() {
    const compact = document.body.classList.contains('dk-mini');
    const group = nav.querySelector('.fl-grp.active');
    const row = group ? (!compact && group.classList.contains('open') && group.querySelector('.fl-kid[aria-current]')) ||
      group.querySelector('.fl-ghead') : nav.querySelector(':scope > .dk-item[aria-current]');
    lens.hidden = !row || !row.offsetWidth;
    if (lens.hidden) { last = null; return; }
    const start = last && last !== row && lens.getBoundingClientRect();
    const rect = row.getBoundingClientRect(), box = nav.getBoundingClientRect();
    Object.assign(lens.style, {left: rect.left-box.left+nav.scrollLeft+'px', top: rect.top-box.top+nav.scrollTop+'px',
      width: rect.width+'px', height: rect.height+'px'});
    const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (start && motion) {
      lens.getAnimations().forEach(a => a.cancel());
      lens.animate([{transform:'translate('+(start.left-rect.left)+'px,'+(start.top-rect.top)+'px) scaleX('+start.width/rect.width+')'},
        {transform:'scaleY(1.06)',offset:.72},{transform:'none'}], {duration:230,easing:'cubic-bezier(.2,.8,.25,1)'});
    }
    last = row;
    const desk = document.getElementById('desk');
    if (motion && desk && !desk.hidden && page && page !== S.view) {
      desk.animate([{opacity:.65,translate:'0 4px'},{opacity:1,translate:'none'}],{duration:160,easing:'ease-out'});
    }
    page = S.view;
  }
  function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(place); }
  const resize = new ResizeObserver(place);
  resize.observe(nav);
  nav.querySelectorAll('.fl-kids').forEach(k => resize.observe(k));
  new MutationObserver(schedule).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current','aria-expanded']});
  nav.addEventListener('transitionend', e => {
    if (e.target.classList.contains('fl-kids')) schedule();
  });
  const toggle = side.querySelector('.dk-toggle');
  function syncSize() {
    const mini = document.body.classList.contains('dk-mini');
    toggle.setAttribute('aria-label',mini ? 'Expand sidebar' : 'Collapse sidebar');
    toggle.setAttribute('aria-expanded',String(!mini));
    toggle.title = toggle.getAttribute('aria-label');
    lens.getAnimations().forEach(a => a.cancel());
    last = null;
    place();
  }
  toggle.addEventListener('click',syncSize);
  syncSize();
  schedule();
}
function flSide(nav, item, head, clock, hist){
  const grp = (id, v, icon, label) => {
    const w = hx('div', 'fl-grp'); w.dataset.grp = id;
    const h = item(v, icon, label, id); h.classList.add('fl-ghead'); h.setAttribute('aria-expanded', 'false'); h.setAttribute('aria-controls', 'flKids-' + id);
    const chev = el('span', 'fl-chev'); chev.setAttribute('aria-hidden', 'true');
    chev.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    h.append(chev);
    // in the group already: the header folds it; from elsewhere: it opens the group's first page
    h.onclick = () => { if ((FL_NAV[id] || []).includes(S.view)) { FL_OPEN[id] = !w.classList.contains('open'); flSideSync(); } else { FL_OPEN[id] = true; setView(v); } };
    const kids = hx('div', 'fl-kids', ...FL_KIDS[id].map(([kv, ic, t, n]) => { const k = item(kv, 'rx:' + ic, t, kv, n); k.classList.add('fl-kid'); return k; }));
    kids.id = 'flKids-' + id; kids.setAttribute('role', 'group'); kids.setAttribute('aria-label', label + ' pages');
    w.append(h, kids); return w;
  };
  nav.append(head('Myo'), grp('rr', 'overview', 'rx:heart', 'Neurological Recovery'), grp('mt', 'mind', 'rx:bed', 'Mental Performance'),
    item('coach', 'rx:mail', 'AI Coach', 'co'), item('wlog', 'dumbbell', 'Workout Log', 'wl'), el('hr', 'rx-shr'), head('Coach history', clock), hist);
  flGlass(nav);
}
function flSideSync(){
  const v = S.view, moved = v !== FL_LASTV; FL_LASTV = v;
  document.querySelectorAll('#dkSide .fl-grp').forEach(w => {
    const id = w.dataset.grp, inside = (FL_NAV[id] || []).includes(v);
    if (moved && inside) FL_OPEN[id] = true;   // arriving in a group opens it
    const open = FL_OPEN[id] == null ? inside : FL_OPEN[id];
    w.classList.toggle('open', open); w.classList.toggle('active', inside);
    w.querySelector('.fl-kids').inert = !open;
    w.querySelector('.fl-ghead').setAttribute('aria-expanded', String(open));
    w.querySelectorAll('.fl-kid').forEach(k => { k.tabIndex = open ? 0 : -1; const cur = k.dataset.dk === v || (k.dataset.dk === 'overview' && ['cns', 'detail'].includes(v)) || (k.dataset.dk === 'mjournal' && v === 'minsights'); if (cur) k.setAttribute('aria-current', 'page'); else k.removeAttribute('aria-current'); });
  });
  // small counts on the right, only from data the app holds
  const meta = {lift: (() => { const r = FL_LIFTS.map(([k]) => flLift(k, S.sel).ready).filter(x => x != null); return r.length ? Math.round(Math.min(...r)) + '%' : ''; })(),
    ck: mdCheck(S.sel) ? '✓' : '', cards: String(MC.length)};
  document.querySelectorAll('#dkSide .fl-kid .rx-sn').forEach(c => { if (!(c.dataset.n in meta)) return; c.textContent = meta[c.dataset.n]; c.hidden = !meta[c.dataset.n]; });
}
const flSideMeta = rxSideMeta;
rxSideMeta = function(){ flSideMeta(); try { flSideSync(); } catch (e) { console.warn('Myo sidebar', e); } };
// the sub-pages now live in the sidebar, so the page toolbars drop their tab rows
const flBar = rxBar;
rxBar = function(title, sub, items, cur, label){ flBar(title, sub, items === RX_RR || items === RX_MT ? null : items, cur, label); };
function flCur(dk, v){ return (dk !== 'rr' && dk !== 'mt' && (FL_NAV[dk] || []).includes(v)) || dk === v || (dk === 'you' && (v === 'page' || v === 'apps')); }
// tile arranging is gone from the main experience
{ const a = $('edit'); if (a) a.hidden = true; }

/* ---------- lift-specific readiness (estimated) ---------- */
const FL_LIFTS = [['squat', 'Squat'], ['bench', 'Bench press'], ['deadlift', 'Deadlift']];
// what else loads the same tissue, in words the athlete would use
const FL_OVERLAP = {squat: [['deadlift', 'hips and lower back'], ['lunge', 'quads'], ['legpress', 'quads']], deadlift: [['squat', 'hips and lower back'], ['rdl', 'hamstrings and lower back']],
  bench: [['ohp', 'shoulders and triceps'], ['dip', 'chest and triceps']]};
const flAll = () => S.logs.workouts.concat(SHEETS.work, APPLE.workouts || []).filter(w => (w.entries || []).length);
const flTon = x => (x.load || 0) * (x.reps || 0) * (x.sets || 1);
function flDays(ex, d, n){   // per-day [tonnage, top load, max RPE] for the n days ending on d
  const ds = dkWindow(n, d), by = {};
  flAll().forEach(w => { if (w.date > d || w.date < ds[0]) return; (w.entries || []).forEach(x => { if (x.ex !== ex) return;
    const o = by[w.date] = by[w.date] || {ton: 0, top: 0, rpe: null, sets: 0}; o.ton += flTon(x); o.top = Math.max(o.top, x.load || 0); o.sets += x.sets || 1;
    if (x.rpe != null) o.rpe = Math.max(o.rpe || 0, x.rpe); }); });
  return ds.map(x => [x, by[x] || null]);
}
function flLift(ex, d){
  const days = flDays(ex, d, 28), sum = a => a.reduce((s, [, o]) => s + (o ? o.ton : 0), 0);
  const acute = sum(days.slice(-7)), chronic = sum(days) / 4, ratio = chronic > 0 ? acute / chronic : null;
  const hit = days.filter(([, o]) => o), last = hit[hit.length - 1] || null;
  const rpes = days.slice(-14).map(([, o]) => o && o.rpe).filter(v => v != null);
  const rd = nsReadyOn(d), ready = dkLift(rd, ex);
  const since = last ? Math.round((pD(d) - pD(last[0])) / 864e5) : null;
  const notes = [];
  if (last && since <= 2 && last[1].rpe != null && last[1].rpe >= 8.5) notes.push('Heavy session ' + (since === 0 ? 'today' : since === 1 ? 'yesterday' : since + ' days ago') + ' (top RPE ' + last[1].rpe + ').');
  if (ratio != null && ratio >= 1.3) notes.push('This week’s volume is ' + ratio.toFixed(1) + '× your 4-week weekly average.');
  else if (ratio != null && ratio <= 0.6 && acute > 0) notes.push('Lighter week: ' + Math.round(100 * ratio) + '% of your usual weekly volume.');
  (FL_OVERLAP[ex] || []).forEach(([o, part]) => { const h = flDays(o, d, 3).filter(([, q]) => q); if (h.length) notes.push((EXNAME[o] || o) + ' on ' + dkShort(h[h.length - 1][0]) + ' also loaded your ' + part + '.'); });
  const r = BYDATE[d]; if (r && r.recovery != null && r.recovery < 34) notes.push('Overall recovery is low (' + r.recovery + '%), which slows how fast this fatigue clears.');
  if (!last) notes.push('No ' + (EXNAME[ex] || ex).toLowerCase() + ' logged in the last 28 days, so this estimate comes only from your other training and recovery.');
  return {ex, name: EXNAME[ex] || ex, ready, acute, chronic, ratio, last, since, rpe: rpes.length ? Math.max(...rpes) : null, rpeAvg: rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null, days, notes};
}
function flBars(ds, name, color, vals, o){ const h = vals.filter(v => v != null); return rxChart(ds, [], Object.assign({lo: 0, hi: 1, bars: h.length ? [{name, color, vals, max: Math.max(...h)}] : []}, o)); }
const flKg = v => v >= 10000 ? Math.round(v / 1000) + 't' : Math.round(v).toLocaleString('en-GB') + ' kg';
const flWord = v => v == null ? 'No estimate' : v >= 67 ? 'Ready to push' : v >= 34 ? 'Keep it controlled' : 'Go light or swap';
function flLiftMini(L){
  const tone = L.ready == null ? 'none' : L.ready >= 67 ? 'good' : L.ready >= 34 ? 'warn' : 'bad';
  const b = rxCard('fl-lift', hx('div', 'fl-lhead', hx('h3', 'fl-llab', L.name), hx('span', 'fl-lchip', flWord(L.ready))),
    hx('b', 'fl-lnum', L.ready == null ? '—' : Math.round(L.ready) + '%'),
    hx('p', 'fl-lsub', L.last ? 'Last: ' + dkShort(L.last[0]) + ' · top ' + L.last[1].top + ' kg' + (L.last[1].rpe != null ? ' @ RPE ' + L.last[1].rpe : '') : 'Not trained in 28 days'),
    L.notes[0] ? hx('p', 'fl-lnote', L.notes[0]) : null);
  b.querySelector('.fl-lchip').dataset.tone = tone;
  b.tabIndex = 0; b.setAttribute('role', 'link'); b.setAttribute('aria-label', L.name + ': ' + (L.ready == null ? 'no estimate' : Math.round(L.ready) + '% estimated readiness') + '. Open lift readiness.');
  b.onclick = () => setView('lifts'); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setView('lifts'); } };
  return b;
}
function flLiftRow(d){
  return [rxSection('Training readiness', 'Estimated per lift from your logged sets, the overlap between lifts and overall recovery'),
    hx('div', 'fl-lifts', ...FL_LIFTS.map(([k]) => flLiftMini(flLift(k, d))))];
}
function flLifts(L, R){
  const d = S.sel;
  rxBar('Neurological Recovery', rxSub(d), RX_RR, 'lifts', 'Neurological Recovery sections');
  const cards = FL_LIFTS.map(([k]) => {
    const X = flLift(k, d), ds = X.days.map(x => x[0]), ton = X.days.map(([, o]) => o ? Math.round(o.ton) : null);
    return rxCard('fl-lcard', rxHead(X.name, 'Estimated readiness', hx('b', 'fl-big', X.ready == null ? '—' : Math.round(X.ready) + '%')),
      hx('p', 'fl-lword', flWord(X.ready)),
      rxRows([['Volume, last 7 days', X.acute ? flKg(X.acute) : '—'], ['Weekly average, 4 weeks', X.chronic ? flKg(X.chronic) : '—'],
        ['Accumulated stress', X.ratio == null ? '—' : X.ratio.toFixed(2) + '× usual' + (X.ratio >= 1.3 ? ' · high' : X.ratio <= .8 ? ' · low' : ' · normal')],
        ['Last session', X.last ? dkShort(X.last[0]) + ' · ' + X.last[1].sets + ' sets, top ' + X.last[1].top + ' kg' : '—'],
        ['Hardest set, 14 days', X.rpe == null ? '—' : 'RPE ' + X.rpe + (X.rpeAvg != null ? ' (avg ' + X.rpeAvg.toFixed(1) + ')' : '')]]),
      flBars(ds, 'Daily volume (kg)', FL_LIFT_C[k] || RXC.mint, ton, {h: 96, label: X.name + ' volume over 28 days', empty: 'No ' + X.name.toLowerCase() + ' logged in 28 days.'}),
      hx('div', 'fl-notes', hx('p', 'rx-cap', 'Recovery considerations'), ...(X.notes.length ? X.notes : ['Nothing unusual in the last 28 days.']).map(t => hx('p', 'rx-p', t))),
      hx('div', 'rx-act', rxBtn('Ask the coach', () => askMyo('Should I train ' + X.name.toLowerCase() + ' heavy today? Use my ' + X.name.toLowerCase() + ' history and recovery.'), 'rx-ghost')),
      rxSrc('Training-derived estimate', 'Not a medical measurement'));
  });
  const why = rxAcc('fl-why', 'Why each lift recovers differently', 'How the estimate works', [
    rxP('Each set adds fatigue to the muscles it works, weighted by load, reps and effort (RPE). That fatigue fades over the following days, faster when your overall recovery is high and slower when it is low.'),
    rxP('Squat and deadlift share the hips, glutes and lower back, so a heavy deadlift lowers your squat estimate too. Bench mostly loads chest, shoulders and triceps, so it can be ready while your legs are not.'),
    rxP('The percentage is an estimate from what you logged. It can’t see soreness, technique or life stress, so treat it as a prompt to check in with yourself, not a verdict.'),
    rxSrc('Training-derived estimate')]);
  rxPage(L, R, 'rx-lifts', [hx('div', 'fl-lgrid', ...cards), hx('div', 'rx-accs', why)]);
}

/* ---------- Workout Log: Google Sheets (server sync) + Myo's own log ---------- */
const WL = {recs: null, err: null, loading: false, at: null};
async function wlLoad(force){
  if (WL.loading || (!force && WL.at && Date.now() - WL.at < 60000) || DEMO.on || !SB_CFG) return;
  WL.loading = true;
  try {
    const me = await myAccount(); if (!me) { WL.recs = null; return; }
    const {data, error} = await me.c.from('spreadsheet_records').select('performed_on,exercise,sets,reps,weight_kg,rpe,notes,raw').order('performed_on', {ascending: false}).limit(3000);
    if (error) throw error;
    WL.recs = data || []; WL.err = null;
    // the synced rows join the muscle model through the same path as a browser-read sheet; rows that another sheet
    // already brought in for the same day, exercise, load and reps are skipped so nothing counts twice
    const seen = new Set(); SHEETS.list.filter(s => s.id !== 'server').forEach(s => (s.rows || []).forEach(x => seen.add([x.date, x.ex, x.load, x.reps].join('|'))));
    const rows = WL.recs.map(r => ({date: r.performed_on, ex: exKey(r.exercise), name: String(r.exercise).slice(0, 40), load: r.weight_kg == null ? null : Number(r.weight_kg), reps: r.reps, rpe: r.rpe == null ? null : Number(r.rpe), sets: r.sets || 1}))
      .filter(x => !seen.has([x.date, x.ex, x.load, x.reps].join('|')));
    SHEETS.list = SHEETS.list.filter(s => s.id !== 'server').concat(rows.length ? [{id: 'server', name: 'Synced sheets', kind: 'log', rows}] : []);
    sheetsRebuild();
  } catch (e) { WL.err = e.message || String(e); }
  finally { WL.loading = false; WL.at = Date.now(); if (['wlog', 'training', 'overview', 'lifts'].includes(S.view)) renderAll(); }
}
function wlConnect(){
  const box = hx('div', 'wl-conn');
  const step = (n, t, on) => hx('li', on ? 'on' : null, hx('b', null, String(n)), t);
  const D = APPS.data, acct = D ? D.accounts.filter(a => a.provider === 'google_sheets') : [], srcs = acct.flatMap(a => (a.sources || []).map(s => [a, s]));
  const stage = !SB_CFG || DEMO.on ? 0 : APPS.err && APPS.err.code === 'unauthenticated' ? 0 : !acct.length ? 1 : !srcs.length ? 2 : 3;
  const steps = hx('ol', 'wl-steps', step(1, 'Connect Google', stage >= 2), step(2, 'Choose a sheet', stage >= 3), step(3, 'Sync', stage >= 3 && !!acct[0].last_synced_at), step(4, 'Training history', !!(WL.recs && WL.recs.length)));
  let msg, acts = [];
  if (DEMO.on) msg = 'Sample data is showing, so Google Sheets is off. Turn off sample data to connect your own sheet.';
  else if (!SB_CFG) msg = 'Google Sheets sync works on the web version of Myo, where you sign in.';
  else if (APPS.loading && !D) msg = 'Checking your connection…';
  else if (APPS.err && APPS.err.code === 'unauthenticated') { msg = 'Sign in so Myo can keep your sheet synced on any device.'; acts.push(rxBtn('Sign in', () => sbSignIn(), 'rx-primary')); }
  else if (APPS.err) { msg = (APPS.err.code === 'not_deployed' ? 'Sheets sync isn’t set up on the server yet. ' : 'Couldn’t check your connection: ') + APPS.err.message; acts.push(rxBtn('Try again', async () => { APPS.err = null; await appsLoad(); renderAll(); }, 'rx-ghost')); }
  else if (D && !D.configured) msg = 'Google connections aren’t switched on for this site yet (the server is missing its Google credentials), so a sheet can’t be connected. Nothing is being synced.';
  else if (stage === 1) { msg = 'Connect the Google account your training sheet lives in. Myo asks for read-only access to the sheets you pick, nothing else.'; acts.push(rxBtn('Connect Google Sheets', () => appsConnect('google_sheets').catch(e => alert(e.message)), 'rx-primary')); }
  else if (stage === 2) { msg = 'Pick the spreadsheet and tab you log in, then match its columns (date, exercise, sets, reps, weight, RPE, notes).'; acts.push(rxBtn('Choose a spreadsheet', () => { setView('apps'); appsPick(acct[0]); }, 'rx-primary')); }
  else if (stage === 3) {
    const [a, s] = srcs[0];
    msg = (s.spreadsheet_name || 'Your sheet') + (s.sheet_name ? ' · ' + s.sheet_name : '') + '. Last successful sync ' + agoText(a.last_synced_at) + '. New and edited rows sync automatically every 30 minutes.';
    acts.push(rxBtn('Sync now', async e => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Syncing…';
      try { const r = await fnCall('integrations', {action: 'sync', integration_id: a.id}); b.textContent = r.status === 'skipped' ? 'Already syncing' : 'Synced ' + nOf(r.records, 'change'); await appsLoad(); await wlLoad(true); }
      catch (err) { b.textContent = 'Sync failed'; alert(err.message); } finally { setTimeout(() => { b.disabled = false; renderAll(); }, 1500); } }, 'rx-primary'),
      rxBtn('Manage sheets', () => setView('apps'), 'rx-ghost'));
    if (a.status === 'reauth_required') { msg = 'Google access ended, so syncing has stopped. Reconnect to pick up where it left off.'; acts = [rxBtn('Reconnect', () => appsConnect('google_sheets', a.account_email), 'rx-primary')]; }
  }
  if (SB_CFG && !DEMO.on && !APPS.data && !APPS.loading && !APPS.err) appsLoad().then(() => renderAll());
  box.append(...[rxHead('Google Sheets', 'Connect → choose sheet → sync → history'), steps, hx('p', 'rx-p', msg || ''), acts.length ? hx('div', 'rx-act', ...acts) : null].filter(Boolean));
  if (WL.err) box.append(hx('p', 'rx-p t-warn', 'Couldn’t read synced rows: ' + WL.err));
  return rxCard('wl-card', box);
}
function wlSessions(n){
  const from = addDays(TODAY, -n), by = {};
  flAll().concat(S.logs.workouts.filter(w => !(w.entries || []).length)).forEach(w => { if (w.date < from) return; (by[w.date] = by[w.date] || []).push(w); });
  return Object.entries(by).sort((a, b) => a[0] < b[0] ? 1 : -1);
}
const WL_SRC = {demo: ' ', sheets: 'Google Sheets', coach: 'Logged with the coach', apple: 'Apple Health', whoop: 'WHOOP'};
function wlHistory(){
  const days = wlSessions(90);
  if (!days.length) return rxCard('wl-hist', rxHead('Training history', 'Last 90 days'), rxP('No workouts yet. Connect your Google Sheet above, or log a lift by hand.'));
  const notes = {}; (WL.recs || []).forEach(r => { if (r.notes) (notes[r.performed_on] = notes[r.performed_on] || []).push(r.notes); });
  const dayRow = ([d, ws]) => {
      const ents = ws.flatMap(w => (w.entries || []).map(x => [w, x])), ton = ents.reduce((s, [, x]) => s + flTon(x), 0);
      const src = [...new Set(ws.map(w => WL_SRC[w.source] || (w.source === 'log' || !w.source ? 'Logged in Myo' : w.source)))].join(', ');
      const type = ws.map(w => w.name).filter(n => n && n !== 'From Google Sheets')[0] || (ents.length ? 'Strength' : KIND[ws[0].kind] || 'Workout');
      return hx('details', 'wl-day', hx('summary', null, hx('span', 'wl-date', dkShort(d)), hx('span', 'wl-type', type), hx('span', 'wl-vol', ton ? flKg(ton) : (ws[0].minutes ? ws[0].minutes + ' min' : '')), hx('span', 'wl-src', src)),
        ents.length ? hx('table', 'wl-sets', hx('thead', null, hx('tr', null, ...['Exercise', 'Sets', 'Reps', 'Weight', 'RPE', 'Volume'].map(t => { const th = hx('th', null, t); th.scope = 'col'; return th; }))),
          hx('tbody', null, ...ents.map(([, x]) => hx('tr', null, hx('th', null, x.name || EXNAME[x.ex] || x.ex), hx('td', null, String(x.sets || 1)), hx('td', null, x.reps == null ? '—' : String(x.reps)), hx('td', null, x.load ? x.load + ' kg' : '—'), hx('td', null, x.rpe == null ? '—' : String(x.rpe)), hx('td', null, flTon(x) ? flKg(flTon(x)) : '—'))))) : null,
        notes[d] ? hx('p', 'rx-p wl-note', 'Notes: ' + notes[d].join(' · ')) : null);
  };
  // Grouped by week (Monday start): each week gets its session count and volume; the two most recent show, older weeks fold into "Earlier".
  const wkStart = d => addDays(d, -((pD(d).getUTCDay() + 6) % 7)), thisWk = wkStart(TODAY), weeks = [];
  days.slice(0, 40).forEach(x => { const k = wkStart(x[0]); let g = weeks[weeks.length - 1]; if (!g || g.k !== k) weeks.push(g = {k, days: []}); g.days.push(x); });
  const wkTon = g => g.days.reduce((s, [, ws]) => s + ws.reduce((a, w) => a + (w.entries || []).reduce((b, e) => b + flTon(e), 0), 0), 0);
  const wkLabel = k => k === thisWk ? 'This week' : k === addDays(thisWk, -7) ? 'Last week' : 'Week of ' + dkShort(k);
  const wkMeta = g => { const n = g.days.length, t = wkTon(g); return n + (n === 1 ? ' session' : ' sessions') + (t ? ' · ' + Math.round(t).toLocaleString('en-GB') + ' kg' : ''); };
  const wkBlock = g => hx('section', 'wl-week', hx('h3', 'wl-wkhead', hx('span', null, wkLabel(g.k)), hx('span', 'wl-wkmeta', wkMeta(g))), hx('div', 'wl-days', ...g.days.map(dayRow)));
  const recent = weeks.slice(0, 2), older = weeks.slice(2), olderN = older.reduce((s, g) => s + g.days.length, 0);
  return rxCard('wl-hist', rxHead('Training history', 'Last 90 days · ' + days.length + ' training days'),
    hx('div', 'wl-weeks', ...recent.map(wkBlock), older.length ? (() => {
      const show = hx('span', 'wl-show', 'Show'), det = hx('details', 'wl-earlier', hx('summary', null, hx('span', null, 'Earlier · ' + olderN + (olderN === 1 ? ' session' : ' sessions')), show), ...older.map(wkBlock));
      det.addEventListener('toggle', () => { show.textContent = det.open ? 'Hide' : 'Show'; });
      return det;
    })() : null),
    days.length > 40 ? hx('p', 'rx-cap', 'Showing the latest 40 training days.') : null);
}
function wlLoadChart(){
  const ds = dkWindow(28), vals = ds.map(x => { const t = workOn(x).reduce((s, w) => s + (w.entries || []).reduce((a, e) => a + flTon(e), 0), 0); return t ? Math.round(t) : null; });
  return rxCard('wl-load', rxHead('Training load', 'Daily volume (sets × reps × kg) over 28 days'),
    flBars(ds, 'Volume (kg)', WM.amber, vals, {h: 120, label: 'Daily training volume over 28 days', empty: 'Volume shows once sets with weight and reps are logged.'}), rxSrc('Measured: from your log'));
}
function wlParts(){
  wlLoad();
  return [wlConnect(), wlLoadChart(), wlHistory(),
    rxCard('wl-manual', rxHead('Log by hand', 'For a session that isn’t in your sheet'), hx('div', 'rx-act', rxBtn('Log a lift', () => openSheet('workout', null, {kind: 'strength'}), 'rx-ghost')))];
}
function flWlog(L, R){ deskToolbar('Workout Log', 'Your training, synced from Google Sheets'); rxPage(L, R, 'rx-wlog', wlParts()); }

/* ---------- Mental Performance: motivation cards ---------- */
// Original sports-psychology cards. Each pairs one idea with something to do; none is a clinical assessment.
const MC_CATS = [['confidence', 'Confidence'], ['discipline', 'Discipline'], ['focus', 'Focus'], ['resilience', 'Resilience'], ['competition', 'Competition mindset'], ['fear', 'Fear of failure'], ['consistency', 'Consistency'], ['belief', 'Self-belief']];
const MC = [
  ['confidence', 'c1', 'Confidence is a record, not a mood.', 'Performance accomplishments', 'Belief grows most from evidence that you have done hard things before. Feelings follow the record.', 'Before your top set, name three heavy sets from the last month that went well. Say the weight out loud.'],
  ['confidence', 'c2', 'Rehearse the rep you want, not the one you fear.', 'Imagery', 'Vivid mental rehearsal primes the same movement plans as the lift itself and makes the real attempt feel familiar.', 'Close your eyes for 60 seconds: setup, brace, descent, drive, lockout, at the speed you want it to move.'],
  ['discipline', 'd1', 'Decide once, not every morning.', 'Implementation intentions', '“When X happens, I will do Y” plans remove daily negotiation and make follow-through far more likely.', 'Write one if-then plan for the day you most often skip: “When I get home Tuesday, I change and leave in five minutes.”'],
  ['discipline', 'd2', 'Boring sets build big totals.', 'Process goals', 'Outcome goals motivate, but process goals (what you control in each session) are what you can actually execute today.', 'Pick one process goal for today’s main lift, like “same setup on every rep”, and rate yourself on it after.'],
  ['focus', 'f1', 'One cue per rep.', 'Attentional narrowing', 'Under heavy load, attention shrinks. A single external cue (“push the floor away”) holds up better than a checklist.', 'Choose one short external cue for your main lift and use only that cue for every working set today.'],
  ['focus', 'f2', 'Leave the last set on the platform.', 'Present-moment focus', 'Replaying a missed rep keeps attention in the past. A reset routine brings it back to the next controllable action.', 'After each set: one slow breath out, one word for what went well, one word for the next set. Then stop analysing.'],
  ['resilience', 'r1', 'A missed lift is data, not a verdict.', 'Explanatory style', 'Seeing a setback as specific and temporary (“my bar path drifted”) predicts better persistence than global, permanent stories.', 'Next miss, finish this sentence once: “That rep failed because ___, and next time I will ___.”'],
  ['resilience', 'r2', 'Bad days still count.', 'Adaptive coping', 'Training through a flat day at reduced load keeps the habit and the identity intact. Skipping trains the opposite.', 'On a low day, agree with yourself on a minimum session (warm-up plus two work sets) and make the rest optional.'],
  ['competition', 'm1', 'Nerves are your body getting ready.', 'Arousal reappraisal', 'Calling pre-lift arousal “excitement” rather than trying to calm down is linked to better performance under pressure.', 'When your heart rate climbs before an attempt, say: “This is energy for the lift.” Then do your routine.'],
  ['competition', 'm2', 'Same routine, every attempt.', 'Pre-performance routines', 'A fixed routine before each lift moves attention to things you control and away from the crowd, the judges and the outcome.', 'Write your 30-second routine: chalk, breath, cue, walk-out. Practise it on every heavy single in training.'],
  ['fear', 'x1', 'The worst case is usually a missed rep.', 'Decatastrophising', 'Fear inflates consequences. Naming the realistic worst outcome often shrinks it to something you can handle.', 'Write down: worst realistic outcome, how likely it is, and what you would do next if it happened.'],
  ['fear', 'x2', 'Approach the weight in small steps.', 'Graded exposure', 'Fear of a number fades with repeated, successful contact just below it. Avoidance keeps it large.', 'Spend two weeks doing walk-outs or holds with the feared weight before attempting it.'],
  ['consistency', 's1', 'Show up, then decide how hard.', 'Habit formation', 'Habits are built by repetition in a stable context. Turning up is the habit; intensity can flex with recovery.', 'Keep the same start time and warm-up for your next four sessions, whatever the plan says after that.'],
  ['consistency', 's2', 'Track the streak you control.', 'Self-monitoring', 'Recording what you did makes behaviour visible and is one of the most reliable ways to keep it going.', 'After each session, log one line: what you did and how it felt, 1 to 5.'],
  ['belief', 'b1', 'Talk to yourself like a good coach.', 'Instructional self-talk', 'Short, specific instructional self-talk improves technical performance more than vague encouragement.', 'Replace “don’t miss” with one instruction you would give a lifter you coach. Use it before each heavy set.'],
  ['belief', 'b2', 'You have already done harder things.', 'Self-efficacy', 'Belief in a task rises when you link it to similar challenges you have handled before.', 'List three hard things you have finished (in or out of the gym). Read the list before your next heavy session.']
].map(([cat, id, say, concept, apply, ex]) => ({cat, id, say, concept, apply, ex}));
const MCS = (() => { try { return Object.assign({fav: [], book: [], done: {}, cat: 'all', i: 0}, JSON.parse(localStorage.getItem('myo.mcards') || '{}')); } catch (e) { return {fav: [], book: [], done: {}, cat: 'all', i: 0}; } })();
const mcSave = () => { try { localStorage.setItem('myo.mcards', JSON.stringify({fav: MCS.fav, book: MCS.book, done: MCS.done, cat: MCS.cat})); } catch (e) {} };
const mcList = () => MCS.cat === 'all' ? MC : MCS.cat === 'saved' ? MC.filter(c => MCS.fav.includes(c.id) || MCS.book.includes(c.id)) : MC.filter(c => c.cat === MCS.cat);
const mcToday = () => MC[Math.floor(pD(TODAY) / 864e5) % MC.length];
function mcToggle(arr, id){ const i = arr.indexOf(id); if (i < 0) arr.push(id); else arr.splice(i, 1); mcSave(); }
function mcCard(c, big){
  const done = MCS.done[c.id] || [], doneToday = done.includes(TODAY);
  const tog = (label, on, fn) => { const b = hx('button', 'mc-tog' + (on ? ' on' : ''), label); b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.onclick = () => { fn(); renderAll(); }; return b; };
  return hx('article', 'mc-card' + (big ? ' big' : ''),
    hx('p', 'mc-cat', (MC_CATS.find(x => x[0] === c.cat) || [, ''])[1]),
    hx('h3', 'mc-say', c.say),
    hx('div', 'mc-row', hx('p', 'mc-k', 'Concept'), hx('p', 'mc-v', hx('b', null, c.concept + '. '), c.apply)),
    hx('div', 'mc-row', hx('p', 'mc-k', 'Try this'), hx('p', 'mc-v', c.ex)),
    hx('div', 'mc-acts', tog(MCS.fav.includes(c.id) ? 'Saved' : 'Save card', MCS.fav.includes(c.id), () => mcToggle(MCS.fav, c.id)),
      tog(MCS.book.includes(c.id) ? 'Exercise bookmarked' : 'Bookmark exercise', MCS.book.includes(c.id), () => mcToggle(MCS.book, c.id)),
      tog(doneToday ? 'Done today ✓' : 'Mark done', doneToday, () => { MCS.done[c.id] = doneToday ? done.filter(x => x !== TODAY) : done.concat(TODAY).slice(-60); mcSave(); }),
      done.length ? hx('span', 'mc-count', 'Done ' + done.length + '×') : null));
}
function mcDeck(){
  const list = mcList(); if (MCS.i >= list.length) MCS.i = 0;
  const chips = hx('div', 'mc-chips', ...[['all', 'All'], ...MC_CATS, ['saved', 'Saved']].map(([k, t]) => { const b = hx('button', null, t); b.type = 'button'; b.setAttribute('aria-pressed', String(MCS.cat === k)); b.onclick = () => { MCS.cat = k; MCS.i = 0; mcSave(); renderAll(); }; return b; }));
  chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Card categories');
  if (!list.length) return [chips, rxCard('mc-empty', rxP('No saved cards yet. Save a card or bookmark an exercise and it shows here.'))];
  const go = k => { MCS.i = (MCS.i + k + list.length) % list.length; renderAll(); requestAnimationFrame(() => { const s = document.querySelector('.mc-stage'); if (s) { s.focus({preventScroll: true}); s.querySelector('.mc-card').classList.add(k > 0 ? 'in-r' : 'in-l'); } }); };
  const stage = hx('div', 'mc-stage', mcCard(list[MCS.i], true));
  stage.tabIndex = 0; stage.setAttribute('role', 'region'); stage.setAttribute('aria-roledescription', 'carousel'); stage.setAttribute('aria-label', 'Card ' + (MCS.i + 1) + ' of ' + list.length + '. Use the arrow keys or swipe.');
  stage.onkeydown = e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } };
  let x0 = null; stage.onpointerdown = e => { if (!e.target.closest('button')) x0 = e.clientX; };
  stage.onpointerup = e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); };
  const nav = hx('div', 'mc-nav', rxBtn('← Previous', () => go(-1), 'rx-ghost'), hx('span', 'mc-pos', (MCS.i + 1) + ' / ' + list.length), rxBtn('Next →', () => go(1), 'rx-ghost'));
  return [chips, stage, nav];
}
function mcSummary(){
  const done = Object.entries(MCS.done).map(([id, ds]) => [MC.find(c => c.id === id), ds.length, ds[ds.length - 1]]).filter(x => x[0]).sort((a, b) => a[2] < b[2] ? 1 : -1);
  return rxCard('mc-sum', rxHead('Your practice', 'Self-reported · stored on this device'),
    rxRows([['Saved cards', String(MCS.fav.length)], ['Bookmarked exercises', String(MCS.book.length)], ['Exercises completed', String(done.reduce((s, x) => s + x[1], 0))]]),
    done.length ? hx('div', 'mc-done', ...done.slice(0, 5).map(([c, n, last]) => hx('p', 'rx-p', c.say + ' · ' + n + '× · last ' + dkShort(last)))) : rxP('Mark a card’s exercise as done to keep a record here.'));
}
function flCards(L, R){
  rxBar('Mental Performance', '', RX_MT, 'mcards', 'Mental Performance sections');
  if (window.MindScreens) {
    dkLeft(L);
    R.replaceChildren(window.MindScreens.mcards(true));
    return;
  }
  rxPage(L, R, 'rx-cards', [rxSection('Motivation cards', 'One idea from sports psychology, how it applies to lifting, and something to try. Swipe, or use the arrow keys.'), ...mcDeck(), mcSummary()]);
}

/* ---------- Today (top of Neurological Recovery): mental card + one coach insight ---------- */
function flInsight(d){
  const lifts = FL_LIFTS.map(([k]) => flLift(k, d)).filter(x => x.ready != null).sort((a, b) => a.ready - b.ready), r = BYDATE[d];
  const n = nightData(d), sl7 = rxAvg(dkWindow(7, addDays(d, -1)).map(x => { const q = nightData(x); return q ? q.asleep : null; }));
  let t = null, q = null;
  if (lifts.length >= 2 && lifts[lifts.length - 1].ready - lifts[0].ready >= 15) { t = lifts[0].name + ' is the least recovered lift (' + Math.round(lifts[0].ready) + '% vs ' + Math.round(lifts[lifts.length - 1].ready) + '% for ' + lifts[lifts.length - 1].name.toLowerCase() + '). ' + (lifts[0].notes[0] || ''); q = 'Why is my ' + lifts[0].name.toLowerCase() + ' less recovered than my ' + lifts[lifts.length - 1].name.toLowerCase() + '?'; }
  else if (n && sl7 && n.asleep < sl7 - 45) { t = 'You slept ' + hm(n.asleep) + ', ' + (sl7 - n.asleep < 60 ? Math.round(sl7 - n.asleep) + 'm' : hm(sl7 - n.asleep)) + ' less than your 7-day average.'; q = 'How has my sleep affected my training this week?'; }
  else if (r && r.hrv != null && r.hrv30 && r.hrv < r.hrv30 * .9) { t = 'HRV is ' + Math.round(100 * (1 - r.hrv / r.hrv30)) + '% below your 30-day average.'; q = 'Why is my recovery low today?'; }
  else if (lifts.length) { t = 'All three lifts are within ' + Math.round(lifts[lifts.length - 1].ready - lifts[0].ready) + ' points of each other, so overall readiness is a fair guide today.'; q = 'What should I focus on in training today?'; }
  if (!t) return null;
  // Laid out like a chat: Myo's reply, questions you can tap, and a box to ask your own
  const ask = text => { const tx = $('coachText'); askMyo(text); if (tx) { tx.value = text; tx.dispatchEvent(new Event('input', {bubbles: true})); const f = $('coachForm'); if (f && f.requestSubmit) f.requestSubmit(); } };
  const more = ['What should I focus on in training today?', 'How has my sleep affected my training this week?', 'Why is my recovery low today?'].filter(x => x !== q).slice(0, 1);
  const av = hx('span', 'fl-cav'); av.setAttribute('aria-hidden', 'true');
  try { if (window.MyoCompanion) window.MyoCompanion.create(av, {size: 40, still: true, label: ''}); } catch (e) { /* portrait is decoration */ }
  const qs = hx('div', 'fl-qs', ...[q].concat(more).map(x => { const b = hx('button', 'fl-q', flIco('bulb'), hx('span', null, x)); b.type = 'button'; b.onclick = () => ask(x); return b; }));
  const inp = el('input', 'fl-cin'); inp.type = 'text'; inp.placeholder = 'Ask Myo'; inp.setAttribute('aria-label', 'Ask Myo a question'); inp.maxLength = 500;
  const go = hx('button', 'fl-cgo', flIco('send')); go.type = 'submit'; go.setAttribute('aria-label', 'Send to Myo');
  const form = hx('form', 'fl-cform', inp, go); form.onsubmit = e => { e.preventDefault(); const v = inp.value.trim(); if (v) ask(v); else askMyo(); };
  return rxCard('fl-insight fl-chat',
    hx('div', 'fl-chead', av, hx('div', null, hx('h3', 'fl-ct', 'Myo coach'), hx('p', 'fl-cs', 'From your recent data'))),
    hx('div', 'fl-cbox', hx('p', 'fl-ccap', 'Insight'), hx('p', 'fl-ins', t)),
    hx('p', 'fl-ccap', 'Suggested questions'), qs, form,
    hx('p', 'fl-cnote', 'Myo is AI and can make mistakes. Coaching, not medical advice.'));
}

/* ---------- Gradient cards: line art per card category, like the metric cards ---------- */
const FL_TONE = {confidence: 'sage', discipline: 'slate', focus: 'slate', resilience: 'sage', competition: 'tan', fear: 'rose', consistency: 'sage', belief: 'tan', mental: 'slate'};
const FL_ART = {
  confidence: '<path d="M14 96 50 40l14 20 12-14 30 50Z"/><path d="M50 40V18l16 6-16 6"/>',
  discipline: '<path d="M18 96h20V74h20V54h20V34h22"/><path d="M24 64l5 5 9-10M64 26l5 5 9-10" opacity=".7"/>',
  focus: '<circle cx="60" cy="58" r="38"/><circle cx="60" cy="58" r="25" opacity=".75"/><circle cx="60" cy="58" r="12" opacity=".55"/><circle cx="60" cy="58" r="3.5" fill="currentColor"/>',
  resilience: '<path d="M14 98h92"/><path d="M60 98V50"/><path d="M60 66c-20 0-30-12-30-28 18 0 30 10 30 28Z"/><path d="M60 54c0-18 12-30 30-30 0 18-12 30-30 30Z"/>',
  competition: '<path d="M16 98V70h28v28M44 98V50h32v48M76 98V78h28v20"/><path d="M60 22l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z"/>',
  fear: '<path d="M10 92c16 0 16-12 32-12s16 12 32 12 16-12 36-12" opacity=".6"/><path d="M18 72c12-30 30-46 42-46s30 16 42 46"/><path d="M60 26v-8"/>',
  consistency: '<path d="M14 60c10-18 20-18 30 0s20 18 30 0 20-18 32 0"/><path d="M18 92h4M30 92h4M42 92h4M54 92h4M66 92h4M78 92h4M90 92h4M102 92h0" stroke-width="5"/>',
  belief: '<circle cx="60" cy="62" r="16"/><path d="M60 30V16M60 108V94M28 62H14M106 62H92M37 39l-9-9M92 94l-9-9M37 85l-9 9M92 30l-9 9" opacity=".8"/>'
};
function flArt(kind, extra){
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 120 120'); s.setAttribute('class', 'fl-art'); s.setAttribute('aria-hidden', 'true');
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2.2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  s.innerHTML = extra || FL_ART[kind] || FL_ART.belief;
  return s;
}
const FL_ICO = {
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3Z"/>',
  send: '<path d="M12 19V5M6 11l6-6 6 6"/>'
};
function flIco(k){ const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '18'); s.setAttribute('height', '18'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = FL_ICO[k]; return s; }
function flGo(label, fn){ const b = hx('button', 'fl-go', flIco('arrow')); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = fn; return b; }

function flMental(){
  const c = mcToday(), cat = ((MC_CATS.find(x => x[0] === c.cat) || [, ''])[1]).replace(/-/g, '\u2011');
  const open = () => { MCS.cat = 'all'; MCS.i = MC.indexOf(c); setView('mcards'); };
  return rxCard('fl-mcard fl-grad t-' + (FL_TONE[c.cat] || 'sage'), flArt(c.cat),
    hx('p', 'fl-gcap', 'Card of the day · ' + cat), hx('h3', 'fl-gt', c.say),
    hx('div', 'fl-gfoot', hx('p', 'fl-gp', 'Try this: ' + c.ex), flGo('Open motivation cards', open)));
}
// Mental readiness from today's check-in. The drawing is the five answers themselves (higher is more ready).
function flMind(d){
  const c = mdCheck(d), M = c ? mdScore(c) : null;
  const go = flGo(c ? 'Update check-in' : 'Take the check-in', () => setView('mind'));
  if (!c) return rxCard('fl-mind fl-grad t-mental', flArt('focus'), hx('p', 'fl-gcap', 'Mental readiness'), hx('h3', 'fl-gt', 'No check-in yet'),
    hx('div', 'fl-gfoot', hx('p', 'fl-gp', 'Self-reported. Five quick ratings show whether your head is in the same place as your body.'), go));
  const v = [c.motivation, c.confidence, c.focus, 6 - c.stress, 6 - c.fatigue];
  const bars = v.map((x, i) => { const h = 14 + (x - 1) / 4 * 62, xx = 18 + i * 21; return '<rect x="' + xx + '" y="' + (96 - h) + '" width="10" height="' + h + '" rx="5" fill="currentColor" fill-opacity=".3"/>'; }).join('') + '<path d="M10 100h100" opacity=".6"/>';
  const note = M >= 70 ? 'Your head looks ready for the work.' : 'Lowest today: ' + mdLowest(c) + '. A short routine before you train may help.';
  return rxCard('fl-mind fl-grad t-mental', flArt('mental', bars), hx('p', 'fl-gcap', 'Mental readiness'),
    hx('p', 'fl-gnum', hx('b', null, String(rx5(M))), hx('span', null, '/5')),
    hx('div', 'fl-gfoot', hx('p', 'fl-gp', note + ' Self-reported' + (rxTime(c.ts) ? ' at ' + rxTime(c.ts) : '') + '.',
      hx('span', 'sr-only', ' Motivation ' + c.motivation + ', confidence ' + c.confidence + ', focus ' + c.focus + ', stress ' + c.stress + ', mental fatigue ' + c.fatigue + ', each out of 5.')), go));
}

/* ---------- AI Coach: lift readiness and mental training join the context ---------- */
const flCoachCtx = coachContext;
coachContext = function(){
  const c = flCoachCtx();
  try {
    c.liftReadiness = FL_LIFTS.map(([k]) => { const X = flLift(k, S.sel); return {lift: X.name, estimatedReadinessPercent: X.ready == null ? null : Math.round(X.ready), basis: 'estimate from logged sets, lift overlap and overall recovery',
      volumeLast7DaysKg: Math.round(X.acute), weeklyAverage4WeeksKg: Math.round(X.chronic), acuteToChronic: X.ratio == null ? null : Math.round(X.ratio * 100) / 100,
      lastSession: X.last ? {date: X.last[0], topLoadKg: X.last[1].top, sets: X.last[1].sets, topRpe: X.last[1].rpe} : null, hardestRpe14Days: X.rpe, considerations: X.notes}; });
    c.mentalTraining = {basis: 'self-reported', savedCards: MCS.fav.length, exercisesCompleted: Object.entries(MCS.done).map(([id, ds]) => { const m = MC.find(x => x.id === id); return m ? {card: m.say, times: ds.length, last: ds[ds.length - 1]} : null; }).filter(Boolean)};
    c.workoutLogSource = WL.recs ? 'Google Sheets (synced) plus Myo log' : 'Myo log';
  } catch (e) { /* the coach still works with the base context */ }
  return c;
};

/* ---------- phone: Workouts tab is the log, Mental gets cards ---------- */
const flMbTraining = mbTraining;
mbTraining = function(){ return [mbHead('Workout Log', true)].concat(wlParts()); };
const flMdMind = mdMind;
mdMind = function(){
  if (MD.tab !== 'cards') return flMdMind();
  const parts = flMdMind(), keep = parts.slice(0, 3).filter(n => n && !n.classList.contains('md-tabs'));
  return keep.concat([mdTabs()], mcDeck(), [mcSummary()]);
};
const flMdTabs = mdTabs;
mdTabs = function(){
  const seg = flMdTabs(); if (seg.querySelector('[data-cards]')) return seg;
  const b = mdBtn('Cards', null, () => { MD.tab = 'cards'; MD.ex = null; mdStop(); mdRefresh(); }); b.dataset.cards = '1'; b.setAttribute('aria-pressed', String(MD.tab === 'cards'));
  seg.insertBefore(b, seg.children[1] || null); return seg;
};
const flMbRecovery = mbRecovery;
mbRecovery = function(){ const p = flMbRecovery(); const i = Math.min(2, p.length); p.splice(i, 0, ...flLiftRow(S.sel)); return p; };

Object.assign(RX_FN, {wlog: flWlog, lifts: flLifts, mcards: flCards});

/* ---------- sample mode: made-up strength sessions so the lift pages have something to show ---------- */
// Only while sample data is on (the banner says every number is made up); never mixed with a real log.
function flDemoWork(){
  const out = [], P = {0: [['squat', 140, 5, 5, 8], ['bench', 95, 6, 4, 7.5]], 2: [['deadlift', 180, 4, 4, 8], ['rdl', 120, 8, 3, 7]], 4: [['squat', 150, 3, 3, 8.5], ['bench', 102.5, 3, 5, 8.5], ['ohp', 60, 8, 3, 8]]};
  for (let i = 27; i >= 1; i--) {
    const d = addDays(TODAY, -i), k = i % 7 === 2 ? 2 : i % 7 === 4 ? 4 : i % 7 === 6 ? 0 : null; if (k == null) continue;
    const bump = i <= 7 ? 1.05 : 1;   // the last week runs a little heavier, as a peaking block would
    out.push({id: 'demo-' + d, date: d, kind: 'strength', name: 'Sample session', source: 'demo', minutes: 70, effort: 8, demo: true,
      entries: P[k].map(([ex, kg, reps, sets, rpe]) => ({ex, load: Math.round(kg * bump / 2.5) * 2.5, reps, sets, rpe: Math.min(10, rpe + (i <= 7 && ex === 'deadlift' ? 1 : 0)), loss: null}))});
  }
  return out;
}
const flSheetsRebuild = sheetsRebuild;
sheetsRebuild = function(){ flSheetsRebuild(); if (DEMO.on) SHEETS.work = SHEETS.work.concat(flDemoWork()); };
const flBuildData = buildData;
buildData = function(){ flBuildData(); sheetsRebuild(); };
sheetsRebuild();

/* ---------- Warm Apple Minimalism: chart and ring colours, theme choice ---------- */
// Accents carry meaning only: sage = recovery and good, amber = load and caution, muted red = low, slate = secondary.
// These are mid-tone colours that read on both the light and the dark background.
const WM = {sage: '#A6B89A', sageDeep: '#849A76', amber: '#D8A477', red: '#C47F72', slate: '#8C9BAA', grey: '#A3A39C'};
Object.assign(DKC, {g: WM.sageDeep, a: WM.amber, r: WM.red, b: WM.slate, p: WM.red, v: WM.slate, w: WM.grey});
Object.assign(MBC, {g: WM.sageDeep, a: WM.amber, r: WM.red, b: WM.slate, v: WM.slate, n: 'rgba(132,132,124,.3)'});
Object.assign(RXC, {good: WM.sageDeep, warn: WM.amber, bad: WM.red, blue: WM.slate, mint: WM.sage, violet: WM.slate});
Object.assign(SIG, {sleep: WM.slate, readiness: WM.sage, clarity: WM.amber, stress: WM.red, activity: WM.amber});
Object.assign(PM_ACC, {up: [WM.sageDeep, '#6E8462'], down: [WM.red, '#A86558'], flat: [WM.grey, '#777873']});
PM_SER.splice(0, PM_SER.length, WM.sageDeep, WM.slate, WM.amber, WM.grey);
const FL_LIFT_C = {squat: WM.sageDeep, bench: WM.slate, deadlift: WM.amber};

// Light (the default: a white page), Dark, or follow the system. Saved on this device; read before drawing so there is no flash.
const TH = {get(){ try { return localStorage.getItem('myo.theme') || 'light'; } catch (e) { return 'light'; } },
  set(v){ try { if (v === 'light') localStorage.removeItem('myo.theme'); else localStorage.setItem('myo.theme', v); } catch (e) {}
    if (v === 'light') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v;
    document.querySelectorAll('.th-seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeSet === v))); renderAll(); }};
function thSeg(){
  const seg = hx('span', 'th-seg', ...[['light', 'Light'], ['dark', 'Dark'], ['system', 'System']].map(([v, t]) => { const b = hx('button', null, t); b.type = 'button'; b.dataset.themeSet = v; b.setAttribute('aria-pressed', String(TH.get() === v)); b.onclick = e => { e.stopPropagation(); TH.set(v); }; return b; }));
  seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Appearance'); return seg;
}
const flDkYou = dkYou;
dkYou = function(L, R){ flDkYou(L, R); R.prepend(rxCard('th-card', hx('div', null, hx('h3', 'rx-title', 'Appearance'), hx('p', 'rx-sub', 'Light, dark, or match your device')), thSeg()), window.MyoWeather.settings()); };
{ const demo = $('youDemo'); if (demo && !$('youTheme')) { const row = hx('div', 'glass dense you-row th-row', hx('span', 'you-text', hx('b', null, 'Appearance'), hx('span', null, 'Light, dark, or match your device')), thSeg()); row.id = 'youTheme'; demo.after(row); } }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (TH.get() === 'system') renderAll(); });

/* ---------- break-ui: worst-case training data (dev only) ----------
   On localhost only, ?data=worst|empty|one|huge swaps the sample sessions for a worst-case fixture at the same
   boundary the sample data uses (flDemoWork), with sample mode on. Never shown on a deployed site. */
const BU_DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const BU = {mode: (BU_DEV && new URLSearchParams(location.search).get('data')) || 'demo'};
function buWorst(){
  const d = i => addDays(TODAY, -i);
  const S1 = (ex, load, reps, sets, rpe, name) => ({ex, load, reps, sets, rpe, loss: null, ...(name ? {name} : {})});
  return [
    // long session title and long, unbreakable exercise names from a real spreadsheet
    {id: 'bu-1', date: d(1), kind: 'strength', source: 'sheets', minutes: 95, demo: true,
      name: 'Upper body — heavy bench, close-grip and accessories (deload week 3 of 4, travelling, hotel gym)',
      entries: [S1('bench', 102.5, 3, 5, 8.5), S1('cgbp', 85, 6, 3, 9, 'Close-grip bench press (2-board, pause at chest, competition commands)'),
        S1('tri', 0, 15, 4, null, 'Bodyweight dips'), S1('row', 27.25, 12, 3, 7, 'Single-arm dumbbell row — chest-supported, 3s eccentric'),
        S1('face', 17.5, 20, 12, 6, 'Face pulls'), S1('x', 2.5, 1, 1, 10, 'DL')]},
    // the heaviest realistic numbers, and an RPE of 10
    {id: 'bu-2', date: d(2), kind: 'strength', source: 'sheets', minutes: 140, demo: true, name: 'Max-out day',
      entries: [S1('deadlift', 320.5, 1, 1, 10), S1('deadlift', 285, 3, 6, 9.5), S1('squat', 272.5, 2, 4, 9.5)]},
    // non-Latin and emoji names, as people really write them in Sheets
    {id: 'bu-3', date: d(4), kind: 'strength', source: 'sheets', minutes: 60, demo: true, name: '하체 데이 🦵',
      entries: [S1('squat', 140, 5, 5, 8, '백스쿼트 (하이바)'), S1('lunge', 40, 10, 3, 7, 'Bulgarian split squat 🔥🔥')]},
    // one-letter name, missing fields, one set
    {id: 'bu-4', date: d(6), kind: 'strength', source: 'sheets', minutes: null, demo: true, name: 'A',
      entries: [S1('bench', null, null, 1, null), S1('ohp', 60, 8, 1, 8)]},
    // a long sheet name as the source
    {id: 'bu-5', date: d(9), kind: 'strength', source: 'Training log 2026 (Coach Aleksandra Wiśniewska-Kowalczyk) — copy', minutes: 75, demo: true, name: 'Lower',
      entries: [S1('squat', 150, 3, 3, 8.5), S1('rdl', 120, 8, 3, 7)]},
  ];
}
function buFixture(){
  if (BU.mode === 'empty') return [];
  if (BU.mode === 'one') return [{id: 'bu-one', date: addDays(TODAY, -1), kind: 'strength', source: 'sheets', minutes: 45, demo: true, name: 'Squat', entries: [{ex: 'squat', load: 100, reps: 1, sets: 1, rpe: 7, loss: null}]}];
  if (BU.mode === 'huge') { const out = []; for (let i = 1; i <= 90; i++) out.push({id: 'bu-h' + i, date: addDays(TODAY, -i), kind: 'strength', source: 'sheets', minutes: 60, demo: true, name: 'Session ' + i,
    entries: Array.from({length: 8}, (_, j) => ({ex: ['squat', 'bench', 'deadlift', 'ohp', 'row', 'rdl', 'lunge', 'face'][j], load: 60 + (i * 7 + j * 13) % 140, reps: 3 + j % 6, sets: 3 + j % 3, rpe: 6 + (j % 4), loss: null}))}); return out; }
  return buWorst();
}
if (BU_DEV && BU.mode !== 'demo') {
  const buPlain = flDemoWork; flDemoWork = function(){ return buFixture(); }; void buPlain;
  if (BU.mode === 'worst') WL.recs = [{performed_on: addDays(TODAY, -1), notes: 'Left shoulder felt off on the last two sets of close-grip — dropped to 80 kg. Physio Thursday. 다음 주 재평가 🙏'},
    {performed_on: addDays(TODAY, -1), notes: 'https://drive.google.com/file/d/1aB2cD3eF4gH5iJ6kL7mN8oP9qR0sT1uV2wX3yZ/view?usp=sharing'}];
  if (!DEMO.on) { try { localStorage.setItem('myo.demo', '1'); } catch (e) {} DEMO.on = true; buildData(); }
  sheetsRebuild();
}
// the switcher itself: plain chrome, bottom centre, dev only
if (BU_DEV && new URLSearchParams(location.search).has('data')) {
  const bar = document.createElement('div'); bar.id = 'buBar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Test data');
  bar.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999;display:flex;gap:2px;padding:3px;border-radius:999px;background:#e5e5e5;font:500 12px system-ui,-apple-system,sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.15)';
  [['demo', 'Demo data'], ['worst', 'Worst case'], ['empty', 'Empty'], ['one', 'One'], ['huge', '90 days']].forEach(([k, t]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', String(BU.mode === k));
    b.style.cssText = 'border:0;border-radius:999px;padding:6px 12px;cursor:pointer;font:inherit;color:#222;background:' + (BU.mode === k ? '#fff' : 'transparent');
    b.onclick = () => { const u = new URL(location.href); u.searchParams.set('data', k); location.href = u.toString(); };
    bar.appendChild(b);
  });
  document.body.appendChild(bar);
}
