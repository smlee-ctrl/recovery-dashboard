// ═══════════ You and its pages: devices, Google Sheets and Docs, calendar, goals, notifications, privacy, membership ═══════════
// Inserted by build.sh after plan.js (the @@YOU@@ marker), inside app.js's closure.
// Figma 1:1249 (You), 1:1175 (Devices & data), 1:1225 (Calendar), 1:1297 (Google Sheets).
// Google features use the browser's Google sign-in (RD_CONFIG.googleClientId). Until a client ID is set, each one
// offers a file instead: a CSV for the training log, a .docx for the weekly summary, an .ics for the calendar.

const PAGE = {id: null};
const PAGES = {devices: 'Devices & data', gsheets: 'Google Sheets', calendar: 'Calendar', goals: 'Goals', notify: 'Notifications', privacy: 'Privacy', member: 'Membership'};
function openPage(id){ PAGE.id = PAGES[id] ? id : 'devices'; VIEW_BACK.page = 'you'; setView('page'); }
function pageHeading(){ return PAGES[PAGE.id] || ''; }
const gReady = () => !!googleClientId();
const chev = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'chev'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'; return s; };
const YICO = {
  watch: '<rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6V3h6v3M9 18v3h6v-3"/>',
  band: '<rect x="8" y="3" width="8" height="18" rx="4"/><path d="M12 9v6"/>',
  ring: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3.5"/>',
  heart: SESS_ICO.heart, sheet: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>', cal: SESS_ICO.cal,
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  phone: '<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M10 18h4"/>'
};
const yico = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + YICO[k] + '</svg>';
function pill(text, cls){ return el('span', 'pl-badge ' + (cls || ''), text); }
function rowBtn(ico, title, sub, aside, onclick){
  const b = el(onclick ? 'button' : 'div', 'pg-row'); if (onclick) { b.type = 'button'; b.onclick = onclick; }
  const i = el('span', 'td-sessico'); i.innerHTML = yico(ico);
  const t = el('span', 'pl-text'); t.append(el('b', null, title)); if (sub) t.append(el('span', null, sub));
  b.append(i, t); if (aside) b.append(aside); if (onclick && !(aside && aside.tagName === 'BUTTON')) b.append(chev());
  return b;
}
function group(label, ...kids){ const g = el('div', 'pg-group'); if (label) g.append(el('h2', 'pg-label', label)); const c = el('div', 'glass dense card pg-card'); c.append(...kids.filter(Boolean)); g.append(c); return g; }
function toggleRow(title, sub, on, onchange, disabled){
  const r = el('div', 'pg-row'), t = el('span', 'pl-text'); t.append(el('b', null, title)); if (sub) t.append(el('span', null, sub));
  const sw = el('button', 'my-switch'); sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(!!on)); sw.setAttribute('aria-label', title); sw.disabled = !!disabled; sw.append(el('i'));
  sw.onclick = () => { const v = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', String(v)); onchange(v); };
  r.append(t, sw); return r;
}
function msgEl(id){ const m = el('p', 'msgline'); m.id = id; m.setAttribute('aria-live', 'polite'); return m; }
function download(name, text, type){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

// ---------- Google: one token, more scopes as features need them ----------
const GS = {files: 'https://www.googleapis.com/auth/drive.file', busy: 'https://www.googleapis.com/auth/calendar.freebusy', cal: 'https://www.googleapis.com/auth/calendar.app.created'};
GOOGLE.scopes = GOOGLE.scopes || new Set();
async function googleTokenFor(scope){
  if (!googleClientId()) throw new Error('Google sign-in isn’t set up for this site yet.');
  if (googleReady() && GOOGLE.scopes.has(scope)) return GOOGLE.token;
  await loadGis();
  const want = [...new Set([...GOOGLE.scopes, scope])].join(' ');
  const client = google.accounts.oauth2.initTokenClient({client_id: googleClientId(), scope: want, include_granted_scopes: true, callback: () => {}});
  return new Promise((ok, no) => {
    client.callback = r => {
      if (!r || !r.access_token) return no(new Error('Google didn’t give access.'));
      if (google.accounts.oauth2.hasGrantedAllScopes && !google.accounts.oauth2.hasGrantedAllScopes(r, scope)) return no(new Error('Google access was given without the permission Myo needs for this. Try again and leave it ticked.'));
      GOOGLE.token = r.access_token; GOOGLE.exp = Date.now() + (r.expires_in || 3600) * 1000; want.split(' ').forEach(s => GOOGLE.scopes.add(s)); ok(r.access_token);
    };
    client.error_callback = e => no(new Error(e && e.type === 'popup_closed' ? 'The Google window was closed before you allowed access.' : 'Google sign-in didn’t finish.'));
    client.requestAccessToken({prompt: GOOGLE.token ? '' : 'consent'});
  });
}
async function gfetch(scope, url, opts = {}){
  const r = await fetch(url, {...opts, headers: {...(opts.headers || {}), authorization: 'Bearer ' + await googleTokenFor(scope)}});
  if (r.status === 401) { GOOGLE.token = null; GOOGLE.scopes.clear(); throw new Error('Your Google access expired. Try again to refresh it.'); }
  if (!r.ok) { let m = ''; try { m = (await r.json()).error.message; } catch (e) {} throw new Error('Google said no (' + r.status + ')' + (m ? ': ' + m : '.')); }
  return r.status === 204 ? null : r.json();
}

// ---------- the training log: Google Sheets, or a CSV ----------
const LOG_HEAD = ['Date', 'Session', 'Duration (min)', 'Avg heart rate', 'Readiness', 'Notes'];
const LOG_COLS = [['Date', 'A'], ['Session', 'B'], ['Duration', 'C'], ['Avg heart rate', 'D'], ['Readiness', 'E'], ['Notes', 'F']];
function logRowOf(w){
  const r = BYDATE[w.date];
  const notes = (w.entries || []).map(x => (EXNAME[x.ex] ? (typeof exName === 'function' ? exName(x.ex) : EXNAME[x.ex]) : x.ex) + ' ' + (x.sets || 1) + '×' + (x.reps || '') + (x.load ? ' @ ' + x.load + ' kg' : '')).join('; ');
  return [w.date, w.name || (w.kind === 'strength' ? 'Strength' : 'Workout'), w.minutes || '', w.hr || '', r && r.recovery != null ? r.recovery : '', notes];
}
const csvCell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function trainingCsv(){
  const ws = S.logs.workouts.filter(w => w.source !== 'gsheet').slice().sort((a, b) => a.date < b.date ? -1 : 1);
  return [LOG_HEAD].concat(ws.map(logRowOf)).map(r => r.map(csvCell).join(',')).join('\n') + '\n';
}
async function gsheetCreate(){
  const P = PL; const res = await gfetch(GS.files, 'https://sheets.googleapis.com/v4/spreadsheets', {method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({properties: {title: 'Myo training log'}, sheets: [{properties: {title: 'Log'}}]})});
  P.gsheet = {id: res.spreadsheetId, name: 'Myo training log', write: true, read: true, rows: 1, seen: [], at: new Date().toISOString()};
  const ws = S.logs.workouts.filter(w => w.source !== 'gsheet').slice().sort((a, b) => a.date < b.date ? -1 : 1);
  await gsheetAppend([LOG_HEAD].concat(ws.map(logRowOf)), true);
  plSave();
}
async function gsheetAppend(values, raw){
  const g = PL.gsheet; if (!g || !g.id) return;
  await gfetch(GS.files, 'https://sheets.googleapis.com/v4/spreadsheets/' + g.id + '/values/Log!A1:F1:append?valueInputOption=' + (raw ? 'RAW' : 'USER_ENTERED') + '&insertDataOption=INSERT_ROWS',
    {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({values})});
  g.rows = (g.rows || 0) + values.length; g.at = new Date().toISOString(); plSave();
}
// rows you type into the sheet yourself come back as sessions; Myo's own rows are skipped by their key
async function gsheetRead(){
  const g = PL.gsheet; if (DEMO.on || !g || !g.id || !g.read || !gReady() || !googleReady()) return 0;
  const res = await gfetch(GS.files, 'https://sheets.googleapis.com/v4/spreadsheets/' + g.id + '/values/Log!A2:F');
  const mine = new Set(S.logs.workouts.map(w => w.date + '|' + (w.name || ''))), seen = new Set(g.seen || []); let n = 0;
  for (const r of res.values || []) {
    const [date, name, mins, hr, , notes] = r, key = date + '|' + name;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !name || mine.has(key) || seen.has(key)) continue;
    await addLog('workouts', {date, kind: /strength|lift|gym|upper|lower|push|pull|leg/i.test(name) ? 'strength' : 'cardio', name: String(name).slice(0, 60), source: 'gsheet', minutes: +mins || null, hr: +hr || null, effort: null, entries: [], note: notes ? String(notes).slice(0, 300) : undefined});
    seen.add(key); n++;
  }
  g.seen = [...seen].slice(-500); g.readAt = new Date().toISOString(); plSave();
  return n;
}
setInterval(() => { gsheetRead().catch(() => {}); }, 15 * 60 * 1000);
// after each session you save, a new row (when writing is on)
const _addLog = addLog;
addLog = async function(kind, data){
  await _addLog(kind, data);
  if (kind === 'workouts' && data.source !== 'gsheet' && PL.gsheet && PL.gsheet.write && gReady() && googleReady()) gsheetAppend([logRowOf(data)]).catch(() => {});
};

