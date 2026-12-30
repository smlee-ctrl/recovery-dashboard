// ═══════════ Mindset & Performance and Performance Readiness ═══════════
// Inserted by build.sh inside app.js's closure (at the @@MINDSET@@ marker), after session.js and mobile.js.
// Everything here is self-reported by the athlete. Nothing is a diagnosis or treatment; scores are trends, not labels.
// Storage goes through session.js (msAdd/msPatch/msRemove): Supabase when signed in, this device otherwise.

const MD = {tab: 'today', draft: {}, ex: null, step: 0, left: 0, timer: null, reflect: false, run: null, jdraft: {}, rdraft: null, open: {}, shown: {}};
const MD_KEYS = [
  ['motivation', 'Motivation', 'Low', 'Driven'],
  ['confidence', 'Confidence', 'Shaky', 'Sure'],
  ['focus', 'Focus', 'Scattered', 'Locked in'],
  ['stress', 'Stress', 'Calm', 'Very stressed'],
  ['fatigue', 'Mental fatigue', 'Fresh', 'Drained']
];
const MDC = '#5F7553';
const mdRows = t => (MS.rows[t] || []);
const mdCheck = d => mdRows('mental_checkins').filter(r => r.date === d).sort((a, b) => a.ts < b.ts ? 1 : -1)[0] || null;
// 1–5 answers to 0–100, stress and fatigue flipped so higher is always more ready
function mdScore(c){
  if (!c) return null;
  const v = [c.motivation, c.confidence, c.focus, 6 - c.stress, 6 - c.fatigue].map(x => (x - 1) / 4 * 100);
  return Math.round(v.reduce((s, x) => s + x, 0) / v.length);
}
const mdWord = v => v == null ? '—' : v >= 70 ? 'Ready' : v >= 45 ? 'Mixed' : 'Low';
const mdTone = v => v == null ? null : v >= 70 ? 'v' : v >= 45 ? 'a' : 'r';
const mdDay = d => pD(d).toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'});
function mdRefresh(){ if (typeof renderAll === 'function') renderAll(); }
function mdBtn(text, cls, fn, label){ const b = hx('button', cls || 'mb-light', text); b.type = 'button'; if (fn) b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; }
function mdScale(name, value, onPick, n, lo, hi){
  const g = hx('div', 'md-scale'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', name);
  for (let i = 1; i <= (n || 5); i++) { const b = mdBtn(String(i), 'md-pt', () => onPick(i)); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(value === i)); b.setAttribute('aria-label', name + ' ' + i + ' of ' + (n || 5)); g.append(b); }
  return hx('div', 'md-q', hx('div', 'md-qtop', hx('span', null, name), lo ? hx('small', null, lo + ' → ' + hi) : null), g);
}
function mdTabs(){
  const T = [['today', 'Today'], ['prep', 'Prepare'], ['library', 'Train'], ['journal', 'Journal'], ['insights', 'Insights']];
  const seg = hx('div', 'mb-seg md-tabs', ...T.map(([k, t]) => { const b = mdBtn(t, null, () => { MD.tab = k; MD.ex = null; mdStop(); mdRefresh(); }); b.setAttribute('aria-pressed', String(MD.tab === k)); return b; }));
  seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Mindset sections'); return seg;
}
const mdNeural = () => { const s = el('div', 'md-neural'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="currentColor" stroke-width=".7"><path d="M-10 80C40 60 60 100 110 70S190 20 240 50 300 90 340 60"/><path d="M-10 40C30 55 70 20 120 45S200 95 250 70 310 30 340 35" opacity=".6"/><path d="M20 120C60 90 90 110 140 90S220 60 260 100" opacity=".4"/></g><g fill="currentColor"><circle cx="110" cy="70" r="2"/><circle cx="240" cy="50" r="2"/><circle cx="120" cy="45" r="1.6"/><circle cx="250" cy="70" r="1.6"/><circle cx="60" cy="88" r="1.3"/><circle cx="190" cy="30" r="1.3"/></g></svg>'; return s; };

/* ---------- Module A: daily mental readiness ---------- */
function mdCheckinCard(){
  const d = S.sel, c = mdCheck(d);
  if (c && !MD.editing) {
    const v = mdScore(c), ds = dkWindow(14), vals = ds.map(x => mdScore(mdCheck(x)));
    const bars = MD_KEYS.map(([k, name]) => { const raw = c[k], good = k === 'stress' || k === 'fatigue' ? 6 - raw : raw;
      return hx('div', 'mb-nsrow', hx('div', 'mb-nstop', hx('span', null, name), hx('b', 't-' + (good >= 4 ? 'v' : good >= 3 ? 'a' : 'r'), raw + ' / 5')), mbBar((raw - 1) / 4, good >= 4 ? 'v' : good >= 3 ? 'a' : 'r')); });
    const spark = mbSpark('Last 14 days', vals, x => x + '', 'v', vals.filter(x => x != null).length + ' check-ins');
    return [mbCard('mb-hero md-hero', mdNeural(), mbRing(v, v + '', 'Mental', mdTone(v), 116, 22),
      hx('div', 'mb-hcol', hx('h2', 'mb-hserif', 'Mental readiness'), mbPill(mdWord(v) + ' · self-reported', mdTone(v)),
        hx('p', 'mb-hint', d === TODAY ? 'From your check-in this morning.' : 'From your check-in on ' + mdDay(d) + '.'),
        mdBtn('Edit check-in', 'mb-link', () => { MD.editing = true; MD.draft = {...c}; mdRefresh(); }))),
      mbCard('mb-strip', hx('h2', 'mb-h sm', 'How you rated today'), ...bars), spark];
  }
  const D = MD.draft, done = MD_KEYS.every(([k]) => D[k]);
  const save = mdBtn(c ? 'Save changes' : 'Save check-in', 'mb-cta', async () => {
    const row = {date: d}; MD_KEYS.forEach(([k]) => { row[k] = D[k]; });
    if (c) await msPatch('mental_checkins', c.id, row); else await msAdd('mental_checkins', row);
    MD.draft = {}; MD.editing = false; mdRefresh();
  });
  save.disabled = !done;
  return [mbCard('md-check', mdNeural(), hx('div', 'md-checkhead', hx('h2', 'mb-hserif', 'Mental check-in'), hx('span', 'mb-hint', '5 taps · about 20 seconds')),
    hx('p', 'mb-hint', 'Rate how you feel right now, 1 to 5. It’s your own read on yourself, not a test.'),
    ...MD_KEYS.map(([k, name, lo, hi]) => mdScale(name, D[k], i => { D[k] = i; mdRefresh(); }, 5, lo, hi)),
    hx('div', 'md-actions', save, c ? mdBtn('Cancel', 'mb-link', () => { MD.editing = false; MD.draft = {}; mdRefresh(); }) : null))];
}

/* ---------- Performance Readiness: physical and mental side by side ---------- */
function mdState(d){
  const r = BYDATE[d], P = r && r.recovery != null ? r.recovery : null, c = mdCheck(d), M = mdScore(c);
  const e = typeof effSession === 'function' ? effSession(d) : null, hard = e && e.T.kind !== 'rest';
  const plan = !e ? 'No session planned' : e.T.kind === 'rest' ? 'Rest day' : e.name + (e.mins ? ' · ' + e.mins + ' min' : '');
  let s;
  if (P == null && M == null) s = {k: 'none', t: 'Two readings needed', x: 'Import recovery data from WHOOP or Apple Health and take the 30-second mental check-in. Myo then shows how body and mind line up with today’s plan.'};
  else if (P == null) s = {k: 'nop', t: 'Mental side only', x: 'Your check-in is in, but there’s no recovery reading for this day, so Myo can’t judge how ready your body is. Warm up and let the first working set tell you.'};
  else if (M == null) s = {k: 'nom', t: 'Body side only', x: 'Your body reads ' + Math.round(P) + '%. Take the mental check-in to see whether your head is in the same place.', go: 'check'};
  else {
    const ph = P >= 60, mh = M >= 60, stress = c.stress >= 4;
    if (!ph && stress) s = {k: 'lowP-stress', t: 'Prioritise recovery and stress', x: 'Your body is under-recovered and you rated stress ' + c.stress + '/5. Both pull from the same recovery budget, so hard training today adds to the load rather than building fitness. Keep the session light or swap it for mobility, and spend a few minutes bringing stress down first.', go: 'breath'};
    else if (ph && mh) s = {k: 'go', t: 'Follow the plan', x: 'Body and mind both look ready. This is a good day to do the planned session as written' + (hard ? ' and commit to the top sets.' : '.'), go: 'session'};
    else if (ph && !mh) s = {k: 'prep', t: 'Body is ready, mind isn’t yet', x: 'Your recovery is good, so the physical work is available to you. Your check-in is lower, mostly ' + mdLowest(c) + '. A short mental routine before you train often helps more than changing the session.', go: 'prep'};
    else if (!ph && mh) s = {k: 'cap', t: 'Motivated, but the body is behind', x: 'You feel up for it, and that’s worth having. Motivation doesn’t speed up recovery though: HRV, resting heart rate and sleep say your body is still catching up. Keep intensity capped (stop sets 2–3 reps short), focus on technique, and save the big efforts for a greener day.', go: 'session'};
    else s = {k: 'easy', t: 'Take an easier day', x: 'Both readings are low. An easy session, a walk or full rest will probably serve you better today than pushing through. One low day is normal; the trend matters more.', go: 'breath'};
  }
  return {P, M, c, e, plan, s};
}
function mdLowest(c){
  const k = MD_KEYS.map(([k, n]) => [n.toLowerCase(), k === 'stress' || k === 'fatigue' ? 6 - c[k] : c[k]]).sort((a, b) => a[1] - b[1])[0];
  return k[0] === 'stress' ? 'stress' : k[0] === 'mental fatigue' ? 'mental fatigue' : 'low ' + k[0];
}
function mdAction(S0, compact){
  const go = S0.s.go;
  if (go === 'check') return mdBtn('Take the check-in', 'mb-cta', () => { MD.tab = 'today'; setView('mind'); });
  if (go === 'session' && S0.e && S0.e.T.kind !== 'rest') return mdBtn('Start session', 'mb-cta', () => openSess(S.sel));
  if (go === 'breath') return mdBtn('4-minute breathing reset', 'mb-cta', () => mdOpenEx('box'));
  if (go === 'prep') { const c = S0.c, low = mdLowest(c), id = /motivation/.test(low) ? 'goals' : /confidence/.test(low) ? 'evidence' : /focus/.test(low) ? 'cue' : 'box';
    return mdBtn('Do: ' + MD_EX.find(x => x.id === id).name, 'mb-cta', () => mdOpenEx(id)); }
  return compact ? null : mdBtn('Open Mindset', 'mb-light', () => setView('mind'));
}
function mdPerfCard(){
  const S0 = mdState(S.sel), open = mdBtn('Details →', 'mb-link', () => setView('perf'));
  const half = (label, v, tone, sub) => hx('div', 'md-half', mbRing(v, v == null ? '—' : Math.round(v) + '', '', tone, 56, 17), hx('div', 'mb-scol', hx('span', 'mb-slab', label), hx('b', 'mb-sbig', sub)));
  return mbCard('md-perf', hx('div', 'mb-takehead', hx('span', 'mb-tag', 'Performance readiness'), open),
    hx('div', 'md-halves', half('Physical', S0.P, mbTone(S0.P), S0.P == null ? 'No data' : dkWord(S0.P)), half('Mental', S0.M, mdTone(S0.M), S0.M == null ? 'Not checked in' : mdWord(S0.M))),
    hx('p', 'mb-taketext', S0.s.t), S0.M == null ? mdBtn('Take the 30-second check-in', 'mb-cta', () => { MD.tab = 'today'; setView('mind'); }) : null);
}
function mdPerf(){
  const S0 = mdState(S.sel), P = S0.P, M = S0.M;
  const ring = (label, v, tone, word, src) => mbCard('md-score', mbRing(v, v == null ? '—' : Math.round(v) + '%', label, tone, 104, 20), hx('b', 'md-sword', word), hx('span', 'mb-hint', src));
  const rings = hx('div', 'mb-grid2', ring('Physical', P, mbTone(P), P == null ? 'No data' : dkWord(P), 'Measured: wearable recovery (HRV, resting HR, sleep)'),
    ring('Mental', M, mdTone(M), M == null ? 'Not checked in' : mdWord(M), 'Self-reported: your check-in'));
  // 2×2 map
  const map = el('div', 'md-map'); map.setAttribute('role', 'img');
  map.setAttribute('aria-label', P == null || M == null ? 'Readiness map: needs both readings' : 'Readiness map: physical ' + Math.round(P) + ', mental ' + M);
  map.innerHTML = '<span class="q q1">Mind ready<br>body behind</span><span class="q q2">Ready to<br>perform</span><span class="q q3">Easy day</span><span class="q q4">Body ready<br>mind behind</span><span class="ax ax-x">Physical →</span><span class="ax ax-y">Mental →</span>';
  if (P != null && M != null) { const dot = el('i', 'md-dot'); dot.style.left = clamp(P, 3, 97) + '%'; dot.style.bottom = clamp(M, 3, 97) + '%'; map.append(dot); }
  const rec = mbCard('mb-take', hx('div', 'mb-takehead', hx('span', 'mb-tag', 'What to do today')), hx('h2', 'mb-hserif', S0.s.t), hx('p', 'mb-taketext', S0.s.x),
    hx('p', 'mb-hint', 'Planned: ' + S0.plan + '.'), mdAction(S0));
  const why = mbCard('mb-strip', hx('h2', 'mb-h sm', 'Why two scores'),
    hx('p', 'mb-hint', 'Physical readiness comes from your wearable. Mental readiness is how you rated yourself. They’re kept apart on purpose: a single blended number would hide days when one is high and the other is low, and those are the days the advice changes.'),
    S0.c ? hx('p', 'mb-hint', 'Your check-in: motivation ' + S0.c.motivation + ', confidence ' + S0.c.confidence + ', focus ' + S0.c.focus + ', stress ' + S0.c.stress + ', mental fatigue ' + S0.c.fatigue + ' (out of 5).') : null);
  const B = pmPerfCards('sm');
  return [mbHead('Performance Readiness', true), rings, mbCard('md-mapcard', hx('h2', 'mb-h sm', 'Where today sits'), map), rec,
    hx('h2', 'mb-h sm pm-mh', 'Readiness breakdown'), B.pvm, B.phys, B.ment, B.hrv, B.sleep, why];
}

/* ---------- Module C: mental training library ---------- */
const MD_CATS = [['imagery', 'Visualization & imagery'], ['selftalk', 'Positive self-talk'], ['focus', 'Attentional focus'], ['arousal', 'Breathing & arousal'], ['goals', 'Goal setting'], ['confidence', 'Confidence building'], ['pressure', 'Managing pressure']];
const MD_EX = [
  {id: 'attempt', cat: 'imagery', name: 'Attempt rehearsal', mins: 5, goal: 'Rehearse a heavy lift in vivid, first-person detail so the real attempt feels familiar.', how: 'Sit or lie somewhere quiet. Picture the lift from your own eyes, in real time, including how it feels.',
    steps: [['Close your eyes and take three slow breaths.', 20], ['See the platform or your gym: the bar, the plates, the light. Notice the sounds.', 40], ['Walk to the bar. Feel your hands set your grip exactly where you want it.', 40], ['Run your setup: brace, unrack or set your back, your cue word.', 40], ['Perform the lift in real time. Feel speed off the bottom and the lockout.', 50], ['Hear the down command or rack the bar. Notice the feeling of a good lift.', 30], ['Run it once more, slightly faster and more confident.', 60]]},
  {id: 'best', cat: 'imagery', name: 'Best-performance replay', mins: 4, goal: 'Recall a past lift you were proud of to bring back the feeling of competence.', how: 'Pick one specific session or attempt where things went right.',
    steps: [['Choose one lift you were proud of. Where and when was it?', 30], ['Recall the warm-up: what you saw, heard and felt.', 50], ['Replay the lift slowly. What did your body feel like?', 60], ['Name the one thing you did well that you can repeat today.', 40]]},
  {id: 'reframe', cat: 'selftalk', name: 'Reframe the doubt', mins: 3, goal: 'Turn an unhelpful thought into an instructional or motivational one.', how: 'Notice a thought that’s been getting in the way before training.',
    steps: [['Write or say the doubt word for word (“I always miss this weight”).', 40], ['Ask: is it fully true? What evidence says otherwise?', 50], ['Rewrite it as something useful (“I’ve hit 95% of this; drive the floor away”).', 50], ['Say the new line three times, out loud if you can.', 30]]},
  {id: 'cue', cat: 'selftalk', name: 'Cue words', mins: 3, goal: 'Pick one or two short cues that point attention at the right thing during a lift.', how: 'Good cues are short, positive and about action (“push the floor”, “chest up”).',
    steps: [['Pick the lift you’re training today.', 20], ['Name the one thing that most often goes wrong.', 40], ['Turn it into a 1–3 word action cue (“knees out”, “leg drive”).', 50], ['Rehearse a rep in your head, saying the cue at the right moment.', 50]]},
  {id: 'narrow', cat: 'focus', name: 'Broad to narrow', mins: 3, goal: 'Practise shifting attention from the room down to one task-relevant point.', how: 'Useful between warm-up sets or before an attempt.',
    steps: [['Look around: notice five things in the room.', 30], ['Narrow to your space: the bar, the platform, your chalk.', 30], ['Narrow to your body: feet, grip, breath.', 30], ['Narrow to one point: your cue word. Hold it for three breaths.', 40], ['Open up again, then narrow once more, faster.', 40]]},
  {id: 'reset', cat: 'focus', name: 'Missed-rep reset', mins: 2, goal: 'Let go of a bad rep quickly so it doesn’t carry into the next set.', how: 'Use it straight after a miss or an ugly rep.',
    steps: [['Breathe out fully, as long as you can.', 15], ['Name what happened in four words or fewer, without judging it.', 25], ['Pick one fix for next time.', 25], ['Physically reset: chalk, shake out, a fresh stance.', 20], ['Say your cue and move on.', 15]]},
  {id: 'box', cat: 'arousal', name: 'Box breathing reset', mins: 4, goal: 'Slow your breathing to take the edge off nerves or stress.', how: 'Breathe in through the nose. Each side of the box is about four seconds.',
    steps: [['Breathe in for 4 … hold 4 … out 4 … hold 4.', 60], ['Keep the rhythm. Let your shoulders drop on each out-breath.', 60], ['Lengthen the out-breath to 6 if it feels easy.', 60], ['Two normal breaths. Notice how you feel compared to the start.', 30]]},
  {id: 'psych', cat: 'arousal', name: 'Psych-up ramp', mins: 2, goal: 'Raise arousal when you feel flat before a heavy set.', how: 'Use when energy is low, not when you’re already anxious.',
    steps: [['Stand tall. Three sharp breaths in through the nose, out through the mouth.', 20], ['Shake out arms and legs for ten seconds.', 15], ['Picture the bar moving fast.', 25], ['Say your cue with energy. Walk to the bar.', 15]]},
  {id: 'goals', cat: 'goals', name: 'Process goals for today', mins: 3, goal: 'Turn a vague intention into two or three goals you control in this session.', how: 'Outcome goals (a number) motivate; process goals (how) are what you can act on.',
    steps: [['What would make today a good session? Write the outcome.', 40], ['List two or three things you can control that lead there (“brace before every rep”).', 60], ['Pick the one you’ll check after each set.', 30]]},
  {id: 'block', cat: 'goals', name: 'Training block review', mins: 5, goal: 'Look back at the last few weeks and set one mental focus for the next block.', how: 'Best done on a rest day.',
    steps: [['What went well in the last block?', 60], ['Where did your head get in the way?', 60], ['Pick one mental skill to practise next block.', 60], ['Decide when you’ll practise it (e.g. before every top set).', 60]]},
  {id: 'evidence', cat: 'confidence', name: 'Evidence list', mins: 4, goal: 'Build confidence from facts: the training you’ve actually done.', how: 'Confidence that rests on evidence holds up better under pressure.',
    steps: [['List three sessions or lifts from the last month that went well.', 60], ['Note one thing that’s stronger than it was three months ago.', 50], ['Write one sentence: “I’m ready because …”.', 50], ['Read it back to yourself.', 20]]},
  {id: 'power', cat: 'confidence', name: 'Confident body', mins: 2, goal: 'Use posture and breath to carry yourself like someone who expects to succeed.', how: 'A short pre-set routine, not a magic trick.',
    steps: [['Stand tall, feet planted, chest open.', 20], ['Slow breath in, long breath out.', 25], ['Picture yourself completing the set.', 40], ['Walk to the bar at a deliberate pace.', 20]]},
  {id: 'whatif', cat: 'pressure', name: 'What-if planning', mins: 5, goal: 'Plan your response to things that could go wrong on meet day, so surprises feel handled.', how: 'Pressure feels smaller when you’ve already decided what to do.',
    steps: [['List three things that could go wrong (flights run late, a miss, a bad warm-up).', 60], ['For each, write what you’ll do (“if I miss my opener, I repeat it and use my reset”).', 90], ['Pick a calm phrase for when it happens.', 30], ['Picture one scenario and your planned response.', 60]]},
  {id: 'pressure', cat: 'pressure', name: 'Pressure rehearsal', mins: 4, goal: 'Get used to performing with arousal, so meet nerves feel normal.', how: 'Pair it with a real warm-up set if you can.',
    steps: [['Picture a full crowd and your name being called.', 40], ['Notice nerves rise. Tell yourself: “this is energy, my body is getting ready”.', 40], ['Run your routine and cue, step by step.', 60], ['Finish the lift in your head and breathe out slowly.', 40]]}
];
function mdOpenEx(id){ MD.tab = 'library'; MD.ex = id; MD.step = 0; MD.reflect = false; mdStop(); if (S.view !== 'mind') setView('mind'); else mdRefresh(); }
function mdStop(){ clearInterval(MD.timer); MD.timer = null; }
function mdTick(){
  const n = $('mdLeft'); if (!n) { mdStop(); return; }
  MD.left = Math.max(0, MD.left - 1); n.textContent = MD.left + 's';
  if (MD.left <= 0) mdStop();
}
function mdPlayer(x){
  const doneN = mdRows('mental_exercise_log').filter(r => r.exercise === x.name).length;
  const back = mdBtn('← Library', 'mb-link', () => { MD.ex = null; mdStop(); mdRefresh(); });
  if (MD.reflect) {
    const R = MD.rdraft || (MD.rdraft = {helpful: null, text: ''});
    const ta = el('textarea', 'md-ta'); ta.rows = 3; ta.maxLength = 4000; ta.placeholder = 'What did you notice? (optional)'; ta.value = R.text; ta.oninput = () => { R.text = ta.value; };
    ta.setAttribute('aria-label', 'Reflection');
    const save = mdBtn('Save and finish', 'mb-cta', async () => {
      await msAdd('mental_exercise_log', {date: TODAY, exercise: x.name, category: x.cat, minutes: x.mins, helpful: R.helpful, reflection: R.text.trim() || null});
      MD.ex = null; MD.reflect = false; MD.rdraft = null; mdRefresh();
    });
    return [mbCard('md-play', back, hx('h2', 'mb-hserif', 'Nice work'), hx('p', 'mb-hint', 'You finished ' + x.name + '. A quick reflection helps it stick.'),
      mdScale('How useful was it?', R.helpful, i => { R.helpful = i; mdRefresh(); }, 5, 'Not much', 'Very'), ta, hx('div', 'md-actions', save))];
  }
  const st = x.steps[MD.step], last = MD.step === x.steps.length - 1;
  const prog = hx('div', 'md-prog', ...x.steps.map((_, i) => el('i', i < MD.step ? 'on' : i === MD.step ? 'cur' : null)));
  const left = hx('b', 'md-left', MD.timer ? MD.left + 's' : st[1] + 's'); left.id = 'mdLeft'; left.setAttribute('aria-live', 'off');
  const timer = mdBtn(MD.timer ? 'Pause' : 'Start timer', 'mb-light', () => { if (MD.timer) { mdStop(); } else { if (!MD.left || MD.left > st[1]) MD.left = st[1]; MD.timer = setInterval(mdTick, 1000); } mdRefresh(); });
  const go = i => { mdStop(); MD.step = i; MD.left = x.steps[i] ? x.steps[i][1] : 0; mdRefresh(); };
  return [mbCard('md-play', mdNeural(), back, hx('span', 'mb-tag', MD_CATS.find(c => c[0] === x.cat)[1] + ' · ' + x.mins + ' min'), hx('h2', 'mb-hserif', x.name),
      hx('p', 'mb-hint', x.goal), prog,
      hx('div', 'md-step', hx('span', 'mb-slab', 'Step ' + (MD.step + 1) + ' of ' + x.steps.length), hx('p', 'md-steptext', st[0])),
      hx('div', 'md-timer', left, timer),
      hx('div', 'md-actions', MD.step ? mdBtn('Back', 'mb-light', () => go(MD.step - 1)) : null, last ? mdBtn('Finish', 'mb-cta', () => { mdStop(); MD.reflect = true; mdRefresh(); }) : mdBtn('Next step', 'mb-cta', () => go(MD.step + 1)))),
    mbCard('mb-strip', hx('h2', 'mb-h sm', 'How to do it'), hx('p', 'mb-hint', x.how), hx('p', 'mb-hint', doneN ? 'Completed ' + doneN + ' time' + (doneN === 1 ? '' : 's') + '.' : 'Not done yet.'))];
}
function mdLibrary(){
  if (MD.ex) { const x = MD_EX.find(e => e.id === MD.ex); if (x) return mdPlayer(x); }
  const log = mdRows('mental_exercise_log'), today = new Set(log.filter(r => r.date === TODAY).map(r => r.exercise));
  const wk = log.filter(r => r.date > addDays(TODAY, -7)).length;
  const head = mbCard('mb-strip', hx('h2', 'mb-h sm', 'Mental training'), hx('p', 'mb-hint', 'Short guided exercises built on standard sport-psychology skills: imagery, self-talk, attention, arousal control, goals and confidence. They train performance skills; they aren’t a treatment for any condition.'),
    hx('p', 'mb-hint', wk ? wk + ' completed in the last 7 days.' : 'None completed this week yet.'));
  const cats = MD_CATS.map(([k, name]) => mbCard('md-cat', hx('h3', 'mb-h sm', name), ...MD_EX.filter(e => e.cat === k).map(e => {
    const n = log.filter(r => r.exercise === e.name).length, b = hx('button', 'md-exrow', hx('div', 'mb-stext', hx('b', null, e.name), hx('span', null, e.goal)),
      hx('span', 'md-exmeta', today.has(e.name) ? hx('span', 't-v', '✓ today') : null, hx('span', null, e.mins + ' min'), n ? hx('span', null, n + '×') : null));
    b.type = 'button'; b.onclick = () => mdOpenEx(e.id); b.setAttribute('aria-label', e.name + ', ' + e.mins + ' minutes' + (n ? ', done ' + n + ' times' : '')); return b; })));
  return [head, ...cats];
}

/* ---------- Module B: competition preparation ---------- */
const MD_CHECK = [['sleep', 'Sleep plan for the two nights before'], ['weigh', 'Weigh-in plan and timing'], ['kit', 'Kit packed (belt, sleeves, shoes, singlet, chalk)'], ['food', 'Food and fluids for the day'], ['attempts', 'Attempts chosen for all three lifts'], ['warm', 'Warm-up timing agreed with your handler'], ['cues', 'One cue word per lift written down'], ['viz', 'Attempt rehearsal done this week'], ['whatif', 'What-if plan for a missed attempt']];
const MD_TPL = {
  squat: {name: 'Pre-squat routine', lift: 'squat', steps: ['Chalk up and step to the rack', 'Three slow breaths, long out-breath', 'Grip and get under the bar the same way every time', 'Cue: “big air, brace”', 'Unrack, two steps back, set feet', 'Cue: “sit between the hips, drive up”']},
  bench: {name: 'Pre-bench routine', lift: 'bench', steps: ['Set the same foot position every time', 'Squeeze shoulder blades down and back', 'Grip, then one deep breath', 'Cue: “bend the bar, leg drive”', 'Lift off with your handler, settle for a breath', 'Wait for the press command, then drive']},
  deadlift: {name: 'Pre-deadlift routine', lift: 'deadlift', steps: ['Walk up, bar over mid-foot', 'Hands to the bar, take the slack out', 'Breath and brace at the top', 'Cue: “push the floor away”', 'Hips set, chest proud', 'Pull fast and finish tall']},
  meet: {name: 'Meet-day routine', lift: '', kind: 'competition', steps: ['Wake, light breakfast, check attempt cards', 'Arrive early, find your warm-up area', 'Box breathing before first warm-up', 'Warm-ups on schedule, cues only, no max-outs', 'Between flights: rest, fluids, no phone scrolling', 'Before each attempt: cue word, walk out, own it']}
};
function mdNextMeet(){ return mdRows('meets').filter(m => m.meet_date >= TODAY).sort((a, b) => a.meet_date < b.meet_date ? -1 : 1)[0] || null; }
const mdDaysTo = d => Math.round((pD(d) - pD(TODAY)) / 864e5);
function mdIcs(m){
  const rem = Array.isArray(m.reminders) ? m.reminders : [7, 1], dt = m.meet_date.replace(/-/g, '');
  const esc = s => String(s).replace(/[\\;,]/g, c => '\\' + c).replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Myo//Meet//EN', 'BEGIN:VEVENT', 'UID:' + m.id + '@myo', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), 'DTSTART;VALUE=DATE:' + dt, 'SUMMARY:' + esc(m.name),
    'DESCRIPTION:' + esc('Myo meet prep: check your checklist, attempts and routines.')].concat(...rem.map(n => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(m.name + ' in ' + n + ' day' + (n === 1 ? '' : 's') + ': open your Myo meet prep'), 'TRIGGER:-P' + n + 'D', 'END:VALARM']), ['END:VEVENT', 'END:VCALENDAR']);
  const a = el('a'); a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], {type: 'text/calendar'})); a.download = 'meet-' + m.meet_date + '.ics'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function mdMeetCard(){
  const m = mdNextMeet();
  if (!m) {
    const name = el('input', 'md-in'); name.placeholder = 'Meet name'; name.maxLength = 80; name.setAttribute('aria-label', 'Meet name');
    const date = el('input', 'md-in'); date.type = 'date'; date.min = TODAY; date.setAttribute('aria-label', 'Meet date');
    const msg = hx('p', 'mb-hint', '');
    const add = mdBtn('Add competition', 'mb-cta', async () => { if (!name.value.trim() || !date.value) { msg.textContent = 'Add a name and the meet day.'; return; } await msAdd('meets', {name: name.value.trim(), meet_date: date.value, attempts: {}, checklist: {}, reminders: [7, 1]}); mdRefresh(); });
    return mbCard('md-meet', mdNeural(), hx('h2', 'mb-hserif', 'Next competition'), hx('p', 'mb-hint', 'Add a meet to get a countdown, an attempt planner, a checklist and reminders.'), hx('div', 'md-row2', name, date), msg, hx('div', 'md-actions', add));
  }
  const n = mdDaysTo(m.meet_date), A = m.attempts || {}, C = m.checklist || {}, rem = Array.isArray(m.reminders) ? m.reminders : [7, 1];
  const save = patch => { Object.assign(m, patch); msPatch('meets', m.id, patch); };
  const lifts = ['squat', 'bench', 'deadlift'].map(l => {
    const row = (A[l] || [null, null, null]).slice(0, 3);
    return hx('div', 'md-att', hx('span', 'mb-slab', l === 'bench' ? 'Bench' : l[0].toUpperCase() + l.slice(1)), ...['Opener', 'Second', 'Third'].map((t, i) => {
      const inp = el('input', 'md-in sm'); inp.type = 'number'; inp.inputMode = 'decimal'; inp.min = 0; inp.max = 600; inp.step = 0.5; inp.placeholder = t; inp.value = row[i] ?? '';
      inp.setAttribute('aria-label', l + ' ' + t.toLowerCase() + ' attempt in kilograms');
      inp.onchange = () => { const v = parseFloat(inp.value); row[i] = isFinite(v) && v > 0 ? v : null; save({attempts: {...A, [l]: row}}); A[l] = row; };
      return inp; }));
  });
  const tot = ['squat', 'bench', 'deadlift'].map(l => (A[l] || []).filter(Boolean).slice(-1)[0] || null), total = tot.every(Boolean) ? tot.reduce((s, x) => s + +x, 0) : null;
  const doneN = MD_CHECK.filter(([k]) => C[k]).length;
  const checks = MD_CHECK.map(([k, t]) => { const lab = el('label', 'md-chk'), box = el('input'); box.type = 'checkbox'; box.checked = !!C[k];
    box.onchange = () => { const nc = {...(m.checklist || {}), [k]: box.checked}; save({checklist: nc}); mdRefresh(); }; lab.append(box, hx('span', null, t)); return lab; });
  const chips = [14, 7, 3, 1].map(d => { const b = mdBtn(d + 'd', 'md-chip', () => { const nr = rem.includes(d) ? rem.filter(x => x !== d) : rem.concat(d).sort((a, b) => b - a); save({reminders: nr}); mdRefresh(); }); b.setAttribute('aria-pressed', String(rem.includes(d))); b.setAttribute('aria-label', 'Remind ' + d + ' days before'); return b; });
  const del = mdBtn('Remove meet', 'mb-link', async () => { if (!confirm('Remove ' + m.name + '?')) return; await msRemove('meets', m.id); mdRefresh(); });
  return [mbCard('mb-hero md-hero', mdNeural(), mbRing(n <= 0 ? 100 : clamp(100 - n / 84 * 100, 4, 100), n <= 0 ? 'Today' : n + 'd', n <= 0 ? '' : 'to go', 'v', 104, 20),
      hx('div', 'mb-hcol', hx('h2', 'mb-hserif', m.name), hx('span', 'mb-hint', mdDay(m.meet_date)), mbPill(doneN + ' of ' + MD_CHECK.length + ' prep items done', doneN === MD_CHECK.length ? 'v' : 'a'), del)),
    mbCard('mb-strip', hx('h2', 'mb-h sm', 'Attempt plan (kg)'), ...lifts, hx('p', 'mb-hint', total ? 'Planned total: ' + total + ' kg.' : 'Fill in all three lifts to see your planned total. Openers you’d make on a bad day are a common rule of thumb.'),
      mdBtn('Rehearse your attempts', 'mb-light', () => mdOpenEx('attempt'))),
    mbCard('mb-strip', hx('h2', 'mb-h sm', 'Pre-competition checklist'), ...checks),
    mbCard('mb-strip', hx('h2', 'mb-h sm', 'Reminders'), hx('p', 'mb-hint', 'Myo shows a reminder at the top of Mindset on these days. Add them to your phone’s calendar to get a notification too.'), hx('div', 'md-chips', ...chips),
      mdBtn('Add to calendar (.ics)', 'mb-light', () => mdIcs(m)))];
}
function mdRoutines(){
  const list = mdRows('prep_routines').slice().sort((a, b) => a.ts < b.ts ? 1 : -1);
  if (MD.run) {
    const r = list.find(x => x.id === MD.run.id); if (!r) { MD.run = null; return mdRoutines(); }
    const steps = r.steps || [], i = MD.run.i, last = i >= steps.length - 1;
    return [mbCard('md-play', mdNeural(), mdBtn('← Routines', 'mb-link', () => { MD.run = null; mdRefresh(); }), hx('span', 'mb-tag', r.kind === 'competition' ? 'Competition' : 'Training'), hx('h2', 'mb-hserif', r.name),
      hx('div', 'md-prog', ...steps.map((_, k) => el('i', k < i ? 'on' : k === i ? 'cur' : null))),
      hx('div', 'md-step', hx('span', 'mb-slab', 'Step ' + (i + 1) + ' of ' + steps.length), hx('p', 'md-steptext', steps[i] || '')),
      hx('div', 'md-actions', i ? mdBtn('Back', 'mb-light', () => { MD.run.i--; mdRefresh(); }) : null, last ? mdBtn('Done', 'mb-cta', () => { MD.run = null; mdRefresh(); }) : mdBtn('Next', 'mb-cta', () => { MD.run.i++; mdRefresh(); })))];
  }
  if (MD.rbuild) {
    const B = MD.rbuild;
    const name = el('input', 'md-in'); name.value = B.name; name.maxLength = 80; name.placeholder = 'Routine name'; name.setAttribute('aria-label', 'Routine name'); name.oninput = () => { B.name = name.value; };
    const kind = el('select', 'md-in'); [['training', 'Training'], ['competition', 'Competition']].forEach(([v, t]) => { const o = el('option', null, t); o.value = v; kind.append(o); }); kind.value = B.kind; kind.onchange = () => { B.kind = kind.value; }; kind.setAttribute('aria-label', 'Routine type');
    const lift = el('select', 'md-in'); [['', 'Any lift'], ['squat', 'Squat'], ['bench', 'Bench press'], ['deadlift', 'Deadlift'], ['other', 'Other']].forEach(([v, t]) => { const o = el('option', null, t); o.value = v; lift.append(o); }); lift.value = B.lift || ''; lift.onchange = () => { B.lift = lift.value; }; lift.setAttribute('aria-label', 'Lift');
    const rows = B.steps.map((t, i) => { const inp = el('input', 'md-in'); inp.value = t; inp.maxLength = 200; inp.placeholder = 'Step ' + (i + 1); inp.setAttribute('aria-label', 'Step ' + (i + 1)); inp.oninput = () => { B.steps[i] = inp.value; };
      return hx('div', 'md-steprow', hx('span', 'mb-slab', String(i + 1)), inp, mdBtn('×', 'md-x', () => { B.steps.splice(i, 1); mdRefresh(); }, 'Remove step ' + (i + 1))); });
    const tpls = hx('div', 'md-chips', ...Object.entries(MD_TPL).map(([k, t]) => mdBtn(t.name.replace(' routine', ''), 'md-chip', () => { MD.rbuild = {...B, name: t.name, lift: t.lift, kind: t.kind || 'training', steps: t.steps.slice()}; mdRefresh(); })));
    const msg = hx('p', 'mb-hint', '');
    const save = mdBtn('Save routine', 'mb-cta', async () => {
      const steps = B.steps.map(s => s.trim()).filter(Boolean).slice(0, 20);
      if (!B.name.trim() || !steps.length) { msg.textContent = 'Give it a name and at least one step.'; return; }
      const row = {name: B.name.trim(), kind: B.kind, lift: B.lift || null, steps};
      if (B.id) await msPatch('prep_routines', B.id, row); else await msAdd('prep_routines', row);
      MD.rbuild = null; mdRefresh();
    });
    return [mbCard('md-build', hx('h2', 'mb-hserif', B.id ? 'Edit routine' : 'New routine'), hx('p', 'mb-hint', 'Start from a powerlifting example or write your own. Keep each step short; you’ll run them in order before a set or an attempt.'), tpls,
      name, hx('div', 'md-row2', kind, lift), ...rows, mdBtn('+ Add step', 'mb-link', () => { B.steps.push(''); mdRefresh(); }), msg,
      hx('div', 'md-actions', save, mdBtn('Cancel', 'mb-link', () => { MD.rbuild = null; mdRefresh(); })))];
  }
  const items = list.map(r => hx('div', 'md-rt', hx('div', 'mb-stext', hx('b', null, r.name), hx('span', null, (r.kind === 'competition' ? 'Competition' : 'Training') + (r.lift ? ' · ' + r.lift : '') + ' · ' + (r.steps || []).length + ' steps')),
    hx('div', 'md-rtbtns', mdBtn('Run', 'mb-light', () => { MD.run = {id: r.id, i: 0}; mdRefresh(); }), mdBtn('Edit', 'mb-link', () => { MD.rbuild = {id: r.id, name: r.name, kind: r.kind, lift: r.lift || '', steps: (r.steps || []).slice()}; mdRefresh(); }),
      mdBtn('Delete', 'mb-link', async () => { if (!confirm('Delete ' + r.name + '?')) return; await msRemove('prep_routines', r.id); mdRefresh(); }))));
  return [mbCard('mb-strip', hx('div', 'mb-chead', hx('h2', 'mb-h sm', 'Pre-performance routines'), mdBtn('+ New', 'mb-link', () => { MD.rbuild = {name: '', kind: 'training', lift: '', steps: ['', '', '']}; mdRefresh(); })),
    items.length ? hx('div', 'md-rtlist', ...items) : hx('p', 'mb-hint', 'A routine is the same short sequence before every heavy set: it gives nerves something to do. Try the pre-squat, pre-bench or pre-deadlift examples.'))];
}
function mdGoals(){
  const list = mdRows('psych_goals').slice().sort((a, b) => (a.done - b.done) || (a.ts < b.ts ? 1 : -1));
  const inp = el('input', 'md-in'); inp.placeholder = 'e.g. Use my reset after every missed rep'; inp.maxLength = 300; inp.setAttribute('aria-label', 'New mental goal');
  const add = mdBtn('Add', 'mb-light', async () => { if (!inp.value.trim()) return; await msAdd('psych_goals', {date: TODAY, goal: inp.value.trim(), done: false}); mdRefresh(); });
  inp.onkeydown = e => { if (e.key === 'Enter') add.click(); };
  return mbCard('mb-strip', hx('h2', 'mb-h sm', 'Mental goals'), ...list.slice(0, 8).map(g => { const lab = el('label', 'md-chk' + (g.done ? ' done' : '')), box = el('input'); box.type = 'checkbox'; box.checked = !!g.done;
    box.onchange = async () => { await msPatch('psych_goals', g.id, {done: box.checked}); mdRefresh(); };
    const x = mdBtn('×', 'md-x', async () => { await msRemove('psych_goals', g.id); mdRefresh(); }, 'Delete goal'); lab.append(box, hx('span', null, g.goal)); return hx('div', 'md-goal', lab, x); }),
    hx('div', 'md-row2 md-add', inp, add));
}

