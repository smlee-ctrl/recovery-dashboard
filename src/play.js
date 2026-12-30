/* ---------- play.js: glass segmented tabs, a "Sort by" sheet, flip cards, exercise detail-to-play ----------
   Phone first; the desktop views pick up the flip cards and the sort sheet through the shared builders.
   - Mental's Today…Insights row (and Recovery's tabs) get the liquid-glass lens; it glides between tabs even though
     the row is redrawn on every change (glass.js remembers the last position per key).
   - Cards and Prepare: one "Sort by" pill opens a glass bottom sheet with a radio list; the lens sits on the choice.
   - Motivation cards flip: the statement on the front, the practice on the back.
   - Exercise rows (Mental Train drills, Workouts warm-ups, Recovery mobility) open a detail screen: a rail of
     exercises with the chosen one centred, its title, time and steps, and Start. Mental drills hand over to the
     existing guided player; warm-ups and mobility run in a step timer here and are logged on this device.
   Nothing here is measured: the suggestions follow the lift readiness estimate, and every drill is general
   movement or sport-psychology practice, not treatment. */

const PX_REDUCE = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pxGlass = (host, key, current) => { if (window.MyoGlass && host && !host.__lq) MyoGlass.lens(host, {items: 'button', key, current: current || (n => n.getAttribute('aria-pressed') === 'true'), pad: [0, 0], mesh: true, drag: true, cls: 'lq-seg-lens'}); };
const pxIcon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; };
const PX_I = {
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  close: '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  chev: '<path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  arrow: '<path d="M5 12h13m-5-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  sort: '<path d="M4 7h16M7 12h10M10 17h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  flip: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
};

/* ---------- 1. glass segmented control ---------- */
if (typeof mdTabs === 'function') {
  const pxPrevTabs = mdTabs;
  mdTabs = function(){ const seg = pxPrevTabs(); seg.classList.add('px-seg'); requestAnimationFrame(() => pxGlass(seg, 'md-tabs')); return seg; };
}
if (typeof rrTabs === 'function') {
  const pxPrevRR = rrTabs;
  rrTabs = function(){ const seg = pxPrevRR(); seg.classList.add('px-seg'); requestAnimationFrame(() => pxGlass(seg, 'rr-tabs')); return seg; };
}

/* ---------- 2. glass "Sort by" sheet with a radio list ---------- */
function pxSheet(o){
  const prevFocus = document.activeElement;
  const back = hx('div', 'gs-back'), sheet = hx('div', 'gs-sheet');
  sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'gsTitle');
  const title = hx('h2', 'gs-title', o.title); title.id = 'gsTitle';
  const list = hx('div', 'gs-list'); list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-labelledby', 'gsTitle');
  let cur = o.value;
  const opts = o.options.map(([k, t, sub]) => {
    const b = hx('button', 'gs-opt', hx('span', 'gs-radio'), hx('span', 'gs-otext', hx('b', null, t), sub ? hx('small', null, sub) : null));
    b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.k = k;
    b.onclick = () => pick(k, true);
    return b;
  });
  list.append(...opts);
  const sync = () => opts.forEach(b => { const on = b.dataset.k === cur; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  sync();
  const pick = (k, close) => { cur = k; sync(); if (close) setTimeout(() => { done(); o.onPick(k); }, PX_REDUCE() ? 0 : 260); };
  list.onkeydown = e => {
    const i = opts.findIndex(b => b.dataset.k === cur), n = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (n) { e.preventDefault(); const b = opts[(i + n + opts.length) % opts.length]; pick(b.dataset.k, false); b.focus(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(cur, true); }
  };
  const x = hx('button', 'gs-x', pxIcon(PX_I.close)); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = () => done();
  sheet.append(hx('span', 'gs-grab'), hx('div', 'gs-head', title, x), list);
  document.body.append(back, sheet);
  document.body.classList.add('gs-open');
  requestAnimationFrame(() => { back.classList.add('on'); sheet.classList.add('on'); (opts.find(b => b.dataset.k === cur) || opts[0]).focus({preventScroll: true});
    MyoGlass && MyoGlass.lens(list, {items: '.gs-opt', current: n => n.getAttribute('aria-checked') === 'true', pad: [4, 2], cls: 'lq-opt'}); });
  // drag the sheet down to dismiss
  let y0 = null, dy = 0;
  sheet.addEventListener('pointerdown', e => { if (e.target.closest('.gs-opt,.gs-x')) return; y0 = e.clientY; dy = 0; sheet.style.transition = 'none'; });
  sheet.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); sheet.style.transform = 'translateY(' + dy + 'px)'; });
  const up = () => { if (y0 == null) return; y0 = null; sheet.style.transition = ''; sheet.style.transform = ''; if (dy > 80) done(); };
  sheet.addEventListener('pointerup', up); sheet.addEventListener('pointercancel', up);
  const esc = e => { if (e.key === 'Escape') done(); if (e.key === 'Tab') { const f = [...sheet.querySelectorAll('button')].filter(b => b.tabIndex !== -1); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
  document.addEventListener('keydown', esc, true);
  back.onclick = () => done();
  let gone = false;
  function done(){
    if (gone) return; gone = true; document.removeEventListener('keydown', esc, true);
    back.classList.remove('on'); sheet.classList.remove('on'); document.body.classList.remove('gs-open');
    setTimeout(() => { back.remove(); sheet.remove(); }, PX_REDUCE() ? 0 : 320);
    if (prevFocus && prevFocus.focus) prevFocus.focus({preventScroll: true});
  }
}
function pxSortBar(label, valueText, count, open){
  const b = hx('button', 'px-sort', pxIcon(PX_I.sort), hx('span', null, label + ' '), hx('b', null, valueText), pxIcon(PX_I.chev));
  b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-label', label + ': ' + valueText + '. Change');
  b.onclick = open;
  return hx('div', 'px-sortbar', b, count ? hx('span', 'px-count', count) : null);
}

// Cards: the chip rows become one pill
if (typeof mcDeck === 'function') {
  const pxPrevDeck = mcDeck;
  mcDeck = function(){
    const parts = pxPrevDeck(), chips = parts.find(n => n && n.classList && n.classList.contains('mc-chips'));
    const all = [['all', 'All cards'], ...MC_CATS, ['saved', 'Saved']];
    const nOf = k => k === 'all' ? MC.length : k === 'saved' ? MC.filter(c => MCS.fav.includes(c.id) || MCS.book.includes(c.id)).length : MC.filter(c => c.cat === k).length;
    const name = (all.find(x => x[0] === MCS.cat) || all[0])[1];
    const bar = pxSortBar('Sort by', name, nOf(MCS.cat) + (nOf(MCS.cat) === 1 ? ' card' : ' cards'), () => pxSheet({
      title: 'Sort cards by', value: MCS.cat,
      options: all.map(([k, t]) => [k, t, nOf(k) + (nOf(k) === 1 ? ' card' : ' cards')]),
      onPick: k => { MCS.cat = k; MCS.i = 0; MCS.flip = false; mcSave(); renderAll(); }
    }));
    if (chips) parts.splice(parts.indexOf(chips), 1, bar);
    // the stage flips on Enter or Space
    const stage = parts.find(n => n && n.classList && n.classList.contains('mc-stage'));
    if (stage) stage.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === stage) { e.preventDefault(); const f = stage.querySelector('.mc-flip'); if (f) pxFlip(f); } });
    return parts;
  };
}

