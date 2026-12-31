/* Myo motivation cards: a horizontal row by default. Shuffle fans the cards and reorders them.
   Plain JS and CSS, no libraries. The fan follows the Card Fan Carousel layout (seven slots, rotation, scale and
   offsets in rem), rebuilt with CSS transforms, a spring curve and the Web Animations API.
   app.html owns the card data and calls window.MyoDeck.mount() from mcDeck(). Everything here respects
   prefers-reduced-motion: layouts switch with a short crossfade and the flip becomes a cross-fade. */
(function () {
  'use strict';
  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const still = () => !!(mq && mq.matches);
  const coarse = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  // Seven slots, left to right. x and y in rem, before the width and height multipliers.
  const FAN = [
    { rot: -21, scale: 0.7756, x: -30, y: 7.3 },
    { rot: -14, scale: 0.8498, x: -22, y: 4.0 },
    { rot: -7, scale: 0.9346, x: -11, y: 1.3 },
    { rot: 0, scale: 1, x: 0, y: 0 },
    { rot: 7, scale: 0.9346, x: 11, y: 1.3 },
    { rot: 14, scale: 0.8498, x: 22, y: 4.0 },
    { rot: 21, scale: 0.7756, x: 30, y: 7.3 }
  ];
  const HALF = 3;
  const LONG_PRESS = 600;
  const TOP = 48;   // room above the centre card for the hover lift
  const MORPH_MS = 360;
  const MORPH_STAGGER = 32;
  const MORPH_EASE = 'cubic-bezier(.16, 1, .3, 1)';
  const ROW_GAP = 12;
  const ROW_INSET = 16;
  const ROW_PEEK = 56;

  // Width multiplier from the source component, read off the deck's own width so the fan fits a column on desktop.
  function widthMult(w) { return w < 480 ? 0.28 : w < 640 ? 0.38 : w < 768 ? 0.5 : w < 1024 ? 0.75 : 1; }
  // When the window is short, y offsets shrink to fit a 70vh budget.
  function heightMult(w) {
    const ideal = (w < 480 ? 22 : w < 640 ? 26 : w < 768 ? 28 : w < 1024 ? 34 : 38) * 16;
    const avail = window.innerHeight * 0.7;
    return avail >= ideal ? 1 : avail / ideal;
  }

  // A damped spring sampled into a CSS linear() curve, so transitions overshoot and settle like the elastic ease.
  function springCurve(zeta, omega, steps) {
    const pts = [];
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const v = 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + (zeta * omega / wd) * Math.sin(wd * t));
      pts.push((i === steps ? 1 : v).toFixed(4));
    }
    return 'linear(' + pts.join(', ') + ')';
  }
  try {
    if (window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)')) {
      document.documentElement.style.setProperty('--mdeck-spring', springCurve(0.42, 13, 44));
      document.documentElement.style.setProperty('--mdeck-spring-soft', springCurve(0.62, 12, 36));
    }
  } catch (e) {}

  const ICON = {
    left: '<path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    right: '<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    shuffle: '<path d="M4 7h3.5c1.6 0 2.6.7 3.5 2l2 3c.9 1.3 1.9 2 3.5 2H20M17 11.5 20 14l-3 2.5M4 17h3.5c1.3 0 2.1-.4 2.9-1.3M13.6 8.3c.8-.9 1.6-1.3 2.9-1.3H20M17 4.5 20 7l-3 2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  function h(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function icon(name) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICON[name]; return s; }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // Survives re-renders: entrance, shuffled order, layout, and a card to keep flipped.
  const mem = { sig: null, order: {}, keepFlip: null, focusAct: null, layout: 'fan' };
  let active = null;   // the deck on screen, for shake

  // ---------- shake to shuffle ----------
  let motionOn = false, peaks = [], lastShake = 0;
  function onMotion(e) {
    const a = e.acceleration && e.acceleration.x != null ? e.acceleration : null;
    const g = e.accelerationIncludingGravity;
    let m;
    if (a) m = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
    else if (g) m = Math.abs(Math.hypot(g.x || 0, g.y || 0, g.z || 0) - 9.81);
    else return;
    const now = performance.now();
    if (m < 14) return;
    peaks = peaks.filter((t) => now - t < 800);
    peaks.push(now);
    if (peaks.length >= 3 && now - lastShake > 1500) {
      lastShake = now; peaks = [];
      if (active && active.root.isConnected) active.shuffle('shake');
    }
  }
  function startMotion() { if (motionOn) return; motionOn = true; window.addEventListener('devicemotion', onMotion); }
  // iOS asks once, and only from a tap. Other phones need no prompt.
  function askMotion() {
    const DM = window.DeviceMotionEvent;
    if (!DM || motionOn) return;
    if (typeof DM.requestPermission === 'function') {
      DM.requestPermission().then((s) => { if (s === 'granted') startMotion(); }).catch(() => {});
    } else startMotion();
  }
  function needsMotionPrompt() { const DM = window.DeviceMotionEvent; return !!(DM && typeof DM.requestPermission === 'function'); }

  /**
   * opts.list     cards in their filter order: {id, cat, say, concept, apply, ex}
   * opts.cats     [[key, label]]
   * opts.state    shared state: i (centre), fav, done
   * opts.today    yyyy-mm-dd
   * opts.save, opts.toggle(arr, id), opts.rerender()
   * opts.art(id)  image url for a card
   * opts.key      filter key, so each filter keeps its own shuffled order
   */
  // Visible deck copy, kept short: a title for the front, one line and one reason for the back.
// Screen readers still get the full statement, reasoning and exercise from the card data.
const COPY = {"c1":{"title":"Trust your record","line":"Confidence is a record, not a mood.","why":"Belief grows from proof you have done hard things before."},
  "c2":{"title":"Rehearse the rep","line":"Picture the rep you want.","why":"Mental rehearsal makes the real attempt feel familiar."},
  "d1":{"title":"Decide once","line":"Decide once, not every morning.","why":"An if-then plan removes the daily negotiation."},
  "d2":{"title":"Boring sets win","line":"Boring sets build big totals.","why":"Control the process today, and the outcome follows."},
  "f1":{"title":"One cue","line":"One cue per rep.","why":"Under heavy load, one simple cue beats a checklist."},
  "f2":{"title":"Next set only","line":"Leave the last set on the platform.","why":"Replaying a miss keeps your attention in the past."},
  "r1":{"title":"Misses are data","line":"A missed lift is data, not a verdict.","why":"Specific, temporary explanations keep you coming back."},
  "r2":{"title":"Bad days count","line":"Bad days still count.","why":"A lighter session keeps the habit alive."},
  "m1":{"title":"Nerves mean ready","line":"Nerves are your body getting ready.","why":"Calling it excitement helps more than trying to calm down."},
  "m2":{"title":"Same routine","line":"Same routine, every attempt.","why":"A fixed routine keeps attention on what you control."},
  "x1":{"title":"Name the worst case","line":"The worst case is usually a missed rep.","why":"Naming the realistic worst case shrinks the fear."},
  "x2":{"title":"Small steps up","line":"Approach the weight in small steps.","why":"Fear of a number fades with contact just below it."},
  "s1":{"title":"Just show up","line":"Show up, then decide how hard.","why":"Turning up builds the habit, and intensity can flex."},
  "s2":{"title":"Track the streak","line":"Track the streak you control.","why":"Logging what you did keeps the habit going."},
  "b1":{"title":"Coach yourself","line":"Talk to yourself like a good coach.","why":"Short, specific instructions beat vague encouragement."},
  "b2":{"title":"You have done harder","line":"You have already done harder things.","why":"Linking to past challenges raises belief in this one."}};
const copyOf = (card) => COPY[card.id] || { title: card.say, line: card.say, why: card.apply };

function mount(opts) {
    const list0 = opts.list.slice();
    const sig = String(opts.key || 'all') + ':' + list0.length;
    const byId = new Map(list0.map((c) => [c.id, c]));
    // keep the shuffled order for this filter, dropping cards that left and adding new ones at the end
    let order = (mem.order[sig] || []).filter((id) => byId.has(id));
    list0.forEach((c) => { if (!order.includes(c.id)) order.push(c.id); });
    mem.order[sig] = order;
    const n = order.length;
    const st = opts.state;
    let c = Math.min(Math.max(0, st.i | 0), n - 1);
    const firstTime = mem.sig !== sig;
    mem.sig = sig;
    const catName = (k) => ((opts.cats.find((x) => x[0] === k) || [, ''])[1]);
    let layout = mem.layout === 'fan' ? 'fan' : 'row';

    const root = h('section', 'mdeck');
    root.setAttribute('aria-label', 'Motivation card deck');
    const stage = h('div', 'mdeck-stage');
    stage.tabIndex = 0;
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-roledescription', 'carousel');
    stage.setAttribute('aria-label', 'Motivation cards. Left and right arrows move between cards, Enter flips the card.');
    const live = h('p', 'mdeck-live');
    live.setAttribute('aria-live', 'polite');
    const fan = h('div', 'mdeck-fan');
    stage.append(fan);

    // ---------- cards ----------
    const els = new Map();
    function buildCard(card) {
      const done = (st.done && st.done[card.id]) || [];
      const doneToday = done.includes(opts.today);
      const saved = (st.fav || []).includes(card.id);
      const el = h('article', 'mdeck-card');
      el.dataset.id = card.id;
      el.setAttribute('role', 'group');
      el.setAttribute('aria-roledescription', 'card');
      const rf = h('div', 'mdeck-rf');
      const inner = h('div', 'mdeck-inner');
      const front = h('div', 'mdeck-face mdeck-front');
      const art = h('div', 'mdeck-art');
      const img = h('img');
      img.alt = ''; img.decoding = 'async'; img.width = 600; img.height = 750; img.draggable = false;
      img.src = opts.art(card.id);
      art.append(img);
      const txt = h('div', 'mdeck-txt', null);
      txt.append(h('h3', 'mdeck-say', copyOf(card).title));
      front.append(art, txt);

      const back = h('div', 'mdeck-face mdeck-back');
      const tog = (act, label, on, fn) => {
        const b = h('button', 'mdeck-btn', label);
        b.type = 'button'; b.dataset.act = act; b.setAttribute('aria-pressed', String(on));
        b.addEventListener('click', (e) => { e.stopPropagation(); fn(); mem.keepFlip = card.id; mem.focusAct = act; opts.rerender(); });
        return b;
      };
      const acts = h('div', 'mdeck-acts');
      acts.append(
        tog('save', saved ? 'Saved' : 'Save', saved, () => opts.toggle(st.fav, card.id)),
        tog('done', doneToday ? 'Done today' : 'Mark done', doneToday, () => {
          st.done[card.id] = doneToday ? done.filter((x) => x !== opts.today) : done.concat(opts.today).slice(-60);
          opts.save();
        }));
      const cp = copyOf(card);
      back.append(h('p', 'mdeck-line', cp.line), h('p', 'mdeck-why', cp.why), acts);
      inner.append(front, back);
      rf.append(inner);
      el.append(rf);
      el._rf = rf; el._front = front; el._back = back;
      return el;
    }
    order.forEach((id) => { const el = buildCard(byId.get(id)); els.set(id, el); fan.append(el); });

    // ---------- controls ----------
    const modes = h('div', 'mdeck-modes');
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', 'Card layout');
    const rowBtn = h('button', null, 'Row'); rowBtn.type = 'button';
    const fanBtn = h('button', null, 'Fan'); fanBtn.type = 'button';
    modes.append(rowBtn, fanBtn);
    const ctl = h('div', 'mdeck-ctl');
    const prev = h('button', 'mdeck-arrow'); prev.type = 'button'; prev.setAttribute('aria-label', 'Previous card'); prev.append(icon('left'));
    const next = h('button', 'mdeck-arrow'); next.type = 'button'; next.setAttribute('aria-label', 'Next card'); next.append(icon('right'));
    const pos = h('div', 'mdeck-pos');
    const num = h('p', 'mdeck-n');
    const track = h('span', 'mdeck-track'); const fill = h('span', 'mdeck-fill'); track.append(fill);
    track.setAttribute('aria-hidden', 'true');
    pos.append(num, track);
    ctl.append(prev, pos, next);
    const foot = h('div', 'mdeck-foot');
    const hint = h('p', 'mdeck-hint');
    const shufBtn = h('button', 'mdeck-shuffle'); shufBtn.type = 'button'; shufBtn.append(icon('shuffle'), document.createTextNode('Shuffle'));
    foot.append(hint, shufBtn);
    root.append(modes, stage, ctl, foot, live);

    // ---------- layout ----------
    let flipped = null, hoverD = null, pressD = null, dragX = 0, gather = false, busy = false, staggerOn = false;
    let m = 0.28, hm = 1, cw = 240, chh = 340, fanFit = 1, stageW = 360, fanTop = TOP;
    const wrap = (i) => { let d = ((i - c) % n + n) % n; if (d > n / 2) d -= n; return d; };
    function syncChrome() {
      root.classList.toggle('is-row', layout === 'row');
      root.classList.toggle('is-fan', layout === 'fan');
      rowBtn.setAttribute('aria-pressed', String(layout === 'row'));
      fanBtn.setAttribute('aria-pressed', String(layout === 'fan'));
      hint.textContent = layout === 'row'
        ? 'Swipe for the next card. Tap to flip.'
        : (coarse() ? 'Tap to flip. Shuffle again to reorder.' : 'Click to flip. Shuffle again to reorder.');
      mem.layout = layout;
    }
    function measure() {
      const w = stage.clientWidth || root.clientWidth || 360;
      stageW = w;
      m = widthMult(w); hm = heightMult(window.innerWidth);
      // One card fills most of the row, with a consistent gap and a peek of the next card.
      cw = Math.round(Math.max(220, w - ROW_INSET - ROW_GAP - ROW_PEEK));
      // Full card, tall enough to read, short enough that Shuffle stays above the tab bar.
      const room = Math.max(260, window.innerHeight - 520);
      chh = Math.round(Math.min(cw * 1.28, room));
      // Keep the focused card readable on short phones and wide screens.
      if (layout === 'fan') {
        cw = Math.round(Math.min(296, w * .64));
        chh = Math.round(cw * 1.42);
      }
      const liveFan = cw;
      fanFit = Math.min(1, liveFan / cw);
      root.style.setProperty('--cw', cw + 'px');
      root.style.setProperty('--ch', chh + 'px');
      const rowH = chh + 16;
      const visH = chh * fanFit, visW = cw * fanFit;
      // Scale is around the card centre, so the box starts above the stage and the visible card sits near the top.
      fanTop = Math.round(10 - (chh - visH) / 2);
      root.style.setProperty('--fan-top', fanTop + 'px');
      const sc = n >= 7 ? FAN[0].scale : slot(-Math.floor(n / 2)).scale, rad = 21 * Math.PI / 180;
      const lowest = visH / 2 + 7.3 * 16 * hm * fanFit + (visH * sc / 2) * Math.cos(rad) + (visW * sc / 2) * Math.sin(rad);
      const fanH = Math.ceil(10 + Math.max(visH + 16, lowest) + 24);
      const morphing = root.classList.contains('is-morph');
      root.style.setProperty('--stage-h', (morphing ? Math.max(rowH, fanH) : layout === 'row' ? rowH : fanH) + 'px');
    }
    function slot(d) {
      // slots that exist for this many cards; fewer than seven spread the same arc evenly
      if (n >= 7) return FAN[d + HALF];
      const span = Math.floor(n / 2) || 1;
      const k = d / span;
      const a = Math.abs(k);
      return { rot: k * 21 * (span / HALF), scale: 1 - 0.2244 * a * a * (span / HALF), x: k * 30 * (span / HALF), y: a * a * 7.3 * (span / HALF) };
    }
    function fanPose(d, i, vis) {
      let x, y, rot, s, z, op = 1;
      if (gather) {
        x = 0; y = 0.2 * Math.abs(d); rot = ((i * 37) % 9) - 4; s = 0.92 * fanFit; z = 10 - Math.abs(d); if (!vis) op = 0;
      } else if (vis) {
        const f = slot(d);
        x = f.x * m * fanFit; y = f.y * hm * fanFit; rot = f.rot; s = f.scale * fanFit; z = 10 - Math.abs(d);
        const hd = pressD != null ? pressD : hoverD;
        if (hd != null) {
          if (d === hd) { y -= pressD != null ? 1 : 2.5; s *= pressD != null ? 1.04 : 1.08; z = 20; }
          else { const dist = Math.abs(d - hd); const sg = Math.sign(d - hd); x += sg * (2.4 / dist) * Math.max(m, 0.4) * fanFit; rot += sg * 3 / (dist + 1); }
        }
      } else {
        const sg = d < 0 ? -1 : 1;
        x = sg * 38 * m * fanFit + sg * 4; y = 9 * hm * fanFit; rot = sg * 30; s = 0.7 * fanFit; z = 0; op = 0;
      }
      const dx = dragX ? dragX / 16 : 0;
      return {
        transform: 'translate(' + (x + dx).toFixed(3) + 'rem,' + y.toFixed(3) + 'rem) rotate(' + (rot + (dragX ? dragX * 0.02 : 0)).toFixed(2) + 'deg) scale(' + s.toFixed(4) + ')',
        z, op, vis
      };
    }
    function paintCard(el, id, i, centre, vis) {
      const card = byId.get(id);
      const isF = flipped === id && (layout === 'row' ? true : centre);
      el.classList.toggle('is-centre', centre);
      el.classList.toggle('is-off', layout === 'fan' && !vis);
      el.classList.toggle('is-flipped', isF);
      el.setAttribute('aria-hidden', String(layout === 'fan' && !centre));
      el.setAttribute('aria-label', (i + 1) + ' of ' + n + '. ' + catName(card.cat) + ': ' + card.say);
      el._front.setAttribute('aria-hidden', String(isF));
      el._back.setAttribute('aria-hidden', String(!isF));
      el._back.querySelectorAll('button').forEach((b) => { b.tabIndex = isF ? 0 : -1; });
    }
    function placeRow() {
      order.forEach((id, i) => {
        const el = els.get(id);
        el.style.transform = '';
        el.style.zIndex = '';
        el.style.opacity = '';
        el.style.transitionDelay = '0ms';
        paintCard(el, id, i, i === c, true);
      });
      num.textContent = (c + 1) + ' of ' + n;
      fill.style.width = ((c + 1) / n * 100).toFixed(2) + '%';
      st.i = c;
    }
    function place(stagger) {
      if (layout === 'row' && !root.classList.contains('is-morph')) { placeRow(); return; }
      order.forEach((id, i) => {
        const el = els.get(id);
        const d = wrap(i);
        const vis = Math.abs(d) <= HALF && (n >= 7 || Math.abs(d) <= Math.floor(n / 2));
        const pose = fanPose(d, i, vis);
        el.style.transform = pose.transform;
        el.style.zIndex = String(pose.z);
        el.style.opacity = String(pose.op);
        el.style.transitionDelay = stagger ? Math.round((Math.abs(d) + (vis ? 0 : 1)) * 60) + 'ms' : '0ms';
        paintCard(el, id, i, d === 0, vis);
      });
      num.textContent = (c + 1) + ' of ' + n;
      fill.style.width = ((c + 1) / n * 100).toFixed(2) + '%';
      st.i = c;
      if (staggerOn && !stagger) staggerOn = false;
    }
    function say(text) { live.textContent = ''; requestAnimationFrame(() => { live.textContent = text; }); }
    function current() { return byId.get(order[c]); }
    function scrollToCard(i, smooth) {
      const el = els.get(order[i]);
      if (!el || layout !== 'row') return;
      const left = el.offsetLeft - ROW_INSET;
      stage.scrollTo({ left: Math.max(0, left), behavior: smooth && !still() ? 'smooth' : 'auto' });
    }
    function nearestIndex() {
      const x = stage.scrollLeft + ROW_INSET;
      let best = 0, dist = Infinity;
      order.forEach((id, i) => {
        const d = Math.abs(els.get(id).offsetLeft - x);
        if (d < dist) { dist = d; best = i; }
      });
      return best;
    }
    function clearInline(el) {
      el.style.position = '';
      el.style.left = '';
      el.style.top = '';
      el.style.margin = '';
      el.style.width = '';
      el.style.height = '';
      el.style.transform = '';
      el.style.zIndex = '';
      el.style.opacity = '';
      el.style.transitionDelay = '';
    }
    function stageBox() { return stage.getBoundingClientRect(); }
    function localRect(el) {
      const r = el.getBoundingClientRect();
      const s = stageBox();
      return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
    }
    function rowTransform(i, scrollLeft) {
      const x = ROW_INSET + i * (cw + ROW_GAP) - scrollLeft;
      const y = 8;
      return 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) rotate(0deg) scale(1)';
    }
    function fanTransformFor(id) {
      const i = order.indexOf(id);
      const d = wrap(i);
      const vis = Math.abs(d) <= HALF && (n >= 7 || Math.abs(d) <= Math.floor(n / 2));
      const pose = fanPose(d, i, vis);
      // Fan cards are centred in the stage, then offset. Morph cards are pinned to the stage origin.
      const x = stageW / 2 - cw / 2;
      const y = fanTop;
      return {
        transform: 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) ' + pose.transform,
        z: pose.z,
        op: pose.op
      };
    }

    async function morphTo(next, nextOrder) {
      if (busy || n < 1) return;
      if (next === layout && !nextOrder) return;
      busy = true; flipped = null; hoverD = null; pressD = null; dragX = 0;
      const fromRow = layout === 'row';
      const scrollLeft = fromRow ? stage.scrollLeft : Math.max(0, c * (cw + ROW_GAP));

      if (still()) {
        stage.style.opacity = '0';
        await wait(80);
        if (nextOrder) applyOrder(nextOrder);
        layout = next; syncChrome(); measure();
        root.classList.add('no-anim');
        if (layout === 'row') { placeRow(); scrollToCard(c, false); }
        else place(false);
        void stage.offsetWidth;
        root.classList.remove('no-anim');
        stage.style.opacity = '1';
        busy = false;
        say(layout === 'row' ? 'Cards in a row.' : 'Cards fanned.');
        return;
      }

      const starts = new Map();
      order.forEach((id) => starts.set(id, localRect(els.get(id))));
      if (nextOrder) applyOrder(nextOrder);

      root.classList.add('is-morph', 'no-anim');
      stage.scrollLeft = 0;
      order.forEach((id, i) => {
        const el = els.get(id);
        const r = starts.get(id);
        el.style.position = 'absolute';
        el.style.left = '0px';
        el.style.top = '0px';
        el.style.margin = '0px';
        el.style.width = cw + 'px';
        el.style.height = chh + 'px';
        el.style.transformOrigin = '50% 50%';
        el.style.transform = 'translate(' + r.x.toFixed(2) + 'px,' + r.y.toFixed(2) + 'px) rotate(0deg) scale(1)';
        el.style.opacity = '1';
        el.style.zIndex = String(20 - Math.abs(i - c));
      });

      layout = next;
      syncChrome();
      measure();
      void stage.offsetWidth;
      root.classList.remove('no-anim');
      // Recompute fan targets after the stage has the morph height.
      measure();

      const jobs = order.map((id, i) => {
        const el = els.get(id);
        const delay = Math.min(Math.abs(i - c), 6) * MORPH_STAGGER;
        let target, z, op = 1;
        if (next === 'fan') {
          const pose = fanTransformFor(id);
          target = pose.transform; z = pose.z; op = pose.op;
        } else {
          target = rowTransform(i, scrollLeft); z = 10 - Math.abs(i - c);
        }
        el.style.zIndex = String(z);
        const anim = el.animate(
          [{ transform: el.style.transform, opacity: el.style.opacity || '1' }, { transform: target, opacity: String(op) }],
          { duration: MORPH_MS, delay, easing: MORPH_EASE, fill: 'forwards' }
        );
        return anim.finished.catch(() => {});
      });
      await Promise.all(jobs);

      root.classList.add('no-anim');
      root.classList.remove('is-morph');
      measure();
      order.forEach((id) => {
        const el = els.get(id);
        el.getAnimations().forEach((a) => a.cancel());
        clearInline(el);
      });
      if (layout === 'row') {
        placeRow();
        stage.scrollLeft = scrollLeft;
        scrollToCard(c, false);
      } else {
        place(false);
      }
      void stage.offsetWidth;
      root.classList.remove('no-anim');
      busy = false;
      say(layout === 'row' ? 'Cards in a row. ' + current().say : 'Cards fanned. ' + current().say);
    }

    // ---------- actions ----------
    function go(k) {
      if (busy || !k) return;
      flipped = null; hoverD = null; pressD = null;
      c = ((c + k) % n + n) % n;
      if (layout === 'row') { placeRow(); scrollToCard(c, true); }
      else place(false);
      const cur = current();
      say((c + 1) + ' of ' + n + '. ' + cur.say);
    }
    function flip(id) {
      if (busy) return;
      const target = id || order[c];
      const i = order.indexOf(target);
      if (i < 0) return;
      if (layout === 'fan' && i !== c) { go(wrap(i)); return; }
      c = i;
      flipped = flipped === target ? null : target;
      pressD = null;
      if (layout === 'row') placeRow(); else place(false);
      const cur = current();
      say(flipped ? 'Back of the card. ' + cur.say + ' Why it matters: ' + cur.apply + ' Try this: ' + cur.ex + ((st.done[cur.id] || []).length ? ' Done ' + st.done[cur.id].length + ' times.' : '') : 'Front of the card. ' + copyOf(cur).title + '. ' + cur.say);
    }
    function shuffleOrder() {
      const a = order.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      if (a.length > 1 && a[0] === order[c]) { const j = 1 + Math.floor(Math.random() * (a.length - 1)); [a[0], a[j]] = [a[j], a[0]]; }
      return a;
    }
    function applyOrder(next) {
      order = next;
      mem.order[sig] = order;
      c = 0;
      order.forEach((id) => fan.append(els.get(id)));
    }
    async function shuffleFan() {
      stage.classList.add('is-shuffling');
      if (!still()) {
        gather = true; place(false);
        await wait(340);
        const vis = order.map((id, i) => [els.get(id), wrap(i)]).filter(([, d]) => Math.abs(d) <= HALF).sort((a, b) => a[1] - b[1]).map(([el]) => el);
        await Promise.all(vis.map((el, k) => {
          if (!el._rf.animate) return null;
          const side = k % 2 ? 1 : -1;
          const an = el._rf.animate([
            { transform: 'translate(0,0) rotate(0deg)' },
            { transform: 'translate(' + (side * 52) + 'px,-6px) rotate(' + (side * 7) + 'deg)', offset: 0.4 },
            { transform: 'translate(' + (side * -8) + 'px,0) rotate(' + (side * -1.5) + 'deg)', offset: 0.75 },
            { transform: 'translate(0,0) rotate(0deg)' }
          ], { duration: 460, delay: k * 50, easing: 'cubic-bezier(.4,0,.2,1)' });
          return an.finished.catch(() => {});
        }));
      }
      applyOrder(shuffleOrder());
      gather = false;
      place(!still());
      await wait(still() ? 0 : 520);
      order.forEach((id) => { els.get(id).style.transitionDelay = '0ms'; });
      stage.classList.remove('is-shuffling');
    }
    async function shuffle(src) {
      if (busy || n < 2) return;
      flipped = null; hoverD = null; pressD = null; dragX = 0;
      if (navigator.vibrate && src !== 'button') { try { navigator.vibrate(src === 'shake' ? [12, 40, 12] : 14); } catch (e) {} }
      if (layout === 'row') {
        await morphTo('fan', shuffleOrder());
        say('Shuffled. 1 of ' + n + '. ' + current().say);
        return;
      }
      busy = true;
      await shuffleFan();
      busy = false;
      say('Shuffled. 1 of ' + n + '. ' + current().say);
    }

    // ---------- pointer: hover, press, drag, tap, long-press ----------
    let p = null;
    const dOf = (el) => (el ? wrap(order.indexOf(el.dataset.id)) : null);
    stage.addEventListener('pointermove', (e) => {
      if (layout === 'row') return;
      if (p && e.pointerId === p.id) {
        const dx = e.clientX - p.x0;
        if (!p.drag && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - p.y0)) {
          p.drag = true; clearTimeout(p.timer); pressD = null;
          try { stage.setPointerCapture(e.pointerId); } catch (err) {}
          stage.classList.add('is-dragging');
        }
        if (!p.drag && Math.hypot(dx, e.clientY - p.y0) > 10) clearTimeout(p.timer);
        if (p.drag) { dragX = dx * 0.55; place(false); }
        return;
      }
      if (e.pointerType !== 'mouse' || busy) return;
      const el = e.target.closest('.mdeck-card');
      const d = el && !el.classList.contains('is-off') ? dOf(el) : null;
      if (d !== hoverD) { hoverD = d; place(false); }
    });
    stage.addEventListener('pointerleave', () => { if (!p && hoverD != null) { hoverD = null; if (layout === 'fan') place(false); } });
    stage.addEventListener('pointerdown', (e) => {
      if (busy || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target.closest('button')) return;
      const el = e.target.closest('.mdeck-card');
      p = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), drag: false, long: false, el, scroll: stage.scrollLeft };
      if (layout === 'fan' && el && el.classList.contains('is-centre') && !el.classList.contains('is-flipped')) { pressD = 0; place(false); }
      p.timer = setTimeout(() => {
        if (!p || p.drag) return;
        p.long = true; pressD = null;
        shuffle('press');
      }, LONG_PRESS);
    });
    function endPointer(e, cancel) {
      if (!p || e.pointerId !== p.id) return;
      clearTimeout(p.timer);
      const q = p; p = null;
      stage.classList.remove('is-dragging');
      if (layout === 'row') {
        pressD = null;
        if (cancel || q.long) return;
        const moved = Math.hypot(e.clientX - q.x0, e.clientY - q.y0) > 10 || Math.abs(stage.scrollLeft - q.scroll) > 8;
        if (moved) {
          const i = nearestIndex();
          if (i !== c) { flipped = null; c = i; placeRow(); }
          return;
        }
        if (q.el) flip(q.el.dataset.id);
        return;
      }
      if (q.drag) {
        const dx = e.clientX - q.x0;
        const v = Math.abs(dx) / Math.max(1, performance.now() - q.t0);
        dragX = 0;
        if (!cancel && (Math.abs(dx) > 50 || v > 0.6)) go(dx < 0 ? 1 : -1); else place(false);
        return;
      }
      pressD = null;
      if (cancel || q.long) { if (!busy) place(false); return; }
      const el = q.el;
      if (!el) { place(false); return; }
      if (el.classList.contains('is-centre')) flip(el.dataset.id);
      else { const d = dOf(el); if (d) go(d); else place(false); }
    }
    stage.addEventListener('pointerup', (e) => endPointer(e, false));
    stage.addEventListener('pointercancel', (e) => endPointer(e, true));
    stage.addEventListener('contextmenu', (e) => { if (e.target.closest('.mdeck-card')) e.preventDefault(); });
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if ((e.key === 'Enter' || e.key === ' ') && e.target === stage) { e.preventDefault(); flip(); }
    });
    let scrollTick = 0;
    stage.addEventListener('scroll', () => {
      if (layout !== 'row' || busy || root.classList.contains('is-morph')) return;
      cancelAnimationFrame(scrollTick);
      scrollTick = requestAnimationFrame(() => {
        const i = nearestIndex();
        if (i === c) return;
        flipped = null; c = i; placeRow();
      });
    }, { passive: true });
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    shufBtn.addEventListener('click', () => { askMotion(); shuffle('button'); });
    rowBtn.addEventListener('click', () => { if (layout !== 'row') morphTo('row'); });
    fanBtn.addEventListener('click', () => { if (layout !== 'fan') morphTo('fan'); });

    // ---------- first paint ----------
    if (mem.keepFlip && order.includes(mem.keepFlip)) {
      flipped = mem.keepFlip;
      c = order.indexOf(mem.keepFlip);
    }
    const focusAct = mem.focusAct;
    mem.keepFlip = null; mem.focusAct = null;
    syncChrome();
    root.classList.add('no-anim');
    requestAnimationFrame(() => {
      if (!root.isConnected) return;
      measure();
      if (layout === 'row') {
        placeRow();
        scrollToCard(c, false);
        void stage.offsetWidth;
        requestAnimationFrame(() => root.classList.remove('no-anim'));
      } else if (firstTime && !still()) {
        order.forEach((id) => { const el = els.get(id); el.style.transform = 'translate(0rem,6rem) rotate(0deg) scale(0.5)'; el.style.opacity = '0'; });
        void stage.offsetWidth;
        root.classList.remove('no-anim');
        root.classList.add('is-entering');
        order.forEach((id, i) => { const el = els.get(id); const d = wrap(i); el.style.transitionDelay = ((Math.abs(d) <= HALF ? d + HALF : 7) * 60) + 'ms'; });
        requestAnimationFrame(() => {
          place(false);
          order.forEach((id, i) => { const d = wrap(i); els.get(id).style.transitionDelay = ((Math.abs(d) <= HALF ? d + HALF : 7) * 60) + 'ms'; });
          setTimeout(() => { root.classList.remove('is-entering'); order.forEach((id) => { els.get(id).style.transitionDelay = '0ms'; }); }, 1500);
        });
      } else {
        place(false);
        void stage.offsetWidth;
        requestAnimationFrame(() => root.classList.remove('no-anim'));
      }
      if (focusAct) { const b = els.get(order[c])._back.querySelector('[data-act="' + focusAct + '"]'); if (b) b.focus({ preventScroll: true }); }
    });
    let rz = 0;
    const onResize = () => { if (!root.isConnected) { window.removeEventListener('resize', onResize); return; } cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { measure(); if (layout === 'row') { placeRow(); scrollToCard(c, false); } else place(false); }); };
    window.addEventListener('resize', onResize);
    // Android and desktop need no prompt, so shake works straight away on a phone.
    if (coarse() && !needsMotionPrompt()) startMotion();

    const api = { root, go, flip, shuffle, morphTo, get index() { return c; }, get order() { return order.slice(); }, get flipped() { return flipped; }, get layout() { return layout; } };
    root._deck = api;
    active = api;
    return root;
  }

  window.MyoDeck = { mount, version: 2 };
})();
