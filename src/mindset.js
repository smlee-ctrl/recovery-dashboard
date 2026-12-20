// Mindset and performance, plus the combined Performance Readiness view.
// Inserted inside app.js so it can use the existing recovery model, logs and navigation.
// Psychological numbers here are user-reported. They are not a diagnosis and not a treatment.

const MP_TABLES = ['mental_checkins', 'mental_exercise_completions', 'performance_journal', 'competition_routines', 'competition_reminders', 'psych_goals', 'competition_prep'];
const MP_KEY = 'myo.mindset.v1';
const MP = {
  remote: {},
  tab: 'ready',
  rec: 'overview',
  exercise: null,
  step: 0,
  rows: {
    mental_checkins: [],
    mental_exercise_completions: [],
    performance_journal: [],
    competition_routines: [],
    competition_reminders: [],
    psych_goals: [],
    competition_prep: []
  }
};

const MP_SCALES = [
  ['motivation', 'Motivation'],
  ['confidence', 'Confidence'],
  ['focus', 'Focus'],
  ['stress', 'Stress'],
  ['mental_fatigue', 'Mental fatigue']
];

const MP_LIBRARY = [
  {id: 'viz-lift', cat: 'Visualization and imagery', name: 'Successful lift imagery', min: 4, objective: 'Rehearse a clean squat, bench or deadlift before you touch the bar.', steps: ['Sit or stand tall and take two slow breaths.', 'See the bar, your stance and the first pull or descent from your own eyes.', 'Feel the brace, the bar path and a stable lockout.', 'Repeat the same lift once more, then name one cue you will use.']},
  {id: 'viz-meet', cat: 'Visualization and imagery', name: 'Meet-day walkthrough', min: 6, objective: 'Walk through the day so the platform feels familiar.', steps: ['Picture arriving, warming up and hearing your name.', 'See each opener from setup to lockout.', 'Notice nerves, then return to the next cue.', 'Finish with the lift you most want to execute well.']},
  {id: 'talk-cue', cat: 'Positive self-talk', name: 'One-cue self-talk', min: 3, objective: 'Replace scattered thoughts with one useful cue.', steps: ['Write the thought that usually shows up before a heavy set.', 'Turn it into a short cue you can say, such as brace or drive.', 'Say the cue out loud twice.', 'Use it on the next warm-up set.']},
  {id: 'talk-reset', cat: 'Positive self-talk', name: 'Miss reset', min: 3, objective: 'Reset after a miss without turning it into a story about the whole day.', steps: ['Name what happened in one factual sentence.', 'Name one thing that still went well.', 'Choose the next action: rest, cue, or the next attempt.', 'Take one breath and return to the session.']},
  {id: 'focus-narrow', cat: 'Attentional focus', name: 'Narrow the last 10 seconds', min: 3, objective: 'Put attention on the few cues that matter for the next rep.', steps: ['Look at one fixed point.', 'Name the start position.', 'Name the one cue for the lift.', 'Start the set only after those two things are clear.']},
  {id: 'focus-wide', cat: 'Attentional focus', name: 'Reset after distraction', min: 4, objective: 'Come back to the session after noise, a phone or a missed cue.', steps: ['Notice the distraction without arguing with it.', 'Feel both feet on the floor.', 'Repeat the session goal in one line.', 'Take the next planned set.']},
  {id: 'breath-down', cat: 'Breathing and arousal regulation', name: 'Downshift breathing', min: 4, objective: 'Lower arousal when you feel too wound up before a lift.', steps: ['Inhale through the nose for 4 counts.', 'Exhale for 6 counts.', 'Repeat for 8 breaths.', 'Check whether your shoulders dropped.']},
  {id: 'breath-up', cat: 'Breathing and arousal regulation', name: 'Ready-state breathing', min: 3, objective: 'Raise arousal when you feel flat before a heavy attempt.', steps: ['Stand tall and inhale for 3 counts.', 'Exhale sharply for 2 counts.', 'Repeat 6 times.', 'Take the bar while the cue is still fresh.']},
  {id: 'goal-process', cat: 'Goal setting', name: 'Process goal for today', min: 4, objective: 'Set one controllable goal for the session.', steps: ['Name the planned session.', 'Choose one process goal, such as brace before every squat.', 'Write how you will know you did it.', 'Review it after the last set.']},
  {id: 'goal-meet', cat: 'Goal setting', name: 'Competition process goals', min: 5, objective: 'Set goals you can control on meet day.', steps: ['Write the meet date if you have one.', 'Choose one goal for warm-ups.', 'Choose one goal for openers.', 'Choose one goal for how you reset between attempts.']},
  {id: 'conf-evidence', cat: 'Confidence building', name: 'Evidence list', min: 5, objective: 'Build confidence from training you have already done.', steps: ['Write three sessions that went to plan.', 'Write one hard set you finished with the planned cue.', 'Write the next weight as a task, not a verdict.', 'Read the list before the top set.']},
  {id: 'conf-routine', cat: 'Confidence building', name: 'Opener confidence', min: 4, objective: 'Treat the opener as a lift you already own.', steps: ['Name the opener.', 'Recall a recent set at or above that load.', 'Walk the setup once without the bar.', 'Commit to the same setup on the platform.']},
  {id: 'press-plan', cat: 'Managing performance pressure', name: 'Pressure plan', min: 5, objective: 'Decide in advance what you will do when pressure rises.', steps: ['Name the moment that usually feels heavy, such as a third attempt.', 'Choose a breath.', 'Choose a cue.', 'Choose where your eyes go before the start.']},
  {id: 'press-crowd', cat: 'Managing performance pressure', name: 'Crowd and clock', min: 4, objective: 'Keep the routine intact when the room gets loud or the clock is running.', steps: ['Hear the noise, then return to your breath count.', 'Ignore the clock until your setup is finished.', 'Use the same cue as training.', 'Start only when the cue is clear.']}
];

const MP_CHECKLIST = [
  ['sleep', 'Sleep plan for the night before'],
  ['food', 'Food and fluids planned'],
  ['attempts', 'Openers and attempt jumps written'],
  ['routine', 'Pre-lift routine chosen'],
  ['cue', 'One cue for each lift'],
  ['reset', 'Reset plan after a miss'],
  ['bag', 'Kit, belt and shoes packed']
];

