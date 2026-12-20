import React, {useEffect, useMemo, useRef, useState} from 'react';
import {CNSControls} from './CNSControls.jsx';
import {CNSLegend} from './CNSLegend.jsx';
import {CNSRegionDetails} from './CNSRegionDetails.jsx';
import {CNSRegionTooltip} from './CNSRegionTooltip.jsx';
import {CNSVisualization} from './CNSVisualization.jsx';
import {regionById, regionsForView} from './cnsRegions.js';
import {useCNSViewport} from './useCNSViewport.js';

export function CNSExplorer({metrics}) {
  const [mode, setMode] = useState('brain');
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [tip, setTip] = useState({x: 0, y: 0});
  const rootRef = useRef(null);
  const lastTouchRef = useRef(0);
  const viewport = useCNSViewport(mode);
  const hoverRegion = id => {
    if (id && Date.now() - lastTouchRef.current < 700) return;
    setHovered(id);
  };
  const regions = useMemo(() => regionsForView(mode), [mode]);

  useEffect(() => {
    if (selected && !regions.some(region => region.id === selected)) setSelected(null);
  }, [mode, regions, selected]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const onKey = event => {
      if (event.key === 'Escape') {
        setSelected(null);
        setHovered(null);
      }
      if (event.key === '+' || event.key === '=') { event.preventDefault(); viewport.zoomIn(); }
      if (event.key === '-' || event.key === '_') { event.preventDefault(); viewport.zoomOut(); }
      if (event.key === '0') { event.preventDefault(); viewport.resetView(true); }
    };
    node.addEventListener('keydown', onKey);
    return () => node.removeEventListener('keydown', onKey);
  }, [viewport]);

  const selectRegion = id => {
    if (viewport.movedRef.current) return;
    setSelected(id);
    setHovered(null);
  };

  return (
    <section ref={rootRef} className="cns-explorer" aria-labelledby="cns-explorer-title">
      <header className="cns-explorer-head">
        <div>
          <h2 id="cns-explorer-title">Central nervous system</h2>
          <p>Explore the brain illustration. Drag to pan, scroll to zoom, and select a region for its role.</p>
        </div>
        {selected ? <p className="cns-selected-flag">Selected: {regionById(selected).name}</p> : null}
      </header>
      <CNSControls
        mode={mode}
        onMode={next => { setMode(next); setHovered(null); }}
        onZoomIn={viewport.zoomIn}
        onZoomOut={viewport.zoomOut}
        onReset={() => viewport.resetView(true)}
        scaleLabel={viewport.scaleLabel}
      />
      <div
        className="cns-stage"
        onPointerMove={event => {
          const box = event.currentTarget.getBoundingClientRect();
          setTip({x: event.clientX - box.left, y: event.clientY - box.top});
        }}
        onPointerUp={event => {
          if (event.pointerType === 'touch') lastTouchRef.current = Date.now();
          setHovered(null);
        }}
        onPointerCancel={() => setHovered(null)}
      >
        <CNSVisualization
          mode={mode}
          regions={regions}
          hovered={hovered}
          selected={selected}
          dragging={viewport.dragging}
          viewportRef={viewport.viewportRef}
          worldRef={viewport.worldRef}
          onHover={hoverRegion}
          onSelect={selectRegion}
          onBackground={() => { if (!viewport.movedRef.current) setSelected(null); }}
        />
        <CNSRegionTooltip region={regionById(hovered)} x={tip.x} y={tip.y} visible={!!hovered && !viewport.dragging} />
      </div>
      <CNSRegionDetails region={regionById(selected)} metrics={metrics} onDismiss={() => setSelected(null)} />
      <CNSLegend
        regions={regions}
        selected={selected}
        hovered={hovered}
        onHover={hoverRegion}
        onSelect={id => { setSelected(id); setHovered(null); }}
      />
    </section>
  );
}
