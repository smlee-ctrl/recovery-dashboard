import {useCallback, useEffect, useRef, useState} from 'react';
import {applyTransform, clampPan, defaultTransform, DRAG_THRESHOLD, MAX_SCALE, minScale, viewSize, zoomAt} from './cnsViewport.js';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useCNSViewport(mode) {
  const viewportRef = useRef(null);
  const worldRef = useRef(null);
  const stateRef = useRef({scale: 1, tx: 0, ty: 0});
  const dragRef = useRef(null);
  const pointersRef = useRef(new Map());
  const pinchRef = useRef(null);
  const movedRef = useRef(false);
  const userMovedRef = useRef(false);
  const modeRef = useRef(mode);
  const [scaleLabel, setScaleLabel] = useState('100%');
  const [dragging, setDragging] = useState(false);
  modeRef.current = mode;

  const measure = () => {
    const node = viewportRef.current;
    return node ? {vw: node.clientWidth, vh: node.clientHeight} : {vw: 0, vh: 0};
  };

  const commit = useCallback((next, animate) => {
    stateRef.current = next;
    const world = worldRef.current;
    if (world) {
      world.style.transition = animate && !reduced() ? 'transform .28s cubic-bezier(.2,.7,.2,1)' : 'none';
      applyTransform(world, next);
    }
    setScaleLabel(Math.round(next.scale * 100) + '%');
  }, []);

  const resetView = useCallback((animate = true) => {
    const {vw, vh} = measure();
    if (!vw || !vh) return;
    userMovedRef.current = false;
    commit(defaultTransform(vw, vh, modeRef.current), animate);
  }, [commit]);

  const zoomBy = useCallback((factor, origin) => {
    const {vw, vh} = measure();
    if (!vw || !vh) return;
    const px = origin ? origin.x : vw / 2;
    const py = origin ? origin.y : vh / 2;
    userMovedRef.current = true;
    commit(zoomAt(stateRef.current, stateRef.current.scale * factor, px, py, vw, vh, modeRef.current), true);
  }, [commit]);

  useEffect(() => {
    resetView(false);
    const node = viewportRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const {vw, vh} = measure();
      if (!vw || !vh) return;
      if (!userMovedRef.current) {
        commit(defaultTransform(vw, vh, modeRef.current), false);
        return;
      }
      const size = viewSize(modeRef.current);
      const scale = Math.max(minScale(vw, vh, size), Math.min(MAX_SCALE, stateRef.current.scale));
      const pan = clampPan(stateRef.current.tx, stateRef.current.ty, scale, vw, vh, size);
      commit({scale, tx: pan.tx, ty: pan.ty}, false);
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, [mode, commit, resetView]);

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;

    const onWheel = event => {
      event.preventDefault();
      const rect = node.getBoundingClientRect();
      const factor = event.deltaY < 0 ? 1.08 : 1 / 1.08;
      const {vw, vh} = measure();
      userMovedRef.current = true;
      commit(zoomAt(stateRef.current, stateRef.current.scale * factor, event.clientX - rect.left, event.clientY - rect.top, vw, vh, modeRef.current), false);
    };

    const onPointerDown = event => {
      if (event.button != null && event.button !== 0) return;
      pointersRef.current.set(event.pointerId, {x: event.clientX, y: event.clientY});
      if (pointersRef.current.size === 2) {
        const pts = [...pointersRef.current.values()];
        const rect = node.getBoundingClientRect();
        pinchRef.current = {
          dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
          scale: stateRef.current.scale,
          cx: (pts[0].x + pts[1].x) / 2 - rect.left,
          cy: (pts[0].y + pts[1].y) / 2 - rect.top
        };
        dragRef.current = null;
        movedRef.current = true;
        userMovedRef.current = true;
        setDragging(true);
        return;
      }
      dragRef.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        tx: stateRef.current.tx,
        ty: stateRef.current.ty,
        dragging: false
      };
      movedRef.current = false;
    };

    const onPointerMove = event => {
      if (pointersRef.current.has(event.pointerId)) {
        pointersRef.current.set(event.pointerId, {x: event.clientX, y: event.clientY});
      }
      if (pinchRef.current && pointersRef.current.size >= 2) {
        const pts = [...pointersRef.current.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchRef.current.dist > 0) {
          const {vw, vh} = measure();
          const nextScale = pinchRef.current.scale * (dist / pinchRef.current.dist);
          commit(zoomAt(stateRef.current, nextScale, pinchRef.current.cx, pinchRef.current.cy, vw, vh, modeRef.current), false);
        }
        event.preventDefault();
        return;
      }
      const drag = dragRef.current;
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      if (!drag.dragging) {
        drag.dragging = true;
        movedRef.current = true;
        userMovedRef.current = true;
        setDragging(true);
        node.setPointerCapture(event.pointerId);
      }
      event.preventDefault();
      const {vw, vh} = measure();
      const size = viewSize(modeRef.current);
      const pan = clampPan(drag.tx + dx, drag.ty + dy, stateRef.current.scale, vw, vh, size);
      const next = {scale: stateRef.current.scale, tx: pan.tx, ty: pan.ty};
      stateRef.current = next;
      if (worldRef.current) {
        worldRef.current.style.transition = 'none';
        applyTransform(worldRef.current, next);
      }
    };

    const endDrag = event => {
      if (event) pointersRef.current.delete(event.pointerId);
      if (pointersRef.current.size < 2) pinchRef.current = null;
      const drag = dragRef.current;
      if (!drag || (event && drag.id !== event.pointerId)) {
        if (pointersRef.current.size === 0) setDragging(false);
        return;
      }
      dragRef.current = null;
      setDragging(false);
      setScaleLabel(Math.round(stateRef.current.scale * 100) + '%');
    };

    node.addEventListener('wheel', onWheel, {passive: false});
    node.addEventListener('pointerdown', onPointerDown);
    node.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    return () => {
      node.removeEventListener('wheel', onWheel);
      node.removeEventListener('pointerdown', onPointerDown);
      node.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };
  }, [commit]);

  return {
    viewportRef,
    worldRef,
    scaleLabel,
    dragging,
    movedRef,
    resetView,
    zoomIn: () => zoomBy(1.18),
    zoomOut: () => zoomBy(1 / 1.18)
  };
}