// ---------- weekly summary: a Google Doc, or a .docx ----------
function weekSummary(){
  const ds = weekDates(), st = weekStats(), rs = ds.map(d => BYDATE[d]).filter(Boolean);
  const avgOfK = k => { const v = rs.map(r => r[k]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const lines = [['Week', dDay(ds[0]) + ' – ' + dDay(ds[6])], ['Sessions', hasPlan() ? st.done + ' of ' + st.total + ' planned' : nOf(ds.reduce((a, d) => a + loggedOn(d).length, 0), 'session')],
    ['Average readiness', avgOfK('recovery') != null ? Math.round(avgOfK('recovery')) + '%' : '—'], ['Average HRV', avgOfK('hrv') != null ? Math.round(avgOfK('hrv')) + ' ms' : '—'],
    ['Average sleep', avgOfK('asleep') != null ? hm(avgOfK('asleep')) : '—'], ['Day streak', String(streakDays())]];
  const days = ds.map(d => { const x = dayInfo(d); return [dShort(d), x ? x.name + (x.status && BADGE[x.status] ? ' · ' + BADGE[x.status] : '') : (loggedOn(d).map(w => w.name).join(', ') || '—')]; });
  return {title: 'Myo weekly summary · ' + dDay(ds[0]) + ' – ' + dDay(ds[6]), lines, days};
}
const escH = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
async function exportSummary(){
  const w = weekSummary();
  const html = '<h1>' + escH(w.title) + '</h1>' + w.lines.map(([k, v]) => '<p><b>' + escH(k) + ':</b> ' + escH(v) + '</p>').join('') + '<h2>Day by day</h2>' + w.days.map(([k, v]) => '<p><b>' + escH(k) + '</b> ' + escH(v) + '</p>').join('') + '<p><i>From Myo. Patterns from your own data, not medical advice.</i></p>';
  if (gReady()) {
    const b = 'myo' + Date.now(), meta = {name: w.title, mimeType: 'application/vnd.google-apps.document'};
    const body = '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + b + '\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n' + html + '\r\n--' + b + '--';
    const res = await gfetch(GS.files, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {method: 'POST', headers: {'content-type': 'multipart/related; boundary=' + b}, body});
    return {link: res.webViewLink};
  }
  if (!window.JSZip) throw new Error('The file builder didn’t load. Check your connection and try again.');
  const p = t => '<w:p><w:r><w:t xml:space="preserve">' + escH(t) + '</w:t></w:r></w:p>', pb = (k, v) => '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">' + escH(k) + ' </w:t></w:r><w:r><w:t xml:space="preserve">' + escH(v) + '</w:t></w:r></w:p>';
  const doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
    + '<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="36"/></w:rPr><w:t>' + escH(w.title) + '</w:t></w:r></w:p>'
    + w.lines.map(([k, v]) => pb(k + ':', v)).join('') + p('') + '<w:p><w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t>Day by day</w:t></w:r></w:p>' + w.days.map(([k, v]) => pb(k, v)).join('')
    + p('') + p('From Myo. Patterns from your own data, not medical advice.') + '</w:body></w:document>';
  const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/document.xml', doc);
  const blob = await z.generateAsync({type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Myo weekly summary ' + weekDates()[0] + '.docx'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  return {file: true};
}

// ---------- calendar: Google free/busy, a Myo calendar for sessions, or .ics files ----------
async function gcalFetch(){
  const from = addDays(TODAY, -42), to = addDays(TODAY, 14);
  const res = await gfetch(GS.busy, 'https://www.googleapis.com/calendar/v3/freeBusy', {method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({timeMin: new Date(dayStartMs(from)).toISOString(), timeMax: new Date(dayEndMs(to)).toISOString(), items: [{id: 'primary'}]})});
  const busy = ((res.calendars && res.calendars.primary && res.calendars.primary.busy) || []).map(b => ({s: Date.parse(b.start), e: Date.parse(b.end)})).filter(x => x.e > x.s).sort((a, b) => a.s - b.s);
  CAL.live = {events: busy, from, to, google: true}; CAL.liveAt = Date.now(); CAL.ver++; CAL.memo.clear();
  if (S.modes.calendar !== 'connect') { S.modes.calendar = 'connect'; syncModes(); savePrefs(); }
  $('calLive').textContent = 'Read ' + nOf(busy.length, 'busy time') + ' from Google Calendar.'; $('calLive').classList.remove('err');
  renderAll();
}
async function gcalCreate(summary, s, e, description){
  let id = PL.gcalId;
  if (!id) { const c = await gfetch(GS.cal, 'https://www.googleapis.com/calendar/v3/calendars', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({summary: 'Myo training', timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone})}); id = PL.gcalId = c.id; plSave(); }
  return gfetch(GS.cal, 'https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(id) + '/events', {method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({summary, description, visibility: 'private', start: {dateTime: new Date(s).toISOString()}, end: {dateTime: new Date(e).toISOString()}})});
}
// this week's planned sessions as an .ics file, for Apple Calendar or anything else
function weekIcs(){
  const z = n => String(n).padStart(2, '0'), stamp = ms => { const d = new Date(ms); return d.getUTCFullYear() + z(d.getUTCMonth() + 1) + z(d.getUTCDate()) + 'T' + z(d.getUTCHours()) + z(d.getUTCMinutes()) + '00Z'; };
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Myo//Training//EN', 'CALSCALE:GREGORIAN'];
  weekDates().filter(d => d >= TODAY).forEach(d => {
    const x = dayInfo(d); if (!x || x.kind === 'rest' || x.status === 'skipped') return;
    const sl = slotFor(d, x.e.mins), s = sl && sl.length ? sl[0].s : dayStartMs(d) + 18 * 3600000, e = s + x.e.mins * 60000;
    out.push('BEGIN:VEVENT', 'UID:myo-' + d + '-' + x.t + '@myo', 'DTSTAMP:' + stamp(Date.now()), 'DTSTART:' + stamp(s), 'DTEND:' + stamp(e), 'SUMMARY:Training', 'DESCRIPTION:' + x.name + ', ' + x.e.mins + ' min (Myo)', 'CLASS:PRIVATE', 'TRANSP:OPAQUE', 'END:VEVENT');
  });
  out.push('END:VCALENDAR'); return out.join('\r\n') + '\r\n';
}

// ---------- Oura and Garmin exports ----------
function parseCsv(text){
  const rows = []; let row = [], cell = '', q = false; const first = text.slice(0, text.indexOf('\n') + 1 || 400), sep = first.includes(',') || !first.includes(';') ? ',' : ';';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
  return rows.filter(r => r.some(v => v.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}
const pick = (o, keys) => { for (const k of keys) { if (o[k] != null && o[k] !== '') return o[k]; } return null; };
const numOf = v => { if (v == null || v === '') return null; const n = Number(String(v).replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? n : null; };
const dayOf = v => { if (!v) return null; const m = String(v).match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0]; const d = new Date(v); return isNaN(d) ? null : localDate(d.getTime()); };
// Oura: readiness, sleep and HRV per day, from the CSV or JSON files in its data export
async function readOura(files){
  const recs = [];
  const take = (name, text) => {
    if (/\.json$/i.test(name)) { let j; try { j = JSON.parse(text); } catch (e) { return; } const walk = (v, tag) => { if (Array.isArray(v)) v.forEach(x => x && typeof x === 'object' && !Array.isArray(x) ? recs.push({tag, ...flat(x)}) : null); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k)); }; walk(j, name); }
    else if (/\.csv$/i.test(name)) parseCsv(text).forEach(r => recs.push({tag: name.toLowerCase(), ...r}));
  };
  const flat = (o, p = '') => Object.entries(o).reduce((a, [k, v]) => { const key = (p + k).toLowerCase(); if (v && typeof v === 'object' && !Array.isArray(v)) Object.assign(a, flat(v, key + '_')); else a[key] = v; return a; }, {});
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) { if (!window.JSZip) throw new Error('The ZIP reader didn’t load. Unzip the export and pick the files instead.'); const z = await JSZip.loadAsync(f); for (const e of Object.values(z.files)) if (!e.dir && /\.(csv|json)$/i.test(e.name)) take(e.name, await e.async('string')); }
    else take(f.name, await f.text());
  }
  const days = {};
  const put = (d, k, v) => { if (!d || v == null) return; (days[d] = days[d] || {})[k] = v; };
  recs.forEach(r => {
    const d = dayOf(pick(r, ['day', 'summary_date', 'date', 'bedtime_end', 'timestamp']));
    const tag = r.tag || '';
    if (/readiness/.test(tag)) put(d, 'recovery', numOf(pick(r, ['score', 'readiness_score'])));
    else put(d, 'recovery', numOf(pick(r, ['readiness_score', 'readiness'])));
    put(d, 'hrv', numOf(pick(r, ['average_hrv', 'hrv_average', 'rmssd', 'hrv'])));
    put(d, 'rhr', numOf(pick(r, ['lowest_heart_rate', 'resting_heart_rate', 'average_resting_heart_rate', 'hr_lowest'])));
    let sl = numOf(pick(r, ['total_sleep_duration', 'total_sleep', 'total']));
    if (sl != null && /sleep/.test(tag + Object.keys(r).join())) { if (sl > 1440) sl = sl / 60; if (sl > 60) put(d, 'asleep', Math.round(sl)); }
    const bt = pick(r, ['bedtime_start']); if (bt && d) { const t = new Date(bt); if (!isNaN(t)) { let h = t.getHours() + t.getMinutes() / 60; if (h >= 12) h -= 24; put(d, 'bed', Math.round(h * 60) / 60); } }
  });
  Object.values(days).forEach(v => { if (v.recovery != null) v.recovery = Math.round(Math.max(0, Math.min(100, v.recovery))); if (v.hrv != null) v.hrv = Math.round(v.hrv); if (v.rhr != null) v.rhr = Math.round(v.rhr); });
  Object.keys(days).forEach(d => { if (!Object.keys(days[d]).length || d > TODAY) delete days[d]; });
  const ds = Object.keys(days).sort();
  if (!ds.length) throw new Error('No readiness, sleep or HRV found. Pick the files from Oura’s data export (CSV or JSON), or the whole ZIP.');
  return {days, workouts: [], from: ds[0], to: ds[ds.length - 1], at: new Date().toISOString()};
}
// Garmin: workouts from Activities.csv (Garmin Connect, Export CSV) or the account export's summarizedActivities JSON
async function readGarmin(files){
  const acts = [];
  for (const f of files) {
    const add = (name, text) => {
      if (/\.csv$/i.test(name)) parseCsv(text).forEach(r => acts.push(r));
      else if (/\.json$/i.test(name)) { try { const j = JSON.parse(text); const list = Array.isArray(j) ? j.flatMap(x => x.summarizedActivitiesExport || [x]) : j.summarizedActivitiesExport || []; list.forEach(a => acts.push({date: a.startTimeLocal ? new Date(a.startTimeLocal).toISOString() : null, activity_type: a.activityType || a.sportType, title: a.name, time: a.duration ? a.duration / 60000 : null, avg_hr: a.avgHr, max_hr: a.maxHr, start_ms: a.startTimeLocal})); } catch (e) {} }
    };
    if (/\.zip$/i.test(f.name)) { if (!window.JSZip) throw new Error('The ZIP reader didn’t load. Export Activities.csv from Garmin Connect instead.'); const z = await JSZip.loadAsync(f); for (const e of Object.values(z.files)) if (!e.dir && (/activities.*\.csv$/i.test(e.name) || /summarizedActivities.*\.json$/i.test(e.name))) add(e.name, await e.async('string')); }
    else add(f.name, await f.text());
  }
  const mins = v => { if (v == null || v === '') return null; if (typeof v === 'number') return Math.round(v); const p = String(v).split(':').map(Number); if (p.length >= 2 && p.every(Number.isFinite)) return Math.round(p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p[0] + p[1] / 60); return Math.round(numOf(v)) || null; };
  const out = acts.map(r => {
    const when = pick(r, ['date', 'start_time', 'begin_timestamp']), d = dayOf(when), t = when ? new Date(String(when).replace(' ', 'T')) : null;
    const type = String(pick(r, ['activity_type', 'type']) || 'Workout'), name = String(pick(r, ['title', 'activity_name']) || type);
    const minutes = mins(pick(r, ['time', 'moving_time', 'elapsed_time', 'duration']));
    return d && minutes ? {date: d, type: type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), name, kind: /strength|weight|gym/i.test(type) ? 'strength' : 'cardio', minutes, hr: numOf(pick(r, ['avg_hr', 'average_heart_rate', 'avg_heart_rate'])), maxHr: numOf(pick(r, ['max_hr', 'max_heart_rate'])),
      start: t && !isNaN(t) ? String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') : null, effort: 5, source: 'garmin', src: 'garmin', device: String(pick(r, ['device', 'device_name', 'product_name', 'manufacturer_product']) || '').trim().slice(0, 60) || null} : null;
  }).filter(Boolean).filter(w => w.date <= TODAY).sort((a, b) => a.date < b.date ? -1 : 1);
  if (!out.length) throw new Error('No activities found. In Garmin Connect, open Activities, choose Export CSV, and pick that file.');
  return {days: {}, workouts: out, from: out[0].date, to: out[out.length - 1].date, at: new Date().toISOString()};
}
function hiddenPicker(id, accept, multiple, onfiles){
  let inp = $(id); if (inp) return inp;
  inp = el('input'); inp.type = 'file'; inp.id = id; inp.accept = accept; inp.multiple = !!multiple; inp.hidden = true; document.body.append(inp);
  inp.addEventListener('change', async () => { const fs = [...inp.files]; inp.value = ''; if (fs.length) await onfiles(fs); });
  return inp;
}
async function importWearable(kind, files){
  const label = kind === 'oura' ? 'Oura' : 'Garmin';
  flash('pageMsg', 'Reading your ' + label + ' export…');
  try {
    const data = kind === 'oura' ? await readOura(files) : await readGarmin(files);
    IMPORT[kind] = data; dataChanged();
    let saved = false; try { saved = await persistSource(kind, data); } catch (e) { flash('pageMsg', 'Imported, but couldn’t save it to your account. It will reset when you reload.', true); return; }
    flash('pageMsg', 'Imported ' + (kind === 'oura' ? nOf(Object.keys(data.days).length, 'day') : nOf(data.workouts.length, 'activity').replace('activitys', 'activities')) + ' from ' + label + (saved ? ', saved to your account.' : '. Sign in to keep it.'));
  } catch (err) { flash('pageMsg', (err && err.message) || 'Couldn’t read that file.', true); }
}
const ouraPick = () => hiddenPicker('ouraFile', '.zip,.csv,.json,application/zip,text/csv,application/json', true, fs => importWearable('oura', fs));
const garminPick = () => hiddenPicker('garminFile', '.zip,.csv,.json,application/zip,text/csv,application/json', true, fs => importWearable('garmin', fs));
async function loadWearables(src){
  for (const k of ['oura', 'garmin']) {
    try { const c = src.collection(k); S.srcCols[k] = c; const s = await c.get(); if (!s.empty && !IMPORT[k]) IMPORT[k] = joinMonths(s.docs.map(d => d.data()), k); } catch (e) {}
  }
  if (IMPORT.oura || IMPORT.garmin) dataChanged();
}

// ---------- reminders, while the app is open ----------
let NOTE_T = [];
function scheduleNotes(){
  NOTE_T.forEach(clearTimeout); NOTE_T = [];
  const N = PL.notify || {}; if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const at = (ms, title, body) => { const w = ms - Date.now(); if (w > 0 && w < 864e5) NOTE_T.push(setTimeout(() => { try { new Notification(title, {body, tag: title}); } catch (e) {} }, w)); };
  const x = hasPlan() ? dayInfo(TODAY) : null;
  if (N.session && x && x.kind !== 'rest' && x.status === 'today') { const sl = slotFor(TODAY, x.e.mins), s = sl && sl.length ? sl[0].s : dayStartMs(TODAY) + 17.5 * 3600000; at(s - 30 * 60000, 'Myo: ' + x.name + ' in 30 min', x.e.mins + ' min' + (x.e.ad ? '. ' + x.e.ad.title + '.' : '.')); }
  if (N.bed) { const ub = typeof usualBed === 'function' ? usualBed() : null; if (ub != null) at(dayStartMs(TODAY) + (ub < 12 ? ub + 24 : ub) * 3600000 - 45 * 60000 + (ub >= 12 ? -24 * 3600000 : 0), 'Myo: wind down', 'Your usual bedtime is in 45 minutes.'); }
}

// ---------- the You screen ----------
function meName(){ const n = typeof COACH_ME !== 'undefined' && COACH_ME && COACH_ME.name; if (!n || n === 'You') return ''; return n.includes('@') ? n.split('@')[0] : n; }
function initialOf(){ const n = meName(); return n ? n.trim()[0].toUpperCase() : ''; }
function renderYouTop(){
  const signed = $('acct').textContent === 'Sign out', nm = meName();
  $('youName').textContent = nm || (!SB_CFG ? 'This device' : signed ? 'Your account' : 'Not signed in');
  $('youSub').textContent = signed || !SB_CFG ? 'Free plan · early access' : 'Sign in to save what you add';
  $('youBadge').hidden = !(signed || !SB_CFG || DEMO.on);
  const av = $('youAv'), ini = initialOf(); av.textContent = ini; av.classList.toggle('has-ini', !!ini);
  const st = weekStats();
  $('youStreak').textContent = streakDays(); $('youWeek').textContent = hasPlan() ? st.done + ' of ' + st.total : nOf(weekDates().reduce((a, d) => a + loggedOn(d).length, 0), 'session');
  $('youTotal').textContent = DEMO.on ? 142 : totalSessions();
  const devs = [WD.length > 0 && (IMPORT.whoop || BUILTIN.rows.length || DEMO.on), Object.keys(APPLE.days).length > 0 || APPLE.workouts.length > 0, !!IMPORT.oura, !!IMPORT.garmin].filter(Boolean).length;
  $('youConn').textContent = devs ? nOf(devs, 'source') + ' connected' : 'Nothing connected yet';
  const g = plW().gsheet; $('youSheetSub').textContent = g ? g.name + (g.read ? ' · two-way' : ' · writing') : 'Training log · not connected';
  const calOn = !!(CAL.imported || CAL.live); $('youCalPill').textContent = calOn ? 'Connected' : 'Connect'; $('youCalPill').className = 'pl-badge ' + (calOn ? 'done' : 'today');
  const goal = (plW().goals || []).filter(x => !x.date || x.date >= TODAY).sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1)[0];
  $('youGoalSub').textContent = goal ? goal.name + (goal.date ? ' · ' + pD(goal.date).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', timeZone: 'UTC'}) : '') : 'Add a goal';
  $('youNotifySub').textContent = Object.values(PL.notify || {}).some(Boolean) ? 'Reminders on' : 'Off';
  if (!(S.view === 'page' && PAGE.id === 'privacy') && $('yourData') && $('youData') && $('yourData').parentElement !== $('youData')) $('youData').append($('yourData'));
}
document.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click', () => openPage(b.dataset.page)));

// ---------- pages ----------
function renderPage(){
  const box = $('pagePage'); if (!box || S.view !== 'page') return;
  const keep = PAGE.id === 'privacy' ? $('yourData') : null;
  const fn = {devices: pgDevices, gsheets: pgSheets, calendar: pgCalendar, goals: pgGoals, notify: pgNotify, privacy: pgPrivacy, member: pgMember, apps: pgApps}[PAGE.id] || pgDevices;
  const msg = $('pageMsg') ? $('pageMsg').textContent : '';
  box.replaceChildren(); fn(box);
  if (keep) box.querySelector('.pg-privdata').append(keep);
  const m = msgEl('pageMsg'); m.textContent = msg; box.append(m);
}
function pageTitle(box, t, lede){ const h = el('div', 'ss-head'); h.append(el('h2', 'ss-title', t)); if (lede) h.append(el('p', 'ss-sub', lede)); box.append(h); }
const thru = d => 'Data through ' + pD(d).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', timeZone: 'UTC'});
function pgDevices(box){
  const w = IMPORT.whoop, a = IMPORT.apple, o = IMPORT.oura, g = IMPORT.garmin, demo = DEMO.on;
  const manage = () => { const b = el('button', 'my-btn secondary sm', 'Manage'); b.type = 'button'; b.onclick = () => setView('apps'); return b; };
  const connect = (fn, label) => { const b = el('button', 'my-btn primary sm', label || 'Connect'); b.type = 'button'; b.onclick = fn; return b; };
  const status = (on, sub) => [on ? sub : 'Not connected'];
  box.append(group('Connected devices',
    rowBtn('band', 'WHOOP', w ? thru(w.to) : demo ? 'Sample data' : BUILTIN.rows.length ? 'Built-in export' : 'Not connected', w || demo || BUILTIN.rows.length ? manage() : connect(() => $('whoopFile').click(), 'Import')),
    rowBtn('watch', 'Apple Watch', a && a.workouts.length ? nOf(a.workouts.length, 'workout') + ' · ' + thru(a.to) : demo ? 'Sample data' : 'Through Apple Health', a || demo ? manage() : connect(() => $('appleFile').click(), 'Import')),
    rowBtn('ring', 'Oura Ring', o ? thru(o.to) + ' · ' + nOf(Object.keys(o.days).length, 'day') : 'Import your Oura data export', connect(() => ouraPick().click(), o ? 'Update' : 'Connect')),
    rowBtn('watch', 'Garmin', g ? nOf(g.workouts.length, 'activity').replace('activitys', 'activities') + ' · ' + thru(g.to) : 'Import Activities.csv from Garmin Connect', connect(() => garminPick().click(), g ? 'Update' : 'Connect'))
  ));
  const gs = plW().gsheet;
  const docBtn = el('button', 'my-btn ' + (gReady() ? 'primary' : 'secondary') + ' sm', gReady() ? 'Export' : 'Download'); docBtn.type = 'button';
  docBtn.onclick = async () => { docBtn.disabled = true; try { const r = await exportSummary(); flash('pageMsg', r.link ? 'Weekly summary saved to your Google Drive.' : 'Weekly summary downloaded as a Word file.'); if (r.link) window.open(r.link, '_blank', 'noopener'); } catch (e) { flash('pageMsg', e.message, true); } docBtn.disabled = false; };
  box.append(group('Connected apps',
    rowBtn('heart', 'Apple Health', a ? thru(a.to) : demo ? 'Sample data' : 'Not connected', a || demo ? manage() : connect(() => $('appleFile').click(), 'Import')),
    rowBtn('sheet', 'Google Sheets', gs ? 'Two-way' : 'Training log', null, () => openPage('gsheets')),
    SB_CFG && !DEMO.on ? rowBtn('cal', 'Google Calendar & Sheets sync', 'Read-only, synced by Myo’s server', null, () => openPage('apps')) : null,
    rowBtn('doc', 'Google Docs', gReady() ? 'Weekly summary export' : 'Weekly summary as a Word file', docBtn)
  ));
  const add = el('button', 'my-btn primary', 'Connect a device'); add.type = 'button'; add.setAttribute('aria-haspopup', 'menu');
  add.onclick = () => openMenu(add, [{label: 'WHOOP export (ZIP or CSV)', run: () => $('whoopFile').click()}, {label: 'Apple Health export (ZIP)', run: () => $('appleFile').click()},
    {label: 'Oura data export', run: () => ouraPick().click()}, {label: 'Garmin Activities.csv', run: () => garminPick().click()}], 'Connect a device');
  box.append(add, el('p', 'pg-foot', 'Myo only reads what each source shares. Disconnecting stops new data; anything already synced stays until you delete it in Privacy.'));
  if (o || g) {
    const rm = el('div', 'pg-rm');
    [['oura', 'Oura'], ['garmin', 'Garmin']].filter(([k]) => IMPORT[k]).forEach(([k, n]) => { const b = el('button', 'td-link muted', 'Remove ' + n + ' data'); b.type = 'button'; confirmButton(b, 'Remove ' + n + ' data', async () => { await removeSource(k); renderPage(); }); rm.append(b); });
    box.append(rm);
  }
}
function pgSheets(box){
  const P = plW(), g = P.gsheet;
  pageTitle(box, 'Google Sheets', 'Keep a training log in a spreadsheet you own. Myo adds a row after each session and picks up rows you add yourself.');
  if (!gReady() && !g) {
    const c = card(null, el('span', 'td-label', 'Google sign-in isn’t set up yet'), el('p', 'td-body', 'Until it is, download your training log as a CSV file. It opens in Google Sheets, Numbers or Excel with the same columns.'));
    const b = el('button', 'my-btn primary', 'Download training log (.csv)'); b.type = 'button'; b.onclick = () => { download('Myo training log.csv', trainingCsv(), 'text/csv'); flash('pageMsg', 'Downloaded ' + nOf(S.logs.workouts.length, 'session') + '.'); };
    c.append(b); box.append(c);
  } else if (!g) {
    const b = el('button', 'my-btn primary', 'Create “Myo training log” in my Drive'); b.type = 'button';
    b.onclick = async () => { b.disabled = true; try { await gsheetCreate(); flash('pageMsg', 'Created. Your sessions are in the sheet.'); renderPage(); renderYouTop(); } catch (e) { flash('pageMsg', e.message, true); } b.disabled = false; };
    box.append(card(null, el('p', 'td-body', 'Myo creates one spreadsheet in your Google Drive and can only open files it made.'), b));
  }
  if (g) {
    const ch = el('button', 'my-btn secondary sm', 'Change'); ch.type = 'button'; ch.setAttribute('aria-haspopup', 'menu');
    ch.onclick = () => openMenu(ch, [g.id ? {label: 'Open in Google Sheets', run: () => window.open('https://docs.google.com/spreadsheets/d/' + g.id, '_blank', 'noopener')} : null,
      {label: 'Download as CSV instead', run: () => download('Myo training log.csv', trainingCsv(), 'text/csv')},
      {label: 'Stop syncing', danger: true, run: () => { P.gsheet = null; plSave(); renderPage(); renderYouTop(); }}], 'Training log file');
    const edited = g.at ? new Date(g.at) : null;
    box.append(group('File', rowBtn('sheet', g.name, 'My Drive' + (edited ? ' · edited ' + (localDate(edited.getTime()) === TODAY ? 'today ' + edited.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}) : fmtShort(localDate(edited.getTime()))) : ''), ch)));
    box.append(group('Sync',
      toggleRow('Write sessions to the sheet', 'New rows after each session', g.write, v => { g.write = v; plSave(); }),
      toggleRow('Read my edits back', 'Checked every 15 minutes', g.read, v => { g.read = v; plSave(); if (v) gsheetRead().then(n => n && flash('pageMsg', 'Imported ' + nOf(n, 'row') + ' from the sheet.')).catch(e => flash('pageMsg', e.message, true)); })));
  }
  const info = el('div', 'pg-info'); info.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  info.append(el('span', null, 'Rows you add by hand are imported as sessions. Deleting a row in the sheet does not delete it from Myo.')); box.append(info);
  box.append(group('Column mapping', ...LOG_COLS.map(([n, c]) => { const r = el('div', 'pg-row pg-map'); r.append(el('span', null, n), el('b', 'pg-col', c)); return r; })));
}
function pgCalendar(box){
  pageTitle(box, 'Plan around your calendar', 'Myo reads when you are busy, never what the event is, so it can move sessions around meetings, travel and late nights.');
  const P = plW(), imp = CAL.imported, live = CAL.live;
  const ics = el('button', 'my-btn ' + (imp ? 'secondary' : 'primary') + ' sm', imp ? 'Update' : 'Import'); ics.type = 'button'; ics.onclick = () => $('calFile').click();
  const gBtn = el('button', 'my-btn ' + (live ? 'secondary' : 'primary') + ' sm', live ? 'Refresh' : 'Connect'); gBtn.type = 'button';
  gBtn.onclick = async () => { gBtn.disabled = true; try { if (SB_CFG && !gReady()) { const r = await appsCalButton(); if (r === 'redirect') return; flash('pageMsg', r); } else { if (gReady()) await gcalFetch(); else await calFetch(true); flash('pageMsg', $('calLive').textContent, $('calLive').classList.contains('err')); } } catch (e) { flash('pageMsg', e.message, true); } gBtn.disabled = false; renderPage(); };
  box.append(group('Accounts',
    rowBtn('cal', 'Apple Calendar', imp ? nOf(imp.events.length, 'busy time') + ' · from an .ics file' : 'Import an .ics file (File › Export in Calendar)', imp ? pill('Connected', 'done') : ics),
    rowBtn('cal', 'Google Calendar', live ? nOf(live.events.length, 'busy time') + ' · busy times only' : gReady() || SB_CFG ? 'Busy times only' : 'Needs Google sign-in on this site', gBtn)
  ));
  if (imp) { const u = el('div', 'pg-rm'); u.append(ics); box.append(u); }
  const calAddSub = live && live.google ? 'As private “Training” events in a Myo calendar' : 'Download this week as an .ics file to add';
  box.append(group('Options',
    toggleRow('Avoid early sessions after late events', 'Anything ending after 22:00', P.opts.lateAvoid, v => { P.opts.lateAvoid = v; plSave(); }),
    toggleRow('Add sessions to my calendar', calAddSub, P.opts.calAdd, v => { P.opts.calAdd = v; plSave(); })));
  const save = el('button', 'my-btn primary', 'Save'); save.type = 'button';
  save.onclick = async () => {
    save.disabled = true;
    try {
      if (P.opts.calAdd) {
        if (live && live.google) {
          let n = 0; for (const d of weekDates().filter(x => x >= TODAY)) { const x = dayInfo(d); if (!x || x.kind === 'rest' || x.status !== 'planned' && x.status !== 'today') continue; const sl = slotFor(d, x.e.mins); if (!sl || !sl.length) continue; await gcalCreate('Training', sl[0].s, sl[0].s + x.e.mins * 60000, x.name + ' (Myo)'); n++; }
          flash('pageMsg', n ? 'Added ' + nOf(n, 'session') + ' to your Myo calendar.' : 'Saved. No free slots to add this week.');
        } else { download('Myo training week.ics', weekIcs(), 'text/calendar'); flash('pageMsg', 'Saved. Open the .ics file to add this week’s sessions to your calendar.'); }
      } else flash('pageMsg', 'Saved.');
    } catch (e) { flash('pageMsg', e.message, true); }
    save.disabled = false;
  };
  const off = el('button', 'pg-danger', 'Disconnect all calendars'); off.type = 'button';
  confirmButton(off, 'Disconnect all calendars', async () => {
    if (S.srcCols && S.srcCols.calendar) { const old = await S.srcCols.calendar.get(); await Promise.all(old.docs.map(d => S.srcCols.calendar.doc(d.id).delete())); }
    CAL.imported = null; CAL.live = null; CAL.ver++; CAL.memo.clear(); renderAll(); renderConnections(); flash('pageMsg', 'Calendars disconnected. Myo no longer knows your busy times.');
  });
  box.append(save, off);
}
function pgGoals(box){
  const P = plW(); P.goals = P.goals || [];
  pageTitle(box, 'Goals', 'What you are training for. Myo counts down to each one and keeps your week pointed at it.');
  const list = P.goals.slice().sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1);
  if (list.length) box.append(group(null, ...list.map(g => {
    const left = g.date ? Math.round((pD(g.date) - pD(TODAY)) / 864e5) : null;
    const rm = el('button', 'td-link muted', 'Remove'); rm.type = 'button'; rm.setAttribute('aria-label', 'Remove ' + g.name);
    rm.onclick = () => { P.goals = P.goals.filter(x => x !== g); plSave(); renderPage(); };
    return rowBtn('flag', g.name, g.date ? pD(g.date).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}) + (left != null ? ' · ' + (left > 0 ? nOf(Math.ceil(left / 7), 'week') + ' to go' : left === 0 ? 'today' : 'done') : '') : 'No date', rm);
  })));
  const f = el('form', 'glass dense card my-card pg-form');
  f.innerHTML = '<label for="goalName">Goal</label><input id="goalName" required maxlength="60" placeholder="Half marathon"><label for="goalDate">Date (optional)</label><input id="goalDate" type="date">';
  const b = el('button', 'my-btn primary', 'Add goal'); b.type = 'submit'; f.append(b);
  f.onsubmit = e => { e.preventDefault(); const n = $('goalName').value.trim(); if (!n) return; P.goals.push({id: 'g' + Date.now(), name: n, date: $('goalDate').value || null}); plSave(); renderPage(); flash('pageMsg', 'Goal added.'); };
  box.append(f);
  const tg = el('div', 'glass dense card my-card pg-form');
  tg.innerHTML = '<label for="goalWeek">Sessions a week</label>';
  const inp = el('input'); inp.id = 'goalWeek'; inp.type = 'number'; inp.min = 1; inp.max = 14; inp.value = P.target || (hasPlan() ? weekStats().total : ''); inp.placeholder = '5';
  inp.onchange = () => { const v = Math.round(+inp.value); if (v >= 1 && v <= 14) { P.target = v; plSave(); flash('pageMsg', 'Weekly target saved.'); } };
  tg.append(inp, el('p', 'pg-foot', hasPlan() ? 'Your plan has ' + nOf(weekStats().total, 'session') + ' this week.' : 'Plan your week on the Plan tab to track this.'));
  box.append(tg);
}
function pgNotify(box){
  const N = PL.notify = PL.notify || {};
  pageTitle(box, 'Notifications', 'Reminders appear while Myo is open in a browser tab. Myo doesn’t send push notifications when it is closed.');
  const supported = 'Notification' in window, perm = supported ? Notification.permission : 'unsupported';
  const ask = async v => { if (v && supported && Notification.permission === 'default') await Notification.requestPermission(); renderPage(); scheduleNotes(); };
  box.append(group(null,
    toggleRow('Session reminder', '30 minutes before today’s session', N.session && perm === 'granted', async v => { N.session = v; plSave(); await ask(v); }, !supported || perm === 'denied'),
    toggleRow('Wind-down reminder', '45 minutes before your usual bedtime', N.bed && perm === 'granted', async v => { N.bed = v; plSave(); await ask(v); }, !supported || perm === 'denied')));
  if (perm === 'denied') box.append(el('p', 'pg-foot', 'Notifications are blocked for this site. Allow them in your browser’s site settings, then come back.'));
  if (!supported) box.append(el('p', 'pg-foot', 'This browser doesn’t support notifications.'));
}
function pgPrivacy(box){
  pageTitle(box, 'Privacy', 'What Myo keeps, and how to take it back.');
  box.append(group(null, rowBtn('lock', 'What is stored', SB_CFG ? 'Your logs, imports, plan and coach chats, in your account. Nobody else can read them.' : 'Everything stays in this browser.'),
    rowBtn('cal', 'Calendars', 'Busy times only: never titles, places or people.'),
    rowBtn('sheet', 'Google', 'Only the files Myo creates, and busy times. Access ends when you sign out or remove it in your Google account.')));
  const d = el('div', 'glass dense card my-card pg-privdata'); box.append(d);
  const lk = el('a', 'td-link', 'Read the privacy policy'); lk.href = 'privacy.html'; box.append(lk);
}
function pgMember(box){
  pageTitle(box, 'Membership');
  const c = el('div', 'glass dense card my-card pg-member');
  const h = el('div', 'my-chead'); h.append(el('h2', 'my-ctitle', 'Myo Free'), pill('Active', 'done'));
  c.append(h, el('p', 'td-body', 'Everything in Myo is free during early access. There is nothing to pay and no card on file.'));
  const ul = el('ul', 'pg-list'); ['Readiness, sleep and strain from WHOOP, Apple Health, Oura and Garmin', 'A weekly plan that adapts to your readiness and calendar', 'The strength logger, heart rate zones and Insights', 'Myo coach'].forEach(t => ul.append(el('li', null, t)));
  c.append(ul, el('p', 'pg-foot', 'If paid plans arrive later, you’ll be told first, and you won’t be charged without choosing a plan yourself.'));
  box.append(c);
}
