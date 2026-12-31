// ---------- CNS explorer: the home page's anatomical viewer (desktop left column, phone Recovery tab) ----------
// The picture is a still render of the Z-Anatomy atlas (assets/cns/, built by scripts/build-cns-art.py) and the
// clickable regions are SVG outlines traced from an ID render of the same camera (src/cnsx-shapes.js), so a hover or a
// tap lands on the structure under the pointer. Zoom and pan are one CSS transform on a "world" layer; the labels,
// tooltip and controls sit outside it so they stay crisp and readable at any zoom.
// Where WebGL works, src/cns3d.js replaces the still with a real 3D model you can turn round (it loads after the page,
// and the still stays as the fallback); this file keeps the layout, the region text and Myo's numbers for both.
// What the numbers are matters here too: only regions Myo has a reading for show one, each labelled as an estimate
// with what it is made from. Nothing here says a region is "fatigued": no wearable measures a lobe.
const CNSX = {el: null, k: 1, x: 0, y: 0, fit: 1, min: 0.6, sel: null, hover: null, ptrs: new Map(), drag: null, raf: 0, ready: false, tipAt: null};
const CNSX_MAX = 3.5, CNSX_BRAIN = 0.62;   // 100% frames the brain (the top 62% of the picture); zoom out to see the cord
const CNSX_GROUPS = [['Cerebral cortex', ['prefrontal', 'motor', 'sensory', 'parietal', 'temporal', 'occipital']], ['Cerebellum', ['cerebellum']], ['Brainstem', ['brainstem']], ['Spinal cord', ['cord']]];
const CNSX_TAGGED = ['prefrontal', 'motor', 'cerebellum', 'brainstem', 'cord'];   // labelled at the base zoom; the rest join when zoomed in
const CNSX_REG = {
  prefrontal: {name: 'Prefrontal cortex', short: 'Prefrontal', group: 'Cerebral cortex / frontal lobe',
    role: 'Planning, decisions and holding attention on a task: the executive side of training, like pacing a set or sticking to a plan.',
    note: 'Outlined as the frontal gyri ahead of the motor strip, which also takes in premotor areas.', data: 'focus',
    loc: "Front of the frontal lobe, behind the forehead", train: "Pacing an effort, sticking to a plan and staying focused late in a session lean on these networks. Short sleep tends to show up first as slower decisions and weaker focus.",
    more: "The prefrontal cortex connects with most of the brain and holds goals and rules in mind while you act. It is sensitive to sleep loss: studies of sleep deprivation consistently find poorer attention and judgement."},
  motor: {name: 'Motor cortex', short: 'Motor', group: 'Cerebral cortex / precentral gyrus',
    role: 'Plans and sends the commands for voluntary movement. Each side drives the opposite side of the body.', data: 'motor',
    loc: "Precentral gyrus: a strip over the top of the brain, just ahead of the central groove", train: "Every rep starts here. Practising a lift or a skill reshapes how this area drives your muscles, and part of that refining is thought to happen during sleep.",
    more: "The body is laid out along the strip as a map, with large areas for the hands and face. In long or very hard efforts some fatigue is central: the drive from the brain and cord can drop, not only the muscle."},
  sensory: {name: 'Somatosensory cortex', short: 'Sensory', group: 'Cerebral cortex / postcentral gyrus',
    role: 'Processes touch, pressure, temperature and the sense of where your limbs are (proprioception).',
    loc: "Postcentral gyrus, just behind the central groove", train: "Feeling the bar path, your foot placement and where your limbs are without looking (proprioception) relies on this input, working with the motor strip beside it.",
    more: "Like the motor strip it is laid out as a map of the body. Balance and proprioception work trains the whole loop of receptors, cord, cerebellum and this cortex, not this area alone."},
  parietal: {name: 'Parietal lobe', short: 'Parietal', group: 'Cerebral cortex',
    role: 'Combines vision and body sense into spatial awareness, which guides reaching and moving through space.',
    loc: "Upper back part of the cerebrum, behind the sensory strip", train: "Judging distance, reaching, catching and finding space in team sports draw on it.",
    more: "It helps guide movement with what you see and directs spatial attention."},
  temporal: {name: 'Temporal lobe', short: 'Temporal', group: 'Cerebral cortex',
    role: 'Hearing and language; on its inner surface sits the hippocampus, which helps form memories.', data: 'memory',
    loc: "Lower side of the cerebrum, above the ear", train: "Remembering cues, plays and technique corrections uses memory systems on its inner side. Deep and REM sleep are both linked with forming memories.",
    more: "The hippocampus and the areas around it sit on the inner surface; turn the model to the underside to see where. The outer surface handles sound and parts of language and recognition."},
  occipital: {name: 'Occipital lobe', short: 'Occipital', group: 'Cerebral cortex', role: 'The main visual area: processes what you see.',
    loc: "Back of the brain", train: "Tracking a ball, reading an opponent and judging speed start with visual processing here.",
    more: "Signals from the eyes arrive here and travel forward along two broad routes: one for recognising things, one for locating them and guiding action."},
  cerebellum: {name: 'Cerebellum', short: 'Cerebellum', group: 'Hindbrain',
    role: 'Coordination, balance and timing, and motor learning: refining a movement as you practise it.',
    loc: "Under the back of the cerebrum, behind the brainstem", train: "Smooth technique, timing and balance depend on it. It compares the movement you meant with the one you made and adjusts the next attempt, a large part of learning a skill.",
    more: "It holds more than half of the brain's neurons. It doesn't start movements; it refines them."},
  brainstem: {name: 'Brainstem', short: 'Brainstem', group: 'Midbrain, pons and medulla',
    role: 'Keeps breathing, heart rate and arousal running, helps switch between sleep and waking, and connects the brain with the cord.', data: 'auto',
    loc: "Between the brain and the spinal cord: midbrain, pons and medulla", train: "The automatic side of training is coordinated here: heart rate and breathing rising with effort and settling afterwards. Heart-rate variability reflects this autonomic control, which is why Myo uses it.",
    more: "Every signal between brain and body passes through it, and most cranial nerves start here. With the hypothalamus above it, it runs alertness and the switch between sleep and waking."},
  cord: {name: 'Spinal cord', short: 'Spinal cord', group: 'Cervical to lumbar',
    role: 'Carries signals between brain and body and runs fast reflexes. The cervical part serves the neck, shoulders and arms.', data: 'cervical',
    loc: "Down the spinal canal from the base of the skull to about the first lumbar vertebra", train: "Commands to every muscle leave through its nerve roots. The neck (cervical) part serves the shoulders, arms and hands, which is what Myo's cervical load estimate looks at.",
    more: "A pair of nerve roots leaves at each level: the front root carries commands out, the back root brings sensation in. Reflexes such as the stretch reflex are handled inside the cord without waiting for the brain."}
};
// what Myo can say about a region, for the selected day: {v, label, from, why} or null
function cnsxData(id){
  const nb = typeof nsbData === 'function' ? nsbData(id) : null; if (nb) return nb;
  const key = CNSX_REG[id] && CNSX_REG[id].data; if (!key) return null;
  const C = NSX.ctx || nsCtx(), B = C.B;
  if (key === 'cervical') return {v: C.sc.cervical, label: 'Cervical cord load', from: 'Estimate from training',
    why: C.sc.cervical == null ? 'Needs your training from the week before.' : 'From recent pressing and pulling: the muscles whose nerve roots leave the neck.'};
  if (!['focus', 'motor', 'memory', 'auto'].includes(key)) return null;
  const label = {focus: 'Focus and drive', motor: 'Motor drive', memory: 'Sleep for memory', auto: 'Autonomic balance'}[key];
  const from = {focus: 'Estimate from sleep', motor: 'Estimate from sleep and strain', memory: 'Estimate from sleep stages', auto: 'Estimate from HRV and resting HR'}[key];
  const link = {focus: 'A whole-body sleep estimate, not a reading of this area.',
    motor: 'A whole-body sleep estimate, not a reading of this area.',
    memory: 'The hippocampus, on the temporal lobe’s inner side, helps form memories; this is a sleep estimate, not a reading of it.',
    auto: id === 'brainstem' ? 'Brainstem centres help regulate heart rate, one of its inputs; this is not a reading of the brainstem itself.' : 'Heart-rate variability reflects autonomic control of the heart; this is an estimate, not a reading of the nerve.'}[key];
  return {v: B ? B.s[key] : null, label, from, why: B && B.s[key] != null ? (B.why[key] || '') + ' ' + link : (B && B.why[key]) || 'Needs that night’s wearable data.'};
}

