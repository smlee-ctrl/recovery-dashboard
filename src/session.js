// ═══════════ Session mode and the rest of PRD section 6 (nervous system, mind and body) ═══════════
// Inserted by build.sh inside app.js's closure (at the @@SESSION@@ marker), so it shares $, el, S, TODAY, workOn and the rest.
//   6.1 bar speed check, 6.2 arousal dial, 6.3 missed-lift reset, 6.4 tap test, 6.5 heavy-day budget
//   6.6 pre-lift routine + visualisation, 6.7 meet mode, 6.8 confidence log + burnout watch, 5.3 "Try:" feedback
// Every number here is a trend or a proxy, never a diagnosis; free text about mood is never collected.

/* ---------- storage: these tables in Supabase when signed in (supabase/migrations/20261208000000_session_mode.sql),
   on this device otherwise. Rows made on the device are sent up the next time a signed-in session can reach the table. ---------- */
const MS_TABLES = ['bar_speed_checks', 'arousal_ratings', 'missed_lifts', 'confidence_entries', 'meets', 'meet_checkins', 'tap_tests', 'cause_feedback', 'mental_checkins', 'mental_exercise_log', 'performance_journal', 'prep_routines', 'psych_goals'];
const MS_KEY = 'myo.session.v1';
const MS = {rows: {}, remote: {}, routine: null};
MS_TABLES.forEach(t => { MS.rows[t] = []; });
(function msLoad(){
  try { const d = JSON.parse(localStorage.getItem(MS_KEY) || '{}'); MS_TABLES.forEach(t => { if (Array.isArray(d[t])) MS.rows[t] = d[t]; }); MS.routine = d.routine || null; } catch (e) {}
})();
function msSave(){ try { localStorage.setItem(MS_KEY, JSON.stringify({...MS.rows, routine: MS.routine})); } catch (e) {} }
const msKey = r => r.id || (r.date + '|' + r.kind);
const msOrder = t => t === 'cause_feedback' ? ['date', 'kind'] : 'id';   // each table's key, for paging
async function msSync(){
  const me = await myAccount(); if (!me) return;
  for (const t of MS_TABLES) {
    const {data, error} = await allRows(() => me.c.from(t).select('*').eq('user_id', me.uid), msOrder(t));   // allRows: src/app.js
    if (error) { MS.remote[t] = false; continue; }   // table not created yet (or the project is paused): stay on the device
    MS.remote[t] = true;
    const local = MS.rows[t].filter(r => r._local);
    for (const r of local) {
      const {_local, ...row} = r; row.user_id = me.uid;
      const {error: e} = t === 'cause_feedback' ? await me.c.from(t).upsert(row) : await me.c.from(t).insert(row);
      if (!e) data.push(row);
    }
    MS.rows[t] = data;
  }
  msSave(); renderSession();
}
async function msAdd(t, row){
  const r = {...row}; if (t !== 'cause_feedback') r.id = r.id || crypto.randomUUID();
  r.ts = r.ts || new Date().toISOString();
  r._local = true;
  if (t === 'cause_feedback') MS.rows[t] = MS.rows[t].filter(x => msKey(x) !== msKey(r));
  MS.rows[t].push(r); msSave();
  const me = MS.remote[t] ? await myAccount() : null;
  if (me) {
    const {_local, ...send} = r; send.user_id = me.uid;
    const {error} = t === 'cause_feedback' ? await me.c.from(t).upsert(send) : await me.c.from(t).insert(send);
    if (!error) { delete r._local; msSave(); }
  }
  return r;
}
async function msPatch(t, id, patch){
  const r = MS.rows[t].find(x => x.id === id); if (!r) return; Object.assign(r, patch); msSave();
  const me = MS.remote[t] && !r._local ? await myAccount() : null;
  if (me) await me.c.from(t).update(patch).eq('id', id);
}
async function msRemove(t, id){
  const gone = MS.rows[t].find(x => x.id === id);
  MS.rows[t] = MS.rows[t].filter(x => x.id !== id); msSave();
  const me = MS.remote[t] ? await myAccount() : null;
  if (me) { const {error} = await me.c.from(t).delete().eq('id', id); if (!error && gone && gone.video_path) dropFiles([gone.video_path]); }
}
const rowsOn = (t, d) => MS.rows[t].filter(r => r.date === d);
const lastN = (t, days, from = S.sel) => MS.rows[t].filter(r => r.date <= from && r.date > addDays(from, -days));

