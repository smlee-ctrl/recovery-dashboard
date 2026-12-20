import React from 'react';
import {CNSRegion} from './CNSRegion.jsx';
import {BRAIN_IMAGE, CONTOURS_SRC, SPINAL_PATH} from './cnsRegions.js';
import {viewSize} from './cnsViewport.js';

function SpinalArt() {
  return (
    <g className="cns-spine" aria-hidden="true">
      <path d="M560 848 C590 900 640 930 700 938 C780 948 860 980 910 1048 L910 1180 L430 1180 L430 1040 C470 980 520 920 560 848 Z" fill="#e4ebf2" />
      <path d={SPINAL_PATH} fill="none" stroke="#7eb7d4" strokeWidth="18" strokeLinecap="round" />
      <path d={SPINAL_PATH} fill="none" stroke="#d7eef8" strokeWidth="7" strokeLinecap="round" />
    </g>
  );
}

export function CNSVisualization({
  mode,
  regions,
  hovered,
  selected,
  dragging,
  viewportRef,
  worldRef,
  onHover,
  onSelect,
  onBackground
}) {
  const size = viewSize(mode);
  return (
    <div
      ref={viewportRef}
      className={'cns-viewport' + (dragging ? ' is-dragging' : '')}
      tabIndex={0}
      role="application"
      aria-label="Anatomical viewer. Drag to pan, scroll to zoom, and select a region."
    >
      <img className="cns-contours" src={CONTOURS_SRC} alt="" aria-hidden="true" />
      <div ref={worldRef} className="cns-world" style={{width: size.w, height: size.h}}>
        <svg viewBox={'0 0 ' + size.w + ' ' + size.h} width={size.w} height={size.h} aria-hidden="false">
          <rect width={size.w} height={size.h} fill="#e8eef4" onClick={onBackground} />
          <image href={BRAIN_IMAGE.src} x="0" y="0" width={BRAIN_IMAGE.w} height={BRAIN_IMAGE.h} preserveAspectRatio="none" onClick={onBackground} />
          {mode === 'full' ? <SpinalArt /> : null}
          {regions.map(region => (
            <CNSRegion
              key={region.id}
              region={region}
              hovered={hovered === region.id}
              selected={selected === region.id}
              onHover={onHover}
              onSelect={onSelect}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
