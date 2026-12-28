/* ---------- weather backdrop: a soft sky at the top of the page that follows the local weather ----------
   Forecast: Open-Meteo (free, no key). Location: the browser's, only once permission is granted, or a city
   typed in You > Weather backdrop. Without either it shows a plain sky for the time of day (clear or night)
   and claims nothing about the weather. ?wx=rain (clear|partly|overcast|rain|snow|storm|night) forces a scene. */
(() => {
  const SCENES = ['clear', 'partly', 'overcast', 'rain', 'snow', 'storm', 'night'];
  const KEY = 'myo.wx', MODE = 'myo.wx.mode', CITY = 'myo.wx.city', ASKED = 'myo.wx.asked', TTL = 30 * 60 * 1000;
  const ls = {get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v){ try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }};

  // WMO weather codes -> scene
  function sceneFor(code, isDay){
    let s = code <= 1 ? 'clear' : code === 2 ? 'partly' : code <= 48 ? 'overcast'
      : code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : 'rain';
    if (!isDay && (s === 'clear' || s === 'partly')) s = 'night';
    return s;
  }
  const hourScene = () => { const h = new Date().getHours(); return h >= 6 && h < 19 ? 'clear' : 'night'; };

  const band = document.createElement('div');
  band.className = 'wx-band'; band.setAttribute('aria-hidden', 'true');
  // a zero-height layer that clips sideways: the live sky is scaled up a little and leans toward the pointer,
  // which otherwise pushes past the window edge and lets the page scroll sideways
  const clip = document.createElement('div'); clip.className = 'wx-clip'; clip.setAttribute('aria-hidden', 'true');
  clip.appendChild(band); document.body.prepend(clip);

  function show(scene, source){
    if (!SCENES.includes(scene)) scene = hourScene();
    band.style.setProperty('--wx-d', `url("assets/weather/${scene}-desk.webp")`);
    band.style.setProperty('--wx-p', `url("assets/weather/${scene}-phone.webp")`);
    band.dataset.scene = scene; band.dataset.source = source;
    document.body.classList.toggle('wx-dark', scene === 'night' || scene === 'storm');
    // fade in once the image for this screen size has loaded
    const img = new Image(); img.onload = img.onerror = () => band.classList.add('on');
    img.src = `assets/weather/${scene}-${document.body.classList.contains('mb-on') ? 'phone' : 'desk'}.webp`;
    window.MyoWeather = Object.assign(window.MyoWeather || {}, {scene, source});
  }

  async function forecast(lat, lon){
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=weather_code,is_day,temperature_2m`;
    const r = await fetch(u); if (!r.ok) throw new Error('forecast ' + r.status);
    const c = (await r.json()).current;
    const v = {scene: sceneFor(c.weather_code, c.is_day === 1), code: c.weather_code, temp: c.temperature_2m, t: Date.now()};
    ls.set(KEY, JSON.stringify(v)); window.MyoWeather = Object.assign(window.MyoWeather || {}, {temp: v.temp, code: v.code});
    return v;
  }
  async function cityCoords(name){
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&format=json&name=${encodeURIComponent(name)}`);
    const g = r.ok && (await r.json()).results; if (!g || !g.length) throw new Error('city not found');
    return {lat: g[0].latitude, lon: g[0].longitude, label: g[0].name};
  }
  const position = () => new Promise((res, rej) => navigator.geolocation.getCurrentPosition(
    p => res({lat: p.coords.latitude, lon: p.coords.longitude}), rej, {timeout: 10000, maximumAge: 3600000}));

  async function refresh(force){
    const forced = new URLSearchParams(location.search).get('wx');
    if (forced) return show(forced, 'url');
    if (ls.get(MODE) === 'off') { band.classList.remove('on'); document.body.classList.remove('wx-dark'); return; }
    try { const c = JSON.parse(ls.get(KEY) || 'null'); if (!force && c && Date.now() - c.t < TTL) return show(c.scene, 'cache'); } catch (e) {}
    show(hourScene(), 'time'); // until (or unless) a forecast arrives
    try {
      const city = ls.get(CITY);
      if (city) { const p = await cityCoords(city); return show((await forecast(p.lat, p.lon)).scene, 'city'); }
      if (!navigator.geolocation) return;
      const st = navigator.permissions ? (await navigator.permissions.query({name: 'geolocation'}).catch(() => null)) : null;
      // ask the browser once, and never while the onboarding is open; after that only use a granted permission
      if (st && st.state === 'denied') return;
      if (st && st.state === 'prompt' && (ls.get(ASKED) || document.body.classList.contains('ob-open'))) return;
      ls.set(ASKED, '1');
      const p = await position();
      show((await forecast(p.lat, p.lon)).scene, 'location');
    } catch (e) { /* stay on the time-of-day sky */ }
  }

  // You > Weather backdrop: Local / Off, plus an optional city
  function settingsRow(){
    const after = document.getElementById('youTheme') || document.getElementById('youDemo');
    if (!after || document.getElementById('youWeather')) return;
    const row = document.createElement('div'); row.className = 'glass dense you-row th-row'; row.id = 'youWeather';
    row.innerHTML = '<span class="you-text"><b>Weather backdrop</b><span>A sky that follows your local weather</span></span>'
      + '<span class="th-seg wx-seg"><button type="button" data-wx="on">Local</button><button type="button" data-wx="off">Off</button></span>'
      + '<label class="wx-city"><span class="vh">City for the weather</span><input type="text" autocomplete="address-level2" placeholder="Or type a city" maxlength="60"></label>';
    const seg = row.querySelectorAll('.wx-seg button'), input = row.querySelector('input');
    const paint = () => seg.forEach(b => b.setAttribute('aria-pressed', String((ls.get(MODE) === 'off' ? 'off' : 'on') === b.dataset.wx)));
    seg.forEach(b => b.onclick = e => { e.stopPropagation(); ls.set(MODE, b.dataset.wx === 'off' ? 'off' : null); paint(); refresh(true); });
    input.value = ls.get(CITY) || '';
    input.onclick = e => e.stopPropagation();
    input.onchange = () => { const v = input.value.trim(); ls.set(CITY, v || null); ls.set(KEY, null); ls.set(MODE, null); paint(); refresh(true); };
    paint(); after.after(row);
  }

  settingsRow(); new MutationObserver(settingsRow).observe(document.body, {childList: true, subtree: true});
  refresh(false);
  // the onboarding closing is the first good moment to ask for location
  new MutationObserver(() => { if (!document.body.classList.contains('ob-open') && band.dataset.source === 'time') refresh(true); })
    .observe(document.body, {attributes: true, attributeFilter: ['class']});
  // swap desktop/phone art when the layout switches
  let mb = document.body.classList.contains('mb-on');
  addEventListener('resize', () => { const now = document.body.classList.contains('mb-on'); if (now !== mb) { mb = now; show(band.dataset.scene, band.dataset.source); } });
  setInterval(() => { if (!document.hidden) refresh(false); }, TTL);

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
