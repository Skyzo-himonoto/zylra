// POST /api/push/subscribe → simpan langganan perangkat milik pengguna yang login.
import { adminDb, userDariToken } from "../../../../lib/supabaseServer";

export const runtime = "nodejs";
// Jalankan dekat database Supabase (Singapura) supaya respons lebih cepat
export const preferredRegion = "sin1";

export async function POST(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return Response.json({ error: "Belum login." }, { status: 401 });
    const { endpoint, keys } = await req.json().catch(() => ({}));
    if (!endpoint || !keys?.p256dh || !keys?.auth) return Response.json({ error: "Langganan tidak valid." }, { status: 400 });
    const { error } = await adminDb().from("push_subscriptions").upsert(
      { user_id: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth },
      { onConflict: "endpoint" }
    );
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: "Gagal menyimpan langganan." }, { status: 500 });
  }
}