function mpLoad(){
  try {
    const d = JSON.parse(localStorage.getItem(MP_KEY) || '{}');
    MP_TABLES.forEach(t => { if (Array.isArray(d[t])) MP.rows[t] = d[t]; });
    if (d.tab) MP.tab = d.tab;
    if (d.rec) MP.rec = d.rec;
  } catch (e) {}
}
function mpSave(){ try { localStorage.setItem(MP_KEY, JSON.stringify({...MP.rows, tab: MP.tab, rec: MP.rec})); } catch (e) {} }
mpLoad();

function mpClearDemo(){
  MP_TABLES.forEach(t => { MP.rows[t] = MP.rows[t].filter(r => !r._demo); });
  MP.draft = null; MP.msg = '';
  mpSave();
}
function mpDemoSeed(){
  if (!DEMO.on) { if (MP.rows.mental_checkins.some(r => r._demo)) mpClearDemo(); return; }
  if (MP.rows.mental_checkins.length) return;
  for (let i = 13; i >= 0; i--) {
    const date = addDays(TODAY, -i);
    MP.rows.mental_checkins.push({id: 'demo-c-' + date, date, motivation: 3 + (i % 3), confidence: 3 + ((i + 1) % 3), focus: 4 - (i % 2), stress: 2 + (i % 3), mental_fatigue: 2 + (i % 2), note: 'Sample check-in', _demo: true});
  }
  MP.rows.performance_journal.push({id: 'demo-j1', date: addDays(TODAY, -1), workout_name: 'Heavy squat', mental_before: 4, confidence: 4, focus: 4, perceived_effort: 8, emotional_response: 'Settled', satisfaction: 4, went_well: 'Brace stayed consistent.', could_improve: 'First warm-up felt rushed.', reflection: 'Sample journal entry.', _demo: true});
  MP.rows.mental_exercise_completions.push({id: 'demo-e1', exercise_id: 'viz-lift', category: 'Visualization and imagery', duration_sec: 240, reflection: 'Sample session.', completed_at: new Date().toISOString(), _demo: true});
}

async function mpSync(){
  const me = await myAccount(); if (!me) return;
  for (const t of MP_TABLES) {
    const {data, error} = await me.c.from(t).select('*').eq('user_id', me.uid);
    if (error) { MP.remote[t] = false; continue; }
    MP.remote[t] = true;
    const local = MP.rows[t].filter(r => r._local);
    for (const r of local) {
      const {_local, _demo, ...row} = r; row.user_id = me.uid;
      const {error: e} = await me.c.from(t).upsert(row);
      if (!e) data.push(row);
    }
    MP.rows[t] = data;
  }
  mpSave();
}

async function mpUpsert(table, row){
  const r = {...row, id: row.id && !row._demo ? row.id : crypto.randomUUID()};
  delete r._demo;
  r.updated_at = new Date().toISOString();
  if (DEMO.on) { flashMind('Sample data is on, so this was not saved.'); return r; }
  const i = MP.rows[table].findIndex(x => x.id === r.id || (table === 'mental_checkins' && x.date === r.date) || (table === 'competition_prep' && true));
  if (table === 'mental_checkins') {
    const j = MP.rows[table].findIndex(x => x.date === r.date);
    if (j >= 0) MP.rows[table][j] = {...MP.rows[table][j], ...r};
    else MP.rows[table].push({...r, _local: true});
  } else if (table === 'competition_prep') {
    MP.rows[table] = [{...r, _local: true}];
  } else if (i >= 0 && row.id) MP.rows[table][i] = {...MP.rows[table][i], ...r};
  else MP.rows[table].push({...r, _local: true});
  mpSave();
  const me = await myAccount();
  if (me && MP.remote[table] !== false) {
    const send = {...r, user_id: me.uid}; delete send._local; delete send._demo;
    const {error} = await me.c.from(table).upsert(send);
    if (!error) {
      MP.remote[table] = true;
      MP.rows[table] = MP.rows[table].map(x => x.id === r.id ? {...x, _local: false} : x);
      mpSave();
    } else MP.remote[table] = false;
  }
  return r;
}

async function mpRemove(table, id){
  if (DEMO.on) return;
  MP.rows[table] = MP.rows[table].filter(x => x.id !== id); mpSave();
  const me = MP.remote[table] ? await myAccount() : null;
  if (me) await me.c.from(table).delete().eq('id', id);
}

function mentalScore(c){
  if (!c) return null;
  const vals = [c.motivation, c.confidence, c.focus, 6 - c.stress, 6 - c.mental_fatigue].map(Number);
  if (vals.some(v => !v)) return null;
  return Math.round(vals.reduce((a, b) => a + b, 0) / 25 * 100);
}
function checkinOn(d){ return MP.rows.mental_checkins.find(c => c.date === d) || null; }
function physicalScore(d){
  const r = BYDATE[d];
  if (r && r.recovery != null) return Math.round(r.recovery);
  const b = typeof brainScores === 'function' ? brainScores(d) : null;
  return b && b.cog != null ? Math.round(b.cog) : null;
}
function readinessBand(v){ return v == null ? null : v >= 67 ? 'high' : 'low'; }
function readinessAdvice(phys, ment, stress){
  const p = readinessBand(phys), m = readinessBand(ment);
  if (p === 'high' && m === 'high') return 'Physical and mental readiness are both high. Follow the planned session.';
  if (p === 'high' && m === 'low') return 'The body looks ready and the mental check-in is lower. Use a short mental preparation routine before the first work set.';
  if (p === 'low' && m === 'high') return 'Motivation is high, but physical readiness is low. Motivation alone does not mean the body is ready for high-intensity training.';
  if (p === 'low' && (m === 'low' || (stress != null && stress >= 4))) return 'Physical readiness is low and stress is elevated. Prioritize recovery and a short stress-regulation routine.';
  if (p == null && m == null) return 'Add a wearable day and a mental check-in to compare physical and mental readiness.';
  if (p == null) return 'Mental readiness is recorded. Add wearable recovery before changing the training plan.';
  if (m == null) return 'Physical readiness is recorded. Complete the mental check-in so both sides of readiness are visible.';
  return 'Read both scores before you change the plan. Keep the planned session only if the body is ready.';
}