/* ---------- Module D: performance journal ---------- */
const MD_EMO = ['Focused', 'Confident', 'Calm', 'Excited', 'Flat', 'Anxious', 'Frustrated', 'Tired'];
function mdSessionName(d){
  const ws = workOn(d); if (ws.length) return (ws[0].name || ws[0].type || 'Workout') + (ws.length > 1 ? ' +' + (ws.length - 1) : '');
  const e = typeof effSession === 'function' ? effSession(d) : null; return e && e.T.kind !== 'rest' ? e.name : '';
}
function mdJournal(){
  const J = MD.jdraft, all = mdRows('performance_journal').slice().sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : a.ts < b.ts ? 1 : -1);
  if (J.session == null) J.session = mdSessionName(S.sel);
  const sess = el('input', 'md-in'); sess.value = J.session; sess.maxLength = 120; sess.placeholder = 'Session (e.g. Heavy squat day)'; sess.setAttribute('aria-label', 'Session'); sess.oninput = () => { J.session = sess.value; };
  const ta = (k, ph) => { const t = el('textarea', 'md-ta'); t.rows = 2; t.maxLength = k === 'notes' ? 8000 : 4000; t.placeholder = ph; t.value = J[k] || ''; t.setAttribute('aria-label', ph); t.oninput = () => { J[k] = t.value; }; return t; };
  const emo = hx('div', 'md-chips', ...MD_EMO.map(x => { const b = mdBtn(x, 'md-chip', () => { J.emotion = J.emotion === x ? null : x; mdRefresh(); }); b.setAttribute('aria-pressed', String(J.emotion === x)); return b; }));
  emo.setAttribute('role', 'group'); emo.setAttribute('aria-label', 'Main feeling during the session');
  const msg = hx('p', 'mb-hint', '');
  const save = mdBtn('Save entry', 'mb-cta', async () => {
    if (!J.session && !J.went_well && !J.improve && !J.notes && !J.confidence) { msg.textContent = 'Add at least a rating or a few words.'; return; }
    await msAdd('performance_journal', {date: S.sel, session: (J.session || '').trim() || null, pre_state: J.pre_state || null, confidence: J.confidence || null, focus: J.focus || null, motivation: J.motivation || null,
      effort: J.effort || null, emotion: J.emotion || null, satisfaction: J.satisfaction || null, went_well: (J.went_well || '').trim() || null, improve: (J.improve || '').trim() || null, notes: (J.notes || '').trim() || null});
    MD.jdraft = {}; mdRefresh();
  });
  const pick = (k, name, n, lo, hi) => mdScale(name, J[k], i => { J[k] = i; mdRefresh(); }, n, lo, hi);
  const form = mbCard('md-build', mdNeural(), hx('h2', 'mb-hserif', 'After training'), hx('p', 'mb-hint', S.sel === TODAY ? 'Reflect on today’s session while it’s fresh.' : 'Entry for ' + mdDay(S.sel) + '.'), sess,
    pick('pre_state', 'Mental state before', 5, 'Off', 'Great'), pick('confidence', 'Confidence', 5, 'Low', 'High'), pick('focus', 'Focus', 5, 'Scattered', 'Locked in'), pick('motivation', 'Motivation', 5, 'Low', 'High'),
    pick('effort', 'Perceived effort (RPE)', 10, 'Easy', 'Max'), hx('div', 'md-q', hx('div', 'md-qtop', hx('span', null, 'Main feeling')), emo), pick('satisfaction', 'Satisfaction', 5, 'Unhappy', 'Very happy'),
    ta('went_well', 'What went well'), ta('improve', 'What could improve'), ta('notes', 'Anything else (free reflection)'), msg, hx('div', 'md-actions', save));
  // trend chart: confidence, motivation, focus over 30 days
  const ds = dkWindow(30), byD = {}; all.forEach(e => { (byD[e.date] = byD[e.date] || []).push(e); });
  const series = [['confidence', MBC.v, 'Confidence'], ['motivation', MBC.a, 'Motivation'], ['focus', MBC.g, 'Focus']].map(([k, c, n]) => {
    const v = ds.map(d => { const xs = (byD[d] || []).map(e => e[k]).filter(x => x != null); return xs.length ? meanOf(xs) : null; }); return {k, c, n, v}; });
  const pts = series.reduce((s, x) => s + x.v.filter(v => v != null).length, 0);
  const W = 320, H = 110, X = i => 8 + i / (ds.length - 1) * (W - 16), Y = v => H - 10 - (v - 1) / 4 * (H - 20);
  const svg = series.map(s => { const p = s.v.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean); if (!p.length) return '';
    return (p.length > 1 ? `<path d="${p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ')}" fill="none" stroke="${s.c}" stroke-width="1.6" stroke-linejoin="round"/>` : '') + p.map(q => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.4" fill="${s.c}"/>`).join(''); }).join('');
  const chartBox = el('div', 'md-chart'); chartBox.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Confidence, motivation and focus from journal entries over the last 30 days"><g stroke="rgba(132,132,124,0.11)">${[1, 3, 5].map(v => `<line x1="0" x2="${W}" y1="${Y(v)}" y2="${Y(v)}"/>`).join('')}</g>${svg}</svg>`;
  const chart = mbCard('mb-strip', hx('h2', 'mb-h sm', 'Last 30 days'), pts ? chartBox : hx('p', 'mb-hint', 'Your confidence, motivation and focus will chart here once you’ve saved a few entries.'),
    hx('div', 'md-legend', ...series.map(s => { const i = el('i'); i.style.background = s.c; return hx('span', null, i, s.n); })));
  const entries = all.slice(0, 12).map(e => {
    const open = !!MD.open[e.id], head = hx('button', 'md-jhead', hx('div', 'mb-stext', hx('b', null, e.session || 'Training'), hx('span', null, mdDay(e.date) + (e.emotion ? ' · ' + e.emotion : '') + (e.effort ? ' · RPE ' + e.effort : ''))),
      hx('span', 'md-exmeta', e.satisfaction ? hx('span', null, '★ ' + e.satisfaction + '/5') : null, hx('span', null, open ? '▴' : '▾')));
    head.type = 'button'; head.setAttribute('aria-expanded', String(open)); head.onclick = () => { MD.open[e.id] = !open; mdRefresh(); };
    const body = open ? hx('div', 'md-jbody',
      hx('p', 'mb-hint', ['pre_state', 'confidence', 'focus', 'motivation'].filter(k => e[k] != null).map(k => ({pre_state: 'Before', confidence: 'Confidence', focus: 'Focus', motivation: 'Motivation'})[k] + ' ' + e[k] + '/5').join(' · ') || 'No ratings'),
      e.went_well ? hx('p', null, hx('b', null, 'Went well: '), e.went_well) : null, e.improve ? hx('p', null, hx('b', null, 'To improve: '), e.improve) : null, e.notes ? hx('p', null, e.notes) : null,
      mdBtn('Delete entry', 'mb-link', async () => { if (!confirm('Delete this journal entry?')) return; await msRemove('performance_journal', e.id); mdRefresh(); })) : null;
    return hx('div', 'md-jentry', head, body);
  });
  return [form, chart, mbCard('mb-strip', hx('h2', 'mb-h sm', 'Entries'), entries.length ? hx('div', 'md-jlist', ...entries) : hx('p', 'mb-hint', 'No entries yet.'))];
}

/* ---------- Module E: psychological insights ---------- */
function mdCorr(pairs){
  const n = pairs.length; if (n < 6) return null;
  const mx = meanOf(pairs.map(p => p[0])), my = meanOf(pairs.map(p => p[1]));
  let sxy = 0, sx = 0, sy = 0; pairs.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sx += (x - mx) ** 2; sy += (y - my) ** 2; });
  return sx && sy ? sxy / Math.sqrt(sx * sy) : null;
}
const mdStrength = r => Math.abs(r) >= .5 ? 'fairly consistent' : Math.abs(r) >= .3 ? 'loose' : 'no clear';
function mdInsights(){
  const C = mdRows('mental_checkins'), J = mdRows('performance_journal'), byC = {}; C.forEach(c => { if (!byC[c.date] || byC[c.date].ts < c.ts) byC[c.date] = c; });
  const days = Object.keys(byC).sort(), out = [];
  const status = d => typeof dayInfo === 'function' ? dayInfo(d) : null;
  const done = d => { const i = status(d); return i ? (i.status === 'done' || i.status === 'adapted' ? 1 : i.status === 'missed' ? 0 : null) : null; };
  // 1 mental readiness vs session quality (journal satisfaction)
  const p1 = days.map(d => { const js = J.filter(e => e.date === d && e.satisfaction != null); return js.length ? [mdScore(byC[d]), meanOf(js.map(e => e.satisfaction)), d] : null; }).filter(Boolean);
  out.push(mdCorrInsight('Mental readiness and how sessions felt', p1, 'mental readiness', 'session satisfaction', 'Readiness', 'Satisfaction'));
  // 2 confidence and competition prep
  const meets = mdRows('meets');
  if (meets.length) {
    const near = days.filter(d => meets.some(m => { const k = Math.round((pD(m.meet_date) - pD(d)) / 864e5); return k >= 0 && k <= 14; })), far = days.filter(d => !near.includes(d));
    const cN = near.map(d => byC[d].confidence), cF = far.map(d => byC[d].confidence);
    out.push(near.length >= 3 && far.length >= 3 ? {t: 'Confidence in the two weeks before a meet', x: 'Your confidence averaged ' + meanOf(cN).toFixed(1) + '/5 in the 14 days before a competition, against ' + meanOf(cF).toFixed(1) + '/5 at other times. ' + (meanOf(cN) < meanOf(cF) - .3 ? 'A dip before meets is common. The evidence list and attempt rehearsal are built for this window.' : 'It held up well going into competition.'), n: near.length + far.length,
      rows: near.map(d => [mdDay(d), 'Pre-meet', byC[d].confidence + '/5']).concat(far.slice(-8).map(d => [mdDay(d), 'Other', byC[d].confidence + '/5']))} : {t: 'Confidence in the two weeks before a meet', need: 'Needs 3 check-ins inside the 14 days before a meet and 3 outside it.'});
  } else out.push({t: 'Confidence in the two weeks before a meet', need: 'Add a competition under Prepare, then keep checking in.'});
  // 3 stress and consistency, 4 motivation and adherence
  const split = (key, hiTest, loTest, t, hiLab, loLab) => {
    const hi = days.filter(d => hiTest(byC[d][key]) && done(d) != null), lo = days.filter(d => loTest(byC[d][key]) && done(d) != null);
    if (hi.length < 3 || lo.length < 3) return {t, need: 'Needs 3 or more days at each end of the ' + key + ' scale with a planned session.'};
    const rh = meanOf(hi.map(done)) * 100, rl = meanOf(lo.map(done)) * 100;
    return {t, x: 'On ' + hiLab + ' days you completed ' + Math.round(rh) + '% of planned sessions; on ' + loLab + ' days, ' + Math.round(rl) + '%. ' + (Math.abs(rh - rl) < 15 ? 'That’s a small difference, so ' + key + ' doesn’t seem to change much whether you train.' : 'That’s a noticeable gap. It’s a pattern in your log, not proof one causes the other.'),
      n: hi.length + lo.length, rows: hi.concat(lo).sort().map(d => [mdDay(d), key + ' ' + byC[d][key] + '/5', done(d) ? 'Done' : 'Missed'])};
  };
  out.push(split('stress', v => v >= 4, v => v <= 2, 'Stress and training consistency', 'high-stress', 'low-stress'));
  out.push(split('motivation', v => v >= 4, v => v <= 2, 'Motivation and sticking to the plan', 'high-motivation', 'low-motivation'));
  // 5 focus vs perceived training quality (journal)
  const p5 = J.filter(e => e.focus != null && e.satisfaction != null).map(e => [e.focus, e.satisfaction, e.date]);
  out.push(mdCorrInsight('Focus and perceived training quality', p5, 'focus during training', 'satisfaction', 'Focus', 'Satisfaction'));
  // 6 physical and mental
  const p6 = days.map(d => BYDATE[d] && BYDATE[d].recovery != null ? [BYDATE[d].recovery, mdScore(byC[d]), d] : null).filter(Boolean);
  out.push(mdCorrInsight('Body recovery and mental readiness', p6, 'physical recovery', 'mental readiness', 'Recovery', 'Mental'));
  const ready = out.filter(o => !o.need), waiting = out.filter(o => o.need);
  // Patterns without enough data share one progress card instead of a card each.
  const NEED = 6, have = Math.min(days.length, NEED), dots = hx('span', 'md-dots', ...Array.from({length: NEED}, (_, i) => el('i', i < have ? 'on' : '')));
  dots.setAttribute('aria-hidden', 'true');
  const prog = waiting.length ? mbCard('md-ins dim md-progress', hx('h3', 'mb-h sm', ready.length ? waiting.length + ' more ' + (waiting.length === 1 ? 'pattern needs' : 'patterns need') + ' data' : 'Collecting check-ins'), dots,
    hx('p', 'mb-taketext', days.length + ' of ' + NEED + ' days checked in. Patterns start to show after ' + NEED + ' days, and some also need session ratings or a planned meet.'),
    hx('details', 'md-needs', hx('summary', null, 'What each one needs'), hx('ul', null, ...waiting.map(o => hx('li', null, hx('b', null, o.t + ': '), o.need))))) : null;
  if (prog) prog.dataset.waiting = String(waiting.length);
  const cards = out.map((o, i) => {
    if (o.need) return null;
    const open = !!MD.shown[i], b = mdBtn(open ? 'Hide the ' + o.n + ' observations' : 'See the ' + o.n + ' observations', 'mb-link', () => { MD.shown[i] = !open; mdRefresh(); });
    b.setAttribute('aria-expanded', String(open));
    const tbl = open ? hx('div', 'md-obs', ...o.rows.map(r => hx('div', 'md-obsrow', ...r.map(c => hx('span', null, c))))) : null;
    return mbCard('md-ins', hx('h3', 'mb-h sm', o.t), hx('p', 'mb-taketext', o.x), b, tbl);
  });
  return [mbCard('mb-strip', hx('h2', 'mb-h sm', 'Patterns in your check-ins and journal'),
    hx('p', 'mb-hint', 'These compare what you reported with your training. They show things that tend to happen together, not what causes what, and they get more reliable the more days you log. ' + (ready.length ? ready.length + ' of ' + out.length + ' have enough data.' : 'None have enough data yet: keep checking in daily and journaling after sessions.'))), ...cards.filter(Boolean), prog].filter(Boolean);
}
function mdCorrInsight(t, pairs, a, b, la, lb){
  const r = mdCorr(pairs.map(p => [p[0], p[1]]));
  if (r == null) return {t, need: 'Needs ' + Math.max(0, 6 - pairs.length) + ' more day' + (6 - pairs.length === 1 ? '' : 's') + ' with both ' + a + ' and ' + b + ' recorded.'};
  const w = mdStrength(r), dir = r > 0 ? 'higher' : 'lower';
  return {t, n: pairs.length, x: w === 'no clear' ? 'Across ' + pairs.length + ' days there’s no clear link between your ' + a + ' and ' + b + ' so far.'
    : 'Across ' + pairs.length + ' days there’s a ' + w + ' pattern: when your ' + a + ' was higher, your ' + b + ' tended to be ' + dir + '. That’s an association in your own data, not proof that one drives the other.',
    rows: pairs.slice().sort((x, y) => x[2] < y[2] ? 1 : -1).slice(0, 20).map(p => [mdDay(p[2]), la + ' ' + Math.round(p[0]), lb + ' ' + (Math.round(p[1] * 10) / 10)])};
}

