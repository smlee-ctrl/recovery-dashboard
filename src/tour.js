/* ═══════════ Myo's guided tour (Acorn-style) ═══════════
   Myo is drawn straight from the Figma sprite sheets "Myo mascot — torchbearer sprites" (assets/myo/sprites, five looks,
   each a 6×3 grid of head turns and faces), never redrawn. He walks in from the left, hops, waves his torch hello and
   introduces the four areas: Neurological Recovery, Mental Performance, Workout Log and AI Coach. A bar pinned to the top
   holds back, "Step 2 of 4", skip, a progress line, Myo and his speech bubble; the dashboard stays underneath with the
   current section and its menu item cut out of a dim layer.
   Runs once on a first visit (localStorage myo.toured), and again from You → "Show me around". ?no-tour skips it.
   Inserted by build.sh after four.js, inside app.js's closure. */
/* ---------- Myo, straight from the sprite sheets ----------
   Each sheet is the Figma art as-is: 6 columns × 3 rows of 256×288 cells (head turns, faces, a blazing torch). Myo is a
   cell of the chosen sheet shown through background-position; motion is CSS transforms on wrappers (Web Animations), so
   the art itself is never redrawn. Five looks; the choice lives in localStorage myo.look. Classic adds two six-frame
   strips drawn in the same style with Higgsfield (walk-body.png, wave-body.png), so he really steps in and waves a hand. */