/* ---------- small UI helpers ---------- */
const sBtn = (label, cls, on) => { const b = el('button', cls || 'pill', label); b.type = 'button'; if (on) b.onclick = on; return b; };
const sField = (label, input) => { const l = el('label', 'field'); l.append(document.createTextNode(label), input); return l; };
const sInput = (type, attrs = {}) => { const i = document.createElement('input'); i.type = type; Object.entries(attrs).forEach(([k, v]) => i.setAttribute(k, v)); return i; };
const LIFTS = [['squat', 'Squat'], ['bench', 'Bench press'], ['deadlift', 'Deadlift'], ['ohp', 'Overhead press'], ['other', 'Other']];
const liftSelect = (val) => { const s = document.createElement('select'); LIFTS.forEach(([k, n]) => { const o = el('option', null, n); o.value = k; s.appendChild(o); }); s.value = val || 'squat'; return s; };
const liftName = k => (LIFTS.find(l => l[0] === k) || [k, EXNAME[k] || k])[1];
const pctTxt = x => Math.round(Math.abs(x) * 100) + '%';
const kgRound = (x, step = 2.5) => Math.round(x / step) * step;
// haptics only after a real tap on the page (browsers block it otherwise), and never as the only signal
const buzz = p => { try { if (navigator.vibrate && !REDUCED() && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) {} };
const REDUCED = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = () => matchMedia('(pointer: coarse)').matches;

/* ═════ 6.1 Bar speed check ═════ */
const BS = {lift: 'squat', load: '', method: 'video', file: null, url: null, scale: null, plateCm: 45, reps: [], pending: null, note: ''};
const BS_CALL = {
  green: ['Green light', 'Your bar speed is where it usually is. Go for the top set as planned.'],
  hold: ['Hold the top set', 'A bit slower than usual. Work up, but stop at your planned top single or double.'],
  swap: ['Swap for volume', 'Clearly slower than usual. Swap the heavy top set for back-off volume today.']
};
// Baseline: checks of the same lift within 5% of this load over the last 30 days. Five are needed before a call is shown.
function bsBaseline(lift, load, date = S.sel, excludeId){
  return MS.rows.bar_speed_checks.filter(r => r.id !== excludeId && r.lift === lift && r.date <= date && r.date > addDays(date, -30) && Math.abs(r.load_kg - load) <= Math.max(2.5, load * .05) && (r.confidence == null || r.confidence >= .6));
}
function bsCall(v, base){ const d = (v - base) / base; return d >= -.05 ? 'green' : d >= -.12 ? 'hold' : 'swap'; }
function bsResult(r){
  const base = bsBaseline(r.lift, r.load_kg, r.date, r.id);
  if (base.length < 5) return {building: base.length};
  const mean = base.reduce((a, b) => a + Number(b.mean_velocity), 0) / base.length, d = (r.mean_velocity - mean) / mean;
  return {mean, d, call: bsCall(r.mean_velocity, mean)};
}
const bsToday = (d = S.sel) => rowsOn('bar_speed_checks', d).filter(r => r.confidence == null || r.confidence >= .6).sort((a, b) => a.ts < b.ts ? 1 : -1)[0] || null;
// Velocity from the taps: bar-end height at the bottom and at lockout of each rep, scaled by the plate (default 45 cm).
function bsMeasure(){
  const s = BS.scale; if (!s) return {err: 'Mark the plate first so Myo knows the scale.'};
  const reps = BS.reps.filter(r => r.top); if (!reps.length) return {err: 'Mark the bottom and the lockout of at least one rep.'};
  const mPerPx = (BS.plateCm / 100) / s, out = reps.map(r => { const rom = Math.abs(r.bottom.y - r.top.y) * mPerPx, t = r.top.t - r.bottom.t; return {rom, t, v: t > 0 ? rom / t : 0}; });
  const tips = [];
  if (out.some(r => r.t < .15)) tips.push('A rep took under 0.15 s between your marks. Step frame by frame and mark the exact bottom and lockout.');
  if (out.some(r => r.rom < .12 || r.rom > 1.1)) tips.push('The bar travel came out at ' + out.map(r => Math.round(r.rom * 100) + ' cm').join(', ') + '. Check that the plate marks are the top and bottom edge of one plate.');
  if (out.some(r => r.v > 2.2 || r.v < .08)) tips.push('A rep speed fell outside what a barbell lift can do. Re-mark that rep.');
  const roms = out.map(r => r.rom), m = roms.reduce((a, b) => a + b, 0) / roms.length, cv = roms.length > 1 ? Math.sqrt(roms.reduce((a, b) => a + (b - m) ** 2, 0) / roms.length) / m : 0;
  if (cv > .25) tips.push('Bar travel varies a lot between reps. Film side-on with the whole bar path in view.');
  const confidence = Math.max(0, 1 - tips.length * .45 - Math.max(0, cv - .1));   // any one problem drops it under .6: no number shown
  return {reps: out, mean: out.reduce((a, b) => a + b.v, 0) / out.length, confidence, tips};
}
function bsVideo(file){
  if (BS.url) URL.revokeObjectURL(BS.url);
  BS.file = file || null; BS.url = file ? URL.createObjectURL(file) : null; BS.scale = null; BS.reps = []; BS.pending = file ? 'plateTop' : null; BS.note = '';
  renderBarSpeed();
}
function bsPrompt(){
  const p = BS.pending, n = BS.reps.length + (p === 'top' ? 0 : 1);
  return p === 'plateTop' ? 'Pause on a clear frame and tap the top edge of a plate.'
    : p === 'plateBottom' ? 'Now tap the bottom edge of the same plate.'
    : p === 'bottom' ? 'Pause at the bottom of rep ' + n + ' and tap the end of the bar.'
    : p === 'top' ? 'Pause at the lockout of rep ' + BS.reps.length + ' and tap the end of the bar.'
    : 'Marked ' + BS.reps.filter(r => r.top).length + (BS.reps.filter(r => r.top).length === 1 ? ' rep.' : ' reps.') + ' Mark another rep, or save the check.';
}
function renderBarSpeed(){
  const box = $('bsBody'); if (!box) return; box.replaceChildren();
  const top = el('div', 'sx-row');
  const lift = liftSelect(BS.lift); lift.onchange = () => { BS.lift = lift.value; renderBarSpeed(); };
  const load = sInput('number', {inputmode: 'decimal', min: '1', max: '500', step: '0.5', placeholder: 'e.g. 100'}); load.value = BS.load; load.oninput = () => { BS.load = load.value; };
  top.append(sField('Lift', lift), sField('Warm-up load (kg)', load));
  const mode = el('div', 'seg sx-seg'); mode.setAttribute('role', 'group'); mode.setAttribute('aria-label', 'How to measure');
  [['video', 'Video'], ['device', 'VBT device']].forEach(([k, n]) => { const b = sBtn(n, null, () => { BS.method = k; renderBarSpeed(); }); b.setAttribute('aria-pressed', String(BS.method === k)); mode.appendChild(b); });
  box.append(top, mode);
  const msg = el('p', 'msgline'); msg.setAttribute('aria-live', 'polite');
  const save = async (v, reps, confidence, method) => {
    const kg = Number(BS.load);
    if (!(kg > 0)) { msg.textContent = 'Enter the warm-up load first.'; load.focus(); return; }
    const row = {id: crypto.randomUUID(), date: S.sel, lift: BS.lift, load_kg: kg, mean_velocity: Math.round(v * 1000) / 1000, reps, method, confidence};
    const res = bsResult({...row, id: '_new'}); row.call = res.call || null;
    // signed in: keep the video in the private app-files bucket at <user id>/bar-speed/<check id>/<uuid>.<ext>
    if (method === 'video' && BS.file && SB_CFG && S.assets && await myAccount()) {
      msg.textContent = 'Uploading video…';
      try { row.video_path = (await S.assets.upload(BS.file, {feature: 'bar-speed', itemId: row.id})).id; }
      catch (e) { console.warn('Myo: the bar speed video wasn’t saved', e); }
    }
    await msAdd('bar_speed_checks', row); buzz(20);
    if (method === 'video') bsVideo(null); else renderBarSpeed();
    renderSession(); renderAll();
  };
  if (BS.method === 'device') {
    const v = sInput('number', {inputmode: 'decimal', min: '0.05', max: '2.5', step: '0.01', placeholder: 'e.g. 0.72'});
    const reps = sInput('number', {inputmode: 'numeric', min: '1', max: '30', step: '1', placeholder: '3'});
    box.append(el('div', 'sx-row'), msg); box.children[box.children.length - 2].append(sField('Mean concentric velocity (m/s)', v), sField('Reps', reps));
    box.appendChild(sBtn('Save check', 'primary', () => { const x = Number(v.value); if (!(x > .05 && x < 2.5)) { msg.textContent = 'Enter a speed between 0.05 and 2.5 m/s.'; v.focus(); return; } save(x, Number(reps.value) || null, 1, 'device'); }));
  } else {
    if (!BS.file) {
      const pick = el('label', 'sx-drop');
      const inp = sInput('file', {accept: 'video/*', capture: 'environment'}); inp.onchange = () => bsVideo(inp.files[0]);
      pick.append(inp, el('b', null, 'Film or choose a warm-up set'), el('span', 'muted', 'Side view, whole bar path in frame, a plate edge visible. The video stays on this device.'));
      box.appendChild(pick);
    } else {
      const stage = el('div', 'sx-stage'), v = document.createElement('video'), cv = document.createElement('canvas');
      v.src = BS.url; v.playsInline = true; v.muted = true; v.preload = 'auto'; v.setAttribute('aria-label', 'Warm-up set video');
      cv.className = 'sx-marks'; cv.setAttribute('aria-hidden', 'true');
      stage.append(v, cv);
      const draw = () => {
        const r = v.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr;
        const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height);
        if (!v.videoWidth) return;
        const k = Math.min(r.width / v.videoWidth, r.height / v.videoHeight), ox = (r.width - v.videoWidth * k) / 2, oy = (r.height - v.videoHeight * k) / 2;
        const dot = (p, c) => { g.beginPath(); g.arc(ox + p.x * k, oy + p.y * k, 6, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); };
        (BS.plate || []).forEach(p => dot(p, '#B9A8FF'));
        BS.reps.forEach(rp => { dot(rp.bottom, '#D8A477'); if (rp.top) { dot(rp.top, '#91d5b0'); g.beginPath(); g.moveTo(ox + rp.bottom.x * k, oy + rp.bottom.y * k); g.lineTo(ox + rp.top.x * k, oy + rp.top.y * k); g.strokeStyle = 'rgba(255,255,255,.6)'; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); } });
      };
      v.addEventListener('loadedmetadata', draw); v.addEventListener('seeked', draw); new ResizeObserver(draw).observe(stage);
      cv.addEventListener('click', e => {
        if (!v.videoWidth || !BS.pending) return;
        const r = v.getBoundingClientRect(), k = Math.min(r.width / v.videoWidth, r.height / v.videoHeight), ox = (r.width - v.videoWidth * k) / 2, oy = (r.height - v.videoHeight * k) / 2;
        const p = {x: (e.clientX - r.left - ox) / k, y: (e.clientY - r.top - oy) / k, t: v.currentTime};
        if (p.x < 0 || p.y < 0 || p.x > v.videoWidth || p.y > v.videoHeight) return;
        v.pause();
        if (BS.pending === 'plateTop') { BS.plate = [p]; BS.pending = 'plateBottom'; }
        else if (BS.pending === 'plateBottom') { BS.plate.push(p); BS.scale = Math.hypot(BS.plate[1].x - BS.plate[0].x, BS.plate[1].y - BS.plate[0].y); BS.pending = BS.scale > 8 ? 'bottom' : 'plateTop'; if (BS.scale <= 8) BS.plate = []; }
        else if (BS.pending === 'bottom') { BS.reps.push({bottom: p}); BS.pending = 'top'; }
        else if (BS.pending === 'top') { const rp = BS.reps[BS.reps.length - 1]; if (p.t <= rp.bottom.t) { BS.note = 'Lockout has to come after the bottom. Move the video forward.'; } else { rp.top = p; BS.pending = 'more'; BS.note = ''; } }
        buzz(8); draw(); renderBsSteps();
      });
      // own transport, so taps on the picture are always marks, never play/pause
      const bar = el('div', 'sx-transport');
      const fr = 1 / 30, step = d => { v.pause(); v.currentTime = clamp(v.currentTime + d, 0, v.duration || 0); };
      const play = sBtn('Play', 'pill', () => { if (v.paused) v.play(); else v.pause(); });
      v.addEventListener('play', () => { play.textContent = 'Pause'; }); v.addEventListener('pause', () => { play.textContent = 'Play'; });
      const scrub = sInput('range', {min: '0', max: '1000', value: '0', 'aria-label': 'Position in the video'});
      scrub.oninput = () => { v.pause(); if (v.duration) v.currentTime = scrub.value / 1000 * v.duration; };
      v.addEventListener('timeupdate', () => { if (v.duration) scrub.value = Math.round(v.currentTime / v.duration * 1000); });
      bar.append(sBtn('−1 frame', 'pill', () => step(-fr)), play, sBtn('+1 frame', 'pill', () => step(fr)), scrub);
      const plate = sInput('number', {min: '10', max: '60', step: '0.5', inputmode: 'decimal'}); plate.value = BS.plateCm; plate.oninput = () => { BS.plateCm = Number(plate.value) || 45; renderBsSteps(); };
      const steps = el('div', 'sx-steps'); steps.id = 'bsSteps';
      const tools = el('div', 'sx-row');
      tools.append(sField('Plate diameter (cm)', plate));
      const acts = el('div', 'btnrow');
      acts.append(sBtn('Mark another rep', 'ghost', () => { if (BS.pending === 'more') { BS.pending = 'bottom'; renderBsSteps(); } }),
        sBtn('Undo last mark', 'ghost', () => { const rp = BS.reps[BS.reps.length - 1]; if (BS.pending === 'more' || BS.pending === 'top') { if (rp && rp.top) { delete rp.top; BS.pending = 'top'; } else { BS.reps.pop(); BS.pending = BS.reps.length ? 'more' : 'bottom'; } } else if (BS.pending === 'bottom' && !BS.reps.length) { BS.plate = []; BS.scale = null; BS.pending = 'plateTop'; } draw(); renderBsSteps(); }),
        sBtn('Start over', 'ghost', () => bsVideo(null)));
      const go = sBtn('Measure and save', 'primary', () => {
        const m = bsMeasure(); if (m.err) { msg.textContent = m.err; return; }
        if (m.confidence < .6) { BS.note = 'couldnt'; BS.tips = m.tips; renderBsSteps(); return; }   // never show a guessed number
        save(m.mean, m.reps.length, Math.round(m.confidence * 100) / 100, 'video');
      });
      box.append(stage, bar, steps, tools, acts, go, msg);
      renderBsSteps();
    }
  }
  if (BS.method === 'device' || !BS.file) box.appendChild(msg);
  // the latest call for this lift
  const last = MS.rows.bar_speed_checks.filter(r => r.lift === BS.lift).sort((a, b) => a.ts < b.ts ? 1 : -1)[0];
  if (last) box.appendChild(bsCard(last));
}
function renderBsSteps(){
  const s = $('bsSteps'); if (!s) return; s.replaceChildren();
  if (BS.note === 'couldnt') {
    const c = el('div', 'sx-warn'); c.append(el('b', null, 'Couldn’t read this set'), el('p', null, 'Myo won’t guess a number. Try this:'));
    const ul = el('ul'); (BS.tips && BS.tips.length ? BS.tips : ['Film from the side at bar height, with the whole bar path and a plate in view.']).forEach(t => ul.appendChild(el('li', null, t))); c.appendChild(ul);
    s.appendChild(c); BS.note = ''; return;
  }
  const p = el('p', 'sx-prompt', bsPrompt()); s.appendChild(p);
  if (BS.note) s.appendChild(el('p', 'msgline', BS.note));
  if (BS.scale) { const m = bsMeasure(); if (!m.err) s.appendChild(el('p', 'muted', m.reps.map((r, i) => 'Rep ' + (i + 1) + ': ' + r.v.toFixed(2) + ' m/s').join(', '))); }
}
function bsCard(r){
  const c = el('div', 'sx-result'), res = bsResult(r);
  c.append(el('span', 'eyebrow', 'Last check, ' + liftName(r.lift) + ' ' + r.load_kg + ' kg, ' + fmtShort(r.date) + (r.method === 'device' ? ', VBT device' : ', video')));
  const big = el('div', 'sx-big'); big.append(el('b', null, Number(r.mean_velocity).toFixed(2)), el('span', null, ' m/s')); c.appendChild(big);
  if (res.building != null) {
    c.append(el('p', 'subhead', 'Building your baseline (' + Math.min(5, res.building + 1) + ' of 5)'), el('p', 'muted', 'After five checks at this load, Myo compares against your usual speed.'));
  } else {
    const [h, t] = BS_CALL[res.call];
    const chip = el('span', 'sx-call sx-' + res.call, h);
    c.append(el('p', 'muted', pctTxt(res.d) + (res.d < 0 ? ' slower' : ' faster') + ' than your usual ' + res.mean.toFixed(2) + ' m/s'), chip, el('p', null, t),
      el('p', 'note', 'A signal, not an order. You make the call.'));
  }
  const del = sBtn('Remove this check', 'ghost', async () => { await msRemove('bar_speed_checks', r.id); renderSession(); renderAll(); });
  c.appendChild(del);
  return c;
}

