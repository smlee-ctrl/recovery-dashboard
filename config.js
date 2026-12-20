// Supabase project for the Vercel build. The publishable key is safe in the browser:
// row-level security limits every request to the signed-in user's own rows.
window.RD_CONFIG = {
  supabaseUrl: 'https://cctgvvflvdlgofcytzld.supabase.co',
  supabaseKey: 'sb_publishable_tU7N3kRw4urjwHLXDi8rMw_tATZWiJC',
  // Google OAuth client ID (public) for reading private Google Sheets, read-only. Leave empty to allow shared links only.
  googleClientId: '',
  // Google file picker for Connected apps → Google Sheets (public values; restrict the API key to this site's URLs)
  googlePickerApiKey: 'AIzaSyDbewy4lUUPueToEgKlMOul2psWFEN-D0o',
  googleAppId: '471817058740'
};
