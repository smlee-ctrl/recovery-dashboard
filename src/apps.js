// ═══════════ Connected apps: server-side Google Calendar and Google Sheets connections ═══════════
// Inserted by build.sh after you.js (the @@APPS@@ marker), inside app.js's closure.
// Everything here talks to Supabase Edge Functions; the browser never holds a refresh token. The one token it
// ever sees is a short-lived Sheets access token, kept in memory, for the Google file picker.
// Data shown here is only what the server returns: nothing is filled in or made up.

const APPS = {data: null, loading: false, err: null, busy: {}, wiz: null, notice: null};
PAGES.apps = 'Connected apps';
const APP_ICO = {google_calendar: 'cal', google_sheets: 'sheet'};
const APP_FIELDS = [['date', 'Date', true], ['exercise', 'Exercise', true], ['sets', 'Sets'], ['reps', 'Reps'], ['weight', 'Weight'], ['rpe', 'RPE'], ['bodyweight', 'Bodyweight'], ['notes', 'Notes']];

class FnError extends Error { constructor(msg, code, status){ super(msg); this.code = code; this.status = status; } }
async function fnCall(name, body){
  const me = await myAccount(); if (!me) throw new FnError('Sign in to Myo first.', 'unauthenticated', 401);
  const token = (await me.c.auth.getSession()).data.session.access_token;
  let r;
  try {
    r = await fetch(SB_CFG.supabaseUrl + '/functions/v1/' + name, {method: 'POST', headers: {authorization: 'Bearer ' + token, apikey: SB_CFG.supabaseKey, 'content-type': 'application/json'}, body: JSON.stringify(body || {})});
  } catch (e) { throw new FnError('Couldn’t reach Myo’s server. Check your connection and try again.', 'network', 0); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new FnError(j.error || j.message || (r.status === 404 ? 'Connected apps aren’t set up on the server yet.' : 'Something went wrong (' + r.status + ').'), j.code || (r.status === 404 ? 'not_deployed' : 'error'), r.status);
  return j;
}
function agoText(iso){
  if (!iso) return 'never';
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' d ago';
}
async function appsLoad(){
  if (APPS.loading) return;
  APPS.loading = true; APPS.err = null; if (S.view === 'page' && PAGE.id === 'apps') renderPage();
  try { APPS.data = await fnCall('integrations', {action: 'list'}); }
  catch (e) { APPS.err = e; APPS.data = null; }
  APPS.loading = false; if (S.view === 'page' && PAGE.id === 'apps') renderPage();
}
async function appsConnect(integration, hint){
  const r = await fnCall('google-connect', {integration, return_to: location.origin + location.pathname, login_hint: hint});
  location.assign(r.url);
}
// Busy times from the server-synced Google Calendar, read straight from calendar_events (row security: own rows only).
// Only start and end are used; titles stay on the server. All-day events are left out so a holiday doesn't block a whole day.
async function appsCalBusy(quiet){
  const me = await myAccount(); if (!me || DEMO.on) return null;
  const from = addDays(TODAY, -42), to = addDays(TODAY, 14);
  const {data, error} = await me.c.from('calendar_events').select('start_time,end_time,all_day')
    .gte('end_time', new Date(dayStartMs(from)).toISOString()).lte('start_time', new Date(dayEndMs(to)).toISOString())
    .eq('all_day', false).order('start_time').limit(2000);
  if (error) { if (!quiet) throw new FnError('Couldn’t read your synced calendar: ' + error.message, 'error', 0); return null; }
  if (!data.length && quiet) return 0;
  const busy = data.map(r => ({s: Date.parse(r.start_time), e: Date.parse(r.end_time)})).filter(x => x.e > x.s);
  CAL.live = {events: busy, from, to, server: true}; CAL.liveAt = Date.now(); CAL.ver++; CAL.memo.clear();
  if (S.modes.calendar !== 'connect') { S.modes.calendar = 'connect'; syncModes(); savePrefs(); }
  const t = $('calLive'); if (t) { t.textContent = 'Read ' + nOf(busy.length, 'busy time') + ' from Google Calendar.'; t.classList.remove('err'); }
  renderAll(); if (typeof renderConnections === 'function') renderConnections();
  return busy.length;
}
// The Google Calendar "Connect"/"Refresh" buttons on the calendar settings: use the server connection.
// Connected already: refresh busy times now. Not connected: go to Google through the server's OAuth flow.
async function appsCalButton(){
  if (DEMO.on) throw new FnError('Leave sample mode to connect your Google Calendar.', 'demo', 0);
  const list = await fnCall('integrations', {action: 'list'});
  if (list.configured === false) throw new FnError('Google sign-in isn’t set up on Myo’s server yet.', 'not_configured', 0);
  const cal = (list.accounts || []).find(a => a.provider === 'google_calendar');
  if (!cal || cal.status === 'reauth_required') { await appsConnect('google_calendar'); return 'redirect'; }
  // pull fresh events first; if that's refused (synced a minute ago) or fails, show what is already synced
  try { await fnCall('integrations', {action: 'sync', integration_id: cal.id}); } catch (e) { /* keep going */ }
  const n = await appsCalBusy(false);
  return 'Read ' + nOf(n || 0, 'busy time') + ' from Google Calendar.';
}
function appBtn(text, cls, fn, label){
  const b = el('button', 'my-btn ' + (cls || 'secondary') + ' sm', text); b.type = 'button'; if (label) b.setAttribute('aria-label', label);
  b.onclick = async () => { if (b.disabled) return; b.disabled = true; b.setAttribute('aria-busy', 'true'); try { await fn(); } catch (e) { flash('pageMsg', e.message, true); } b.disabled = false; b.removeAttribute('aria-busy'); };
  return b;
}
function appStatus(a){
  if (a.status === 'reauth_required') return {text: 'Needs reconnecting', cls: 'missed'};
  if (a.status === 'error') return {text: 'Sync error', cls: 'adapted'};
  if (a.last_run && a.last_run.status === 'running') return {text: 'Syncing', cls: ''};
  return {text: 'Connected', cls: 'done'};
}

// ---------- the page ----------
function pgApps(box){
  pageTitle(box, 'Connected apps', 'Connect Google Calendar and Google Sheets so Myo can plan around your week and read your training log. Myo only reads; it never changes your calendar or your sheets.');
  if (APPS.notice) { const n = APPS.notice; APPS.notice = null; setTimeout(() => flash('pageMsg', n.text, n.err), 0); }
  if (DEMO.on) { box.append(card(null, el('span', 'td-label', 'Sample data'), el('p', 'td-body', 'Connected apps use your real Google account, so they are off while sample data is showing. Leave sample mode to connect.'))); return; }
  if (!SB_CFG) { box.append(card(null, el('p', 'td-body', 'Connected apps are available on the web version of Myo, where you sign in with an account.'))); return; }
  if (!APPS.data && !APPS.loading && !APPS.err) { appsLoad(); }
  if (APPS.loading && !APPS.data) { const p = el('p', 'pg-foot', 'Loading your connections…'); p.setAttribute('role', 'status'); box.append(p); return; }
  if (APPS.err) {
    const e = APPS.err, c = card(null);
    if (e.code === 'unauthenticated') {
      c.append(el('span', 'td-label', 'Sign in to connect apps'), el('p', 'td-body', 'Connections belong to your Myo account, so you can use them on any device.'));
      const b = el('button', 'my-btn primary', 'Sign in'); b.type = 'button'; b.onclick = () => sbSignIn(); c.append(b);
    } else {
      c.append(el('span', 'td-label', e.code === 'not_deployed' ? 'Not set up yet' : 'Couldn’t load your connections'), el('p', 'td-body', e.message));
      c.append(appBtn('Try again', 'primary', async () => { APPS.err = null; await appsLoad(); }));
    }
    box.append(c); return;
  }
  const D = APPS.data;
  if (!D.configured) box.append(el('div', 'pg-info', 'Google connections aren’t switched on for this site yet. Until they are, use the Calendar (.ics) and Google Sheets pages.'));
  for (const type of ['google_calendar', 'google_sheets']) appsSection(box, type, D);
  if (APPS.wiz) appsWizard(box);
  box.append(el('p', 'pg-foot', 'Tokens are encrypted on Myo’s server and never stored in this browser. Disconnecting revokes Myo’s access at Google and deletes the copied events or sheet rows.'));
}
function appsSection(box, type, D){
  const P = D.providers[type] || {label: type, permissions: []}, mine = D.accounts.filter(a => a.provider === type);
  const rows = [];
  if (!mine.length) {
    rows.push(rowBtn(APP_ICO[type], P.label, P.permissions[0] || 'Not connected', D.configured ? appBtn('Connect', 'primary', () => appsConnect(type), 'Connect ' + P.label) : pill('Not available')));
  }
  for (const a of mine) {
    const st = appStatus(a), last = a.last_run;
    const sub = [a.account_email || 'Google account', 'synced ' + agoText(a.last_synced_at)];
    if (type === 'google_calendar' && a.last_synced_at) sub.push(nOf(D.calendar_events, 'event'));
    rows.push(rowBtn(APP_ICO[type], P.label, sub.join(' · '), pill(st.text, st.cls)));
    const det = el('div', 'ap-detail');
    det.append(el('p', 'pg-foot', 'Permissions: ' + (a.permissions || P.permissions).join('. ') + '.'));
    if (a.status === 'reauth_required') det.append(el('p', 'pg-foot ap-err', 'Google access ended. It was revoked or expired, so syncing has stopped. Reconnect to pick up where it left off.'));
    else if (a.last_error && a.status !== 'active') det.append(el('p', 'pg-foot ap-err', a.last_error));
    else if (last && last.status === 'partial' && last.error_message) det.append(el('p', 'pg-foot ap-err', last.error_message));
    const acts = el('div', 'ap-acts');
    if (a.status === 'reauth_required') acts.append(appBtn('Reconnect', 'primary', () => appsConnect(type, a.account_email)));
    else acts.append(appBtn('Sync now', 'secondary', async () => {
      const r = await fnCall('integrations', {action: 'sync', integration_id: a.id});
      flash('pageMsg', r.status === 'skipped' ? (r.message || 'Already syncing.') : r.status === 'partial' ? 'Synced, with some rows skipped.' : 'Synced ' + nOf(r.records, 'change') + '.', r.status === 'partial');
      await appsLoad();
    }));
    if (type === 'google_sheets' && a.status !== 'reauth_required') acts.append(appBtn('Add a spreadsheet', 'secondary', () => appsPick(a)));
    const off = el('button', 'pg-danger', 'Disconnect'); off.type = 'button';
    confirmButton(off, 'Disconnect', async () => {
      try { const r = await fnCall('integrations', {action: 'disconnect', integration_id: a.id}); flash('pageMsg', P.label + ' disconnected' + (r.revoked ? ' and Myo’s access revoked at Google.' : '. Remove Myo in your Google Account’s third-party access page to be sure.')); }
      catch (e) { flash('pageMsg', e.message, true); }
      if (APPS.wiz && APPS.wiz.integration_id === a.id) APPS.wiz = null;
      await appsLoad();
    });
    acts.append(off); det.append(acts);
    rows.push(det);
    for (const s of a.sources || []) rows.push(appsSourceRow(a, s));
  }
  if (mine.length && D.configured) {
    const more = el('button', 'td-link muted ap-more', 'Connect another Google account'); more.type = 'button';
    more.onclick = () => appsConnect(type).catch(e => flash('pageMsg', e.message, true));
    rows.push(more);
  }
  box.append(group(P.label, ...rows));
}
function appsSourceRow(a, s){
  const m = s.column_mapping || {}, mapped = APP_FIELDS.filter(([k]) => m[k]).length;
  const sub = [s.selected_sheet + ' · ' + s.selected_range, nOf(mapped, 'column') + ' mapped', 'synced ' + agoText(s.last_synced_at)].join(' · ');
  const r = rowBtn('sheet', s.spreadsheet_name || 'Spreadsheet', sub, s.status === 'error' ? pill('Error', 'missed') : null);
  const acts = el('span', 'ap-acts');
  acts.append(appBtn('Change', 'secondary', async () => {
    APPS.wiz = {integration_id: a.id, spreadsheet_id: s.spreadsheet_id, name: s.spreadsheet_name, sheet: s.selected_sheet, range: s.selected_range, header_row: s.header_row, mapping: m, source_id: s.id};
    await appsTabs(); renderPage();
  }, 'Change ' + (s.spreadsheet_name || 'spreadsheet')));
  const rm = el('button', 'td-link muted', 'Remove'); rm.type = 'button'; rm.setAttribute('aria-label', 'Remove ' + (s.spreadsheet_name || 'spreadsheet'));
  confirmButton(rm, 'Remove', async () => { try { await fnCall('sheets', {action: 'remove', source_id: s.id}); flash('pageMsg', 'Spreadsheet removed and its rows deleted from Myo.'); } catch (e) { flash('pageMsg', e.message, true); } await appsLoad(); });
  acts.append(rm); r.append(acts);
  return r;
}

// ---------- Google Picker (drive.file: Myo sees only the files picked here) ----------
let pickerReady = null;
function loadPicker(){
  if (pickerReady) return pickerReady;
  pickerReady = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'https://apis.google.com/js/api.js'; s.async = true;
    s.onload = () => window.gapi.load('picker', {callback: ok, onerror: () => no(new Error('The Google file picker didn’t load.'))});
    s.onerror = () => { pickerReady = null; no(new Error('The Google file picker didn’t load. Check your connection.')); };
    document.head.append(s);
  });
  return pickerReady;
}
async function appsPick(a){
  const cfg = window.RD_CONFIG || {};
  if (!cfg.googlePickerApiKey || !cfg.googleAppId) throw new Error('The Google file picker isn’t set up on this site yet.');
  const [{access_token}] = await Promise.all([fnCall('integrations', {action: 'picker_token', integration_id: a.id}), loadPicker()]);
  const P = window.google.picker;
  const view = new P.DocsView(P.ViewId.SPREADSHEETS).setMode(P.DocsViewMode.LIST).setIncludeFolders(false);
  await new Promise(done => {
    new P.PickerBuilder().addView(view).setOAuthToken(access_token).setDeveloperKey(cfg.googlePickerApiKey).setAppId(cfg.googleAppId)
      .setTitle('Choose a training spreadsheet').setOrigin(location.origin)
      .setCallback(async d => {
        if (d.action === P.Action.PICKED && d.docs && d.docs[0]) {
          APPS.wiz = {integration_id: a.id, spreadsheet_id: d.docs[0].id, name: d.docs[0].name, sheet: null, range: 'A:Z', header_row: 1, mapping: null};
          try { await appsTabs(); } catch (e) { flash('pageMsg', e.message, true); APPS.wiz = null; }
          renderPage(); done();
        } else if (d.action === P.Action.CANCEL) done();
      }).build().setVisible(true);
  });
}

