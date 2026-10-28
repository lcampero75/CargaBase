import { createClient } from "@supabase/supabase-js";
const env = import.meta.env;
export const configured = Boolean(
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY,
);
const url = env.VITE_SUPABASE_URL || "https://unconfigured.supabase.co";
const key = env.VITE_SUPABASE_ANON_KEY || "unconfigured";
export const supabase = createClient(url, key);
export const signupClient = createClient(url, key, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    storageKey: "cargabase-user-creation",
  },
});
