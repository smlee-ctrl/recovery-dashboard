/* Myo motion: rolling digits, the Liquid Glass lens on tabs and the week strip, the glass top bar and glass bottom sheets.
   Small and dependency free. Everything respects prefers-reduced-motion by jumping straight to the end state. */
(function () {
  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const still = () => !!(mq && mq.matches);
  const SPRING = 'cubic-bezier(.3, 1.35, .45, 1)';

  // ---------- rolling digits ----------
  // Each digit is a column holding 0 to 9. The column slides to the new digit. Other characters stay put.
  // memo keeps the last text per key so a re-render with the same value does not roll again.
  const seen = new Map();
  function roll(node, key, text) {
    if (!node) return;
    text = String(text == null ? node.textContent : text).trim();
    if (!/\d/.test(text) || text.length > 14) return;
    // Screens can re-render several times for one change. If this value is already rolling, carry on from where
    // it is instead of restarting or snapping, using a negative transition delay.
    const now = performance.now();
    const last = seen.get(key);
    let from, lag = 0;
    if (last && last.text === text && last.from && now - last.t0 < 1600) { from = last.from; lag = now - last.t0; }
    else {
      const prev = last ? last.text : null;
      from = prev && prev.length === text.length ? prev : text.replace(/\d/g, '0');
      seen.set(key, { text, from: from === text ? null : from, t0: now });
    }
    node.classList.add('odo');
    node.setAttribute('aria-label', text);
    node.textContent = '';
    const moves = [];
    let col = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (!/\d/.test(ch)) {
        const s = document.createElement('span');
        s.className = 'odo-ch';
        s.setAttribute('aria-hidden', 'true');
        s.textContent = ch;
        node.append(s);
        continue;
      }
      const wrap = document.createElement('span');
      wrap.className = 'odo-col';
      wrap.setAttribute('aria-hidden', 'true');
      const strip = document.createElement('span');
      strip.className = 'odo-strip';
      for (let d = 0; d < 10; d++) { const n = document.createElement('span'); n.textContent = String(d); strip.append(n); }
      const start = /\d/.test(from[i]) ? +from[i] : 0;
      const end = +ch;
      strip.style.transform = 'translateY(' + (-start * 10) + '%)';
      wrap.append(strip);
      node.append(wrap);
      if (start !== end) moves.push([strip, end, col]);
      col++;
    }
    if (!moves.length) return;
    if (still()) { moves.forEach(([s, end]) => { s.style.transform = 'translateY(' + (-end * 10) + '%)'; }); return; }
    void node.offsetWidth;
    moves.forEach(([s, end, c]) => {
      s.style.transition = 'transform ' + (620 + c * 70) + 'ms cubic-bezier(.2, .9, .25, 1.08) ' + (-Math.round(lag)) + 'ms';
      s.style.transform = 'translateY(' + (-end * 10) + '%)';
    });
  }
  // Finds every stat on screen and rolls it. scope keeps keys apart between screens.
  const STAT_SEL = '.fg-ring .n b, .fg-metrics b, .fg-hero-n, .fg-kv > b, .fg-drive .r > b, [data-odo]';
  function rollAll(root, scope) {
    if (!root) return;
    root.querySelectorAll(STAT_SEL).forEach((n, i) => {
      if (n.closest('[data-odo-off]')) return;
      roll(n, (scope || '') + ':' + (n.getAttribute('data-odo') || i));
    });
  }

  // ---------- Liquid Glass lens ----------
  // A lens sits behind the selected item. When the selection changes it stretches across both items, then
  // springs onto the new one. Screens re-render from scratch, so the last spot is remembered per key.
  const spots = new Map();
  function spotOf(item, box) {
    const a = item.getBoundingClientRect(), b = box.getBoundingClientRect();
    return { x: a.left - b.left - box.clientLeft, y: a.top - b.top - box.clientTop, w: a.width, h: a.height };
  }
  function place(lensEl, s, kind) {
    lensEl.style.width = s.w + 'px';
    if (kind === 'line') lensEl.style.transform = 'translateX(' + s.x + 'px)';
    else { lensEl.style.height = s.h + 'px'; lensEl.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px)'; }
  }
  function lens(box, opt) {
    if (!box) return null;
    const kind = opt.kind || 'glass';
    const items = Array.from(box.querySelectorAll(opt.items));
    const active = box.querySelector(opt.active);
    let lensEl = box.querySelector(':scope > .fg-lens');
    if (!lensEl) {
      lensEl = document.createElement('span');
      lensEl.className = 'fg-lens ' + (kind === 'line' ? 'is-line' : 'is-glass');
      lensEl.setAttribute('aria-hidden', 'true');
      box.prepend(lensEl);
    }
    box.classList.add('has-lens');
    if (!active) { lensEl.style.opacity = '0'; spots.delete(opt.key); return lensEl; }
    lensEl.style.opacity = '';
    const to = spotOf(active, box);
    const memo = spots.get(opt.key);
    const now = performance.now();
    let from = memo, lag = 0;
    // A re-render right after a change rebuilds the bar. Keep the slide that is already running instead of losing it.
    if (memo && memo.fly && Math.abs(memo.x - to.x) < 1 && Math.abs(memo.w - to.w) < 1 && now - memo.fly.t0 < 700) { from = memo.fly.from; lag = now - memo.fly.t0; }
    const moving = from && (Math.abs(from.x - to.x) > 1 || Math.abs(from.w - to.w) > 1);
    spots.set(opt.key, Object.assign({}, to, moving ? { fly: { from: { x: from.x, y: from.y, w: from.w, h: from.h }, t0: now - lag } } : {}));
    place(lensEl, to, kind);
    if (moving && !still() && lensEl.animate) {
      const left = Math.min(from.x, to.x), right = Math.max(from.x + from.w, to.x + to.w);
      const mid = { x: left, y: to.y, w: right - left, h: to.h };
      const tf = (s, sy) => kind === 'line' ? 'translateX(' + s.x + 'px)' : 'translate(' + s.x + 'px,' + s.y + 'px) scaleY(' + (sy || 1) + ')';
      lensEl.animate([
        { transform: tf(from), width: from.w + 'px' },
        { transform: tf(mid, 0.9), width: mid.w + 'px', offset: 0.42 },
        { transform: tf(to), width: to.w + 'px' }
      ], { duration: 560, easing: SPRING }).currentTime = lag;
    }
    if (opt.drag && !box._lensDrag) bindDrag(box, opt, lensEl);
    box._lensOpt = opt;
    if (window.ResizeObserver && !box._lensRO) {
      box._lensW = box.clientWidth;
      box._lensRO = new ResizeObserver(() => { if (Math.abs(box.clientWidth - box._lensW) >= 1) { box._lensW = box.clientWidth; relens(box); } });
      box._lensRO.observe(box);
    }
    return lensEl;
  }
  // Resizes and orientation changes move the items under a lens. Snap it back onto the selected item with no animation.
  function relens(box) {
    const o = box._lensOpt; if (!o) return;
    const a = box.querySelector(o.active), l = box.querySelector(':scope > .fg-lens');
    if (!a || !l) return;
    if (l.getAnimations) l.getAnimations().forEach((x) => x.cancel());
    const s = spotOf(a, box);
    place(l, s, o.kind || 'glass');
    spots.set(o.key, s);
  }
  let rzFrame = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(rzFrame);
    rzFrame = requestAnimationFrame(() => {
      document.querySelectorAll('.has-lens').forEach(relens);
      // Rolling digits are sized in em and moved in %, so they follow the new type size; finish any roll still running.
      document.querySelectorAll('.odo-strip').forEach((s) => { if (s.style.transition) { s.style.transition = 'none'; void s.offsetWidth; s.style.transition = ''; } });
      topbar();
    });
  });
  // Press and drag: the lens squeezes under your finger, follows it, and lands on the item you let go over.
  function bindDrag(box, opt, lensEl0) {
    box._lensDrag = true;
    let st = null;
    box.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const item = e.target.closest(opt.items);
      if (!item || !box.contains(item)) return;
      st = { x0: e.clientX, moved: false, id: e.pointerId };
      box.classList.add('is-pressed');
    });
    box.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.id) return;
      if (!st.moved && Math.abs(e.clientX - st.x0) < 8) return;
      const lensEl = box.querySelector(':scope > .fg-lens') || lensEl0;
      if (!st.moved) { st.moved = true; try { box.setPointerCapture(e.pointerId); } catch (err) {} box.classList.add('is-dragging'); }
      const b = box.getBoundingClientRect();
      const cur = spots.get(opt.key) || { w: 48, h: lensEl.offsetHeight, y: 0 };
      const x = Math.max(0, Math.min(b.width - cur.w, e.clientX - b.left - cur.w / 2));
      lensEl.style.opacity = '';
      lensEl.style.transform = (opt.kind === 'line') ? 'translateX(' + x + 'px)' : 'translate(' + x + 'px,' + cur.y + 'px) scale(1.06, .94)';
      st.x = e.clientX;
    });
    const end = (e) => {
      if (!st || e.pointerId !== st.id) return;
      const was = st; st = null;
      box.classList.remove('is-pressed', 'is-dragging');
      if (!was.moved) return;
      const items = Array.from(box.querySelectorAll(opt.items));
      let best = null, dist = Infinity;
      items.forEach((it) => { const r = it.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - (was.x || was.x0)); if (d < dist) { dist = d; best = it; } });
      const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      box.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => box.removeEventListener('click', swallow, { capture: true }), 0);
      if (best && best.matches(opt.active)) { lens(box, opt); return; }
      if (best) best.click();
    };
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
  }

  // ---------- glass top bar ----------
  // The bar is clear at the top of the page and turns to glass once content scrolls under it.
  function topbar() {
    const bar = document.querySelector('#fgRoot .fg-topbar');
    if (bar) bar.classList.toggle('is-stuck', window.scrollY > 4);
  }
  addEventListener('scroll', topbar, { passive: true });

  // ---------- glass bottom sheet ----------
  let openSheet = null;
  function sheet(o) {
    if (openSheet) openSheet.close(true);
    const back = document.createElement('div');
    back.className = 'fg-sheet-back';
    const sh = document.createElement('div');
    sh.className = 'fg-sheet';
    sh.setAttribute('role', 'dialog');
    sh.setAttribute('aria-modal', 'true');
    const id = 'fgSheet' + Date.now();
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'fg-sheet-handle';
    handle.setAttribute('aria-label', 'Close');
    const h = document.createElement('h2');
    h.id = id; h.className = 'fg-sheet-title'; h.textContent = o.title || '';
    sh.setAttribute('aria-labelledby', id);
    const body = document.createElement('div');
    body.className = 'fg-sheet-body';
    (Array.isArray(o.body) ? o.body : [o.body]).forEach((n) => n && body.append(n));
    sh.append(handle, h, body);
    const prevFocus = document.activeElement;
    document.body.append(back, sh);
    document.body.classList.add('fg-sheet-open');
    const api = {
      close(now) {
        if (!sh.isConnected) return;
        document.removeEventListener('keydown', onKey);
        document.body.classList.remove('fg-sheet-open');
        sh.classList.remove('open'); back.classList.remove('open');
        const done = () => { sh.remove(); back.remove(); };
        if (now || still()) done(); else setTimeout(done, 320);
        if (openSheet === api) openSheet = null;
        if (prevFocus && prevFocus.focus) try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); api.close(); }
      if (e.key === 'Tab') {
        const f = sh.querySelectorAll('button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    back.onclick = () => api.close();
    handle.onclick = () => api.close();
    // Drag the sheet down by its handle or title to dismiss it.
    let drag = null;
    const down = (e) => { drag = { y0: e.clientY, t0: performance.now(), id: e.pointerId, dy: 0 }; sh.style.transition = 'none'; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {} };
    const move = (e) => { if (!drag || e.pointerId !== drag.id) return; drag.dy = Math.max(0, e.clientY - drag.y0); sh.style.transform = 'translateY(' + drag.dy + 'px)'; };
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const v = drag.dy / Math.max(1, performance.now() - drag.t0);
      const far = drag.dy > 90 || v > 0.6;
      sh.style.transition = ''; sh.style.transform = '';
      const moved = drag.dy > 4; drag = null;
      if (far) api.close();
      else if (moved) { handle.addEventListener('click', (ev) => { ev.stopImmediatePropagation(); ev.preventDefault(); }, { capture: true, once: true }); }
    };
    [handle, h].forEach((n) => { n.addEventListener('pointerdown', down); n.addEventListener('pointermove', move); n.addEventListener('pointerup', up); n.addEventListener('pointercancel', up); });
    requestAnimationFrame(() => requestAnimationFrame(() => { sh.classList.add('open'); back.classList.add('open'); }));
    setTimeout(() => { const f = sh.querySelector('.fg-sheet-body button, .fg-sheet-body a[href]') || handle; try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
    openSheet = api;
    return api;
  }

  window.MyoMotion = { roll, rollAll, lens, topbar, sheet, still };
})();
