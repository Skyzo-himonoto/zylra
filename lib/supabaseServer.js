// Klien Supabase KHUSUS SERVER (API route). Memakai service role key yang hanya ada di Vercel.
// JANGAN pernah memakai file ini di komponen browser (tidak ada prefix NEXT_PUBLIC).
import { createClient } from "@supabase/supabase-js";

export function adminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Variabel Supabase server belum diatur");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Ambil pengguna dari token login (access token) yang dikirim browser.
export async function userDariToken(req) {
  const h = req.headers.get("authorization") || "";
  if (!h.startsWith("Bearer ")) return null;
  const { data, error } = await adminDb().auth.getUser(h.slice(7));
  return error ? null : data.user;
}
