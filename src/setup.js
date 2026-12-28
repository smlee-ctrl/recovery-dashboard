// ═══════════ Set up Myo: after sign-in ═══════════
// Inserted by build.sh inside app.js's closure (at the @@SETUP@@ marker), after mindset.js and redesign.js.
// Runs once, after someone first signs in: how Myo helps, goals, a plan built from those goals, a check-in reminder,
// then the first check-in. Goals and the reminder time are kept in the account's own prefs document (savePrefs),
// mirrored on this device, so nothing in the database schema changes. Myo cannot send phone notifications, so the
// reminder is a nudge on Today after the chosen time, plus a calendar event the person can add themselves.
// Cards follow a sticker style: thick rounded colour frame, white inside, a short headline with a hand-drawn mark,
// one isolated Myo on a soft floor shadow. Myo's own colours and type.

const SU_KEY = 'myo.setup';
const SU = {goals: [], remind: null, done: false, step: 0, root: null, prev: null};
const SU_GOALS = [
  {id: 'sleep', label: 'Sleep better', mark: 'better', tone: 'slate', img: 'assets/myo/help/sleep.webp',
    say: 'I’ll show how last night sets up today.', alt: 'Myo asleep on a pillow'},
  {id: 'train', label: 'Train at the right intensity', mark: 'right', tone: 'sage', img: 'assets/myo/help/train.webp',
    say: 'I’ll tell you when to push and when to ease off.', alt: 'Myo beside a barbell with a thumbs-up'},
  {id: 'recover', label: 'Recover and move well', mark: 'move', tone: 'amber', img: 'assets/myo/help/mobility.webp',
    say: 'Short mobility drills for what feels tight.', alt: 'Myo doing a seated stretch'},
  {id: 'mind', label: 'Feel ready mentally', mark: 'ready', tone: 'clay', img: 'assets/myo/help/mind.webp',
    say: 'A 30-second check-in to see how you’re doing.', alt: 'Myo sitting calmly with a smile'}
];
// each plan line opens a real part of Myo
const SU_PLAN = {
  sleep: [['Check last night on Today', 'Sleep, need and what it means for training', 'overview'],
          ['Connect your wearable', 'WHOOP or Apple Health fills in your nights', 'apps']],
  train: [['Look at readiness before you lift', 'Lift readiness by movement, from your recovery', 'lifts'],
          ['Log your sessions', 'So training load is counted', 'training']],
  recover: [['Try a short mobility drill', 'Guided moves for what feels tight', 'physical']],
  mind: [['Do a daily check-in', 'Five quick ratings, about 30 seconds', 'mind'],
         ['Try a guided mental drill', 'Breathing, focus and confidence', 'mlib']]
};
const SU_TIMES = [['08:00', 'Morning'], ['12:30', 'Midday'], ['20:00', 'Evening']];

function suLoadLocal(){ try { const o = JSON.parse(localStorage.getItem(SU_KEY) || 'null'); if (o) suApply(o); } catch (e) {} }
function suApply(o){
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o.goals)) SU.goals = o.goals.filter(g => SU_GOALS.some(x => x.id === g));
  SU.remind = typeof o.remind === 'string' && /^\d\d:\d\d$/.test(o.remind) ? o.remind : null;
  SU.done = !!o.done;
}
function suPrefs(){ return {goals: SU.goals.slice(), remind: SU.remind, done: SU.done}; }
// called by connect() with the account's prefs.setup (or null)
function suRestore(o){ if (o) { suApply(o); try { localStorage.setItem(SU_KEY, JSON.stringify(suPrefs())); } catch (e) {} } }
function suSave(){ try { localStorage.setItem(SU_KEY, JSON.stringify(suPrefs())); } catch (e) {} if (typeof savePrefs === 'function') savePrefs(); }
suLoadLocal();

// first sign-in: open once the onboarding intro is behind them and nothing else is in front
function suMaybe(){
  let ob = false; try { ob = localStorage.getItem('myo.onboarded') === '1'; } catch (e) {}
  if (SU.done || SU.root || !ob || document.body.classList.contains('ob-open')) return;
  setTimeout(() => { if (!SU.done && !SU.root && !document.querySelector('dialog[open]')) suOpen(); }, 600);
}

