import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

function isValidConfig(url: string, key: string): boolean {
  if (!url || !key) return false;
  if (!/^https?:\/\//i.test(url)) return false;
  if (url.includes('your-project-id') || key.includes('your_supabase')) {
    return false;
  }
  return true;
}

export const isSupabaseConfigured = isValidConfig(supabaseUrl, supabaseKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
