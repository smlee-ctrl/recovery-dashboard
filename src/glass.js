/* ---------- liquid glass: one lens shared by the phone tab bar and the intro screens ----------
   MyoGlass.lens(host, opts) puts a glass lens behind the current item of a row (tabs, step dots). When the current
   item changes, the lens travels there: its two edges are separate springs, the leading edge quicker than the
   trailing one, so the lens stretches on the way and settles with a small squish. On the tab bar the lens can also be
   pressed and dragged sideways; letting go over a tab opens it.
   MyoGlass.handoff(fromEl) is the bridge between the two: when the intro closes, its Continue button becomes a drop of
   glass that flies down and lands as the tab bar's lens.
   Everything is decoration over normal buttons (clicks, keys and screen readers work without it), and reduced motion
   turns travel into a jump. */
(function(){
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lenses = new Set();
  const MEM = {};   // last edge positions per key, so a row that is redrawn glides from where its old lens was

  function lens(host, o){
    o = Object.assign({items: 'button', current: el => el.getAttribute('aria-current') === 'page', pad: [0, 0], drag: false}, o);
    if (host.__lq) return host.__lq;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.classList.add('lq-host');
    const L = document.createElement('span'); L.className = 'lq-lens' + (o.cls ? ' ' + o.cls : '') + (o.mesh ? ' lq-meshy' : ''); L.setAttribute('aria-hidden', 'true');
    let meshT = 0;   // a faint neural mesh shows inside the glass while it travels, then fades
    host.insertBefore(L, host.firstChild);
    // edges: x position, velocity, target. top/height follow the item directly.
    const E = {l: {x: 0, v: 0, t: 0}, r: {x: 0, v: 0, t: 0}}, Y = {top: 0, h: 0};
    let raf = 0, last = 0, placed = false, dragging = null, hidden = false, fromMem = false;

    const items = () => [...host.querySelectorAll(o.items)].filter(n => n.offsetParent !== null);
    const rectOf = it => {
      const hb = host.getBoundingClientRect(), b = it.getBoundingClientRect();
      return {l: b.left - hb.left + o.pad[0], r: b.right - hb.left - o.pad[0], top: b.top - hb.top + o.pad[1], h: b.height - 2 * o.pad[1]};
    };
    const cur = () => items().find(o.current);
    function paint(){
      const w = Math.max(4, E.r.x - E.l.x), tw = E.r.t - E.l.t;
      const stretch = Math.max(-.25, Math.min(.6, (w - tw) / Math.max(tw, 1)));
      L.style.transform = 'translate3d(' + E.l.x.toFixed(2) + 'px,' + Y.top.toFixed(2) + 'px,0)';
      L.style.width = w.toFixed(2) + 'px'; L.style.height = Y.h + 'px';
      // squash vertically while stretched, like a drop pulled along
      L.style.setProperty('--lq-sy', (1 - Math.max(0, stretch) * .22).toFixed(3));
      L.style.setProperty('--lq-tilt', (Math.max(-1, Math.min(1, (E.l.v + E.r.v) / 2400))).toFixed(3));
      if (o.key) MEM[o.key] = {l: E.l.x, r: E.r.x, top: Y.top, h: Y.h};
      if (o.mesh) L.style.setProperty('--lq-mx', (-E.l.x * .35).toFixed(1) + 'px');   // the mesh drifts against the travel, like depth inside the glass
    }
    function tick(t){
      const dt = Math.min(32, t - (last || t)) / 1000; last = t;
      if (!dragging) { const it = cur(); if (it) { const R = rectOf(it); E.l.t = R.l; E.r.t = R.r; Y.top = R.top; Y.h = R.h; } }
      const dir = Math.sign((E.l.t + E.r.t) - (E.l.x + E.r.x));
      let moving = false;
      for (const k of ['l', 'r']) {
        const e = E[k], lead = (k === 'r') === (dir > 0) || dragging;
        const K = lead ? 640 : 300, C = lead ? 38 : 27;   // leading edge stiffer, trailing edge lags: the stretch
        const a = -K * (e.x - e.t) - C * e.v; e.v += a * dt; e.x += e.v * dt;
        if (Math.abs(e.x - e.t) > .15 || Math.abs(e.v) > 4) moving = true; else { e.x = e.t; e.v = 0; }
      }
      paint();
      if (o.mesh) { if (moving) { clearTimeout(meshT); L.classList.add('lq-active'); } else meshT = setTimeout(() => L.classList.remove('lq-active'), 260); }
      raf = moving ? requestAnimationFrame(tick) : 0; if (!raf) last = 0;
    }
    function go(snap){
      const it = cur(); L.classList.toggle('lq-none', !it || hidden); if (!it) return;
      const R = rectOf(it); E.l.t = R.l; E.r.t = R.r; Y.top = R.top; Y.h = R.h;
      const m = o.key && MEM[o.key];
      if (!placed && m && !reduce() && (Math.abs(m.l - R.l) > 1 || Math.abs(m.r - R.r) > 1)) { E.l.x = m.l; E.r.x = m.r; E.l.v = E.r.v = 0; placed = true; fromMem = true; paint(); if (!raf) raf = requestAnimationFrame(tick); return; }
      if (snap && fromMem) snap = false;   // the first-frame snap must not cut short a glide from the remembered spot
      if (snap || !placed || reduce()) { E.l.x = R.l; E.r.x = R.r; E.l.v = E.r.v = 0; placed = true; paint(); return; }
      if (!raf) raf = requestAnimationFrame(tick);
    }
    const mo = new MutationObserver(() => go(false));
    mo.observe(host, {subtree: true, attributes: true, attributeFilter: ['aria-current', 'class', 'aria-pressed']});
    const ro = new ResizeObserver(() => go(false)); ro.observe(host);
    // items that change size while the lens travels (the intro's dots widen) keep retargeting until they settle
    host.addEventListener('transitionrun', () => go(false)); host.addEventListener('transitionend', () => go(false));

    // press and drag the lens along the bar (tab bar only); a plain tap still goes to the button underneath
    if (o.drag) {
      host.addEventListener('pointerdown', e => {
        if (e.button) return;
        const it = e.target.closest(o.items); if (!it || !o.current(it)) return;
        dragging = {x0: e.clientX, id: e.pointerId, on: false, w: E.r.t - E.l.t};
        L.classList.add('lq-press');
      });
      host.addEventListener('pointermove', e => {
        if (!dragging || e.pointerId !== dragging.id) return;
        const dx = e.clientX - dragging.x0;
        if (!dragging.on && Math.abs(dx) > 6) { dragging.on = true; host.setPointerCapture(e.pointerId); L.classList.add('lq-drag'); }
        if (!dragging.on) return;
        const hb = host.getBoundingClientRect(), its = items(), first = rectOf(its[0]), lastR = rectOf(its[its.length - 1]);
        const cx = Math.max(first.l + dragging.w / 2, Math.min(lastR.r - dragging.w / 2, e.clientX - hb.left));
        E.l.t = cx - dragging.w / 2; E.r.t = cx + dragging.w / 2;
        its.forEach(n => { const R = rectOf(n); n.classList.toggle('lq-under', cx > R.l && cx < R.r); });
        if (!raf) raf = requestAnimationFrame(tick);
      });
      const end = e => {
        if (!dragging || e.pointerId !== dragging.id) return;
        const was = dragging.on; dragging = null; L.classList.remove('lq-press', 'lq-drag');
        const under = host.querySelector('.lq-under'); items().forEach(n => n.classList.remove('lq-under'));
        if (was) {
          const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); };
          host.addEventListener('click', swallow, {capture: true, once: true}); setTimeout(() => host.removeEventListener('click', swallow, true), 0);
          if (under && !o.current(under)) under.click(); else go(false);
        }
      };
      host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
    }

    const api = {
      el: L, host, update: go,
      rect(){ const hb = host.getBoundingClientRect(); return {left: hb.left + E.l.t, top: hb.top + Y.top, width: E.r.t - E.l.t, height: Y.h}; },
      hide(v){ hidden = v; L.classList.toggle('lq-none', v || !cur()); },
      settle(){ L.classList.remove('lq-land'); void L.offsetWidth; L.classList.add('lq-land'); },
      destroy(){ clearTimeout(meshT); mo.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); L.remove(); host.classList.remove('lq-host'); lenses.delete(api); host.__lq = null; }
    };
    host.__lq = api; lenses.add(api); requestAnimationFrame(() => go(true));
    return api;
  }

  // the intro's Continue button flies down and becomes the tab bar's lens
  function handoff(fromEl){
    const nav = document.querySelector('body:not(.desk-on) .nimbus-nav.lq-host');
    const to = nav && nav.__lq;
    if (!fromEl || !to || reduce()) return;
    const a = fromEl.getBoundingClientRect(); if (!a.width) return;
    const drop = document.createElement('div'); drop.className = 'lq-lens lq-fly'; drop.setAttribute('aria-hidden', 'true');
    drop.innerHTML = '<span class="lq-fly-label"></span>'; drop.firstChild.textContent = fromEl === document.activeElement ? fromEl.textContent.trim() : '';   // keep the label only if that button was the one pressed
    document.body.appendChild(drop); to.hide(true);
    const set = (x, y, w, h, k) => {
      drop.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; drop.style.width = w + 'px'; drop.style.height = h + 'px';
      drop.style.setProperty('--lq-ink', (1 - k).toFixed(3));   // 1 = the dark button, 0 = clear glass
    };
    set(a.left, a.top, a.width, a.height, 0);
    const t0 = performance.now(), D = 620;
    const ease = t => 1 - Math.pow(1 - t, 3);
    const spring = t => 1 - Math.exp(-6.5 * t) * Math.cos(9 * t);   // a little overshoot on landing
    (function fly(t){
      const p = Math.min(1, (t - t0) / D), b = to.rect();
      const k = spring(p), e = ease(p);
      // shrink first, travel on a gentle arc, then widen into the tab
      const w = a.width + (b.width - a.width) * k, h = a.height + (b.height - a.height) * e;
      const cx = (a.left + a.width / 2) + ((b.left + b.width / 2) - (a.left + a.width / 2)) * k;
      const cy = (a.top + a.height / 2) + ((b.top + b.height / 2) - (a.top + a.height / 2)) * e - Math.sin(p * Math.PI) * 26;
      set(cx - w / 2, cy - h / 2, Math.max(24, w), Math.max(24, h), Math.min(1, p * 1.8));
      if (p < 1) requestAnimationFrame(fly);
      else { drop.remove(); to.hide(false); to.update(true); to.settle(); }
    })(t0);
  }

  // intro screens: a lens over the current step dot; re-attached when the dots are redrawn
  function watchOnboarding(root){
    let dots = null;
    const attach = () => {
      const d = root.querySelector('.ob-dots');
      if (d === dots) return;
      if (dots && dots.__lq) dots.__lq.destroy();
      dots = d; if (d) lens(d, {items: '.ob-dot', current: n => n.classList.contains('on'), pad: [-7, 1], cls: 'lq-dots'});
    };
    const mo = new MutationObserver(attach); mo.observe(root, {childList: true, subtree: true}); attach();
    return () => mo.disconnect();
  }

  // phone tab bar
  function wireNav(){
    document.querySelectorAll('.nimbus-nav').forEach(nv => { if (!nv.__lq) lens(nv, {items: '.nimbus-item', drag: true, cls: 'lq-tabs', mesh: true}); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireNav); else wireNav();

  window.MyoGlass = {lens, handoff, watchOnboarding};
})();
