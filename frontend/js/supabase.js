const SUPABASE_URL = "https://gjgnoxfpqyoqdrnjiihn.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_llc-6pOCuKYbfsKDc6Z1pg_Hjj8TPA7";
const DELETE_BEAT_PASSWORD = "mickey4758@";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

window.SUPABASE_URL = SUPABASE_URL;
window.db = db;
window.DELETE_BEAT_PASSWORD = DELETE_BEAT_PASSWORD;