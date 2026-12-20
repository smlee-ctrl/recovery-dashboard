// Lift video analysis (Training, Session mode). Reads a side-view set video frame by frame, tracks the shoulder,
// elbow, wrist, hip, knee and ankle on the side facing the camera, finds every rep and measures it.
// Tracking runs in the browser with MediaPipe Pose Landmarker, so the video never leaves the device.
// If MediaPipe can't load, 30 still frames go to /api/pose, where Claude places the joints (needs sign-in).
// Imported with import() when the Session panel first draws, like body3d.js; MediaPipe itself loads on the first video.

const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task';
export const JOINTS = ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'];
const MP_IDX = {left: [11, 13, 15, 23, 25, 27], right: [12, 14, 16, 24, 26, 28]};
// Segment lengths as a share of standing height (Winter, Biomechanics and Motor Control of Human Movement):
// upper arm .186, forearm .146, thigh .245, shank .246. Their sum in pixels sets the inches scale.
const SEG_SHARE = .186 + .146 + .245 + .246;
const MIN_VIS = .5, FALLBACK_FRAMES = 30, MAX_SECONDS = 60, MAX_FPS = 60;
const IN_TO_M = .0254;

/* ---------- small helpers ---------- */
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + ' timed out')), ms))]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const median = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const pct = (a, q) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))] : NaN; };
// angle at b between b→a and b→c, in degrees (180 = straight)
export function jointAngle(a, b, c){
  const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
  const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1);
  return Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
}
// trunk lean: the hip-to-shoulder line measured from vertical (0 = upright, 90 = flat)
const leanAngle = (hip, sh) => Math.atan2(Math.abs(sh[0] - hip[0]), hip[1] - sh[1]) * 180 / Math.PI;

