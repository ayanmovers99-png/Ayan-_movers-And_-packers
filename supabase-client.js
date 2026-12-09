import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

let clientPromise;
export async function getSupabase() {
  if (!clientPromise) {
    clientPromise = (async () => {
      try {
        const response = await fetch('/.netlify/functions/public-config', { headers: { Accept: 'application/json' } });
        if (!response.ok) return null;
        const config = await response.json();
        if (!config.supabaseUrl || !config.supabaseAnonKey) return null;
        window.AYAN_PUBLIC_CONFIG = config;
        return createClient(config.supabaseUrl, config.supabaseAnonKey, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        });
      } catch (error) {
        console.warn('Supabase public configuration is unavailable.', error);
        return null;
      }
    })();
  }
  return clientPromise;
}
