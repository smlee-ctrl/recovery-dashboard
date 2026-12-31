/* Myo mental training guide: a Headspace-style flow in Myo's style.
   Train tab card -> course page (hero, session length 3/5/10 min, session grid) -> live player
   (real countdown, pause/resume, completion). One shared Myo hero sits on top of the exercise carousel too.
   Plain JS and CSS, no libraries. Course progress and the chosen length are saved on this device. */
(function () {
  const KEY = 'myo.guide.v1';
  const SESSIONS = 10;
  const LENGTHS = [3, 5, 10];
  const HERO = 'assets/myo/guide-hero.webp';
  const HERO_ALT = 'Myo sitting cross-legged with eyes closed, calm and ready to train the mind';

  // ---------- pure helpers (also used by the tests) ----------
  function readStore(raw) { try { const v = JSON.parse(raw || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function courseState(store, id) {
    const c = (store && store[id]) || {};
    const len = LENGTHS.includes(c.len) ? c.len : 5;
    const done = Array.isArray(c.done) ? c.done.filter((n) => Number.isInteger(n) && n >= 1 && n <= SESSIONS) : [];
    return { len, done: Array.from(new Set(done)).sort((a, b) => a - b) };
  }
  function nextSession(done) { for (let n = 1; n <= SESSIONS; n++) if (!done.includes(n)) return n; return SESSIONS; }
  function tileState(n, done) { return done.includes(n) ? 'done' : n === nextSession(done) ? 'current' : 'upcoming'; }
  function fmt(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  // Spread the exercise's steps over the chosen length, keeping their proportions.
  function plan(steps, minutes) {
    const total = minutes * 60, sum = steps.reduce((a, s) => a + (s[1] || 1), 0) || 1;
    let at = 0;
    return steps.map((s, i) => { const d = i === steps.length - 1 ? total - at : Math.round((s[1] || 1) / sum * total); const row = { text: s[0], from: at, to: at + d }; at += d; return row; });
  }
  function stepAt(rows, elapsed) { for (let i = 0; i < rows.length; i++) if (elapsed < rows[i].to) return i; return rows.length - 1; }
  const helpers = { KEY, SESSIONS, LENGTHS, readStore, courseState, nextSession, tileState, fmt, plan, stepAt };
  if (typeof document === 'undefined') { if (typeof window !== 'undefined') window.MyoGuide = helpers; return; }

  // ---------- DOM ----------
  // Phone shell reads the same mental-training data through window.MyoApp. Desktop keeps its own Mind screens.
  const M = window.MyoMind || {
    get MD_EX() { return (window.MyoApp && window.MyoApp.MD_EX) || []; },
    get MD_CATS() { return (window.MyoApp && window.MyoApp.MD_CATS) || []; },
    get TODAY() { return window.MyoApp && window.MyoApp.TODAY; },
    msAdd: (table, row) => window.MyoApp && window.MyoApp.msAdd ? window.MyoApp.msAdd(table, row) : Promise.resolve(),
    refresh() { window.MyoApp.renderAll(); window.MyoFigma?.render(); },
    wrapLibrary() {},
    wrapDetail() {},
    wrapOpen() {},
    MD: {}
  };
  if (!M.MD_EX || !M.MD_EX.length) {
    // Data may arrive after this file loads. Phone screens call MyoGuide later.
  }
  const reduce = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const load = () => { try { return readStore(localStorage.getItem(KEY)); } catch (e) { return {}; } };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  const setCourse = (id, patch) => { const s = load(); s[id] = Object.assign(courseState(s, id), patch); save(s); };
  const ex = (id) => M.MD_EX.find((e) => e.id === id) || null;
  const catName = (x) => { const c = M.MD_CATS.find((k) => k[0] === x.cat); return c ? c[1] : ''; };
  const h = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; kids.flat().forEach((k) => { if (k == null || k === false) return; n.append(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k); }); return n; };
  const button = (cls, label, fn, aria) => { const b = h('button', cls, label); b.type = 'button'; if (fn) b.onclick = fn; if (aria) b.setAttribute('aria-label', aria); return b; };
  const ICON = {
    back: '<path d="m15 18-6-6 6-6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    pause: '<path d="M9 6.5v11M15 6.5v11"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    timer: '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2 1.5M10 3h4M18.5 6.5l1.2-1.2"/>'
  };
  const icon = (name) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.75'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICON[name]; return s; };
  const heroImg = (cls) => { const i = h('img', cls); i.src = HERO; i.alt = HERO_ALT; i.decoding = 'async'; i.width = 960; i.height = 640; return i; };
  const refresh = () => { try { M.refresh(); } catch (e) {} };

  // One overlay at a time (course or player)
  let layer = null;
  let fromLib = false; // the course was opened from the library, so back returns there
  function open(node, cls, label, onEsc) {
    closeLayer(true);
    const prev = document.activeElement;
    const wrap = h('div', 'mg-layer ' + cls, node);
    wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', label);
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); onEsc(); } });
    document.body.append(wrap); document.body.classList.add('mg-open');
    layer = { wrap, prev };
    if (reduce()) wrap.classList.add('on'); else requestAnimationFrame(() => wrap.classList.add('on'));
    return wrap;
  }
  function closeLayer(keepFocus) {
    if (!layer) return;
    const { wrap, prev } = layer; layer = null;
    wrap.remove(); document.body.classList.remove('mg-open');
    if (!keepFocus && prev && prev.focus) prev.focus({ preventScroll: true });
  }

  // ---------- 1. Course page ----------
  function course(id) {
    const x = ex(id); if (!x) return;
    stopTimer();
    let st = courseState(load(), id);
    const view = h('div', 'mg-course');
    const paint = () => {
      st = courseState(load(), id);
      const nxt = nextSession(st.done), all = st.done.length >= SESSIONS;
      const len = h('div', 'mg-seg'); len.setAttribute('role', 'radiogroup'); len.setAttribute('aria-label', 'Session length');
      LENGTHS.forEach((m) => { const b = button(null, m + ' min', () => { setCourse(id, { len: m }); paint(); len.querySelector('[aria-checked="true"]').focus(); }); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(m === st.len)); len.append(b); });
      const grid = h('ol', 'mg-grid');
      for (let n = 1; n <= SESSIONS; n++) {
        const s = tileState(n, st.done);
        const t = button('mg-tile ' + s, icon(s === 'done' ? 'check' : 'play'), s === 'upcoming' ? null : () => player(id, n), 'Session ' + n + (s === 'done' ? ', done. Play again' : s === 'current' ? ', next up' : ', locked until session ' + nxt + ' is done'));
        if (s === 'upcoming') t.disabled = true;
        grid.append(h('li', null, t, h('span', 'mg-tnum', String(n))));
      }
      view.replaceChildren(
        h('div', 'mg-ctop', button('mg-iconbtn', icon('back'), () => back(id), 'Back to library')),
        h('div', 'mg-hero', heroImg()),
        h('div', 'mg-ctext',
          h('h2', 'mg-title', x.name),
          h('p', 'mg-meta', '3-10 min, Course, ' + catName(x)),
          h('p', 'mg-desc', x.goal + ' ' + SESSIONS + ' short sessions build the habit one day at a time.')),
        h('hr', 'mg-rule'),
        h('div', 'mg-block', h('h3', 'mg-h3', 'Session length'), len),
        h('hr', 'mg-rule'),
        h('div', 'mg-block', h('div', 'mg-row', h('h3', 'mg-h3', 'Sessions'), h('span', 'mg-small', st.done.length + ' of ' + SESSIONS + ' done')), grid),
        button('mg-primary', [icon('play'), h('span', null, all ? 'Play session ' + SESSIONS + ' again' : 'Next session')], () => player(id, nxt)),
        h('p', 'mg-note', 'A sport-psychology skill, not a treatment.'));
    };
    paint();
    open(view, 'mg-sheet', x.name + ' course', () => back(id));
    const first = view.querySelector('.mg-primary'); if (first) first.focus({ preventScroll: true });
  }

  function back(id) { if (fromLib) { fromLib = false; library(id); } else closeLayer(); }

  // ---------- 1b. Exercise library: grouped carousels of large cards ----------
  const CAT_TEXT = {
    imagery: ['Imagery', 'Picture the lift before you do it. Rehearsing it in your head makes the real attempt feel familiar.'],
    selftalk: ['Self-talk', 'Swap unhelpful thoughts for short lines that tell you what to do next.'],
    focus: ['Focus', 'Point your attention at the one thing that matters, and bring it back fast after a miss.'],
    arousal: ['Breathing', 'Use your breath to settle nerves or lift your energy before a heavy set.'],
    goals: ['Goals', 'Set small process goals for today and look back on your block to plan the next one.'],
    confidence: ['Confidence', 'Build belief from what you have already done, and carry yourself like it.'],
    pressure: ['Pressure', 'Plan for what could go wrong and practise staying steady when it counts.']
  };
  function exCard(x) {
    const img = h('img'); img.src = 'assets/myo/guide-cards/' + x.id + '.webp'; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.width = 660; img.height = 372;
    const short = (CAT_TEXT[x.cat] || [catName(x)])[0];
    const meta = h('span', 'mg-xmeta', icon('timer'), h('span', null, x.mins + ' min'), h('i', 'mg-xdiv'), h('span', null, short));
    const b = button('mg-xcard', [h('span', 'mg-ximg', img), h('span', 'mg-xbody', meta, h('b', 'mg-xtitle', x.name), h('span', 'mg-xdesc', x.goal))],
      () => { fromLib = true; course(x.id); }, x.name + ', ' + x.mins + ' minutes, ' + short + '. ' + x.goal);
    b.dataset.ex = x.id;
    return b;
  }
  function rail(list) {
    const ul = h('ul', 'mg-xrail');
    list.forEach((x) => ul.append(h('li', null, exCard(x))));
    ul.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const cards = [...ul.querySelectorAll('.mg-xcard')], k = cards.indexOf(document.activeElement);
      if (k < 0) return;
      const n = cards[k + (e.key === 'ArrowRight' ? 1 : -1)];
      if (n) { e.preventDefault(); n.focus(); n.scrollIntoView({ block: 'nearest', inline: 'start', behavior: reduce() ? 'auto' : 'smooth' }); }
    });
    return ul;
  }
  function library(focusId) {
    stopTimer(); fromLib = false;
    const view = h('div', 'mg-lib');
    const groups = M.MD_CATS.map(([k, name]) => {
      const list = M.MD_EX.filter((e) => e.cat === k); if (!list.length) return null;
      const hid = 'mgLib-' + k, sec = h('section', 'mg-xgroup');
      sec.setAttribute('aria-labelledby', hid);
      const t = h('h3', 'mg-xh', name); t.id = hid;
      sec.append(h('div', 'mg-xhead', t, h('p', 'mg-xblurb', (CAT_TEXT[k] || [, ''])[1])), rail(list));
      return sec;
    });
    view.append(
      h('div', 'mg-ltop', button('mg-iconbtn', icon('back'), () => closeLayer(), 'Close library'), h('h2', 'mg-ltitle', 'Mental training'), h('span', 'mg-spacer')),
      h('div', 'mg-lhero', heroImg()),
      ...groups.filter(Boolean));
    open(view, 'mg-sheet', 'Mental training library', () => closeLayer());
    const target = focusId && view.querySelector('.mg-xcard[data-ex="' + focusId + '"]');
    if (target) {
      const g = target.closest('.mg-xgroup');
      if (g) g.scrollIntoView({ block: 'start' });
      target.scrollIntoView({ block: 'nearest', inline: 'start' });
      target.focus({ preventScroll: true });
    } else { const f = view.querySelector('.mg-iconbtn'); if (f) f.focus({ preventScroll: true }); }
  }

  // ---------- 2. Live player ----------
  let timer = null;
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function player(id, n) {
    const x = ex(id); if (!x) return;
    const st = courseState(load(), id), mins = st.len, total = mins * 60, rows = plan(x.steps, mins);
    let left = total, endAt = 0, running = false, finished = false;
    const R = 104, CIRC = 2 * Math.PI * R;
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ring.setAttribute('viewBox', '0 0 232 232'); ring.setAttribute('class', 'mg-ring'); ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<circle class="mg-track" cx="116" cy="116" r="' + R + '"/><circle class="mg-prog" cx="116" cy="116" r="' + R + '" stroke-dasharray="' + CIRC + '" stroke-dashoffset="' + CIRC + '" transform="rotate(-90 116 116)"/>';
    const prog = ring.querySelector('.mg-prog');
    const ctl = button('mg-play', icon('play'), () => toggle(), 'Start session');
    const time = h('b', 'mg-time', fmt(total)), cap = h('span', 'mg-cap', 'of ' + mins + ' min');
    const name = h('h2', 'mg-pname', x.name), step = h('p', 'mg-step'), cue = h('p', 'mg-cue');
    cue.setAttribute('aria-live', 'polite');
    const label = h('p', 'mg-plabel', 'Session ' + n + ' of ' + SESSIONS);
    const endBtn = button('mg-secondary', 'End session', () => leave());
    const closeBtn = button('mg-iconbtn', icon('close'), () => leave(), 'Close player');
    const view = h('div', 'mg-player',
      h('div', 'mg-ptop', h('span', 'mg-spacer'), label, closeBtn),
      h('div', 'mg-pmid', name, step, cue, h('div', 'mg-ctl', ring, ctl), h('div', 'mg-timer', time, cap)),
      h('div', 'mg-pbot', endBtn));

    function paint() {
      const elapsed = total - left, i = stepAt(rows, elapsed);
      if (!finished) { step.textContent = 'Step ' + (i + 1) + ' of ' + rows.length; if (cue.textContent !== rows[i].text) cue.textContent = rows[i].text; }
      time.textContent = fmt(left);
      prog.setAttribute('stroke-dashoffset', String(CIRC * (1 - elapsed / total)));
      prog.style.opacity = elapsed < 0.5 && !finished ? '0' : '1';
    }
    function tick() { left = Math.max(0, (endAt - Date.now()) / 1000); paint(); if (left <= 0) complete(); }
    function toggle() {
      if (finished) return;
      if (running) { stopTimer(); left = Math.max(0, (endAt - Date.now()) / 1000); running = false; }
      else { endAt = Date.now() + left * 1000; running = true; stopTimer(); timer = setInterval(tick, 250); }
      ctl.replaceChildren(icon(running ? 'pause' : 'play'));
      ctl.setAttribute('aria-label', running ? 'Pause session' : (left < total ? 'Resume session' : 'Start session'));
      ctl.setAttribute('aria-pressed', String(running));
      view.classList.toggle('running', running); paint();
    }
    async function complete() {
      stopTimer(); running = false; finished = true; left = 0;
      const s = courseState(load(), id); setCourse(id, { done: s.done.concat(n) });
      try { await M.msAdd('mental_exercise_log', { date: M.TODAY, exercise: x.name, category: x.cat, minutes: mins, helpful: null, reflection: null }); } catch (e) { /* saved on this device either way */ }
      view.classList.remove('running'); view.classList.add('done');
      paint();
      name.textContent = 'Session complete'; step.textContent = x.name;
      cue.textContent = n < SESSIONS ? 'Nice work. Session ' + Math.min(SESSIONS, nextSession(courseState(load(), id).done)) + ' is next whenever you are ready.' : 'Nice work. You finished all ' + SESSIONS + ' sessions.';
      cap.textContent = 'completed'; time.textContent = fmt(total);
      ctl.replaceChildren(icon('check')); ctl.setAttribute('aria-label', 'Session complete'); ctl.disabled = true;
      endBtn.textContent = 'Done'; endBtn.className = 'mg-primary'; endBtn.onclick = () => { closeLayer(true); course(id); refresh(); };
      endBtn.focus({ preventScroll: true });
    }
    function leave() { stopTimer(); closeLayer(true); course(id); }
    view.addEventListener('keydown', (e) => { if (e.key === ' ' && e.target === view) { e.preventDefault(); toggle(); } });
    view.tabIndex = -1;
    paint();
    open(view, 'mg-full', x.name + ', session ' + n, () => leave());
    ctl.focus({ preventScroll: true });
    // start right away, like the reference player; the user can pause
    toggle();
  }

  // ---------- 3. Entry points ----------
  // Train tab: "Ready to begin?" card with the shared Myo hero
  function startCard() {
    const store = load();
    const pick = M.MD_EX.find((e) => { const c = courseState(store, e.id); return c.done.length > 0 && c.done.length < SESSIONS; }) || ex('box');
    if (!pick) return null;
    const st = courseState(store, pick.id), n = nextSession(st.done);
    const b = button('mg-card', [
      h('span', 'mg-card-h', h('b', null, n === 1 ? 'Ready to begin?' : 'Pick up where you left off'), h('span', null, 'Start session ' + n + ' of ' + pick.name + '.')),
      h('span', 'mg-card-pic', heroImg(), h('span', 'mg-tag', h('b', null, pick.name), h('span', null, '3-10 min, Course')))
    ], () => { fromLib = false; course(pick.id); }, pick.name + ' course, session ' + n + ' of ' + SESSIONS);
    return b;
  }
  // Desktop Mind screens stay as they are. The phone shell calls these entry points itself.
  if (window.MyoMind) {
    M.wrapLibrary((parts) => {
      if (M.MD.ex) return parts;
      const c = startCard();
      if (c) parts.splice(Math.min(1, parts.length), 0, c);
      return parts;
    });
    M.wrapDetail((items, startId, fromEl, prev) => {
      if (items.some((q) => q.src === 'drill') && ex(startId)) return library(startId);
      return prev(items, startId, fromEl);
    });
    M.wrapOpen((id, prev) => { if (ex(id)) { fromLib = false; course(id); return; } return prev(id); });
  }
  window.MyoGuide = Object.assign(helpers, { course, player, startCard, library });
})();