const MyoSprite = (() => {
  const LOOKS = [{id: 'body', name: 'Classic'}, {id: 'slim', name: 'Runner'}, {id: 'strong', name: 'Strong'}, {id: 'brooch', name: 'Toga'}, {id: 'bust', name: 'Simple'}];
  const KEY = 'myo.look', sheet = id => 'assets/myo/sprites/myo-' + id + '.png', thumb = id => 'assets/myo/sprites/thumb-' + id + '.png';
  const look = () => { try { const v = localStorage.getItem(KEY); return LOOKS.some(l => l.id === v) ? v : 'body'; } catch (e) { return 'body'; } };
  const CELL = {upleft: [0, 0], up: [0, 1], upright: [0, 2], ahead: [0, 3], happy: [0, 4], happyup: [0, 5], left: [1, 0], front: [1, 1], right: [1, 2],
    glance: [1, 3], surprised: [1, 4], sleepy: [1, 5], downleft: [2, 0], down: [2, 1], downright: [2, 2], smile: [2, 3], cheer: [2, 4], closed: [2, 5]};
  const html = (id = look()) => `<div class="ms" data-look="${id}"><div class="ms-move"><div class="ms-bob"><i class="ms-img" style="background-image:url(${sheet(id)})"></i></div></div></div>`;
  // Classic also has two Higgsfield-drawn strips in the same style (6 frames, 256×288 each): a walk cycle and a hand wave
  const STRIPS = {body: ['walk', 'wave']}, strip = (id, k) => 'assets/myo/sprites/' + k + '-' + id + '.png';
  const hasStrip = (el, k) => (STRIPS[el.dataset.look] || []).includes(k);
  function face(el, name){ const [r, c] = CELL[name] || CELL.front, im = el.querySelector('.ms-img');
    im.style.backgroundImage = `url(${sheet(el.dataset.look)})`; im.style.backgroundSize = ''; im.style.backgroundPosition = `${c * 20}% ${r * 50}%`; el.dataset.face = name; }
  function frame(el, k, i){ const im = el.querySelector('.ms-img');
    im.style.backgroundImage = `url(${strip(el.dataset.look, k)})`; im.style.backgroundSize = '600% 100%'; im.style.backgroundPosition = `${i * 20}% 0`; el.dataset.face = k + i; }
  function setLook(el, id){ el.dataset.look = id; face(el, CELL[el.dataset.face] ? el.dataset.face : 'front'); }
  const loaded = {};
  const load1 = src => new Promise(ok => { const im = new Image(); im.onload = im.onerror = () => ok(); im.src = src; setTimeout(ok, 2500); });
  const ready = id => loaded[id] || (loaded[id] = Promise.all([load1(sheet(id)), ...(STRIPS[id] || []).map(k => load1(strip(id, k)))]));
  // timers and running animations per sprite, so a new act can cancel the old one
  const T = new WeakMap(), track = el => T.get(el) || (T.set(el, {timers: [], anims: []}), T.get(el));
  function stop(el){ const t = track(el); t.timers.forEach(clearTimeout); t.anims.forEach(a => { try { a.cancel(); } catch (e) {} }); t.timers = []; t.anims = []; }
  const wait = (el, ms) => new Promise(ok => track(el).timers.push(setTimeout(ok, ms)));
  function anim(el, sel, kf, opt){ const a = el.querySelector(sel).animate(kf, {fill: 'forwards', ...opt}); track(el).anims.push(a); return a; }
  const faces = (el, list) => list.forEach(([ms, f]) => track(el).timers.push(setTimeout(() => face(el, f), ms)));
  const frames = (el, k, list) => list.forEach(([ms, i]) => track(el).timers.push(setTimeout(() => frame(el, k, i), ms)));
  // every act resolves on a timer as well, so a throttled background tab can't stall the tour
  const ACTS = {
    async walkin(el){
      const D = 1800; await ready(el.dataset.look);
      if (hasStrip(el, 'walk')) {   // real steps: the six-frame walk cycle while he crosses in from the left
        frame(el, 'walk', 0);
        anim(el, '.ms-move', [{transform: 'translateX(-125%)', opacity: 0}, {opacity: 1, offset: .12}, {transform: 'translateX(0)', opacity: 1}], {duration: D, easing: 'cubic-bezier(.3,.3,.45,1)'});
        const n = Math.round(D / 110); frames(el, 'walk', Array.from({length: n}, (_, j) => [j * 110, j % 6]));
        faces(el, [[D - 60, 'front']]);
        await wait(el, D + 40); return;
      }
      face(el, 'right');
      anim(el, '.ms-move', [{transform: 'translateX(-125%)', opacity: 0}, {opacity: 1, offset: .12}, {transform: 'translateX(0)', opacity: 1}], {duration: D, easing: 'cubic-bezier(.25,.4,.35,1)'});
      anim(el, '.ms-bob', [{transform: 'translateY(0) rotate(-5deg)'}, {transform: 'translateY(-8%) rotate(0deg)'}, {transform: 'translateY(0) rotate(5deg)'}, {transform: 'translateY(-8%) rotate(0deg)'}, {transform: 'translateY(0) rotate(-5deg)'}], {duration: D / 2, iterations: 2});
      faces(el, [[D * .45, 'downright'], [D * .55, 'right'], [D - 120, 'front']]);
      await wait(el, D);
      anim(el, '.ms-bob', [{transform: 'translateY(0) rotate(-5deg)'}, {transform: 'none'}], {duration: 160}); await wait(el, 160);
    },
    async jump(el){
      face(el, 'ahead'); faces(el, [[150, 'happy']]);
      anim(el, '.ms-bob', [{transform: 'none'}, {transform: 'scale(1.12,.88)', offset: .18}, {transform: 'translateY(-26%) scale(.94,1.07)', offset: .48, easing: 'ease-in'},
        {transform: 'translateY(0) scale(1.12,.88)', offset: .76}, {transform: 'scale(.98,1.02)', offset: .9}, {transform: 'none'}], {duration: 760, easing: 'cubic-bezier(.3,.6,.4,1)'});
      await wait(el, 780);
    },
    // a torch wave: he rocks side to side, torch held high, beaming
    async wave(el){
      if (hasStrip(el, 'wave')) {
        const D = 1700;   // a real hand wave: arm comes up, palm waves back and forth, arm back down
        const seq = [0, 1, 2, 3, 4, 5, 4, 3, 2, 3, 4, 5, 4, 3, 1], step = Math.round(D / seq.length);
        frames(el, 'wave', seq.map((i, j) => [j * step, i]));
        anim(el, '.ms-bob', [{transform: 'none'}, {transform: 'rotate(-2deg)'}, {transform: 'rotate(2deg)'}, {transform: 'rotate(-2deg)'}, {transform: 'none'}], {duration: D, easing: 'ease-in-out'});
        faces(el, [[D, 'front']]);
        await wait(el, D + 40); return;
      }
      const D = 1320; face(el, 'happy');
      anim(el, '.ms-bob', [{transform: 'none'}, {transform: 'rotate(-8deg)'}, {transform: 'rotate(6deg)'}, {transform: 'rotate(-8deg)'}, {transform: 'rotate(6deg)'}, {transform: 'none'}], {duration: D, easing: 'ease-in-out'});
      faces(el, [[330, 'happyup'], [660, 'happy'], [990, 'happyup'], [D - 60, 'happy']]);
      await wait(el, D);
    },
    // turns to the highlighted part of the page with a little nod
    async look(el){
      face(el, 'ahead'); faces(el, [[140, 'right']]);
      anim(el, '.ms-bob', [{transform: 'none'}, {transform: 'translateY(-5%)', offset: .4}, {transform: 'none'}], {duration: 420, delay: 140, easing: 'ease-out'});
      await wait(el, 600);
    },
    async cheer(el){
      face(el, 'happy'); faces(el, [[120, 'cheer']]);
      const hop = [{transform: 'none'}, {transform: 'scale(1.1,.9)', offset: .12}, {transform: 'translateY(-24%) scale(.95,1.06)', offset: .34}, {transform: 'translateY(0) scale(1.1,.9)', offset: .5},
        {transform: 'translateY(-14%)', offset: .7}, {transform: 'translateY(0) scale(1.06,.94)', offset: .86}, {transform: 'none'}];
      anim(el, '.ms-bob', hop, {duration: 1200, easing: 'ease-out'});
      await wait(el, 1220);
    },
  };
  const act = (el, n) => (ACTS[n] ? ACTS[n](el) : Promise.resolve());
  // standing by: a slow breath, and blinks (front) or the odd glance back at you (when looking away)
  function idle(el, base = 'front'){
    stop(el); face(el, base);
    anim(el, '.ms-img', [{transform: 'none'}, {transform: 'scale(1.01,1.025)'}], {duration: 1700, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out', fill: 'none'});
    const loop = () => {
      const blink = base === 'front' ? ['closed', 150] : base === 'cheer' ? null : ['front', 900];
      track(el).timers.push(setTimeout(() => { if (blink) { face(el, blink[0]); track(el).timers.push(setTimeout(() => face(el, base), blink[1])); } loop(); }, 2600 + Math.random() * 2200));
    };
    loop();
  }
  // You → choose a look: five buttons showing each sheet's front cell
  function picker(onPick){
    const g = hx('div', 'ms-pick'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', 'Myo’s look');
    const cur = look();
    for (const l of LOOKS) {
      const b = hx('button', 'ms-opt', hx('img', null), hx('span', null, l.name)); b.type = 'button';
      const im = b.querySelector('img'); im.src = thumb(l.id); im.alt = ''; im.width = 64; im.height = 72; im.loading = 'lazy';
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(l.id === cur)); b.dataset.look = l.id;
      b.onclick = () => {
        try { localStorage.setItem(KEY, l.id); } catch (e) {}
        document.querySelectorAll('.ms-pick .ms-opt').forEach(o => o.setAttribute('aria-checked', String(o.dataset.look === l.id)));
        document.querySelectorAll('.ms').forEach(el => setLook(el, l.id));
        if (onPick) onPick(l.id);
      };
      g.append(b);
    }
    // arrow keys move between looks, like a radio group
    g.addEventListener('keydown', e => {
      const opts = [...g.children], k = opts.indexOf(document.activeElement); if (k < 0) return;
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return;
      e.preventDefault(); const n = opts[(k + d + opts.length) % opts.length]; n.focus(); n.click();
    });
    return g;
  }
  return {html, face, frame, act, idle, stop, picker, look, LOOKS};
})();

const TOUR = (() => {
  const KEY = 'myo.toured';
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desk = () => typeof deskOn === 'function' && deskOn();
  // nav: desktop sidebar item / phone bottom-bar button for the same area
  const STEPS = [
    {id: 'hi', anim: ['walkin', 'jump', 'wave'], title: 'Hi, I’m Myo!',
      text: 'I carry the torch for your recovery. Want a quick look around? It takes about a minute.', next: 'Show me around', alt: 'Maybe later'},
    {id: 'rr', view: 'overview', anim: ['wave', 'look'], nav: ['#dkSide [data-dk="rr"]', '[data-go="overview"].nimbus-item'], title: 'Neurological Recovery',
      text: 'Each morning I estimate how ready you are to train, from your sleep, strain and the sets you log. It’s an estimate from your data, not a medical reading.'},
    {id: 'mt', view: 'mind', anim: ['wave', 'look'], nav: ['#dkSide [data-dk="mt"]', '[data-go="mind"].nimbus-item'], title: 'Mental Performance',
      text: 'This is for how you feel: quick check-ins, motivation cards, exercises and a journal. What you write stays in your account.'},
    {id: 'wl', view: 'wlog', anim: ['wave', 'look'], nav: ['#dkSide [data-dk="wl"]', '[data-go="training"].nimbus-item'], title: 'Workout Log',
      text: 'Every session lives here. Log your sets or connect a Google Sheet, and I’ll use them for your lift readiness.'},
    {id: 'co', view: 'coach', anim: ['wave', 'look'], nav: ['#dkSide [data-dk="co"]', '#coachFab'], target: '#coach', title: 'AI Coach',
      text: 'Ask me why your readiness moved or what to train today. I explain using the data you’ve added, and say when I’m not sure.'},
    {id: 'bye', view: 'overview', anim: ['cheer'], title: 'You’re all set!',
      text: 'Have a look around. You can replay this tour anytime from You → Show me around.', next: 'Start exploring'},
  ];
  const AREAS = STEPS.filter(s => s.nav).length;
  let root = null, i = 0, hole = {a: null, b: null}, raf = 0, lastFocus = null;

  /* ---------- Myo from the sprite sheets ---------- */
  const sprite = () => root && root.querySelector('.ms');
  // a run of acts (walk in, jump…) one after another; a newer run cancels an older one
  async function play(names){
    const el = sprite(); if (!el) return;
    const run = play.run = {};
    MyoSprite.stop(el);
    if (reduce()) {   // still frames only: a raised hand where Classic has one, otherwise the matching face
      const last = names[names.length - 1];
      if (last === 'wave' && el.dataset.look === 'body') MyoSprite.frame(el, 'wave', 3);
      else MyoSprite.face(el, {walkin: 'front', jump: 'happy', wave: 'happy', look: 'right', cheer: 'cheer'}[last] || 'front');
      return;
    }
    for (const n of names) { if (play.run !== run || !root) return; await MyoSprite.act(el, n); }
    if (play.run === run && root) MyoSprite.idle(el, names[names.length - 1] === 'look' ? 'right' : names[names.length - 1] === 'cheer' ? 'cheer' : 'front');
  }

  /* ---------- the bar ---------- */
  function build(){
    root = document.createElement('div'); root.className = 'mt'; root.id = 'myoTour';
    root.innerHTML = `
      <svg class="mt-dim" aria-hidden="true"><defs><mask id="mtMask"><rect width="100%" height="100%" fill="#fff"/>
        <rect class="mt-h1" rx="16" fill="#000"/><rect class="mt-h2" rx="12" fill="#000"/></mask></defs>
        <rect width="100%" height="100%" mask="url(#mtMask)"/></svg>
      <div class="mt-ring mt-r1" aria-hidden="true"></div><div class="mt-ring mt-r2" aria-hidden="true"></div>
      <section class="mt-bar" role="dialog" aria-modal="true" aria-labelledby="mtTitle" aria-describedby="mtText">
        <div class="mt-top">
          <button type="button" class="mt-back" aria-label="Back"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
          <span class="mt-step" aria-live="polite"></span>
          <button type="button" class="mt-skip">Skip tour</button>
        </div>
        <div class="mt-prog" role="progressbar" aria-label="Tour progress" aria-valuemin="0" aria-valuemax="${AREAS}"><i></i></div>
        <div class="mt-talk">
          <div class="mt-myo" aria-hidden="true">${MyoSprite.html()}</div>
          <div class="mt-bubble"><h2 id="mtTitle"></h2><p id="mtText"></p></div>
        </div>
        <div class="mt-acts"><button type="button" class="mt-alt"></button><button type="button" class="mt-next"></button></div>
      </section>`;
    document.body.append(root);
    root.querySelector('.mt-next').onclick = () => go(i + 1);
    root.querySelector('.mt-back').onclick = () => go(i - 1);
    root.querySelector('.mt-alt').onclick = () => close();
    root.querySelector('.mt-skip').onclick = () => close();
    // clicks on the dimmed page do nothing, so the tour can't be lost behind a page change
    root.querySelector('.mt-dim').addEventListener('click', e => e.stopPropagation());
    root.addEventListener('keydown', onKey);
    addEventListener('resize', place); addEventListener('scroll', place, {passive: true});
  }
  function onKey(e){
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight' && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) go(i + 1);
    else if (e.key === 'ArrowLeft' && i > 0) go(i - 1);
    else if (e.key === 'Tab') {   // keep focus inside the bar
      const f = [...root.querySelectorAll('.mt-bar button:not([hidden]):not(:disabled)')]; if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  }

  /* ---------- spotlight ---------- */
  const visible = e => e && e.offsetParent !== null && e.getBoundingClientRect().height > 0;
  function content(){
    const own = STEPS[i].target && document.querySelector(STEPS[i].target);
    if (visible(own)) return own;
    const host = [$('desk'), $('board')].find(visible);
    if (!host) return null;
    return [...host.children].find(c => visible(c) && c.getBoundingClientRect().height > 60) || host;
  }
  const navEl = s => s.nav && s.nav.map(q => document.querySelector(q)).find(visible);
  function rectFor(e, pad, top){
    if (!e) return null;
    const r = e.getBoundingClientRect(), y0 = Math.max(r.top - pad, top), y1 = Math.min(r.bottom + pad, innerHeight - 12);
    if (y1 - y0 < 24) return null;
    return {x: r.left - pad, y: y0, w: r.width + pad * 2, h: y1 - y0};
  }
  function set(cls, ring, r){
    const rc = root.querySelector(cls), rg = root.querySelector(ring);
    if (!r) { rc.setAttribute('width', 0); rc.setAttribute('height', 0); rg.hidden = true; return; }
    rc.setAttribute('x', r.x); rc.setAttribute('y', r.y); rc.setAttribute('width', r.w); rc.setAttribute('height', r.h);
    Object.assign(rg.style, {left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px'}); rg.hidden = false;
  }
  // ease the holes from where they were to where they need to be
  function tween(to){
    cancelAnimationFrame(raf);
    const from = {a: hole.a, b: hole.b}; hole = to;
    if (reduce() || !from.a && !from.b) { set('.mt-h1', '.mt-r1', to.a); set('.mt-h2', '.mt-r2', to.b); return; }
    const t0 = performance.now(), D = 340, ease = t => 1 - Math.pow(1 - t, 3);
    const mix = (p, q, k) => !q ? null : !p ? q : {x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, w: p.w + (q.w - p.w) * k, h: p.h + (q.h - p.h) * k};
    const step = now => { const k = ease(Math.min(1, (now - t0) / D)); set('.mt-h1', '.mt-r1', mix(from.a, to.a, k)); set('.mt-h2', '.mt-r2', mix(from.b, to.b, k)); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    setTimeout(() => { if (hole === to) { set('.mt-h1', '.mt-r1', to.a); set('.mt-h2', '.mt-r2', to.b); } }, D + 120);   // land even if frames are throttled
  }
  function measure(){
    const s = STEPS[i], top = root.querySelector('.mt-bar').getBoundingClientRect().bottom + 12;
    if (!s.nav) return {a: null, b: null};
    const nav = navEl(s), c = content();
    // on the phone the coach button floats over the page: show it alone
    const b = rectFor(nav, 6, 0), a = rectFor(c, 8, top);
    return {a, b};
  }
  function place(){ if (root) { const m = measure(); hole = m; set('.mt-h1', '.mt-r1', m.a); set('.mt-h2', '.mt-r2', m.b); } }

  /* ---------- steps ---------- */
  function go(n){
    if (!root) return;
    if (n >= STEPS.length) return close(true);
    if (n < 0) n = 0;
    i = n; const s = STEPS[i];
    if (s.view && S.view !== s.view) setView(s.view);
    // put the highlighted section just under the bar
    const c = s.nav && content();
    if (c) { const bar = root.querySelector('.mt-bar').getBoundingClientRect().bottom; const y = c.getBoundingClientRect().top + scrollY - bar - 24; scrollTo({top: Math.max(0, y), behavior: 'instant'}); }
    const area = STEPS.slice(0, i + 1).filter(x => x.nav).length;
    const step = root.querySelector('.mt-step'); step.textContent = s.nav ? `Step ${area} of ${AREAS}` : s.id === 'hi' ? 'Welcome' : 'Done';
    const prog = root.querySelector('.mt-prog'); prog.setAttribute('aria-valuenow', String(s.id === 'bye' ? AREAS : area));
    prog.querySelector('i').style.width = (s.id === 'bye' ? 100 : area / AREAS * 100) + '%';
    root.querySelector('.mt-back').hidden = i === 0;
    root.querySelector('#mtTitle').textContent = s.title;
    root.querySelector('#mtText').textContent = s.text;
    const nx = root.querySelector('.mt-next'), alt = root.querySelector('.mt-alt');
    nx.textContent = s.next || (i === STEPS.length - 2 ? 'Finish' : 'Next'); alt.textContent = s.alt || ''; alt.hidden = !s.alt;
    root.dataset.step = s.id;
    const bub = root.querySelector('.mt-bubble'); bub.classList.remove('in'); void bub.offsetWidth; bub.classList.add('in');
    play(s.anim);
    tween(measure()); nx.focus({preventScroll: true});
  }
  function start(){
    if (root) return;
    try { if (S.view !== 'overview') setView('overview'); } catch (e) {}
    lastFocus = document.activeElement; i = 0; hole = {a: null, b: null};
    build(); document.body.classList.add('mt-open');
    void root.offsetWidth; root.classList.add('on'); go(0);
  }
  function close(done){
    try { localStorage.setItem(KEY, done ? 'done' : 'skipped'); } catch (e) {}
    if (!root) return;
    const r = root; root = null; cancelAnimationFrame(raf);
    removeEventListener('resize', place); removeEventListener('scroll', place);
    document.body.classList.remove('mt-open');
    const end = () => { const el = r.querySelector('.ms'); if (el) MyoSprite.stop(el); r.remove(); };
    if (reduce()) end(); else { r.classList.add('out'); setTimeout(end, 260); }
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({preventScroll: true});
  }

  /* ---------- first visit ---------- */
  function seen(){ try { return !!localStorage.getItem(KEY); } catch (e) { return true; } }
  function auto(){
    if (seen() || new URLSearchParams(location.search).has('no-tour')) return;
    // wait for the intro, sign-in or any open dialog to be gone
    const busy = () => document.body.classList.contains('ob-open') || document.querySelector('dialog[open]');
    let tries = 0;
    const t = setInterval(() => { if (++tries > 120 || seen()) return clearInterval(t); if (!busy()) { clearInterval(t); start(); } }, 500);
  }
  addEventListener('myo:onboarded', () => { if (!seen()) setTimeout(start, 500); });
  setTimeout(auto, 1200);
  return {start, close};
})();
window.MyoTour = {start: () => TOUR.start()};

/* ---------- You → Show me around, and Myo's look ---------- */
function tourRow(){
  const b = hx('button', 'my-btn mt-replay', 'Show me around'); b.type = 'button'; b.onclick = () => TOUR.start();
  return b;
}
const mtDkYou = dkYou;
dkYou = function(L, R){ mtDkYou(L, R); R.prepend(rxCard('mt-card', hx('div', null, hx('h3', 'rx-title', 'Tour with Myo'), hx('p', 'rx-sub', 'Pick Myo’s look, then let him walk you through the four areas again')), MyoSprite.picker(), tourRow())); };
{ const after = $('youTheme') || $('youDemo'); if (after && !$('youTour')) {
  const row = hx('div', 'glass dense you-row mt-row', hx('span', 'you-text', hx('b', null, 'Tour with Myo'), hx('span', null, 'Walk through the four areas again')), tourRow()); row.id = 'youTour';
  const pick = hx('div', 'glass dense you-row mt-row mt-looks', hx('span', 'you-text', hx('b', null, 'Myo’s look'), hx('span', null, 'Choose how Myo appears')), MyoSprite.picker()); pick.id = 'youLook';
  after.after(row); row.after(pick); } }
