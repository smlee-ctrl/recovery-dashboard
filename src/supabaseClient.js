// Supabase connection for the Vercel build.
// Replace these two values to point the app at a different Supabase project.
// The publishable key is meant to be public: row-level security limits each request to the signed-in user's own rows.
const SUPABASE_URL = 'https://cctgvvflvdlgofcytzld.supabase.co';   // the project URL, without /rest/v1/ (supabase-js adds that itself)
const SUPABASE_PUBLIC_KEY = 'sb_publishable_tU7N3kRw4urjwHLXDi8rMw_tATZWiJC';

// supabase-js is loaded from the CDN as window.supabase (see build.sh). One shared client for the whole page:
// two clients would each keep their own copy of the session.
window.supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY) : null;

// Google sign-in through Supabase OAuth. Sends the browser to Google, which returns to this same page;
// supabase-js then reads the session from the returned URL and keeps it in local storage.
// Resolves with {error} when the redirect could not start (for example, Google is switched off in Supabase).
window.signInWithGoogle = async function signInWithGoogle(redirectTo){
  const c = window.supabaseClient;
  if (!c) return {error: new Error('The sign-in service didn’t load. Check your connection and try again.')};
  const {error} = await c.auth.signInWithOAuth({
    provider: 'google',
    options: {redirectTo: redirectTo || location.origin + location.pathname, queryParams: {prompt: 'select_account'}}
  });
  return {error: error || null};
};
