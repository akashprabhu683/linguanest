import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are required')
}

const validatedSupabaseUrl: string = supabaseUrl
const validatedPublishableKey: string = supabasePublishableKey

export const supabase = createClient(validatedSupabaseUrl, validatedPublishableKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
})

export function createUserSupabaseClient(accessToken: string) {
  return createClient(validatedSupabaseUrl, validatedPublishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  })
}