function mpEnsureDom(){
  if ($('mindPage')) return;
  const board = $('board');
  const rec = el('section', 'tile'); rec.id = 'rrShell'; rec.dataset.tile = 'rr'; rec.dataset.v = 'overview'; rec.dataset.name = 'Recovery and readiness';
  rec.innerHTML = '<div class="rr-shell" id="rrMount"></div>';
  board.prepend(rec);
  const mind = el('section', 'tile'); mind.id = 'mindTile'; mind.dataset.v = 'mindset'; mind.innerHTML = '<div class="mp-page" id="mindPage"></div>';
  const ready = el('section', 'tile'); ready.id = 'readyTile'; ready.dataset.v = 'ready'; ready.innerHTML = '<div class="mp-page" id="readyPage"></div>';
  board.append(mind, ready);
}

function flashMind(msg){ MP.msg = msg || ''; const n = $('mpMsg'); if (n) n.textContent = MP.msg; }

function scaleRow(name, value, onPick){
  const wrap = el('div', 'mp-row');
  wrap.append(el('span', 'mp-note', name));
  const g = el('div', 'mp-scale'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name);
  for (let i = 1; i <= 5; i++) {
    const b = el('button', null, String(i)); b.type = 'button'; b.setAttribute('aria-pressed', String(value === i));
    b.onclick = () => onPick(i); g.appendChild(b);
  }
  wrap.appendChild(g); return wrap;
}

function spark(values){
  const box = el('div', 'mp-bars');
  const max = Math.max(1, ...values.map(v => v || 0));
  values.forEach(v => { const i = el('i'); i.style.height = ((v || 0) / max * 100) + '%'; i.title = v == null ? 'No data' : String(v); box.appendChild(i); });
  return box;
}

function renderRecoveryShell(){
  mpEnsureDom();
  const host = $('rrMount'); if (!host) return;
  const board = $('board'); board.dataset.rec = MP.rec;
  const d = S.sel, r = BYDATE[d], check = checkinOn(d), phys = physicalScore(d), ment = mentalScore(check);
  const cns = typeof brainScores === 'function' ? brainScores(d) : null;
  host.replaceChildren();
  const hero = el('div', 'rr-hero');
  const top = el('div', 'rr-ready');
  const left = el('div');
  left.append(el('h2', null, 'Recovery and readiness'), el('p', null, 'Physical recovery, nervous-system estimates and training load for this day.'));
  const score = el('div'); score.append(el('div', 'pr-score', phys == null ? 'No score' : phys + '%'), el('div', 'mp-src', 'Physical readiness from wearable recovery when available.'));
  top.append(left, score); hero.append(top);
  const tabs = el('div', 'rr-tabs');
  [['overview', 'Overview'], ['physical', 'Physical'], ['nervous', 'Nervous system'], ['history', 'History']].forEach(([id, label]) => {
    const b = el('button', null, label); b.type = 'button'; b.setAttribute('aria-pressed', String(MP.rec === id));
    b.onclick = () => { MP.rec = id; mpSave(); renderAll(); }; tabs.appendChild(b);
  });
  hero.append(tabs); host.append(hero);

  if (MP.rec === 'overview' && typeof mountRecoveryHome === 'function') {
    const mount = el('div', 'ah-mount');
    host.append(mount);
    mountRecoveryHome(mount);
    return;
  }
  if (MP.rec === 'overview') {
    const bento = el('div', 'mp-bento');
    const card = (cls, title, value, note) => { const c = el('article', 'mp-card ' + cls); c.append(el('h3', null, title), el('div', 'pr-score', value), el('p', 'mp-src', note)); return c; };
    bento.append(
      card('mp-span3', 'Overall recovery', phys == null ? 'No data' : phys + '%', 'Wearable recovery for the selected day.'),
      card('mp-span3', 'CNS estimate', cns && cns.cog != null ? Math.round(cns.cog) + '%' : 'No data', 'Estimated from HRV, resting heart rate and sleep. Not a brain measurement.'),
      card('mp-span2', 'Sleep', r && r.asleep != null ? hm(r.asleep) : 'No data', 'Hours asleep from the wearable.'),
      card('mp-span2', 'HRV', r && r.hrv != null ? r.hrv + ' ms' : 'No data', 'Nightly heart rate variability.'),
      card('mp-span2', 'Resting heart rate', r && r.rhr != null ? r.rhr + ' bpm' : 'No data', 'Nightly resting heart rate.'),
      card('mp-span2', 'Training load', r && r.strain != null ? String(r.strain) : 'No data', 'Day strain from the wearable or logged sessions.'),
      card('mp-span2', 'Accumulated fatigue', r && r.debt != null ? String(r.debt) : 'No data', 'Sleep debt when the wearable reports it.'),
      card('mp-span2', 'Mental readiness', ment == null ? 'Check in' : ment + '%', 'User-reported. Separate from the physical score.')
    );
    host.append(bento);
    const recCard = el('article', 'mp-card');
    recCard.append(el('h3', null, 'Myo recommendation'), el('p', 'mp-copy', readinessAdvice(phys, ment, check && check.stress)));
    const go = el('button', 'mp-btn', 'Open performance readiness'); go.type = 'button'; go.onclick = () => setView('ready');
    const mind = el('button', 'mp-btn quiet', ment == null ? 'Start mental check-in' : 'Review mental check-in'); mind.type = 'button'; mind.onclick = () => { MP.tab = 'ready'; setView('mindset'); };
    const actions = el('div', 'mp-actions'); actions.append(go, mind); recCard.append(actions); host.append(recCard);
  }
  if (MP.rec === 'nervous') {
    host.append(el('p', 'mp-copy', 'Select a region on the explorer to see the training and recovery notes for that area. Scores are estimates.'));
  }
}

