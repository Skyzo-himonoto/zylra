// POST /api/admin/akun { user_id, aksi: "bekukan" | "buka" } → admin membekukan/membuka akun.
// Akun beku tidak bisa masuk lagi. Tercatat di riwayat tindakan.
import { adminDb, userDariToken } from "../../../../lib/supabaseServer";

export const runtime = "nodejs";
export const preferredRegion = "sin1";

export async function POST(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return Response.json({ error: "Belum login." }, { status: 401 });
    const db = adminDb();
    const { data: me } = await db.from("profiles").select("role, nama").eq("id", user.id).maybeSingle();
    if (me?.role !== "admin") return Response.json({ error: "Hanya admin." }, { status: 403 });

    const { user_id, aksi } = await req.json().catch(() => ({}));
    if (!/^[0-9a-f-]{36}$/i.test(String(user_id || ""))) return Response.json({ error: "Akun tidak valid." }, { status: 400 });
    if (user_id === user.id) return Response.json({ error: "Tidak bisa membekukan akun sendiri." }, { status: 400 });

    const beku = aksi === "bekukan";
    const { error } = await db.auth.admin.updateUserById(user_id, { ban_duration: beku ? "876000h" : "none" });
    if (error) return Response.json({ error: error.message }, { status: 500 });

    const { data: target } = await db.from("profiles").select("nama").eq("id", user_id).maybeSingle();
    await db.from("audit_logs").insert({
      pelaku_id: user.id, pelaku_nama: me.nama || "Admin", tabel: "akun", aksi: "UPDATE",
      ringkasan: `${beku ? "membekukan" : "membuka"} akun ${target?.nama || ""}`.trim(),
    });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: "Gagal memproses akun." }, { status: 500 });
  }
}
