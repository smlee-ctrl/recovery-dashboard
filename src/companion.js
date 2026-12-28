// ---------- Myo: the recovery companion ----------
// The torchbearer: a soft ivory powerlifter with a laurel wreath, holding a Greek torch. He is the painted art from
// the Figma file "Recovery Dashboard — iOS & Desktop" (Head directions, node 139-3178): one drawing, the centre cell
// of assets/mascots/<look>-directions.webp, that never swaps. All life comes from springs and transforms on that one
// drawing: he turns toward the pointer in a shallow perspective, leans, drags and settles with follow-through,
// breathes, shifts his weight and drifts his gaze; the torch glows. Reactions are movement (hop, nod, squash).
//   MyoCompanion.create(host, {size, state, still, label, look}) -> {el, setState, setMood, react, look, destroy}
//   MyoCompanion.setLook('low' | 'raised' | 'strong') switches every figure that has no fixed look, and is remembered.
// States: idle, greeting, coaching, recovery, celebration, rest. Under 60px he is shown as a head-and-torch portrait.
// Under prefers-reduced-motion nothing moves on its own; reactions show as movement (hops, nods, squash), with no change of drawing.
(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  // fx, fy: the flame's centre in the tile (%), for the glow. cy: how far the portrait crop is pulled up (%).
  const LOOKS = {
    low:    {file: 'torchbearer-low',    name: 'Torch low', fx: 25.6, fy: 29.7, cy: -17.4},
    raised: {file: 'torchbearer-raised', name: 'Torch up',  fx: 24.2, fy: 25.8, cy: -19.1},
    strong: {file: 'torchbearer',        name: 'Strong',    fx: 26.7, fy: 18.6, cy: -12.2}
  };
  const LOOK_KEY = 'myo.look';
  let current = 'strong';
  try { const saved = localStorage.getItem(LOOK_KEY); if (LOOKS[saved]) current = saved; } catch (e) {}
  const srcOf = look => ({dir: `assets/mascots/${LOOKS[look].file}-directions.webp?v=20261226`, face: `assets/mascots/${LOOKS[look].file}-reactions.webp?v=20261226`});
  const FACES = ['idle', 'happy', 'excited', 'curious', 'surprised', 'sleepy', 'encouraging', 'celebrating', 'determined'];
  const STATES = ['idle', 'greeting', 'coaching', 'recovery', 'celebration', 'rest'];
  const MOOD = {happy: 'idle', calm: 'recovery', rest: 'rest', thinking: 'coaching'};   // older callers
  // the face each state rests on; null means he watches the pointer
  const POSE = {idle: null, greeting: 'happy', coaching: 'curious', recovery: 'encouraging', celebration: 'celebrating', rest: 'sleepy'};
  const REACT = {
    wave: () => [['excited', 700], ['happy', 1500]],
    greet: () => [['excited', 700], ['happy', 1500]],
    celebrate: () => [['excited', 450], ['celebrating', 2200], ['happy', 800]],
    talk: base => base === 'idle' ? [['determined', 1800]] : [['encouraging', 1900]],
    boop: () => [['surprised', 320], ['happy', 900]]
  };
  const SQUASH = [
    {transform: 'scale(1, 1)', easing: 'ease-in'},
    {transform: 'scale(1.07, 0.92)', offset: 0.2, easing: 'ease-out'},
    {transform: 'scale(0.97, 1.04)', offset: 0.48, easing: 'ease-in-out'},
    {transform: 'scale(1.01, 0.99)', offset: 0.75, easing: 'ease-in-out'},
    {transform: 'scale(1, 1)'}
  ];
  const HOP = [
    {transform: 'translateY(0) scale(1, 1)', easing: 'ease-out'},
    {transform: 'translateY(0) scale(1.04, 0.95)', offset: 0.15, easing: 'cubic-bezier(.2,.7,.3,1)'},
    {transform: 'translateY(-7%) scale(0.98, 1.03)', offset: 0.45, easing: 'cubic-bezier(.5,0,.8,.4)'},
    {transform: 'translateY(0) scale(1.03, 0.97)', offset: 0.75, easing: 'ease-out'},
    {transform: 'translateY(0) scale(1, 1)'}
  ];
  const CROP_UNDER = 60;
  let uid = 0;
  const live = new Set(), all = new Set();

  // The portrait crop zooms the tile so the head, wreath and torch fill the box: the crop square is 230px of
  // the 360px tile, so the sprite is 360/230 = 156.5% of the box; its top comes from the look (--mc-cy).
  const CSS = `
.mc{position:relative;display:inline-block;width:var(--mc-size,64px);height:var(--mc-size,64px);line-height:0;vertical-align:middle;flex:none}
.mc[data-crop]{overflow:hidden;border-radius:inherit}
.mc-sq,.mc-sway,.mc-lean{position:absolute;inset:0;transform-origin:50% 92%}
.mc-spr{position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:50% 92%}
.mc[data-crop] .mc-spr{width:156.5%;height:156.5%;left:-26.1%;top:var(--mc-cy,-12.2%)}
.mc-l{position:absolute;inset:0;background-size:300% 300%;background-repeat:no-repeat}
.mc-flame{position:absolute;left:var(--mc-fx,26.7%);top:var(--mc-fy,18.6%);width:22%;height:22%;margin:-11% 0 0 -11%;border-radius:50%;pointer-events:none;
  background:radial-gradient(closest-side,rgba(255,196,92,.55),rgba(255,170,60,.18) 55%,rgba(255,160,50,0));opacity:.55;transition:width .5s,height .5s,margin .5s,top .5s}
.mc[data-mood="celebrating"] .mc-flame,.mc[data-mood="excited"] .mc-flame{top:calc(var(--mc-fy,18.6%) - 3.1%);width:30%;height:30%;margin:-15% 0 0 -15%;opacity:.8}
.mc:not(.mc-still) .mc-spr{animation:mcBreathe 4.8s infinite;animation-delay:var(--mc-phase)}
.mc:not(.mc-still)[data-state="rest"] .mc-spr{animation-duration:7.4s}
.mc:not(.mc-still)[data-state="recovery"] .mc-spr{animation-duration:6s}
.mc:not(.mc-still) .mc-sway{animation:mcSway 11.3s ease-in-out infinite;animation-delay:var(--mc-phase)}
.mc:not(.mc-still) .mc-flame{animation:mcGlow 2.3s ease-in-out infinite alternate,mcFlick 1.37s ease-in-out infinite alternate;animation-delay:var(--mc-phase)}
.mc-still .mc-flame{display:none}
/* breathing: a quicker inhale that lifts the chest, a short hold, a longer exhale, then a pause */
@keyframes mcBreathe{0%{transform:translateY(0) scale(1,1);animation-timing-function:cubic-bezier(.33,0,.4,1)}
  36%{transform:translateY(-.5%) scale(1.009,1.024);animation-timing-function:linear}
  44%{transform:translateY(-.5%) scale(1.009,1.024);animation-timing-function:cubic-bezier(.45,0,.55,1)}
  88%,100%{transform:translateY(0) scale(1,1)}}
/* weight shifting from foot to foot, on a period that never lines up with the breath */
@keyframes mcSway{0%,100%{transform:rotate(0)}27%{transform:rotate(.7deg)}61%{transform:rotate(-.5deg)}83%{transform:rotate(.25deg)}}
@keyframes mcGlow{0%{opacity:.46}23%{opacity:.6}41%{opacity:.52}68%{opacity:.66}100%{opacity:.55}}
@keyframes mcFlick{0%{transform:scale(1)}33%{transform:scale(1.05,1.08)}58%{transform:scale(.97,.99)}100%{transform:scale(1.03,1.05)}}
@media (prefers-reduced-motion: reduce){.mc *,.mc{animation:none!important;transition:none!important}}
`;
  function injectCSS(){
    if (document.getElementById('mc-css')) return;
    const s = document.createElement('style'); s.id = 'mc-css'; s.textContent = CSS; document.head.appendChild(s);
    preload(current);
  }
  // fetch both sheets up front so the first reaction never waits on the network
  const preloaded = new Set();
  function preload(look){
    if (preloaded.has(look)) return; preloaded.add(look);
    const s = srcOf(look); [s.dir].forEach(u => { const i = new Image(); i.decoding = 'async'; i.src = u; });
  }
  function dress(wrap, look){
    const L = LOOKS[look], s = srcOf(look);
    wrap.dataset.look = look;
    wrap.style.setProperty('--mc-fx', L.fx + '%'); wrap.style.setProperty('--mc-fy', L.fy + '%'); wrap.style.setProperty('--mc-cy', L.cy + '%');
    wrap.querySelectorAll('.mc-dir').forEach(d => d.style.backgroundImage = `url(${s.dir})`);
  }
  const cell = i => `${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%`;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---- springs: one frame loop moves every figure that is still settling, then stops ----
  const moving = new Set(); let raf = 0, lastT = 0;
  function kick(a){ if (!a || reduce.matches) return; moving.add(a); if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now){
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    moving.forEach(a => { if (!a._step(dt)) moving.delete(a); });
    raf = moving.size ? requestAnimationFrame(tick) : 0;
  }

  function create(host, o){
    o = o || {};
    if (!host) return null;
    if (host._mc) return host._mc;
    injectCSS();
    ++uid;
    const still = !!o.still;
    const wrap = document.createElement('span');
    wrap.className = 'mc' + (still ? ' mc-still' : '');
    wrap.style.setProperty('--mc-size', (o.size || 64) + 'px');
    wrap.style.setProperty('--mc-phase', (-Math.random() * 5).toFixed(2) + 's');
    const dirs = `<span class="mc-l mc-dir" style="background-position:${cell(4)};opacity:1"></span>`;   // one drawing; it never swaps
    wrap.innerHTML = `<span class="mc-sq"><span class="mc-sway"><span class="mc-lean"><span class="mc-spr">
      ${dirs}
      <span class="mc-flame"></span></span></span></span></span>`;
    const fixed = LOOKS[o.look] ? o.look : null;
    if (fixed) preload(fixed);
    dress(wrap, fixed || current);
    if (o.label) { wrap.setAttribute('role', 'img'); wrap.setAttribute('aria-label', o.label); }
    else wrap.setAttribute('aria-hidden', 'true');
    host.appendChild(wrap);

    const sq = wrap.querySelector('.mc-sq'), leanEl = wrap.querySelector('.mc-lean');
    // springs: gaze x/y in [-1, 1] across the 3x3 grid; lean x (%) and tilt (deg). k is stiffness, c damping.
    const mk = (k, c) => ({v: 0, t: 0, vel: 0, k, c});
    const S = {gx: mk(70, 12.5), gy: mk(70, 12.5), lx: mk(55, 9.5), lr: mk(55, 9)};
    let base = 'idle', seq = [], seqTimer = 0, wanderTimer = 0, gestT = [], hover = false;
    let extra = {x: 0, r: 0}, lastOp = '';

    // mix up to four neighbouring head turns by bilinear weight; stacked in DOM order, each layer's opacity is its
    // share of the weight so far, which gives an exact weighted blend with the first active layer fully opaque
    // one painted drawing, moved as a whole: he turns toward the gaze in a shallow perspective, leans and tilts
    function render(){
      const gx = clamp(S.gx.v, -1.2, 1.2), gy = clamp(S.gy.v, -1.2, 1.2);
      // follow-through: while turning he stretches a touch in the direction of travel and his top lags behind
      const vx = clamp(S.gx.vel, -6, 6), vy = clamp(S.gy.vel, -6, 6), sp = Math.min(1, Math.hypot(vx, vy) / 6);
      leanEl.style.transform = `perspective(560px) translateX(${S.lx.v.toFixed(3)}%) translateY(${(sp * -1.2).toFixed(3)}%) rotateY(${(gx * 9).toFixed(2)}deg) rotateX(${(-gy * 5).toFixed(2)}deg) rotate(${(S.lr.v - vx * .35).toFixed(3)}deg) skewX(${(-vx * .5).toFixed(3)}deg) scale(${(1 + sp * .012).toFixed(4)}, ${(1 - sp * .01).toFixed(4)})`;
    }
    // where everything is heading
    let gaze = {x: 0, y: 0};
    function aim(){
      const g = base === 'idle' ? gaze : {x: 0, y: base === 'rest' ? .5 : base === 'celebration' ? -.4 : 0};
      S.gx.t = g.x; S.gy.t = g.y;
      S.lx.t = g.x * 1.5 + extra.x; S.lr.t = g.x * 1.6 + g.y * .4 + extra.r;
      if (reduce.matches || still) { Object.values(S).forEach(s => { s.v = s.t; s.vel = 0; }); render(); return; }
      kick(api);
    }
    function paint(){
      const r = seq[0];
      wrap.dataset.state = base;
      wrap.dataset.mood = r ? r[0] : (hover && base === 'idle' ? 'happy' : (POSE[base] || 'idle'));   // for the flame's glow only
    }
    function step(){
      clearTimeout(seqTimer); seqTimer = 0; paint();
      if (seq.length) seqTimer = setTimeout(() => { seq.shift(); step(); }, seq[0][1]);
    }
    function play(list){ seq = list.slice(); step(); }
    function gesture(frames){
      gestT.forEach(clearTimeout); gestT = [];
      let at = 0;
      frames.forEach(([ms, e]) => { at += ms; gestT.push(setTimeout(() => { extra = {x: 0, r: 0, ...e}; aim(); }, at)); });
      gestT.push(setTimeout(() => { extra = {x: 0, r: 0}; aim(); }, at + 260));
    }
    // with no pointer about (touch screens, or a still mouse) he looks around on his own
    function wander(){
      clearTimeout(wanderTimer);
      if (still || reduce.matches) return;
      wanderTimer = setTimeout(() => {
        if (wrap.isConnected && !document.hidden && base === 'idle' && !seq.length && !hover) {
          if (Date.now() - lastMove > 4000) gaze = Math.random() < .4 ? {x: 0, y: 0} : {x: rand(-1, 1), y: rand(-.8, .8)};
          else gaze = {x: clamp(gaze.x + rand(-.12, .12), -1, 1), y: clamp(gaze.y + rand(-.08, .08), -1, 1)};   // small drift
          aim();
        }
        wander();
      }, rand(2600, 5600));
    }

    const api = {
      el: wrap,
      get state(){ return base; },
      setState(s){ base = STATES.includes(s) ? s : 'idle'; if (!seq.length) paint(); aim(); },
      setMood(m){ api.setState(MOOD[m] || m); },
      react(kind){
        const r = REACT[kind]; if (!r || still) return;
        play(r(base));
        if (reduce.matches) return;
        if (kind === 'celebrate') { if (sq.animate) sq.animate(HOP, {duration: 1100, easing: 'linear'}); }
        if (kind === 'greet' || kind === 'wave') gesture([[0, {r: -2.4}], [200, {r: 1.6}], [200, {r: -1.2}], [200, {r: .6}]]);
        if (kind === 'talk') gesture([[0, {r: 1.8, x: .4}], [260, {r: -.6}], [260, {r: 1}]]);
        if (kind === 'boop') { if (sq.animate) sq.animate(SQUASH, {duration: 420, easing: 'linear'}); gesture([[0, {r: -1.6}], [180, {r: .6}]]); }
      },
      // the pointer sets a gaze that grows with distance and reaches the corners on the diagonals,
      // so the head turns by degrees through the blended cells rather than jumping between them
      look(x, y){
        if (still || base !== 'idle') return;
        const b = wrap.getBoundingClientRect(); if (!b.width) return;
        if (b.bottom < -200 || b.top > innerHeight + 200) return;
        const dx = x - (b.left + b.width / 2), dy = y - (b.top + b.height * (wrap.dataset.crop != null ? .45 : .32));
        const d = Math.hypot(dx, dy);
        const dead = Math.max(24, b.width * .45), n = clamp((d - dead) / Math.max(140, b.width * 2.2), 0, 1);
        if (!n) gaze = {x: 0, y: 0};
        else { const cx = dx / d, cy = dy / d, s = 1 / Math.max(Math.abs(cx), Math.abs(cy)); gaze = {x: cx * s * n, y: cy * s * n}; }
        aim();
      },
      _step(dt){
        let busy = false;
        Object.values(S).forEach(s => {
          s.vel += ((s.t - s.v) * s.k - s.vel * s.c) * dt; s.v += s.vel * dt;
          if (Math.abs(s.t - s.v) > .002 || Math.abs(s.vel) > .005) busy = true; else { s.v = s.t; s.vel = 0; }
        });
        render();
        return busy && wrap.isConnected;
      },
      destroy(){ clearTimeout(seqTimer); clearTimeout(wanderTimer); gestT.forEach(clearTimeout); if (ro) ro.disconnect(); moving.delete(api); live.delete(api); all.delete(api); wrap.remove(); host._mc = null; }
    };
    api.fixedLook = fixed;
    all.add(api);

    // size decides between the full figure and the portrait; CSS may override --mc-size at breakpoints
    const sizeUp = () => { const w = wrap.getBoundingClientRect().width || o.size || 64; if (w < CROP_UNDER) wrap.dataset.crop = ''; else delete wrap.dataset.crop; };
    const ro = 'ResizeObserver' in window ? new ResizeObserver(sizeUp) : null;
    if (ro) ro.observe(wrap); else sizeUp();

    if (!still) {
      const target = host.closest('button') || host;
      target.addEventListener('pointerdown', () => api.react('boop'));
      if (fine.matches) {
        target.addEventListener('pointerenter', () => { hover = true; if (!seq.length) paint(); });
        target.addEventListener('pointerleave', () => { hover = false; if (!seq.length) paint(); });
      }
      live.add(api);
      wander();
    }
    api.setState(o.state || MOOD[o.mood] || o.mood || 'idle');
    host._mc = api;
    return api;
  }

  let praf = 0, px = 0, py = 0, lastMove = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !fine.matches) return;
    px = e.clientX; py = e.clientY; lastMove = Date.now();
    if (!praf) praf = requestAnimationFrame(() => { praf = 0; live.forEach(a => { if (a.el.isConnected) a.look(px, py); }); });
  }, {passive: true});
  addEventListener('scroll', () => { if (lastMove && Date.now() - lastMove < 4000) live.forEach(a => { if (a.el.isConnected) a.look(px, py); }); }, {passive: true});

  function setLook(look){
    if (!LOOKS[look] || look === current) return;
    current = look;
    try { localStorage.setItem(LOOK_KEY, look); } catch (e) {}
    preload(look);
    all.forEach(a => { if (!a.fixedLook) dress(a.el, look); });
    dispatchEvent(new CustomEvent('myo:look', {detail: look}));
  }

  window.MyoCompanion = {create, setLook, get look(){ return current; }, LOOKS, STATES, FACES};
})();
