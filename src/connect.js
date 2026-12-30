// ═══════════ Connectors: WHOOP, Oura, Garmin, Apple Health, Google Fit ═══════════
// Inserted by build.sh inside app.js's closure (at the @@CONNECT@@ marker). Layout from the Meridian connector cards
// (icon tile, name, status line, Connect / Connected, a bar), in Myo's light style. Myo is a web app, so "connect"
// means: export your data from that app, then import the file here. Nothing links live, and the cards never say so.
// The bar is data coverage (days with data from that source in the last 30), not a battery level a web page can't read.
// WHOOP and Apple Health go through their existing file inputs and handlers (src/app.js); Oura and Garmin through
// importWearable (src/you.js). Logos are the companies' own marks, supplied by the owner, in assets/brands/.

const KX_SRC = [
  {id: 'whoop', name: 'WHOOP', logo: 'assets/brands/whoop.png', blurb: 'Recovery, sleep, HRV and strain',
    steps: ['In the WHOOP app, open your profile, then App settings, then Data export.', 'WHOOP emails you a ZIP file when it’s ready.', 'Choose that ZIP (or its CSV files) here.'],
    accept: '.zip,.csv,.json,application/zip,text/csv,application/json', multiple: true, formats: 'ZIP or CSV'},
  {id: 'oura', name: 'Oura', logo: 'assets/brands/oura.png', blurb: 'Readiness, sleep and HRV',
    steps: ['On the Oura website, sign in and open your account’s data export.', 'Download your data as CSV or JSON.', 'Choose the files (or the whole ZIP) here.'],
    accept: '.zip,.csv,.json,application/zip,text/csv,application/json', multiple: true, formats: 'ZIP, CSV or JSON'},
  {id: 'garmin', name: 'Garmin', logo: 'assets/brands/garmin.png', blurb: 'Runs, rides and training sessions',
    steps: ['In Garmin Connect on the web, open Activities, then All activities.', 'Choose Export CSV to download Activities.csv.', 'Choose that file here. The full account export ZIP works too.'],
    accept: '.zip,.csv,.json,application/zip,text/csv,application/json', multiple: true, formats: 'CSV, JSON or ZIP'},
  {id: 'apple', name: 'Apple Health', logo: 'assets/brands/apple.png', blurb: 'Sleep, heart rate and workouts',
    steps: ['On iPhone, open Health, tap your photo, then Export All Health Data.', 'Save export.zip to Files, or AirDrop it to your computer.', 'Choose export.zip here. Big exports take a minute.'],
    accept: '.zip,.xml,application/zip,text/xml', multiple: false, formats: 'export.zip or export.xml'},
  {id: 'googlefit', name: 'Google Fit', logo: 'assets/brands/googlefit.png', blurb: 'Activity and heart points', soon: true}
];
const kxDay = d => pD(d).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', timeZone: 'UTC'});

// what each source has given Myo, in one shape
function kxState(id){
  const last30 = new Set(dkWindow ? dkWindow(30, TODAY) : []);
  const cover = dates => { const s = new Set(dates); let n = 0; last30.forEach(d => { if (s.has(d)) n++; }); return n; };
  if (id === 'whoop') {
    const w = IMPORT.whoop;
    if (w) return {on: true, sub: 'Data through ' + kxDay(w.to) + ' · ' + nOf(w.rows.length, 'day'), n: cover(w.rows.map(r => r.date)), unit: 'days with data'};
    if (DEMO.on) return {on: true, sample: true, sub: 'Sample data', n: cover(WD.map(r => r.date)), unit: 'days with data'};
    if (BUILTIN.rows.length) return {on: true, sub: 'Built-in export · through ' + kxDay(BUILTIN.rows[BUILTIN.rows.length - 1].date), n: cover(BUILTIN.rows.map(r => r.date)), unit: 'days with data'};
    return {on: false};
  }
  if (id === 'apple') {
    const a = IMPORT.apple;
    if (a) return {on: true, sub: 'Data through ' + kxDay(a.to) + ' · ' + nOf(a.workouts.length, 'workout'), n: cover(Object.keys(a.days).concat(a.workouts.map(w => w.date))), unit: 'days with data'};
    return {on: false};
  }
  if (id === 'oura') {
    const o = IMPORT.oura;
    return o ? {on: true, sub: 'Data through ' + kxDay(o.to) + ' · ' + nOf(Object.keys(o.days).length, 'day'), n: cover(Object.keys(o.days)), unit: 'days with data'} : {on: false};
  }
  if (id === 'garmin') {
    const g = IMPORT.garmin;
    return g ? {on: true, sub: 'Data through ' + kxDay(g.to) + ' · ' + nOf(g.workouts.length, 'activity').replace('activitys', 'activities'), n: cover(g.workouts.map(w => w.date)), unit: 'active days'} : {on: false};
  }
  return {on: false};
}

