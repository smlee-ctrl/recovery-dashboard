// React onboarding for Myo, from the Figma file "myo-designs", section "Myo app / Onboarding & sign in"
// (frames Onboarding / 1 Meet Myo … 5 Stress, and Sign in). Built into src/onboard-react.js (npm run build in
// this folder) and loaded by src/onboard.js only on a first visit, so returning users never download React.
// Swipe sideways (or use the arrow keys, the dots or Continue) to move between screens; the ring redraws
// its arc for each signal. The numbers on these screens are a tour of what each screen shows, marked as
// examples, never the visitor's own data.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const R = 102.3, C = 2 * Math.PI * R;   // ring: 220px box, 15.4px stroke, as in Myo/Ring

function Ring({ s, still }) {
  const ref = useRef(null);
  // Myo stands inside the sage ring on the first screen and on sign in (Myo/Character, 156px).
  useEffect(() => {
    if (!s.character || !ref.current || !window.MyoCompanion) return;
    const m = window.MyoCompanion.create(ref.current, { size: 156, label: 'Myo' });
    return () => m && m.destroy && m.destroy();
  }, [s.character]);
  if (s.character) {
    return (
      <div className="ob-ring sage" aria-hidden="true">
        <svg viewBox="0 0 220 220" width="220" height="220"><circle cx="110" cy="110" r="103.4" fill="none" stroke="#91d5b0" strokeWidth="13.2" /></svg>
        <span className="ob-char" ref={ref} />
      </div>
    );
  }
  return (
    <div className="ob-ring" style={{ '--sig': s.color }}>
      <svg viewBox="0 0 220 220" width="220" height="220" aria-hidden="true">
        <circle className="ob-track" cx="110" cy="110" r={R} fill="none" strokeWidth="15.4" />
        <motion.circle className="ob-arc" cx="110" cy="110" r={R} fill="none" strokeWidth="15.4"
          strokeDasharray={C} transform="rotate(-90 110 110)"
          initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - s.arc) }}
          transition={still ? { duration: 0 } : { duration: 0.9, ease: [0.2, 0.8, 0.2, 1], delay: 0.1 }} />
      </svg>
      <div className="ob-centre">
        <span className={'ob-value' + (s.big ? ' big' : '')}>{s.value}</span>
        <span className="ob-label">{s.label}</span>
      </div>
    </div>
  );
}

function Card({ c, color }) {
  return (
    <div className="ob-card">
      <span className="ob-cl">{c.label}</span>
      <span className="ob-cv">{c.value}</span>
      {c.note && <span className="ob-cn">{c.note}</span>}
      {c.bars && (
        <span className="ob-bars" aria-hidden="true">
          {c.bars.map((h, i) => <i key={i} style={{ height: h, background: i === c.bars.length - 1 ? color : undefined }} />)}
        </span>
      )}
    </div>
  );
}

