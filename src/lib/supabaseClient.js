import { createClient } from '@supabase/supabase-js'

// Configured entirely from build-time env vars. When they are absent the app
// runs exactly as before: localStorage only, no auth, no sync. This keeps the
// current Netlify deploy working until the env vars are set.
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true, // completes magic-link sign-in on redirect
      },
    })
  : null