const cnsxIcon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; };
const CNSX_ICONS = {plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', play: '<path d="M8 5.5v13l10.5-6.5z"/>', pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>', replay: '<path d="M4 12h11"/><path d="M11 7l5 5-5 5"/><path d="M20 5v14"/>'};

function cnsxBuild(){
  const D = CNSX_SHAPES, NS = 'http://www.w3.org/2000/svg';
  const root = hx('section', 'cnsx'); root.setAttribute('aria-label', 'Central nervous system explorer');
  const head = hx('div', 'cnsx-head', hx('div', null, hx('p', 'cnsx-kick', 'Nervous system'), hx('h2', 'cnsx-title', 'Explore your nervous system')),
    hx('div', 'cnsx-score', hx('span', null, 'CNS readiness'), hx('b', null, '—')));
  const stage = hx('div', 'cnsx-stage'); stage.tabIndex = 0;
  stage.setAttribute('role', 'group'); stage.setAttribute('aria-roledescription', 'zoomable anatomy');
  stage.setAttribute('aria-label', 'Brain and spinal cord, left side view. Plus and minus zoom, arrow keys pan, 0 resets, Escape clears the selection. Tab to reach each region.');
  const amb = hx('div', 'cnsx-amb'); const cont = el('img'); cont.src = 'assets/cns/contours.svg'; cont.alt = ''; cont.className = 'cnsx-contours'; amb.append(cont);
  const world = hx('div', 'cnsx-world');
  const img = el('img'); img.className = 'cnsx-art'; img.alt = ''; img.decoding = 'async'; img.draggable = false;
  img.srcset = 'assets/cns/cns-art-1200.webp 784w, assets/cns/cns-art-2400.webp 1569w'; img.sizes = '(max-width: 760px) 100vw, 640px'; img.src = 'assets/cns/cns-art-1200.webp';
  img.width = D.w; img.height = D.h;
  img.onload = () => root.classList.add('in');
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${D.w} ${D.h}`); svg.setAttribute('class', 'cnsx-hit');
  D.order.forEach(id => {
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', D.regions[id].d); p.setAttribute('class', 'cnsx-r'); p.dataset.id = id;
    p.setAttribute('tabindex', '0'); p.setAttribute('role', 'button'); p.setAttribute('aria-label', CNSX_REG[id].name); p.setAttribute('aria-pressed', 'false');
    p.setAttribute('aria-describedby', 'cnsxRole-' + id);
    svg.append(p);
  });
  const descs = hx('div', 'sr-only', ...Object.keys(CNSX_REG).map(id => { const d = hx('span', null, CNSX_REG[id].role); d.id = 'cnsxRole-' + id; return d; }));
  world.append(img, svg);
  const tags = hx('div', 'cnsx-tags'); tags.setAttribute('aria-hidden', 'true');
  cnsxFillTags(tags, D.order);
  const tip = hx('div', 'cnsx-tip', hx('b'), hx('span')); tip.setAttribute('role', 'tooltip'); tip.id = 'cnsxTip';
  const btn = (k, label, fn) => { const b = hx('button', 'cnsx-btn'); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; b.append(cnsxIcon(CNSX_ICONS[k])); b.onclick = fn; return b; };
  const zoomOut = btn('minus', 'Zoom out', () => cnsxZoomBy(1 / 1.5)), zoomIn = btn('plus', 'Zoom in', () => cnsxZoomBy(1.5));
  const pct = hx('span', 'cnsx-pct', '100%'); pct.setAttribute('aria-live', 'polite');
  const views = hx('div', 'cnsx-views'); views.setAttribute('role', 'menu'); views.hidden = true;
  views.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !CNSX.v3) return;
    if (b.dataset.view) { views.hidden = true; viewBtn.setAttribute('aria-expanded', 'false'); CNSX.v3.view(b.dataset.view); }
    else if (b.dataset.layer) { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(on)); CNSX.v3.setLayer(b.dataset.layer, on); }
  });
  const viewBtn = hx('button', 'cnsx-btn cnsx-vbtn', hx('span', null, 'Views')); viewBtn.type = 'button'; viewBtn.title = 'Anatomical views';
  viewBtn.setAttribute('aria-haspopup', 'menu'); viewBtn.setAttribute('aria-expanded', 'false');
  viewBtn.onclick = () => { views.hidden = !views.hidden; viewBtn.setAttribute('aria-expanded', String(!views.hidden)); if (!views.hidden) views.firstChild.focus(); };
  const ctl = hx('div', 'cnsx-ctl', zoomOut, pct, zoomIn, hx('span', 'cnsx-sep'), btn('reset', 'Reset view', () => cnsxReset(true)), hx('span', 'cnsx-sep cnsx-3o'), viewBtn, views);
  const hint = hx('p', 'cnsx-hint', matchMedia('(pointer: coarse)').matches ? 'Pinch to zoom / tap a region' : 'Drag to pan / scroll to zoom / click a region');
  const card = hx('div', 'cnsx-card'); card.setAttribute('aria-live', 'polite');
  stage.append(amb, world, tags, tip, ctl, hint, card);
  const legend = hx('div', 'cnsx-legend'); legend.setAttribute('aria-label', 'Regions'); legend.setAttribute('role', 'group');
  root.append(head, hx('div', 'cnsx-controls', cnsxPicker()), stage, legend, descs);
  Object.assign(CNSX, {el: root, stage, world, svg, img, tags, tip, pct, card, zoomIn, zoomOut, hint, views, viewBtn, legend});
  cnsxLegend();
  try { if (localStorage.getItem('myo.cnsx.used')) root.classList.add('used'); } catch (_) {}
  cnsxWire();
  new ResizeObserver(() => cnsxLayout()).observe(stage);
  return root;
}

// Shared by the still and WebGL views. Only expose regions the current model contains.
function cnsxPicker(){
  const trigger = hx('button', 'cnsx-choice', 'All regions');
  trigger.type = 'button';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const list = hx('div', 'cnsx-options');
  list.id = 'cnsx-options';
  list.hidden = true;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Anatomical regions');
  trigger.setAttribute('aria-controls', list.id);
  const picker = hx('div', 'cnsx-picker', trigger, list);
  const sync = () => {
    trigger.textContent = CNSX.sel ? CNSX_REG[CNSX.sel].short : 'All regions';
    for (const option of list.children) {
      option.setAttribute('aria-selected', String(option.dataset.region === (CNSX.sel || '')));
    }
  };
  list.onpointerleave = () => cnsxSetHover(null);
  function close(restore){
    if (!list.hidden) cnsxSetHover(null);
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('focusin', outside, true);
    if (restore) trigger.focus({preventScroll: true});
  }
  function outside(e){ if (!picker.contains(e.target)) close(false); }
  function open(){
    const ids = CNSX.v3 ? CNSX.v3.ids : CNSX_SHAPES.order;
    const featured = CNSX.v3 ? NSB_TAGGED : CNSX_TAGGED;
    list.replaceChildren(...['', ...new Set([...featured.filter(id => ids.includes(id)), ...ids].filter(id => CNSX_REG[id]))].map(id => {
      const option = hx('div', null, id ? CNSX_REG[id].short : 'All regions');
      option.dataset.region = id;
      option.setAttribute('role', 'option');
      option.tabIndex = -1;
      option.onpointerenter = e => {
        if (e.pointerType === 'mouse') cnsxSetHover(id || null);
      };
      option.onfocus = () => cnsxSetHover(id || null);
      option.onclick = () => {
        close(true);
        const next = id && id !== CNSX.sel ? id : null;
        cnsxSelect(next, true);
        if (!next) cnsxReset(false);
      };
      return option;
    }));
    sync();
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside, true);
    list.querySelector('[aria-selected=true]').focus();
  }
  trigger.onclick = () => list.hidden ? open() : close(true);
  picker.onkeydown = e => {
    const k = e.key;
    if (k === 'Tab') return;
    if (k === 'Escape' && !list.hidden) close(true);
    else if (['ArrowDown','ArrowUp','Home','End'].includes(k)) {
      if (list.hidden) open();
      const current = document.activeElement;
      if (k === 'Home') list.firstChild.focus();
      else if (k === 'End') list.lastChild.focus();
      else if (k === 'ArrowDown') (current.nextSibling || list.firstChild).focus();
      else (current.previousSibling || list.lastChild).focus();
    } else if ((k === 'Enter' || k === ' ') && list.contains(e.target)) e.target.click();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  CNSX.syncPicker = sync;
  CNSX.closePicker = () => close(false);
  return picker;
}

function cnsxFillTags(box, ids){
  box.replaceChildren(...ids.filter(id => CNSX_REG[id]).map(id => { const t = hx('button', 'cnsx-tag hide', hx('i'), hx('span', null, CNSX_REG[id].short)); t.type = 'button'; t.tabIndex = -1; t.dataset.id = id; return t; }));
}
// the list under the picture: the four brain groups on the still; brain, cord, nerves and muscles (one group at a time) in 3D
function cnsxLegend(){
  const L = CNSX.legend; if (!L) return;
  const chip = (id, g) => { const b = hx('button', 'cnsx-chip', hx('i'), hx('span', null, CNSX_REG[id].short)); b.type = 'button'; b.dataset.id = id; b.title = CNSX_REG[id].name + ' / ' + g; b.setAttribute('aria-pressed', String(CNSX.sel === id)); return b; };
  if (!CNSX.v3) {
    L.classList.remove('is-body');
    L.replaceChildren(...CNSX_GROUPS.flatMap(([g, ids], gi) => [gi ? hx('span', 'cnsx-lgsep') : null, ...ids.map(id => chip(id, g))]).filter(Boolean));
  } else {
    const have = new Set(CNSX.v3.ids), groups = NSB_GROUPS.map(([g, ids]) => [g, ids.filter(id => have.has(id) && CNSX_REG[id])]).filter(([, ids]) => ids.length);
    const cur = groups.find(([g]) => g === CNSX.lg) || groups[0]; CNSX.lg = cur[0];
    const tabs = hx('div', 'cnsx-lgtabs', ...groups.map(([g, ids]) => { const b = hx('button', 'cnsx-lgtab', g, hx('small', null, String(ids.length))); b.type = 'button'; b.dataset.g = g; b.setAttribute('aria-pressed', String(g === cur[0])); return b; }));
    tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Show structures in');
    L.classList.add('is-body');
    L.replaceChildren(tabs, hx('div', 'cnsx-lgrow', ...cur[1].map(id => chip(id, cur[0]))));
  }
  if (CNSX.el) cnsxUpdate(true);
}
const cnsxGroupOf = id => (NSB_GROUPS.find(([, ids]) => ids.includes(id)) || [])[0];

// ---------- view: fit, transform, clamp ----------
function cnsxLayout(){
  const st = CNSX.stage; if (!st || !st.clientWidth) return;
  const D = CNSX_SHAPES, W = st.clientWidth, H = st.clientHeight, pad = W < 520 ? 0.01 : 0.03;
  const fit = Math.min(W * (1 - 2 * pad) / D.w, H * 0.97 / (D.h * CNSX_BRAIN)), all = Math.min(W * 0.96 / D.w, H * 0.96 / D.h);
  CNSX.min = Math.min(1, all / fit);
  const first = !CNSX.ready; CNSX.fit = fit;
  // narrow screens: the region card goes under the picture instead of over its empty corner
  const narrow = W < 520, cardHome = narrow ? CNSX.el : st;
  if (CNSX.card.parentElement !== cardHome) { if (narrow) st.after(CNSX.card); else st.append(CNSX.card); cnsxCard(); }
  CNSX.el.classList.toggle('narrow', narrow);
  CNSX.world.style.width = D.w * fit + 'px'; CNSX.world.style.height = D.h * fit + 'px';
  if (first) { CNSX.ready = true; cnsxReset(false); } else cnsxApply();
}
function cnsxClamp(){
  const st = CNSX.stage, W = st.clientWidth, H = st.clientHeight, D = CNSX_SHAPES;
  const ww = D.w * CNSX.fit * CNSX.k, wh = D.h * CNSX.fit * CNSX.k, keep = 0.25;
  const ax = (lo, hi, v) => Math.min(hi, Math.max(lo, v));
  CNSX.x = ww <= W ? (CNSX.k > 1.01 ? ax(0, W - ww, CNSX.x) : (W - ww) / 2) : ax(W * keep - ww, W * (1 - keep), CNSX.x);
  if (wh > H && CNSX.k <= 1.01) CNSX.y = Math.min(H * 0.03, Math.max(H - wh, CNSX.y));   // at the base zoom, scroll along the cord but no further
  CNSX.y = wh <= H ? ax(0, H - wh, CNSX.y) : ax(H * keep - wh, H * (1 - keep), CNSX.y);
}
function cnsxApply(){
  if (CNSX.v3) return;
  cnsxClamp();
  CNSX.world.style.transform = `translate3d(${CNSX.x}px,${CNSX.y}px,0) scale(${CNSX.k})`;
  CNSX.pct.textContent = Math.round(CNSX.k * 100) + '%';
  CNSX.zoomIn.disabled = CNSX.k >= CNSX_MAX - 1e-3; CNSX.zoomOut.disabled = CNSX.k <= CNSX.min + 1e-3;
  CNSX.stage.classList.toggle('zoomed', CNSX.k > 1.01);
  cnsxTags();
}
// screen position (stage px) of a point in picture pixels
const cnsxAt = (px, py) => ({x: CNSX.x + px * CNSX.fit * CNSX.k, y: CNSX.y + py * CNSX.fit * CNSX.k});
function cnsxTags(){
  const W = CNSX.stage.clientWidth, H = CNSX.stage.clientHeight, A = CNSX.v3 && (CNSX.anchors || {}), rel = CNSX.rel || [];
  const c = CNSX.card, cr = A && c.parentElement === CNSX.stage && !c.hidden ? [c.offsetLeft - 10, c.offsetTop, c.offsetTop + c.offsetHeight] : null;   // no label under the open panel
  [...CNSX.tags.children].forEach(t => {
    const id = t.dataset.id, p = A ? (A[id] || {x: -99, y: -99, vis: false}) : cnsxAt(...CNSX_SHAPES.regions[id].at);
    const show = CNSX.sel === id && (!A || p.vis) && p.x > 8 && p.x < W - 8 && p.y > 8 && p.y < H - 8 && !(cr && p.x + 70 > cr[0] && p.y > cr[1] && p.y < cr[2]);
    t.classList.toggle('hide', !show);
    t.classList.toggle('on', CNSX.sel === id); t.classList.toggle('hot', CNSX.hover === id); t.classList.toggle('rel', rel.includes(id));
    t._p = show ? [p.x, p.y] : null;
  });
  // labels never sit on one another: walk them top to bottom and nudge a clashing one down
  const placed = [];
  [...CNSX.tags.children].filter(t => t._p).sort((a, b) => a._p[1] - b._p[1]).forEach(t => {
    let [x, y] = t._p; const w = t.offsetWidth || 90;
    for (const q of placed) if (Math.abs(q[1] - y) < 20 && x < q[0] + q[2] + 6 && q[0] < x + w + 6) y = q[1] + 20;
    placed.push([x, y, w]);
    t.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
  });
}
function cnsxAnimate(){
  const w = CNSX.world; w.classList.add('anim'); clearTimeout(CNSX.animT); CNSX.animT = setTimeout(() => w.classList.remove('anim'), 420);
  CNSX.tags.classList.add('anim'); setTimeout(() => CNSX.tags.classList.remove('anim'), 420);
}
function cnsxZoomTo(k, cx, cy, animate){
  const st = CNSX.stage; k = Math.min(CNSX_MAX, Math.max(CNSX.min, k));
  if (cx == null) { cx = st.clientWidth / 2; cy = st.clientHeight / 2; }
  CNSX.x = cx - (cx - CNSX.x) * (k / CNSX.k); CNSX.y = cy - (cy - CNSX.y) * (k / CNSX.k); CNSX.k = k;
  if (animate) cnsxAnimate(); cnsxApply();
}
const cnsxZoomBy = f => CNSX.v3 ? CNSX.v3.zoomBy(f) : cnsxZoomTo(CNSX.k * f, null, null, true);
function cnsxReset(animate){
  if (CNSX.v3) return CNSX.v3.reset();
  const st = CNSX.stage, D = CNSX_SHAPES; CNSX.k = 1;
  CNSX.x = (st.clientWidth - D.w * CNSX.fit) / 2; CNSX.y = st.clientHeight * 0.015;
  if (animate) cnsxAnimate(); cnsxApply();
}
// bring a region into view after picking it from the legend or the keyboard
function cnsxReveal(id){
  if (CNSX.v3) return CNSX.v3.focus(id);
  const a = CNSX_SHAPES.regions[id].at, p = cnsxAt(a[0], a[1]), st = CNSX.stage, W = st.clientWidth, H = st.clientHeight;
  const c = CNSX.card, overCard = c.parentElement === st && CNSX.sel && p.x < c.offsetLeft + c.offsetWidth + 24 && p.y > c.offsetTop - 24;
  if (!overCard && p.x > W * 0.12 && p.x < W * 0.88 && p.y > H * 0.1 && p.y < H * 0.8) return;
  const to = overCard ? [W * 0.64, H * 0.3] : [W / 2, H * 0.38];
  CNSX.x += to[0] - p.x; CNSX.y += to[1] - p.y; cnsxAnimate(); cnsxApply();
}

// ---------- hover, tooltip, selection ----------
function cnsxSetHover(id, ev){
  if (CNSX.hover !== id) {
    CNSX.hover = id;
    if (CNSX.v3) CNSX.v3.setHover(id); else CNSX.svg.querySelectorAll('.cnsx-r').forEach(p => p.classList.toggle('hot', p.dataset.id === id));
    CNSX.el.classList.toggle('has-hot', !!id);
    if (id) { const R = CNSX_REG[id]; CNSX.tip.firstChild.textContent = R.name; CNSX.tip.lastChild.textContent = R.group; }
    CNSX.tip.classList.toggle('show', !!id);
    cnsxTags();
  }
  if (id) {
    if (ev) { const r = CNSX.stage.getBoundingClientRect(); CNSX.tipAt = [ev.clientX - r.left, ev.clientY - r.top]; }
    else { const a = CNSX.v3 ? null : CNSX_SHAPES.regions[id].at, p = CNSX.v3 ? ((CNSX.anchors || {})[id] || {x: 40, y: 60}) : cnsxAt(a[0], a[1]); CNSX.tipAt = [p.x + 10, p.y - 30]; }   // from the legend or keyboard: by its label
    if (!CNSX.raf) CNSX.raf = requestAnimationFrame(() => {
      CNSX.raf = 0; if (!CNSX.tipAt) return;
      const [x, y] = CNSX.tipAt, W = CNSX.stage.clientWidth, flip = x > W - 200;
      CNSX.tip.style.transform = `translate3d(${Math.round(flip ? x - 14 : x + 14)}px,${Math.round(y - 12)}px,0) translateX(${flip ? '-100%' : '0'})`;
    });
  }
}
function cnsxSelect(id, reveal){
  CNSX.sel = CNSX.sel === id && !reveal ? null : id;
  const on = CNSX.sel;
  CNSX.svg.querySelectorAll('.cnsx-r').forEach(p => { p.classList.toggle('on', p.dataset.id === on); p.setAttribute('aria-pressed', String(p.dataset.id === on)); });
  CNSX.el.querySelectorAll('.cnsx-chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === on)));
  CNSX.el.classList.toggle('has-sel', !!on);
  CNSX.rel = on && CNSX.v3 ? nsbRelated(on) : [];
  if (CNSX.v3) {
    CNSX.v3.setSelected(on, CNSX.rel);
    if (on && CNSX.lg !== cnsxGroupOf(on) && cnsxGroupOf(on)) { CNSX.lg = cnsxGroupOf(on); cnsxLegend(); }
  }
  if (on && reveal) cnsxReveal(on);
  cnsxCard(); cnsxTags();
}
// replay one signal along the selected structure's pathway: motor out to the muscle, sensory back in, or autonomic
function cnsxFire(id){
  if (!CNSX.v3) return;
  const sg = CNSX.sig, auto = id === 'vagus' || id === 'sympathetic';
  const kind = auto ? 'auto' : sg.motor ? 'motor' : sg.sensory ? 'sensory' : sg.auto ? 'auto' : 'motor';
  if (!sg[kind]) { sg[kind] = true; CNSX.v3.setSignal(kind, true); cnsxSigUI(); }
  CNSX.v3.fire(kind, nsbPath(id || 'calves', kind));
}
function cnsxSigUI(){
  const bar = CNSX.sigBar; if (!bar) return;
  bar.querySelectorAll('[data-sig]').forEach(b => b.setAttribute('aria-pressed', String(!!CNSX.sig[b.dataset.sig])));
}
function cnsxTone(v){ return v == null ? 'n' : v >= 67 ? 'g' : v >= 34 ? 'a' : 'r'; }
function cnsxCard(){
  CNSX.syncPicker();
  const c = CNSX.card, id = CNSX.sel;
  c.classList.remove('cnsx-swap'); void c.offsetWidth; c.classList.add('cnsx-swap');
  c.hidden = !id && c.parentElement === CNSX.stage;   // over the picture only while a region is open; under it on phones
  if (!id) {
    const C = NSX.ctx || nsCtx(), v = C.sc.overview;
    c.replaceChildren(hx('p', 'cnsx-ck', 'Overview'), hx('h3', null, CNSX.v3 ? 'Brain, spinal cord and nerves' : 'Brain and spinal cord'),
      hx('p', 'cnsx-role', CNSX.v3 ? 'Pick a brain region, a part of the cord, a nerve or a muscle to see how they connect. Motor signals travel out to the muscles, sensory signals travel back.' : 'Hover or tap a region to see what it does and, where Myo has a reading, how it looks today.'),
      hx('div', 'cnsx-stat t-' + cnsxTone(v), hx('b', null, v == null ? '—' : Math.round(v) + ''), hx('div', null, hx('span', null, 'CNS readiness'), hx('small', null, v == null ? 'Needs that morning’s HRV and sleep' : 'Estimate from HRV, sleep and stress'))));
    cnsxInset(); return;
  }
  const R = CNSX_REG[id], d = cnsxData(id);
  const close = hx('button', 'cnsx-x'); close.type = 'button'; close.setAttribute('aria-label', 'Clear selection'); close.append(cnsxIcon(CNSX_ICONS.close)); close.onclick = () => cnsxSelect(null);
  const sec = (title, body, open, extra) => { if (!body) return null; const x = el('details'); x.className = 'cnsx-more'; x.open = !!open; x.append(hx('summary', null, title), hx('p', 'cnsx-sp', body), extra || null); return x; };
  const stat = !d ? hx('p', 'cnsx-none', 'Myo has no reading for this part. Wearables can’t measure it directly.')
    : d.list ? hx('div', 'cnsx-mlist', ...d.list.map(([m, v]) => { const b = hx('button', 'cnsx-mrow t-' + cnsxTone(v), hx('span', null, CNSX_REG[m].short), hx('b', null, v == null ? '—' : Math.round(v) + '%')); b.type = 'button'; b.onclick = () => cnsxSelect(m, true); return b; }), hx('small', null, d.from))
    : hx('div', 'cnsx-stat t-' + cnsxTone(d.v), hx('b', null, d.v == null ? '—' : Math.round(d.v) + ''), hx('div', null, hx('span', null, d.label), hx('small', null, d.from)));
  let replay = null;
  if (CNSX.v3) { replay = hx('button', 'cnsx-replay', cnsxIcon(CNSX_ICONS.replay), 'Replay the signal'); replay.type = 'button'; replay.onclick = () => cnsxFire(id); }
  c.replaceChildren(...[hx('div', 'cnsx-ctop', hx('p', 'cnsx-ck', R.group.replaceAll(' · ', ', ')), close), hx('h3', null, R.name),
    R.cls ? hx('div', 'cnsx-cls', ...R.cls.map(t => hx('span', null, t))) : null, hx('p', 'cnsx-role', R.role),
    hx('div', 'cnsx-sec', hx('p', 'cnsx-sh', 'Myo today'), stat, d ? hx('p', 'cnsx-why', d.why) : null),
    sec('Pathway', R.path, false, replay), sec('Motor and sensory role', R.ms), sec('Muscles', R.mus), sec('Recovery', R.rec), sec('In training', R.train), sec('Sport psychology', R.psych),
    sec('Location and more', [R.loc, R.more].filter(Boolean).join(' '), false, R.note ? hx('p', 'cnsx-note', R.note) : null)].filter(Boolean));
  cnsxInset();
}
// the 3D view keeps the model centred in the space the open panel leaves
function cnsxInset(){
  if (!CNSX.v3) return;
  const c = CNSX.card, over = c.parentElement === CNSX.stage && !c.hidden;
  CNSX.v3.setInset(over ? c.offsetWidth + 28 : 0);
}
// refresh numbers when the day or data change; the view (zoom, pan, selection) stays as it was
function cnsxUpdate(chipsOnly){
  if (!CNSX.el) return;
  const C = NSX.ctx || nsCtx(), v = C.sc.overview, s = CNSX.el.querySelector('.cnsx-score');
  s.className = 'cnsx-score t-' + cnsxTone(v); s.lastChild.textContent = v == null ? '—' : Math.round(v) + ' / 100';
  CNSX.el.querySelectorAll('.cnsx-chip').forEach(b => { const d = cnsxData(b.dataset.id); b.firstChild.className = d && d.v != null ? 't-' + cnsxTone(d.v) : ''; });
  if (!chipsOnly) cnsxCard();
}
// put the explorer into a container (it is one element, moved between the desktop column and the phone tab)
function cnsxMount(box){
  if (!CNSX.el) { cnsxBuild(); cnsx3d(); }
  if (CNSX.el.parentElement !== box) { CNSX.closePicker(); box.replaceChildren(CNSX.el); }
  cnsxUpdate(); requestAnimationFrame(cnsxLayout);
  return CNSX.el;
}

// ---------- 3D: load the model after the page; any failure leaves the still explorer in place ----------
function cnsxHasGL(){
  try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) return false; const x = g.getExtension('WEBGL_lose_context'); x && x.loseContext(); return true; }
  catch (_) { return false; }
}
function cnsx3d(){
  if (CNSX.v3state) return;
  if (!window.MyoNSBodyImport) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cnsx3d, {once: true}); return; }   // the loader is defined after the app script
  if (!cnsxHasGL()) return;
  CNSX.v3state = 'loading';
  const coarse = matchMedia('(pointer: coarse)').matches;
  window.MyoNSBodyImport().then(m => m.mountNSBody(CNSX.stage, {
    url: window.MyoNSModel,
    onHover: (id, ev) => cnsxSetHover(id, ev),
    onPick: id => {
      if (!id) { if (CNSX.sel) cnsxSelect(null); return; }
      cnsxSelect(id);
      if (CNSX.sel === id && NSB_GROUPS[0][1].includes(id)) CNSX.v3.focus(id);   // a click on the brain flies in for a close-up
    },
    onFrame: a => { CNSX.anchors = a; cnsxTags(); if (CNSX.hover && !CNSX.tipAt) cnsxSetHover(CNSX.hover); },
    onView: v => {
      CNSX.k = v.pct / 100; CNSX.pct.textContent = v.pct + '%';
      CNSX.zoomIn.disabled = !v.canIn; CNSX.zoomOut.disabled = !v.canOut;
    },
    onInteract: () => { if (!CNSX.el.classList.contains('used')) { CNSX.el.classList.add('used'); try { localStorage.setItem('myo.cnsx.used', '1'); } catch (_) {} } },
    onLost: () => cnsx3dOff()
  })).then(v3 => {
    CNSX.v3 = v3; CNSX.v3state = 'on';
    const root = CNSX.el, st = CNSX.stage;
    root.classList.add('is3d'); setTimeout(() => root.classList.add('is3d-done'), 700);
    st.setAttribute('aria-roledescription', '3D anatomy');
    st.setAttribute('aria-label', '3D model of the nervous system: brain, spinal cord, peripheral nerves and the muscle groups they serve. Arrow keys rotate, plus and minus zoom, 0 resets the view, Escape clears the selection. Choose a region using the region picker.');
    CNSX.hint.textContent = (coarse ? 'Drag to rotate / pinch to zoom / tap a nerve or muscle' : 'Drag to rotate / right-drag to pan / scroll to zoom');
    if (CNSX.sel === 'cord') CNSX.sel = 'cord_cervical';
    cnsxFillTags(CNSX.tags, v3.ids);
    cnsxBodyControls();
    cnsxLegend();
    CNSX.rel = CNSX.sel ? nsbRelated(CNSX.sel) : [];
    v3.setSelected(CNSX.sel, CNSX.rel); cnsxCard();
  }).catch(err => { console.warn('CNS 3D unavailable; keeping the still view', err); cnsx3dOff(); });
}
function cnsx3dOff(){
  const v3 = CNSX.v3; CNSX.v3 = null; CNSX.v3state = 'off'; CNSX.anchors = null;
  if (v3) try { v3.dispose(); } catch (_) {}
  CNSX.el.classList.remove('is3d', 'is3d-done');
  if (CNSX.sigBar) { CNSX.sigBar.remove(); CNSX.sigBar = null; }
  if (CNSX.sel && !CNSX_SHAPES.regions[CNSX.sel]) CNSX.sel = CNSX.sel.startsWith('cord_') ? 'cord' : null;
  CNSX.rel = []; CNSX.views.replaceChildren();
  cnsxFillTags(CNSX.tags, CNSX_SHAPES.order); cnsxLegend();
  cnsxLayout(); cnsxReset(false); cnsxCard();
}
// signal filters and replay (top of the stage), and the views and layers menu
function cnsxBodyControls(){
  CNSX.sig = CNSX.sig || {motor: true, sensory: true, auto: true};
  const v3 = CNSX.v3, sigBtn = (k, label) => { const b = hx('button', 'cnsx-sigb s-' + k, hx('i'), label); b.type = 'button'; b.dataset.sig = k; b.title = 'Show ' + label.toLowerCase() + ' signals'; return b; };
  const again = hx('button', 'cnsx-btn cnsx-again'); again.type = 'button'; again.title = again.ariaLabel = 'Send a signal along the selected pathway'; again.setAttribute('aria-label', again.title); again.append(cnsxIcon(CNSX_ICONS.replay));
  again.onclick = () => cnsxFire(CNSX.sel);
  const bar = hx('div', 'cnsx-sig', sigBtn('motor', 'Motor'), sigBtn('sensory', 'Sensory'), sigBtn('auto', 'Autonomic'), hx('span', 'cnsx-sep'), again);
  bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Nerve signals');
  bar.addEventListener('click', e => { const b = e.target.closest('[data-sig]'); if (!b) return; const k = b.dataset.sig; CNSX.sig[k] = !CNSX.sig[k]; v3.setSignal(k, CNSX.sig[k]); cnsxSigUI(); });
  Object.entries(CNSX.sig).forEach(([k, on]) => v3.setSignal(k, on));
  if (CNSX.sigBar) CNSX.sigBar.remove();
  CNSX.sigBar = bar; CNSX.el.querySelector('.cnsx-controls').append(bar); cnsxSigUI();
  const mi = (label, attrs) => { const b = hx('button', null, label); b.type = 'button'; Object.entries(attrs).forEach(([k, x]) => k.startsWith('data-') ? b.dataset[k.slice(5)] = x : b.setAttribute(k, x)); return b; };
  CNSX.views.replaceChildren(
    ...[['front', 'Front'], ['back', 'Back'], ['left', 'Left side'], ['right', 'Right side'], ['brain', 'Brain close-up'], ['spine', 'Spinal cord'], ['top', 'Top of the head']].map(([k, t]) => mi(t, {role: 'menuitem', 'data-view': k})),
    hx('p', 'cnsx-vh', 'Layers'),
    ...[['skin', 'Skin outline'], ['muscles', 'Muscles'], ['nerves', 'Peripheral nerves']].map(([k, t]) => mi(t, {role: 'menuitemcheckbox', 'aria-checked': 'true', 'data-layer': k})));
}

// ---------- input: pointer (mouse, pen, touch), wheel, keyboard ----------
function cnsxWire(){
  const st = CNSX.stage, R = () => st.getBoundingClientRect();
  const regionAt = e => { const t = e.target.closest && e.target.closest('.cnsx-r, .cnsx-tag'); return t ? t.dataset.id : null; };
  const on3d = e => CNSX.v3 && !(e.target.closest && e.target.closest('.cnsx-tag'));
  st.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('.cnsx-ctl, .cnsx-card') || on3d(e)) return;
    CNSX.ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (CNSX.ptrs.size === 1) CNSX.drag = {id: e.pointerId, x0: e.clientX, y0: e.clientY, ox: CNSX.x, oy: CNSX.y, moved: false};
    else if (CNSX.ptrs.size === 2) {
      const [a, b] = [...CNSX.ptrs.values()]; CNSX.pinch = {d: Math.hypot(a.x - b.x, a.y - b.y), k: CNSX.k};
      if (CNSX.drag) CNSX.drag.moved = true;
      [...CNSX.ptrs.keys()].forEach(id => { try { st.setPointerCapture(id); } catch (_) {} });
    }
  });
  st.addEventListener('pointermove', e => {
    if (on3d(e)) return;
    if (e.pointerType === 'mouse' && !CNSX.drag) cnsxSetHover(regionAt(e), e);
    if (!CNSX.ptrs.has(e.pointerId)) return;
    CNSX.ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (CNSX.ptrs.size === 2 && CNSX.pinch) {
      const [a, b] = [...CNSX.ptrs.values()], r = R();
      cnsxZoomTo(CNSX.pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / CNSX.pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      return;
    }
    const g = CNSX.drag; if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.moved && Math.hypot(dx, dy) < 5) return;
    if (CNSX.v3) return;   // a drag that starts on a label doesn't pan the 3D view
    if (!g.moved) { g.moved = true; try { st.setPointerCapture(e.pointerId); } catch (_) {} st.classList.add('grabbing'); cnsxSetHover(null); CNSX.world.classList.remove('anim'); }
    CNSX.x = g.ox + dx; CNSX.y = g.oy + dy; cnsxApply();
  });
  const end = e => {
    const g = CNSX.drag; CNSX.ptrs.delete(e.pointerId);
    if (CNSX.ptrs.size < 2) CNSX.pinch = null;
    if (g && g.id === e.pointerId) {
      CNSX.drag = null; st.classList.remove('grabbing');
      if (!g.moved && e.type === 'pointerup') { const id = regionAt(e); if (id) { cnsxSelect(id); if (CNSX.sel) cnsxReveal(id); } else if (CNSX.sel && !e.target.closest('.cnsx-ctl, .cnsx-card')) cnsxSelect(null); }
    }
  };
  st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  st.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') cnsxSetHover(null); });
  st.addEventListener('wheel', e => {
    if (CNSX.v3 && e.target === CNSX.v3.canvas) return;   // OrbitControls zooms toward the pointer
    if (CNSX.v3 && e.target.closest('.cnsx-card')) return;
    e.preventDefault();
    if (CNSX.v3) return CNSX.v3.zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12);
    const r = R(), f = Math.min(1.18, Math.max(1 / 1.18, Math.exp(-(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * (e.ctrlKey ? 0.01 : 0.0012))));   // one notch ≈ 13%
    cnsxZoomTo(CNSX.k * f, e.clientX - r.left, e.clientY - r.top);
  }, {passive: false});
  st.addEventListener('dblclick', e => { if (e.target.closest('.cnsx-ctl, .cnsx-card') || CNSX.v3) return; const r = R(); cnsxZoomTo(CNSX.k < 2.4 ? CNSX.k * 1.8 : 1, e.clientX - r.left, e.clientY - r.top, true); });
  st.addEventListener('keydown', e => {
    if (e.target.closest('.cnsx-card') && e.key !== 'Escape') return;
    const step = 60, k = e.key;
    if (k === '+' || k === '=') cnsxZoomBy(1.4);
    else if (k === '-' || k === '_') cnsxZoomBy(1 / 1.4);
    else if (k === '0') cnsxReset(true);
    else if (k === 'Escape') { if (!CNSX.views.hidden) { CNSX.views.hidden = true; CNSX.viewBtn.setAttribute('aria-expanded', 'false'); CNSX.viewBtn.focus(); } else if (CNSX.sel) cnsxSelect(null); else return; }
    else if (k.startsWith('Arrow') && CNSX.v3 && e.target === st) { const a = Math.PI / 12; CNSX.v3.orbitBy(k === 'ArrowLeft' ? -a : k === 'ArrowRight' ? a : 0, k === 'ArrowUp' ? -a : k === 'ArrowDown' ? a : 0); }
    else if (k.startsWith('Arrow') && e.target === st) { CNSX.x += k === 'ArrowLeft' ? step : k === 'ArrowRight' ? -step : 0; CNSX.y += k === 'ArrowUp' ? step : k === 'ArrowDown' ? -step : 0; cnsxAnimate(); cnsxApply(); }
    else if ((k === 'Enter' || k === ' ') && e.target.classList.contains('cnsx-r')) cnsxSelect(e.target.dataset.id, true);
    else return;
    e.preventDefault();
  });
  CNSX.svg.addEventListener('focusin', e => { const id = e.target.dataset && e.target.dataset.id; if (id && e.target.matches(':focus-visible')) { cnsxReveal(id); cnsxSetHover(id); } });
  CNSX.svg.addEventListener('focusout', () => cnsxSetHover(null));
  CNSX.el.querySelector('.cnsx-legend').addEventListener('click', e => {
    const tab = e.target.closest('.cnsx-lgtab'); if (tab) { CNSX.lg = tab.dataset.g; cnsxLegend(); return; }
    const b = e.target.closest('.cnsx-chip'); if (b) cnsxSelect(b.dataset.id === CNSX.sel ? null : b.dataset.id, b.dataset.id !== CNSX.sel);
  });
  CNSX.el.querySelector('.cnsx-legend').addEventListener('pointerover', e => { const b = e.target.closest('.cnsx-chip'); if (e.pointerType === 'mouse') cnsxSetHover(b ? b.dataset.id : null); });
  CNSX.el.querySelector('.cnsx-legend').addEventListener('pointerleave', () => cnsxSetHover(null));
  document.addEventListener('pointerdown', e => { if (!CNSX.views.hidden && !e.target.closest('.cnsx-views, .cnsx-vbtn')) { CNSX.views.hidden = true; CNSX.viewBtn.setAttribute('aria-expanded', 'false'); } });
  CNSX.card.addEventListener('toggle', () => cnsxInset(), true);
}