// a hand-drawn mark under or around a word (inline SVG, brand blue-free: it takes the card's ink)
function suScribble(kind){
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'su-scr su-scr-' + kind);
  if (kind === 'ring') { s.setAttribute('viewBox', '0 0 120 44'); s.setAttribute('preserveAspectRatio', 'none'); s.innerHTML = '<path d="M98 8C74-1 20 2 8 18c-9 13 18 23 52 22 33-1 58-10 54-22-2-6-13-9-24-10" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>'; }
  else { s.setAttribute('viewBox', '0 0 120 12'); s.setAttribute('preserveAspectRatio', 'none'); s.innerHTML = '<path d="M3 8c30-5 78-6 114-2" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>'; }
  return s;
}
// "Sleep better" with "better" underlined
function suHeadline(text, mark, kind){
  const h = hx('span', 'su-hl'), i = mark ? text.lastIndexOf(mark) : -1;
  if (i < 0) { h.textContent = text; return h; }
  h.append(text.slice(0, i), hx('span', 'su-mk', mark, suScribble(kind || 'line')), text.slice(i + mark.length));
  return h;
}
function suCard(g, opts){
  const o = opts || {}, img = document.createElement('img');
  img.src = g.img; img.alt = o.decor ? '' : g.alt; img.loading = 'lazy'; img.decoding = 'async'; img.width = 360; img.height = 360;
  const card = hx(o.button ? 'button' : 'div', 'su-card t-' + g.tone, hx('span', 'su-ct', suHeadline(g.label, g.mark, g.tone === 'amber' ? 'ring' : 'line')), hx('span', 'su-art', img));
  if (o.sub) card.appendChild(hx('span', 'su-cs', g.say));
  if (o.button) { card.type = 'button'; card.setAttribute('aria-pressed', String(!!o.on)); card.appendChild(hx('span', 'su-tick', '')); }
  return card;
}

function suOpen(at){
  if (SU.root) return;
  SU.prev = document.activeElement; SU.step = at || 0;
  const root = hx('div', 'su'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'suTitle');
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); suClose(false); }
    if (e.key === 'Tab') {   // keep focus inside
      const f = [...root.querySelectorAll('button:not([disabled]),input,a[href]')].filter(x => x.offsetParent); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  SU.root = root; document.body.appendChild(root); document.body.classList.add('su-on');
  suDraw(1);
}
function suClose(finished){
  if (!SU.root) return;
  if (!finished) SU.done = true;   // "Not now" also counts: Myo doesn’t ask again (app.html?setup reopens it)
  suSave();
  const r = SU.root; SU.root = null; document.body.classList.remove('su-on');
  const end = () => r.remove();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) end(); else { r.classList.add('out'); setTimeout(end, 220); }
  if (SU.prev && SU.prev.focus) try { SU.prev.focus({preventScroll: true}); } catch (e) {}
  if (typeof renderAll === 'function') renderAll();
}
function suGo(n){ const d = n > SU.step ? 1 : -1; SU.step = n; suDraw(d); }