function kxLogo(s, size){
  const t = hx('span', 'kx-logo'); t.style.setProperty('--kx-s', (size || 48) + 'px');
  const i = document.createElement('img'); i.src = s.logo; i.alt = ''; i.width = size || 48; i.height = size || 48; i.decoding = 'async';
  i.onerror = () => { i.remove(); t.textContent = s.name[0]; t.classList.add('kx-mono'); };   // a lettermark if a logo file is missing
  t.appendChild(i); return t;
}

// only the lists this file draws: the onboarding's list (.ob-kx) belongs to React and redraws itself on obSync
function kxRender(){ document.querySelectorAll('.kx-list:not(.ob-kx)').forEach(h => h.replaceChildren(...kxRows())); }
function kxRows(){
  return KX_SRC.map(s => {
    const st = s.soon ? {on: false} : kxState(s.id);
    const right = s.soon ? hx('span', 'kx-soon', 'Coming soon')
      : st.on ? (() => { const b = hx('button', 'kx-badge', hx('i', null, ''), st.sample ? 'Sample' : 'Connected'); b.type = 'button'; b.setAttribute('aria-label', s.name + ': ' + (st.sample ? 'sample data' : 'connected') + '. Manage'); b.onclick = () => kxOpen(s, b); return b; })()
      : (() => { const b = hx('button', 'kx-btn', 'Connect'); b.type = 'button'; b.setAttribute('aria-label', 'Connect ' + s.name); b.onclick = () => kxOpen(s, b); return b; })();
    const row = hx('li', 'kx-row' + (st.on ? ' on' : '') + (s.soon ? ' soon' : ''),
      hx('div', 'kx-top', kxLogo(s), hx('div', 'kx-txt', hx('b', null, s.name), hx('span', null, s.soon ? s.blurb : st.on ? st.sub : 'Not connected · ' + s.blurb)), right));
    if (st.on) {
      const bar = hx('div', 'kx-bar', hx('i'));
      bar.style.setProperty('--p', (st.n / 30).toFixed(3)); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', st.n + ' of the last 30 days have data from ' + s.name);
      row.appendChild(hx('div', 'kx-cov', hx('span', null, 'Last 30 days'), bar, hx('span', 'kx-n', st.n + '/30')));
    }
    return row;
  });
}