// Prepare: show everything, or one section
const PX_PREP = [['all', 'Everything', 'Competition, routines and goals'], ['meet', 'Next competition', 'Countdown, attempts, checklist'], ['routines', 'Pre-performance routines', 'Your steps before a lift'], ['goals', 'Goals', 'Process and outcome goals']];
let pxPrepShow = (() => { try { return localStorage.getItem('myo.prepShow') || 'all'; } catch (e) { return 'all'; } })();
const pxTag = (fn, tag) => function(...a){ const r = fn(...a); [].concat(r).forEach(n => { if (n && n.dataset) n.dataset.prep = tag; }); return r; };
if (typeof mdMeetCard === 'function') mdMeetCard = pxTag(mdMeetCard, 'meet');
if (typeof mdRoutines === 'function') mdRoutines = pxTag(mdRoutines, 'routines');
if (typeof mdGoals === 'function') mdGoals = pxTag(mdGoals, 'goals');
if (typeof mdMind === 'function') {
  const pxPrevMind = mdMind;
  mdMind = function(){
    const parts = pxPrevMind();
    if (MD.tab !== 'prep') return parts;
    const tabs = parts.findIndex(n => n && n.classList && n.classList.contains('md-tabs'));
    const show = PX_PREP.find(x => x[0] === pxPrepShow) || PX_PREP[0];
    const bar = pxSortBar('Show', show[1], null, () => pxSheet({title: 'Show in Prepare', value: pxPrepShow, options: PX_PREP,
      onPick: k => { pxPrepShow = k; try { localStorage.setItem('myo.prepShow', k); } catch (e) {} renderAll(); }}));
    const out = parts.filter(n => !(n && n.dataset && n.dataset.prep && pxPrepShow !== 'all' && n.dataset.prep !== pxPrepShow));
    out.splice(tabs + 1, 0, bar);
    return out;
  };
}

/* ---------- 3. flip cards ---------- */
function pxFlip(card){ const on = !card.classList.contains('on'); card.classList.toggle('on', on); MCS.flip = on;
  card.querySelector('.mc-front').setAttribute('aria-hidden', String(on)); card.querySelector('.mc-back').setAttribute('aria-hidden', String(!on));
  card.querySelectorAll('.mc-front button').forEach(b => { b.tabIndex = on ? -1 : 0; }); card.querySelectorAll('.mc-back button').forEach(b => { b.tabIndex = on ? 0 : -1; }); }
