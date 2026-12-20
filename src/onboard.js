// ---------- onboarding: Figma "myo-designs", Onboarding / 1 Meet Myo … 5 Stress, then Sign in ----------
// Shows once per browser (localStorage myo.onboarded). Skip at any point opens the dashboard without an account.
// The WHOOP and Apple Health chips on the first screen open the matching import.
// The screens are React (src/onboard/Onboarding.jsx, built to src/onboard-react.js); this part decides whether to show
// them, loads that bundle only then, and hands it the app's import and sign-in functions.
(function onboarding(){
  const KEY = 'myo.onboarded';
  // Figma "myo-designs" > Myo app / Onboarding & sign in. arc: how much of the ring the example fills.
  const STEPS = [
    {id: 'meet', character: true, sources: true, title: 'Meet Myo', sub: 'A recovery coach for sleep, training and how your body feels, built on the data you already have.'},
    {id: 'sleep', color: '#7c8cff', arc: .86, value: '6h 12m', label: 'Time asleep', title: 'Sleep', sub: 'See how long and how deeply you slept, and what changed it.',
      cards: [{label: 'Deep sleep', value: '1h 21m', note: 'REM 1h 18m'}, {label: 'Last 7 nights', value: 'Steady', bars: [24, 30, 22, 32, 28, 20, 34]}]},
    {id: 'readiness', color: '#3de0b5', arc: .72, value: '72', big: true, label: 'Train light', title: 'Readiness', sub: 'One score each morning that tells you whether to push or recover.',
      cards: [{label: 'Biggest drag', value: 'Sleep −6', note: '1h 08m under what you need'}, {label: 'Usual range', value: '74 – 86', bars: [28, 32, 30, 36, 34, 32, 22]}]},
    {id: 'activity', color: '#ffb547', arc: .76, value: '38 min', label: 'Zone 2', title: 'Activity', sub: 'Workouts from Apple Health are picked up automatically and counted toward your week.',
      cards: [{label: 'Detected', value: '46 min ride', note: 'Yesterday 18:12'}, {label: 'This week', value: '4 of 5', bars: [20, 4, 32, 24, 36, 16, 28]}]},
    {id: 'stress', color: '#b07cff', arc: .36, value: 'Low', big: true, label: 'Stress today', title: 'Stress', sub: 'Track load on your nervous system through the day from heart rate and HRV.',
      cards: [{label: 'HRV', value: '48 ms', note: 'Steady'}, {label: 'Today', value: 'Calm', bars: [16, 28, 36, 24, 20, 18, 12]}]},
  ];
  const SIGNIN = {id: 'signin', character: true, title: 'Train with what your body is telling you', sub: 'Sign in to keep your data on every device and get your first readiness score tomorrow morning.'};
  const SOURCES = [{name: 'WHOOP', id: 'whoop'}, {name: 'Apple Health', id: 'apple'}, {name: 'Oura'}, {name: 'Garmin'}];
  const SRC = {whoop: {input: 'whoopFile', msg: 'whoopMsg', done: 'Connected to WHOOP'}, apple: {input: 'appleFile', msg: 'appleMsg', done: 'Connected to Apple Health'}};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let root = null, unmount = null, sync = null;

  const has = src => src === 'apple' ? !!(typeof IMPORT !== 'undefined' && IMPORT.apple)
    : !!(typeof IMPORT !== 'undefined' && IMPORT.whoop) || !!(typeof BUILTIN !== 'undefined' && BUILTIN.rows && BUILTIN.rows.length);

  // If an import fails, its message appears in Connections; mirror it under the switch.
  function watchMsg(src, onMsg){
    const m = document.getElementById(SRC[src].msg); if (!m) return;
    const mo = new MutationObserver(() => { if (has(src)) { mo.disconnect(); return; } const t = m.textContent.trim(); if (t && !/^(Reading|Importing|Unzipping|Loading)/i.test(t)) { mo.disconnect(); onMsg(t); } });
    mo.observe(m, {childList: true, characterData: true, subtree: true});
    setTimeout(() => mo.disconnect(), 120000);
  }

  const api = {
    steps: STEPS, signin: SIGNIN, sources: SOURCES, has,
    done: src => SRC[src].done,
    connect(src, onPicked, onMsg){
      const inp = document.getElementById(SRC[src].input); if (!inp) return;
      inp.addEventListener('change', () => { if (inp.files && inp.files.length) { onPicked(); watchMsg(src, onMsg); } }, {once: true});
      inp.click();
    },
    providers: () => sbProviders(),
    google: msg => sbGoogleGo(msg),
    email: (inp, btn, msg) => sbEmailGo(inp, btn, msg),
    // "Enter Myo" asks to sign in only where saving needs it and nobody is signed in yet.
    async needsSignin(){
      if (typeof SB_CFG === 'undefined' || !SB_CFG || typeof sbClient !== 'function') return false;
      const c = sbClient(); return c ? !(await c.auth.getSession()).data.session : false;
    },
    onSync(fn){ sync = fn; },
    finish,
  };

  function finish(){
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    document.querySelectorAll('body > [data-ob-inert]').forEach(n => { n.inert = false; n.removeAttribute('data-ob-inert'); });
    const r = root, u = unmount; root = null; unmount = null; sync = null; document.body.classList.remove('ob-open');
    if (!r) return;
    const done = () => { if (u) u(); r.remove(); };
    if (reduce) done(); else { r.classList.add('out'); setTimeout(done, 320); }
  }

  window.obSync = () => { if (sync) sync(); };

  async function start(){
    let seen = false; try { seen = localStorage.getItem(KEY) === '1'; } catch (e) {}
    if (seen || new URLSearchParams(location.search).has('no-intro')) return;
    // Someone already signed in (for example returning from a sign-in link) has been through this before.
    if (typeof SB_CFG !== 'undefined' && SB_CFG && typeof sbClient === 'function') {
      const c = sbClient();
      try { if (c && (await c.auth.getSession()).data.session) { localStorage.setItem(KEY, '1'); return; } } catch (e) {}
    }
    root = document.createElement('div'); root.className = 'ob'; root.id = 'onboard';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Welcome to Myo');
    document.body.appendChild(root); document.body.classList.add('ob-open');
    Array.from(document.body.children).forEach(n => { if (n !== root && n.tagName !== 'SCRIPT' && !n.inert) { n.inert = true; n.setAttribute('data-ob-inert', ''); } });
    try {
      const m = await window.MyoOnboardImport();
      if (root) unmount = m.mount(root, api);
    } catch (e) {
      console.warn('Onboarding could not load; opening the dashboard.', e);
      finish();   // never leave someone stuck behind a blank screen
    }
  }
  window.MyoOnboarding = {open(){ try { localStorage.removeItem(KEY); } catch (e) {} if (!root) start(); }};
  start();
})();