// the connect sheet: how to export, then the file, then what came in
const KX = {dlg: null, src: null, back: null};
function kxOpen(s, from){
  KX.src = s; KX.back = from || null;
  let d = KX.dlg;
  if (!d) {
    d = document.createElement('dialog'); d.className = 'kx-dlg'; d.setAttribute('aria-labelledby', 'kxTitle');
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => { if (KX.back && KX.back.isConnected) KX.back.focus(); kxRender(); if (window.obSync) window.obSync(); });
    document.body.appendChild(d); KX.dlg = d;
  }
  kxDraw('ready');
  if (!d.open) d.showModal();
}
function kxDraw(phase, info){
  const s = KX.src, d = KX.dlg, st = kxState(s.id);
  const close = hx('button', 'kx-x', ''); close.type = 'button'; close.setAttribute('aria-label', 'Close');
  close.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  close.onclick = () => d.close();
  const title = hx('h2', null, (st.on && !st.sample ? 'Update ' : 'Connect ') + s.name); title.id = 'kxTitle';
  const head = hx('div', 'kx-dhead', kxLogo(s, 56), hx('div', null, title, hx('p', null, st.on && !st.sample ? st.sub : 'Import an export of your ' + s.name + ' data')), close);
  const body = hx('div', 'kx-dbody');
  if (phase === 'ready' || phase === 'error') {
    body.append(hx('p', 'kx-why', 'Myo is a web app, so it reads an export of your data rather than linking to ' + s.name + ' directly. The file is read in your browser.'),
      hx('ol', 'kx-steps', ...s.steps.map(t => hx('li', null, t))));
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = s.accept; inp.multiple = !!s.multiple; inp.className = 'sr-only'; inp.id = 'kxFile'; inp.tabIndex = -1;
    const drop = hx('label', 'kx-drop', inp, hx('b', null, 'Choose your export'), hx('span', null, s.formats + ' · or drop it here'));
    drop.htmlFor = 'kxFile'; drop.tabIndex = 0; drop.setAttribute('role', 'button');
    drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
    ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('over')));
    drop.addEventListener('drop', e => { e.preventDefault(); const fs = [...(e.dataTransfer && e.dataTransfer.files || [])]; if (fs.length) kxImport(s.multiple ? fs : fs.slice(0, 1)); });
    inp.addEventListener('change', () => { const fs = [...inp.files]; if (fs.length) kxImport(fs); });
    body.append(drop);
    if (phase === 'error') body.append(hx('p', 'kx-err', info || 'Couldn’t read that file.'));
    if (st.on && !st.sample && (s.id === 'oura' || s.id === 'garmin' || s.id === 'whoop' || s.id === 'apple')) {
      const rm = hx('button', 'kx-rm', 'Remove ' + s.name + ' data'); rm.type = 'button';
      confirmButton(rm, 'Remove ' + s.name + ' data', async () => { await removeSource(s.id); IMPORT[s.id] = null; dataChanged(); d.close(); });
      body.append(rm);
    }
  } else if (phase === 'busy') {
    const bar = hx('div', 'kx-prog', hx('i')); bar.id = 'kxProg'; bar.style.setProperty('--p', info && info.p != null ? info.p : .08);
    body.append(hx('div', 'kx-busy', hx('b', null, 'Reading your ' + s.name + ' export…'), hx('span', null, info && info.msg || 'This stays in your browser.'), bar));
  } else {
    const tick = hx('span', 'kx-tick', ''); tick.setAttribute('aria-hidden', 'true');
    const ok = hx('button', 'kx-btn wide', 'Done'); ok.type = 'button'; ok.onclick = () => d.close();
    body.append(hx('div', 'kx-done', tick, hx('b', null, s.name + ' connected'), hx('span', null, info || st.sub || 'Imported.')), ok);
  }
  d.replaceChildren(hx('div', 'kx-sheet', head, body));
  const f = d.querySelector('.kx-drop, .kx-btn.wide'); if (f) requestAnimationFrame(() => f.focus({preventScroll: true}));
}
async function kxImport(files){
  const s = KX.src; kxDraw('busy');
  const say = (id, msg, err) => {
    if (err) kxDraw('error', msg);
    else if (/^Imported/.test(msg)) kxDraw('done', msg.replace(/^Imported /, 'Imported ').replace(/\.$/, '') + '.');
    else { const p = $('kxProg'); const t = KX.dlg.querySelector('.kx-busy span'); if (t) t.textContent = msg; void p; }
  };
  if (s.id === 'oura' || s.id === 'garmin') { await importWearable(s.id, files, say); return; }
  // WHOOP and Apple Health: hand the files to the existing inputs and follow their status lines
  const inp = $(s.id === 'whoop' ? 'whoopFile' : 'appleFile'), msg = $(s.id === 'whoop' ? 'whoopMsg' : 'appleMsg');
  if (!inp || !msg) { kxDraw('error', 'Import isn’t available here.'); return; }
  const prog = $('appleProg');
  const watch = new MutationObserver(() => {
    const t = msg.textContent.trim(); if (!t) return;
    if (msg.classList.contains('err')) { watch.disconnect(); kxDraw('error', t); return; }
    if (/^Imported/.test(t)) { watch.disconnect(); kxDraw('done', t); return; }
    const b = $('kxProg'); if (b && s.id === 'apple' && prog) { const w = parseFloat(prog.querySelector('i').style.width) || 0; b.style.setProperty('--p', Math.max(.08, w / 100)); }
    const sp = KX.dlg.querySelector('.kx-busy span'); if (sp) sp.textContent = t.replace(/\s\d+%$/, '');
  });
  watch.observe(msg, {childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class']});
  try { const dt = new DataTransfer(); files.forEach(f => dt.items.add(f)); inp.files = dt.files; inp.dispatchEvent(new Event('change')); }
  catch (e) { watch.disconnect(); kxDraw('error', 'Your browser couldn’t pass the file along. Use the import box below instead.'); }
}

// every Connect / Import entry point in the app opens the same sheet
function kxOpenId(id, from){ const s = KX_SRC.find(x => x.id === id); if (s) kxOpen(s, from || document.activeElement); }

// for the onboarding's data step (src/onboard.js and src/onboard/Onboarding.jsx), which loads outside this closure
window.MyoConnect = {
  sources: () => KX_SRC.map(s => Object.assign({id: s.id, name: s.name, logo: s.logo, blurb: s.blurb, soon: !!s.soon}, s.soon ? {on: false} : kxState(s.id))),
  open: (id, from) => kxOpenId(id, from)
};