// accent the end of the statement: after the last comma, otherwise the last two words
function pxSay(say){
  const i = say.lastIndexOf(', ');
  let a, b;
  if (i > 0 && i < say.length - 6) { a = say.slice(0, i + 1) + ' '; b = say.slice(i + 2); }
  else { const w = say.split(' '); a = w.slice(0, -2).join(' ') + ' '; b = w.slice(-2).join(' '); }
  return [a, hx('em', null, b)];
}
if (typeof mcCard === 'function') {
  const pxPrevCard = mcCard;
  mcCard = function(c, big){
    if (!big) return pxPrevCard(c, big);
    const done = MCS.done[c.id] || [], doneToday = done.includes(TODAY), cat = (MC_CATS.find(x => x[0] === c.cat) || [, ''])[1];
    const tog = (label, on, fn) => { const b = hx('button', 'mc-tog' + (on ? ' on' : ''), label); b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.onclick = e => { e.stopPropagation(); fn(); MCS.flip = true; renderAll(); }; return b; };
    const flipBtn = (t, cls) => { const b = hx('button', 'mc-flipbtn ' + (cls || ''), pxIcon(PX_I.flip), t); b.type = 'button'; b.onclick = e => { e.stopPropagation(); pxFlip(card); (card.classList.contains('on') ? card.querySelector('.mc-back .mc-flipbtn') : card.querySelector('.mc-front .mc-flipbtn')).focus({preventScroll: true}); }; return b; };
    const feel = hx('button', 'mc-tog', 'Log how I feel'); feel.type = 'button';
    feel.onclick = e => { e.stopPropagation(); if (typeof MD !== 'undefined') { MD.tab = 'today'; MD.editing = !!mdCheck(TODAY); if (MD.editing) MD.draft = {...mdCheck(TODAY)}; } setView('mind'); };
    const front = hx('div', 'mc-face mc-front',
      hx('p', 'mc-brand', 'Myo · ' + cat),
      hx('h3', 'mc-say', ...pxSay(c.say)),
      hx('p', 'mc-lead', 'The idea behind it'), hx('p', 'mc-concept', c.concept),
      flipBtn('Flip for the practice', 'light'));
    const back = hx('div', 'mc-face mc-back',
      hx('p', 'mc-brand', c.concept),
      hx('p', 'mc-v', c.apply),
      hx('div', 'mc-try', hx('p', 'mc-k', 'Try this'), hx('p', 'mc-v', c.ex)),
      hx('div', 'mc-acts',
        tog(MCS.fav.includes(c.id) ? 'Saved' : 'Save card', MCS.fav.includes(c.id), () => mcToggle(MCS.fav, c.id)),
        tog(doneToday ? 'Done today ✓' : 'Mark done', doneToday, () => { MCS.done[c.id] = doneToday ? done.filter(x => x !== TODAY) : done.concat(TODAY).slice(-60); mcSave(); }),
        feel),
      done.length ? hx('p', 'mc-count', 'Done ' + done.length + '×') : null,
      flipBtn('Back to the card'));
    const card = hx('article', 'mc-card mc-flip big', hx('div', 'mc-inner', front, back));
    card.setAttribute('aria-label', cat + ' card: ' + c.say);
    // tap anywhere on the card to flip; a swipe moves to the next card instead
    let x0 = null, moved = false;
    card.addEventListener('pointerdown', e => { x0 = e.clientX; moved = false; });
    card.addEventListener('pointermove', e => { if (x0 != null && Math.abs(e.clientX - x0) > 10) moved = true; });
    card.addEventListener('click', e => { if (moved || e.target.closest('button')) return; pxFlip(card); });
    if (MCS.flip) { card.classList.add('on', 'no-anim'); requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('no-anim'))); }
    front.setAttribute('aria-hidden', String(!!MCS.flip)); back.setAttribute('aria-hidden', String(!MCS.flip));
    requestAnimationFrame(() => { front.querySelectorAll('button').forEach(b => { b.tabIndex = MCS.flip ? -1 : 0; }); back.querySelectorAll('button').forEach(b => { b.tabIndex = MCS.flip ? 0 : -1; }); });
    MCS.flip = false;   // the next card starts on its front
    return card;
  };
}