/* ---------- the Mindset page ---------- */
function mdReminder(){
  const m = mdNextMeet(); if (!m) return null;
  const n = mdDaysTo(m.meet_date), rem = Array.isArray(m.reminders) ? m.reminders : [7, 1];
  if (!(n === 0 || rem.includes(n))) return null;
  return mbCard('md-remind', hx('span', 'mb-tag', 'Reminder'), hx('p', 'mb-taketext', n === 0 ? m.name + ' is today. Run your meet-day routine and trust your openers.' : m.name + ' is in ' + n + ' day' + (n === 1 ? '' : 's') + '. Check your prep list and attempts.'),
    mdBtn('Open meet prep', 'mb-link', () => { MD.tab = 'prep'; mdRefresh(); }));
}
function mdMind(){
  const head = mbHead('Mindset');
  const intro = hx('p', 'md-tagline', 'Train your body. Train your mind.');
  let body;
  if (MD.tab === 'prep') body = [].concat(mdMeetCard(), mdRoutines(), [mdGoals()]);
  else if (MD.tab === 'library') body = mdLibrary();
  else if (MD.tab === 'journal') body = mdJournal();
  else if (MD.tab === 'insights') body = mdInsights();
  else {
    const c = mdCheck(S.sel), quick = hx('div', 'mb-grid2',
      mbTap(mbCard('mb-small md-quick', hx('span', 'mb-slab', 'Journal'), hx('b', 'mb-sbig', mdRows('performance_journal').filter(e => e.date === S.sel).length ? 'Logged ✓' : 'Reflect'), hx('span', 'mb-ssub', 'After training')), 'Open journal', () => { MD.tab = 'journal'; mdRefresh(); }),
      mbTap(mbCard('mb-small md-quick', hx('span', 'mb-slab', 'Mental training'), hx('b', 'mb-sbig', mdRows('mental_exercise_log').filter(e => e.date === TODAY).length + ' today'), hx('span', 'mb-ssub', '14 guided drills')), 'Open mental training', () => { MD.tab = 'library'; mdRefresh(); }));
    body = [mdReminder()].concat(mdCheckinCard(), [typeof moWeek === 'function' ? moWeek() : null], c ? [mdPerfCard()] : [], [quick]);
  }
  return [head, intro, mdTabs()].concat(body.filter(Boolean));
}

