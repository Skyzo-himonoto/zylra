// POST /api/push/kirim { judul, isi, untuk? } → kirim notifikasi.
// Admin: kirim ke semua. Jika "untuk" (uid) diisi, hanya ke pengguna itu (dipakai untuk keputusan izin).
import { adminDb, userDariToken } from "../../../../lib/supabaseServer";
import { siapkanPush } from "../../../../lib/push";

export const runtime = "nodejs";
// Jalankan dekat database Supabase (Singapura) supaya respons lebih cepat
export const preferredRegion = "sin1";

export async function POST(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return Response.json({ error: "Belum login." }, { status: 401 });
    const db = adminDb();
    const { data: me } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (me?.role !== "admin") return Response.json({ error: "Hanya admin." }, { status: 403 });

    const { judul, isi, untuk } = await req.json().catch(() => ({}));
    const payload = JSON.stringify({ judul: String(judul || "Zylra").slice(0, 80), isi: String(isi || "").slice(0, 160) });

    let q = db.from("push_subscriptions").select("*");
    if (untuk) q = q.eq("user_id", untuk);
    const { data: subs } = await q;
    const wp = siapkanPush();

    let terkirim = 0, gagal = 0;
    for (const s of subs || []) {
      try {
        await wp.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
        terkirim++;
      } catch (err) {
        gagal++;
        // Langganan sudah tidak berlaku: hapus
        if (err.statusCode === 404 || err.statusCode === 410) {
          await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        }
      }
    }
    return Response.json({ ok: true, terkirim, gagal });
  } catch (e) {
    return Response.json({ error: "Gagal mengirim notifikasi." }, { status: 500 });
  }
}
