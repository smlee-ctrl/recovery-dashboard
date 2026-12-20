import React from 'react';

function reading(label, value) {
  return (
    <div className="cns-read">
      <span>{label}</span>
      <strong>{value == null || value === '' ? 'No data' : value}</strong>
    </div>
  );
}

export function CNSRegionDetails({region, metrics, onDismiss}) {
  if (!region) {
    return (
      <aside className="cns-details is-empty" aria-live="polite">
        <p>Select a region on the illustration, or choose one from the list, to read its role and today’s related Myo readings.</p>
      </aside>
    );
  }

  const m = metrics || {};
  return (
    <aside className="cns-details" aria-live="polite">
      <div className="cns-details-head">
        <div>
          <h3>{region.name}</h3>
          <p>{region.role}</p>
        </div>
        <button type="button" className="cns-dismiss" onClick={onDismiss}>Dismiss</button>
      </div>
      <p className="cns-details-copy">{region.explanation}</p>
      <p className="cns-details-note">{region.accuracyNote}</p>
      <div className="cns-reads">
        {reading('CNS estimate', m.estimate == null ? null : Math.round(m.estimate) + '%')}
        {reading('Recovery', m.recovery == null ? null : Math.round(m.recovery) + '%')}
        {reading('Sleep', m.sleep)}
        {reading('HRV', m.hrv == null ? null : m.hrv + ' ms')}
        {reading('Resting heart rate', m.rhr == null ? null : m.rhr + ' bpm')}
      </div>
      <p className="cns-details-note">These readings describe the day’s wearable and training estimates. Myo does not measure this anatomical region.</p>
    </aside>
  );
}