/* ═════ 6.2 Arousal dial ═════ */
const AD = {value: 5, hr: ''};
const AD_CUES = [
  [3, 'Flat', 'Two sharp breaths, a fast walkout, and hit your cue word out loud.'],
  [6, 'Ready', 'You’re in a good place. Run your routine as normal.'],
  [8, 'Up', 'Keep the energy, but take one slow breath before you unrack.'],
  [10, 'Overamped', 'Long exhale, slow your setup, and think about one technique cue.']
];
const adCue = v => AD_CUES.find(c => v <= c[0]);
// Which arousal range matched the best sets: ratings with an outcome, grouped in pairs (1-2, 3-4, ...).
function adBest(){
  const rated = MS.rows.arousal_ratings.filter(r => r.outcome); if (rated.length < 6) return null;
  const g = {}; rated.forEach(r => { const k = Math.min(9, Math.floor((r.rating - 1) / 2) * 2 + 1); (g[k] = g[k] || {n: 0, made: 0}); g[k].n++; if (r.outcome === 'made') g[k].made++; });
  const best = Object.entries(g).filter(([, x]) => x.n >= 2).sort((a, b) => b[1].made / b[1].n - a[1].made / a[1].n)[0];
  return best ? {lo: +best[0], hi: +best[0] + 1, rate: best[1].made / best[1].n, n: best[1].n} : null;
}
function renderArousal(){
  const box = $('adBody'); if (!box) return; box.replaceChildren();
  const wrap = el('div', 'ad-wrap'), dial = el('div', 'ad-dial'), num = el('b', 'ad-num'), lab = el('span', 'ad-lab');
  dial.tabIndex = 0; dial.setAttribute('role', 'slider'); dial.setAttribute('aria-label', 'How up do you feel'); dial.setAttribute('aria-valuemin', '1'); dial.setAttribute('aria-valuemax', '10');
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ring.setAttribute('viewBox', '0 0 200 200'); ring.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= 10; i++) { const a = (-225 + (i - 1) * 30) * Math.PI / 180, c = document.createElementNS(ring.namespaceURI, 'circle'); c.setAttribute('cx', 100 + 80 * Math.cos(a)); c.setAttribute('cy', 100 + 80 * Math.sin(a)); c.setAttribute('r', 9); c.dataset.i = i; ring.appendChild(c); }
  const knob = el('div', 'ad-centre'); knob.append(num, lab); dial.append(ring, knob);
  const cue = el('p', 'ad-cue');
  const paint = () => {
    const [, name, text] = adCue(AD.value); num.textContent = AD.value; lab.textContent = name; cue.textContent = text;
    dial.setAttribute('aria-valuenow', AD.value); dial.setAttribute('aria-valuetext', AD.value + ', ' + name + '. ' + text);
    ring.querySelectorAll('circle').forEach(c => { c.setAttribute('class', +c.dataset.i <= AD.value ? 'on' + (+c.dataset.i >= 9 ? ' hot' : +c.dataset.i <= 3 ? ' cool' : '') : ''); });
  };
  const set = v => { const n = clamp(Math.round(v), 1, 10); if (n !== AD.value) { AD.value = n; buzz(6); paint(); } };
  const fromPoint = e => { const r = dial.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; let d = (a + 225 + 360) % 360; if (d > 285) d = d > 322 ? 0 : 270; set(1 + Math.min(270, d) / 30); };
  dial.addEventListener('pointerdown', e => { dial.setPointerCapture(e.pointerId); fromPoint(e); });
  dial.addEventListener('pointermove', e => { if (dial.hasPointerCapture(e.pointerId)) fromPoint(e); });
  dial.addEventListener('keydown', e => { const k = {ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1}[e.key]; if (k) { e.preventDefault(); set(AD.value + k); } if (e.key === 'Home') set(1); if (e.key === 'End') set(10); });
  const stepper = el('div', 'ad-step'); stepper.append(sBtn('−', 'pill', () => set(AD.value - 1)), sBtn('+', 'pill', () => set(AD.value + 1)));
  stepper.children[0].setAttribute('aria-label', 'Lower'); stepper.children[1].setAttribute('aria-label', 'Higher');
  const scale = el('div', 'ad-scale'); scale.append(el('span', null, '1 Flat'), el('span', null, '5 Ready'), el('span', null, '10 Overamped'));
  wrap.append(dial, scale, stepper); box.append(wrap, cue);
  const hr = sInput('number', {inputmode: 'numeric', min: '30', max: '230', placeholder: 'optional'}); hr.value = AD.hr; hr.oninput = () => { AD.hr = hr.value; };
  const row = el('div', 'sx-row'); row.append(sField('Heart rate now (bpm)', hr)); box.appendChild(row);
  const msg = el('p', 'msgline'); msg.setAttribute('aria-live', 'polite');
  box.append(sBtn('Log rating', 'primary', async () => {
    const h = Number(AD.hr); await msAdd('arousal_ratings', {date: S.sel, lift: BS.lift, rating: AD.value, hr: h >= 30 && h <= 230 ? h : null});
    buzz(20); msg.textContent = 'Logged ' + AD.value + ' (' + adCue(AD.value)[1] + '). After the set, tell Myo how it went.'; renderArousal();
  }), msg);
  // after the set: made or missed (feeds "which range matched your best sets")
  const open = MS.rows.arousal_ratings.filter(r => !r.outcome && r.date === S.sel).sort((a, b) => a.ts < b.ts ? 1 : -1)[0];
  if (open) {
    const f = el('div', 'sx-after'); f.append(el('span', null, 'How did the set at ' + open.rating + ' go?'));
    f.append(sBtn('Made it', 'pill', async () => { await msPatch('arousal_ratings', open.id, {outcome: 'made'}); renderArousal(); }),
      sBtn('Missed', 'pill', async () => { await msPatch('arousal_ratings', open.id, {outcome: 'missed'}); $('mlBody').scrollIntoView({behavior: REDUCED() ? 'auto' : 'smooth', block: 'center'}); renderArousal(); }));
    box.appendChild(f);
  }
  const best = adBest();
  box.appendChild(el('p', 'note', best ? 'Your best sets came at ' + best.lo + '–' + best.hi + ' on the dial (' + Math.round(best.rate * 100) + '% made over ' + best.n + ' sets).' : 'Rate a few top sets and mark how they went. After about six, Myo shows which range matched your best sets.'));
  paint();
}