/* ---------- video ---------- */
function openVideo(url, host){
  return new Promise((res, rej) => {
    const v = mk('video', 'la-hidden'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    host.appendChild(v);   // kept in the page (invisible) so frame callbacks fire in every browser
    v.onloadeddata = () => res(v);
    v.onerror = () => rej(new Error('This browser can’t read that video. Try an MP4 or MOV file.'));
  });
}
function seek(v, t){
  return new Promise(res => {
    let done = false; const fin = () => { if (done) return; done = true; v.removeEventListener('seeked', fin); res(); };
    v.addEventListener('seeked', fin); setTimeout(fin, 3000); v.currentTime = t;
  });
}
// the file's frame rate, from the gaps between frames while it plays for a moment
async function frameRate(v){
  if (!v.requestVideoFrameCallback) return 30;
  const ts = [];
  await new Promise(res => {
    const tick = (now, m) => { ts.push(m.mediaTime); if (ts.length < 16) v.requestVideoFrameCallback(tick); else res(); };
    v.requestVideoFrameCallback(tick); v.play().catch(res); setTimeout(res, 3000);
  });
  v.pause();
  const gaps = ts.slice(1).map((t, i) => t - ts[i]).filter(g => g > .003 && g < .25);
  if (gaps.length < 4) return 30;
  const fps = 1 / pct(gaps, .25);   // the shorter gaps: playback can skip frames, never add them
  return [24, 25, 30, 48, 50, 60, 120, 240].reduce((a, b) => Math.abs(b - fps) < Math.abs(a - fps) ? b : a);
}
function frameCanvas(v, maxSide){
  const k = Math.min(1, maxSide / Math.max(v.videoWidth, v.videoHeight));
  const c = mk('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
  return c;
}

/* ---------- tracking: MediaPipe in the browser ---------- */
let landmarkerP = null;
function mpLandmarker(){
  return landmarkerP = landmarkerP || (async () => {
    const vision = await withTimeout(import(MP + '/vision_bundle.mjs'), 30000, 'Loading the pose library');
    const files = await vision.FilesetResolver.forVisionTasks(MP + '/wasm');
    const make = delegate => vision.PoseLandmarker.createFromOptions(files, {
      baseOptions: {modelAssetPath: MODEL, delegate}, runningMode: 'VIDEO', numPoses: 1,
      minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5});
    try { return await withTimeout(make('GPU'), 40000, 'Starting the pose model'); }
    catch (e) { return await withTimeout(make('CPU'), 40000, 'Starting the pose model'); }
  })().catch(e => { landmarkerP = null; throw e; });
}
async function trackMediaPipe(v, fps, onProgress, stop){
  const lm = await mpLandmarker();
  const n = Math.max(1, Math.floor(v.duration * fps));
  const c = frameCanvas(v, 960), g = c.getContext('2d', {willReadFrequently: false});
  const W = v.videoWidth, H = v.videoHeight, frames = [];
  for (let i = 0; i < n; i++) {
    if (stop.now) throw new Error('stopped');
    const t = Math.min(v.duration - .001, (i + .5) / fps);
    await seek(v, t); g.drawImage(v, 0, 0, c.width, c.height);
    const r = lm.detectForVideo(c, Math.round(t * 1000) + i);   // timestamps must keep rising
    const L = r.landmarks && r.landmarks[0];
    let pose = null;
    if (L) {
      pose = {};
      for (const side of ['left', 'right']) {
        pose[side] = {};
        JOINTS.forEach((j, k) => { const p = L[MP_IDX[side][k]]; pose[side][j] = [p.x * W, p.y * H, p.visibility ?? 1]; });
      }
    }
    frames.push({t, pose});
    if (i % 8 === 0) { onProgress((i + 1) / n, `Tracking frame ${i + 1} of ${n}`); await new Promise(r => setTimeout(r, 0)); }
  }
  return {frames, fps, method: 'mediapipe'};
}

/* ---------- tracking fallback: 30 still frames, joints placed by Claude ---------- */
async function trackClaude(v, getToken, onProgress, stop){
  const token = await getToken();
  if (!token) throw new Error('The pose library couldn’t load here, and the backup (sending 30 still frames to Claude) needs you to sign in. Sign in and try again.');
  const n = FALLBACK_FRAMES, step = v.duration / n, c = frameCanvas(v, 640), g = c.getContext('2d'), frames = [], shots = [];
  for (let i = 0; i < n; i++) {
    if (stop.now) throw new Error('stopped');
    const t = Math.min(v.duration - .001, (i + .5) * step);
    await seek(v, t); g.drawImage(v, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', .7); shots.push(url);
    frames.push({t, pose: null});
    onProgress((i + 1) / n * .3, `Pulling still frame ${i + 1} of ${n}`);
  }
  onProgress(.35, 'Finding the joints in 30 frames (this takes about a minute)');
  const resp = await fetch('/api/pose', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + token},
    body: JSON.stringify({frames: shots.map((u, i) => ({t: Math.round(frames[i].t * 1000) / 1000, data: u.split(',')[1]}))})});
  const out = await resp.json().catch(() => ({}));
  if (!resp.ok || out.error) throw new Error(out.error || 'The joint finder didn’t answer. Try again.');
  const W = v.videoWidth, H = v.videoHeight;
  (out.frames || []).forEach(f => {
    const fr = frames[f.index]; if (!fr || !f.found) return;
    const side = {}; JOINTS.forEach(j => { const p = f[j]; side[j] = [p.x * W, p.y * H, p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 ? 1 : 0]; });
    fr.pose = {[f.side === 'right' ? 'right' : 'left']: side};
  });
  return {frames, fps: n / v.duration, method: 'claude', shots};
}

/* ---------- analysis ---------- */
// Linear fill across short gaps (a few dropped frames), centred moving average to take out jitter.
function fillGaps(a, maxGap){
  const out = a.slice();
  for (let i = 0; i < out.length; i++) {
    if (out[i] != null) continue;
    let j = i; while (j < out.length && out[j] == null) j++;
    if (i > 0 && j < out.length && j - i <= maxGap) for (let k = i; k < j; k++) out[k] = out[i - 1] + (out[j] - out[i - 1]) * (k - i + 1) / (j - i + 1);
    i = j;
  }
  return out;
}
function smooth(a, r){
  if (r < 1) return a.slice();
  return a.map((x, i) => { if (x == null) return null; let s = 0, c = 0; for (let k = i - r; k <= i + r; k++) if (a[k] != null) { s += a[k]; c++; } return s / c; });
}
const argBest = (a, from, to, better) => { let b = -1; for (let i = Math.max(0, from); i <= Math.min(a.length - 1, to); i++) if (a[i] != null && (b < 0 || better(a[i], a[b]))) b = i; return b; };

export function analyze(track, heightIn){
  const {frames, fps} = track, n = frames.length;
  const score = s => frames.reduce((a, f) => a + (f.pose && f.pose[s] ? JOINTS.reduce((b, j) => b + f.pose[s][j][2], 0) : 0), 0);
  const side = score('left') >= score('right') ? 'left' : 'right';
  const raw = frames.map(f => { const p = f.pose && f.pose[side]; return p && JOINTS.every(j => p[j][2] >= MIN_VIS) ? p : null; });
  const tracked = raw.filter(Boolean).length;
  const res = {side, tracked, total: n, fps, method: track.method, raw, reps: [], t: frames.map(f => f.t)};
  if (tracked < Math.max(3, n * .3)) { res.problem = 'The body wasn’t found in enough frames. Film from the side with your whole body in view.'; return res; }

  // per-joint x and y series, gaps filled, jitter smoothed (about ±50 ms; none for the 30-frame fallback)
  const gap = Math.max(2, Math.round(fps * .25)), r = fps >= 20 ? Math.round(fps * .05) : 0;
  const P = {};
  JOINTS.forEach(j => { P[j] = [0, 1].map(d => smooth(fillGaps(raw.map(p => p ? p[j][d] : null), gap), r)); });
  const at = (j, i) => P[j][0][i] == null || P[j][1][i] == null ? null : [P[j][0][i], P[j][1][i]];

  // inches scale from the athlete's own limb lengths
  const limb = raw.map(p => p ? dist(p.shoulder, p.elbow) + dist(p.elbow, p.wrist) + dist(p.hip, p.knee) + dist(p.knee, p.ankle) : NaN);
  const pxPerIn = median(limb) / (SEG_SHARE * heightIn);
  res.pxPerIn = pxPerIn;

  // the bar follows the hands: bar height in inches = how far the wrist is above the frame's bottom edge
  const yMax = Math.max(...P.wrist[1].filter(x => x != null));
  const h = P.wrist[1].map(y => y == null ? null : (yMax - y) / pxPerIn);
  const dt = 1 / fps;
  const vel = h.map((x, i) => (h[i - 1] == null || h[i + 1] == null) ? null : (h[i + 1] - h[i - 1]) / (2 * dt));   // inches per second, up is positive
  res.h = h;

  // reps: hysteresis between 35% and 65% of the bar's range, so a wobble at the top or bottom isn't a rep
  const lo5 = pct(h, .05), hi95 = pct(h, .95), R = hi95 - lo5;
  if (!(R >= 4)) { res.problem = 'The bar moved less than 4 inches, so no reps were found.'; return res; }
  const lo = lo5 + .35 * R, hi = lo5 + .65 * R, segs = [];
  let state = null, s0 = 0;
  h.forEach((x, i) => {
    if (x == null) return;
    if (x < lo && state !== 'down') { state = 'down'; s0 = i; }
    else if (x > hi && state === 'down') { segs.push([s0, i]); state = 'up'; }
    else if (x > hi && state == null) state = 'up';
  });
  // The bar counts as moving above 0.06 m/s (about 2.4 in/s), the usual threshold in bar-speed tracking.
  // The way up runs from the last still frame before the fastest point to the first still frame after it.
  const still = .06 / IN_TO_M;
  const moving = (i, dir) => vel[i] != null && vel[i] * dir > still;
  let prevTop = 0;
  segs.forEach(([s, e], k) => {
    const b = argBest(h, s, e, (a, c) => a < c);
    const nextLimit = k + 1 < segs.length ? segs[k + 1][0] : n - 1;
    const top = argBest(h, b, nextLimit, (a, c) => a > c);
    const t0 = argBest(h, prevTop, b, (a, c) => a > c);
    if (b < 0 || top < 0) return;
    const pk = argBest(vel, b, top, (a, c) => a > c);
    if (pk < 0) return;
    let cs = pk; while (cs > b && moving(cs - 1, 1)) cs--;        // where the bar starts rising (after any pause at the bottom)
    if (cs > b) cs--;
    let ce = pk; while (ce < top && moving(ce + 1, 1)) ce++;      // where it stops at lockout
    if (ce < top) ce++;
    let start = cs;                                                 // a rep that starts on the floor (deadlift) has no way down
    if (t0 >= 0 && h[t0] >= hi) { start = t0; while (start < b && !moving(start + 1, -1)) start++; }
    const travel = h[top] - h[b];
    if (travel < 4 || ce <= cs) return;
    const peak = vel[pk];
    const avg = (h[ce] - h[cs]) / ((ce - cs) * dt);
    let lean = 0; for (let i = start; i <= ce; i++) { const hp = at('hip', i), sh = at('shoulder', i); if (hp && sh) lean = Math.max(lean, leanAngle(hp, sh)); }
    const ang = (i, a, m, c) => { const A = at(a, i), M = at(m, i), C = at(c, i); return A && M && C ? jointAngle(A, M, C) : null; };
    res.reps.push({
      bottom: b, top, start, cs, ce,
      travelIn: travel, peakMs: peak * IN_TO_M, avgMs: avg * IN_TO_M, timeS: (ce - start) * dt,
      kneeBottom: ang(b, 'hip', 'knee', 'ankle'), kneeTop: ang(top, 'hip', 'knee', 'ankle'),
      elbowBottom: ang(b, 'shoulder', 'elbow', 'wrist'), elbowTop: ang(top, 'shoulder', 'elbow', 'wrist'),
      leanDeg: lean,
    });
    prevTop = top;
  });
  if (res.reps.length >= 2) {
    const f = res.reps[0], l = res.reps[res.reps.length - 1];
    res.loss = {peak: (f.peakMs - l.peakMs) / f.peakMs * 100, avg: (f.avgMs - l.avgMs) / f.avgMs * 100};
  }
  if (!res.reps.length) res.problem = 'No full reps were found. Film the whole set from the side, from lockout to lockout.';
  return res;
}

/* ---------- drawing the joints on a frame ---------- */
function drawPose(canvas, img, p, sx, sy){
  const g = canvas.getContext('2d');
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  if (!p) return;
  const q = j => [p[j][0] * sx, p[j][1] * sy], w = Math.max(2, canvas.width / 240);
  g.lineCap = 'round'; g.lineJoin = 'round';
  [['shoulder', 'elbow', 'wrist'], ['shoulder', 'hip', 'knee', 'ankle']].forEach(chain => {
    g.beginPath(); chain.forEach((j, i) => { const [x, y] = q(j); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = w * 2.4; g.stroke();
    g.strokeStyle = '#91d5b0'; g.lineWidth = w * 1.4; g.stroke();
  });
  JOINTS.forEach(j => { const [x, y] = q(j); g.beginPath(); g.arc(x, y, w * 2.2, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = w; g.strokeStyle = '#1f2a24'; g.stroke(); });
}
function pickFrames(res){
  const reps = res.reps;
  if (reps.length) {
    const a = reps[0], z = reps[reps.length - 1];
    return [[a.start, 'Rep 1, start'], [a.bottom, 'Rep 1, bottom'], reps.length > 1 ? [z.bottom, `Rep ${reps.length}, bottom`] : [a.top, 'Rep 1, top']];
  }
  const ok = res.raw.map((p, i) => p ? i : -1).filter(i => i >= 0);
  return ok.length ? [0, .5, 1].map(q => [ok[Math.round(q * (ok.length - 1))], 'Frame']) : [];
}

/* ---------- panel ---------- */
const HKEY = 'myo.heightIn';
const f1 = x => x == null || !Number.isFinite(x) ? '–' : x.toFixed(1);
const f2 = x => x == null || !Number.isFinite(x) ? '–' : x.toFixed(2);
const deg = x => x == null || !Number.isFinite(x) ? '–' : Math.round(x) + '°';

export function mount(box, opts){
  const getToken = opts.getToken || (async () => null);
  box.replaceChildren();
  const row = mk('div', 'sx-row');
  const pick = mk('input'); pick.type = 'file'; pick.accept = 'video/*'; pick.className = 'la-file'; pick.id = 'laFile';
  const pickBtn = mk('label', 'pill la-pick', 'Choose a side-view video'); pickBtn.htmlFor = 'laFile';
  const hIn = mk('input'); hIn.type = 'number'; hIn.min = '48'; hIn.max = '90'; hIn.step = '0.5'; hIn.inputMode = 'decimal';
  hIn.value = localStorage.getItem(HKEY) || '68';
  hIn.oninput = () => { if (Number(hIn.value) >= 48) localStorage.setItem(HKEY, hIn.value); };
  const hLab = mk('label', 'field'); hLab.append(document.createTextNode('Your height (in)'), hIn);
  row.append(hLab);
  const actions = mk('div', 'la-actions'); actions.append(pick, pickBtn);
  const stopBtn = mk('button', 'pill', 'Stop'); stopBtn.type = 'button'; stopBtn.hidden = true; actions.append(stopBtn);
  const status = mk('p', 'msgline'); status.setAttribute('aria-live', 'polite');
  const bar = mk('div', 'la-progress'); const fill = mk('span'); bar.append(fill); bar.hidden = true;
  const out = mk('div', 'la-out');
  const host = mk('div', 'la-host');
  box.append(row, actions, bar, status, out, host);

  let stop = {now: false};
  stopBtn.onclick = () => { stop.now = true; };
  pick.onchange = async () => {
    const file = pick.files && pick.files[0]; pick.value = '';
    if (!file) return;
    const heightIn = Number(hIn.value);
    if (!(heightIn >= 48 && heightIn <= 90)) { status.className = 'msgline err'; status.textContent = 'Enter your height in inches (48 to 90). It sets the inch scale.'; hIn.focus(); return; }
    stop = {now: false}; out.replaceChildren(); host.replaceChildren(); status.className = 'msgline';
    pickBtn.classList.add('la-busy'); stopBtn.hidden = false; bar.hidden = false; fill.style.width = '0%';
    const prog = (f, msg) => { fill.style.width = Math.round(f * 100) + '%'; if (msg) status.textContent = msg; };
    const url = URL.createObjectURL(file);
    try {
      prog(0, 'Opening the video');
      const v = await openVideo(url, host);
      if (!(v.duration > 0) || v.duration > MAX_SECONDS) throw new Error(`Use a video up to ${MAX_SECONDS} seconds long.`);
      let fps = Math.min(MAX_FPS, await frameRate(v));
      let track, note = '';
      try {
        prog(0, 'Loading the pose library');
        await mpLandmarker();
        track = await trackMediaPipe(v, fps, prog, stop);
      } catch (e) {
        if (e.message === 'stopped') throw e;
        console.warn('lift: MediaPipe unavailable, using 30 still frames', e);
        note = 'The pose library couldn’t load in this browser, so 30 still frames were used instead. Speeds are rough at 2 frames a second.';
        track = await trackClaude(v, getToken, prog, stop);
      }
      prog(1, 'Measuring reps');
      const res = analyze(track, heightIn);
      await renderResult(out, res, track, v, note);
      status.textContent = '';
    } catch (e) {
      status.className = 'msgline err';
      status.textContent = e.message === 'stopped' ? 'Stopped.' : e.message || 'Something went wrong reading that video.';
    } finally {
      URL.revokeObjectURL(url); host.replaceChildren();
      pickBtn.classList.remove('la-busy'); stopBtn.hidden = true; bar.hidden = true;
    }
  };
}

export async function renderResult(out, res, track, v, note){
  const how = res.method === 'mediapipe' ? 'MediaPipe Pose' : 'Claude on 30 still frames';
  const sum = mk('p', 'la-sum');
  sum.textContent = `Tracked ${res.tracked} of ${res.total} frames (${res.method === 'mediapipe' ? res.fps + ' fps, ' : ''}${v.duration.toFixed(1)} s) with ${how}, ${res.side} side. Found ${res.reps.length} ${res.reps.length === 1 ? 'rep' : 'reps'}.`;
  out.append(sum);
  if (note) out.append(mk('p', 'muted', note));

  // three frames with the joints drawn on, so the tracking can be checked by eye
  const grid = mk('div', 'la-frames');
  for (const [i, label] of pickFrames(res)) {
    if (i == null || i < 0) continue;
    const fig = mk('figure'), c = frameCanvas(v, 720);
    let img = v;
    if (track.shots) { img = new Image(); img.src = track.shots[i]; await img.decode(); }
    else await seek(v, track.frames[i].t);
    drawPose(c, img, res.raw[i], c.width / v.videoWidth, c.height / v.videoHeight);
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${label}, ${track.frames[i].t.toFixed(2)} s, with tracked joints`);
    fig.append(c, mk('figcaption', null, `${label}, ${track.frames[i].t.toFixed(2)} s${res.raw[i] ? '' : ', not tracked'}`));
    grid.append(fig);
  }
  out.append(grid);

  if (res.problem) { out.append(mk('p', 'msgline err', res.problem)); return; }
  const wrap = mk('div', 'la-tablewrap'), t = mk('table', 'la-table');
  const head = ['Rep', 'Bar travel (in)', 'Top speed up (m/s)', 'Avg speed up (m/s)', 'Rep time (s)', 'Knee, bottom', 'Knee, top', 'Elbow, bottom', 'Elbow, top', 'Back lean'];
  const thead = mk('thead'), hr = mk('tr'); head.forEach(x => { const th = mk('th', null, x); th.scope = 'col'; hr.append(th); }); thead.append(hr);
  const tb = mk('tbody');
  res.reps.forEach((r, k) => {
    const tr = mk('tr');
    [String(k + 1), f1(r.travelIn), f2(r.peakMs), f2(r.avgMs), f2(r.timeS), deg(r.kneeBottom), deg(r.kneeTop), deg(r.elbowBottom), deg(r.elbowTop), deg(r.leanDeg)]
      .forEach((x, j) => { const td = mk(j ? 'td' : 'th', null, x); if (!j) td.scope = 'row'; tr.append(td); });
    tb.append(tr);
  });
  const lr = mk('tr', 'la-loss');
  const lossCell = x => x >= 0 ? Math.round(x) + '%' : Math.round(-x) + '% faster';
  const th = mk('th', null, `Speed lost, rep 1 to ${res.reps.length}`); th.scope = 'row';
  lr.append(th, mk('td'), mk('td', null, res.loss ? lossCell(res.loss.peak) : '–'), mk('td', null, res.loss ? lossCell(res.loss.avg) : '–'));
  for (let i = 0; i < 6; i++) lr.append(mk('td'));
  tb.append(lr);
  t.append(thead, tb); wrap.append(t); out.append(wrap);
  out.append(mk('p', 'muted', 'The bar is tracked from your wrist. Inches are scaled from your height and limb lengths, so treat them as estimates. Angles: 180° is straight; back lean is the most your torso tipped from vertical during the rep. Rep time runs from leaving the top to locking out again.'));
}