/* ---------- 4. exercises that open a detail screen ---------- */
// warm-ups and recovery mobility: general, gentle movement written for Myo. Each step is [what to do, seconds].
const PX_MOVES = [
  {id: 'hips', kind: 'mobility', area: 'Hips', name: 'Hip opener flow', mins: 6, goal: 'Ease stiff hips after squats or deadlifts with slow, controlled ranges.', steps: [['90/90 sit: tall chest, rotate slowly side to side.', 60], ['Hold the front-leg lean on the left, breathing out long.', 45], ['Same on the right.', 45], ['Half-kneeling hip flexor stretch, left. Squeeze the glute.', 45], ['Same on the right.', 45], ['Deep squat hold with hands together. Shift side to side.', 60]]},
  {id: 'ankle', kind: 'mobility', area: 'Ankles', name: 'Ankle and calf prep', mins: 4, goal: 'Free up ankle bend so the squat can sit deeper with less effort.', steps: [['Knee-to-wall rocks, left: knee over toes, heel down.', 45], ['Same on the right.', 45], ['Slow calf raises, three-second lower.', 45], ['Bodyweight squat, pause two seconds at the bottom.', 60]]},
  {id: 'tspine', kind: 'mobility', area: 'Upper back', name: 'Thoracic spine reset', mins: 5, goal: 'Open the upper back for a better bench arch and a prouder squat chest.', steps: [['Quadruped thread-the-needle, left.', 45], ['Same on the right.', 45], ['Open books on your side, left: follow your hand with your eyes.', 45], ['Same on the right.', 45], ['Cat-cow, slow, one breath per move.', 60]]},
  {id: 'shoulder', kind: 'mobility', area: 'Shoulders', name: 'Shoulder and pec release', mins: 5, goal: 'Loosen the front of the shoulder after pressing.', steps: [['Doorway pec stretch, left. Gentle, no pain.', 45], ['Same on the right.', 45], ['Band or towel pass-throughs, slow.', 60], ['Wall slides, ribs down.', 60], ['Arm circles, small to big.', 30]]},
  {id: 'hams', kind: 'mobility', area: 'Hamstrings & back', name: 'Hamstring and back decompression', mins: 6, goal: 'Take the edge off a heavy pull day.', steps: [['Lying hamstring stretch with a strap, left.', 45], ['Same on the right.', 45], ['Child’s pose, reach long, breathe into the back.', 60], ['Supine knee hugs, rock gently.', 45], ['Dead hang or supported hang, if you have a bar.', 30], ['Easy walk around the room.', 60]]},
  {id: 'downreg', kind: 'mobility', area: 'Whole body', name: 'Down-regulation breathing', mins: 4, goal: 'Slow the breath after training to help your body switch towards rest.', steps: [['Lie on your back, legs up on a bench or wall.', 30], ['Breathe in through the nose for 4, out for 6.', 90], ['Keep the rhythm. Let the floor take your weight.', 90], ['Two normal breaths, then sit up slowly.', 30]]},
  {id: 'wsquat', kind: 'warmup', area: 'Squat', name: 'Squat warm-up', mins: 8, goal: 'Raise temperature and groove the pattern before your first work set.', steps: [['Easy cardio, bike or rower.', 120], ['Goblet squats, 2 × 8, pause at the bottom.', 90], ['Hip opener: 90/90 rotations.', 60], ['Empty bar, 2 × 5. Same setup as your heavy sets.', 90], ['Ramp: about 50%, then 70% of your first set, 3 reps each.', 120]]},
  {id: 'wbench', kind: 'warmup', area: 'Bench', name: 'Bench warm-up', mins: 7, goal: 'Wake up the upper back and shoulders, then rehearse the setup.', steps: [['Band pull-aparts, 2 × 15.', 60], ['Push-ups, 2 × 8, slow.', 60], ['Thoracic open books, both sides.', 60], ['Empty bar, 2 × 8. Same arch, same leg drive.', 90], ['Ramp: about 50%, then 70% of your first set.', 120]]},
  {id: 'wdead', kind: 'warmup', area: 'Deadlift', name: 'Deadlift warm-up', mins: 8, goal: 'Prime the hinge and the brace before you pull.', steps: [['Easy cardio, 2 minutes.', 120], ['Hip hinges with a dowel, 2 × 10.', 60], ['Glute bridges, 2 × 10, pause at the top.', 60], ['Light pulls from the floor, 2 × 5. Slack out, then drive.', 90], ['Ramp: about 50%, then 70% of your first set.', 120]]}
];
const PX_FOR_LIFT = {squat: ['hips', 'ankle'], bench: ['shoulder', 'tspine'], deadlift: ['hams', 'hips']};
const PX_LOG = (() => { try { return JSON.parse(localStorage.getItem('myo.moves') || '{}'); } catch (e) { return {}; } })();
const pxLogSave = () => { try { localStorage.setItem('myo.moves', JSON.stringify(PX_LOG)); } catch (e) {} };
const pxDoneToday = id => (PX_LOG[id] || []).includes(TODAY);
// brand palette only: sage, sage-ink, amber, amber-ink, slate, terracotta (the app's --primary, --primary-ink, --warning, --warning-ink, --slate, --destructive)
const PX_B = {sage: '#A6B89A', sageInk: '#5F7553', amber: '#D8A477', amberInk: '#96663A', slate: '#8C9BAA', terra: '#C47F72'};
const PX_TONE = {Hips: PX_B.amber, Ankles: PX_B.amberInk, 'Upper back': PX_B.sage, Shoulders: PX_B.slate, 'Hamstrings & back': PX_B.terra, 'Whole body': PX_B.sageInk, Squat: PX_B.amber, Bench: PX_B.slate, Deadlift: PX_B.terra,
  imagery: PX_B.slate, selftalk: PX_B.terra, focus: PX_B.sageInk, arousal: PX_B.sage, goals: PX_B.amberInk, confidence: PX_B.amber, pressure: PX_B.terra};
