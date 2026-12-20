import React, {useEffect, useId, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {CNSExplorer} from './cns/CNSExplorer.jsx';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function SectionHeader({title, description, action, expanded, onToggle}) {
  return (
    <header className="ah-head">
      <div>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      <div className="ah-head-act">
        {action || null}
        {onToggle ? (
          <button type="button" className="ah-quiet" aria-expanded={expanded} onClick={onToggle}>
            {expanded ? 'Hide details' : 'Show details'}
          </button>
        ) : null}
      </div>
    </header>
  );
}

export function DashboardSection({children, className}) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || reduced()) { node && node.classList.add('is-in'); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, {threshold: 0.12});
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return <section ref={ref} className={'ah-section ah-reveal' + (className ? ' ' + className : '')}>{children}</section>;
}

export function Accordion({title, children, defaultOpen, id}) {
  const [open, setOpen] = useState(!!defaultOpen);
  const panelId = useId();
  return (
    <div className={'ah-acc' + (open ? ' is-open' : '')}>
      <button type="button" className="ah-acc-btn" aria-expanded={open} aria-controls={panelId} id={id} onClick={() => setOpen(v => !v)}>
        <span>{title}</span>
        <svg className="ah-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 10 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      <div className="ah-acc-panel" id={panelId} role="region" aria-labelledby={id} hidden={!open && reduced()}>
        <div className="ah-acc-inner">{children}</div>
      </div>
    </div>
  );
}

