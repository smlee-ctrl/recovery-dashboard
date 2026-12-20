export const BRAIN_VIEW = {w: 1264, h: 848};
export const FULL_VIEW = {w: 1264, h: 1180};
export const MAX_SCALE = 2.8;
export const DRAG_THRESHOLD = 6;

export function viewSize(mode) {
  return mode === 'full' ? FULL_VIEW : BRAIN_VIEW;
}

export function fitScale(vw, vh, size) {
  if (!vw || !vh) return 1;
  return Math.min(vw / size.w, vh / size.h);
}

export function minScale(vw, vh, size) {
  return Math.max(0.18, fitScale(vw, vh, size) * 0.92);
}

export function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

export function clampPan(tx, ty, scale, vw, vh, size) {
  const iw = size.w * scale;
  const ih = size.h * scale;
  const keep = Math.min(72, Math.max(36, Math.min(vw, vh) * 0.18));
  const minTx = keep - iw;
  const maxTx = vw - keep;
  const minTy = keep - ih;
  const maxTy = vh - keep;
  return {
    tx: clamp(tx, Math.min(minTx, maxTx), Math.max(minTx, maxTx)),
    ty: clamp(ty, Math.min(minTy, maxTy), Math.max(minTy, maxTy))
  };
}

export function defaultTransform(vw, vh, mode) {
  const size = viewSize(mode);
  const focus = mode === 'full'
    ? {x: 430, y: 90, w: 430, h: 720}
    : {x: 430, y: 88, w: 420, h: 410};
  const pad = 20;
  const scale = clamp(
    Math.min((vw - pad * 2) / focus.w, (vh - pad * 2) / focus.h),
    minScale(vw, vh, size),
    MAX_SCALE
  );
  const tx = (vw - focus.w * scale) / 2 - focus.x * scale;
  const ty = (vh - focus.h * scale) / 2 - focus.y * scale;
  const pan = clampPan(tx, ty, scale, vw, vh, size);
  return {scale, tx: pan.tx, ty: pan.ty};
}

export function zoomAt(state, nextScale, px, py, vw, vh, mode) {
  const size = viewSize(mode);
  const scale = clamp(nextScale, minScale(vw, vh, size), MAX_SCALE);
  const wx = (px - state.tx) / state.scale;
  const wy = (py - state.ty) / state.scale;
  const pan = clampPan(px - wx * scale, py - wy * scale, scale, vw, vh, size);
  return {scale, tx: pan.tx, ty: pan.ty};
}

export function applyTransform(node, state) {
  if (!node) return;
  node.style.transform = 'translate(' + state.tx + 'px,' + state.ty + 'px) scale(' + state.scale + ')';
}