function suDraw(dir){
  const root = SU.root; if (!root) return;
  const N = 5, st = SU.step;
  const back = hx('button', 'su-back', ''); back.type = 'button'; back.setAttribute('aria-label', 'Back'); if (st === 0 || st === N - 1) { back.classList.add('off'); back.tabIndex = -1; back.setAttribute('aria-hidden', 'true'); }
  back.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  back.onclick = () => suGo(st - 1);
  const bar = hx('div', 'su-bar'); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Set-up progress');
  bar.setAttribute('aria-valuemin', '1'); bar.setAttribute('aria-valuemax', String(N)); bar.setAttribute('aria-valuenow', String(st + 1));
  bar.appendChild(hx('i')); bar.style.setProperty('--p', ((st + 1) / N).toFixed(3));
  const skip = hx('button', 'su-skip', st === N - 1 ? '' : 'Not now'); skip.type = 'button'; if (st === N - 1) { skip.classList.add('off'); skip.tabIndex = -1; } skip.onclick = () => suClose(false);
  const head = hx('header', 'su-head', back, bar, skip);
  const body = hx('div', 'su-body'), foot = hx('footer', 'su-foot');
  const title = t => { const h = hx('h2', 'su-title', t); h.id = 'suTitle'; h.tabIndex = -1; return h; };
  const btn = (t, cls, fn) => { const b = hx('button', 'su-btn ' + (cls || ''), t); b.type = 'button'; b.onclick = fn; return b; };
  const name = (typeof COACH_ME !== 'undefined' && COACH_ME.name && COACH_ME.name !== 'You') ? COACH_ME.name.split(' ')[0] : '';

  if (st === 0) {
    body.append(title(name ? 'Hi ' + name + ', here’s how I’ll help' : 'Here’s how I’ll help'),
      hx('p', 'su-sub', 'I read your sleep, training and check-ins, and turn them into one plain next step.'),
      hx('div', 'su-grid', ...SU_GOALS.map(g => suCard(g, {sub: true}))));
    foot.append(btn('Continue', 'primary', () => suGo(1)));
  } else if (st === 1) {
    const go = btn('Continue', 'primary', () => suGo(2)); go.disabled = !SU.goals.length;
    const grid = hx('div', 'su-grid', ...SU_GOALS.map(g => {
      const c = suCard(g, {button: true, on: SU.goals.includes(g.id), decor: true});
      c.onclick = () => { SU.goals = SU.goals.includes(g.id) ? SU.goals.filter(x => x !== g.id) : SU.goals.concat(g.id); c.setAttribute('aria-pressed', String(SU.goals.includes(g.id))); go.disabled = !SU.goals.length; };
      return c;
    }));
    grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Goals');
    body.append(title('Which goals should we work toward together?'), hx('p', 'su-sub', 'Pick as many as you like. You can change them later.'), grid);
    foot.append(go);
  } else if (st === 2) {
    const picked = SU_GOALS.filter(g => SU.goals.includes(g.id));
    const list = hx('ul', 'su-plan', ...picked.flatMap(g => SU_PLAN[g.id].map(([t, s, v]) => {
      const img = document.createElement('img'); img.src = g.img; img.alt = ''; img.width = 56; img.height = 56;
      return hx('li', 't-' + g.tone, hx('span', 'su-pimg', img), hx('span', 'su-ptxt', hx('b', null, t), hx('small', null, s)));
    })));
    body.append(title('Your plan'), hx('p', 'su-sub', 'Built from your goals. Each step is something you can do in Myo today.'), list);
    foot.append(btn('Looks good', 'primary', () => suGo(3)));
  } else if (st === 3) {
    let pick = SU.remind || '08:00';
    const opts = hx('div', 'su-times'); opts.setAttribute('role', 'radiogroup'); opts.setAttribute('aria-label', 'Check-in time');
    const custom = document.createElement('input'); custom.type = 'time'; custom.className = 'su-time'; custom.value = pick; custom.setAttribute('aria-label', 'Or pick a time');
    const sync = () => { opts.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.t === pick))); custom.value = pick; };
    SU_TIMES.forEach(([t, l]) => { const b = hx('button', 'su-tp', hx('b', null, l), hx('small', null, t)); b.type = 'button'; b.dataset.t = t; b.setAttribute('role', 'radio'); b.onclick = () => { pick = t; sync(); }; opts.appendChild(b); });
    custom.addEventListener('change', () => { if (/^\d\d:\d\d$/.test(custom.value)) { pick = custom.value; sync(); } });
    sync();
    body.append(title('When should I check in with you?'), hx('p', 'su-sub', 'A daily check-in takes about 30 seconds.'), opts,
      hx('label', 'su-custom', hx('span', null, 'Or pick a time'), custom),
      hx('p', 'su-note', 'Myo can’t send phone notifications yet. After this time I’ll remind you on Today, and you can add it to your calendar.'));
    foot.append(btn('Remind me', 'primary', () => { SU.remind = pick; suSave(); suGo(4); }), btn('Maybe later', 'ghost', () => { SU.remind = null; suGo(4); }));
  } else {
    const fig = hx('div', 'su-done-fig'); try { MyoCompanion.create(fig, {size: 132, state: 'celebration', label: 'Myo'}); } catch (e) {}
    body.append(fig, title('You’re all set'), hx('p', 'su-sub', SU.remind ? 'I’ll remind you at ' + SU.remind + '. Start with your first check-in so I can learn how you feel.' : 'Start with your first check-in so I can learn how you feel.'));
    if (SU.remind) { const cal = btn('Add to my calendar', 'ghost su-cal', () => suIcs(SU.remind)); body.appendChild(cal); }
    SU.done = true; suSave();
    foot.append(btn('Do my first check-in', 'primary', () => { suClose(true); setView('mind'); }), btn('Go to Today', 'ghost', () => { suClose(true); setView('overview'); }));
  }

  const page = hx('div', 'su-page', body, foot);
  if (dir && !matchMedia('(prefers-reduced-motion: reduce)').matches) page.style.setProperty('--su-dx', (dir * 24) + 'px');
  root.replaceChildren(hx('div', 'su-sheet', head, page));
  requestAnimationFrame(() => { const t = root.querySelector('.su-title'); if (t) t.focus({preventScroll: true}); });
}