export function AccordionGroup({items, multiple}) {
  const [open, setOpen] = useState(() => items.filter(i => i.defaultOpen).map(i => i.id));
  return (
    <div className="ah-acc-group">
      {items.map(item => {
        const isOpen = open.includes(item.id);
        return (
          <div key={item.id} className={'ah-acc' + (isOpen ? ' is-open' : '')}>
            <button type="button" className="ah-acc-btn" aria-expanded={isOpen} aria-controls={item.id + '-panel'} onClick={() => {
              setOpen(cur => multiple ? (cur.includes(item.id) ? cur.filter(x => x !== item.id) : cur.concat(item.id)) : (cur.includes(item.id) ? [] : [item.id]));
            }}>
              <span>{item.title}</span>
              <svg className="ah-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 10 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
            <div className="ah-acc-panel" id={item.id + '-panel'} role="region">
              <div className="ah-acc-inner">{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function useCount(value) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (value == null || reduced()) { setShown(value); return; }
    const from = typeof shown === 'number' ? shown : 0;
    const start = performance.now();
    let raf = 0;
    const tick = now => {
      const t = Math.min(1, (now - start) / 520);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(from + (value - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return shown;
}

export function ReadinessHero({value, label, interpretation, status, actionLabel, onAction}) {
  const shown = useCount(value);
  const pct = value == null ? 0 : Math.max(0, Math.min(100, value));
  const dots = useMemo(() => Array.from({length: 48}, (_, i) => {
    const a = (i / 48) * Math.PI * 2 - Math.PI / 2;
    return {x: 70 + Math.cos(a) * 54, y: 70 + Math.sin(a) * 54, on: i / 48 <= pct / 100};
  }), [pct]);
  return (
    <DashboardSection className="ah-hero">
      <div className="ah-ring" role="img" aria-label={(value == null ? 'No readiness score' : value + ' percent readiness')}>
        <svg viewBox="0 0 140 140">
          {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.on ? 2.4 : 1.6} className={d.on ? 'on' : ''} style={{transitionDelay: reduced() ? '0ms' : (i * 8) + 'ms'}} />)}
        </svg>
        <div className="ah-ring-num">
          <strong>{shown == null ? '—' : shown}</strong>
          <span>{value == null ? '' : '%'}</span>
        </div>
      </div>
      <div className="ah-hero-copy">
        <p className="ah-kicker">{label || 'Readiness'}</p>
        <h2>{status || (value == null ? 'No score yet' : 'Today')}</h2>
        <p>{interpretation}</p>
        {actionLabel ? <button type="button" className="ah-primary" onClick={onAction}>{actionLabel}</button> : null}
      </div>
    </DashboardSection>
  );
}

export function MetricCard({title, value, unit, status, trend, detail}) {
  const [open, setOpen] = useState(false);
  return (
    <article className="ah-metric">
      <p className="ah-kicker">{title}</p>
      <p className="ah-metric-val"><strong>{value == null || value === '' ? '—' : value}</strong>{unit ? <span>{unit}</span> : null}</p>
      {status ? <p className="ah-status">{status}</p> : null}
      {trend ? <p className="ah-trend">{trend}</p> : null}
      {detail ? (
        <>
          <button type="button" className="ah-quiet" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? 'Less' : 'More'}</button>
          {open ? <p className="ah-detail">{detail}</p> : null}
        </>
      ) : null}
    </article>
  );
}

export function InsightCard({title, body, source, actionLabel, onAction}) {
  return (
    <article className="ah-insight">
      <h3>{title}</h3>
      <p>{body}</p>
      {source ? <p className="ah-source">{source}</p> : null}
      {actionLabel ? <button type="button" className="ah-quiet" onClick={onAction}>{actionLabel}</button> : null}
    </article>
  );
}

export function TrendChart({title, points, unit}) {
  const w = 560, h = 180, pad = 28;
  const vals = (points || []).map(p => p.v).filter(v => v != null);
  const min = vals.length ? Math.min(...vals) : 0;
  const max = vals.length ? Math.max(...vals) : 1;
  const span = Math.max(1, max - min);
  const coords = (points || []).map((p, i) => {
    const x = pad + (points.length < 2 ? 0 : i / (points.length - 1) * (w - pad * 2));
    const y = p.v == null ? null : h - pad - ((p.v - min) / span) * (h - pad * 2);
    return {x, y, ...p};
  });
  const line = coords.filter(c => c.y != null).map((c, i) => (i ? 'L' : 'M') + c.x.toFixed(1) + ' ' + c.y.toFixed(1)).join(' ');
  const [hover, setHover] = useState(null);
  return (
    <figure className="ah-chart">
      <figcaption>{title}</figcaption>
      {vals.length < 2 ? <p className="ah-empty">Not enough days to draw a trend.</p> : (
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
          <line x1={pad} x2={w - pad} y1={h - pad} y2={h - pad} className="ah-axis" />
          <path d={line} className="ah-line" />
          {coords.map((c, i) => c.y == null ? null : (
            <circle key={i} cx={c.x} cy={c.y} r={hover === i ? 5 : 3.2} className="ah-dot" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} />
          ))}
        </svg>
      )}
      {hover != null && coords[hover] ? <p className="ah-hover">{coords[hover].label}: {coords[hover].v}{unit ? ' ' + unit : ''}</p> : null}
    </figure>
  );
}

export function MentalCheckInCard({value, onSave, saved}) {
  const [draft, setDraft] = useState(value || {motivation: 0, confidence: 0, focus: 0, stress: 0, mental_fatigue: 0});
  const rows = [['motivation', 'Motivation'], ['confidence', 'Confidence'], ['focus', 'Focus'], ['stress', 'Stress'], ['mental_fatigue', 'Mental fatigue']];
  return (
    <article className="ah-check">
      <SectionHeader title="Mental readiness" description="A short check-in. These ratings are yours, not a diagnosis." />
      {rows.map(([key, label]) => (
        <div className="ah-scale" key={key}>
          <span>{label}</span>
          <div role="group" aria-label={label}>
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} type="button" aria-pressed={draft[key] === n} onClick={() => setDraft(d => ({...d, [key]: n}))}>{n}</button>
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="ah-primary" onClick={() => onSave && onSave(draft)}>Save check-in</button>
      {saved ? <p className="ah-source">{saved}</p> : null}
    </article>
  );
}

function Home({model}) {
  const [saved, setSaved] = useState('');
  return (
    <div className="ah-home">
      <CNSExplorer metrics={model.cnsMetrics} />
      <div className="ah-home-side">
        <ReadinessHero
          value={model.recovery}
          label="Today"
          status={model.status}
          interpretation={model.interpretation}
          actionLabel={model.actionLabel}
          onAction={model.onAction}
        />
        <div className="ah-metrics">
          {(model.metrics || []).map(m => <MetricCard key={m.title} {...m} />)}
        </div>
        <div className="ah-split">
          <InsightCard title="What is influencing recovery" body={model.influence} source={model.influenceSource} />
          <MentalCheckInCard value={model.checkin} saved={saved} onSave={async draft => {
            const msg = model.onCheckin ? await model.onCheckin(draft) : '';
            setSaved(msg || 'Check-in saved.');
          }} />
        </div>
        <DashboardSection>
          <SectionHeader title="More detail" description="Secondary metrics and recent history." />
          <AccordionGroup items={[
            {id: 'trend', title: 'Recovery trend', content: <TrendChart title="Recovery, last 14 days" points={model.trend || []} unit="%" />},
            {id: 'cns', title: 'Nervous system estimate', content: <p>{model.cnsDetail || 'No nervous system estimate for this day.'}</p>},
            {id: 'next', title: 'What to do next', content: <p>{model.nextDetail || model.interpretation}</p>}
          ]} />
        </DashboardSection>
      </div>
    </div>
  );
}

const roots = new WeakMap();
export function mountDashboard(host, model) {
  if (!host) return;
  let root = roots.get(host);
  if (!root) { root = createRoot(host); roots.set(host, root); }
  root.render(<Home model={model} />);
}

if (typeof window !== 'undefined') window.MyoDashboard = {mountDashboard, ReadinessHero, MetricCard, Accordion, AccordionGroup, MentalCheckInCard, InsightCard, TrendChart, SectionHeader, DashboardSection, CNSExplorer};