// a quiet generated tile: tone gradient and soft flowing lines, no photos
function pxArt(tone, seed){
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 200 240'); s.setAttribute('preserveAspectRatio', 'xMidYMid slice'); s.setAttribute('aria-hidden', 'true'); s.classList.add('px-art');
  let r = seed * 9301 + 49297; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  let paths = '';
  for (let i = 0; i < 5; i++) { const y = 40 + i * 38 + rnd() * 20; paths += '<path d="M-20 ' + y.toFixed(0) + 'C50 ' + (y - 40 + rnd() * 80).toFixed(0) + ' 120 ' + (y - 40 + rnd() * 80).toFixed(0) + ' 220 ' + (y - 20 + rnd() * 40).toFixed(0) + '" opacity="' + (.18 + i * .06).toFixed(2) + '"/>'; }
  const g = 'g' + seed + Math.floor(rnd() * 1e6);
  s.innerHTML = '<defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + tone + '"/><stop offset="1" stop-color="#283e2e"/></linearGradient></defs>'
    + '<rect width="200" height="240" fill="url(#' + g + ')"/><g fill="none" stroke="#fff" stroke-width="1.2">' + paths + '</g>'
    + '<circle cx="' + (60 + rnd() * 80).toFixed(0) + '" cy="' + (60 + rnd() * 60).toFixed(0) + '" r="' + (34 + rnd() * 20).toFixed(0) + '" fill="#fff" opacity=".1"/>';
  return s;
}
const pxSeed = id => [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
// Illustrated cards (assets/myo/cards/<id>.webp, Myo in an Olympic setting). Decorative: the name sits beside it as text.
// Anything without a card keeps the generated tile. The tone colour shows while the picture loads.
const PX_CARDS = new Set(['hips', 'ankle', 'tspine', 'shoulder', 'hams', 'downreg', 'wsquat', 'wbench', 'wdead',
  'attempt', 'best', 'reframe', 'cue', 'narrow', 'reset', 'box', 'psych', 'goals', 'block', 'evidence', 'power', 'whatif', 'pressure']);
function pxPic(it){
  if (!PX_CARDS.has(it.id)) return pxArt(it.tone, pxSeed(it.id));
  const im = document.createElement('img'); im.className = 'px-art px-pic'; im.alt = ''; im.decoding = 'async'; im.loading = 'lazy';
  im.width = 660; im.height = 825; im.src = 'assets/myo/cards/' + it.id + '.webp'; im.style.background = it.tone;
  return im;
}

// one item shape for all three sources
const pxFromMove = m => ({id: m.id, src: 'move', name: m.name, mins: m.mins, goal: m.goal, steps: m.steps, tag: m.area, kicker: m.kind === 'warmup' ? 'Warm-up' : 'Recovery mobility', tone: PX_TONE[m.area] || PX_B.sage, done: pxDoneToday(m.id)});
const pxFromDrill = x => ({id: x.id, src: 'drill', name: x.name, mins: x.mins, goal: x.goal, steps: x.steps, tag: (MD_CATS.find(c => c[0] === x.cat) || [, ''])[1], kicker: 'Mental training', tone: PX_TONE[x.cat] || PX_B.slate,
  done: mdRows('mental_exercise_log').some(r => r.date === TODAY && r.exercise === x.name)});

function pxDetail(items, startId, fromEl){
  let i = Math.max(0, items.findIndex(x => x.id === startId));
  const prevFocus = document.activeElement;
  const back = hx('div', 'px-back'), panel = hx('div', 'px-panel');
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'pxTitle');
  const x = hx('button', 'px-x', pxIcon(PX_I.close)); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = () => close();
  const dots = hx('div', 'px-dots', ...items.map(() => el('i'))); dots.setAttribute('aria-hidden', 'true');
  const rail = hx('div', 'px-rail');
  const tiles = items.map((it, k) => {
    const t = hx('button', 'px-tile', pxPic(it), hx('span', 'px-badge', it.done ? 'Done today ✓' : k === i ? 'Selected' : it.tag), hx('span', 'px-tname', hx('b', null, it.name), hx('span', null, it.mins + ' min')));
    t.type = 'button'; t.setAttribute('aria-label', it.name + ', ' + it.mins + ' minutes'); t.onclick = () => { if (k === i) start(); else go(k, true); };
    return t;
  });
  rail.append(...tiles);
  const hero = hx('div', 'px-hero', rail);
  const kicker = hx('p', 'px-kicker'), title = hx('h2', 'px-title'); title.id = 'pxTitle';
  const meta = hx('p', 'px-meta'), goal = hx('p', 'px-goal'), prog = hx('p', 'px-prog');
  const startBtn = hx('button', 'px-start', pxIcon(PX_I.play), hx('span', null, 'Start')); startBtn.type = 'button'; startBtn.onclick = () => start();
  const note = hx('p', 'px-note');
  const body = hx('div', 'px-body', kicker, title, meta, goal, prog, startBtn, note);
  const view = hx('div', 'px-view', hx('div', 'px-top', dots, x), hero, body);
  panel.append(view);
  document.body.append(back, panel); document.body.classList.add('px-open');

  function paint(){
    const it = items[i];
    kicker.textContent = it.kicker + ' · ' + it.tag;
    title.textContent = it.name;
    meta.textContent = it.mins + ' min · ' + it.steps.length + ' steps';
    goal.textContent = it.goal;
    const n = items.filter(q => q.done).length;
    prog.textContent = n + ' of ' + items.length + ' done today';
    note.textContent = it.src === 'drill' ? 'A sport-psychology skill, not a treatment.' : 'Gentle and controlled. Stop if anything hurts.';
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
    tiles.forEach((t, k) => { t.classList.toggle('cur', k === i); t.querySelector('.px-badge').textContent = items[k].done ? 'Done today ✓' : k === i ? 'Selected' : items[k].tag; t.setAttribute('aria-current', String(k === i)); });
  }
  function go(k, scroll){ i = k; paint(); if (scroll) center(PX_REDUCE() ? 'auto' : 'smooth'); }
  function center(behavior){ const t = tiles[i]; rail.scrollTo({left: t.offsetLeft - (rail.clientWidth - t.offsetWidth) / 2, behavior}); }
  let st = 0;
  rail.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => {
    const mid = rail.scrollLeft + rail.clientWidth / 2; let best = 0, bd = 1e9;
    tiles.forEach((t, k) => { const d = Math.abs(t.offsetLeft + t.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = k; } });
    if (best !== i) go(best, false);
  }, 90); }, {passive: true});
  paint();

  // open: the tapped row grows into the panel
  requestAnimationFrame(() => {
    center('auto'); back.classList.add('on');
    if (fromEl && !PX_REDUCE()) {
      const a = fromEl.getBoundingClientRect(), b = panel.getBoundingClientRect();
      panel.style.transformOrigin = '0 0';
      panel.style.transform = 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width) + ',' + (a.height / b.height) + ')';
      panel.style.opacity = '.6';
      void panel.offsetWidth;
      panel.classList.add('grow'); panel.style.transform = ''; panel.style.opacity = '';
    }
    panel.classList.add('on'); startBtn.focus({preventScroll: true});
  });

  // the step timer for warm-ups and mobility; mental drills go to the guided player in Mental → Train
  let timer = null, step = 0, left = 0, ringWedge = null;
  function start(){
    const it = items[i];
    if (it.src === 'drill') { close(true); mdOpenEx(it.id); return; }
    step = 0; left = it.steps[0][1]; player();
  }
  function player(){
    const it = items[i], s = it.steps[step], last = step === it.steps.length - 1;
    const ringBox = hx('div', 'px-ring');
    ringBox.style.setProperty('--mr-sig', it.tone);
    const svg = moodRingSvg(0.01, 220); ringBox.append(svg); ringWedge = svg.querySelector('.mr-wedge');
    const secs = hx('b', 'px-secs', String(left)); secs.setAttribute('aria-live', 'off');
    ringBox.append(hx('span', 'px-ringmid', secs, hx('small', null, 'seconds')));
    const pause = hx('button', 'px-light', 'Pause'); pause.type = 'button';
    pause.onclick = () => { if (timer) stop(); else run(); pause.textContent = timer ? 'Pause' : 'Resume'; };
    const prev = step ? hx('button', 'px-light', 'Back') : null; if (prev) { prev.type = 'button'; prev.onclick = () => { step--; left = it.steps[step][1]; player(); }; }
    const next = hx('button', 'px-start sm', last ? 'Finish' : 'Next step'); next.type = 'button';
    next.onclick = () => { if (last) finish(); else { step++; left = it.steps[step][1]; player(); } };
    const progBar = hx('div', 'px-steps', ...it.steps.map((_, k) => el('i', k < step ? 'on' : k === step ? 'cur' : null)));
    const back2 = hx('button', 'px-link', '← ' + it.name); back2.type = 'button'; back2.onclick = () => { stop(); panel.replaceChildren(view); paint(); center('auto'); };
    const stepText = hx('p', 'px-steptext', s[0]); stepText.setAttribute('aria-live', 'polite');
    panel.replaceChildren(hx('div', 'px-view px-play', hx('div', 'px-top', back2, x), progBar, hx('p', 'px-kicker', 'Step ' + (step + 1) + ' of ' + it.steps.length), stepText, ringBox, hx('div', 'px-acts', prev, pause, next)));
    paintRing(); if (!timer) run(); else { stop(); run(); }
    next.focus({preventScroll: true});
  }
  function paintRing(){ const it = items[i], tot = it.steps[step][1]; if (ringWedge) ringWedge.setAttribute('d', mrWedge(Math.max(0.01, 100 * (1 - left / tot)))); const n = panel.querySelector('.px-secs'); if (n) n.textContent = String(left); }
  function run(){ stop(); timer = setInterval(() => { left = Math.max(0, left - 1); paintRing(); if (!left) { stop(); const p = panel.querySelector('.px-acts .px-light:last-of-type'); if (p) p.textContent = 'Resume'; } }, 1000); }
  function stop(){ clearInterval(timer); timer = null; }
  function finish(){
    stop(); const it = items[i];
    PX_LOG[it.id] = (PX_LOG[it.id] || []).filter(d => d !== TODAY).concat(TODAY).slice(-60); pxLogSave(); it.done = true;
    const ok = hx('button', 'px-start', 'Done'); ok.type = 'button'; ok.onclick = () => close();
    const more = hx('button', 'px-light', 'Back to the list'); more.type = 'button'; more.onclick = () => { panel.replaceChildren(view); paint(); center('auto'); };
    panel.replaceChildren(hx('div', 'px-view px-play px-fin', hx('div', 'px-top', hx('span'), x), hx('h2', 'px-title', 'Nice work'), hx('p', 'px-goal', 'You finished ' + it.name + '. It’s saved on this device.'), hx('div', 'px-acts', more, ok)));
    ok.focus({preventScroll: true});
  }

  const key = e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (!panel.querySelector('.px-play') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.closest('input,textarea')) { e.preventDefault(); go(Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1))), true); }
    if (e.key === 'Tab') { const f = [...panel.querySelectorAll('button')].filter(b => b.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  };
  document.addEventListener('keydown', key, true);
  back.onclick = () => close();
  let gone = false;
  function close(handoff){
    if (gone) return; gone = true; stop(); document.removeEventListener('keydown', key, true);
    back.classList.remove('on'); panel.classList.remove('on', 'grow'); document.body.classList.remove('px-open');
    setTimeout(() => { back.remove(); panel.remove(); }, PX_REDUCE() ? 0 : 300);
    if (!handoff) { if (typeof renderAll === 'function') renderAll(); if (prevFocus && prevFocus.focus && prevFocus.isConnected) prevFocus.focus({preventScroll: true}); }
  }
}

