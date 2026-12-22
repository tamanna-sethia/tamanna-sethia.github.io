/* Your project settings. Paste the two values from Supabase (Project Settings > API).
   The key here is the public "anon" key. It is safe to publish: the database rules
   only ever let a signed-in person read and write their own rows. */
window.REP_CONFIG = {
  supabaseUrl: 'https://nhobwfxmcyeujbqsfait.supabase.co/rest/v1/',
  supabaseKey: 'sb_publishable_Y1T3dlKVAGUb5O2KrCMXag_ui2GeYRU',
  signIn: ['google']   // Google sign-in only. Add 'email' to also allow email links (needs your own email sender)
};
