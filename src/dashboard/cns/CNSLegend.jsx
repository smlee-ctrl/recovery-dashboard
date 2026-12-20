import React from 'react';

export function CNSLegend({regions, selected, hovered, onHover, onSelect}) {
  return (
    <div className="cns-legend" role="listbox" aria-label="Anatomical regions">
      {regions.map(region => (
        <button
          key={region.id}
          type="button"
          role="option"
          aria-selected={selected === region.id}
          className={'cns-legend-item' + (hovered === region.id ? ' is-hover' : '')}
          onPointerEnter={() => onHover(region.id)}
          onPointerLeave={() => onHover(null)}
          onFocus={() => onHover(region.id)}
          onBlur={() => onHover(null)}
          onClick={() => onSelect(region.id)}
        >
          {region.name}
        </button>
      ))}
    </div>
  );
}