function renderReadyPage(){
  mpEnsureDom();
  const host = $('readyPage'); if (!host) return;
  const d = S.sel, check = checkinOn(d), phys = physicalScore(d), ment = mentalScore(check);
  host.replaceChildren();
  const hero = el('div', 'pr-hero');
  hero.append(el('h2', null, 'Performance readiness'), el('p', null, 'Physical and mental readiness stay separate. Neither score replaces the other.'));
  host.append(hero);
  const pair = el('div', 'pr-pair');
  const p = el('article', 'pr-card'); p.append(el('h3', null, 'Physical readiness'), el('div', 'pr-score', phys == null ? 'No data' : phys + '%'), el('p', 'mp-src', 'From wearable recovery, sleep, HRV and resting heart rate.'));
  const m = el('article', 'pr-card'); m.append(el('h3', null, 'Mental readiness'), el('div', 'pr-score', ment == null ? 'No check-in' : ment + '%'), el('p', 'mp-src', 'From today’s user-reported motivation, confidence, focus, stress and mental fatigue.'));
  pair.append(p, m); host.append(pair);
  const plan = el('article', 'mp-card');
  plan.append(el('h3', null, 'How this relates to training'), el('p', 'mp-copy', readinessAdvice(phys, ment, check && check.stress)));
  const row = el('div', 'mp-actions');
  const a = el('button', 'mp-btn', 'Open plan'); a.type = 'button'; a.onclick = () => setView('training');
  const b = el('button', 'mp-btn quiet', 'Mental preparation'); b.type = 'button'; b.onclick = () => { MP.tab = 'compete'; setView('mindset'); };
  row.append(a, b); plan.append(row); host.append(plan);
}

function renderMindset(){
  mpEnsureDom(); mpDemoSeed();
  const host = $('mindPage'); if (!host) return;
  host.replaceChildren();
  const hero = el('div', 'mp-hero');
  hero.append(el('h2', null, 'Mindset & Performance'), el('p', null, 'Sport psychology tools for training and competition. User-reported, and not a diagnosis or treatment.'));
  host.append(hero);
  const tabs = el('div', 'mp-modtabs');
  [['ready', 'Daily mental readiness'], ['compete', 'Competition preparation'], ['library', 'Mental training library'], ['journal', 'Performance journal'], ['insights', 'Psychological insights']].forEach(([id, label]) => {
    const b = el('button', null, label); b.type = 'button'; b.setAttribute('aria-pressed', String(MP.tab === id));
    b.onclick = () => { MP.tab = id; MP.exercise = null; mpSave(); renderMindset(); if (typeof renderDesk === 'function') renderDesk(); }; tabs.appendChild(b);
  });
  host.append(tabs);
  const msg = el('p', 'msgline'); msg.id = 'mpMsg'; msg.textContent = MP.msg || ''; host.append(msg);
  if (MP.tab === 'ready') renderCheckin(host);
  if (MP.tab === 'compete') renderCompete(host);
  if (MP.tab === 'library') renderLibrary(host);
  if (MP.tab === 'journal') renderJournal(host);
  if (MP.tab === 'insights') renderInsights(host);
}

function renderCheckin(host){
  const d = S.sel, cur = checkinOn(d) || {date: d, motivation: 0, confidence: 0, focus: 0, stress: 0, mental_fatigue: 0, note: ''};
  if (!MP.draft || MP.draft.date !== d || (!DEMO.on && MP.draft._demo)) MP.draft = {...cur, _demo: false};
  const draft = MP.draft;
  const card = el('article', 'mp-card');
  card.append(el('h3', null, 'Daily mental readiness'), el('p', 'mp-copy', 'Rate each item from 1 to 5. This takes under a minute. These ratings are user-reported and not a diagnosis.'));
  MP_SCALES.forEach(([k, label]) => card.append(scaleRow(label, draft[k], v => { draft[k] = v; renderMindset(); })));
  const note = el('textarea'); note.maxLength = 280; note.value = draft.note || ''; note.placeholder = 'Optional note';
  const field = el('label', 'mp-field', 'Note'); field.append(note); card.append(field);
  const save = el('button', 'mp-btn', 'Save check-in'); save.type = 'button';
  save.onclick = async () => {
    if (MP_SCALES.some(([k]) => !draft[k])) { flashMind('Rate all five items before saving.'); return; }
    await mpUpsert('mental_checkins', {...draft, note: note.value.trim(), date: d});
    MP.msg = DEMO.on ? 'Sample data is on, so this check-in was not saved.' : (MP.remote.mental_checkins === false ? 'Saved on this device. The new tables are not on the server yet.' : 'Check-in saved.');
    renderMindset();
  };
  card.append(save); host.append(card);
  const score = mentalScore(checkinOn(d));
  const over = el('article', 'mp-card');
  over.append(el('h3', null, 'Mental readiness overview'), el('div', 'pr-score', score == null ? 'No check-in yet' : score + '%'), el('p', 'mp-src', 'Built from the five ratings. Stress and mental fatigue count in reverse.'));
  const hist = []; for (let i = 13; i >= 0; i--) hist.push(mentalScore(checkinOn(addDays(d, -i))));
  over.append(spark(hist.map(v => v || 0)), el('p', 'mp-src', 'Last 14 days'));
  host.append(over);
}

