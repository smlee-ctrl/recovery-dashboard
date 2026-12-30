// Myo invite page (/invite): where people let in from the waitlist create their account or sign in.
// It uses the same Supabase sign-in as the app (email and password, Google, or a one-time email link),
// and every route ends in the app at /app, which picks up the session from this origin's local storage.
// Nothing here checks an invite code: the page is a friendlier front door to the same sign-in the app has.
// A code in /invite/<code> or ?code= is only remembered (sessionStorage "myo.inviteCode") for later use.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const APP = location.origin + '/app';
  const client = window.supabaseClient;
  const body = document.body;

  // ---------- invite code: remember it, never validate it ----------
  function inviteCode(){
    const fromQuery = new URLSearchParams(location.search).get('code');
    const m = location.pathname.match(/^\/invite\/([^/]+)\/?$/);
    let code = fromQuery || '';
    if (!code && m) { try { code = decodeURIComponent(m[1]); } catch (e) { code = m[1]; } }
    code = code.trim().slice(0, 200);
    try {
      if (code) sessionStorage.setItem('myo.inviteCode', code);
      else code = sessionStorage.getItem('myo.inviteCode') || '';
    } catch (e) {}
    if (code) body.dataset.inviteCode = code;
    return code;
  }

  // ---------- states ----------
  // landing | expired | accepted | signedin
  const COPY = {
    landing: null,   // filled from the markup on load
    expired: {kicker: 'You’re invited', title: 'This invite link has expired',
      sub: 'Links work once and expire after a while. Sign in with your email, or join the waitlist if you haven’t been let in yet.'},
    accepted: {kicker: 'You’re invited', title: 'Check your inbox',
      sub: 'Account created. Check your email and open the confirmation link to get into Myo.'},
    linksent: {kicker: 'You’re invited', title: 'Link sent',
      sub: 'Check your inbox for a sign-in link. Open it on this device.'},
    signedin: {kicker: 'You’re invited', title: 'Welcome back',
      sub: 'You’re already signed in on this device.'}
  };
  COPY.landing = {kicker: $('kicker').textContent, title: $('title').textContent, sub: $('sub').textContent};

  function show(state){
    body.dataset.state = state;
    const c = COPY[state] || COPY.landing;
    $('kicker').textContent = c.kicker; $('title').textContent = c.title; $('sub').textContent = c.sub;
    $('form').hidden = state !== 'landing';
    $('expired').hidden = state !== 'expired';
    $('accepted').hidden = state !== 'accepted' && state !== 'linksent';
    $('signedIn').hidden = state !== 'signedin';
    $('legal').hidden = state === 'signedin' || state === 'accepted';
  }

  // Supabase sends people back with an error in the URL hash (or query) when an email link is expired or already used.
  function linkError(){
    const h = new URLSearchParams(location.hash.replace(/^#/, ''));
    const q = new URLSearchParams(location.search);
    const get = k => h.get(k) || q.get(k);
    return !!(get('error') || get('error_code') || get('error_description'));
  }

  // ?state=expired|accepted|signedin shows a state for design review only. It changes nothing else.
  function previewState(){
    const s = new URLSearchParams(location.search).get('state');
    return ['expired', 'accepted', 'signedin', 'linksent'].includes(s) ? s : null;
  }

  // ---------- sign-in ----------
  const form = $('form'), email = $('email'), pw = $('password'), submit = $('submit'), msg = $('msg'), google = $('google');
  let MODE = 'up';
  function note(text, kind){ msg.textContent = text; msg.className = 'iv-msg' + (kind ? ' ' + kind : ''); }
  function setMode(m){
    MODE = m; $('mode').dataset.mode = m;
    document.querySelectorAll('#mode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    submit.textContent = m === 'up' ? 'Create account' : 'Sign in';
    pw.autocomplete = m === 'up' ? 'new-password' : 'current-password';
    note('');
  }
  document.querySelectorAll('#mode button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  [email, pw].forEach(i => i.addEventListener('input', () => i.removeAttribute('aria-invalid')));

  const unavailable = () => { note('The sign-in service didn’t load. Check your connection and try again.', 'err'); return !client; };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!client) return unavailable();
    const addr = email.value.trim();
    if (!addr || !email.checkValidity()) { email.setAttribute('aria-invalid', 'true'); note('Enter an email address like name@example.com.', 'err'); email.focus(); return; }
    if (pw.value.length < 6) { pw.setAttribute('aria-invalid', 'true'); note('Use a password of at least 6 characters.', 'err'); pw.focus(); return; }
    submit.disabled = true;
    if (MODE === 'up') {
      note('Creating your account…');
      const {data, error} = await client.auth.signUp({email: addr, password: pw.value, options: {emailRedirectTo: APP}});
      submit.disabled = false;
      if (error) { note('Couldn’t create your account: ' + error.message, 'err'); return; }
      // same rule as the app: never log in straight from sign-up; the confirmation email opens the app
      if (data.session) await client.auth.signOut().catch(() => {});
      pw.value = '';
      show('accepted');
      return;
    }
    note('Signing in…');
    const {data, error} = await client.auth.signInWithPassword({email: addr, password: pw.value});
    submit.disabled = false;
    if (error || !data.session) {
      note(error && !/confirm/i.test(error.message) ? error.message : 'Check your email and confirm your account before signing in.', 'err');
      return;
    }
    location.assign(APP);
  });

  google.addEventListener('click', async () => {
    if (!client) return unavailable();
    note('Opening Google…');
    const {error} = await window.signInWithGoogle(APP);   // src/supabaseClient.js
    if (error) note('Couldn’t start Google sign-in: ' + error.message, 'err');
  });

  $('magic').addEventListener('click', async () => {
    if (!client) return unavailable();
    const addr = email.value.trim();
    if (!addr || !email.checkValidity()) { email.setAttribute('aria-invalid', 'true'); note('Enter your email first, then we’ll send the link.', 'err'); email.focus(); return; }
    $('magic').disabled = true; note('Sending…');
    const {error} = await client.auth.signInWithOtp({email: addr, options: {emailRedirectTo: APP}});
    $('magic').disabled = false;
    if (error) { note('Couldn’t send the link: ' + error.message, 'err'); return; }
    show('linksent');
  });

  $('expiredSignIn').addEventListener('click', e => {
    e.preventDefault();
    // drop the error from the address bar so a reload shows the form again
    history.replaceState(null, '', location.pathname + location.search.replace(/([?&])state=expired&?/, '$1').replace(/[?&]$/, ''));
    show('landing'); setMode('in'); email.focus();
  });

  $('otherEmail').addEventListener('click', () => { show('landing'); setMode('up'); email.focus(); });

  // Google is only offered when it's switched on for the project, so it never leads to a bare error page
  async function providers(){
    try {
      const r = await fetch(SUPABASE_URL + '/auth/v1/settings', {headers: {apikey: SUPABASE_PUBLIC_KEY}});   // from src/supabaseClient.js
      const on = !!((await r.json()).external || {}).google;
      google.disabled = !on;
      if (!on) { const n = $('googleNote'); n.textContent = 'Google sign-in isn’t switched on yet. Use your email instead.'; n.hidden = false; }
    } catch (e) {}
  }

  function showSignedIn(user){
    const who = $('who'); who.textContent = 'Signed in as '; const b = document.createElement('b'); b.textContent = (user && user.email) || 'your account'; who.append(b);
    show('signedin');
    $('signOut').onclick = async () => { if (client) await client.auth.signOut().catch(() => {}); location.reload(); };
  }

  // ---------- start ----------
  (async () => {
    inviteCode();
    let user = null;
    if (client) { try { user = (await client.auth.getSession()).data.session?.user || null; } catch (e) {} }
    const preview = previewState();
    if (preview === 'signedin') { showSignedIn(user); return; }
    if (user) { showSignedIn(user); return; }
    if (preview) { show(preview); if (preview === 'expired') providers(); return; }
    if (linkError()) { show('expired'); providers(); return; }
    show('landing');
    providers();
  })();
})();
