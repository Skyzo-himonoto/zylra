// POST /api/chat/lapor { pesan_id, alasan } → laporkan pesan ke admin.
import { adminDb, userDariToken } from "../../../../lib/supabaseServer";

export const runtime = "nodejs";
export const preferredRegion = "sin1";

export async function POST(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return Response.json({ error: "Belum login." }, { status: 401 });
    const { pesan_id, alasan = "" } = await req.json().catch(() => ({}));
    if (!/^[0-9a-f-]{36}$/i.test(String(pesan_id || ""))) return Response.json({ error: "Pesan tidak valid." }, { status: 400 });
    const { error } = await adminDb().from("chat_laporan").insert({
      pesan_id, pelapor_id: user.id, alasan: String(alasan).slice(0, 200),
    });
    if (error) return Response.json({ error: "Gagal melapor." }, { status: 500 });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: "Gagal melapor." }, { status: 500 });
  }
}