/* ═════ 6.3 Missed-lift reset ═════ */
const ML = {lift: 'squat', load: '', out: null};
const ML_CUE = {
  squat: 'Brace before you break at the hips, and drive your back into the bar out of the hole.',
  bench: 'Tuck the elbows on the way down and keep your feet driving through the floor.',
  deadlift: 'Take the slack out of the bar first, then push the floor away.',
  ohp: 'Squeeze the glutes and get your head through once the bar passes your forehead.',
  other: 'Pick one cue that fixed this before, and think only about that.'
};
let breathTimer = null;
function renderMissed(){
  const box = $('mlBody'); if (!box) return; box.replaceChildren();
  const row = el('div', 'sx-row');
  const lift = liftSelect(ML.lift); lift.onchange = () => { ML.lift = lift.value; };
  const load = sInput('number', {inputmode: 'decimal', min: '1', max: '500', step: '0.5', placeholder: 'kg'}); load.value = ML.load; load.oninput = () => { ML.load = load.value; };
  row.append(sField('Lift', lift), sField('Load (kg)', load));
  const why = el('div', 'ml-why'); why.setAttribute('role', 'group'); why.setAttribute('aria-label', 'Likely reason');
  [['technique', 'Technique'], ['nerves', 'Nerves'], ['fatigue', 'Fatigue']].forEach(([k, n]) => why.appendChild(sBtn(n, 'ml-btn', async () => {
    const kg = Number(ML.load); ML.out = {reason: k, lift: ML.lift, load: kg > 0 ? kg : null};
    await msAdd('missed_lifts', {date: S.sel, lift: ML.lift, load_kg: kg > 0 ? kg : null, reason: k}); buzz(20);
    renderMissed(); if (k === 'nerves') startBreath();
  })));
  box.append(el('p', 'muted', 'Pick the likely reason for the miss.'), row, why);
  const out = el('div', 'ml-out'); out.setAttribute('aria-live', 'polite'); box.appendChild(out);
  if (ML.out) {
    const {reason, lift: l, load: kg} = ML.out;
    if (reason === 'technique') out.append(el('b', null, 'One cue'), el('p', null, ML_CUE[l] || ML_CUE.other), el('p', 'muted', 'A technique slip? Repeat the weight once.'));
    if (reason === 'fatigue') out.append(el('b', null, 'Back off'), el('p', null, kg ? 'Drop to ' + kgRound(kg * .9) + '–' + kgRound(kg * .95) + ' kg for the rest of your sets, or end top sets for today.' : 'Drop the load 5–10% for the rest of your sets, or end top sets for today.'), el('p', 'muted', 'Fatigue misses rarely turn around in the same session.'));
    if (reason === 'nerves') { const b = el('div', 'ml-breath'); b.id = 'mlBreath'; out.append(el('b', null, '60-second reset'), b); }
  }
  const pat = missPattern(); if (pat) box.appendChild(el('p', 'note', pat));
  if (ML.out && ML.out.reason === 'nerves') paintBreath();
}
// Paced breathing: 4 s in, 6 s out, six rounds. With Reduce Motion the circle stays still and only the words change.
let BR = null;
function startBreath(){ clearInterval(breathTimer); BR = {t0: performance.now()}; breathTimer = setInterval(paintBreath, 250); paintBreath(); }
function paintBreath(){
  const b = $('mlBreath'); if (!b || !BR) { clearInterval(breathTimer); return; }
  const s = (performance.now() - BR.t0) / 1000, left = Math.max(0, 60 - s), ph = s % 10, inhale = ph < 4;
  const SCRIPT = ['Feel your feet on the floor.', 'Let your shoulders drop.', 'Say your cue word once.', 'Picture the bar moving fast.', 'You’ve made this weight before.', 'Walk up and set up the same way.'];
  if (!b.firstChild) { const c = el('div', 'br-circle'), w = el('b', 'br-word'), t = el('span', 'br-left'), l = el('p', 'br-line'); b.append(c, w, t, l, sBtn('Stop', 'ghost', () => { BR = null; clearInterval(breathTimer); b.replaceChildren(el('p', 'muted', 'Reset stopped.')); })); }
  const [c, w, t, l] = b.children;
  if (left <= 0) { clearInterval(breathTimer); BR = null; b.replaceChildren(el('p', null, 'Done. Walk up and set up the same way you always do.')); buzz([30, 60, 30]); return; }
  const k = inhale ? ph / 4 : 1 - (ph - 4) / 6;
  c.style.transform = REDUCED() ? '' : 'scale(' + (.55 + .45 * k).toFixed(3) + ')';
  const word = inhale ? 'Breathe in' : 'Breathe out'; if (w.textContent !== word) { w.textContent = word; buzz(inhale ? 15 : 8); }
  t.textContent = Math.ceil(left) + ' s'; l.textContent = SCRIPT[Math.min(5, Math.floor(s / 10))];
}
// "Most squat misses happen when sleep is under 6 h": misses for one lift, against that night's sleep.
function missPattern(){
  const m = MS.rows.missed_lifts; if (m.length < 3) return m.length ? 'Misses logged: ' + m.length + '. Myo looks for patterns after three for the same lift.' : '';
  const by = {}; m.forEach(x => (by[x.lift] = by[x.lift] || []).push(x));
  const [lift, list] = Object.entries(by).sort((a, b) => b[1].length - a[1].length)[0]; if (list.length < 3) return '';
  const slept = list.map(x => BYDATE[x.date] && BYDATE[x.date].asleep).filter(v => v != null);
  if (slept.length >= 3) { const short = slept.filter(v => v < 360).length; if (short / slept.length >= .5) return 'Most of your ' + liftName(lift).toLowerCase() + ' misses (' + short + ' of ' + slept.length + ') came after under 6 hours of sleep.'; }
  const reasons = {}; list.forEach(x => { reasons[x.reason] = (reasons[x.reason] || 0) + 1; });
  const [r, n] = Object.entries(reasons).sort((a, b) => b[1] - a[1])[0];
  return n >= 2 ? 'Most of your ' + liftName(lift).toLowerCase() + ' misses (' + n + ' of ' + list.length + ') felt like ' + r + '.' : '';
}