// The source chips on the first screen: WHOOP and Apple Health open their import; the rest are listed only.
function Sources({ api }) {
  const [, tick] = useState(0);
  const [busy, setBusy] = useState({});
  const [msg, setMsg] = useState('');
  useEffect(() => { api.onSync(() => { tick(t => t + 1); setBusy({}); }); }, []);
  return (
    <>
      <div className="ob-chips">
        {api.sources.map(src => {
          if (!src.id) return <span key={src.name} className="ob-chip">{src.name}</span>;
          const on = api.has(src.id);
          return (
            <button key={src.name} type="button" className={'ob-chip' + (on ? ' on' : '')}
              aria-label={on ? src.name + ' connected' : 'Import ' + src.name + ' data'}
              onClick={() => { if (on) return; setMsg(''); api.connect(src.id, () => setBusy(b => ({ ...b, [src.id]: true })), t => { setBusy(b => ({ ...b, [src.id]: false })); setMsg(t); }); }}>
              {on && <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              {busy[src.id] && !on ? 'Importing…' : src.name}
            </button>
          );
        })}
      </div>
      {msg && <p className="ob-msg" role="status">{msg}</p>}
    </>
  );
}

function SignIn({ api, firstRef }) {
  const msg = useRef(null), inp = useRef(null), send = useRef(null);
  const [google, setGoogle] = useState(true);
  const [email, setEmail] = useState(false);
  useEffect(() => { api.providers().then(p => { if (!p.google) { setGoogle(false); setEmail(true); } }); }, []);
  useEffect(() => { if (email && inp.current) inp.current.focus(); }, [email]);
  return (
    <div className="ob-foot ob-signfoot">
      {google && <button ref={firstRef} type="button" className="ob-btn primary" onClick={() => api.google(msg.current)}>Continue with Google</button>}
      {email
        ? <form className="ob-email" noValidate onSubmit={e => { e.preventDefault(); api.email(inp.current, send.current, msg.current); }}>
            <input ref={inp} className="ob-input" type="email" autoComplete="email" inputMode="email" placeholder="Email address" aria-label="Email address" />
            <button ref={send} type="submit" className="ob-btn secondary">Email me a link</button>
          </form>
        : <button type="button" className="ob-btn secondary" onClick={() => setEmail(true)}>Email me a link</button>}
      <p ref={msg} className="ob-msg" role="status" />
      <p className="ob-legal">By continuing you agree to the <a href="terms.html">Terms</a> and <a href="privacy.html">Privacy Policy</a>.</p>
      <button type="button" className="ob-link" onClick={api.finish}>Not now</button>
    </div>
  );
}

function Onboarding({ api }) {
  const STEPS = api.steps, LAST = STEPS.length - 1;
  const still = !!useReducedMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const first = useRef(null), stepRef = useRef(0);
  const signin = step > LAST, s = signin ? api.signin : STEPS[step];

  const go = useCallback((i, focus = true) => {
    const to = Math.max(0, Math.min(LAST + 1, i));
    if (to === stepRef.current) return;
    setDir(to > stepRef.current ? 1 : -1); stepRef.current = to; setStep(to);
    if (focus) requestAnimationFrame(() => first.current && first.current.focus({ preventScroll: true }));
  }, []);
  useEffect(() => { first.current && first.current.focus({ preventScroll: true }); }, []);

  const next = async () => {
    if (step < LAST) return go(step + 1);
    if (await api.needsSignin()) go(LAST + 1); else api.finish();
  };
  const onKey = e => {
    if (e.target.matches('input')) return;
    if (e.key === 'Escape') { e.preventDefault(); api.finish(); }
    else if (e.key === 'ArrowRight' && step < LAST) go(step + 1);
    else if (e.key === 'ArrowLeft' && step > 0 && !signin) go(step - 1);
  };
  // a sideways swipe moves one screen; the page follows the finger a little while dragging
  const pan = signin ? {} : {
    drag: 'x', dragConstraints: { left: 0, right: 0 }, dragElastic: 0.18, dragMomentum: false, dragDirectionLock: true,
    onDragEnd: (e, info) => {
      const fling = info.offset.x + info.velocity.x * 0.2;
      if (fling < -70 && stepRef.current < LAST) go(stepRef.current + 1, false);
      else if (fling > 70 && stepRef.current > 0) go(stepRef.current - 1, false);
    },
  };
  const slide = {
    enter: d => (still ? { opacity: 0 } : { opacity: 0, x: d * 48 }),
    show: { opacity: 1, x: 0, transition: { duration: still ? 0 : 0.34, ease: [0.2, 0.8, 0.2, 1] } },
    leave: d => (still ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, x: d * -48, transition: { duration: 0.16, ease: 'easeIn' } }),
  };

  return (
    <div className="ob-col" onKeyDown={onKey} data-step={signin ? 'signin' : s.id}>
      <header className="ob-head">{!signin && <button type="button" className="ob-skip" onClick={api.finish}>Skip</button>}</header>
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div key={step} className={'ob-screen' + (signin ? ' centred' : '')} custom={dir} variants={slide} initial="enter" animate="show" exit="leave" {...pan}>
          <div className="ob-hero"><Ring s={s} still={still} /></div>
          <div className="ob-copy" aria-live="polite">
            <h2 className="ob-title">{s.title}</h2>
            <p className="ob-sub">{s.sub}</p>
          </div>
          {s.sources && <div className="ob-extra"><Sources api={api} /></div>}
          {s.cards && (
            <div className="ob-extra">
              <div className="ob-cards">{s.cards.map(c => <Card key={c.label} c={c} color={s.color} />)}</div>
              <p className="ob-eg">Example values</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      {signin
        ? <SignIn api={api} firstRef={first} />
        : (
          <div className="ob-foot">
            <div className="ob-dots" role="group" aria-label="Steps">
              {STEPS.map((d, i) => (
                <button key={d.id} type="button" className={'ob-dot' + (i === step ? ' on' : '')} aria-label={'Step ' + (i + 1) + ' of ' + STEPS.length + ': ' + d.title} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}><i /></button>
              ))}
            </div>
            <button ref={first} type="button" className="ob-btn primary" onClick={next}>Continue</button>
          </div>
        )}
    </div>
  );
}

export function mount(el, api) {
  const root = createRoot(el);
  root.render(<Onboarding api={api} />);
  return () => root.unmount();
}
