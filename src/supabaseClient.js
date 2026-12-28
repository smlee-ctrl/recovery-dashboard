// Supabase connection for the Vercel build.
// Replace these two values to point the app at a different Supabase project.
// The publishable key is meant to be public: row-level security limits each request to the signed-in user's own rows.
const SUPABASE_URL = 'https://cctgvvflvdlgofcytzld.supabase.co';   // the project URL, without /rest/v1/ (supabase-js adds that itself)
const SUPABASE_PUBLIC_KEY = 'sb_publishable_tU7N3kRw4urjwHLXDi8rMw_tATZWiJC';

// supabase-js is loaded from the CDN as window.supabase (see build.sh). One shared client for the whole page:
// two clients would each keep their own copy of the session.
window.supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY) : null;

// Google sign-in. Two routes:
// 1. Direct (RD_CONFIG.googleSignInClientId set): the browser goes to Google with this page as the return address, so
//    Google's account screen names this site. Google returns an ID token in the URL fragment; it is handed to Supabase
//    with signInWithIdToken, which checks it and starts the session. A one-time nonce (raw kept in sessionStorage,
//    its SHA-256 sent to Google) and a random state stop a token from another sign-in being replayed here.
// 2. Through Supabase (fallback): Supabase's own OAuth redirect, which Google shows as the Supabase project address.
// Resolves with {error} when the redirect could not start.
const GSI_KEY = 'myo.gsi';
// Google only returns people to addresses listed on the client, so the direct route is used only on those hosts.
// Anywhere else (localhost, preview links) sign-in goes through Supabase, which Google already accepts.
const gsiHosts = () => (window.RD_CONFIG && window.RD_CONFIG.googleSignInHosts) || ['www.myohealth.live', 'myohealth.live'];
const gsiClientId = () => (gsiHosts().includes(location.hostname) && window.RD_CONFIG && window.RD_CONFIG.googleSignInClientId) || '';
const rand = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
async function sha256hex(t){ const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join(''); }

window.signInWithGoogle = async function signInWithGoogle(redirectTo){
  const c = window.supabaseClient;
  if (!c) return {error: new Error('The sign-in service didn’t load. Check your connection and try again.')};
  const back = redirectTo || location.origin + location.pathname;
  const id = gsiClientId();
  if (id && window.crypto && crypto.subtle) {
    const nonce = rand(), state = rand();
    try { sessionStorage.setItem(GSI_KEY, JSON.stringify({nonce, state, t: Date.now()})); }
    catch (e) { return {error: new Error('This browser is blocking site storage, which sign-in needs.')}; }
    const q = new URLSearchParams({client_id: id, redirect_uri: back, response_type: 'id_token', scope: 'openid email profile',
      nonce: await sha256hex(nonce), state, prompt: 'select_account'});
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + q);
    return {error: null};
  }
  const {error} = await c.auth.signInWithOAuth({
    provider: 'google',
    options: {redirectTo: back, queryParams: {prompt: 'select_account'}}
  });
  return {error: error || null};
};

// Finish a direct Google sign-in when Google has sent the browser back here. Runs once on load; the fragment is
// removed straight away so the token is never left in the address bar or history.
window.googleSignInDone = (async () => {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has('id_token') && !(h.has('error') && h.has('state'))) return null;
  history.replaceState(null, '', location.pathname + location.search);
  let saved = null; try { saved = JSON.parse(sessionStorage.getItem(GSI_KEY) || 'null'); sessionStorage.removeItem(GSI_KEY); } catch (e) {}
  if (!saved || h.get('state') !== saved.state || Date.now() - saved.t > 15 * 60 * 1000) return {error: new Error('That sign-in link didn’t start here or has expired. Try signing in again.')};
  if (h.has('error')) return {error: new Error(h.get('error') === 'access_denied' ? 'Google sign-in was cancelled.' : 'Google sign-in didn’t finish (' + h.get('error') + ').')};
  const c = window.supabaseClient;
  if (!c) return {error: new Error('The sign-in service didn’t load. Check your connection and try again.')};
  const {error} = await c.auth.signInWithIdToken({provider: 'google', token: h.get('id_token'), nonce: saved.nonce});
  return {error: error ? new Error('Google sign-in didn’t finish: ' + error.message + '. Try again.') : null};
})();