/* ---------- context for Myo Coach: user-reported, kept apart from wearable data ---------- */
function mdCoachContext(){
  const from = addDays(TODAY, -30), clip = (s, n) => s ? String(s).slice(0, n) : undefined;
  const ck = mdRows('mental_checkins').filter(r => r.date >= from).sort((a, b) => a.date < b.date ? -1 : 1).slice(-30).map(r => [r.date, r.motivation, r.confidence, r.focus, r.stress, r.fatigue]);
  const jr = mdRows('performance_journal').filter(r => r.date >= from).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 6).map(r => ({date: r.date, session: clip(r.session, 50), before: r.pre_state, conf: r.confidence, focus: r.focus, motiv: r.motivation, rpe: r.effort, feeling: r.emotion, satisf: r.satisfaction, wentWell: clip(r.went_well, 120), improve: clip(r.improve, 120)}));
  const ex = mdRows('mental_exercise_log').filter(r => r.date >= from).slice(-12).map(r => [r.date, r.exercise, r.helpful]);
  const m = mdNextMeet(), S0 = mdState(TODAY);
  return {
    source: 'SELF-REPORTED by the athlete, not measured, not a clinical assessment',
    today: {mentalReadiness0to100: S0.M, physicalRecoveryMeasured: S0.P, myoSuggests: S0.s.t},
    checkinsCols: 'date,motivation,confidence,focus,stress,mentalFatigue (1-5)', checkins: ck,
    journal: jr, exercisesCols: 'date,exercise,helpful(1-5)', exercises: ex,
    nextMeet: m ? {name: clip(m.name, 50), date: m.meet_date, daysAway: mdDaysTo(m.meet_date), attemptsKg: m.attempts || {}, prepDone: MD_CHECK.filter(([k]) => (m.checklist || {})[k]).length + '/' + MD_CHECK.length} : null,
    routines: mdRows('prep_routines').slice(0, 3).map(r => ({name: clip(r.name, 50), lift: r.lift, steps: (r.steps || []).slice(0, 6).map(x => clip(x, 60))})),
    goals: mdRows('psych_goals').filter(g => !g.done).slice(0, 4).map(g => clip(g.goal, 100))
  };
}
