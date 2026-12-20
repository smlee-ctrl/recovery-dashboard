import React from 'react';

export function CNSControls({mode, onMode, onZoomIn, onZoomOut, onReset, scaleLabel}) {
  return (
    <div className="cns-controls">
      <div className="cns-views" role="group" aria-label="Anatomical view">
        <button type="button" aria-pressed={mode === 'brain'} onClick={() => onMode('brain')}>Brain</button>
        <button type="button" aria-pressed={mode === 'full'} onClick={() => onMode('full')}>Full CNS</button>
      </div>
      <div className="cns-zoom" role="group" aria-label="Zoom">
        <button type="button" onClick={onZoomOut} aria-label="Zoom out">Zoom out</button>
        <button type="button" onClick={onReset} aria-label="Reset view">Reset</button>
        <button type="button" onClick={onZoomIn} aria-label="Zoom in">Zoom in</button>
        <span className="cns-zoom-val" aria-live="polite">{scaleLabel}</span>
      </div>
    </div>
  );
}