// a daily calendar event the person downloads themselves; nothing is sent anywhere
function suIcs(t){
  const [h, m] = t.split(':'), d = new Date(), pad = n => String(n).padStart(2, '0');
  const day = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Myo//Check-in//EN', 'BEGIN:VEVENT', 'UID:myo-checkin-' + day + '@myohealth.live',
    'DTSTAMP:' + day + 'T000000Z', 'DTSTART:' + day + 'T' + h + m + '00', 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'SUMMARY:Myo check-in',
    'DESCRIPTION:Open Myo and rate how you feel today (about 30 seconds).', 'URL:https://www.myohealth.live/app', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], {type: 'text/calendar'})); a.download = 'myo-check-in.ics';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// the reminder itself: a nudge on Today once the chosen time has passed and today has no check-in
function suNudge(){
  if (!SU.remind || S.sel !== TODAY || typeof mdCheck !== 'function' || mdCheck(TODAY)) return null;
  const now = new Date(), [h, m] = SU.remind.split(':').map(Number);
  if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return null;
  const fig = hx('span', 'su-nfig'); try { MyoCompanion.create(fig, {size: 56, state: 'greeting', still: true, label: 'Myo'}); } catch (e) {}
  const b = hx('button', 'su-btn primary sm', 'Check in'); b.type = 'button'; b.onclick = () => setView('mind');
  return hx('div', 'su-nudge', fig, hx('div', 'su-ntxt', hx('b', null, 'Time for your check-in'), hx('span', null, 'About 30 seconds. It helps me read today.')), b);
}
// ?setup opens it on demand
if (/[?&]setup\b/.test(location.search)) addEventListener('load', () => setTimeout(() => suOpen(), 400));

