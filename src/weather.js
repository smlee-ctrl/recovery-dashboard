/* ---------- weather backdrop: a soft sky at the top of the page that follows the local weather ----------
   Forecast: Open-Meteo (free, no key). Location: the browser's, only once permission is granted, or a city
   typed in You > Weather backdrop. Without either it shows a plain sky for the time of day (clear or night)
   and claims nothing about the weather. ?wx=rain (clear|partly|overcast|rain|snow|storm|night) forces a scene. */
(() => {
  const SCENES = ['clear', 'partly', 'overcast', 'rain', 'snow', 'storm', 'night'];
  const KEY = 'myo.wx', MODE = 'myo.wx.mode', CITY = 'myo.wx.city', TTL = 30 * 60 * 1000;
  const ls = {get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v){ try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }};

  // WMO weather codes -> scene
  function sceneFor(code, isDay){
    let s = code <= 1 ? 'clear' : code === 2 ? 'partly' : code <= 48 ? 'overcast'
      : code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : 'rain';
    if (!isDay && (s === 'clear' || s === 'partly')) s = 'night';
    return s;
  }


  const band = document.createElement('div');
  band.className = 'wx-band'; band.setAttribute('aria-hidden', 'true');
  // a zero-height layer that clips sideways: the live sky is scaled up a little and leans toward the pointer,
  // which otherwise pushes past the window edge and lets the page scroll sideways
  const clip = document.createElement('div'); clip.className = 'wx-clip'; clip.setAttribute('aria-hidden', 'true');
  clip.appendChild(band); document.body.prepend(clip);

  async function cityCoords(name){
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&format=json&name=${encodeURIComponent(name)}`, {signal: AbortSignal.timeout(12000)});
    const g = r.ok && (await r.json()).results; if (!g || !g.length) throw new Error('city not found');
    return {lat: g[0].latitude, lon: g[0].longitude, label: g[0].name};
  }
  const position = () => new Promise((res, rej) => navigator.geolocation.getCurrentPosition(
    p => res({lat: p.coords.latitude, lon: p.coords.longitude}), rej, {timeout: 10000, maximumAge: 3600000}));

  const root = document.documentElement;
  const forced = new URLSearchParams(location.search).get('wx');
  const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
  let generation = 0, next = 0, context, current, status = '';

  function paint(){
    const mode = ls.get(MODE);
    const city = ls.get(CITY);
    const key = JSON.stringify([mode, city, zone()]);
    if (key !== context) {
      generation++;
      context = key;
      current = null;
      next = 0;
      try {
        const saved = JSON.parse(ls.get(KEY));
        if (saved?.key === key && saved.t <= Date.now() && Date.now() < saved.t + TTL) {
          current = saved;
          next = saved.t + TTL;
        }
      } catch {}
    }
    const preview = SCENES.includes(forced);
    const off = mode === 'off' && !preview;
    const now = Date.now() / 1000;
    const hour = Number(new Intl.DateTimeFormat('en', {timeZone: current?.zone || zone(), hourCycle:'h23', hour:'numeric'}).format(new Date()));
    const {rise, set} = current || {};
    const solar = rise && set && rise < set && Math.abs(now - rise) < 86400;
    const day = solar ? now >= rise && now < set : (current?.day ?? (hour >= 6 && hour < 19));
    const phase = !day ? 'night' : (solar ? now - rise < 5400 : hour < 8) ? 'dawn'
      : (solar ? set - now < 5400 : hour >= 17) ? 'dusk' : hour < 12 ? 'morning' : 'day';
    const scene = preview ? forced : sceneFor(current?.code ?? 0, day);
    const source = off ? 'off' : preview ? 'url' : current ? (city ? 'city' : 'location') : 'time';
    root.dataset.sky = off ? 'off' : preview ? 'day' : phase;
    if (scene !== band.dataset.scene) {
      for (const size of ['desk','phone']) {
        const url = new URL('assets/weather/' + scene + '-' + size + '.webp', document.baseURI);
        root.style.setProperty('--wx-' + size[0], 'url("' + url.href + '")');
      }
      band.dataset.scene = scene;
    }
    band.dataset.source = source;
    band.classList.toggle('on', !off);
    document.body.classList.toggle('wx-dark', !off && (scene === 'night' || scene === 'storm'));
    Object.assign(window.MyoWeather, {scene, source, temp:current?.temp, code:current?.code});
    const message = off ? 'Backdrop off' : status || (current ? (current.label || 'Local weather') + ' — ' + current.zone : 'Using device time');
    document.querySelectorAll('.wx-settings output').forEach(o => { if (o.textContent !== message) o.textContent = message; });
    if (off || preview || mode === 'clock' || Date.now() < next) return;
    next = Date.now() + 300000;
    if (!city && mode !== 'local') return;
    load(++generation, key, city, mode);
  }

  async function load(id, key, city, mode){
    try {
      const p = city ? await cityCoords(city) : await position();
      if (id !== generation) return;
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + p.lat.toFixed(1) + '&longitude=' + p.lon.toFixed(1)
        + '&timezone=auto&forecast_days=1&timeformat=unixtime&daily=sunrise,sunset&current=weather_code,is_day,temperature_2m';
      const response = await fetch(url, {signal: AbortSignal.timeout(12000)});
      if (!response.ok) throw new Error();
      const {current:c, daily, timezone} = await response.json();
      if (id !== generation) return;
      if (!Number.isFinite(c.weather_code)) throw new Error();
      new Intl.DateTimeFormat('en', {timeZone:timezone});
      current = {key, t:Date.now(), zone:timezone, label:p.label, code:c.weather_code, day:c.is_day === 1,
        temp:c.temperature_2m, rise:daily?.sunrise?.[0], set:daily?.sunset?.[0]};
      ls.set(KEY, JSON.stringify(current));
      next = current.t + TTL;
      status = '';
    } catch {
      if (id !== generation) return;
      current = null;
      status = city || mode === 'local' ? 'Weather unavailable. Using device time.' : '';
    }
    paint();
  }

  function settings(){
    const form = document.createElement('form');
    form.className = 'wx-settings rx-card';
    form.innerHTML = '<h3>Weather backdrop</h3><output aria-live="polite"></output>'
      + '<div><button type="button" value="local">Use location</button><button type="button" value="clock">Time only</button><button type="button" value="off">Off</button></div>'
      + '<div><input aria-label="Weather city" placeholder="City" maxlength="60" required><button>Set city</button></div>'
      + '<small>Weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> using your city or approximate location.</small>';
    const input = form.querySelector('input');
    input.value = ls.get(CITY) || '';
    function choose(mode, city){
      input.value = city || '';
      ls.set(CITY, city);
      ls.set(KEY, null);
      ls.set(MODE, mode);
      context = null;
      status = city || mode === 'local' ? 'Checking weather…' : '';
      paint();
    }
    form.querySelectorAll('[type=button]').forEach(b => b.onclick = () => choose(b.value, null));
    form.onsubmit = e => { e.preventDefault(); if (input.value.trim()) choose('city', input.value.trim()); };
    queueMicrotask(paint);
    return form;
  }
  window.MyoWeather = {settings};
  paint();
  setInterval(() => { if (!document.hidden) paint(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) paint(); });
  addEventListener('storage', e => { if (e.key?.startsWith(KEY)) { context = null; status = ''; paint(); } });

  /* ---- motion: hovering the sky (or, on touch screens, the first seconds and a tap up top) brings the weather to life ----
     clouds drift and lean toward the pointer; rain and snow fall, storms flash, stars twinkle, sun motes rise.
     Runs only while live, and never with reduced motion. */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const cv = document.createElement('canvas'); cv.className = 'wx-fx'; band.appendChild(cv);
  const g = cv.getContext('2d');
  let parts = [], live = false, amt = 0, raf = 0, last = 0, flash = 0, W = 0, H = 0, dpr = 1, liveUntil = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  function size(){ dpr = Math.min(2, devicePixelRatio || 1); W = band.offsetWidth; H = band.offsetHeight; cv.width = W * dpr; cv.height = H * dpr; seed(); }
  function seed(){
    const s = band.dataset.scene, area = W * H / 100000; parts = [];
    const n = s === 'rain' ? 90 : s === 'storm' ? 130 : s === 'snow' ? 70 : s === 'night' ? 46 : s === 'clear' || s === 'partly' ? 14 : 0;
    for (let i = 0; i < Math.round(n * Math.min(2.2, Math.max(.6, area))); i++) parts.push({x: R(0, W), y: R(0, H), r: R(.6, 1), p: R(0, 6.28)});
  }
  function frame(t){
    const dt = Math.min(50, t - (last || t)) / 16.7; last = t;
    const want = (live || t < liveUntil) && !reduce.matches ? 1 : 0;
    amt += (want - amt) * .06 * dt;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const s = band.dataset.scene, top = H * .62;
    g.globalAlpha = amt;
    for (const q of parts) {
      if (s === 'rain' || s === 'storm') {
        const v = (s === 'storm' ? 15 : 11) * q.r; q.y += v * dt; q.x += v * .21 * dt;
        if (q.y > top) { q.y = R(-40, H * .18); q.x = R(-60, W); }
        const fade = 1 - Math.max(0, q.y - H * .3) / (top - H * .3);
        g.strokeStyle = `rgba(105,120,138,${.38 * q.r * fade})`; g.lineWidth = q.r * 1.1;
        g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - 3.4 * q.r, q.y - 16 * q.r); g.stroke();
      } else if (s === 'snow') {
        q.p += .02 * dt; q.y += 1.1 * q.r * dt; q.x += Math.sin(q.p) * .5 * dt;
        if (q.y > top) { q.y = R(-10, H * .15); q.x = R(0, W); }
        const fade = 1 - Math.max(0, q.y - H * .3) / (top - H * .3);
        g.fillStyle = `rgba(255,255,255,${.95 * fade})`; g.strokeStyle = `rgba(140,145,165,${.22 * fade})`;
        g.beginPath(); g.arc(q.x, q.y, 1.4 + 2.2 * q.r, 0, 6.28); g.fill(); g.stroke();
      } else if (s === 'night') {
        q.p += .045 * q.r * dt; const a = .25 + .75 * (.5 + .5 * Math.sin(q.p));
        const y = q.y * .32; g.fillStyle = `rgba(255,248,226,${a * .9})`;
        g.beginPath(); g.arc(q.x, y, .7 + q.r, 0, 6.28); g.fill();
      } else if (s === 'clear' || s === 'partly') {
        q.p += .015 * dt; q.y -= .35 * q.r * dt; if (q.y < 0) { q.y = H * R(.35, .5); q.x = R(W * .45, W); }
        const a = .35 * Math.sin(Math.min(1, q.y / (H * .5)) * 3.14);
        g.fillStyle = `rgba(255,236,190,${a})`; g.beginPath(); g.arc(q.x + Math.sin(q.p) * 8, q.y, 2 + 3 * q.r, 0, 6.28); g.fill();
      }
    }
    if (s === 'storm' && amt > .5) { if (flash <= 0 && Math.random() < .004 * dt) flash = 1; }
    if (flash > 0) { g.globalAlpha = flash * .35 * amt; g.fillStyle = '#fffbe9'; g.fillRect(0, 0, W, H * .55); flash -= .05 * dt; }
    g.globalAlpha = 1;
    band.classList.toggle('wx-live', amt > .02);
    if (amt > .002 || want) raf = requestAnimationFrame(frame); else { raf = 0; last = 0; g.clearRect(0, 0, W, H); }
  }
  function wake(ms){ if (ms) liveUntil = performance.now() + ms; if (!raf && !reduce.matches) raf = requestAnimationFrame(frame); }
  function over(x, y){ return band.classList.contains('on') && y + scrollY < band.offsetHeight * .8; }
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const now = over(e.clientX, e.clientY);
    if (now) { band.style.setProperty('--wx-px', ((e.clientX / innerWidth) - .5).toFixed(3)); band.style.setProperty('--wx-py', ((e.clientY / band.offsetHeight) - .5).toFixed(3)); }
    if (now !== live) { live = now; if (live) wake(); }
  }, {passive: true});
  document.addEventListener('mouseleave', () => { live = false; });
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && over(e.clientX, e.clientY)) wake(5000); }, {passive: true});
  addEventListener('resize', size);
  const onScene = () => { size(); if (!matchMedia('(hover: hover)').matches) wake(6000); };
  new MutationObserver(onScene).observe(band, {attributes: true, attributeFilter: ['data-scene']});
  if (band.dataset.scene) onScene();
})();