function renderCompete(host){
  const prep = MP.rows.competition_prep[0] || {checklist: {}, attempts: {squat: '', bench: '', deadlift: ''}, competition_date: '', notes: ''};
  const card = el('article', 'mp-card');
  card.append(el('h3', null, 'Pre-competition checklist'));
  MP_CHECKLIST.forEach(([k, label]) => {
    const row = el('label', 'mp-check');
    const box = el('input'); box.type = 'checkbox'; box.checked = !!prep.checklist[k];
    box.onchange = async () => { prep.checklist[k] = box.checked; await mpUpsert('competition_prep', prep); };
    row.append(box, document.createTextNode(label)); card.append(row);
  });
  host.append(card);

  const att = el('article', 'mp-card');
  att.append(el('h3', null, 'Attempt planning and mental rehearsal'), el('p', 'mp-copy', 'Write openers for squat, bench press and deadlift, then rehearse the setup.'));
  ['squat', 'bench', 'deadlift'].forEach(lift => {
    const f = el('label', 'mp-field', lift === 'bench' ? 'Bench press opener' : lift[0].toUpperCase() + lift.slice(1) + ' opener');
    const inp = el('input'); inp.value = (prep.attempts && prep.attempts[lift]) || '';
    inp.onchange = async () => { prep.attempts = prep.attempts || {}; prep.attempts[lift] = inp.value.trim(); await mpUpsert('competition_prep', prep); };
    f.append(inp); att.append(f);
  });
  host.append(att);

  const vis = el('article', 'mp-card');
  vis.append(el('h3', null, 'Competition visualization'), el('p', 'mp-copy', 'Use the meet-day walkthrough in the library, then return here to confirm the plan.'));
  const open = el('button', 'mp-btn quiet', 'Open visualization'); open.type = 'button'; open.onclick = () => { MP.tab = 'library'; MP.exercise = 'viz-meet'; renderMindset(); };
  vis.append(open); host.append(vis);

  const anx = el('article', 'mp-card');
  anx.append(el('h3', null, 'Performance anxiety and confidence'), el('p', 'mp-copy', 'If arousal is high, use downshift breathing. If confidence is low, use the evidence list. These are performance tools, not treatment.'));
  host.append(anx);

  renderRoutines(host);
  renderReminders(host);
  renderGoals(host);
}

function renderRoutines(host){
  const card = el('article', 'mp-card');
  card.append(el('h3', null, 'Pre-performance routine builder'), el('p', 'mp-copy', 'Save a routine for training or competition. Powerlifting examples are included for squat, bench press and deadlift.'));
  const name = el('input'); name.placeholder = 'Routine name';
  const kind = el('select'); [['training', 'Training'], ['competition', 'Competition']].forEach(([v, l]) => { const o = el('option', null, l); o.value = v; kind.append(o); });
  const lift = el('select'); [['squat', 'Squat'], ['bench', 'Bench press'], ['deadlift', 'Deadlift'], ['', 'Any lift']].forEach(([v, l]) => { const o = el('option', null, l); o.value = v; lift.append(o); });
  const steps = el('textarea'); steps.placeholder = 'One step per line';
  const examples = {
    squat: 'Walk to the bar\nSet stance and breath\nUnrack and settle\nBrace, descend, drive',
    bench: 'Lie down and set eyes\nGrip and leg drive\nUnrack and settle\nLower, pause, press',
    deadlift: 'Set feet and grip\nPull slack and brace\nDrive the floor\nStand tall and lock out'
  };
  lift.onchange = () => { if (examples[lift.value] && !steps.value) steps.value = examples[lift.value]; };
  const save = el('button', 'mp-btn', 'Save routine'); save.type = 'button';
  save.onclick = async () => {
    if (!name.value.trim()) { flashMind('Name the routine first.'); return; }
    await mpUpsert('competition_routines', {name: name.value.trim(), kind: kind.value, lift: lift.value || null, steps: steps.value.split('\n').map(s => s.trim()).filter(Boolean)});
    MP.msg = DEMO.on ? 'Sample data is on, so this routine was not saved.' : 'Routine saved.';
    renderMindset();
  };
  card.append(name, kind, lift, steps, save);
  const list = el('ul', 'mp-list');
  MP.rows.competition_routines.forEach(r => {
    const li = el('li'); li.append(el('b', null, r.name), el('span', 'mp-src', (r.kind || 'training') + (r.lift ? ', ' + r.lift : '')));
    const del = el('button', 'mp-btn quiet', 'Delete'); del.type = 'button'; del.onclick = async () => { await mpRemove('competition_routines', r.id); renderMindset(); };
    li.append(del); list.append(li);
  });
  card.append(list); host.append(card);
}

