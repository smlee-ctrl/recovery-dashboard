import React from 'react';

export function CNSRegion({region, hovered, selected, onHover, onSelect}) {
  const active = hovered || selected;
  const common = {
    className: 'cns-hit' + (region.path ? ' is-stroke' : '') + (hovered ? ' is-hover' : '') + (selected ? ' is-selected' : ''),
    tabIndex: 0,
    role: 'button',
    'aria-pressed': selected,
    'aria-label': region.name + '. ' + region.role,
    onPointerEnter: event => { if (event.pointerType !== 'touch') onHover(region.id); },
    onPointerLeave: event => { if (event.pointerType !== 'touch') onHover(null); },
    onFocus: () => onHover(region.id),
    onBlur: () => onHover(null),
    onClick: event => {
      event.stopPropagation();
      onSelect(region.id);
    },
    onKeyDown: event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSelect(region.id);
      }
    }
  };

  if (region.path) {
    return (
      <path
        {...common}
        d={region.path}
        fill="none"
        stroke={active ? 'rgba(46, 122, 168, 0.28)' : 'transparent'}
        strokeWidth={region.hitWidth || 34}
        strokeLinecap="round"
      />
    );
  }

  return <path {...common} d={region.d} />;
}
