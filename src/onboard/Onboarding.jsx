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

// Myo's entrance on the first screen: a sprite sheet (assets/myo/sprites/myo-walk-wave.*, cut from a Higgsfield clip of
// the Figma torchbearer). He walks in from the left, stops in the sage ring, turns and waves, then holds the last frame.
// It plays once per page load; with reduced motion, or coming back to this screen, he is simply standing there.
// If the sheet can't load, onFail swaps in the usual companion.
const SPRITE = 'assets/myo/sprites/myo-walk-wave.json';
const SPRITE_H = 196;
// Myo running in from the left (assets/myo/sprites/myo-run.*): used on the desktop sign-up and sign-in panel.
const SPRITE_V = '?v=20261226';   // bump when the sprite sheets change, so cached copies are not mixed with new ones
const RUN = 'assets/myo/sprites/myo-run.json' + SPRITE_V;   // on-screen height of a frame, in px
const played = new Set();   // each sprite plays its entrance once per page load

function WalkIn({ still, onFail, height = SPRITE_H, ring = true, src = SPRITE, say = null }) {
  const stage = useRef(null), el = useRef(null);
  const [said, setSaid] = useState(0);   // 0 no bubble, 1 first line, 2 both lines
  useEffect(() => {
    let raf = 0, dead = false;
    const dir = src.replace(/[^/]+$/, ''), timers = [];
    const speak = () => { setSaid(1); timers.push(setTimeout(() => { if (!dead) setSaid(2); }, 650)); };
    fetch(src).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(map => new Promise((ok, no) => {
      const img = new Image(); img.onload = () => ok(map); img.onerror = no;
      img.src = dir + map.meta.image + SPRITE_V;
    })).then(map => {
      if (dead || !el.current || !stage.current) return;
      const m = map.meta, k = height / m.cell.h, w = m.cell.w * k, s = el.current;
      // source pixels -> screen pixels, so the stride on screen matches the stride in the clip
      const px = k * (m.scale || 1) * m.source.w;
      Object.assign(s.style, {
        width: w + 'px', height: height + 'px',
        backgroundImage: `url(${dir + m.image + SPRITE_V})`,
        backgroundSize: `${m.size.w * k}px ${m.size.h * k}px`,
      });
      const sayAt = map.animations.onboarding_intro.bubble_at;
      const seq = map.animations.onboarding_intro.sequence.flatMap(n => { const a = map.animations[n]; return map.frames.slice(a.from, a.to + 1); });
      const endX = seq[seq.length - 1].x;
      const show = f => {
        const cx = stage.current ? stage.current.clientWidth / 2 : 0;
        s.style.backgroundPosition = `-${f.rect[0] * k}px -${f.rect[1] * k}px`;
        s.style.transform = `translateX(${cx + (f.x - endX) * px - w / 2}px)`;
      };
      s.style.opacity = '1';
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (still || reduce || played.has(src)) { show(seq[seq.length - 1]); if (say) setSaid(2); return; }
      played.add(src);
      const speakFrame = sayAt ? seq.findIndex(f => f.phase === sayAt) : -1;
      let i = 0, acc = 0; const t0 = performance.now();
      const tick = now => {
        while (i < seq.length - 1 && now - t0 > acc + seq[i].duration) { acc += seq[i++].duration; if (say && i === speakFrame) speak(); }
        show(seq[i]);
        if (i < seq.length - 1) raf = requestAnimationFrame(tick);
        else if (say && speakFrame < 0) speak();
      };
      raf = requestAnimationFrame(tick);
    }).catch(() => { if (!dead) onFail(); });
    return () => { dead = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); };
  }, [src]);
  return (
    <div className="ob-walk" ref={stage} role="img" aria-label="Myo walks in and waves hello">
      {ring && <div className="ob-ring sage" aria-hidden="true">
        <svg viewBox="0 0 220 220" width="220" height="220"><circle cx="110" cy="110" r="103.4" fill="none" stroke="#91d5b0" strokeWidth="13.2" /></svg>
      </div>}
      <div className="ob-walk-sprite" ref={el} aria-hidden="true" />
      {say && <p className={'ob-bubble' + (said ? ' on' : '')} aria-live="polite">
        {said > 0 && <span className="ob-bubble-1">{say[0]}</span>}
        {said > 1 && <span className="ob-bubble-2">{say[1]}</span>}
      </p>}
    </div>
  );
}