function renderReminders(host){
  const card = el('article', 'mp-card');
  card.append(el('h3', null, 'Pre-competition reminders'));
  const title = el('input'); title.placeholder = 'Reminder title';
  const date = el('input'); date.type = 'date';
  const when = el('input'); when.type = 'datetime-local';
  const save = el('button', 'mp-btn', 'Save reminder'); save.type = 'button';
  save.onclick = async () => {
    if (!title.value.trim()) { flashMind('Add a reminder title.'); return; }
    await mpUpsert('competition_reminders', {title: title.value.trim(), competition_date: date.value || null, remind_at: when.value ? new Date(when.value).toISOString() : null, done: false});
    if (when.value && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    renderMindset();
  };
  card.append(title, date, when, save);
  const list = el('ul', 'mp-list');
  MP.rows.competition_reminders.forEach(r => {
    const li = el('li'); li.append(el('b', null, r.title), el('span', 'mp-src', r.competition_date || 'No date'));
    const done = el('button', 'mp-btn quiet', r.done ? 'Done' : 'Mark done'); done.type = 'button';
    done.onclick = async () => { await mpUpsert('competition_reminders', {...r, done: !r.done}); renderMindset(); };
    const del = el('button', 'mp-btn quiet', 'Delete'); del.type = 'button'; del.onclick = async () => { await mpRemove('competition_reminders', r.id); renderMindset(); };
    li.append(done, del); list.append(li);
  });
  card.append(list); host.append(card);
}

function renderGoals(host){
  const card = el('article', 'mp-card');
  card.append(el('h3', null, 'Psychological goals'));
  const title = el('input'); title.placeholder = 'Goal, such as use the same squat cue on every top set';
  const save = el('button', 'mp-btn', 'Add goal'); save.type = 'button';
  save.onclick = async () => { if (!title.value.trim()) return; await mpUpsert('psych_goals', {title: title.value.trim(), status: 'active'}); renderMindset(); };
  card.append(title, save);
  MP.rows.psych_goals.forEach(g => {
    const row = el('div', 'mp-item'); row.append(el('b', null, g.title));
    const done = el('button', 'mp-btn quiet', g.status === 'done' ? 'Reopen' : 'Mark done'); done.type = 'button';
    done.onclick = async () => { await mpUpsert('psych_goals', {...g, status: g.status === 'done' ? 'active' : 'done'}); renderMindset(); };
    row.append(done); card.append(row);
  });
  host.append(card);
}

function renderLibrary(host){
  if (MP.exercise) {
    const ex = MP_LIBRARY.find(x => x.id === MP.exercise); if (!ex) { MP.exercise = null; return renderLibrary(host); }
    const card = el('article', 'mp-card');
    card.append(el('h3', null, ex.name), el('p', 'mp-src', ex.cat + ', ' + ex.min + ' min'), el('p', 'mp-copy', ex.objective));
    const steps = el('ol', 'mp-steps');
    ex.steps.forEach((s, i) => { const li = el('li', null, s); if (i === MP.step) li.style.borderColor = 'var(--ok)'; steps.append(li); });
    card.append(steps);
    const next = el('button', 'mp-btn', MP.step < ex.steps.length - 1 ? 'Next step' : 'Finish exercise'); next.type = 'button';
    next.onclick = async () => {
      if (MP.step < ex.steps.length - 1) { MP.step++; renderMindset(); return; }
      const reflection = prompt('Optional reflection') || '';
      await mpUpsert('mental_exercise_completions', {exercise_id: ex.id, category: ex.cat, duration_sec: ex.min * 60, reflection, completed_at: new Date().toISOString()});
      MP.exercise = null; MP.step = 0;
      MP.msg = DEMO.on ? 'Sample data is on, so this exercise was not saved.' : 'Exercise saved.';
      renderMindset();
    };
    const back = el('button', 'mp-btn quiet', 'Back to library'); back.type = 'button'; back.onclick = () => { MP.exercise = null; MP.step = 0; renderMindset(); };
    const actions = el('div', 'mp-actions'); actions.append(next, back); card.append(actions); host.append(card);
    return;
  }
  const cats = [...new Set(MP_LIBRARY.map(x => x.cat))];
  cats.forEach(cat => {
    const card = el('article', 'mp-card'); card.append(el('h3', null, cat));
    MP_LIBRARY.filter(x => x.cat === cat).forEach(ex => {
      const item = el('div', 'mp-item');
      item.append(el('b', null, ex.name), el('span', 'mp-src', ex.min + ' min'), el('p', 'mp-copy', ex.objective));
      const go = el('button', 'mp-btn quiet', 'Start'); go.type = 'button'; go.onclick = () => { MP.exercise = ex.id; MP.step = 0; renderMindset(); };
      item.append(go); card.append(item);
    });
    host.append(card);
  });
  const done = el('article', 'mp-card');
  done.append(el('h3', null, 'Completion history'));
  if (!MP.rows.mental_exercise_completions.length) done.append(el('p', 'mp-src', 'No exercises completed yet.'));
  MP.rows.mental_exercise_completions.slice().reverse().slice(0, 8).forEach(r => {
    const ex = MP_LIBRARY.find(x => x.id === r.exercise_id);
    done.append(el('p', 'mp-copy', (ex ? ex.name : r.exercise_id) + (r.reflection ? '. ' + r.reflection : '')));
  });
  host.append(done);
}

function renderJournal(host){
  const d = S.sel, workouts = workOn(d);
  const card = el('article', 'mp-card');
  card.append(el('h3', null, 'Performance journal'), el('p', 'mp-copy', 'A short reflection after training. Link it to a session from this day when one is logged.'));
  const draft = {date: d, workout_id: workouts[0] && workouts[0].id || '', workout_name: workouts[0] && (workouts[0].name || 'Session') || '', mental_before: 0, confidence: 0, focus: 0, perceived_effort: 0, emotional_response: '', satisfaction: 0, went_well: '', could_improve: '', reflection: ''};
  const sel = el('select');
  const none = el('option', null, 'No linked session'); none.value = ''; sel.append(none);
  workouts.forEach(w => { const o = el('option', null, w.name || 'Session'); o.value = w.id || w.name || 'session'; sel.append(o); });
  sel.onchange = () => { const w = workouts.find(x => (x.id || x.name) === sel.value); draft.workout_id = w ? (w.id || '') : ''; draft.workout_name = w ? (w.name || 'Session') : ''; };
  card.append(sel);
  [['mental_before', 'Mental state before training'], ['confidence', 'Confidence'], ['focus', 'Focus'], ['satisfaction', 'Training satisfaction']].forEach(([k, label]) => {
    card.append(scaleRow(label, draft[k], v => { draft[k] = v; }));
  });
  const effort = el('input'); effort.type = 'number'; effort.min = 1; effort.max = 10; effort.placeholder = 'Perceived effort 1 to 10';
  const emo = el('input'); emo.placeholder = 'Emotional response';
  const well = el('textarea'); well.placeholder = 'What went well';
  const improve = el('textarea'); improve.placeholder = 'What could improve';
  const refl = el('textarea'); refl.placeholder = 'Free-form reflection';
  card.append(effort, emo, well, improve, refl);
  const save = el('button', 'mp-btn', 'Save journal entry'); save.type = 'button';
  save.onclick = async () => {
    draft.perceived_effort = Number(effort.value) || null;
    draft.emotional_response = emo.value.trim(); draft.went_well = well.value.trim(); draft.could_improve = improve.value.trim(); draft.reflection = refl.value.trim();
    await mpUpsert('performance_journal', draft);
    MP.msg = DEMO.on ? 'Sample data is on, so this journal entry was not saved.' : 'Journal entry saved.';
    renderMindset();
  };
  card.append(save); host.append(card);
  const hist = el('article', 'mp-card');
  hist.append(el('h3', null, 'Confidence, motivation and focus'));
  const days = []; for (let i = 13; i >= 0; i--) days.push(addDays(d, -i));
  hist.append(el('p', 'mp-src', 'Confidence from journal or check-in'), spark(days.map(day => { const j = MP.rows.performance_journal.find(x => x.date === day); const c = checkinOn(day); return (j && j.confidence) || (c && c.confidence) || 0; })));
  hist.append(el('p', 'mp-src', 'Motivation from check-in'), spark(days.map(day => (checkinOn(day) || {}).motivation || 0)));
  hist.append(el('p', 'mp-src', 'Focus from journal or check-in'), spark(days.map(day => { const j = MP.rows.performance_journal.find(x => x.date === day); const c = checkinOn(day); return (j && j.focus) || (c && c.focus) || 0; })));
  MP.rows.performance_journal.slice().reverse().slice(0, 6).forEach(j => {
    const row = el('div', 'mp-item');
    row.append(el('b', null, j.date + (j.workout_name ? ', ' + j.workout_name : '')), el('p', 'mp-copy', j.reflection || j.went_well || 'Journal entry'));
    const del = el('button', 'mp-btn quiet', 'Delete'); del.type = 'button'; del.onclick = async () => { await mpRemove('performance_journal', j.id); renderMindset(); };
    row.append(del); hist.append(row);
  });
  host.append(hist);
}

function pairDays(){
  return MP.rows.mental_checkins.map(c => {
    const r = BYDATE[c.date], j = MP.rows.performance_journal.find(x => x.date === c.date);
    const trained = workOn(c.date).length > 0;
    return {c, r, j, trained, mental: mentalScore(c)};
  }).filter(x => x.mental != null);
}

function renderInsights(host){
  const rows = pairDays();
  const card = el('article', 'mp-card');
  card.append(el('h3', null, 'Psychological insights'), el('p', 'mp-copy', 'These notes describe patterns in your own logs. They do not show cause, and they are not a diagnosis.'));
  if (rows.length < 3) { card.append(el('p', 'mp-src', 'Save at least three check-ins to see patterns.')); host.append(card); return; }
  const insight = (title, text, obs) => {
    const box = el('div', 'mp-item'); box.append(el('b', null, title), el('p', 'mp-copy', text));
    const det = el('details'); det.append(el('summary', null, 'Show the observations'));
    obs.forEach(o => det.append(el('p', 'mp-src', o))); box.append(det); card.append(box);
  };
  const highM = rows.filter(x => x.mental >= 67), lowM = rows.filter(x => x.mental < 67);
  const avgRec = list => { const v = list.map(x => x.r && x.r.recovery).filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  insight('Mental readiness and training days', 'On days with a higher mental readiness score, wearable recovery ' + (avgRec(highM) != null && avgRec(lowM) != null ? 'averaged ' + avgRec(highM) + '% versus ' + avgRec(lowM) + '% on lower mental-readiness days.' : 'did not have enough paired days to compare.'), rows.slice(-6).map(x => x.c.date + ': mental ' + x.mental + '%, recovery ' + (x.r && x.r.recovery != null ? x.r.recovery + '%' : 'no wearable day')));
  const confPrep = MP.rows.competition_routines.length;
  insight('Confidence and competition prep', confPrep ? 'You have saved ' + confPrep + ' pre-performance routine' + (confPrep === 1 ? '' : 's') + '. Confidence ratings can be read next to those routines; this does not prove the routine changed confidence.' : 'No competition routines are saved yet, so confidence and prep cannot be compared.', MP.rows.mental_checkins.slice(-5).map(c => c.date + ': confidence ' + c.confidence));
  const stressHigh = rows.filter(x => x.c.stress >= 4), stressLow = rows.filter(x => x.c.stress <= 2);
  const trainRate = list => list.length ? Math.round(100 * list.filter(x => x.trained).length / list.length) : null;
  insight('Stress and consistency', 'Logged training appeared on ' + (trainRate(stressLow) == null ? 'too few' : trainRate(stressLow) + '% of') + ' lower-stress check-in days and ' + (trainRate(stressHigh) == null ? 'too few' : trainRate(stressHigh) + '% of') + ' higher-stress days. This is a co-occurrence, not a cause.', rows.slice(-6).map(x => x.c.date + ': stress ' + x.c.stress + (x.trained ? ', trained' : ', no logged session')));
  insight('Motivation and adherence', 'Motivation ratings can be read next to whether a session was logged that day.', rows.slice(-6).map(x => x.c.date + ': motivation ' + x.c.motivation + (x.trained ? ', session logged' : ', no session logged')));
  insight('Focus and perceived training quality', 'Journal satisfaction can be read next to focus ratings from the same day.', MP.rows.performance_journal.slice(-5).map(j => j.date + ': focus ' + (j.focus || 'none') + ', satisfaction ' + (j.satisfaction || 'none')));
  host.append(card);
}

function mindsetForCoach(){
  const d = S.sel, c = checkinOn(d);
  return {
    source: 'user-reported',
    disclaimer: 'Psychological data is user-reported. It is not a diagnosis.',
    todayCheckin: c ? {motivation: c.motivation, confidence: c.confidence, focus: c.focus, stress: c.stress, mentalFatigue: c.mental_fatigue, mentalReadiness: mentalScore(c)} : null,
    recentCheckins: MP.rows.mental_checkins.slice(-30).map(x => ({date: x.date, motivation: x.motivation, confidence: x.confidence, focus: x.focus, stress: x.stress, mentalFatigue: x.mental_fatigue, mentalReadiness: mentalScore(x)})),
    journal: MP.rows.performance_journal.slice(-12),
    exercises: MP.rows.mental_exercise_completions.slice(-12).map(x => ({exercise: x.exercise_id, category: x.category, at: x.completed_at})),
    routines: MP.rows.competition_routines,
    reminders: MP.rows.competition_reminders,
    goals: MP.rows.psych_goals,
    competition: MP.rows.competition_prep[0] || null,
    physicalReadiness: physicalScore(d),
    mentalReadiness: mentalScore(c)
  };
}

function renderMindsetAll(){
  mpEnsureDom(); mpDemoSeed();
  if (S.view === 'overview' || !S.view) renderRecoveryShell();
  if (S.view === 'mindset') renderMindset();
  if (S.view === 'ready') renderReadyPage();
  if (S.view === 'overview' && MP.rec === 'history') {
    const trends = $('trends'); if (trends) trends.dataset.v = 'overview';
  } else if ($('trends')) $('trends').dataset.v = 'trends';
}

VIEWS.mindset = ['Mindset & Performance', ''];
VIEWS.ready = ['Performance readiness', ''];
VIEW_BACK.ready = 'overview';
VIEW_IDS.push('mindset');

const _setViewMind = setView;
setView = function(v, detail){
  if (v === 'cns') { MP.rec = 'nervous'; v = 'overview'; }
  if (v === 'trends' && MP.rec === 'history') v = 'overview';
  _setViewMind(v, detail);
  if (v === 'mindset' || v === 'ready' || v === 'overview') renderMindsetAll();
};

const _renderAllMind = renderAll;
renderAll = function(){ mpDemoSeed(); _renderAllMind(); renderMindsetAll(); };

const _coachContextMind = coachContext;
coachContext = function(){
  const ctx = _coachContextMind();
  ctx.mindset = mindsetForCoach();
  ctx.dataKinds = {wearable: 'HRV, resting heart rate, sleep, strain', estimate: 'CNS and muscle readiness', userReported: 'mental check-ins, journal, competition prep'};
  return ctx;
};
const _coachDataMind = coachData;
coachData = function(){
  const data = _coachDataMind();
  data.mindset = mindsetForCoach();
  data.sleepHistory = (data.recovery || []).map(r => ({date: r.date, hoursAsleep: r.hoursAsleep, sleepPerformance: r.sleepPerformance}));
  return data;
};

COACH_STARTS.push(
  ['mind1', 'I feel unmotivated even though recovery looks good'],
  ['mind2', 'Help me prepare mentally for competition'],
  ['mind3', 'My confidence drops before heavy squats'],
  ['mind4', 'Give me a pre-bench routine'],
  ['mind5', 'Show my mental readiness trend over 30 days']
);

if (typeof msSync === 'function') {
  const _msSync = msSync;
  msSync = async function(){ await _msSync(); await mpSync(); };
}

function dashModel(){
  const d = S.sel, r = BYDATE[d] || null, check = checkinOn(d), ment = mentalScore(check);
  const cns = typeof brainScores === 'function' ? brainScores(d) : null;
  const rec = r && r.recovery != null ? Math.round(r.recovery) : null;
  const trend = [];
  for (let i = 13; i >= 0; i--) { const day = addDays(d, -i), row = BYDATE[day]; trend.push({label: fmtShort(day), v: row && row.recovery != null ? row.recovery : null}); }
  const status = rec == null ? 'No score yet' : rec >= 67 ? 'Ready to train' : rec >= 34 ? 'Train with care' : 'Recovery first';
  const interpretation = rec == null
    ? 'Import WHOOP or Apple Health to see today’s readiness. Nothing here is filled in without your data.'
    : rec >= 67 ? 'Recovery is high enough for the planned session if the body feels ready.'
    : rec >= 34 ? 'Recovery is moderate. Keep the session, and leave a little in reserve.'
    : 'Recovery is low. An easier day is the clearer choice.';
  const influence = r
    ? [r.hrv != null ? 'HRV ' + r.hrv + ' ms' : null, r.rhr != null ? 'resting heart rate ' + r.rhr + ' bpm' : null, r.asleep != null ? hm(r.asleep) + ' asleep' : null].filter(Boolean).join(', ') || 'Wearable readings are incomplete for this day.'
    : 'No wearable day is loaded, so Myo is not estimating a cause.';
  return {
    recovery: rec,
    status,
    interpretation,
    actionLabel: rec != null && rec < 34 ? 'Open recovery plan' : 'Start session plan',
    onAction: () => setView(rec != null && rec < 34 ? 'ready' : 'training'),
    metrics: [
      {title: 'Recovery', value: rec, unit: rec == null ? '' : '%', status: rec == null ? 'No data' : status, detail: 'Measured recovery from the wearable when a day is loaded.'},
      {title: 'Sleep', value: r && r.asleep != null ? hm(r.asleep) : null, status: r && r.sleepPerf != null ? 'Sleep performance ' + r.sleepPerf + '%' : 'No sleep recorded', detail: 'Hours asleep from the wearable.'},
      {title: 'HRV', value: r && r.hrv != null ? r.hrv : null, unit: r && r.hrv != null ? 'ms' : '', status: r && r.hrv30 != null ? '30-day average ' + Math.round(r.hrv30) + ' ms' : 'No HRV', detail: 'Nightly heart rate variability.'},
      {title: 'Resting heart rate', value: r && r.rhr != null ? r.rhr : null, unit: r && r.rhr != null ? 'bpm' : '', status: r && r.rhr30 != null ? 'Usual ' + Math.round(r.rhr30) + ' bpm' : 'No resting heart rate', detail: 'Nightly resting heart rate.'}
    ],
    influence,
    influenceSource: 'Measured wearable readings. Nervous system scores are estimates.',
    checkin: check,
    onCheckin: async draft => {
      if (['motivation', 'confidence', 'focus', 'stress', 'mental_fatigue'].some(k => !draft[k])) return 'Rate all five items before saving.';
      await mpUpsert('mental_checkins', {...draft, date: d, note: check && check.note || ''});
      return DEMO.on ? 'Sample data is on, so this check-in was not saved.' : 'Check-in saved.';
    },
    trend,
    cnsDetail: cns && cns.cog != null ? 'CNS estimate ' + Math.round(cns.cog) + '%. This is estimated from HRV, resting heart rate and sleep, not a brain measurement.' : 'No nervous system estimate for this day.',
    cnsMetrics: {
      estimate: cns && cns.cog != null ? cns.cog : null,
      recovery: rec,
      sleep: r && r.asleep != null ? hm(r.asleep) : null,
      hrv: r && r.hrv != null ? r.hrv : null,
      rhr: r && r.rhr != null ? r.rhr : null
    },
    nextDetail: readinessAdvice(rec, ment, check && check.stress),
    mental: ment
  };
}
async function mountRecoveryHome(host){
  if (!host) return;
  try {
    const mod = await (window.MyoDashboardImport ? window.MyoDashboardImport() : Promise.resolve(window.MyoDashboard));
    const api = mod && (mod.mountDashboard ? mod : window.MyoDashboard);
    if (api && api.mountDashboard) api.mountDashboard(host, dashModel());
  } catch (e) { host.textContent = 'The dashboard could not load. Reload the page.'; }
}

mpSync().catch(() => {});