// a row in the Alan style: tile, title and meta, arrow
function pxRow(it, open){
  const b = hx('button', 'px-row', hx('span', 'px-rtile', pxPic(it)), hx('span', 'px-rtext', hx('b', null, it.name), hx('span', null, it.mins + ' min · ' + it.tag + (it.done ? ' · done today ✓' : ''))), pxIcon(PX_I.arrow));
  b.type = 'button'; b.setAttribute('aria-label', it.name + ', ' + it.mins + ' minutes' + (it.done ? ', done today' : '') + '. Open');
  b.onclick = () => open(b);
  return b;
}
function pxList(title, sub, items){
  const list = hx('section', 'px-list', hx('div', 'px-lhead', hx('h2', 'mb-h', title), sub ? hx('p', 'px-lsub', sub) : null), ...items.map(it => pxRow(it, from => pxDetail(items, it.id, from))));
  list.setAttribute('aria-label', title);
  return list;
}

// Recovery: suggested mobility, led by the least recovered lift
function pxRecoveryList(){
  let lift = null;
  try { lift = FL_LIFTS.map(([k]) => [k, flLift(k, S.sel)]).filter(x => x[1].ready != null).sort((a, b) => a[1].ready - b[1].ready)[0] || null; } catch (e) { lift = null; }
  const first = lift ? PX_FOR_LIFT[lift[0]] || [] : [];
  const ids = [...new Set(first.concat(['downreg', 'hips', 'tspine', 'hams', 'shoulder', 'ankle']))];
  const items = ids.map(id => pxFromMove(PX_MOVES.find(m => m.id === id)));
  const sub = lift ? lift[1].name + ' is your least recovered lift today (' + Math.round(lift[1].ready) + '%, estimated), so these come first.' : 'Short, gentle sessions for between training days.';
  return pxList('For your recovery', sub, items);
}
if (typeof mbRecovery === 'function') {
  const pxPrevRec = mbRecovery;
  mbRecovery = function(){
    const p = pxPrevRec(), rec = p.findIndex(n => n && n.classList && n.classList.contains('mb-hero-rec'));
    p.splice(rec > -1 ? rec + 1 : Math.min(2, p.length), 0, pxRecoveryList());
    return p;
  };
}
// Recovery header: the profile sits top-left, larger
if (typeof mbHead === 'function') {
  const pxPrevHead = mbHead;
  mbHead = function(title, backBtn){
    const h = pxPrevHead(title, backBtn);
    if (title === 'Recovery' && !backBtn) { const you = h.querySelector('.mb-avbtn'); if (you) { h.classList.add('px-head'); h.insertBefore(you, h.firstChild); } }
    return h;
  };
}
// Workouts: warm-ups for the three lifts
if (typeof mbTraining === 'function') {
  const pxPrevTrain = mbTraining;
  mbTraining = function(){
    const p = pxPrevTrain(), items = ['wsquat', 'wbench', 'wdead'].map(id => pxFromMove(PX_MOVES.find(m => m.id === id)));
    p.splice(Math.min(1, p.length), 0, pxList('Warm-ups', 'Before your first work set', items));
    return p;
  };
}
// Mental → Train: a drill opens the detail first; Start hands over to the guided player
if (typeof mdLibrary === 'function') {
  const pxPrevLib = mdLibrary;
  mdLibrary = function(){
    const parts = pxPrevLib();
    if (MD.ex) return parts;
    const items = MD_EX.map(pxFromDrill);
    parts.forEach(n => n && n.querySelectorAll && n.querySelectorAll('.md-exrow').forEach(b => {
      const name = b.querySelector('b') && b.querySelector('b').textContent, it = items.find(q => q.name === name);
      if (!it) return;
      const cat = MD_EX.find(e => e.id === it.id).cat, group = items.filter(q => MD_EX.find(e => e.id === q.id).cat === cat);
      b.onclick = () => pxDetail(group.length > 1 ? group : items, it.id, b);
    }));
    return parts;
  };
}

