import { createClient } from '@supabase/supabase-js';

// @ts-ignore
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
// @ts-ignore
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isSupabaseConfigured = supabaseUrl && supabaseAnonKey;

if (!isSupabaseConfigured) {
    console.warn("Supabase is not configured. Cloud sync will be disabled.");
}

// Create a dummy client or the real one. 
// We cast the dummy to any to avoid complex type mocking, as this is a fail-safe.
export const supabase = isSupabaseConfigured
    ? createClient(supabaseUrl, supabaseAnonKey)
    : {
        auth: {
            getSession: async () => ({ data: { session: null }, error: null }),
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => { } } } }),
            signUp: async () => ({ error: new Error("Supabase not configured") }),
            signInWithPassword: async () => ({ error: new Error("Supabase not configured") }),
            signOut: async () => ({ error: null }),
        },
        from: () => ({
            select: async () => ({ data: [], error: new Error("Supabase not configured") }),
            upsert: async () => ({ error: new Error("Supabase not configured") }),
        })
    } as any;
