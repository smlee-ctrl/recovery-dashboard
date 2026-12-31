/* Myo Figma app brand screens. Reads the same WHOOP, Apple, sample, Sheets, check-in and coach data as the rest of the app. */
(function () {
  const FG = {
    page: 'overview',
    checkStep: 1,
    check: {},
    runLive: false,
    runStart: 0,
    runMin: 35,
    liftStart: 0,
    keypad: '',
    mindTab: 'today',
    cardFilter: 'all',
    cardSort: 'today',
    signMode: 'in',
    signEmail: '',
    signMsg: '',
    coachDraft: '',
    loading: true,
    ring: 'readiness',
  };
  const reduceMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const PREF_KEY = 'myo.figma.prefs.v1';
  const BODY_KEY = 'myo.bodycheck.v1';
  const A = () => window.MyoApp || {};
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const svg = (d) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '1.75');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = d;
    return s;
  };
  const ICO = {
    run: '<circle cx="13" cy="5" r="2"/><path d="m5 20 3-7 3 2 2 5"/><path d="m9 9 3-2 4 3 3-1"/>',
    lift: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.6-7 10-7 10z"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    bike: '<circle cx="6" cy="16" r="3"/><circle cx="18" cy="16" r="3"/><path d="M6 16 10 8h5l3 8M10 8l2 8"/>'
  };
  const prefs = () => { try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}'); } catch (e) { return {}; } };
  const savePrefs = (p) => { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) {} };
  const bodyChecks = () => { try { return JSON.parse(localStorage.getItem(BODY_KEY) || '{}'); } catch (e) { return {}; } };
  const saveBody = (d, row) => { const all = bodyChecks(); all[d] = row; try { localStorage.setItem(BODY_KEY, JSON.stringify(all)); } catch (e) {} };

  function ready() { return !!(A().S && A().BYDATE && typeof A().setView === 'function'); }
  function S() { return A().S; }
  function day() { return (S() && S().sel) || A().TODAY || ''; }
  function rec(d) { return (A().BYDATE && A().BYDATE[d]) || null; }
  function night(d) { return typeof A().nightData === 'function' ? A().nightData(d) : null; }
  function clarity(d) { return typeof A().clarityOn === 'function' ? A().clarityOn(d) : null; }
  function stress(d) { return typeof A().stressOn === 'function' ? A().stressOn(d) : null; }
  function hmSafe(m) { return typeof A().hm === 'function' && m != null ? A().hm(m) : '—'; }
  function dash(v, unit) { return v == null || v === '' ? '—' : String(v) + (unit || ''); }
  function addDays(d, n) { return typeof A().addDays === 'function' ? A().addDays(d, n) : d; }
  function nameOf() {
    const me = A().COACH_ME;
    const n = me && me.name && me.name !== 'You' ? me.name : '';
    return n ? n.split(' ')[0] : '';
  }
  function fullName() {
    const me = A().COACH_ME;
    const n = me && me.name && me.name !== 'You' ? me.name : '';
    return n || 'You';
  }
  function greeting() {
    const h = new Date().getHours();
    const g = h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    const n = nameOf();
    return n ? g + ', ' + n : g;
  }
  function fmtDate(d) {
    try { return new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); }
    catch (e) { return d; }
  }
  function usual(key) {
    const WD = A().WD || [];
    const vals = WD.slice(-30).map((r) => r[key]).filter((v) => v != null);
    if (!vals.length) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }
  function last7(key, map) {
    const d = day();
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const x = addDays(d, -i);
      const r = rec(x);
      out.push({ d: x, v: map ? map(x, r) : r ? r[key] : null });
    }
    return out;
  }
  function planWord(v) {
    if (v == null) return 'No reading';
    const p = typeof A().dayPlan === 'function' ? A().dayPlan(day()) : null;
    return (A().PLAN_WORD && p && A().PLAN_WORD[p]) || (v >= 67 ? 'Train as planned' : v >= 34 ? 'Train light' : 'Rest day');
  }
  function advice() {
    if (typeof A().readinessText === 'function' && rec(day())) return A().readinessText(day());
    const r = rec(day());
    if (!r || r.recovery == null) return 'Import WHOOP or Apple Health, or try sample data, to see today’s readiness.';
    return A().PLAN_ADVICE && A().dayPlan ? A().PLAN_ADVICE[A().dayPlan(day())] : 'Train to how you recovered.';
  }
  function sessionFor(d) {
    const plan = (A().SHEETS && A().SHEETS.plan && A().SHEETS.plan[d]) || [];
    if (plan.length) {
      const x = plan[0];
      return { name: x.name, meta: (x.sets ? x.sets + ' × ' + (x.reps || '') : '') || 'From your plan', kind: /run|ride|zone/i.test(x.name) ? 'run' : 'lift', raw: x };
    }
    const p = typeof A().dayPlan === 'function' ? A().dayPlan(d) : 'easy';
    if (p === 'rest') return { name: 'Rest day', meta: 'Keep today easy and get to bed on time', kind: 'rest' };
    if (p === 'full') return { name: 'Strength session', meta: 'Readiness supports a full session', kind: 'lift' };
    return { name: 'Zone 2 run', meta: '35 min, easy aerobic', kind: 'run' };
  }
  function checkToday() { return typeof A().mdCheck === 'function' ? A().mdCheck(day()) : null; }
  function streakCount() {
    if (typeof A().mdRows !== 'function' || !A().TODAY) return { n: 0, start: null };
    const days = new Set(A().mdRows('mental_checkins').map((r) => r.date));
    let n = 0, d = A().TODAY;
    while (days.has(d)) { n++; d = addDays(d, -1); }
    return { n, start: n ? addDays(A().TODAY, 1 - n) : null };
  }
  function demoOn() { return !!(A().DEMO && A().DEMO.on); }

  const RING_TONE = {
    readiness: { fill: '#A6B89A', label: '#A6B89A' },
    sleep: { fill: '#7C8CFF', label: '#7C8CFF' },
    clarity: { fill: '#FF5E8A', label: '#FF5E8A' }
  };
  let RING_SEQ = 0;
  function ringTone(tone) {
    if (RING_TONE[tone]) return tone;
    if (tone === '#7C8CFF' || tone === '#8C9BAA' || tone === '#8c9baa') return 'sleep';
    if (tone === '#FF5E8A' || tone === '#C47F72' || tone === '#c47f72') return 'clarity';
    return 'readiness';
  }
  function ringBlur(size) {
    if (size <= 56) return 0.14 * (size / 56);
    if (size <= 68) return 0.34 * (size / 68);
    if (size <= 156) return 0.78 * (size / 156);
    return 0.45 * (size / 180);
  }
  function ringMaskPath(size, frac) {
    const cx = size / 2, cy = size / 2, r = size;
    if (frac <= 0) return '';
    if (frac >= 0.999) return 'M0 0H' + size + 'V' + size + 'H0Z';
    const a1 = -Math.PI / 2 + frac * Math.PI * 2;
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const large = frac > 0.5 ? 1 : 0;
    return 'M' + cx + ' ' + cy + 'L' + cx + ' ' + (cy - r) + 'A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1 + ' ' + y1 + 'Z';
  }
  function particleRing(value, max, label, size, tone, big) {
    const kind = ringTone(tone);
    const colors = RING_TONE[kind];
    const wrap = el('button', 'fg-ring' + (size < 64 ? ' xs' : size < 100 ? ' sm' : size > 160 ? ' xl' : ' lg'));
    wrap.type = 'button';
    wrap.dataset.tone = kind;
    const frac = value == null || max == null ? 0 : Math.max(0, Math.min(1, value / max));
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    s.setAttribute('width', String(size));
    s.setAttribute('height', String(size));
    s.setAttribute('viewBox', '0 0 ' + size + ' ' + size);
    s.setAttribute('aria-hidden', 'true');
    const uid = 'fgRing' + (++RING_SEQ);
    const scale = size / 156;
    const parts = window.MYO_RING_PARTICLES || [];
    const track = document.createElementNS(ns, 'g');
    track.setAttribute('class', 'fg-ring-track');
    const fill = document.createElementNS(ns, 'g');
    fill.setAttribute('class', 'fg-ring-fill');
    const glow = document.createElementNS(ns, 'g');
    glow.setAttribute('filter', 'url(#' + uid + 'Blur)');
    const dots = document.createElementNS(ns, 'g');
    parts.forEach((p) => {
      const cx = p[0] * scale, cy = p[1] * scale;
      const t = document.createElementNS(ns, 'circle');
      t.setAttribute('cx', String(cx)); t.setAttribute('cy', String(cy));
      t.setAttribute('r', String(p[2] * scale)); t.setAttribute('opacity', String(p[3]));
      t.setAttribute('fill', '#242522');
      track.append(t);
      const g = document.createElementNS(ns, 'circle');
      g.setAttribute('cx', String(cx)); g.setAttribute('cy', String(cy));
      g.setAttribute('r', String(p[4] * scale)); g.setAttribute('opacity', '0.3');
      g.setAttribute('fill', colors.fill);
      glow.append(g);
      const d = document.createElementNS(ns, 'circle');
      d.setAttribute('cx', String(cx)); d.setAttribute('cy', String(cy));
      d.setAttribute('r', String(p[5] * scale));
      d.setAttribute('fill', colors.fill);
      dots.append(d);
    });
    fill.append(glow, dots);
    const defs = document.createElementNS(ns, 'defs');
    const filt = document.createElementNS(ns, 'filter');
    filt.setAttribute('id', uid + 'Blur');
    filt.setAttribute('x', '-4'); filt.setAttribute('y', '-4');
    filt.setAttribute('width', String(size + 8)); filt.setAttribute('height', String(size + 8));
    filt.setAttribute('filterUnits', 'userSpaceOnUse');
    filt.setAttribute('color-interpolation-filters', 'sRGB');
    const blur = document.createElementNS(ns, 'feGaussianBlur');
    blur.setAttribute('stdDeviation', String(ringBlur(size)));
    filt.append(blur);
    defs.append(filt);
    wrap.dataset.fraction = frac;
    const maskPath = ringMaskPath(size, frac);
    if (maskPath) {
      const mask = document.createElementNS(ns, 'mask');
      mask.setAttribute('id', uid + 'Mask');
      mask.setAttribute('maskUnits', 'userSpaceOnUse');
      mask.setAttribute('mask-type', 'alpha');
      mask.style.maskType = 'alpha';
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', maskPath);
      path.setAttribute('fill', '#fff');
      mask.append(path);
      defs.append(mask);
      fill.setAttribute('mask', 'url(#' + uid + 'Mask)');
    } else {
      fill.setAttribute('display', 'none');
    }
    s.append(defs, track, fill);
    wrap.append(s);
    const nbox = el('div', 'n');
    const shown = big != null ? String(big) : value == null ? '—' : String(Math.round(value));
    const num = el('b', shown.length > 4 ? 'long' : null, shown);
    nbox.append(num);
    if (label) {
      const cap = el('span', null, label);
      if (size < 100) cap.style.color = colors.label;
      else if (size >= 160) cap.style.color = '#777873';
      else cap.style.color = colors.label;
      nbox.append(cap);
    }
    wrap.append(nbox);
    return wrap;
  }
  function btn(label, kind, fn) {
    const b = el('button', 'fg-btn ' + (kind || 'primary'), label);
    b.type = 'button';
    if (fn) b.onclick = fn;
    return b;
  }
  function iconBtn(label, src, fn) {
    const b = el('button', 'fg-iconbtn');
    b.type = 'button';
    b.setAttribute('aria-label', label);
    if (src) { const i = el('img'); i.src = src; i.alt = ''; b.append(i); }
    b.onclick = fn;
    return b;
  }
  function card(...kids) { const c = el('section', 'fg-card'); kids.forEach((k) => k && c.append(k)); return c; }
  function metric(label, value, note, warn) {
    const d = el('div');
    d.append(el('span', null, label), el('b', null, value));
    if (note) d.append(el('small', warn ? 'warn' : null, note));
    return d;
  }
  function kv(k, v) {
    const r = el('div', 'fg-kv');
    r.append(el('span', 'fg-muted', k), el('b', null, v));
    return r;
  }

  function go(page) {
    document.querySelectorAll('.mg-layer').forEach((n) => n.remove());
    document.body.classList.remove('mg-open');
    FG.page = page;
    const map = {
      overview: 'overview', weekly: 'overview', readiness: 'detail', 'readiness-detail': 'detail', sleep: 'detail', 'sleep-detail': 'detail', heart: 'detail', body: 'overview',
      clarity: 'detail', 'mind-clarity': 'mind', mind: 'mind', training: 'training', plan: 'training',
      'session-run': 'session', 'session-run-live': 'session', 'session-strength': 'session', 'session-weight': 'session',
      'lift-readiness': 'training', coach: 'coach', you: 'you', settings: 'you', account: 'page', notifications: 'page',
      units: 'you', support: 'you', mydata: 'page', streak: 'you', devices: 'page', calendar: 'page', sheets: 'page',
      checkin: 'mind', 'mind-cards': 'mind', 'mind-train': 'mind', 'mind-prepare': 'mind', 'mind-journal': 'mind', 'mind-insights': 'mind',
      signin: 'overview', signup: 'overview', 'sign-link': 'overview', 'sign-error': 'overview'
    };
    const view = map[page] || 'overview';
    if (page === 'sleep' || page === 'sleep-detail' || page === 'readiness' || page === 'readiness-detail' || page === 'clarity' || page === 'heart') {
      (window.setView || A().setView)('detail', page === 'sleep-detail' ? 'sleep' : page === 'readiness-detail' ? 'readiness' : page);
    } else if (view === 'page') {
      (window.setView || A().setView)('you');
    } else (window.setView || A().setView)(view);
    FG.page = page;
    render();
    window.scrollTo({ top: 0 });
  }

  function headerHome() {
    const top = el('div', 'fg-top');
    const left = el('div');
    const date = el('button','fg-date mc-date-trigger',fmtDate(day()));
    date.type='button';
    date.setAttribute('aria-haspopup','dialog');
    date.onclick=()=>A().openMyoCalendar(day(),d=>{
      S().sel=d;
      A().renderAll();
      render();
      document.querySelector('.fg-date.mc-date-trigger')?.focus({preventScroll:true});
    },true);
    left.append(el('h1','fg-hello',greeting()),date);
    top.append(left, iconBtn('You: account and settings', 'assets/figma/icon-user.svg', () => go('you')));
    return top;
  }
  function headerNav(title, back, brand) {
    const wrap = el('div');
    if (brand) {
      const row = el('div', 'fg-brandrow');
      const img = el('img'); img.src = 'assets/brand/myo-lockup.svg'; img.alt = 'Myo';
      row.append(img);
      wrap.append(row);
    }
    const h = el('div', 'fg-navh');
    h.append(iconBtn('Back', 'assets/figma/icon-back.svg', () => go(back || 'overview')), el('h1', null, title), el('span', 'fg-side'));
    wrap.append(h);
    return wrap;
  }
  function weekStrip() { return A().weekStripNode(true, render); }
  function bindTabs(bar) {
    const buttons = [...bar.querySelectorAll('.fg-tab')];
    const lens = el('div','myo-lens');
    lens.setAttribute('aria-hidden','true');
    bar.prepend(lens);
    let drag, blockClick = false;
    function point(button) {
      lens.hidden = !button;
      if (button) lens.style.transform = 'translateX(' + buttons.indexOf(button)*100 + '%)';
    }
    function reset() {
      drag = null;
      bar.classList.remove('tracking');
      point(bar.querySelector('[aria-current]'));
    }
    bar.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      blockClick = false;
      drag = {id:e.pointerId,x:e.clientX};
    });
    bar.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.active && Math.abs(e.clientX-drag.x) < 7) return;
      if (!drag.active) {
        drag.active = true;
        bar.setPointerCapture(e.pointerId);
        bar.classList.add('tracking');
      }
      const target = document.elementFromPoint(e.clientX,e.clientY)?.closest('.fg-tab');
      drag.target = buttons.includes(target) ? target : null;
      point(drag.target || bar.querySelector('[aria-current]'));
    });
    bar.addEventListener('pointerup', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const {active,target} = drag;
      drag = null;
      bar.classList.remove('tracking');
      if (active) {
        blockClick = true;
        if (target && !target.hasAttribute('aria-current')) {
          if (bar.contains(document.activeElement)) document.activeElement.blur();
          target.click();
        }
        else reset();
      }
    });
    bar.addEventListener('click', e => {
      if (blockClick && e.detail) { e.stopPropagation(); blockClick = false; }
    },true);
    bar.addEventListener('pointercancel',reset);
    bar.addEventListener('lostpointercapture', e => { if (e.target === bar && drag?.active) reset(); });
    bar.addEventListener('keydown', e => {
      const i = buttons.indexOf(e.target);
      if (i < 0 || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      buttons[e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length-1 :
        (i + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length].focus();
    });
    reset();
  }
  function tabs(existing) {
    const items = [
      ['overview', 'Recovery', 'assets/figma/icon-home.svg'],
      ['training', 'Workouts', 'assets/figma/icon-calendar.svg'],
      ['mind', 'Mental', 'assets/figma/icon-mental.svg']
    ];
    const current = ['training', 'plan', 'session-run', 'session-run-live', 'session-strength', 'session-weight', 'lift-readiness'].includes(FG.page)
      ? 'training'
      : ['mind', 'mind-clarity', 'mind-cards', 'mind-train', 'mind-prepare', 'mind-journal', 'mind-insights', 'checkin', 'clarity'].includes(FG.page) ? 'mind' : 'overview';
    const active = ['you', 'settings', 'account', 'notifications', 'units', 'support', 'mydata', 'streak', 'devices', 'calendar', 'sheets', 'coach'].includes(FG.page)
      ? -1 : items.findIndex(([id]) => id === current);
    if (existing) {
      const lens = existing.querySelector('.myo-lens');
      existing.querySelectorAll('.fg-tab').forEach((button,i) => {
        if (i === active) button.setAttribute('aria-current','page');
        else button.removeAttribute('aria-current');
      });
      lens.hidden = active < 0;
      lens.style.transform = 'translateX(' + active*100 + '%)';
      return existing;
    }
    const nav = el('nav', 'fg-tabs');
    nav.setAttribute('aria-label', 'Dashboard views');
    const bar = el('div', 'fg-tabbar');
    items.forEach(([id, label, src],i) => {
      const b = el('button', 'fg-tab');
      b.type = 'button';
      const img = el('img'); img.src = src; img.alt = ''; img.draggable = false;
      b.append(img, el('span', null, label));
      if (i === active) b.setAttribute('aria-current', 'page');
      b.onclick = () => go(id);
      bar.append(b);
    });
    bindTabs(bar);
    const av = el('button', 'fg-avatar');
    av.type = 'button';
    av.setAttribute('aria-label', 'Coach');
    const im = el('img'); im.src = 'assets/figma/torchbearer.png'; im.alt = '';
    av.append(im);
    av.onclick = () => go('coach');
    nav.append(bar, av);
    return nav;
  }

  function screenOverview() {
    const root = el('div', 'fg-today');
    const r = rec(day());
    const n = night(day());
    const c = clarity(day());
    const st = stress(day());
    if (demoOn()) {
      const ban = el('div', 'fg-banner');
      ban.append(el('span', null, 'Sample data. Every number here is made up.'), btn('Turn off', 'ghost', () => { A().setDemo(false); render(); }));
      root.append(ban);
    }
    root.append(headerHome(), weekStrip());
    if (!r) {
      root.append(card(el('h2', 'fg-h', 'Readiness'), el('p', 'fg-muted', 'No recovery reading for this day yet.'), btn('Try sample data', 'primary block', () => { A().setDemo(true); render(); })));
    } else {
      const sleepPct = n && n.need ? Math.round(100 * n.asleep / n.need) : (r.asleep && r.need ? Math.round(100 * r.asleep / r.need) : null);
      const titles = { sleep: 'Sleep', readiness: 'Readiness', clarity: 'Clarity' };
      const details = { sleep: 'sleep-detail', readiness: 'readiness-detail', clarity: 'clarity' };
      const orderKeys = ['sleep', 'readiness', 'clarity'];
      const head = el('div', 'fg-ready-head');
      const info = el('button', 'fg-ready-info');
      info.type = 'button';
      info.setAttribute('aria-label', 'Open details');
      const infoImg = el('img'); infoImg.src = 'assets/figma/icon-info.svg'; infoImg.alt = '';
      info.append(infoImg);
      info.onclick = () => go(details[FG.ring] || 'readiness-detail');
      head.append(el('p', 'fg-ready-kicker', titles[FG.ring] || 'Readiness'), info);
      const rings = el('div', 'fg-rings');
      const idx = Math.max(0, orderKeys.indexOf(FG.ring));
      const leftKey = orderKeys[(idx + 2) % 3];
      const rightKey = orderKeys[(idx + 1) % 3];
      const spec = {
        sleep: [sleepPct, 100, 'Sleep', sleepPct == null ? '—' : sleepPct + '%'],
        readiness: [r.recovery, 100, 'Readiness', r.recovery],
        clarity: [c, 100, 'Clarity', c == null ? '—' : c]
      };
      function ringFor(key, size) {
        const [val, max, label, big] = spec[key];
        const ring = particleRing(val, max, label, size, key, big);
        ring.setAttribute('aria-label', label + (big == null || big === '—' ? '' : ', ' + big));
        ring.onclick = () => { if (FG.ring === key) go(details[key]); else { FG.ring = key; render(); } };
        return ring;
      }
      const prev = el('button', 'fg-ring-nav');
      prev.type = 'button';
      prev.setAttribute('aria-label', 'Previous ring');
      const prevImg = el('img'); prevImg.src = 'assets/figma/icon-chevron-left.svg'; prevImg.alt = '';
      prev.append(prevImg);
      prev.onclick = () => { FG.ring = leftKey; render(); };
      const next = el('button', 'fg-ring-nav next');
      next.type = 'button';
      next.setAttribute('aria-label', 'Next ring');
      const nextImg = el('img'); nextImg.src = 'assets/figma/icon-chevron-right.svg'; nextImg.alt = '';
      next.append(nextImg);
      next.onclick = () => { FG.ring = rightKey; render(); };
      const left = ringFor(leftKey, 68); left.classList.add('side', 'left');
      const mid = ringFor(FG.ring, 156); mid.classList.add('main');
      const right = ringFor(rightKey, 68); right.classList.add('side', 'right');
      rings.append(prev, left, mid, right, next);
      const pager = el('div', 'fg-pager');
      pager.setAttribute('aria-hidden', 'true');
      orderKeys.forEach((k) => pager.append(el('i', k === FG.ring ? 'on' : '')));
      const copy = el('p', 'fg-ready-copy', FG.ring === 'sleep' && typeof A().sleepText === 'function' ? A().sleepText(day()) : FG.ring === 'clarity' && typeof A().clarityText === 'function' ? A().clarityText(day()) : advice());
      const mets = el('div', 'fg-metrics');
      const sleepShort = n && n.need && n.asleep < n.need - 15;
      mets.append(
        metric('Sleep', n ? hmSafe(n.asleep) : '—', sleepShort ? '↓ Short' : n ? '↔ Need met' : '', sleepShort),
        metric('HRV', dash(r.hrv, ' ms'), r.hrv && r.hrv30 && r.hrv >= r.hrv30 * 0.95 ? '↔ Steady' : r.hrv ? '↓ Low' : ''),
        metric('Stress', dash(st), st != null && typeof A().stressWord === 'function' ? (st < 34 ? '↓ ' : '↑ ') + A().stressWord(st) : '')
      );
      const readyCard = card(head, rings, pager, copy, mets);
      readyCard.classList.add('fg-ready');
      root.append(readyCard);
    }
    const ck = el('button', 'fg-item plain');
    ck.type = 'button';
    ck.append(el('b', null, 'Morning check-in'), el('span', 'fg-chip', checkToday() ? 'Done' : 'Start'));
    ck.onclick = () => { FG.checkStep = 1; go('checkin'); };
    root.append(ck);

    const sess = sessionFor(day());

    const sc = el('button', 'fg-item');
    sc.type = 'button';
    const ico = el('div', 'fg-ico'); ico.append(svg(sess.kind === 'lift' ? ICO.lift : ICO.run));
    const tx = el('div'); tx.append(el('b', null, sess.name), el('span', null, sess.meta));
    sc.append(ico, tx, el('span', 'fg-chip good', 'Check in'));
    sc.onclick = () => go(sess.kind === 'lift' ? 'session-strength' : 'session-run');
    const cal = typeof A().calDay === 'function' ? A().calDay(day()) : null;
    const note = cal && cal.first != null && cal.first < 11
      ? card(el('p', 'fg-muted', 'First event at ' + A().h24(cal.first) + '. Finish by ' + A().h24(cal.first - 0.25) + ' to keep your morning clear.'))
      : null;
    const activities = el('details', 'today-activities');
    activities.open = true;
    activities.append(el('summary', null, 'Today’s activities'), sc);
    if (note) activities.append(note);
    activities.append(btn('Workouts', 'ghost', () => go('training')));

    const wr = el('button', 'fg-item');
    wr.type = 'button';
    const wi = el('div', 'fg-ico'); wi.append(svg(ICO.cal));
    const wt = el('div'); wt.append(el('b', null, 'Weekly review'), el('span', null, 'Sleep, mind and load for the last 7 days'));
    wr.append(wi, wt, el('span', 'fg-chip', 'Sunday'));
    wr.onclick = () => go('weekly');
    root.insertBefore(wr, ck);

    const coach = card();
    coach.classList.add('fg-coach');
    const ch = el('div', 'fg-coachhead');
    const face = el('img'); face.src = 'assets/figma/torchbearer.png'; face.alt = '';
    const ht = el('div'); ht.append(el('b', null, "Myo's take"), el('div', 'fg-meta', 'Today'));
    ch.append(face, ht);
    coach.append(ch, el('h2', 'fg-h', advice()), el('div', 'fg-actions'));
    coach.lastChild.append(btn('Ask Coach', 'primary', () => go('coach')));
    root.append(coach, activities, window.myoHealthMonitor(r));
    return root;
  }

  function avg(vals) {
    const v = vals.filter((x) => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  }
  function chartCard(title, series, unit, sub) {
    const c = card(el('h2', 'fg-h', title), el('p', 'fg-meta', sub || ''));
    const bars = el('div', 'fg-bars');
    const max = Math.max(1, ...series.map((x) => x.v || 0));
    series.forEach((x, i) => {
      const s = el('span', i === series.length - 1 ? 'on' : '');
      const bar = el('i');
      bar.style.height = ((x.v || 0) / max) * 88 + 'px';
      const label = x.v == null ? '—' : (unit === 'h' ? x.v.toFixed(1) : String(Math.round(x.v)));
      s.append(el('b', null, label), bar, el('b', null, new Date(x.d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'narrow' })));
      bars.append(s);
    });
    c.append(bars);
    return c;
  }
  function lineCard(title, series) {
    const c = card(el('h2', 'fg-h', title));
    const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgEl.setAttribute('class', 'fg-chart');
    svgEl.setAttribute('viewBox', '0 0 320 140');
    const vals = series.map((x) => x.v).filter((v) => v != null);
    const lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 1;
    const pts = series.map((x, i) => [20 + i * 46, x.v == null ? null : 110 - ((x.v - lo) / Math.max(1, hi - lo)) * 80]);
    let d = '';
    pts.forEach((p) => { if (p[1] == null) return; d += (d ? ' L ' : 'M ') + p[0] + ' ' + p[1]; });
    svgEl.innerHTML = '<path d="' + d + '" fill="none" stroke="#5F7553" stroke-width="2"/>';
    c.append(svgEl);
    return c;
  }

  function screenWeekly() {
    const root = el('div');
    root.append(headerNav('Weekly review', 'overview'));
    const sleep = last7('asleep', (d) => { const n = night(d); return n ? n.asleep / 60 : null; });
    const load = last7('strain');
    const mind = last7(null, (d) => clarity(d));
    const avgS = avg(sleep.map((x) => x.v));
    const avgL = avg(load.map((x) => x.v));
    const avgM = avg(mind.map((x) => x.v));
    root.append(chartCard('Sleep', sleep, 'h', avgS != null ? 'Average ' + avgS.toFixed(1) + 'h' + (usual('asleep') ? ', usual ' + hmSafe(usual('asleep')) : '') : 'No sleep readings this week'));
    root.append(chartCard('Training load', load, '', avgL != null ? 'Average strain ' + avgL.toFixed(1) : 'No load readings this week'));
    root.append(lineCard('Mind', mind));
    if (avgM != null) root.lastChild.insertBefore(el('p', 'fg-meta', 'Clarity averaged ' + Math.round(avgM)), root.lastChild.querySelector('.fg-chart'));
    const notes = card(el('h2', 'fg-h', 'What linked up this week'));
    const bits = [];
    if (avgS != null) bits.push('Average sleep this week was ' + avgS.toFixed(1) + ' hours.');
    if (avgL != null) bits.push('Average training load was ' + avgL.toFixed(1) + '.');
    if (avgM != null) bits.push('Clarity averaged ' + Math.round(avgM) + '.');
    if (!bits.length) bits.push('Not enough readings this week to compare sleep, load and mind.');
    bits.forEach((t) => notes.append(el('p', 'fg-muted', t)));
    root.append(notes, btn('Plan next week with Coach', 'primary block', () => go('coach')));
    root.append(el('p', 'fg-meta', 'Patterns from your own data, not medical advice.'));
    return root;
  }

  function detailTabs(active) {
    const seg = el('div', 'fg-seg');
    [['readiness', 'READINESS'], ['sleep', 'SLEEP'], ['heart', 'HEART'], ['body', 'BODY'], ['clarity', 'CLARITY']].forEach(([id, label]) => {
      const b = el('button', null, label);
      b.type = 'button';
      if (id === active) b.setAttribute('aria-current', 'page');
      b.onclick = () => go(id);
      seg.append(b);
    });
    return seg;
  }
  function rangeBar(value, lo, hi, usual) {
    const wrap = el('div', 'fg-range');
    const span = Math.max(1, hi - lo);
    const fill = el('i');
    fill.style.left = '0';
    fill.style.width = value == null ? '0' : Math.max(0, Math.min(100, ((value - lo) / span) * 100)) + '%';
    const knob = el('u');
    knob.style.left = value == null ? '0' : 'calc(' + Math.max(0, Math.min(100, ((value - lo) / span) * 100)) + '% - 9px)';
    wrap.append(fill, knob);
    return wrap;
  }
  function dots(frac, color) {
    const box = el('div', 'fg-dots');
    const n = 40, on = Math.round(n * Math.max(0, Math.min(1, frac || 0)));
    for (let i = 0; i < n; i++) { const d = el('i', i < on ? 'on' : ''); if (i < on && color) d.style.background = color; box.append(d); }
    return box;
  }
  function movers(kind) {
    const box = card(el('div', 'fg-row'));
    box.firstChild.append(el('h2', 'fg-h', kind === 'hrv' ? 'What moves your HRV' : kind === 'sleep' ? 'What moves your sleep' : kind === 'load' ? 'What moves your load' : 'What moves your clarity'), el('span', 'fg-meta', 'Last 30 days'));
    const WD = (A().WD || []).slice(-30);
    if (WD.length < 8) {
      box.append(el('p', 'fg-muted', 'Need more days of data before patterns show up.'));
      return box;
    }
    const late = WD.filter((r) => r.bed != null && r.bed >= 2);
    const early = WD.filter((r) => r.bed != null && r.bed < 1);
    if (late.length >= 3 && early.length >= 3) {
      const key = kind === 'hrv' ? 'hrv' : kind === 'sleep' ? 'asleep' : 'recovery';
      const a = avg(late.map((r) => r[key])), b = avg(early.map((r) => r[key]));
      if (a != null && b != null) {
        const row = el('div', 'fg-item plain');
        row.append(el('div'), el('span', 'fg-chip', Math.abs(a - b) > (key === 'asleep' ? 20 : 3) ? 'Strong' : 'Moderate'));
        row.firstChild.append(el('b', null, 'Bedtime after 02:00'), el('span', null, (a - b > 0 ? '+' : '') + Math.round(a - b) + (key === 'asleep' ? ' min sleep' : key === 'hrv' ? ' ms HRV' : ' readiness') + ', n = ' + late.length));
        box.append(row);
      }
    } else box.append(el('p', 'fg-muted', 'Not enough paired nights yet to rank what moves this score.'));
    return box;
  }

  function screenMetricDetail(kind) {
    const titles = { readiness: 'Readiness', sleep: 'Sleep', heart: 'Heart', body: 'Body', clarity: 'Clarity' };
    const heads = { readiness: 'Readiness', sleep: 'Sleep & Recovery', heart: 'Heart & Circulation', body: 'Body & Training Load', clarity: 'Mind & Clarity' };
    const root = el('div');
    root.append(headerNav(titles[kind], kind === 'clarity' ? 'mind' : 'overview'), detailTabs(kind));
    if (kind !== 'readiness') {
      const fig = el('img', 'fg-figure'); fig.src = 'assets/figma/figure.png'; fig.alt = '';
      root.append(fig, el('h2', 'fg-title', heads[kind]));
    }
    const r = rec(day()) || {};
    const n = night(day());
    if (kind === 'sleep') {
      const usualA = usual('asleep');
      root.append(el('p', 'fg-meta', 'Time asleep'), el('p', 'fg-hero-n', n ? hmSafe(n.asleep) : '—'));
      if (n && usualA) root.append(rangeBar(n.asleep / 60, 5, 9, usualA / 60), el('p', 'fg-muted', Math.round(100 * n.asleep / usualA) + '% of your usual. Usual ' + hmSafe(usualA) + '.'));
      const pair = el('div', 'fg-metrics'); pair.style.gridTemplateColumns = '1fr 1fr';
      pair.append(metric('Deep sleep', n && n.deep != null ? hmSafe(n.deep) : '—', ''), metric('Bedtime', n && n.bed != null && A().h24 ? A().h24(n.bed) : '—', ''));
      root.append(card(pair, dots(n && n.deep && usual('deep') ? n.deep / usual('deep') : 0, '#8C9BAA')));
      root.append(lineCard('Sleep, last 7 nights', last7('asleep', (d) => { const x = night(d); return x ? x.asleep / 60 : null; })));
      root.append(movers('sleep'));
    } else if (kind === 'heart') {
      root.append(el('p', 'fg-meta', 'Resting heart rate'), el('p', 'fg-hero-n', dash(r.rhr)));
      if (r.rhr != null) root.append(rangeBar(r.rhr, 44, 64, r.rhr30), el('p', 'fg-muted', r.rhr30 ? 'Usual ' + Math.round(r.rhr30) + ' bpm.' : ''));
      const pair = el('div', 'fg-metrics'); pair.style.gridTemplateColumns = '1fr 1fr';
      pair.append(metric('HRV', dash(r.hrv, ' ms'), r.hrv30 ? '30-day avg ' + Math.round(r.hrv30) : ''), metric('HR recovery', '—', 'Needs a hard session'));
      root.append(card(pair));
      root.append(lineCard('HRV, last 7 days', last7('hrv')));
      root.append(movers('hrv'));
    } else if (kind === 'body') {
      root.append(el('p', 'fg-meta', '7-day training load'), el('p', 'fg-hero-n', dash(r.strain)));
      const pair = el('div', 'fg-metrics'); pair.style.gridTemplateColumns = '1fr 1fr';
      const sore = (bodyChecks()[day()] || {}).sore;
      pair.append(metric('Strain', dash(r.strain), ''), metric('Leg soreness', sore ? sore + ' of 5' : '—', 'From check-in'));
      root.append(card(pair));
      root.append(lineCard('Load, last 7 days', last7('strain')));
      root.append(movers('load'));
    } else if (kind === 'clarity') {
      return screenClarityPage(root);
    } else {
      root.append(screenReadinessBody());
    }
    return root;
  }
  function screenClarityPage(root) {
    const c = clarity(day());
    const st = stress(day());
    root.append(el('p', 'fg-meta', 'Mental clarity'), el('p', 'fg-hero-n', dash(c)));
    if (c != null) root.append(rangeBar(c, 0, 100, 50), el('p', 'fg-muted', typeof A().clarityText === 'function' ? A().clarityText(day()) : ''));
    const pair = el('div', 'fg-metrics'); pair.style.gridTemplateColumns = '1fr 1fr';
    pair.append(metric('Stress', dash(st), st != null && A().stressWord ? A().stressWord(st) : ''), metric('Focus blocks', '—', 'Log focus from Mind'));
    root.append(card(pair));
    root.append(lineCard('Clarity, last 7 days', last7(null, (d) => clarity(d))));
    root.append(movers('clarity'));
    return root;
  }
  function screenReadinessBody() {
    const wrap = el('div');
    const r = rec(day());
    wrap.append(card(particleRing(r && r.recovery, 100, planWord(r && r.recovery), 180, 'readiness', r && r.recovery), el('p', 'fg-muted', advice())));
    const noticed = card(el('p', 'fg-meta', 'Myo noticed'), el('h2', 'fg-h', advice()));
    noticed.classList.add('fg-notice');
    wrap.append(noticed);
    const drive = card(el('div', 'fg-row'));
    drive.firstChild.append(el('h2', 'fg-h', "What's driving it"), el('span', 'fg-meta', 'Points vs usual'));
    const box = el('div', 'fg-drive');
    const n = night(day());
    const rows = [
      ['Sleep', n && n.need ? Math.round((n.asleep - n.need) / 10) : null, n && n.need && n.asleep < n.need ? 'In bed short' : 'Near usual'],
      ['Resting HR', r && r.rhr != null && r.rhr30 != null ? Math.round(r.rhr30 - r.rhr) : null, r && r.rhr != null ? Math.round(r.rhr) + ' bpm' : ''],
      ['HRV', r && r.hrv != null && r.hrv30 ? Math.round(r.hrv - r.hrv30) : null, r && r.hrv != null ? Math.round(r.hrv) + ' ms' : ''],
      ['Training load', r && r.strain != null ? Math.round(10 - r.strain) : null, r && r.strain != null ? 'Strain ' + r.strain : '']
    ];
    rows.forEach(([label, pts, sub]) => {
      const row = el('div', 'r');
      const left = el('div'); left.append(el('b', null, label), el('span', 'fg-meta', sub || ''));
      row.append(left, el('b', null, pts == null ? '—' : (pts > 0 ? '+' : '') + pts));
      const track = el('div', 'track');
      const i = el('i', pts != null && pts >= 0 ? 'up' : '');
      i.style.width = Math.min(50, Math.abs(pts || 0) * 8) + '%';
      if (pts != null && pts < 0) { i.style.right = '50%'; } else { i.style.left = '50%'; }
      track.append(i);
      box.append(row, track);
    });
    drive.append(box);
    wrap.append(drive);
    const lift = el('button', 'fg-item plain');
    lift.type = 'button';
    lift.append(el('div'), el('span', null, '›'));
    lift.firstChild.append(el('b', null, 'Training readiness'), el('span', null, 'CNS and lift readiness today'));
    lift.onclick = () => go('lift-readiness');
    wrap.append(lift);
    wrap.append(chartCard('Last 7 days', last7('recovery'), '', ''));
    return wrap;
  }
  function screenSleepDetail() {
    const root = el('div');
    root.append(headerNav('Sleep', 'overview', true));
    const n = night(day());
    const usualA = usual('asleep');
    root.append(card(
      particleRing(n && usualA ? 100 * n.asleep / usualA : n && n.need ? 100 * n.asleep / n.need : null, 100, 'Time asleep', 180, 'sleep', n ? hmSafe(n.asleep) : '—'),
      el('p', 'fg-hero-n', n && usualA ? Math.round(100 * n.asleep / usualA) + '% of your usual' : ''),
      el('p', 'fg-muted', n && typeof A().sleepText === 'function' ? A().sleepText(day()) : 'No sleep recorded for this day.')
    ));
    const noticed = card(el('p', 'fg-meta', 'Myo noticed'), el('p', null, n && n.need && n.asleep < n.need ? 'A later bedtime cost you mostly light and REM sleep, not deep sleep.' : 'Sleep is close to your usual.'));
    noticed.classList.add('fg-notice');
    root.append(noticed);
    const details = card(el('h2', 'fg-h', 'Details'));
    details.append(kv('Last night', n ? hmSafe(n.asleep) : '—'), kv('Your usual', usualA ? hmSafe(usualA) : '—'), kv('Deep sleep', n && n.deep != null ? hmSafe(n.deep) : '—'), kv('Bedtime', n && n.bed != null && A().h24 ? A().h24(n.bed) : '—'), kv('Last synced', n && n.src ? n.src : demoOn() ? 'Sample data' : '—'));
    root.append(details);
    if (n && (n.deep != null || n.rem != null || n.light != null)) {
      const stages = card(el('h2', 'fg-h', 'Sleep stages'));
      [['Awake', n.awake], ['REM', n.rem], ['Light', n.light], ['Deep', n.deep]].forEach(([k, v]) => stages.append(kv(k, v != null ? hmSafe(v) : '—')));
      root.append(stages);
    } else root.append(el('p', 'fg-meta', 'Sleep stages are not in this day’s data.'));
    root.append(chartCard('Last 7 nights', last7('asleep', (d) => { const x = night(d); return x ? x.asleep / 60 : null; }), 'h', usualA ? 'Avg ' + hmSafe(usualA) : ''));
    return root;
  }
  function screenClarityDetail() {
    const root = el('div');
    root.append(headerNav('Mental clarity', 'mind', true));
    const c = clarity(day());
    const st = stress(day());
    root.append(card(
      particleRing(c, 100, st != null && A().stressWord ? A().stressWord(st) : 'Clarity', 180, 'clarity', c),
      el('p', 'fg-muted', c == null ? 'Clarity needs last night’s sleep and this morning’s HRV.' : (typeof A().clarityText === 'function' ? A().clarityText(day()) : 'Clarity is ' + c + ' today.'))
    ));
    const noticed = card(el('p', 'fg-meta', 'Myo noticed'), el('p', null, st != null && st >= 34 ? 'Stress stayed above your calm range today.' : 'Stress stayed in your calm range today.'));
    noticed.classList.add('fg-notice');
    root.append(noticed);
    const details = card(el('h2', 'fg-h', 'Details'));
    details.append(kv('Right now', dash(c)), kv('Your usual', usualClarity()), kv('Stress', st == null ? '—' : st + (A().stressWord ? ', ' + A().stressWord(st) : '')), kv('Last synced', demoOn() ? 'Sample data' : 'WHOOP or Apple Health'));
    root.append(details);
    root.append(card(el('h2', 'fg-h', 'Stress through the day'), el('p', 'fg-muted', demoOn() ? 'Sample data does not include hour-by-hour stress.' : 'WHOOP and Apple Health exports do not include hour-by-hour stress.')));
    root.append(chartCard('Last 7 days', last7(null, (d) => clarity(d)), '', ''));
    return root;
  }
  function usualClarity() {
    const vals = [];
    for (let i = 1; i <= 30; i++) { const v = clarity(addDays(day(), -i)); if (v != null) vals.push(v); }
    return vals.length ? String(Math.round(avg(vals))) : '—';
  }

  function mascotSay(text) {
    const row = el('div', 'fg-mascot');
    const img = el('img'); img.src = 'assets/figma/torchbearer.png'; img.alt = '';
    const say = el('p', null, text);
    row.append(img, say);
    return row;
  }
  function screenCheckin() {
    const root = el('div');
    const steps = [
      { title: 'Your sleep', say: 'Start with last night. Sleep is the first thing I look at.', qs: [['sleep', 'How well did you sleep?', 'Poorly', 'Very well'], ['rested', 'How rested do you feel?', 'Worn out', 'Fresh']] },
      { title: 'Your body today', say: 'Now your body. Soreness and energy tell me how hard today can be.', qs: [['sore', 'How sore are you?', 'Not sore', 'Very sore'], ['energy', 'How much energy do you have?', 'Drained', 'Full']] },
      { title: 'Your head today', say: 'Motivation, confidence and focus shape the session as much as the body.', qs: [['motivation', 'How motivated are you to train?', 'Not at all', 'Very'], ['confidence', 'How confident do you feel?', 'Not at all', 'Very'], ['focus', 'How easy is it to focus?', 'Scattered', 'Sharp']] },
      { title: 'Stress and load', say: 'Last questions. Stress and mental tiredness change the plan.', qs: [['stress', 'How stressed do you feel?', 'Calm', 'Very'], ['fatigue', 'How mentally tired are you?', 'Fresh', 'Worn out']] }
    ];
    const total = 5;
    root.append(headerNav('Morning check-in', 'overview'));
    const prog = el('div', 'fg-checkhead');
    const dots = el('div', 'fg-progress');
    for (let i = 1; i <= total; i++) dots.append(el('i', i < FG.checkStep ? 'done' : i === FG.checkStep ? 'on' : ''));
    const close = iconBtn('Close check-in', null, () => go('overview'));
    close.textContent = FG.checkStep > 1 ? '‹' : '×';
    close.onclick = () => { if (FG.checkStep > 1) { FG.checkStep--; render(); } else go('overview'); };
    prog.append(close, dots, el('span', 'fg-meta', FG.checkStep + ' of ' + total));
    root.append(prog);
    if (FG.checkStep === 5) {
      root.append(mascotSay('That’s today’s check-in. I’ll use it with your recovery data.'));
      root.append(el('h2', 'fg-title fg-confirmed', 'Check-in saved'));
      const sum = card();
      [['Sleep', FG.check.sleep], ['Rested', FG.check.rested], ['Soreness', FG.check.sore], ['Energy', FG.check.energy], ['Motivation', FG.check.motivation], ['Confidence', FG.check.confidence], ['Focus', FG.check.focus], ['Stress', FG.check.stress], ['Mental tiredness', FG.check.fatigue]].forEach(([k, v]) => {
        sum.append(kv(k, v ? v + ' of 5' : '—'));
      });
      if (FG.check.note) sum.append(el('p', 'fg-muted', FG.check.note));
      root.append(sum);
      root.append(btn('See my readiness', 'primary block', () => go('overview')));
      root.append(el('p', 'fg-meta', 'Your answers only tune today’s plan. They are not a diagnosis.'));
      return root;
    }
    const step = steps[FG.checkStep - 1];
    root.append(mascotSay(step.say), el('h2', 'fg-title', step.title));
    const box = card();
    step.qs.forEach(([key, q, lo, hi]) => {
      const block = el('div', 'fg-q');
      block.append(el('b', null, q));
      const scale = el('div', 'fg-scale');
      for (let i = 1; i <= 5; i++) {
        const b = el('button', null, String(i));
        b.type = 'button';
        b.setAttribute('aria-pressed', String(FG.check[key] === i));
        b.onclick = () => { FG.check[key] = i; render(); };
        scale.append(b);
      }
      const an = el('div', 'fg-anchors'); an.append(el('span', null, lo), el('span', null, hi));
      block.append(scale, an);
      box.append(block);
    });
    if (FG.checkStep === 4) {
      const note = el('input', 'fg-note');
      note.placeholder = 'Add a note, if you want';
      note.value = FG.check.note || '';
      note.oninput = () => { FG.check.note = note.value; };
      box.append(note);
    }
    root.append(box);
    const readyStep = step.qs.every(([k]) => FG.check[k]);
    const next = btn(FG.checkStep === 4 ? 'Save check-in' : 'Next', 'primary block', async () => {
      if (!readyStep) return;
      if (FG.checkStep < 4) { FG.checkStep++; render(); return; }
      saveBody(day(), { sleep: FG.check.sleep, rested: FG.check.rested, sore: FG.check.sore, energy: FG.check.energy });
      const row = { date: day(), motivation: FG.check.motivation, confidence: FG.check.confidence, focus: FG.check.focus, stress: FG.check.stress, fatigue: FG.check.fatigue, note: FG.check.note || '', ts: new Date().toISOString() };
      const existing = checkToday();
      try {
        if (existing && typeof A().msPatch === 'function') await A().msPatch('mental_checkins', existing.id, row);
        else if (typeof A().msAdd === 'function') await A().msAdd('mental_checkins', row);
      } catch (e) {}
      FG.checkStep = 5;
      render();
    });
    next.disabled = !readyStep;
    root.append(next);
    if (FG.checkStep === 1) root.append(el('p', 'fg-meta', 'Your answers only tune today’s plan. They are not a diagnosis.'));
    return root;
  }

  function mindTabs(current) {
    const seg = el('div', 'fg-seg');
    [['mind', 'Today'], ['mind-cards', 'Cards'], ['mind-prepare', 'Prepare'], ['mind-train', 'Train'], ['mind-journal', 'Journal'], ['mind-insights', 'Insights']].forEach(([id, label]) => {
      const b = el('button', null, label);
      b.type = 'button';
      if (id === current) b.setAttribute('aria-current', 'page');
      b.onclick = () => go(id);
      seg.append(b);
    });
    return seg;
  }
  function mindHead(root, tab) {
    const top = el('div', 'fg-top');
    top.append(el('h1', 'fg-hello', 'Mindset'), iconBtn('You: account and settings', 'assets/figma/icon-user.svg', () => go('you')));
    root.append(top, mindTabs(tab));
  }
  function screenMindCards(desktop = false) {
    const root = el('div', 'fg-cardscreen mind-view');
    if (!desktop) mindHead(root, 'mind-cards');
    const refresh = () => desktop ? A().renderAll() : render();
    const heading = el('div');
    heading.append(el('h2', 'fg-title', 'Motivation cards'), el('p', 'fg-muted', 'One idea for today’s session.'));
    const choices = [['all','All cards'], ...A().MC_CATS, ['saved','Saved'], ['done','Done']];
    const sort = el('button', 'mind-sort', choices.find(([key]) => key === FG.cardFilter)?.[1] || 'All cards');
    sort.setAttribute('aria-haspopup','dialog');
    sort.setAttribute('aria-label','Sort cards by ' + sort.textContent);
    sort.onclick = () => {
      const dialog = el('dialog','mind-sheet');
      dialog.setAttribute('aria-label','Sort cards by');
      const close = el('button',null,'Close');
      close.onclick = () => dialog.close();
      const bar = el('div','fg-row');
      bar.append(el('h2','fg-h','Sort cards by'),close);
      dialog.append(bar);
      for (const [key,label] of choices) {
        const option = el('button','mind-choice',label);
        option.setAttribute('aria-pressed',String(key === FG.cardFilter));
        option.onclick = () => {
          FG.cardFilter = key;
          A().MCS.i = 0;
          dialog.close();
          refresh();
          document.querySelector('.mind-sort')?.focus({preventScroll:true});
        };
        dialog.append(option);
      }
      dialog.onclick = e => { if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
      }};
      dialog.onclose = () => dialog.remove();
      document.body.append(dialog);
      dialog.showModal();
    };
    root.append(heading,sort);
    const host = el('div', 'fg-deckhost');
    root.append(host);
    const MCS = A().MCS || { fav: [], book: [], done: {}, i: 0 };
    const MC = A().MC || [];
    let list = A().MC_CATS.some(([key]) => key === FG.cardFilter) ? MC.filter(c => c.cat === FG.cardFilter) : MC.slice();
    if (FG.cardFilter === 'saved') list = list.filter((c) => (MCS.fav || []).includes(c.id));
    if (FG.cardFilter === 'done') list = list.filter((c) => ((MCS.done || {})[c.id] || []).length);
    if (FG.cardSort === 'saved') list = list.slice().sort((a, b) => Number((MCS.fav || []).includes(b.id)) - Number((MCS.fav || []).includes(a.id)));
    const savedN = (MCS.fav || []).length;
    const bookN = (MCS.book || []).length;
    const doneN = Object.values(MCS.done || {}).reduce((n, arr) => n + (arr?.length || 0), 0);
    queueMicrotask(() => {
      if (!host.isConnected || !window.MyoDeck) return;
      if (!list.length) { host.append(el('p', 'fg-muted', 'No cards in this filter yet.')); return; }
      const deck = window.MyoDeck.mount({
        list,
        cats: A().MC_CATS || [],
        state: MCS,
        today: A().TODAY,
        save: () => A().mcSave && A().mcSave(),
        toggle: (arr, id) => A().mcToggle && A().mcToggle(arr, id),
        rerender: refresh,
        art: (id) => 'assets/myo/deck/' + id + '.webp',
        key: FG.cardFilter + ':' + FG.cardSort
      });
      if (deck) host.append(deck);
    });
    const practice = card(el('h2', 'fg-h', 'Your practice'), el('p', 'fg-meta', 'Saved on this device'));
    practice.append(kv('Saved cards', String(savedN)), kv('Bookmarked exercises', String(bookN)), kv('Exercises completed', String(doneN)));
    root.append(practice);
    return root;
  }
  function screenMindTrain(desktop = false) {
    const root = el('div','mind-view mind-training');
    if (!desktop) mindHead(root,'mind-train');
    const intro = el('div','mind-intro');
    const logs = A().mdRows('mental_exercise_log').filter(x => x.date <= day() && x.date >= A().addDays(day(),-6));
    intro.append(weekStrip(), el('h2','fg-title','Mental training'),
      el('p','fg-muted','Short guided exercises in imagery, self-talk, attention, arousal control, goals and confidence. These train performance skills and aren’t medical treatment.'),
      el('p','fg-meta', logs.length + ' completed in the last 7 days.'));
    root.append(intro);
    const guide = el('div','mind-guide');
    const start = window.MyoGuide.startCard();
    if (start) guide.append(start);
    guide.append(btn('Browse exercises','secondary block',() => window.MyoGuide.library()));
    root.append(guide);
    for (const [key,name] of A().MD_CATS) {
      const group = el('section','mind-group');
      group.append(el('h3','fg-h',name));
      for (const x of A().MD_EX.filter(x => x.cat === key)) {
        const row = el('button','mind-ex');
        const copy = el('span');
        copy.append(el('b', null,x.name),el('span','fg-meta',x.goal));
        row.append(copy,el('span','fg-chip',x.mins + ' min'));
        row.onclick = () => window.MyoGuide.course(x.id);
        group.append(row);
      }
      root.append(group);
    }
    return root;
  }
  window.MindScreens = {mlib:screenMindTrain, mcards:screenMindCards};
  function screenMindSimple(tab, title, body) {
    const root = el('div');
    mindHead(root, tab);
    root.append(el('h2', 'fg-title', title), el('p', 'fg-muted', body));
    return root;
  }
  function screenSign(kind) {
    const root = el('div', 'fg-signin');
    const img = el('img', 'fg-signin-myo'); img.src = 'assets/figma/torchbearer.png'; img.alt = '';
    root.append(img);
    if (kind === 'sign-link') {
      root.append(el('h1', 'fg-title', 'Link sent'), el('p', 'fg-muted', 'Check your inbox for a sign-in link. Open it on this device.'));
      root.append(btn('Back to sign in', 'secondary block', () => go('signin')));
      return root;
    }
    if (kind === 'sign-error') {
      root.append(el('h1', 'fg-title', 'That link didn’t work'), el('p', 'fg-muted', FG.signMsg || 'The sign-in link didn’t start here or has expired. Request a new one.'));
      root.append(btn('Send a new link', 'primary block', () => go('signin')));
      return root;
    }
    const up = kind === 'signup';
    root.append(el('h1', 'fg-title', up ? 'Create your account' : 'Sign in to Myo'));
    root.append(el('p', 'fg-muted', up ? 'A password of 6 or more characters is enough.' : 'Hi, I’m Myo. Sign in and I’ll pick up where you left off.'));
    const email = el('input', 'fg-field'); email.type = 'email'; email.placeholder = 'Email'; email.value = FG.signEmail || ''; email.autocomplete = 'email';
    const pw = el('input', 'fg-field'); pw.type = 'password'; pw.placeholder = 'Password'; pw.autocomplete = up ? 'new-password' : 'current-password';
    const msg = el('p', 'fg-meta'); msg.setAttribute('aria-live', 'polite'); msg.textContent = FG.signMsg || '';
    const submit = btn(up ? 'Create account' : 'Sign in', 'primary block', async () => {
      FG.signEmail = email.value.trim();
      const c = typeof A().sbClient === 'function' ? A().sbClient() : null;
      if (!c) { FG.signMsg = 'Sign-in isn’t available here.'; render(); return; }
      if (!email.value.trim() || !email.checkValidity()) { FG.signMsg = 'Enter an email address like name@example.com.'; render(); return; }
      if (pw.value.length < 6) { FG.signMsg = 'Use a password of at least 6 characters.'; render(); return; }
      FG.signMsg = up ? 'Creating your account…' : 'Signing in…';
      msg.textContent = FG.signMsg;
      if (up) {
        const { data, error } = await c.auth.signUp({ email: FG.signEmail, password: pw.value, options: { emailRedirectTo: (A().signReturn && A().signReturn()) || location.href } });
        if (error) { FG.signMsg = error.message; render(); return; }
        if (data && data.session) await c.auth.signOut().catch(() => {});
        FG.signMsg = '';
        go('sign-link');
        return;
      }
      const { data, error } = await c.auth.signInWithPassword({ email: FG.signEmail, password: pw.value });
      if (error || !data.session) { FG.signMsg = error ? error.message : 'Check your email and confirm your account before signing in.'; go('sign-error'); return; }
      location.reload();
    });
    const magic = btn('Email me a sign-in link instead', 'secondary block', async () => {
      FG.signEmail = email.value.trim();
      const c = typeof A().sbClient === 'function' ? A().sbClient() : null;
      if (!c) { FG.signMsg = 'Sign-in isn’t available here.'; render(); return; }
      if (!FG.signEmail || !email.checkValidity()) { FG.signMsg = 'Enter your email first, then we’ll send the link.'; render(); return; }
      const { error } = await c.auth.signInWithOtp({ email: FG.signEmail, options: { emailRedirectTo: (A().signReturn && A().signReturn()) || location.href } });
      if (error) { FG.signMsg = error.message; go('sign-error'); return; }
      FG.signMsg = '';
      go('sign-link');
    });
    root.append(email, pw, submit, msg, magic);
    root.append(btn(up ? 'Already have an account? Sign in' : 'New here? Create account', 'ghost block', () => { FG.signMsg = ''; go(up ? 'signin' : 'signup'); }));
    root.append(btn('Look around first', 'ghost block', () => go('overview')));
    return root;
  }
  function screenMind() {
    if (FG.page === 'mind-clarity') return screenMetricDetail('clarity');
    if (FG.page === 'mind-cards') return screenMindCards();
    if (FG.page === 'mind-train') return screenMindTrain();
    if (FG.page === 'mind-prepare') return screenMindSimple('mind-prepare', 'Prepare', 'A short routine before the session. Open Train to start one with Myo.');
    if (FG.page === 'mind-journal') return screenMindSimple('mind-journal', 'Journal', 'Log the session after training. Your notes stay with your account.');
    if (FG.page === 'mind-insights') return screenMindSimple('mind-insights', 'Insights', 'Check-ins and sessions build a picture of how your mind and body line up.');
    const root = el('div');
    mindHead(root, 'mind');
    const c = checkToday();
    const box = card(el('div', 'fg-row'));
    box.firstChild.append(el('h2', 'fg-h', "This morning's check-in"), btn(c ? 'Redo' : 'Start', 'ghost', () => { FG.checkStep = 1; go('checkin'); }));
    if (c) {
      [['Motivation', c.motivation], ['Confidence', c.confidence], ['Focus', c.focus], ['Stress', c.stress], ['Mental fatigue', c.fatigue]].forEach(([k, v]) => {
        box.append(kv(k, v + ' of 5'));
      });
    } else box.append(el('p', 'fg-muted', 'No check-in yet today.'));
    root.append(box);
    const pair = el('div', 'fg-metrics');
    pair.style.gridTemplateColumns = '1fr 1fr';
    pair.append(metric('Clarity', dash(clarity(day())), ''), metric('Stress', dash(stress(day())), stress(day()) != null && A().stressWord ? A().stressWord(stress(day())) : ''));
    root.append(card(pair));
    const ready = card(el('p', 'fg-meta', 'Mental readiness'), el('h2', 'fg-h', c ? 'Checked in today' : 'Check in to update readiness'));
    ready.onclick = () => go('clarity');
    ready.style.cursor = 'pointer';
    root.append(ready);
    const open = el('button', 'fg-item plain');
    open.type = 'button';
    open.append(el('div'), el('span', null, '›'));
    open.firstChild.append(el('b', null, 'Mental clarity detail'), el('span', null, 'Score, stress and the last 7 days'));
    open.onclick = () => go('clarity');
    root.append(open);
    const tools = el('div', 'fg-sec');
    tools.append(el('h2', null, 'Before your session'));
    root.append(tools);
    const breath = el('button', 'fg-item plain');
    breath.type = 'button';
    breath.append(el('div'), el('span', null, '›'));
    breath.firstChild.append(el('b', null, 'Box breathing'), el('span', null, '4 min reset from the mindset library'));
    breath.onclick = () => openLegacy('mind', 'mind');
    const journal = el('button', 'fg-item plain');
    journal.type = 'button';
    journal.append(el('div'), el('span', null, '›'));
    journal.firstChild.append(el('b', null, 'Journal'), el('span', null, 'Log the session after training'));
    journal.onclick = () => openLegacy('mind', 'mind');
    root.append(breath, journal);
    return root;
  }

  function screenTraining() {
    const root = el('div');
    const top = el('div', 'fg-top');
    top.append(el('h1', 'fg-hello', 'Workouts'), iconBtn('You: account and settings', 'assets/figma/icon-user.svg', () => go('you')));
    root.append(top);
    const r = rec(day());
    const readyCard = el('button', 'fg-item');
    readyCard.type = 'button';
    readyCard.append(particleRing(r && r.recovery, 100, '', 56, 'readiness', r && r.recovery), el('div'), el('span', 'fg-chip good', checkToday() ? '+2 check-in' : 'Check in'));
    readyCard.children[1].append(el('b', null, r ? 'Readiness, ' + planWord(r.recovery).toLowerCase() : 'No readiness yet'), el('span', null, 'Sleep, clarity and load'));
    readyCard.onclick = () => go('readiness-detail');
    root.append(readyCard);
    const sess = sessionFor(day());
    const sc = card(el('div', 'fg-row'));
    sc.firstChild.append(el('h2', 'fg-h', sess.name), el('span', 'fg-chip good', 'Fits today'));
    sc.append(el('p', 'fg-muted', sess.meta), el('p', 'fg-muted', advice()), el('div', 'fg-actions'));
    sc.lastChild.append(btn('Adapt', 'secondary', () => go('coach')), btn('Start', 'primary', () => go(sess.kind === 'lift' ? 'session-strength' : 'session-run')));
    root.append(sc);
    const logged = typeof A().workOn === 'function' ? A().workOn(day()) : [];
    if (logged.length) {
      const w = logged[0];
      const det = card(el('div', 'fg-row'));
      det.firstChild.append(el('span', 'fg-chip good', 'Workout logged'), el('span', 'fg-meta', w.name || 'Session'));
      det.append(el('h2', 'fg-h', w.name || 'Logged workout'), el('p', 'fg-muted', (w.minutes ? w.minutes + ' min' : 'Logged') + (w.source ? ' from ' + w.source : '')));
      root.append(det);
    }
    if (typeof A().actsRows === 'function' && A().actsRows(day()).length) {
      const acts = card(el('h2', 'fg-h', "Today's lifts"), el('p', 'fg-muted', 'Check a planned lift to log it.'));
      A().actsRows(day()).forEach((x) => {
        const row = el('div', 'fg-row');
        row.style.marginTop = '8px';
        const done = typeof A().actsDone === 'function' ? A().actsDone(day(), x) : false;
        const ck = el('button', 'fg-check', done ? '✓' : '');
        ck.type = 'button';
        ck.setAttribute('aria-pressed', String(!!done));
        ck.setAttribute('aria-label', (done ? 'Uncheck ' : 'Check ') + x.name);
        ck.onclick = () => { if (typeof A().logPlanned === 'function' && !done) A().logPlanned(day(), x); try { if (typeof A().renderAll === 'function') A().renderAll(); } catch (e) {} render(); };
        row.append(el('span', null, x.name), ck);
        acts.append(row);
      });
      root.append(acts);
    }
    const sec = el('div', 'fg-sec');
    sec.append(el('h2', null, 'This week'), btn('Full plan', 'ghost', () => go('plan')));
    root.append(sec);
    weekDays().forEach((d) => {
      const s = sessionFor(d);
      const item = el('button', 'fg-item' + (d === day() ? ' today' : ''));
      item.type = 'button';
      const ico = el('div', 'fg-ico'); ico.append(svg(s.kind === 'lift' ? ICO.lift : ICO.run));
      const tx = el('div');
      tx.append(el('b', null, new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' }) + ', ' + s.name), el('span', null, s.meta));
      item.append(ico, tx, el('span', 'fg-chip', d === day() ? 'Today' : d < (A().TODAY || '') ? 'Done' : 'Planned'));
      item.onclick = () => { if (S()) S().sel = d; go(s.kind === 'lift' ? 'session-strength' : 'session-run'); };
      root.append(item);
    });
    const lift = el('button', 'fg-item');
    lift.type = 'button';
    lift.append(el('div', 'fg-ico'), el('div'), el('span', 'fg-meta', 'Details'));
    lift.children[0].append(svg(ICO.lift));
    lift.children[1].append(el('b', null, 'Lift readiness'), el('span', null, 'CNS score from today’s recovery'));
    lift.onclick = () => go('lift-readiness');
    root.append(el('div', 'fg-sec'), lift);
    root.children[root.children.length - 2].append(el('h2', null, 'Lift readiness'));
    return root;
  }
  function weekDays() {
    const today = A().TODAY || day();
    const dow = new Date(today + 'T12:00:00').getDay();
    const start = addDays(today, -((dow + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }
  function screenPlan() {
    const root = el('div');
    root.append(headerNav('This week', 'training'));
    const prog = el('div', 'fg-progress');
    weekDays().forEach((d) => prog.append(el('i', d <= (A().TODAY || '') ? 'on' : '')));
    root.append(prog);
    weekDays().forEach((d) => {
      root.append(el('p', 'fg-meta', new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })));
      const s = sessionFor(d);
      const item = el('button', 'fg-item' + (d === (A().TODAY || '') ? ' today' : ''));
      item.type = 'button';
      const ico = el('div', 'fg-ico'); ico.append(svg(s.kind === 'lift' ? ICO.lift : ICO.run));
      const tx = el('div'); tx.append(el('b', null, s.name), el('span', null, s.meta));
      item.append(ico, tx, el('span', 'fg-chip', d === A().TODAY ? 'Today' : d < A().TODAY ? 'Done' : 'Planned'));
      item.onclick = () => { if (S()) S().sel = d; go(s.kind === 'lift' ? 'session-strength' : 'session-run'); };
      root.append(item);
    });
    return root;
  }
  function screenRun(live) {
    const root = el('div');
    const sess = sessionFor(day());
    if (!live) {
      root.append(headerNav('Run', 'training'));
      root.append(el('h2', 'fg-title', sess.name), el('p', 'fg-muted', fmtDate(day()) + ', ' + sess.meta));
      root.append(card(el('p', 'fg-meta', 'Why this session'), el('p', null, advice())));
      const intent = card(el('h2', 'fg-h', 'Set intensity'));
      const row = el('div', 'fg-row');
      const list = el('div', 'fg-intent');
      [['High', 'Sprinting'], ['Medium', 'Jogging, conversational'], ['Low', 'Chill walk']].forEach(([t, s], i) => {
        const b = el('button'); b.type = 'button';
        b.append(el('b', null, t), el('span', 'fg-muted', s));
        if (i === 1) b.style.opacity = '1';
        list.append(b);
      });
      row.append(list, el('div', 'fg-slider'));
      intent.append(row);
      root.append(intent);
      root.append(el('p', 'fg-h', 'Duration'));
      const dur = el('div', 'fg-dur');
      [15, 30, 60, 90].forEach((m) => {
        const b = el('button', null, m + ' min'); b.type = 'button';
        b.setAttribute('aria-pressed', String(FG.runMin === m));
        b.onclick = () => { FG.runMin = m; render(); };
        dur.append(b);
      });
      root.append(dur);
      const field = el('input', 'fg-field'); field.value = String(FG.runMin); field.inputMode = 'numeric';
      field.onchange = () => { FG.runMin = Math.max(10, Number(field.value) || 35); };
      root.append(field);
      root.append(btn('Continue', 'primary block', () => { FG.runLive = true; FG.runStart = Date.now(); go('session-run-live'); }));
      const acts = el('div', 'fg-actions');
      acts.append(btn('Log as done', 'secondary', () => {
        if (typeof A().addLog === 'function') A().addLog('workouts', { date: day(), kind: 'run', name: sess.name, minutes: FG.runMin, source: 'plan' });
        go('training');
      }), btn('Adapt', 'secondary', () => go('coach')));
      root.append(acts);
    } else {
      const elapsed = Math.floor((Date.now() - (FG.runStart || Date.now())) / 1000);
      const mm = String(Math.floor(elapsed / 60)).padStart(2, '0') + ':' + String(elapsed % 60).padStart(2, '0');
      root.append(headerNav('Run', 'training'));
      const head = el('div', 'fg-row');
      const left = el('div'); left.append(el('h2', 'fg-title', sess.name), el('p', 'fg-muted', sess.meta));
      const right = el('div'); right.append(el('p', 'fg-hero-n', mm), el('p', 'fg-meta', 'Elapsed'));
      head.append(left, right);
      root.append(head);
      const tabs = el('div', 'fg-sessiontabs');
      const liveTab = el('button', null, 'LIVE SESSION'); liveTab.type = 'button'; liveTab.setAttribute('aria-current', 'page');
      const exTab = el('button', null, 'EXERCISES'); exTab.type = 'button';
      tabs.append(liveTab, exTab);
      root.append(tabs);
      root.append(card(el('h2', 'fg-h', sess.name), el('p', 'fg-muted', FG.runMin + ' min, easy aerobic'), el('p', 'fg-muted', 'Keep the effort conversational. Heart rate stays in Zone 2.')));
      const zones = el('div', 'fg-zones');
      [['Z1', '#8aa0b8'], ['Z2', '#5F7553'], ['Z3', '#c4b48a'], ['Z4', '#d0a06a'], ['Z5', '#c47f72']].forEach(([z, col]) => {
        const d = el('div', null, z); d.style.background = col; zones.append(d);
      });
      root.append(card(el('h2', 'fg-h', 'Your heart rate zones'), zones, el('p', 'fg-meta', 'From your max heart rate when Apple Health has it.')));
      root.append(btn('Finish run', 'primary block', () => {
        if (typeof A().addLog === 'function') A().addLog('workouts', { date: day(), kind: 'run', name: sess.name, minutes: Math.max(1, Math.round(elapsed / 60)), source: 'plan' });
        FG.runLive = false;
        go('training');
      }));
    }
    return root;
  }
  function screenStrength(weightPad) {
    const root = el('div');
    root.append(headerNav('Strength session', 'training'));
    if (!FG.liftStart) FG.liftStart = Date.now();
    const elapsed = Math.floor((Date.now() - FG.liftStart) / 1000);
    const head = el('div', 'fg-row');
    const planned = sessionFor(day());
    const left = el('div'); left.append(el('p', 'fg-muted', planned.kind === 'lift' ? planned.name : 'Strength session'), el('p', 'fg-meta', fmtDate(day())));
    const right = el('div'); right.append(el('b', null, String(Math.floor(elapsed / 60)).padStart(2, '0') + ':' + String(elapsed % 60).padStart(2, '0')), el('p', 'fg-meta', 'Elapsed'));
    head.append(left, right);
    root.append(head);
    const tabs = el('div', 'fg-sessiontabs');
    const a = el('button', null, 'LIVE SESSION'); a.type = 'button';
    const b = el('button', null, 'EXERCISES'); b.type = 'button'; b.setAttribute('aria-current', 'page');
    tabs.append(a, b);
    root.append(tabs);
    const plan = (A().SHEETS && A().SHEETS.plan && A().SHEETS.plan[day()]) || [];
    const exercises = plan.length ? plan : (demoOn() ? [{ name: 'Bench press', sets: 4, reps: 8, load: 60 }, { name: 'Pull-ups', sets: 3, reps: 8 }, { name: 'Overhead press', sets: 3, reps: 10, load: 30 }] : []);
    if (!exercises.length) root.append(card(el('p', 'fg-muted', 'No lifts are planned for this day. Import a Google Sheet or log a set from Training.')));
    exercises.forEach((x) => {
      const c = card(el('h2', 'fg-h', x.name), el('p', 'fg-meta', (x.sets || 3) + ' sets, ' + (x.reps || 8) + ' reps, Rest 2:00'));
      const sets = x.sets || 3;
      for (let i = 1; i <= sets; i++) {
        const row = el('div', 'fg-setrow');
        const reps = el('input'); reps.value = x.reps || 8; reps.inputMode = 'numeric';
        const wt = el('input'); wt.value = x.load != null ? x.load : ''; wt.inputMode = 'decimal';
        wt.onfocus = () => { FG.keypad = wt.value || ''; FG._wt = wt; go('session-weight'); };
        const ck = el('button', 'fg-check'); ck.type = 'button'; ck.setAttribute('aria-pressed', 'false');
        ck.onclick = () => {
          ck.setAttribute('aria-pressed', ck.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
          if (ck.getAttribute('aria-pressed') === 'true' && typeof A().addLog === 'function') {
            A().addLog('workouts', { date: day(), kind: 'strength', name: x.name, source: 'program', entries: [{ ex: x.ex || x.name, load: Number(wt.value) || 0, reps: Number(reps.value) || 1, sets: 1, rpe: 8 }] });
          }
        };
        row.append(el('span', null, String(i)), reps, wt, ck);
        c.append(row);
      }
      root.append(c);
    });
    if (weightPad) {
      const pad = el('div', 'fg-keypad');
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].forEach((k) => {
        const b = el('button', null, k); b.type = 'button';
        b.onclick = () => {
          if (k === '⌫') FG.keypad = FG.keypad.slice(0, -1);
          else FG.keypad += k;
          if (FG._wt) FG._wt.value = FG.keypad;
        };
        pad.append(b);
      });
      const done = btn('Done', 'primary', () => go('session-strength'));
      const bar = el('div', 'fg-keybar');
      bar.append(done);
      const wrap = el('div', 'fg-padwrap');
      wrap.append(bar, pad);
      root.append(wrap);
    }
    return root;
  }
  function screenLiftReady() {
    const root = el('div');
    root.append(headerNav('Lift readiness', 'training'));
    const r = rec(day());
    const score = typeof A().cnsValue === 'function' ? A().cnsValue() : (r && r.recovery != null ? r.recovery : null);
    root.append(card(particleRing(score, 100, score != null && score < 60 ? 'Lift light' : 'CNS', 180, 'readiness', score), el('p', 'fg-muted', score == null ? 'Needs a recovery reading.' : 'Your nervous system score from today’s recovery. Save top sets if it is below your usual.')));
    const noticed = card(el('p', 'fg-meta', 'Myo noticed'), el('p', null, score != null && score < 60 ? 'Keep today’s lifts submaximal. Technique work or Zone 2 will recover your CNS faster than heavy singles.' : 'Readiness supports the planned session.'));
    noticed.classList.add('fg-notice');
    root.append(noticed);
    const sys = card(el('div', 'fg-row'));
    sys.firstChild.append(el('h2', 'fg-h', 'Nervous system'), el('span', 'fg-meta', 'Readiness'));
    [['Autonomic balance', r && r.hrv != null ? Math.min(100, Math.round(r.hrv)) : null], ['Sleep and body clock', night(day()) && night(day()).need ? Math.round(100 * night(day()).asleep / night(day()).need) : null], ['Stress load', stress(day())], ['Focus and drive', clarity(day())]].forEach(([k, v]) => {
      sys.append(kv(k, v == null ? '—' : v + '%'));
    });
    root.append(sys);
    root.append(chartCard('Last 7 days', last7('recovery'), '', r && r.recovery != null ? 'Avg ' + Math.round(avg(last7('recovery').map((x) => x.v)) || 0) : ''));
    return root;
  }

  function coachLine(m) {
    if (m.role === 'user') return m.text || '';
    if (m.error) return m.error;
    if (m.stopped) return 'Response stopped.';
    if (m.pending) return 'Myo is writing…';
    const r = m.res || {};
    return r.reply || m.text || '';
  }
  function screenCoach() {
    const root = el('div');
    const brand = el('div', 'fg-brandrow');
    const face = el('img'); face.src = 'assets/brand/myo-lockup.svg'; face.alt = 'Myo';
    brand.append(face);
    root.append(brand, el('h1', 'fg-hello', 'Ask Myo'));
    const r = rec(day());
    const ready = el('button', 'fg-item');
    ready.type = 'button';
    const copy = el('div', 'fg-copy');
    ready.append(particleRing(r && r.recovery, 100, '', 56, 'readiness', r && r.recovery), copy, el('span', 'fg-chip good', checkToday() ? 'Checked in' : 'Check in'));
    copy.append(el('b', null, r ? 'Readiness, ' + planWord(r.recovery).toLowerCase() : 'No readiness'), el('span', null, advice()));
    ready.onclick = () => go('readiness-detail');
    root.append(ready);
    const log = el('div', 'fg-chat');
    const msgs = (A().COACH && A().COACH.msgs) || [];
    if (!msgs.length) log.append(el('div', 'fg-bubble coach', advice()));
    else msgs.forEach((m) => log.append(el('div', 'fg-bubble ' + (m.role === 'user' ? 'me' : 'coach'), coachLine(m))));
    root.append(log);
    const form = el('form', 'fg-composer');
    const input = el('input', 'fg-field');
    input.placeholder = 'Ask about your training or recovery';
    input.value = FG.coachDraft;
    input.oninput = () => { FG.coachDraft = input.value; };
    const send = btn('Send', 'primary');
    send.type = 'submit';
    form.append(input, send);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      FG.coachDraft = '';
      if (typeof A().coachSend === 'function') await A().coachSend(text);
      render();
    };
    root.append(form, el('p', 'fg-meta', 'Coaching suggestions, not medical advice.'));
    return root;
  }

  function sourceOn(kind) {
    const WD = A().WD || [];
    if (kind === 'whoop') return WD.some((r) => r.src !== 'oura' && r.recovery != null);
    if (kind === 'apple') return !!(A().APPLE && ((A().APPLE.workouts && A().APPLE.workouts.length) || (A().APPLE.days && Object.keys(A().APPLE.days).length)));
    if (kind === 'sheets') return !!(A().SHEETS && A().SHEETS.list && A().SHEETS.list.length);
    return false;
  }
  function screenYou() {
    const root = el('div');
    const top = el('div', 'fg-navh');
    const close = iconBtn('Close', null, () => go('overview'));
    close.textContent = '×';
    close.style.font = '500 22px/1 var(--fg-sans)';
    const gear = iconBtn('Settings', null, () => go('settings'));
    gear.append(svg('<path d="M12 15.2A3.2 3.2 0 1 0 12 8.8a3.2 3.2 0 0 0 0 6.4Z"/><path d="M19.4 13.1a7.6 7.6 0 0 0 .1-2.2l2-1.5-2-3.4-2.4 1a7.7 7.7 0 0 0-1.9-1.1L14.8 3h-5.6l-.4 2.9a7.7 7.7 0 0 0-1.9 1.1l-2.4-1-2 3.4 2 1.5a7.6 7.6 0 0 0 .1 2.2l-2 1.5 2 3.4 2.4-1a7.7 7.7 0 0 0 1.9 1.1l.4 2.9h5.6l.4-2.9a7.7 7.7 0 0 0 1.9-1.1l2.4 1 2-3.4-2-1.5Z"/>'));
    top.append(gear, el('h1', null, 'You'), close);
    root.append(top);
    const av = el('div', 'fg-center');
    av.append(el('div', 'fg-avatar-lg', (fullName()[0] || 'Y').toUpperCase()), el('h2', 'fg-h', fullName()), el('p', 'fg-meta', demoOn() ? 'Sample data' : 'Signed in on this device'));
    root.append(av);
    const st = streakCount();
    const streak = card(el('div', 'fg-row'));
    streak.firstChild.append(el('h2', 'fg-h', 'Check-in streak'), btn('View streak', 'secondary', () => go('streak')));
    streak.append(el('p', 'fg-hero-n', st.n + ' days'), el('p', 'fg-muted', 'Morning check-ins in a row'));
    root.append(el('p', 'fg-group', 'Your streak'), streak);
    root.append(el('p', 'fg-group', 'Connected sources'));
    [['WHOOP', 'Sleep, HRV, strain', 'assets/brands/whoop.png', sourceOn('whoop')], ['Apple Watch', 'Workouts, heart rate', null, sourceOn('apple')], ['Apple Health', 'Workouts, steps, heart rate', null, sourceOn('apple')], ['Google Sheets', 'Training log', null, sourceOn('sheets')]].forEach(([n, s, src, on]) => {
      const row = el('div', 'fg-item');
      row.style.cursor = 'default';
      const ico = el('div', 'fg-ico');
      if (src) { const img = el('img'); img.src = src; img.alt = ''; ico.append(img); }
      else ico.append(svg(n === 'Google Sheets' ? ICO.cal : ICO.heart));
      const tx = el('div'); tx.append(el('b', null, n), el('span', null, s));
      const t = el('button', 'fg-toggle'); t.type = 'button'; t.setAttribute('role', 'switch'); t.setAttribute('aria-checked', String(on)); t.append(el('i'));
      t.onclick = () => go(n === 'Google Sheets' ? 'sheets' : 'devices');
      row.append(ico, tx, t);
      root.append(row);
    });
    const all = el('button', 'fg-item plain');
    all.type = 'button';
    all.append(el('b', null, 'All devices and data'), el('span', null, '›'));
    all.onclick = () => go('devices');
    root.append(all);
    const feedback = el('button','fg-item plain feedback-open');
    feedback.append(el('b',null,'Feedback'),el('span',null,'›'));
    feedback.onclick = () => window.openFeedback();
    root.append(el('p','fg-group','Help'),feedback);
    const cal = el('button', 'fg-item');
    cal.type = 'button';
    const ci = el('div', 'fg-ico'); ci.append(svg(ICO.cal));
    const ct = el('div'); ct.append(el('b', null, 'Calendar'), el('span', null, 'Busy times only'));
    cal.append(ci, ct, el('span', null, '›'));
    cal.onclick = () => go('calendar');
    root.append(el('p', 'fg-group', 'Planning'), cal);
    if (typeof A().setDemo === 'function') {
      root.append(btn(demoOn() ? 'Turn off sample data' : 'Try sample data', 'secondary block', () => { A().setDemo(!demoOn()); render(); }));
    }
    return root;
  }
  function toggleRow(label, sub, key, def) {
    const p = prefs();
    const on = p[key] == null ? def : !!p[key];
    const row = el('div', 'fg-item');
    row.style.cursor = 'default';
    row.style.gridTemplateColumns = '1fr auto';
    const tx = el('div'); tx.append(el('b', null, label), el('span', null, sub || ''));
    const t = el('button', 'fg-toggle'); t.type = 'button'; t.setAttribute('role', 'switch'); t.setAttribute('aria-checked', String(on)); t.append(el('i'));
    t.setAttribute('aria-label',label);
    t.onclick = () => {
      const n = prefs();
      n[key] = t.getAttribute('aria-checked') !== 'true';
      savePrefs(n);
      t.setAttribute('aria-checked',String(n[key]));
    };
    row.append(tx, t);
    return row;
  }
  function screenSettings() {
    const root = el('div');
    root.append(headerNav('Settings', 'you'), window.MyoWeather.settings());
    [['account', 'Account & membership'], ['notifications', 'Notifications'], ['units', 'Units & language'], ['devices', 'Devices & data'], ['support', 'Support']].forEach(([id, label]) => {
      const b = el('button', 'fg-item plain'); b.type = 'button';
      b.append(el('b', null, label), el('span', null, '›'));
      b.onclick = () => go(id);
      root.append(b);
    });
    const terms = el('a', 'fg-item plain'); terms.href = 'terms.html'; terms.append(el('b', null, 'Terms & conditions'), el('span', null, '›'));
    const priv = el('a', 'fg-item plain'); priv.href = 'privacy.html'; priv.append(el('b', null, 'Privacy policy'), el('span', null, '›'));
    const mine = el('button', 'fg-item plain'); mine.type = 'button'; mine.append(el('b', null, 'My data'), el('span', null, '›')); mine.onclick = () => go('mydata');
    root.append(terms, priv, mine);
    root.append(el('p', 'fg-meta fg-center', 'Logged in as'), el('p', 'fg-h fg-center', fullName()));
    const signed = $('statusText') && /saved|signed in/i.test($('statusText').textContent || '');
    root.append(btn(signed ? 'Sign out' : 'Sign in', 'secondary block', () => {
      if (!signed) go('signin');
      else { const b = $('acct'); if (b) b.click(); else if (typeof A().sbSignIn === 'function') A().sbSignIn(); }
    }));
    return root;
  }
  function screenSimple(title, back, build) {
    const root = el('div');
    root.append(headerNav(title, back));
    build(root);
    return root;
  }
  function openLegacy(page, back) {
    FG.legacyBack = back || 'you';
    document.body.classList.add('fg-legacy');
    document.body.classList.remove('fg-on');
    if (typeof A().openPage === 'function') A().openPage(page);
    else A().setView(page === 'mind' ? 'mind' : 'you');
  }

  function animateMetrics(shell, old) {
    const timing = {duration:300,easing:'cubic-bezier(.22,.7,.25,1)'};
    const previous = old?.querySelectorAll('.fg-ring');
    shell.querySelectorAll('.fg-ring').forEach((ring,i) => {
      const mask = ring.querySelector('mask path');
      const end = Number(ring.dataset.fraction);
      const from = Number(previous?.[i]?.dataset.fraction || 0);
      if (!mask || from === end || !Number.isFinite(end)) return;
      const size = Number(ring.querySelector('svg').getAttribute('width'));
      const start = performance.now();
      function draw(now) {
        if (!ring.isConnected) return;
        const t = reduceMotion() ? 1 : Math.min(1, Math.max(0,(now-start)/320));
        mask.setAttribute('d',ringMaskPath(size,end+(from-end)*(1-t)**3) || 'M0 0');
        if (t < 1) requestAnimationFrame(draw);
      }
      draw(start);
    });
    const bars = old?.querySelectorAll('.fg-bars i');
    shell.querySelectorAll('.fg-bars i').forEach((bar,i) => {
      const before = bars?.[i]?.style.height || '0px';
      if (before !== bar.style.height) bar.animate([{height:before},{height:bar.style.height}],timing);
    });
    const paths = old?.querySelectorAll('.fg-chart path');
    shell.querySelectorAll('.fg-chart path').forEach((path,i) => {
      const before = paths?.[i]?.getAttribute('d'), after = path.getAttribute('d');
      if (!after || before === after) return;
      if (before && before.split('L').length === after.split('L').length && CSS.supports('d','path("M0 0")')) {
        path.animate([{d:'path("'+before+'")'},{d:'path("'+after+'")'}],timing);
      } else path.animate([{opacity:0},{opacity:1}],timing);
    });
  }

  function render() {
    if (!document.body.classList.contains('fg-on')) return;
    const host = $('fgRoot');
    if (!host) return;
    const nav = host.querySelector('.fg-tabs');
    const old = host.querySelector('.fg-shell');
    const changed = old && old.dataset.page !== FG.page;
    host.querySelector('.fg-sky')?.remove();
    const sky = el('div', 'fg-sky');
    const shell = el('div', 'fg-shell');
    shell.dataset.page = FG.page;
    if (FG.loading && !A().BYDATE) {
      shell.append(el('div', 'fg-skel'), el('p', 'fg-muted', 'Loading this day'));
    } else {
      FG.loading = false;
      const page = FG.page;
      const screens = {
        overview: screenOverview,
        weekly: screenWeekly,
        readiness: () => screenMetricDetail('readiness'),
        sleep: () => screenMetricDetail('sleep'),
        'sleep-detail': screenSleepDetail,
        'readiness-detail': () => {
          const root = el('div');
          root.append(headerNav('Readiness', 'overview', true));
          root.append(screenReadinessBody());
          return root;
        },
        heart: () => screenMetricDetail('heart'),
        body: () => screenMetricDetail('body'),
        clarity: screenClarityDetail,
        checkin: screenCheckin,
        mind: screenMind,
        'mind-clarity': screenMind,
        'mind-cards': screenMind,
        'mind-train': screenMind,
        'mind-prepare': screenMind,
        'mind-journal': screenMind,
        'mind-insights': screenMind,
        signin: () => screenSign('signin'),
        signup: () => screenSign('signup'),
        'sign-link': () => screenSign('sign-link'),
        'sign-error': () => screenSign('sign-error'),
        training: screenTraining,
        plan: screenPlan,
        'session-run': () => screenRun(false),
        'session-run-live': () => screenRun(true),
        'session-strength': () => screenStrength(false),
        'session-weight': () => screenStrength(true),
        'lift-readiness': screenLiftReady,
        coach: screenCoach,
        you: screenYou,
        settings: screenSettings,
        streak: () => screenSimple('Check-in streak', 'you', (root) => {
          const st = streakCount();
          root.append(el('div', 'fg-center'));
          root.lastChild.append(el('div', 'fg-avatar-lg', '✓'), el('p', 'fg-hero-n', st.n + ' days'), el('p', 'fg-muted', st.start ? 'You have checked in every morning since ' + st.start + '.' : 'Finish a morning check-in to start a streak.'));
          root.append(weekStrip());
          const next = card(el('div', 'fg-row'));
          next.firstChild.append(el('b', null, 'Next milestone'), el('span', null, (st.n === 0 ? 7 : (7 - (st.n % 7) || 7)) + ' mornings'));
          next.append(el('p', null, 'Check in to keep the streak going.'));
          next.style.background = 'var(--fg-sage)'; next.style.color = '#fff';
          root.append(next);
          root.append(el('h2', 'fg-h', 'How streaks work'), el('p', 'fg-muted', 'A day counts when you finish your morning check-in. Miss a morning and the count starts again.'));
        }),
        devices: () => screenSimple('Devices & data', 'you', (root) => {
          root.append(el('p', 'fg-group', 'Connected devices'));
          [['WHOOP', 'Sleep, HRV, strain', 'assets/brands/whoop.png', sourceOn('whoop')], ['Apple Watch', 'Workouts, heart rate, live', null, sourceOn('apple')], ['Oura Ring', 'Sleep and temperature', 'assets/brands/oura.png', false], ['Garmin', 'Runs, rides and training load', 'assets/brands/garmin.png', false]].forEach(([n, s, src, on]) => {
            const row = el('div', 'fg-item');
            row.style.cursor = 'default';
            const ico = el('div', 'fg-ico');
            if (src) { const img = el('img'); img.src = src; img.alt = ''; ico.append(img); }
            else ico.append(svg(ICO.heart));
            const tx = el('div'); tx.append(el('b', null, n), el('span', null, s));
            row.append(ico, tx, btn(on ? 'Manage' : 'Connect', 'secondary', () => openLegacy('devices')));
            root.append(row);
          });
          root.append(el('p', 'fg-group', 'Connected apps'));
          [['Apple Health', 'Workouts, steps, heart rate, read', null, sourceOn('apple')], ['Google Sheets', 'Training log, two-way sync', null, sourceOn('sheets')]].forEach(([n, s, src, on]) => {
            const row = el('button', 'fg-item');
            row.type = 'button';
            const ico = el('div', 'fg-ico');
            if (src) { const img = el('img'); img.src = src; img.alt = ''; ico.append(img); }
            else ico.append(svg(n === 'Google Sheets' ? ICO.cal : ICO.heart));
            const tx = el('div'); tx.append(el('b', null, n), el('span', null, s));
            row.append(ico, tx, el('span', 'fg-chip' + (on ? ' good' : ''), on ? 'Connected' : 'Connect'));
            row.onclick = () => n === 'Google Sheets' ? go('sheets') : openLegacy('devices');
            root.append(row);
          });
          root.append(btn('Connect a device', 'primary block', () => openLegacy('devices')));
          root.append(el('p', 'fg-meta', 'Myo only reads what each source shares. Disconnecting stops new data. Anything already synced stays until you delete it.'));
        }),
        calendar: () => screenSimple('Calendar', 'you', (root) => {
          root.append(el('p', 'fg-muted', 'Myo reads when you are busy, never what the event is, so it can move sessions around meetings, travel and late nights.'));
          root.append(el('p', 'fg-group', 'Accounts'));
          const apple = el('button', 'fg-item'); apple.type = 'button';
          const ai = el('div', 'fg-ico'); ai.append(svg(ICO.cal));
          const at = el('div'); at.append(el('b', null, 'Apple Calendar'), el('span', null, 'Busy times only'));
          apple.append(ai, at, el('span', 'fg-chip', 'Connect'));
          apple.onclick = () => openLegacy('calendar');
          root.append(apple);
          root.append(el('p', 'fg-group', 'Options'));
          root.append(toggleRow('Avoid early sessions after late events', 'Anything ending after 22:00', 'calLate', true));
          root.append(toggleRow('Add sessions to my calendar', 'As private Training blocks', 'calWrite', true));
          root.append(btn('Save', 'primary block', () => go('you')));
          root.append(btn('Disconnect all calendars', 'danger block', () => openLegacy('calendar')));
        }),
        sheets: () => screenSimple('Google Sheets', 'you', (root) => {
          const list = (A().SHEETS && A().SHEETS.list) || [];
          root.append(el('p', 'fg-group', 'File'));
          const file = el('button', 'fg-item'); file.type = 'button';
          const ico = el('div', 'fg-ico'); ico.append(svg(ICO.cal));
          const tx = el('div'); tx.append(el('b', null, list[0] ? list[0].name || 'Training log' : 'No sheet connected'), el('span', null, list.length ? list.length + ' sheet' + (list.length === 1 ? '' : 's') + ' imported' : 'Connect a sheet to sync sessions'));
          file.append(ico, tx, el('span', 'fg-chip', list.length ? 'Change' : 'Connect'));
          file.onclick = () => openLegacy('gsheets');
          root.append(file);
          root.append(el('p', 'fg-group', 'Sync'));
          root.append(toggleRow('Write sessions to the sheet', 'New rows after each session', 'sheetWrite', true));
          root.append(toggleRow('Read my edits back', 'Checked every 15 minutes', 'sheetRead', true));
          root.append(card(el('p', 'fg-muted', 'Rows you add by hand are imported as sessions. Deleting a row in the sheet does not delete it from Myo.')));
          root.append(el('p', 'fg-group', 'Column mapping'));
          const map = card();
          [['Date', 'Column A'], ['Session', 'Column B'], ['Duration', 'Column C'], ['Avg heart rate', 'Column D'], ['Readiness', 'Column E'], ['Notes', 'Column F']].forEach(([k, v]) => map.append(kv(k, v)));
          root.append(map);
        }),
        account: () => screenSimple('Account & membership', 'settings', (root) => {
          const name = fullName().split(' ');
          root.append(card(el('p', 'fg-meta', 'First name'), el('p', 'fg-h', name[0] || 'You')));
          root.append(card(el('p', 'fg-meta', 'Last name'), el('p', 'fg-h', name.slice(1).join(' ') || '—')));
          root.append(card(el('p', 'fg-meta', 'Email address'), el('p', 'fg-h', (A().COACH_ME && A().COACH_ME.name && A().COACH_ME.name.includes('@')) ? A().COACH_ME.name : 'Signed in on this device')));
          root.append(el('p', 'fg-group', 'Membership'));
          root.append(card(el('p', 'fg-meta', 'Plan'), el('p', 'fg-h', 'Myo')));
          root.append(btn('Manage membership', 'secondary block', () => openLegacy('member')));
        }),
        notifications: () => screenSimple('Notifications', 'settings', (root) => {
          root.append(el('p', 'fg-group', 'Reminders'));
          root.append(toggleRow('Morning check-in', 'A reminder to log how you feel each morning', 'nCheck', true));
          root.append(toggleRow('Session reminders', 'Before each planned session', 'nSess', true));
          root.append(toggleRow('Calendar changes', 'When Myo moves a session around a busy time', 'nCal', true));
          root.append(el('p', 'fg-group', 'Updates'));
          root.append(toggleRow('Weekly review', 'When your weekly review is ready', 'nWeek', true));
          root.append(toggleRow('Emails', 'Tips and product news by email', 'nMail', false));
        }),
        units: () => screenSimple('Units & language', 'settings', (root) => {
          root.append(el('p', 'fg-muted', 'Choose how Myo shows weights, distances and the app language.'));
          const p = prefs();
          root.append(el('p', 'fg-group', 'Units'));
          [['metric', 'Metric (kg, km)'], ['imperial', 'Imperial (lb, mi)']].forEach(([id, label]) => {
            const b = el('button', 'fg-item plain'); b.type = 'button';
            const radio = el('span', 'fg-radio'); radio.setAttribute('aria-checked', String((p.units || 'metric') === id));
            b.append(el('b', null, label), radio);
            b.onclick = () => { const n = prefs(); n.units = id; savePrefs(n); render(); };
            root.append(b);
          });
          root.append(el('p', 'fg-group', 'Language'));
          const en = el('button', 'fg-item plain'); en.type = 'button';
          const radio = el('span', 'fg-radio'); radio.setAttribute('aria-checked', 'true');
          en.append(el('b', null, 'English'), radio);
          root.append(en);
        }),
        support: () => screenSimple('Support', 'settings', (root) => {
          const q = el('input', 'fg-field'); q.placeholder = 'Search help';
          root.append(q);
          [['Common questions', 'Readiness scores, check-ins and wearables'], ['Getting started', 'Connect a device and log your first check-in'], ['Contact support', 'Write to the Myo team']].forEach(([t, s]) => {
            const b = el('a', 'fg-item plain'); b.href = t === 'Contact support' ? 'mailto:support@myohealth.live' : 'prd.html';
            const tx = el('div'); tx.append(el('b', null, t), el('span', null, s));
            b.append(tx, el('span', null, '›'));
            root.append(b);
          });
        }),
        mydata: () => screenSimple('My data', 'settings', (root) => {
          root.append(el('p', 'fg-muted', 'Everything linked to your Myo account. Disconnecting a source stops new data. Anything already synced stays until you delete it here.'));
          root.append(el('p', 'fg-group', 'Account'));
          root.append(card(el('p', 'fg-meta', 'Name'), el('p', 'fg-h', fullName())));
          root.append(card(el('p', 'fg-meta', 'Units'), el('p', 'fg-h', (prefs().units || 'metric') === 'imperial' ? 'Imperial' : 'Metric')));
          root.append(el('p', 'fg-group', 'Synced data'));
          const sources = [];
          if (sourceOn('whoop')) sources.push('WHOOP');
          if (sourceOn('apple')) sources.push('Apple Health');
          root.append(card(el('p', 'fg-meta', 'Sources'), el('p', 'fg-h', sources.length ? sources.join(', ') : 'None yet')));
          root.append(card(el('p', 'fg-meta', 'Training log'), el('p', 'fg-h', sourceOn('sheets') ? 'Google Sheets' : 'None yet')));
          root.append(btn('Export my data', 'secondary block', () => openLegacy('privacy')));
          root.append(btn('Delete account', 'danger block', () => openLegacy('privacy')));
        })
      };
      const fn = screens[page] || screenOverview;
      shell.append(fn());

    }
    const hideTabs = FG.page === 'checkin' || FG.page === 'session-weight' || ['signin', 'signup', 'sign-link', 'sign-error'].includes(FG.page);
    document.body.classList.toggle('fg-checkin', hideTabs);
    old?.remove();
    host.prepend(sky, shell);
    if (hideTabs) nav?.remove();
    else if (nav) tabs(nav);
    else host.append(tabs());
    if (!reduceMotion()) {
      if (changed) shell.animate([{opacity:.6,translate:'0 4px'},{opacity:1,translate:'none'}],{duration:160,easing:'ease-out'});
      animateMetrics(shell, changed ? null : old);
    }
  }

  function syncFromApp() {
    if (!S()) return;
    const nested = {
      overview: ['overview', 'weekly', 'body', 'checkin'],
      training: ['training', 'plan', 'session-run', 'session-run-live', 'session-strength', 'session-weight', 'lift-readiness'],
      mind: ['mind', 'mind-clarity', 'mind-cards', 'mind-train', 'mind-prepare', 'mind-journal', 'mind-insights', 'checkin', 'clarity'],
      coach: ['coach'],
      you: ['you', 'settings', 'streak', 'units', 'support'],
      page: ['devices', 'calendar', 'sheets', 'account', 'notifications', 'mydata'],
      detail: ['readiness', 'readiness-detail', 'sleep', 'sleep-detail', 'heart', 'clarity'],
      session: ['session-run', 'session-run-live', 'session-strength', 'session-weight']
    };
    const allowed = nested[S().view] || [];
    if (allowed.includes(FG.page)) return;
    if (S().view === 'training') FG.page = 'training';
    else if (S().view === 'mind') FG.page = 'mind';
    else if (S().view === 'coach') FG.page = 'coach';
    else if (S().view === 'you' || S().view === 'page') FG.page = S().view === 'page' ? (FG.page || 'you') : 'you';
    else if (S().view === 'detail' && S().detail) FG.page = S().detail;
    else if (S().view === 'session') FG.page = 'session-run';
    else FG.page = 'overview';
  }

  const PHONE_MQ = matchMedia('(max-width: 1099px)');
  function syncShell() {
    const phone = PHONE_MQ.matches;
    const legacy = document.body.classList.contains('fg-legacy');
    document.body.classList.toggle('fg-on', phone && !legacy);
    document.body.classList.toggle('fg-desk', phone && window.innerWidth >= 900);
    if (phone && !legacy) render();
    else {
      const root = $('fgRoot');
      if (root) root.replaceChildren();
    }
  }
  function start() {
    if (!ready()) { setTimeout(start, 40); return; }
    ['signin', 'noteLimit'].forEach((id) => {
      const dlg = $(id);
      if (dlg && dlg.parentElement !== document.body) document.body.append(dlg);
    });
    syncShell();
    addEventListener('resize', syncShell);
    PHONE_MQ.addEventListener('change', syncShell);
    let root = $('fgRoot');
    if (!root) {
      root = el('div');
      root.id = 'fgRoot';
      document.body.append(root);
    }
    if (!$('fgLegacyBack')) {
      const back = btn('Back to Myo', 'primary', () => { document.body.classList.remove('fg-legacy'); syncShell(); if (PHONE_MQ.matches) go(FG.legacyBack || 'you'); });
      back.id = 'fgLegacyBack';
      back.className = 'fg-legacy-back';
      document.body.append(back);
    }
    try {
      const q = new URLSearchParams(location.search);
      const v = q.get('view');
      if (v) FG.page = v;
      if (PHONE_MQ.matches && q.has('signin')) FG.page = 'signin';
      if (PHONE_MQ.matches && (q.has('error') || q.has('error_code'))) { FG.page = 'sign-error'; FG.signMsg = q.get('error_description') || ''; }
    } catch (e) {}
    const orig = window.renderAll;
    if (typeof orig === 'function' && !orig._fg) {
      const wrapped = function () { const out = orig.apply(this, arguments); syncFromApp(); render(); return out; };
      wrapped._fg = true;
      window.renderAll = wrapped;
    }
    const origSet = window.setView;
    if (typeof origSet === 'function' && !origSet._fg) {
      const wrapped = function () {
        const out = origSet.apply(this, arguments);
        render();
        return out;
      };
      wrapped._fg = true;
      window.setView = wrapped;
    }
    if (typeof A().renderAll === 'function') A().renderAll();
    render();
    setInterval(() => {
      if (FG.page !== 'session-run-live' && FG.page !== 'session-strength') return;
      const clock = document.querySelector('#fgRoot .fg-hero-n, #fgRoot .fg-row b');
      if (!clock) return;
      const startAt = FG.page === 'session-run-live' ? FG.runStart : FG.liftStart;
      const elapsed = Math.floor((Date.now() - (startAt || Date.now())) / 1000);
      clock.textContent = String(Math.floor(elapsed / 60)).padStart(2, '0') + ':' + String(elapsed % 60).padStart(2, '0');
    }, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  window.MyoFigma = { go, render, FG };
})();