/* ═════ 6.6 Pre-lift routine and visualisation ═════ */
const RT_DEFAULT = [{t: 'Chalk up', s: 10}, {t: 'Three slow breaths', s: 15}, {t: 'Brace and say your cue word', s: 5}, {t: 'Walk up and set your grip', s: 10}];
const rtSteps = () => (MS.routine && MS.routine.steps && MS.routine.steps.length ? MS.routine.steps : RT_DEFAULT);
const rtCue = () => (MS.routine && MS.routine.cue) || 'Tight and fast';
let RT = null;
function renderRoutine(){
  const box = $('rtBody'); if (!box) return; box.replaceChildren();
  if (RT) { renderRoutinePlay(box); return; }
  const list = el('ol', 'rt-list');
  rtSteps().forEach((st, i) => {
    const li = el('li'), t = sInput('text', {maxlength: '40', 'aria-label': 'Step ' + (i + 1)}), s = sInput('number', {min: '3', max: '60', step: '1', 'aria-label': 'Seconds for step ' + (i + 1)});
    t.value = st.t; s.value = st.s;
    const upd = () => { const steps = rtSteps().map(x => ({...x})); steps[i] = {t: t.value.trim() || st.t, s: clamp(Number(s.value) || st.s, 3, 60)}; MS.routine = {...(MS.routine || {}), steps}; msSave(); };
    t.onchange = upd; s.onchange = upd;
    const rm = sBtn('Remove', 'ghost', () => { const steps = rtSteps().filter((_, j) => j !== i); MS.routine = {...(MS.routine || {}), steps: steps.length ? steps : RT_DEFAULT}; msSave(); renderRoutine(); });
    li.append(t, s, el('span', 'muted', 's'), rm); list.appendChild(li);
  });
  const cue = sInput('text', {maxlength: '30'}); cue.value = rtCue(); cue.onchange = () => { MS.routine = {...(MS.routine || {}), cue: cue.value.trim() || 'Tight and fast'}; msSave(); };
  const acts = el('div', 'btnrow');
  acts.append(sBtn('Add a step', 'ghost', () => { if (rtSteps().length >= 8) return; MS.routine = {...(MS.routine || {}), steps: rtSteps().concat({t: 'New step', s: 10})}; msSave(); renderRoutine(); }),
    sBtn('Play routine', 'primary', () => { RT = {i: 0, t0: performance.now(), mode: 'routine'}; renderRoutine(); }));
  const vid = bestSetVideo();
  if (vid) acts.appendChild(sBtn('Visualise your best set', 'pill', () => { RT = {mode: 'vis', vid, t0: performance.now()}; renderRoutine(); }));
  box.append(list, sField('Cue word', cue), acts);
  if (!vid) box.appendChild(el('p', 'note', 'Add a set video in your log to replay your best set here.'));
}
// best set with a saved video: the heaviest load among logged sets that have one
function bestSetVideo(){
  let best = null;
  S.logs.workouts.forEach(w => (w.entries || []).forEach(x => { if (x.videoId && (!best || (x.load || 0) > best.load)) best = {id: x.videoId, load: x.load || 0, ex: x.ex, date: w.date}; }));
  return best;
}
let rtTimer = null;
function renderRoutinePlay(box){
  clearInterval(rtTimer);
  const stop = () => { RT = null; clearInterval(rtTimer); renderRoutine(); };
  if (RT.mode === 'vis') {
    const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.loop = true; v.autoplay = !REDUCED(); v.controls = REDUCED(); setVideoSrc(v, RT.vid.id);
    const st = el('div', 'rt-vis'), cue = el('b', 'rt-cueword', rtCue()); st.append(v, cue);
    const left = el('span', 'muted'); box.append(st, el('p', null, EXNAME[RT.vid.ex] + ' ' + RT.vid.load + ' kg, ' + fmtShort(RT.vid.date)), left, sBtn('Stop', 'ghost', stop));
    rtTimer = setInterval(() => { const s = 60 - (performance.now() - RT.t0) / 1000; if (s <= 0) stop(); else left.textContent = Math.ceil(s) + ' s left'; }, 500);
    return;
  }
  const steps = rtSteps(), panel = el('div', 'rt-play'), n = el('span', 'eyebrow'), t = el('b', 'rt-step'), bar = el('div', 'rt-bar'), fill = el('i');
  bar.appendChild(fill); panel.append(n, t, bar); box.append(panel, sBtn('Stop', 'ghost', stop));
  panel.setAttribute('aria-live', 'polite');
  let shown = -1;
  const tick = () => {
    let s = (performance.now() - RT.t0) / 1000, i = 0;
    while (i < steps.length && s >= steps[i].s) { s -= steps[i].s; i++; }
    if (i >= steps.length) { clearInterval(rtTimer); panel.replaceChildren(el('b', 'rt-step', rtCue()), el('p', 'muted', 'Routine done. Go.')); buzz([40, 80, 40]); setTimeout(() => { if (RT && RT.mode === 'routine') stop(); }, 4000); return; }
    if (i !== shown) { shown = i; n.textContent = 'Step ' + (i + 1) + ' of ' + steps.length; t.textContent = steps[i].t; buzz(25); }
    fill.style.width = (100 * s / steps[i].s).toFixed(1) + '%';
  };
  tick(); rtTimer = setInterval(tick, 200);
}