// Mental drills as picture cards (phone library and desktop pages share this)
const pxDrillItems = () => MD_EX.map(pxFromDrill);
const pxDrillGroup = (items, id) => { const cat = (MD_EX.find(e => e.id === id) || {}).cat, g = items.filter(q => (MD_EX.find(e => e.id === q.id) || {}).cat === cat); return g.length > 1 ? g : items; };
const pxDrillRow = (items, it) => pxRow(it, b => pxDetail(pxDrillGroup(items, it.id), it.id, b));
// one drill from each category, for a short "try one" list
const pxDrillPicks = items => MD_CATS.map(([k]) => items.find(q => (MD_EX.find(e => e.id === q.id) || {}).cat === k)).filter(Boolean);

// Phone Mental → Train: the text rows become picture rows
if (typeof mdLibrary === 'function') {
  const pxPrevLib2 = mdLibrary;
  mdLibrary = function(){
    const parts = pxPrevLib2();
    if (MD.ex) return parts;
    const items = pxDrillItems();
    parts.forEach(n => n && n.querySelectorAll && n.querySelectorAll('.md-exrow').forEach(b => {
      const name = b.querySelector('b') && b.querySelector('b').textContent, it = items.find(q => q.name === name);
      if (it) b.replaceWith(pxDrillRow(items, it));
    }));
    return parts;
  };
}
// Desktop pages get the same cards as the phone
if (typeof rxPage === 'function') {
  const pxPrevPage = rxPage;
  rxPage = function(L, R, cls, kids, keepLeft){
    kids = kids.slice();
    try {
      if (cls === 'rx-overview') {
        const at = kids.findIndex(n => n && n.classList && n.classList.contains('rp-card'));
        kids.splice(at > -1 ? at + 1 : Math.min(2, kids.length), 0, pxRecoveryList());
      } else if (cls === 'rx-wlog') {
        kids.splice(Math.min(1, kids.length), 0, pxList('Warm-ups', 'Before your first work set', ['wsquat', 'wbench', 'wdead'].map(id => pxFromMove(PX_MOVES.find(m => m.id === id)))));
      } else if (cls === 'rx-mind') {
        const items = pxDrillItems(), l = pxList('Mental training', 'Short drills, one from each skill. Open one to see the steps.', pxDrillPicks(items));
        l.querySelectorAll('.px-row').forEach((b, k) => { const it = pxDrillPicks(items)[k]; b.onclick = () => pxDetail(items, it.id, b); });
        kids.splice(Math.min(2, kids.length), 0, l);
      } else if (cls === 'rx-lib' && !MD.ex) {
        const cat = RX.cat || MD_CATS[0][0], items = pxDrillItems().filter(q => (MD_EX.find(e => e.id === q.id) || {}).cat === cat);
        const name = (MD_CATS.find(c => c[0] === cat) || [, 'Exercises'])[1];
        const col = kids[0] && kids[0].querySelector && kids[0].querySelector('.rx-col');
        const feat = col && col.querySelector('.rx-featured');
        if (feat) feat.after(pxList(name, nOf(items.length, 'exercise'), items));
        const dup = col && col.querySelector('[aria-controls="rxacc-lb-more"]'); const box = dup && dup.closest('.rx-acc'); if (box) box.remove();
      }
    } catch (e) { /* cards are extra: never block the page */ }
    return pxPrevPage(L, R, cls, kids, keepLeft);
  };
}