// ---------- choose worksheet + range -> preview -> map columns -> check -> import ----------
async function appsTabs(){
  const W = APPS.wiz;
  const r = await fnCall('sheets', {action: 'tabs', integration_id: W.integration_id, spreadsheet_id: W.spreadsheet_id});
  W.name = W.name || r.name; W.tabs = r.sheets; if (!W.sheet || !r.sheets.some(s => s.title === W.sheet)) W.sheet = r.sheets[0] && r.sheets[0].title;
  W.preview = null; W.checked = null;
}
function wizField(label, input){ const id = 'apw' + Math.random().toString(36).slice(2, 8); input.id = id; const l = el('label', null, label); l.htmlFor = id; return [l, input]; }
function wizSelect(opts, val){ const s = el('select'); opts.forEach(([v, t]) => { const o = el('option', null, t); o.value = v; if (v === val) o.selected = true; s.append(o); }); return s; }
function appsWizard(box){
  const W = APPS.wiz, f = el('div', 'glass dense card my-card pg-form ap-wiz');
  f.setAttribute('role', 'group'); f.setAttribute('aria-label', 'Set up ' + (W.name || 'spreadsheet'));
  f.append(el('span', 'td-label', (W.source_id ? 'Change · ' : 'New · ') + (W.name || 'Spreadsheet')));
  const tab = wizSelect((W.tabs || []).map(t => [t.title, t.title + (t.rows ? ' · ' + t.rows + ' rows' : '')]), W.sheet);
  const range = el('input'); range.value = W.range || 'A:Z'; range.maxLength = 20; range.autocomplete = 'off'; range.spellcheck = false;
  const head = el('input'); head.type = 'number'; head.min = 1; head.max = 50; head.value = W.header_row || 1;
  f.append(...wizField('Worksheet', tab), ...wizField('Range (e.g. A:H or A1:H500)', range), ...wizField('Header row', head));
  const read = () => { W.sheet = tab.value; W.range = range.value.trim().toUpperCase() || 'A:Z'; W.header_row = Math.round(+head.value) || 1; };
  const acts = el('div', 'ap-acts');
  acts.append(appBtn(W.preview ? 'Preview again' : 'Preview', W.preview ? 'secondary' : 'primary', async () => {
    read();
    const r = await fnCall('sheets', {action: 'preview', integration_id: W.integration_id, spreadsheet_id: W.spreadsheet_id, sheet: W.sheet, range: W.range, header_row: W.header_row});
    W.preview = r; W.checked = null;
    if (!W.mapping || !Object.keys(W.mapping).some(k => r.headers.includes(W.mapping[k]))) W.mapping = r.suggested;
    renderPage();
  }));
  const cancel = el('button', 'td-link muted', 'Cancel'); cancel.type = 'button'; cancel.onclick = () => { APPS.wiz = null; renderPage(); };
  acts.append(cancel); f.append(acts);

  const pv = W.preview;
  if (pv) {
    if (!pv.headers.length) f.append(el('p', 'pg-foot ap-err', 'That range is empty. Check the worksheet and range.'));
    else {
      const wrap = el('div', 'ap-table'); wrap.tabIndex = 0; wrap.setAttribute('aria-label', 'First rows of the sheet');
      const t = el('table'), cap = el('caption', null, 'First ' + nOf(pv.rows.length, 'row') + ' of ' + pv.total_rows); t.append(cap);
      const hr = el('tr'); hr.append(el('th', null, 'Row')); pv.headers.forEach(h => { const th = el('th', null, h); th.scope = 'col'; hr.append(th); }); t.append(hr);
      pv.rows.forEach(r => { const tr = el('tr'); tr.append(el('td', null, String(r.row))); r.cells.forEach(c => tr.append(el('td', null, String(c)))); t.append(tr); });
      wrap.append(t); f.append(wrap);

      f.append(el('span', 'td-label', 'Match your columns'));
      const grid = el('div', 'ap-map'), M = W.mapping = W.mapping || {};
      const opts = [['', '— not in this sheet —']].concat(pv.headers.map(h => [h, h]));
      APP_FIELDS.forEach(([k, label, req]) => {
        const s = wizSelect(opts, M[k] || ''); s.onchange = () => { M[k] = s.value || undefined; W.checked = null; renderPage(); };
        if (req) s.required = true;
        grid.append(...wizField(label + (req ? ' (required)' : ''), s));
      });
      const unit = wizSelect([['kg', 'Kilograms'], ['lb', 'Pounds']], M.weight_unit || 'kg'); unit.onchange = () => { M.weight_unit = unit.value; W.checked = null; };
      const df = wizSelect([['auto', 'Detect (year first, or unambiguous)'], ['dmy', 'Day/month/year'], ['mdy', 'Month/day/year']], M.date_format || 'auto'); df.onchange = () => { M.date_format = df.value; W.checked = null; };
      grid.append(...wizField('Weight unit', unit), ...wizField('Date format', df));
      f.append(grid);

      const ready = M.date && M.exercise;
      const a2 = el('div', 'ap-acts');
      const check = appBtn('Check rows', W.checked ? 'secondary' : 'primary', async () => {
        read();
        const r = await fnCall('sheets', {action: 'preview', integration_id: W.integration_id, spreadsheet_id: W.spreadsheet_id, sheet: W.sheet, range: W.range, header_row: W.header_row, mapping: M});
        W.checked = r.checked; renderPage();
      });
      check.disabled = !ready; a2.append(check);
      if (W.checked) {
        const c = W.checked, imp = appBtn(W.source_id ? 'Save changes' : 'Import ' + nOf(c.valid, 'row'), 'primary', async () => {
          const r = await fnCall('sheets', {action: 'save', integration_id: W.integration_id, spreadsheet_id: W.spreadsheet_id, spreadsheet_name: W.name, sheet: W.sheet, range: W.range, header_row: W.header_row, mapping: M, source_id: W.source_id});
          APPS.wiz = null; flash('pageMsg', 'Imported ' + nOf(r.imported, 'row') + (r.skipped ? ', skipped ' + r.skipped : '') + '.', !!r.skipped); await appsLoad();
        });
        imp.disabled = !c.valid; a2.append(imp);
        f.append(el('p', 'pg-foot', nOf(c.valid, 'row') + ' ready to import' + (c.errors.length ? '. Some rows will be skipped:' : '.') + (c.truncated ? ' Only the first 5,000 rows are read.' : '')));
        if (c.errors.length) { const ul = el('ul', 'ap-errs'); c.errors.forEach(e => ul.append(el('li', null, e))); f.append(ul); }
      } else if (!ready) f.append(el('p', 'pg-foot', 'Choose the date and exercise columns to continue.'));
      f.append(a2);
    }
  }
  box.append(f);
}

// ---------- coming back from Google ----------
(function appsReturn(){
  const q = new URLSearchParams(location.search), st = q.get('integration_status'), type = q.get('integration');
  if (!st) return;
  q.delete('integration_status'); q.delete('integration');
  history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  const label = {google_calendar: 'Google Calendar', google_sheets: 'Google Sheets'}[type] || 'Google';
  const msgs = {connected: label + ' connected.' + (type === 'google_sheets' ? ' Add a spreadsheet to import your log.' : ' Your events are syncing.'),
    denied: 'Google access wasn’t given, so nothing was connected.', scope_missing: 'Google didn’t grant the permission Myo needs. Try again and tick the box on Google’s screen.',
    invalid_state: 'That sign-in link expired. Try connecting again.'};
  APPS.notice = {text: msgs[st] || 'Connecting ' + label + ' didn’t work. Try again.', err: st !== 'connected'};
  window.addEventListener('load', () => setTimeout(() => openPage('apps'), 400));
})();
