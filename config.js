// Supabase project for the Vercel build. The publishable key is safe in the browser:
// row-level security limits every request to the signed-in user's own rows.
window.RD_CONFIG = {
  supabaseUrl: 'https://cctgvvflvdlgofcytzld.supabase.co',
  supabaseKey: 'sb_publishable_tU7N3kRw4urjwHLXDi8rMw_tATZWiJC',
  // Google OAuth client ID (public) for reading private Google Sheets, read-only. Leave empty to allow shared links only.
  googleClientId: '',
  // Google sign-in straight from this site, so Google's account screen names myohealth.live and not the Supabase address.
  // The same public web client ID Supabase uses. Leave empty to sign in through Supabase's own redirect instead.
  // Needs these under Authorized redirect URIs on that client in Google Cloud: https://www.myohealth.live/app (and any other page address you sign in from).
  googleSignInClientId: '471817058740-27lm0qv2himjibqlimiju57m2bprh08i.apps.googleusercontent.com',
  // Hosts whose /app address is listed under Authorized redirect URIs. Other hosts sign in through Supabase.
  googleSignInHosts: ['www.myohealth.live', 'myohealth.live'],
  // Google file picker for Connected apps → Google Sheets (public values; restrict the API key to this site's URLs)
  googlePickerApiKey: 'AIzaSyDbewy4lUUPueToEgKlMOul2psWFEN-D0o',
  googleAppId: '471817058740'
};
