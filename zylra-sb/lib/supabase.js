// Klien Supabase untuk browser. Hanya memakai anon key (aman dipublikasikan).
// Keamanan data dijaga oleh Row Level Security di supabase/schema.sql.
// Service role key TIDAK boleh dipakai di sini (hanya untuk server).
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
