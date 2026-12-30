// ---------- onboarding: Figma "myo-designs", Onboarding / 1 Meet Myo … 5 Stress, then Sign in ----------
// Shows once per browser (localStorage myo.onboarded). Skip at any point opens the dashboard without an account.
// The WHOOP and Apple Health chips on the first screen open the matching import.
// The screens are React (src/onboard/Onboarding.jsx, built to src/onboard-react.js); this part decides whether to show
// them, loads that bundle only then, and hands it the app's import and sign-in functions.
(function onboarding(){
  const KEY = 'myo.onboarded';
  // Figma "myo-designs" > Myo app / Onboarding & sign in. arc: how much of the ring the example fills.
  const STEPS = [
    {id: 'meet', character: true, walk: true, sources: true, title: 'Meet Myo', sub: 'A recovery coach for sleep, training and how your body feels, built on the data you already have.'},
    {id: 'sleep', color: '#8C9BAA', arc: .86, value: '6h 12m', label: 'Time asleep', title: 'Sleep', sub: 'See how long and how deeply you slept, and what changed it.',
      cards: [{label: 'Deep sleep', value: '1h 21m', note: 'REM 1h 18m'}, {label: 'Last 7 nights', value: 'Steady', bars: [24, 30, 22, 32, 28, 20, 34]}]},
    {id: 'readiness', color: '#A6B89A', arc: .72, value: '72', big: true, label: 'Train light', title: 'Readiness', sub: 'One score each morning that tells you whether to push or recover.',
      cards: [{label: 'Biggest drag', value: 'Sleep −6', note: '1h 08m under what you need'}, {label: 'Usual range', value: '74 – 86', bars: [28, 32, 30, 36, 34, 32, 22]}]},
    {id: 'activity', color: '#D8A477', arc: .76, value: '38 min', label: 'Zone 2', title: 'Activity', sub: 'Workouts from Apple Health are picked up automatically and counted toward your week.',
      cards: [{label: 'Detected', value: '46 min ride', note: 'Yesterday 18:12'}, {label: 'This week', value: '4 of 5', bars: [20, 4, 32, 24, 36, 16, 28]}]},
    {id: 'stress', color: '#96663A', arc: .36, value: 'Low', big: true, label: 'Stress today', title: 'Stress', sub: 'Track load on your nervous system through the day from heart rate and HRV.',
      cards: [{label: 'HRV', value: '48 ms', note: 'Steady'}, {label: 'Today', value: 'Calm', bars: [16, 28, 36, 24, 20, 18, 12]}]},
  ];
  const SIGNIN = {id: 'signin', character: true, title: 'Train with what your body is telling you', sub: 'Sign in to keep your data on every device and get your first readiness score tomorrow morning.'};
  const SOURCES = [{name: 'WHOOP', id: 'whoop'}, {name: 'Apple Health', id: 'apple'}, {name: 'Oura', id: 'oura'}, {name: 'Garmin', id: 'garmin'}];
  const SRC = {whoop: {input: 'whoopFile', msg: 'whoopMsg', done: 'Connected to WHOOP'}, apple: {input: 'appleFile', msg: 'appleMsg', done: 'Connected to Apple Health'}};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Desktop gets the split-screen sign-up (Figma 159:21893); narrower screens keep the swipe intro.
  const wide = () => matchMedia('(min-width: 1024px)').matches;
  // Set when someone creates an account here, so the page can greet them with "Email verified" when the link brings them back.
  const PENDING = 'myo.pendingVerify', TODO = 'myo.todo';
  let root = null, unmount = null, sync = null, stopGlass = null;

  const card = src => window.MyoConnect ? window.MyoConnect.sources().find(x => x.id === src) : null;
  const has = src => card(src) ? !!card(src).on && !card(src).sample : src === 'oura' || src === 'garmin' ? false : src === 'apple' ? !!(typeof IMPORT !== 'undefined' && IMPORT.apple)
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
    // the connector cards from the Devices page (src/connect.js); the sheet explains the export and takes the file
    cards: () => window.MyoConnect ? window.MyoConnect.sources() : null,
    connect(src, onPicked, onMsg){
      if (window.MyoConnect) { window.MyoConnect.open(src, document.activeElement); return; }
      if (!SRC[src]) return;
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
    layout: 'phone', initial: null, name: '',
    // Desktop sign-up: the account is created on the About you step, with what they told us kept as account profile data
    // (Supabase user metadata, readable only by them). Email confirmation is on, so this never signs anyone in by itself.
    async signUp(email, password, profile){
      const c = typeof sbClient === 'function' ? sbClient() : null;
      if (!c) return {error: new Error('Sign-up isn’t available here.')};
      const {data, error} = await c.auth.signUp({email, password, options: {emailRedirectTo: signReturn(), data: profile}});
      if (error) return {error};
      try { localStorage.setItem(PENDING, email.toLowerCase()); } catch (e) {}
      if (data.session) await c.auth.signOut().catch(() => {});   // same rule as the sign-in dialog: confirm first
      return {error: null};
    },
    async resend(email){
      const c = typeof sbClient === 'function' ? sbClient() : null;
      if (!c) return {error: new Error('Sign-up isn’t available here.')};
      const {error} = await c.auth.resend({type: 'signup', email, options: {emailRedirectTo: signReturn()}});
      return {error: error || null};
    },
    // desktop sign-in screen: email and password, same rules as the app's sign-in dialog (src/app.js sbPasswordGo)
    async signIn(email, password){
      const c = typeof sbClient === 'function' ? sbClient() : null;
      if (!c) return {error: new Error('Sign-in isn’t available here.')};
      const {data, error} = await c.auth.signInWithPassword({email, password});
      if (error) return {error: new Error(/confirm/i.test(error.message) ? 'Check your email and confirm your account before logging in.' : error.message)};
      if (!data.session) return {error: new Error('Check your email and confirm your account before logging in.')};
      try { localStorage.setItem(KEY, '1'); } catch (e) {}
      location.assign(location.origin + location.pathname);   // only with a real session; the page connects the account when it loads
      return {error: null};
    },
    googleGo(setMsg){ sbGoogleGo({set textContent(v){ setMsg(v); }, get textContent(){ return ''; }}); },
    // the landing page's last screen hands over to the app's own sign-in (email and password, Google below it)
    account(mode){
      finish({tour: false});
      if (typeof sbSignIn !== 'function') return;
      sbSignIn(); if (typeof signMode === 'function') signMode(mode === 'up' ? 'up' : 'in');
    },
  };

  function finish(opts){
    try { localStorage.setItem(KEY, '1'); if (opts && opts.todo) localStorage.setItem(TODO, 'show'); } catch (e) {}
    if (opts && opts.todo && typeof renderWelcome === 'function') renderWelcome();
    document.querySelectorAll('body > [data-ob-inert]').forEach(n => { n.inert = false; n.removeAttribute('data-ob-inert'); });
    const r = root, u = unmount; root = null; unmount = null; sync = null; document.body.classList.remove('ob-open');
    if (!r) return;
    // liquid glass: the Continue button flies down and lands as the tab bar's lens (src/glass.js)
    // (not when the sign-in dialog is about to open over the dashboard)
    if (window.MyoGlass && !wide() && !(opts && opts.tour === false)) try { const b = r.querySelector('.ob-foot .ob-btn.primary') || r.querySelector('.ob-dots .lq-lens'); if (b) MyoGlass.handoff(b); } catch (e) {}
    if (stopGlass) { stopGlass(); stopGlass = null; }
    const done = () => { if (u) u(); r.remove(); };
    if (reduce) done(); else { r.classList.add('out'); setTimeout(done, 320); }
    if (!opts || opts.tour !== false) dispatchEvent(new Event('myo:onboarded'));   // Myo's tour (src/tour.js) starts after the intro, not over the sign-in dialog
  }

  window.obSync = () => { if (sync) sync(); };

  async function start(){
    let seen = false, pending = ''; try { seen = localStorage.getItem(KEY) === '1'; pending = localStorage.getItem(PENDING) || ''; } catch (e) {}
    let verified = false;
    // Someone already signed in (for example returning from a sign-in link) has been through this before,
    // unless they are back from the confirmation email of an account made here: then they see "Email verified".
    if (typeof SB_CFG !== 'undefined' && SB_CFG && typeof sbClient === 'function') {
      const c = sbClient();
      try {
        const sess = c && (await c.auth.getSession()).data.session;
        if (sess) {
          const u = sess.user || {};
          if (pending && (u.email || '').toLowerCase() === pending && u.email_confirmed_at) {
            verified = true; api.name = ((u.user_metadata || {}).first_name || '').trim();
          }
          try { localStorage.removeItem(PENDING); } catch (e) {}
          if (!verified) { localStorage.setItem(KEY, '1'); return; }
        }
      } catch (e) {}
    }
    // ?signin (the waitlist page's "Sign in" link): the desktop sign-in screen, or the sign-in dialog on phones
    const q = new URLSearchParams(location.search), wantIn = !verified && q.has('signin');
    if (wantIn && !wide()) { if (typeof sbSignIn === 'function') { sbSignIn(); if (typeof signMode === 'function') signMode('in'); } return; }
    if (!verified && !wantIn && (seen || q.has('no-intro'))) return;
    api.layout = verified || wide() ? 'desktop' : 'phone';
    api.initial = verified ? 'verified' : wantIn ? 'signin' : null;
    root = document.createElement('div'); root.className = 'ob'; root.id = 'onboard';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Welcome to Myo');
    document.body.appendChild(root); document.body.classList.add('ob-open');
    Array.from(document.body.children).forEach(n => { if (n !== root && n.tagName !== 'SCRIPT' && !n.inert) { n.inert = true; n.setAttribute('data-ob-inert', ''); } });
    try {
      const m = await window.MyoOnboardImport();
      if (root) unmount = m.mount(root, api);
      if (root && window.MyoGlass && !wide()) stopGlass = MyoGlass.watchOnboarding(root);
    } catch (e) {
      console.warn('Onboarding could not load; opening the dashboard.', e);
      finish();   // never leave someone stuck behind a blank screen
    }
  }
  // ---------- after "Email verified": a short Things to do card on the dashboard, in place of the Welcome card ----------
  const todoOn = () => { try { return localStorage.getItem(TODO) === 'show'; } catch (e) { return false; } };
  function todoCard(){
    let card = document.getElementById('todo');
    if (card) return card;
    const w = document.getElementById('welcome'); if (!w) return null;
    card = document.createElement('section'); card.id = 'todo'; card.className = 'glass dense welcome ob-todo';
    card.setAttribute('aria-labelledby', 'todoTitle');
    card.innerHTML = '<div class="ob-todo-head"><h2 id="todoTitle">Things to do</h2><button type="button" class="td-link" id="todoHide">Hide</button></div>'
      + '<p class="muted">Three steps to your first readiness estimate. Myo only uses data you bring in.</p>'
      + '<ol class="ob-todo-list">'
      + '<li class="done" id="todoEmail"><span class="ob-todo-dot" aria-hidden="true"></span><span><b>Confirm your email</b><span class="sr-only">, done</span></span></li>'
      + '<li id="todoData"><span class="ob-todo-dot" aria-hidden="true"></span><span><b>Bring in your data</b> from a WHOOP or Apple Health export.</span><span class="ob-todo-acts"><button type="button" class="pill" id="todoWhoop">Import WHOOP</button><button type="button" class="pill" id="todoApple">Import Apple Health</button></span></li>'
      + '<li id="todoTour"><span class="ob-todo-dot" aria-hidden="true"></span><span><b>Take the tour</b> with Myo, about a minute.</span><span class="ob-todo-acts"><button type="button" class="pill" id="todoTourBtn">Show me around</button></span></li>'
      + '</ol>';
    w.before(card);
    const pick = id => () => { const i = document.getElementById(id); if (i) i.click(); };
    card.querySelector('#todoWhoop').onclick = pick('whoopFile');
    card.querySelector('#todoApple').onclick = pick('appleFile');
    card.querySelector('#todoTourBtn').onclick = () => { try { localStorage.setItem('myo.todo.tour', '1'); } catch (e) {} if (window.MyoTour) window.MyoTour.start(); renderWelcome(); };
    card.querySelector('#todoHide').onclick = () => { try { localStorage.setItem(TODO, 'hidden'); } catch (e) {} renderWelcome(); };
    return card;
  }
  if (typeof renderWelcome === 'function') {
    const baseWelcome = renderWelcome;
    renderWelcome = function(){
      baseWelcome();
      const on = todoOn() && !(typeof DEMO !== 'undefined' && DEMO.on);
      const card = on ? todoCard() : document.getElementById('todo');
      if (!card) return;
      const dataIn = has('whoop') || has('apple');
      let toured = false; try { toured = !!localStorage.getItem('myo.todo.tour') || !!localStorage.getItem('myo.toured'); } catch (e) {}
      card.querySelector('#todoData').classList.toggle('done', dataIn);
      card.querySelector('#todoTour').classList.toggle('done', toured);
      card.hidden = !on || (dataIn && toured);
      if (on) document.getElementById('welcome').hidden = true;   // one first-run card at a time
    };
  }

  window.MyoOnboarding = {open(){ try { localStorage.removeItem(KEY); } catch (e) {} if (!root) start(); }};
  // The landing page: a first-time visitor who isn't signed in sees the intro before the dashboard (once per browser;
  // ?no-intro skips it, and anyone already signed in never sees it). MyoOnboarding.open() shows it again.
  start();
})();
