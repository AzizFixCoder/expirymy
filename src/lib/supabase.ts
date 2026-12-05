import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * The Supabase client, or null when the project isn't configured.
 * The app works fully without it (data stays on the device); sign-in and
 * cloud sync only appear when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.
 */
export const supabase: SupabaseClient | null =
  url && anonKey && !url.includes("your-project-ref") ? createClient(url, anonKey) : null;

/** Google sign-in shows only once it is enabled in Supabase (Authentication -> Providers). */
export const googleEnabled = import.meta.env.VITE_AUTH_GOOGLE === "1";