// Myo's landing (assets/myo/sprites/myo-landing.*, cut from a Higgsfield clip of the same torchbearer): he drops in from
// above, lands on one knee with a puff of dust, looks up, stands and waves, and a speech bubble says hello. Frame 0 is
// the mid-air pose, slid down from above the stage; the rest play in place. Once per page load; with reduced motion,
// or coming back to this screen, he is already standing there with the bubble showing.
const LAND = 'assets/myo/sprites/myo-landing.json' + SPRITE_V;
let landPlayed = false;

function LandIn({ still, onFail, height = 216, ring = true }) {
  const stage = useRef(null), el = useRef(null);
  const [said, setSaid] = useState(0);   // 0 no bubble, 1 first line, 2 both lines
  useEffect(() => {
    let raf = 0, dead = false, anim = null; const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(() => { if (!dead) fn(); }, ms));
    fetch(LAND).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(map => new Promise((ok, no) => {
      const img = new Image(); img.onload = () => ok(map); img.onerror = no;
      img.src = LAND.replace(/[^/]+$/, '') + map.meta.image + SPRITE_V;
    })).then(map => {
      if (dead || !el.current || !stage.current) return;
      const m = map.meta, k = height / m.cell.h, s = el.current;
      Object.assign(s.style, {
        width: m.cell.w * k + 'px', height: height + 'px',
        marginLeft: -(m.cell.w * k) / 2 + 'px',
        bottom: -(1 - m.anchor.y) * height + 'px',
        backgroundImage: `url(${LAND.replace(/[^/]+$/, '') + m.image + SPRITE_V})`,
        backgroundSize: `${m.size.w * k}px ${m.size.h * k}px`,
      });
      const A = map.animations, seq = A.onboarding_intro.sequence.flatMap(n => map.frames.slice(A[n].from, A[n].to + 1));
      const waveAt = A[A.onboarding_intro.bubble_at].from;
      const show = f => { s.style.backgroundPosition = `-${f.rect[0] * k}px -${f.rect[1] * k}px`; };
      s.style.opacity = '1';
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (still || landPlayed || reduce) { show(seq[seq.length - 1]); setSaid(2); return; }
      landPlayed = true;
      // the drop: mid-air frame from above the stage to the ground, accelerating like a fall
      show(seq[0]);
      const fall = seq[0].duration;
      anim = s.animate([{ transform: `translateY(${-(stage.current.clientHeight + height)}px)` }, { transform: 'translateY(0)' }],
        { duration: fall, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' });
      let i = 1, acc = 0, t0 = 0;
      const tick = now => {
        if (!t0) t0 = now;
        while (i < seq.length - 1 && now - t0 > acc + seq[i].duration) {
          acc += seq[i++].duration;
          if (i === waveAt) { setSaid(1); later(() => setSaid(2), 650); }
        }
        show(seq[i]);
        if (i < seq.length - 1) raf = requestAnimationFrame(tick);
      };
      later(() => { raf = requestAnimationFrame(tick); }, fall);
    }).catch(() => { if (!dead) onFail(); });
    return () => { dead = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); anim && anim.cancel(); };
  }, []);
  return (
    <div className={'ob-land' + (ring ? ' ringed' : '')} ref={stage}>
      {ring && <div className="ob-ring sage" aria-hidden="true">
        <svg viewBox="0 0 220 220" width="220" height="220"><circle cx="110" cy="110" r="103.4" fill="none" stroke="#91d5b0" strokeWidth="13.2" /></svg>
      </div>}
      <div className="ob-land-sprite" ref={el} role="img" aria-label="Myo lands, looks up and waves" />
      <p className={'ob-bubble' + (said ? ' on' : '')} aria-live="polite">
        {said > 0 && <span className="ob-bubble-1">Hi, I'm Myo.</span>}
        {said > 1 && <span className="ob-bubble-2">Let me help you recover.</span>}
      </p>
    </div>
  );
}

function Ring({ s, still }) {
  const ref = useRef(null);
  const [walkFailed, setWalkFailed] = useState(false);
  const walk = s.walk && !walkFailed;
  // Myo stands inside the sage ring on the first screen and on sign in (Myo/Character, 156px).
  useEffect(() => {
    if (!s.character || walk || !ref.current || !window.MyoCompanion) return;
    const m = window.MyoCompanion.create(ref.current, { size: 156, label: 'Myo' });
    return () => m && m.destroy && m.destroy();
  }, [s.character, walk]);
  if (walk) return <LandIn still={still} onFail={() => setWalkFailed(true)} />;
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
  const cards = api.cards && api.cards();
  if (cards) return (
    <ul className="kx-list ob-kx" aria-label="Bring in your data">
      {cards.map(c => {
        const on = c.on && !c.sample;
        return (
          <li key={c.id} className={'kx-row' + (on ? ' on' : '') + (c.soon ? ' soon' : '')}>
            <div className="kx-top">
              <span className="kx-logo" style={{ '--kx-s': '40px' }}><img src={c.logo} alt="" width="40" height="40" /></span>
              <div className="kx-txt"><b>{c.name}</b><span>{c.soon ? c.blurb : on ? c.sub : c.blurb}</span></div>
              {c.soon ? <span className="kx-soon">Coming soon</span>
                : on ? <button type="button" className="kx-badge" aria-label={c.name + ' connected. Manage'} onClick={() => api.connect(c.id)}><i></i>Connected</button>
                : <button type="button" className="kx-btn" aria-label={'Connect ' + c.name} onClick={() => api.connect(c.id)}>Connect</button>}
            </div>
          </li>
        );
      })}
    </ul>
  );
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

// The landing page's last screen: Myo in the ring, then the way in. Both buttons open the app's own sign-in dialog
// (email and password, with Google below), already switched to Create account or Sign in, so there is one sign-in form.
function SignIn({ api, firstRef }) {
  return (
    <div className="ob-foot ob-signfoot">
      <button ref={firstRef} type="button" className="ob-btn primary" onClick={() => api.account('up')}>Create account</button>
      <button type="button" className="ob-btn secondary" onClick={() => api.account('in')}>Sign in</button>
      <p className="ob-legal">By continuing you agree to the <a href="terms.html">Terms</a> and <a href="privacy.html">Privacy Policy</a>.</p>
      <button type="button" className="ob-link" onClick={() => api.finish()}>Not now</button>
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


/* ============================================================================================================
   Desktop onboarding (screens 1024px and wider). Layout pattern from Figma "myo-designs" > Onboarding on Remote (Web)
   (159:21893): a coloured side panel with the steps, the form on the right. Myo's own colours, type and words.
   Sign up -> About you -> Check your inbox; the confirmation link brings people back to "Email verified".
   The account is created only on the About you step, so name, goal and data source travel with it as profile data.
   ============================================================================================================ */
const GOALS = [
  { id: 'recover', label: 'Recover better', note: 'Sleep, soreness and readiness' },
  { id: 'strength', label: 'Get stronger', note: 'Lift readiness and training load' },
  { id: 'mind', label: 'Train the mind', note: 'Focus, nerves and confidence' },
];
const DATA = [
  { id: 'whoop', label: 'WHOOP' },
  { id: 'apple', label: 'Apple Health' },
  { id: 'none', label: 'Nothing yet' },
];
const D_STEPS = [
  { id: 'signup', label: 'Sign up' },
  { id: 'about', label: 'About you' },
  { id: 'inbox', label: 'Confirm email' },
];
const okEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

function Check({ on }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      {on ? <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          : <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />}
    </svg>
  );
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className={'obd-field' + (error ? ' bad' : '')}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="obd-err" id={id + '-err'}>{error}</p> : hint ? <p className="obd-hint">{hint}</p> : null}
    </div>
  );
}

// Example week for the readiness card: shown on the sign-up panel as a demonstration, labelled as example values.
const EG_WEEK = [{ d: 'Mon', v: 78 }, { d: 'Tue', v: 84 }, { d: 'Wed', v: 81 }, { d: 'Thu', v: 69 }, { d: 'Fri', v: 74 }, { d: 'Sat', v: 63 }, { d: 'Sun', v: 72 }];

function ReadinessDemo() {
  const W = 248, H = 64, top = 6, bottom = H - 6, lo = 50, hi = 100;
  const x = i => 6 + i * ((W - 12) / (EG_WEEK.length - 1));
  const y = v => bottom - ((v - lo) / (hi - lo)) * (bottom - top);
  const pts = EG_WEEK.map((p, i) => [x(i), y(p.v)]);
  // a gentle curve through the points (Catmull-Rom as cubic Béziers)
  const path = pts.map((p, i) => {
    if (!i) return `M${p[0]},${p[1]}`;
    const a = pts[i - 2] || pts[i - 1], b = pts[i - 1], c = p, d = pts[i + 1] || p;
    return `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (d[0] - b[0]) / 6},${c[1] - (d[1] - b[1]) / 6} ${c[0]},${c[1]}`;
  }).join(' ');
  const last = pts[pts.length - 1], today = EG_WEEK[EG_WEEK.length - 1];
  return (
    <figure className="obd-eg-card" aria-label={`Example readiness card: today ${today.v}, train light. This week: ${EG_WEEK.map(p => p.d + ' ' + p.v).join(', ')}.`}>
      <figcaption className="obd-eg-k">Readiness today</figcaption>
      <div className="obd-eg-row" aria-hidden="true">
        <span className="obd-eg-v">{today.v}</span>
        <span className="obd-eg-verdict">Train light</span>
      </div>
      <p className="obd-eg-n" aria-hidden="true">Sleep was 1h 08m short of your usual.</p>
      <svg className="obd-eg-chart" viewBox={`0 0 ${W} ${H + 16}`} aria-hidden="true">
        <line x1="6" x2={W - 6} y1={y(70)} y2={y(70)} className="obd-eg-grid" />
        <path d={`${path} L${last[0]},${bottom} L${pts[0][0]},${bottom} Z`} className="obd-eg-area" />
        <path d={path} className="obd-eg-line" />
        <circle cx={last[0]} cy={last[1]} r="4" className="obd-eg-dot" />
        {EG_WEEK.map((p, i) => <text key={p.d} x={x(i)} y={H + 13} textAnchor="middle" className={'obd-eg-day' + (i === EG_WEEK.length - 1 ? ' on' : '')}>{p.d}</text>)}
      </svg>
      <span className="obd-eg-tag">Example values</span>
    </figure>
  );
}

const SIDE = {
  signup: { title: 'Sign up and start training with what your body is telling you.', say: ['Hi, I’m Myo.', 'Sign up to see how you can recover.'] },
  signin: { title: 'Welcome back. Train with what your body is telling you.', say: ['Hi, I’m Myo.', 'Sign in to see how you can recover.'] },
};

function SidePanel({ stepIdx, still, mode = 'signup' }) {
  const [walkFailed, setWalkFailed] = useState(false);
  const side = SIDE[mode] || SIDE.signup;
  return (
    <aside className={'obd-side is-' + mode}>
      <img className="obd-brand" src="assets/brand/myo-lockup-light.svg" alt="Myo" width="92" height="28" />
      <h1 className="obd-side-title">{side.title}</h1>
      <div className="obd-side-myo">
        {walkFailed ? <div className="obd-side-still" aria-hidden="true" /> :
          <WalkIn key={mode} src={RUN} still={still} ring={false} height={210} say={side.say} onFail={() => setWalkFailed(true)} />}
      </div>
      {mode === 'signup' && <ol className="obd-steps" aria-label="Sign-up steps">
        {D_STEPS.map((st, i) => {
          const state = i < stepIdx ? 'done' : i === stepIdx ? 'now' : 'next';
          return (
            <li key={st.id} className={'obd-step ' + state} aria-current={state === 'now' ? 'step' : undefined}>
              <span className="obd-step-dot">{state === 'done' ? <Check on /> : i + 1}</span>
              <span>{st.label}<span className="sr-only">{state === 'done' ? ', done' : state === 'now' ? ', current step' : ''}</span></span>
            </li>
          );
        })}
      </ol>}
      <ReadinessDemo />
    </aside>
  );
}

function DesktopOnboarding({ api }) {
  const still = !!useReducedMotion();
  const [step, setStep] = useState(api.initial === 'verified' ? 'verified' : api.initial === 'signin' ? 'signin' : 'signup');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [touched, setTouched] = useState({});
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [data, setData] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [google, setGoogle] = useState(true);
  const [resendIn, setResendIn] = useState(0);
  const head = useRef(null);
  const stepIdx = step === 'signup' ? 0 : step === 'about' ? 1 : step === 'inbox' ? 2 : 3;

  useEffect(() => { api.providers().then(p => setGoogle(!!p.google)).catch(() => {}); }, []);
  // move focus to each step's heading, so keyboard and screen reader users start at the top of the new step
  useEffect(() => { setMsg(''); }, [step]);
  const focusHead = () => { if (head.current) head.current.focus({ preventScroll: true }); };
  useEffect(() => { if (!resendIn) return; const t = setTimeout(() => setResendIn(n => n - 1), 1000); return () => clearTimeout(t); }, [resendIn]);
  const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); api.finish(); } };

  const emailErr = touched.email && !okEmail(email) ? (email.trim() ? 'That doesn’t look like a full email address.' : 'Enter your email address.') : '';
  const pwLong = pw.length >= 6, pwNotEmail = !pw || !email || pw.toLowerCase() !== email.trim().toLowerCase();
  const pwErr = touched.pw && !pwLong ? 'Use at least 6 characters.' : touched.pw && !pwNotEmail ? 'Pick something other than your email address.' : '';

  const toAbout = e => {
    e.preventDefault(); setTouched({ email: true, pw: true });
    if (okEmail(email) && pwLong && pwNotEmail) setStep('about');
  };
  const create = async e => {
    e.preventDefault(); if (busy) return;
    setBusy(true); setMsg('Creating your account…');
    const { error } = await api.signUp(email.trim(), pw, { first_name: name.trim(), goal, data_source: data });
    setBusy(false);
    if (error) { setMsg('Couldn’t create your account: ' + error.message); return; }
    setPw(''); setResendIn(30); setStep('inbox');
  };
  const signIn = async e => {
    e.preventDefault(); if (busy) return; setTouched({ email: true, pw: true });
    if (!okEmail(email) || !pw) return;
    setBusy(true); setMsg('Signing in…');
    const { error } = await api.signIn(email.trim(), pw);
    setBusy(false);
    if (error) setMsg(error.message);
  };
  const resend = async () => {
    if (resendIn) return; setMsg('Sending…');
    const { error } = await api.resend(email.trim());
    setMsg(error ? 'Couldn’t send it again: ' + error.message : 'Sent again. It can take a minute to arrive.');
    if (!error) setResendIn(30);
  };
  const slide = {
    enter: { opacity: 0, y: still ? 0 : 10 },
    show: { opacity: 1, y: 0, transition: { duration: still ? 0 : 0.28, ease: [0.2, 0.8, 0.2, 1] } },
    leave: { opacity: 0, transition: { duration: still ? 0 : 0.12 } },
  };

  return (
    <div className="obd" onKeyDown={onKey}>
      <SidePanel stepIdx={stepIdx} still={still} mode={step === 'signin' ? 'signin' : 'signup'} />
      <section className="obd-main">
        <header className="obd-top">
          {step === 'signup' && <span>Already have an account? <button type="button" className="obd-textbtn" onClick={() => { setTouched({}); setPw(''); setStep('signin'); }}>Sign in</button></span>}
          {step === 'signin' && <span>New to Myo? <button type="button" className="obd-textbtn" onClick={() => { setTouched({}); setPw(''); setStep('signup'); }}>Create an account</button></span>}
        </header>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} className="obd-panel" variants={slide} initial="enter" animate="show" exit="leave" onAnimationStart={focusHead}>
            {step === 'signup' && (
              <form noValidate onSubmit={toAbout}>
                <h2 ref={head} tabIndex={-1} className="obd-title">Create your account</h2>
                <p className="obd-sub">Free. What you add is saved to your account and stays private to you.</p>
                <Field id="obd-email" label="Email" error={emailErr}>
                  <input id="obd-email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={email}
                    aria-invalid={!!emailErr} aria-describedby={emailErr ? 'obd-email-err' : undefined}
                    onChange={e => setEmail(e.target.value)} onBlur={() => setTouched(t => ({ ...t, email: true }))} />
                </Field>
                <Field id="obd-pw" label="Password" error={pwErr}>
                  <input id="obd-pw" type="password" autoComplete="new-password" placeholder="At least 6 characters" value={pw}
                    aria-invalid={!!pwErr} aria-describedby={'obd-pw-rules' + (pwErr ? ' obd-pw-err' : '')}
                    onChange={e => setPw(e.target.value)} onBlur={() => setTouched(t => ({ ...t, pw: true }))} />
                </Field>
                <ul className="obd-rules" id="obd-pw-rules">
                  <li className={pwLong ? 'ok' : ''}><Check on={pwLong} />At least 6 characters</li>
                  <li className={pw && pwNotEmail ? 'ok' : ''}><Check on={!!pw && pwNotEmail} />Not the same as your email</li>
                </ul>
                <button type="submit" className="obd-btn primary">Continue</button>
                <div className="obd-or" aria-hidden="true"><span>or</span></div>
                <button type="button" className="obd-btn google" disabled={!google} onClick={() => api.googleGo(setMsg)}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
                  Continue with Google
                </button>
                {!google && <p className="obd-hint center">Google sign-in isn’t switched on yet. Use email and password.</p>}
                <p className="obd-msg" role="status" aria-live="polite">{msg}</p>
                <p className="obd-legal">By continuing you agree to the <a href="terms.html">Terms</a> and <a href="privacy.html">Privacy Policy</a>.</p>
                <button type="button" className="obd-textbtn quiet" onClick={() => api.finish()}>Look around first</button>
              </form>
            )}

            {step === 'signin' && (
              <form noValidate onSubmit={signIn}>
                <h2 ref={head} tabIndex={-1} className="obd-title">Sign in</h2>
                <p className="obd-sub">Pick up where you left off. Your data is on your account, on every device.</p>
                <Field id="obd-in-email" label="Email" error={emailErr}>
                  <input id="obd-in-email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={email}
                    aria-invalid={!!emailErr} aria-describedby={emailErr ? 'obd-in-email-err' : undefined}
                    onChange={e => setEmail(e.target.value)} onBlur={() => setTouched(t => ({ ...t, email: true }))} />
                </Field>
                <Field id="obd-in-pw" label="Password" error={touched.pw && !pw ? 'Enter your password.' : ''}>
                  <input id="obd-in-pw" type="password" autoComplete="current-password" placeholder="Your password" value={pw}
                    aria-invalid={!!(touched.pw && !pw)} onChange={e => setPw(e.target.value)} />
                </Field>
                <button type="submit" className="obd-btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
                <div className="obd-or" aria-hidden="true"><span>or</span></div>
                <button type="button" className="obd-btn google" disabled={!google} onClick={() => api.googleGo(setMsg)}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
                  Continue with Google
                </button>
                {!google && <p className="obd-hint center">Google sign-in isn’t switched on yet. Use email and password.</p>}
                <p className="obd-msg" role="status" aria-live="polite">{msg}</p>
                <button type="button" className="obd-textbtn quiet" onClick={() => api.finish()}>Look around first</button>
              </form>
            )}

            {step === 'about' && (
              <form noValidate onSubmit={create}>
                <h2 ref={head} tabIndex={-1} className="obd-title">A bit about you</h2>
                <p className="obd-sub">So Myo can greet you and suggest where to start. All optional, and you can change it later.</p>
                <Field id="obd-name" label="First name">
                  <input id="obd-name" type="text" autoComplete="given-name" placeholder="Your first name" value={name} maxLength={40} onChange={e => setName(e.target.value)} />
                </Field>
                <fieldset className="obd-choices">
                  <legend>What do you want from Myo first?</legend>
                  <div className="obd-cards">
                    {GOALS.map(g => (
                      <label key={g.id} className={'obd-choice' + (goal === g.id ? ' on' : '')}>
                        <input type="radio" name="obd-goal" value={g.id} checked={goal === g.id} onChange={() => setGoal(g.id)} />
                        <b>{g.label}</b><span>{g.note}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="obd-choices">
                  <legend>Where does your data come from?</legend>
                  <div className="obd-pills">
                    {DATA.map(d => (
                      <label key={d.id} className={'obd-pill' + (data === d.id ? ' on' : '')}>
                        <input type="radio" name="obd-data" value={d.id} checked={data === d.id} onChange={() => setData(d.id)} />
                        {d.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="obd-row">
                  <button type="button" className="obd-btn secondary" onClick={() => setStep('signup')}>Back</button>
                  <button type="submit" className="obd-btn primary" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
                </div>
                <p className="obd-msg" role="status" aria-live="polite">{msg}</p>
              </form>
            )}

            {step === 'inbox' && (
              <div className="obd-centre">
                <div className="obd-mail" aria-hidden="true">
                  <svg viewBox="0 0 64 64" width="64" height="64"><rect x="8" y="16" width="48" height="34" rx="6" fill="none" stroke="currentColor" strokeWidth="3"/><path d="m10 20 22 16 22-16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/></svg>
                </div>
                <h2 ref={head} tabIndex={-1} className="obd-title">Check your inbox</h2>
                <p className="obd-sub">We sent a confirmation link to <b>{email}</b>. Open it on this device to finish setting up your account.</p>
                <button type="button" className="obd-btn secondary" onClick={resend} disabled={!!resendIn}>{resendIn ? `Resend email in ${resendIn}s` : 'Resend email'}</button>
                <button type="button" className="obd-textbtn" onClick={() => { setTouched({}); setStep('signup'); }}>Use a different email</button>
                <p className="obd-msg" role="status" aria-live="polite">{msg}</p>
                <button type="button" className="obd-textbtn quiet" onClick={() => api.finish()}>Look around while you wait</button>
              </div>
            )}

            {step === 'verified' && (
              <div className="obd-centre">
                <div className="obd-done" aria-hidden="true">
                  <svg viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="3"/><path d="m20 33 8 8 16-18" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
                <h2 ref={head} tabIndex={-1} className="obd-title">{api.name ? `Great job, ${api.name}.` : 'Great job.'} Your email is verified.</h2>
                <p className="obd-sub">Your account is ready. Myo has a short list of things to do on your dashboard.</p>
                <button type="button" className="obd-btn primary" onClick={() => api.finish({ todo: true })}>Go to my dashboard</button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}

export function mount(el, api) {
  const root = createRoot(el);
  root.render(api.layout === 'desktop' ? <DesktopOnboarding api={api} /> : <Onboarding api={api} />);
  return () => root.unmount();
}