// ═══════════ Mood analysis: one week of check-ins ═══════════
// Layout from a weekly mood chart (faces by day, a line between them, week arrows, influence chips), drawn in Myo's
// brand. Only self-reported check-ins: the face is the day's check-in score in the app's four bands (mbBand), and the
// chips are the week's averages of the five ratings. Nothing is inferred from other data.
const MO = {wk: 0};
const MO_Y = {great: 26, good: 66, mixed: 106, low: 146};
const MO_TONE = {great: '#5F7553', good: '#A6B89A', mixed: '#D8A477', low: '#C47F72'};
const MO_MOUTH = {great: 'M-6 3q6 7 12 0', good: 'M-5 4q5 4 10 0', mixed: 'M-5 5h10', low: 'M-5 7q5-5 10 0'};
function moFace(band, x, y){
  return '<g transform="translate(' + x + ' ' + y + ')"><circle r="15" fill="' + MO_TONE[band] + '"/>'
    + '<circle cx="-5" cy="-3" r="2" fill="#242522"/><circle cx="5" cy="-3" r="2" fill="#242522"/>'
    + '<path d="' + MO_MOUTH[band] + '" fill="none" stroke="#242522" stroke-width="2" stroke-linecap="round"/></g>';
}
function moWeek(){
  const rows = (typeof mbRows === 'function' ? mbRows : mdRows)('mental_checkins');
  const mon = addDays(addDays(TODAY, -mbDow(TODAY)), MO.wk * 7), days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(mon, i));
  const latest = {}; rows.forEach(r => { if (days.includes(r.date) && (!latest[r.date] || latest[r.date].ts < r.ts)) latest[r.date] = r; });
  const pts = days.map((d, i) => { const r = latest[d], b = r ? mbBand(mdScore(r)) : null; return b ? {i, d, b, x: 24 + i * 48, y: MO_Y[b]} : null; });
  const have = pts.filter(Boolean);
  // the line joins neighbouring days only; a missed day breaks it
  let path = ''; pts.forEach((p, i) => { if (!p) return; path += (i && pts[i - 1] ? ' L' : ' M') + p.x + ' ' + p.y; });
  const svg = '<svg viewBox="0 0 336 172" class="mo-svg" aria-hidden="true">'
    + Object.entries(MO_Y).map(([k, y]) => '<line x1="8" x2="328" y1="' + y + '" y2="' + y + '" class="mo-guide"/>').join('')
    + days.map((d, i) => d === TODAY ? '<rect x="' + (24 + i * 48 - 20) + '" y="4" width="40" height="164" rx="14" class="mo-today"/>' : '').join('')
    + (path ? '<path d="' + path.trim() + '" class="mo-line"/>' : '')
    + have.map(p => moFace(p.b, p.x, p.y)).join('') + '</svg>';
  const fig = hx('div', 'mo-chart'); fig.innerHTML = svg;
  const axis = hx('div', 'mo-axis', ...days.map(d => hx('span', d === TODAY ? 'on' : null, MB_DOW[mbDow(d)])));
  const label = MO.wk === 0 ? 'This week' : MO.wk === -1 ? 'Last week' : dkShort(days[0]) + ' – ' + dkShort(days[6]);
  const arrow = (dir, lbl, off) => { const b = hx('button', 'mo-arrow', ''); b.type = 'button'; b.setAttribute('aria-label', lbl); b.disabled = off;
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="' + (dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.onclick = () => { MO.wk += dir; const card = b.closest('.mo-wk'); if (card) { const n = moWeek(); n.classList.add('mo-slide-' + dir); card.replaceWith(n); const f = n.querySelectorAll('.mo-arrow')[dir < 0 ? 0 : 1]; if (f && !f.disabled) f.focus(); } }; return b; };
  const nav = hx('div', 'mo-nav', arrow(-1, 'Previous week', MO.wk <= -12), hx('span', 'mo-wl', label), arrow(1, 'Next week', MO.wk >= 0));
  // summary in words, for everyone and for screen readers
  const counts = {}; have.forEach(p => { counts[p.b] = (counts[p.b] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0], name = {great: 'Great', good: 'Good', mixed: 'Mixed', low: 'Low'};
  const sum = have.length ? 'Mostly ' + name[top[0]].toLowerCase() + ' · ' + have.length + ' of 7 days checked in' : 'No check-ins this week yet';
  fig.setAttribute('role', 'img');
  fig.setAttribute('aria-label', 'Mood by day, ' + label.toLowerCase() + ': ' + days.map((d, i) => MB_DOW[i] + ' ' + (pts[i] ? name[pts[i].b] : 'no check-in')).join(', '));
  // what shaped the week: the five ratings, averaged
  const wkRows = Object.values(latest), chips = hx('div', 'mo-chips');
  if (wkRows.length) {
    MD_KEYS.map(([k, n]) => { const raw = wkRows.reduce((s, r) => s + (+r[k] || 0), 0) / wkRows.length, flip = k === 'stress' || k === 'fatigue', adj = flip ? 6 - raw : raw;
      const word = flip ? (raw >= 4 ? 'high' : raw >= 3 ? 'some' : 'low') : (raw >= 4 ? 'strong' : raw >= 3 ? 'steady' : 'low');
      return {n, word, adj}; }).sort((a, b) => b.adj - a.adj)
      .forEach(c => chips.appendChild(hx('span', 'mo-chip ' + (c.adj >= 4 ? 'up' : c.adj < 3 ? 'down' : ''), hx('i', null, ''), c.n + ' · ' + c.word)));
  }
  const empty = !have.length ? (() => { const b = hx('button', 'su-btn primary sm', 'Check in now'); b.type = 'button'; b.onclick = () => setView('mind'); return MO.wk === 0 ? b : null; })() : null;
  return hx('section', 'mo-wk',
    hx('div', 'mo-top', hx('div', null, hx('h3', 'mo-h', 'Mood analysis'), hx('p', 'mo-sum', sum)), nav),
    fig, axis,
    wkRows.length ? hx('div', 'mo-inf', hx('h4', null, 'What shaped your week'), chips, hx('p', 'mo-src', 'From your check-in ratings. A trend, not a diagnosis.')) : null,
    empty);
}