/* ═════ 6.5 Heavy-day budget ═════ */
const HB = {get budget(){ return (MS.routine && MS.routine.budget) || 12; }};
const weekStart = d => { const x = pD(d), w = (x.getUTCDay() + 6) % 7; return addDays(d, -w); };
function heavySets(from, to){
  let n = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) workOn(d).forEach(w => (w.entries || []).forEach(x => { if ((x.rpe || 0) >= 8) n += x.sets || 1; }));
  return n;
}
function renderBudget(){
  const box = $('hbBody'); if (!box) return; box.replaceChildren();
  const ws = weekStart(S.sel), used = heavySets(ws, addDays(ws, 6)), b = HB.budget, f = Math.min(1, used / b);
  const head = el('div', 'hb-head'); head.append(el('b', null, used + ' of ' + b), el('span', 'muted', 'sets at RPE 8 or higher this week'));
  const bar = el('div', 'hb-bar'); bar.setAttribute('role', 'meter'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', String(b)); bar.setAttribute('aria-valuenow', String(used)); bar.setAttribute('aria-label', 'Heavy-day budget');
  const i = el('i'); i.style.width = (f * 100) + '%'; i.style.background = used >= b ? 'var(--bad)' : used >= b * .75 ? 'var(--warn)' : 'var(--ok)'; bar.appendChild(i);
  box.append(head, bar);
  const r = BYDATE[S.sel], amber = r && r.recovery < 67;
  if (used >= b && amber) box.appendChild(el('p', 'sx-warn-line', 'Budget spent and readiness is ' + (r.recovery < 34 ? 'coral' : 'amber') + ' (' + r.recovery + '%). Keep today’s sets under RPE 8.'));
  else if (used >= b) box.appendChild(el('p', 'muted', 'Heavy sets used this week.'));
  const set = sInput('number', {min: '4', max: '40', step: '1', inputmode: 'numeric'}); set.value = b;
  set.onchange = () => { MS.routine = {...(MS.routine || {}), budget: clamp(Number(set.value) || 12, 4, 40)}; msSave(); renderBudget(); };
  const row = el('div', 'sx-row'); row.append(sField('Weekly budget (sets)', set)); box.appendChild(row);
  box.appendChild(el('p', 'note', 'Monday to Sunday, from your log and Sheets.'));
}

/* ═════ 6.8 Confidence log and burnout watch ═════ */
function renderConfidence(){
  const box = $('cfBody'); if (!box) return; box.replaceChildren();
  // asked while logging a lift, for the day the workout is logged on
  const day = ($('w-date') && $('w-date').value) || S.sel;
  const today = rowsOn('confidence_entries', day)[0];
  const q = el('p', 'subhead', 'How confident did you feel under the bar today?');
  const row = el('div', 'cf-row'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Confidence, 1 to 5');
  ['Not at all', 'A little', 'Somewhat', 'Confident', 'Very'].forEach((n, k) => {
    const b = sBtn(String(k + 1), 'cf-btn', async () => { if (today) await msPatch('confidence_entries', today.id, {rating: k + 1}); else await msAdd('confidence_entries', {date: day, rating: k + 1}); buzz(15); renderConfidence(); });
    b.setAttribute('aria-pressed', String(!!today && today.rating === k + 1)); b.setAttribute('aria-label', (k + 1) + ', ' + n); b.title = n; row.appendChild(b);
  });
  const ends = el('div', 'cf-ends'); ends.append(el('span', null, 'Not at all'), el('span', null, 'Very'));
  box.append(q, row, ends);
  if (today) box.appendChild(el('p', 'muted', 'Saved for ' + fmtShort(day) + '.'));
  const bw = burnoutWatch(); if (bw) { const c = el('div', 'sx-care'); c.append(el('b', null, bw[0]), el('p', null, bw[1])); box.appendChild(c); }
}
// Burnout watch: confidence and readiness both falling for a sustained stretch. Supportive, never a label.
function burnoutWatch(){
  const avgOf = (rows, k) => rows.length ? rows.reduce((a, b) => a + b[k], 0) / rows.length : null;
  const week = (end, key) => { const out = []; for (let i = 0; i < 7; i++) { const d = addDays(end, -i); if (key === 'c') { const r = rowsOn('confidence_entries', d)[0]; if (r) out.push({v: r.rating}); } else if (BYDATE[d] && BYDATE[d].recovery != null) out.push({v: BYDATE[d].recovery}); } return out; };
  const drop = end => { const c1 = week(end, 'c'), c0 = week(addDays(end, -7), 'c'), r1 = week(end, 'r'), r0 = week(addDays(end, -7), 'r');
    if (c1.length < 3 || c0.length < 3 || r1.length < 3 || r0.length < 3) return false;
    return avgOf(c1, 'v') <= avgOf(c0, 'v') - .8 && avgOf(r1, 'v') <= avgOf(r0, 'v') - 6; };
  if (!drop(S.sel)) return null;
  if (drop(addDays(S.sel, -7))) return ['It’s been a tough few weeks', 'Your confidence and readiness have both been lower for two weeks running. It could help to talk it through with your coach, or with a qualified professional if it’s weighing on you outside the gym too.'];
  return ['A heavier stretch', 'Your confidence and readiness have both dipped this week. That happens in hard blocks. An easier session or an extra rest day often turns it around.'];
}
// Trends: confidence over the chosen range, with meet days marked.
function renderConfTrend(){
  const box = $('cfTrend'); if (!box) return; box.replaceChildren();
  const rows = MS.rows.confidence_entries.slice().sort((a, b) => a.date < b.date ? -1 : 1);
  if (!rows.length) { box.appendChild(el('p', 'empty', 'Confidence ratings from Session mode show up here.')); return; }
  const days = Number(S.range) || null;   // 30, 90, or 0 for All
  const from = days ? addDays(TODAY, -days + 1) : rows[0].date, list = rows.filter(r => r.date >= from);
  const W = 600, H = 140, P = 22, span = Math.max(1, (pD(TODAY) - pD(from)) / 864e5);
  const x = d => P + (W - 2 * P) * ((pD(d) - pD(from)) / 864e5) / span, y = v => H - P - (H - 2 * P) * (v - 1) / 4;
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('class', 'cf-chart');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Confidence from 1 to 5, ' + list.length + ' answers since ' + fmtShort(from) + '. Latest ' + (list.length ? list[list.length - 1].rating : 'none') + '.');
  const mk = (tag, a) => { const e = document.createElementNS(ns, tag); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); svg.appendChild(e); return e; };
  [1, 3, 5].forEach(v => { mk('line', {x1: P, x2: W - P, y1: y(v), y2: y(v), class: 'cf-grid'}); const t = mk('text', {x: 4, y: y(v) + 4, class: 'cf-ax'}); t.textContent = v; });
  MS.rows.meets.forEach(m => { if (m.meet_date >= from && m.meet_date <= TODAY) { mk('line', {x1: x(m.meet_date), x2: x(m.meet_date), y1: P - 6, y2: H - P, class: 'cf-meet'}); const t = mk('text', {x: x(m.meet_date) + 4, y: P, class: 'cf-ax'}); t.textContent = m.name; } });
  if (list.length > 1) mk('polyline', {points: list.map(r => x(r.date) + ',' + y(r.rating)).join(' '), class: 'cf-line'});
  list.forEach(r => mk('circle', {cx: x(r.date), cy: y(r.rating), r: 4, class: 'cf-dot'}));
  box.appendChild(svg);
  // a table alternative for screen readers (PRD 8: charts have a data table on web)
  const det = el('details', 'cf-table'); det.appendChild(el('summary', null, 'Show as a table'));
  const tb = el('table'); const hd = el('tr'); hd.append(el('th', null, 'Day'), el('th', null, 'Confidence')); tb.appendChild(hd);
  list.slice(-30).reverse().forEach(r => { const tr = el('tr'); tr.append(el('td', null, fmtShort(r.date)), el('td', null, r.rating + ' of 5')); tb.appendChild(tr); });
  det.appendChild(tb); box.appendChild(det);
}

/* ═════ 6.7 Meet mode ═════ */
const MT = {adding: false};
function nextMeet(){ return MS.rows.meets.filter(m => m.meet_date >= addDays(TODAY, -7)).sort((a, b) => a.meet_date < b.meet_date ? -1 : 1)[0] || null; }
// best estimated 1RM per competition lift over the last 8 weeks of logs and sheets
function bestE1(lift){
  let best = 0;
  for (let i = 0; i < 56; i++) { const d = addDays(TODAY, -i); workOn(d).forEach(w => (w.entries || []).forEach(x => { if (x.ex === lift && x.load > 0 && x.reps > 0 && x.reps <= 6) best = Math.max(best, e1rm(x.load, x.reps, x.rpe || 9)); })); }
  return best || null;
}
function renderMeet(){
  const box = $('mtBody'); if (!box) return; box.replaceChildren();
  const m = nextMeet();
  if (!m || MT.adding) {
    if (!m && !MT.adding) { box.append(el('p', 'muted', 'Add your next meet for a meet-week plan and attempt ranges.'), sBtn('Add a meet', 'primary', () => { MT.adding = true; renderMeet(); })); return; }
    const f = document.createElement('form'); f.className = 'mt-form'; f.noValidate = true;
    const name = sInput('text', {maxlength: '80', required: '', placeholder: 'e.g. Regional Open'}), date = sInput('date', {required: '', min: TODAY}), wi = sInput('datetime-local', {});
    const msg = el('p', 'msgline');
    f.append(sField('Meet name', name), sField('Meet day', date), sField('Weigh-in (optional)', wi), msg);
    const acts = el('div', 'btnrow'); const ok = sBtn('Save meet', 'primary'); ok.type = 'submit'; acts.append(ok, sBtn('Cancel', 'ghost', () => { MT.adding = false; renderMeet(); })); f.appendChild(acts);
    f.onsubmit = async e => { e.preventDefault(); if (!name.value.trim() || !date.value) { msg.textContent = 'Add a name and the meet day.'; return; } await msAdd('meets', {name: name.value.trim(), meet_date: date.value, weigh_in: wi.value ? new Date(wi.value).toISOString() : null}); MT.adding = false; renderSession(); };
    box.appendChild(f); return;
  }
  const days = Math.round((pD(m.meet_date) - pD(TODAY)) / 864e5);
  const head = el('div', 'mt-head');
  head.append(el('b', 'mt-count', days > 0 ? String(days) : days === 0 ? 'Today' : 'Done'), el('div'));
  head.lastChild.append(el('p', 'subhead', m.name), el('p', 'muted', fmtDay(m.meet_date) + (days > 0 ? ', ' + days + (days === 1 ? ' day to go' : ' days to go') : days === 0 ? ', meet day' : ', ' + -days + (days === -1 ? ' day ago' : ' days ago'))));
  box.appendChild(head);
  if (m.weigh_in) { const w = new Date(m.weigh_in), h = Math.round((w - Date.now()) / 36e5); box.appendChild(el('p', null, 'Weigh-in ' + w.toLocaleString('en-US', {weekday: 'short', hour: 'numeric', minute: '2-digit'}) + (h > 0 && h < 24 * 7 ? ', in ' + (h >= 48 ? Math.round(h / 24) + ' days' : h + ' hours') : ''))); }
  if (days >= 0 && days <= 7) {
    const need = avg(WD.slice(-30), 'need') || 480;
    const tips = [days >= 5 ? 'Last heavy singles no later than 5 days out; keep them at your opener.' : days >= 2 ? 'Taper: openers only, cut volume by about half, nothing above RPE 7.' : days === 1 ? 'Rest day. Pack your kit, check your attempts and eat as normal.' : 'Warm up the way you practised. Your opener should feel easy.', 'Sleep target: ' + hm(need + 30) + ' a night this week (your usual need plus 30 minutes).', 'Keep meals and caffeine at the times you trained with.'];
    const ul = el('ul', 'mt-tips'); tips.forEach(t => ul.appendChild(el('li', null, t))); box.append(el('p', 'subhead', 'Meet week'), ul);
  }
  if (days >= 0) {
    const tab = el('div', 'mt-att'); const speed = bsToday(TODAY);
    [['squat', 'Squat'], ['bench', 'Bench'], ['deadlift', 'Deadlift']].forEach(([k, n]) => {
      const e = bestE1(k), c = el('div', 'mt-lift'); c.appendChild(el('b', null, n));
      if (!e) c.appendChild(el('span', 'muted', 'Log a heavy set to see ranges'));
      else [['Opener', .9, .92], ['Second', .95, .97], ['Third', 1, 1.02]].forEach(([lab, a, b]) => { const r = el('div', 'kvline'); r.append(el('span', null, lab), el('b', null, kgRound(e * a) + '–' + kgRound(e * b) + ' kg')); c.appendChild(r); });
      tab.appendChild(c);
    });
    box.append(el('p', 'subhead', 'Attempt ranges'), tab, el('p', 'note', 'From your best estimated 1RM in the last 8 weeks' + (speed && bsResult(speed).d != null && bsResult(speed).d < -.05 ? '. Your bar speed is slower than usual today, so lean to the lower end' : '') + '. You and your coach make the final call.'));
  }
  if (days < 0 && days >= -7) {
    const today = MS.rows.meet_checkins.find(c => c.meet_id === m.id && c.date === TODAY);
    const ck = el('div', 'mt-check'); ck.append(el('p', 'subhead', 'Post-meet check-in'), el('p', 'muted', 'How you’re doing the week after the meet.'));
    const pick = (label, key) => { const g = el('div', 'cf-row'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label); for (let i = 1; i <= 5; i++) { const b = sBtn(String(i), 'cf-btn'); b.setAttribute('aria-pressed', String(!!today && today[key] === i)); b.onclick = async () => { const cur = MS.rows.meet_checkins.find(c => c.meet_id === m.id && c.date === TODAY); if (cur) await msPatch('meet_checkins', cur.id, {[key]: i}); else await msAdd('meet_checkins', {meet_id: m.id, date: TODAY, mood: key === 'mood' ? i : 3, energy: key === 'energy' ? i : 3}); renderMeet(); }; g.appendChild(b); } return g; };
    ck.append(el('span', 'bxlab', 'Mood'), pick('Mood, 1 to 5', 'mood'), el('span', 'bxlab', 'Energy'), pick('Energy, 1 to 5', 'energy'));
    const rows = MS.rows.meet_checkins.filter(c => c.meet_id === m.id);
    if (rows.length >= 3 && rows.slice(-3).every(c => c.mood <= 2)) ck.appendChild(el('p', 'sx-care', 'A flat week after a meet is common. If it lingers, talk to your coach or someone you trust.'));
    box.appendChild(ck);
  }
  box.appendChild(sBtn('Remove this meet', 'ghost', async () => { if (!confirm('Remove ' + m.name + ' and its check-ins?')) return; for (const c of MS.rows.meet_checkins.filter(c => c.meet_id === m.id)) await msRemove('meet_checkins', c.id); await msRemove('meets', m.id); renderSession(); }));
}

/* ═════ 6.4 Morning tap test (touch screens; a contributor to CNS readiness, never a score of its own) ═════ */
const TT = {run: null};
function tapBaseline(d = S.sel){ const r = MS.rows.tap_tests.filter(x => x.date < d && x.date >= addDays(d, -28)); return r.length >= 3 ? r.reduce((a, b) => a + b.taps, 0) / r.length : null; }
function tapLine(d = S.sel){
  const t = rowsOn('tap_tests', d).sort((a, b) => a.ts < b.ts ? 1 : -1)[0]; if (!t) return null;
  const b = tapBaseline(d); return 'Tap test: ' + t.taps + ' taps' + (b ? ', ' + pctTxt(t.taps / b - 1) + (t.taps >= b ? ' above' : ' below') + ' your usual' : ' (baseline after 3 tests)');
}
function renderTap(){
  const box = $('ttBody'); if (!box) return;
  box.hidden = !isTouch(); if (box.hidden) return;
  box.replaceChildren();
  if (TT.run) {
    const pad = el('button', 'tt-pad'); pad.type = 'button'; const n = el('b', null, String(TT.run.n)), left = el('span');
    pad.append(n, left); box.appendChild(pad);
    const tick = () => { const s = 10 - (performance.now() - TT.run.t0) / 1000; if (s <= 0) { const taps = TT.run.n; TT.run = null; msAdd('tap_tests', {date: TODAY, taps, seconds: 10}).then(() => { buzz([30, 60, 30]); renderSession(); }); return; } left.textContent = s.toFixed(1) + ' s'; requestAnimationFrame(tick); };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); if (!TT.run) return; if (!TT.run.t0) { TT.run.t0 = performance.now(); requestAnimationFrame(tick); } TT.run.n++; n.textContent = TT.run.n; });
    left.textContent = 'Tap as fast as you can. The 10 seconds start with your first tap.';
    return;
  }
  const line = tapLine(TODAY);
  box.append(el('p', 'muted', line || 'A 10-second finger tap test, compared with your own baseline, as a simple freshness check for your nervous system.'), sBtn(line ? 'Tap test again' : 'Take the tap test', 'pill', () => { TT.run = {n: 0, t0: 0}; renderTap(); }));
}

