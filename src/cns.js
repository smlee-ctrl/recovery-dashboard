/* Nervous-system dashboard: Overview, Lumbar & sacral, and Brain. */
(function(){
  'use strict';
  const App = window.MyoApp;
  if (!App || !document.getElementById('cnsDash')) return;

  const DEMO = {
    live: false,
    cns: 75, brain: 74, cervical: 58, thoracic: 63, lumbar: 47, peripheral: 55, autonomic: 66,
    hrv: 48, rhr: 52, sleep: 372, strain: 64.6, debt: 34, bedLate: 13,
    hrvSeries: [44, 46, 45, 49, 47, 50, 48],
    rhrSeries: [54, 53, 55, 52, 53, 51, 52],
    sleepSeries: [390, 410, 360, 400, 372, 355, 372],
    strainSeries: [48, 62, 41, 70, 55, 64.6, 38],
    lumbarSeries: [62, 58, 55, 51, 49, 48, 47],
    loadSeries: [8.2, 11.4, 9.1, 14.2],
    rpeSeries: [7.5, 8, 7, 8.5, 8, 7.5, 8.5],
    focus: 74, clock: 61, stress: 1.2
  };

  const REGIONS = [
    {id: 'overview', name: 'Overview', color: '#f4f4ed'},
    {id: 'brain', name: 'Brain', color: '#3de0b5'},
    {id: 'cervical', name: 'Cervical', color: '#ffb547'},
    {id: 'thoracic', name: 'Thoracic', color: '#ffb547'},
    {id: 'lumbar', name: 'Lumbar & sacral', color: '#ff5e8a'},
    {id: 'peripheral', name: 'Peripheral', color: '#ffb547'},
    {id: 'autonomic', name: 'Autonomic', color: '#ffb547'}
  ];

  const COPY = {
    overview: 'Tap a region to see what is driving its recovery.',
    brain: 'Whole-body recovery signals that track with mental fatigue, sleep, HRV, resting heart rate and stress.',
    lumbar: 'Lower back and hips, estimated from your logged squats, deadlifts and lower-body sessions.',
    cervical: 'Neck and upper spine, estimated from pressing, pulling and overhead work.',
    thoracic: 'Mid-back and trunk, estimated from bracing, rows and loaded carries.',
    peripheral: 'Arms and legs, estimated from the muscles those nerves supply.',
    autonomic: 'Rest-and-recover balance, estimated from HRV and resting heart rate.'
  };

  const state = {region: 'overview', view: 'front', layer: 'cns', mode: 'regions'};
  const $ = id => document.getElementById(id);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const round = v => v == null || Number.isNaN(v) ? null : Math.round(v);
  const hm = m => m == null ? '—' : Math.floor(m / 60) + 'h ' + String(Math.round(m % 60)).padStart(2, '0') + 'm';

  function avg(keys, ready){
    const v = keys.map(k => ready[k]).filter(x => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  }

  function series(key, n){
    const wd = App.WD || [];
    const rows = wd.slice(-n).map(r => r[key]).filter(x => x != null);
    return rows.length ? rows : null;
  }

  function snapshot(){
    const r = App.BYDATE[App.S.sel];
    const B = App.brainScores(App.S.sel);
    const M = App.model();
    const ready = M && M.ready ? M.ready : {};
    if (!r && !B) return {...DEMO};
    const cns = B && B.cog != null ? round(B.cog) : DEMO.cns;
    const brain = B && B.s.focus != null ? round(B.s.focus) : DEMO.brain;
    const autonomic = B && B.s.auto != null ? round(B.s.auto) : DEMO.autonomic;
    const lumbar = ready.lowerback != null ? round(ready.lowerback) : DEMO.lumbar;
    const cervical = avg(['traps', 'shoulders', 'upperback'], ready);
    const thoracic = avg(['upperback', 'lats', 'abdominals', 'obliques'], ready);
    const peripheral = avg(['biceps', 'triceps', 'forearms', 'quads', 'hamstrings', 'calves', 'glutes'], ready);
    const st = App.stressOf(App.S.sel);
    return {
      live: true,
      cns, brain, autonomic, lumbar,
      cervical: cervical == null ? DEMO.cervical : round(cervical),
      thoracic: thoracic == null ? DEMO.thoracic : round(thoracic),
      peripheral: peripheral == null ? DEMO.peripheral : round(peripheral),
      hrv: r && r.hrv != null ? r.hrv : DEMO.hrv,
      rhr: r && r.rhr != null ? r.rhr : DEMO.rhr,
      sleep: r && r.asleep != null ? r.asleep : DEMO.sleep,
      strain: r && r.strain != null ? r.strain : DEMO.strain,
      debt: r && r.debt != null ? r.debt : DEMO.debt,
      bedLate: r && r.bed != null ? Math.max(0, Math.round((r.bed - 0.5) * 60)) : DEMO.bedLate,
      hrvSeries: series('hrv', 7) || DEMO.hrvSeries,
      rhrSeries: series('rhr', 7) || DEMO.rhrSeries,
      sleepSeries: series('asleep', 7) || DEMO.sleepSeries,
      strainSeries: series('strain', 7) || DEMO.strainSeries,
      lumbarSeries: DEMO.lumbarSeries.map((v, i, a) => i === a.length - 1 ? lumbar : v),
      loadSeries: DEMO.loadSeries,
      rpeSeries: DEMO.rpeSeries,
      focus: brain,
      clock: B && B.s.clock != null ? round(B.s.clock) : DEMO.clock,
      stress: st ? st.value : DEMO.stress,
      why: B ? B.why : {}
    };
  }

  function statusOf(v, kind){
    if (kind === 'brain') return v >= 67 ? 'Steady' : v >= 34 ? 'Loaded' : 'Low';
    if (kind === 'lumbar') return v >= 67 ? 'Recovered' : v >= 34 ? 'Recovering' : 'Fatigued';
    return v >= 67 ? 'Recovered' : v >= 34 ? 'Moderate' : 'Low';
  }

  function particleRing(size, value, color, status){
    const wrap = document.createElement('div');
    wrap.className = 'pring s' + size;
    const n = size === 164 ? 72 : 56;
    const cx = size / 2, cy = size / 2, rad = size * 0.42;
    const frac = clamp((value || 0) / 100, 0, 1);
    let dots = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const x = (cx + rad * Math.cos(a)).toFixed(2);
      const y = (cy + rad * Math.sin(a)).toFixed(2);
      const on = i / n <= frac;
      const rr = on ? (size === 164 ? 2.35 : 2.05) : (size === 164 ? 1.35 : 1.2);
      dots += `<circle cx="${x}" cy="${y}" r="${rr}" fill="${on ? color : 'rgba(244,244,237,.22)'}" opacity="${on ? 0.95 : 0.7}"/>`;
    }
    wrap.innerHTML = `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <defs><filter id="pg${size}${value}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <g filter="url(#pg${size}${value})">${dots}</g></svg>`;
    const read = document.createElement('div');
    read.className = 'read';
    read.innerHTML = `<b>${value == null ? '—' : value}</b><span style="color:${color}">${status}</span>`;
    wrap.appendChild(read);
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', (value == null ? 'No data' : value) + ', ' + status);
    return wrap;
  }

  function spark(values, color){
    const w = 220, h = 54, pad = 4;
    const nums = values.filter(v => v != null);
    const min = Math.min(...nums), max = Math.max(...nums);
    const span = max - min || 1;
    const pts = values.map((v, i) => {
      const x = pad + (i / Math.max(values.length - 1, 1)) * (w - pad * 2);
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return [x, y];
    });
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const last = pts[pts.length - 1];
    return `<svg class="cns-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.2" fill="${color}"/></svg>`;
  }

  function bars(values, cls){
    const max = Math.max(...values, 1);
    return `<div class="cns-bars ${cls || ''}">${values.map(v => `<i style="height:${Math.max(10, 100 * v / max)}%"></i>`).join('')}</div>`;
  }

  function forecast(values, color){
    const w = 280, h = 88, pad = 8;
    const min = Math.min(...values) - 4, max = Math.max(...values) + 4;
    const span = max - min || 1;
    const pts = values.map((v, i) => {
      const x = pad + (i / Math.max(values.length - 1, 1)) * (w - pad * 2);
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return x.toFixed(1) + ',' + y.toFixed(1);
    });
    return `<svg class="cns-forecast" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="2"/><circle cx="${pts[pts.length - 1].split(',')[0]}" cy="${pts[pts.length - 1].split(',')[1]}" r="3.4" fill="${color}"/></svg>`;
  }

  function figureMarkup(){
    return `<div class="cns-artwrap">
        <img class="cns-art" src="assets/cns-body-3x.png" alt="Front view of the central nervous system, with a glowing spinal cord, rib cage, brachial plexus and sciatic nerves">
        <button type="button" class="hotspot brain" data-region="brain" aria-label="Brain"></button>
        <button type="button" class="hotspot cervical" data-region="cervical" aria-label="Cervical"></button>
        <button type="button" class="hotspot thoracic" data-region="thoracic" aria-label="Thoracic"></button>
        <button type="button" class="hotspot autonomic" data-region="autonomic" aria-label="Autonomic"></button>
        <button type="button" class="hotspot lumbar" data-region="lumbar" aria-label="Lumbar and sacral"></button>
        <button type="button" class="hotspot peripheral" data-region="peripheral" aria-label="Peripheral"></button>
      </div>
      <div class="cns-webgl" id="cnsWebgl" hidden></div>`;
  }

  let BODYGL = null;
  async function mountWebgl(){
    const host = $('cnsWebgl');
    if (!host || BODYGL || !window.MyoBody3DImport) return;
    try {
      await window.MyoBody3DImport();
      if (!window.MyoBody3D) return;
      BODYGL = window.MyoBody3D.mount(host, {
        ui: false,
        layers: {skin: true, muscles: false, cns: true},
        brain: 75, nerves: 75,
        ready: {},
        onView: v => { state.view = v; render(); }
      });
      await BODYGL.ready;
      host.hidden = false;
      $('cnsFigure').classList.add('has-gl');
      syncWebgl();
    } catch (e) {
      host.hidden = true;
      $('cnsFigure').classList.remove('has-gl');
    }
  }
  function syncWebgl(){
    if (!BODYGL) return;
    const layers = {
      skin: state.layer === 'skin' || state.layer === 'cns' || state.layer === 'muscles',
      muscles: state.layer === 'muscles',
      cns: state.layer === 'cns'
    };
    BODYGL.set({layers, brain: 75, nerves: 75});
    if (BODYGL.setView) BODYGL.setView(state.view);
  }

  function card(html, cls){
    const el = document.createElement('article');
    el.className = 'cns-card' + (cls ? ' ' + cls : '');
    el.innerHTML = html;
    return el;
  }

  function overviewPanel(d){
    const side = document.createDocumentFragment();
    const hero = card('', 'cns-hero');
    hero.append(particleRing(164, d.cns, '#ffb547', statusOf(d.cns)));
    const copy = document.createElement('div');
    copy.innerHTML = `<header><h2>Overall CNS readiness</h2><span class="cns-pill mint">Estimate</span></header>
      <p class="cns-copy">HRV is holding above your baseline and your sleep timing is steady. A short night and moderate stress are what keep it from going higher.</p>
      <p class="cns-note">Blends autonomic balance, sleep, motor drive, stress and focus.</p>`;
    hero.append(copy);
    const metrics = document.createElement('div');
    metrics.className = 'cns-grid';
    metrics.append(
      card(`<header><h3>HRV</h3><span class="cns-pill mint">Measured</span></header><div class="cns-metric">${d.hrv}<small>ms</small></div><div class="cns-delta up">↑ 3 vs 30-day avg</div>${spark(d.hrvSeries, '#8fe0c6')}`),
      card(`<header><h3>Resting HR</h3><span class="cns-pill mint">Measured</span></header><div class="cns-metric">${d.rhr}<small>bpm</small></div><div class="cns-delta down">↑ 1 vs typical</div>${spark(d.rhrSeries, '#ffb547')}`)
    );
    const top = document.createElement('div');
    top.className = 'cns-overview-top';
    top.append(hero, metrics);

    const mid = document.createElement('div');
    mid.className = 'cns-grid two';
    mid.append(
      card(`<header><h3>Sleep</h3><span class="cns-pill mint">Measured</span></header><div class="cns-metric">${hm(d.sleep)}</div><p class="cns-note">Last night · need 7h 20m</p>${bars(d.sleepSeries, '')}<div class="cns-kv"><div><span>Debt</span><b>${hm(d.debt)}</b></div><div><span>Bedtime</span><b>±${d.bedLate} min</b></div></div>`),
      card(`<header><h3>Training strain</h3><span class="cns-pill amber">From training</span></header><div class="cns-metric">${Number(d.strain).toFixed(1)}</div><p class="cns-note">This week · 4-wk avg 58.0</p>${bars(d.strainSeries, 'gold')}<div class="cns-scale"><i></i><span><span>Easy 62%</span><span>Moderate 24%</span><span>Hard 14%</span></span></div>`)
    );

    const coach = card(`<img src="assets/myo/myo-head.webp" alt=""><div><header><h2>Keep today easy and protect tonight’s sleep.</h2><span class="cns-pill mint">Myo’s take</span></header>
      <p class="cns-copy">Why: sleep ran 1h 08m short of your need · resting HR is 1 bpm above normal · HRV is above baseline, so this is a light day, not a rest day.</p>
      <div class="cns-actions"><button type="button" class="cns-btn solid" data-act="walk">Swap to a 20 min walk</button><button type="button" class="cns-btn ghost" data-act="coach">Ask Myo</button></div></div>`, 'cns-coach');

    const bot = document.createElement('div');
    bot.className = 'cns-grid two';
    bot.append(
      card(`<header><h3>Autonomic balance</h3><span class="cns-pill mint">Estimate</span></header>
        <div class="cns-meter"><div class="labs"><span>Activation</span><span>Recovery</span></div><div class="track"><em style="left:${clamp(d.autonomic, 8, 92)}%"></em></div></div>
        <p class="cns-note">66 · leaning toward recovery. HRV ${d.hrv} ms · resting HR ${d.rhr} (+1) · stress ${(d.stress || 0).toFixed(1)} of 3. A wearable trend, not a clinical reading.</p>`),
      card(`<header><h3>Last 14 days</h3><span class="cns-pill mint">Estimate</span></header>
        <p class="cns-note">Dipped after Friday’s intervals, back up since.</p>${bars([42, 48, 51, 46, 55, 60, 58, 62, 64, 61, 68, 70, 73, d.cns], 'mint')}<div class="cns-kv"><div><span></span><b>8 Dec</b></div><div><span></span><b>Today</b></div></div>`)
    );

    side.append(top, mid, coach, bot);
    return side;
  }

  function lumbarPanel(d){
    const frag = document.createDocumentFragment();
    const head = document.createElement('div');
    head.className = 'cns-region-head';
    head.innerHTML = `<button type="button" class="cns-back" data-region="overview">← Overview</button><h2 class="cns-region-title">Lumbar &amp; sacral</h2>`;
    const hero = card('', 'cns-hero region');
    hero.append(particleRing(124, d.lumbar, '#ff5e8a', statusOf(d.lumbar, 'lumbar')));
    const copy = document.createElement('div');
    copy.innerHTML = `<header><h2>Estimated lower-back recovery</h2><span class="cns-pill mint">Estimate</span></header>
      <p class="cns-copy">Load above 80% in about 1.4 days with easy days.</p>
      ${forecast(d.lumbarSeries, '#8fe0c6')}
      <p class="cns-note">From logged load, reps and RPE. Not a measurement of nerve or tissue.</p>`;
    hero.append(copy);
    const top = document.createElement('div');
    top.className = 'cns-region-top';
    top.append(hero, card(`<header><h3>7-day load</h3><span class="cns-pill amber">From training</span></header><div class="cns-metric">${Number(d.loadSeries[d.loadSeries.length - 1]).toFixed(1)}</div><p class="cns-note">+22% vs 4-wk avg</p>${bars(d.loadSeries, 'gold')}<div class="cns-kv"><div><span>Sets</span><b>18</b></div><div><span>Reps</span><b>96</b></div></div>`));
    const mid = document.createElement('div');
    mid.className = 'cns-grid two';
    mid.append(
      card(`<header><h3>Top-set RPE</h3><span class="cns-pill amber">From training</span></header><div class="cns-metric">${Number(d.rpeSeries[d.rpeSeries.length - 1]).toFixed(1)}</div><p class="cns-note">Last squat · avg 7.8</p>${spark(d.rpeSeries, '#ffb547')}`),
      card(`<header><h3>Lower-body days</h3><span class="cns-pill amber">From training</span></header><div class="cns-metric">2<small>×</small></div><p class="cns-note">Per week · usual 2×</p><div class="cns-week">${[0,1,1,0,1,0,0].map(v => `<b class="${v ? 'on' : ''}"></b>`).join('')}</div>`)
    );
    const bot = document.createElement('div');
    bot.className = 'cns-grid two';
    bot.append(
      card(`<header><h3>Recent sessions</h3><span class="cns-pill amber">From training</span></header>
        <ul class="cns-list">
          <li><i></i><span>Fri 18 Dec · Deadlift 5×3 @ 180 kg</span><b>RPE 8.5</b></li>
          <li><i></i><span>Mon 14 Dec · Squat 5×5 @ 120 kg</span><b>RPE 8</b></li>
          <li><i></i><span>Thu 10 Dec · Squat 4×6 @ 115 kg · RDL 3×8</span><b>RPE 7.5</b></li>
          <li><i></i><span>Mon 7 Dec · Deadlift 4×4 @ 160 kg</span><b>RPE 7</b></li>
        </ul>`),
      card(`<header><h3>Context</h3><span class="cns-pill mint">Measured</span></header>
        <div class="cns-kv"><div><span>HRV</span><b>${d.hrv} ms ↑</b></div><div><span>Sleep</span><b>${hm(d.sleep)} ↓</b></div></div>
        <p class="cns-note">Short sleep slows tissue recovery. HRV says your system is coping.</p>`)
    );
    const coach = card(`<img src="assets/myo/myo-head.webp" alt=""><div><header><h2>Skip heavy hinges until Monday.</h2><span class="cns-pill mint">Myo’s take</span></header>
      <p class="cns-copy">Why: deadlift RPE climbed from 7 to 8.5 in two weeks · lower-body volume is 22% above your 4-week average · sleep ran short last night.</p>
      <div class="cns-actions"><button type="button" class="cns-btn solid" data-act="squat">Swap Sunday to a lighter squat day</button><button type="button" class="cns-btn ghost" data-act="coach">Ask Myo</button></div></div>`, 'cns-coach');
    frag.append(head, top, mid, bot, coach);
    return frag;
  }

  function brainPanel(d){
    const frag = document.createDocumentFragment();
    const head = document.createElement('div');
    head.className = 'cns-region-head';
    head.innerHTML = `<button type="button" class="cns-back" data-region="overview">← Overview</button><h2 class="cns-region-title">Brain</h2>`;
    const hero = card('', 'cns-hero region');
    hero.append(particleRing(124, d.brain, '#3de0b5', statusOf(d.brain, 'brain')));
    const copy = document.createElement('div');
    copy.innerHTML = `<header><h2>Neural recovery</h2><span class="cns-pill mint">Estimate</span></header>
      <p class="cns-copy"><b style="color:#3de0b5">${d.brain} · ${statusOf(d.brain, 'brain')}</b> since yesterday. Focus and drive are pulled down by a short night. Sleep timing and HRV are holding up well.</p>
      <p class="cns-note">Sleep &amp; clock ${d.clock} · Autonomic ${d.autonomic} · Stress ${Math.round(100 - (d.stress / 3) * 100)} · Focus ${d.focus}</p>`;
    hero.append(copy);
    const metrics = document.createElement('div');
    metrics.className = 'cns-grid';
    metrics.append(
      card(`<header><h3>HRV</h3><span class="cns-pill mint">Measured</span></header><div class="cns-metric">${d.hrv}<small>ms · 30-day 45</small></div>${spark(d.hrvSeries, '#8fe0c6')}`),
      card(`<header><h3>Resting HR</h3><span class="cns-pill mint">Measured</span></header><div class="cns-metric">${d.rhr}<small>bpm · vs normal</small></div>${spark(d.rhrSeries, '#ffb547')}`)
    );
    const top = document.createElement('div');
    top.className = 'cns-region-top';
    top.append(hero, metrics);
    const mid = document.createElement('div');
    mid.className = 'cns-grid two';
    mid.append(
      card(`<header><h3>Sleep and timing</h3><span class="cns-pill mint">Measured</span></header><div class="cns-metric">${hm(d.sleep)}</div><p class="cns-note">Bedtime 12:41 am · usual 12:14 ± 23 min</p>
        <div class="cns-bars">${[72, 68, 80, 64, 70, 58, 62].map(v => `<i style="height:${v}%;background:rgba(120,160,220,.7)"></i>`).join('')}</div>`),
      card(`<header><h3>Stress</h3><span class="cns-pill mint">Estimate</span></header><div class="cns-metric">${(d.stress || 0).toFixed(1)}</div><p class="cns-note">of 3 · moderate</p>${bars([1.1, 1.4, 1.0, 1.6, 1.3, 1.5, d.stress], 'gold')}`)
    );
    const context = card(`<header><h3>Cognitive context</h3><span class="cns-pill mint">Myo’s read</span></header>
      <p class="cns-copy">Short sleep plus a 147 strain day on Friday is the most likely reason focus feels lower. Nothing here points to a problem; it is a recovery pattern, not a diagnosis.</p>`);
    const coach = card(`<img src="assets/myo/myo-head.webp" alt=""><div><header><h2>Wind down 30 minutes earlier tonight.</h2><span class="cns-pill mint">Myo’s take</span></header>
      <p class="cns-copy">Why: bedtime drifted 27 min later than your usual · you are ${hm(d.debt)} short of your sleep need · HRV is above baseline, so one good night should close the gap.</p>
      <div class="cns-actions"><button type="button" class="cns-btn solid" data-act="wind">Set a wind-down reminder</button><button type="button" class="cns-btn ghost" data-act="coach">Ask Myo</button></div></div>`, 'cns-coach');
    frag.append(head, top, mid, context, coach);
    return frag;
  }

  function genericPanel(d, id){
    const meta = REGIONS.find(r => r.id === id);
    const value = d[id];
    const frag = document.createDocumentFragment();
    const head = document.createElement('div');
    head.className = 'cns-region-head';
    head.innerHTML = `<button type="button" class="cns-back" data-region="overview">← Overview</button><h2 class="cns-region-title">${meta.name}</h2>`;
    const hero = card('', 'cns-hero region');
    const color = id === 'lumbar' ? '#ff5e8a' : id === 'brain' ? '#3de0b5' : '#ffb547';
    hero.append(particleRing(124, value, color, statusOf(value, id)));
    const copy = document.createElement('div');
    copy.innerHTML = `<header><h2>${meta.name} recovery</h2><span class="cns-pill mint">Estimate</span></header>
      <p class="cns-copy">${COPY[id]}</p>
      <p class="cns-note">Estimated from wearable signals and logged training, not a clinical measurement.</p>`;
    hero.append(copy);
    frag.append(head, hero);
    return frag;
  }

  function paintExplorer(d){
    $('cnsSub').textContent = COPY[state.region] || COPY.overview;
    document.querySelectorAll('#cnsView button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
    document.querySelectorAll('#cnsLayer button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.layer === state.layer)));
    document.querySelectorAll('#cnsMode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
    const fig = $('cnsFigure');
    fig.dataset.view = state.view;
    fig.dataset.layer = state.layer;
    fig.querySelectorAll('.hotspot').forEach(h => h.classList.toggle('on', h.dataset.region === state.region));
    syncWebgl();
    document.querySelectorAll('.cns-call, .cns-chip').forEach(b => {
      const id = b.dataset.region;
      b.setAttribute('aria-pressed', String(id === state.region || (id === 'overview' && state.region === 'overview')));
      const val = id === 'overview' ? d.cns : d[id];
      const label = b.querySelector('[data-val]');
      if (label && val != null) label.textContent = val + '%';
    });
    $('cnsSample').hidden = d.live;
    const home = document.querySelector('[data-cns-go="cns"]');
    if (home) home.textContent = state.region === 'overview' ? 'Home' : 'Today';
  }

  function paintPanel(d){
    const host = $('cnsPanel');
    host.replaceChildren();
    if (state.region === 'overview') host.append(overviewPanel(d));
    else if (state.region === 'lumbar') host.append(lumbarPanel(d));
    else if (state.region === 'brain') host.append(brainPanel(d));
    else host.append(genericPanel(d, state.region));
  }

  function render(){
    if (!document.body.classList.contains('is-cns')) return;
    const d = snapshot();
    paintExplorer(d);
    paintPanel(d);
  }

  function setRegion(id){
    state.region = id || 'overview';
    render();
  }

  function bind(){
    $('cnsFigure').innerHTML = figureMarkup();
    mountWebgl();
    document.querySelectorAll('[data-cns-go]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.cnsGo === 'cns') setRegion('overview');
      App.setView(b.dataset.cnsGo);
    }));
    $('cnsHome').addEventListener('click', e => { e.preventDefault(); setRegion('overview'); App.setView('cns'); });
    document.querySelectorAll('#cnsView button').forEach(b => b.addEventListener('click', () => { state.view = b.dataset.view; render(); }));
    document.querySelectorAll('#cnsLayer button').forEach(b => b.addEventListener('click', () => { state.layer = b.dataset.layer; render(); }));
    document.querySelectorAll('#cnsMode button').forEach(b => b.addEventListener('click', () => { state.mode = b.dataset.mode; render(); }));
    document.body.addEventListener('click', e => {
      const regionBtn = e.target.closest('[data-region]');
      if (regionBtn && regionBtn.closest('#cnsDash')) { setRegion(regionBtn.dataset.region); return; }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.dataset.act === 'coach') App.setView('coach');
    });
    $('cnsYou').addEventListener('click', () => App.setView('trends'));
  }

  bind();
  window.MyoCNS = {render, setRegion, state};
  if (location.hash === '#cns' || location.hash === '#brain' || location.hash === '#lumbar') {
    App.setView('cns');
    if (location.hash === '#brain') setRegion('brain');
    if (location.hash === '#lumbar') setRegion('lumbar');
  } else if (App.S.view === 'cns') render();
})();
