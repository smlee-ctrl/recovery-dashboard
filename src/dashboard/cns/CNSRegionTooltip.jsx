import React from 'react';

export function CNSRegionTooltip({region, x, y, visible}) {
  if (!region || !visible) return null;
  return (
    <div
      className="cns-tip"
      style={{transform: 'translate(' + Math.round(x + 14) + 'px,' + Math.round(y + 16) + 'px)'}}
      role="status"
    >
      <strong>{region.name}</strong>
      <span>{region.role}</span>
    </div>
  );
}
