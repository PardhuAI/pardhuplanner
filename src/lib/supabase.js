import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anon) {
  console.error(
    '[Supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. ' +
    'Copy .env.example to .env.local and fill in your Supabase project credentials. ' +
    'See SETUP.md for details.'
  )
}

export const supabase = createClient(url || 'http://localhost', anon || 'placeholder', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'planner-auth',
    storage: window.localStorage,
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
})

export const isSupabaseConfigured = () => Boolean(url && anon)
