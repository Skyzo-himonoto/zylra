import { supabase } from "./supabase";

// Ambil peran pengguna dari tabel profiles (role dikelola server/admin, tidak dari browser).
export async function ambilRole(uid) {
  const { data } = await supabase.from("profiles").select("role").eq("id", uid).single();
  return data?.role || "anggota";
}