/* ═════ 5.3 "Try:" feedback ═════ */
function causeFeedback(card, kind){
  const f = rowsOn('cause_feedback', S.sel).find(r => r.kind === kind);
  const row = el('div', 'cfb'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Was this suggestion helpful?');
  row.appendChild(el('span', 'muted', f ? (f.helpful ? 'Marked helpful' : 'Marked not helpful') : 'Was this helpful?'));
  [[true, 'Helpful'], [false, 'Not helpful']].forEach(([v, n]) => { const b = sBtn(n, 'cfb-btn', async () => { await msAdd('cause_feedback', {date: S.sel, kind, helpful: v}); renderWhy(); }); b.setAttribute('aria-pressed', String(!!f && f.helpful === v)); row.appendChild(b); });
  card.appendChild(row);
}

/* ---------- contributors fed into the CNS readiness card and the Readiness tile ---------- */
function sessionContrib(d){
  const out = [], b = bsToday(d);
  if (b) { const r = bsResult(b); out.push(['Bar speed', Number(b.mean_velocity).toFixed(2) + ' m/s' + (r.d != null ? ' (' + (r.d < 0 ? '−' : '+') + pctTxt(r.d) + ')' : '')]); }
  const t = rowsOn('tap_tests', d).sort((a, b) => a.ts < b.ts ? 1 : -1)[0];
  if (t) { const base = tapBaseline(d); out.push(['Tap test', t.taps + ' taps' + (base ? ' (' + (t.taps >= base ? '+' : '−') + pctTxt(t.taps / base - 1) + ')' : '')]); }
  return out;
}
function renderCnsExtras(){
  const box = $('cnsExtra'); if (!box) return; box.replaceChildren();
  const b = bsToday(S.sel);
  if (b) { const r = bsResult(b); box.appendChild(el('p', 'muted', 'Bar speed ' + fmtShort(b.date) + ': ' + Number(b.mean_velocity).toFixed(2) + ' m/s' + (r.d != null ? ', ' + pctTxt(r.d) + (r.d < 0 ? ' slower' : ' faster') + ' than usual, ' + BS_CALL[r.call][0] : ', building baseline'))); }
  const t = tapLine(S.sel); if (t) box.appendChild(el('p', 'muted', t));
}

/* ---------- render everything in this module ---------- */

/* ═════ Lift video analysis (src/lift.js, loaded on demand) ═════ */
function mountLift(){
  const box = $('laBody'); if (!box || box.dataset.ready || !window.MyoLiftImport) return;
  box.dataset.ready = '1';
  const getToken = async () => { const c = sbClient(); if (!c) return null; const s = (await c.auth.getSession()).data.session; return s ? s.access_token : null; };
  window.MyoLiftImport().then(m => m.mount(box, {getToken})).catch(() => { box.dataset.ready = ''; box.textContent = 'Lift video analysis couldn’t load. Reload the page to try again.'; });
}
function renderSession(){
  mountLift();
  renderBudget(); renderConfidence(); renderTap(); renderCnsExtras(); renderConfTrend();
  // the busy parts keep their in-progress state; only redraw them when nothing is being marked or played
  if (!BS.file) renderBarSpeed();
  if (!RT) renderRoutine();
  if (!BR) renderMissed();
  renderArousal();
}
renderBarSpeed(); renderRoutine(); renderMissed();
