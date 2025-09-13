import { createBrowserClient } from '@supabase/ssr'
import { config } from '@/lib/config'

export function createClient() {
  const supabaseConfig = config.supabase;
  return createBrowserClient(
    supabaseConfig.url,
    supabaseConfig.anonKey
  )
}
