// POST /api/chat/kirim { room_id, kind: "teks"|"stiker", isi } → simpan pesan setelah difilter.
import { adminDb, userDariToken } from "../../../../lib/supabaseServer";
import { adaKataKasar, stikerValid } from "../../../../lib/filter";

export const runtime = "nodejs";
export const preferredRegion = "sin1";

export async function POST(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return Response.json({ error: "Belum login." }, { status: 401 });
    const { room_id, kind = "teks", isi = "" } = await req.json().catch(() => ({}));
    if (!/^[0-9a-f-]{36}$/i.test(String(room_id || ""))) return Response.json({ error: "Ruang tidak valid." }, { status: 400 });

    const db = adminDb();
    // Pastikan pengirim berhak di ruang ini
    const { data: room } = await db.from("chat_room").select("tipe").eq("id", room_id).maybeSingle();
    if (!room) return Response.json({ error: "Ruang tidak ditemukan." }, { status: 404 });
    if (room.tipe !== "publik") {
      const { data: a } = await db.from("chat_anggota").select("user_id").eq("room_id", room_id).eq("user_id", user.id).maybeSingle();
      if (!a) return Response.json({ error: "Kamu bukan anggota ruang ini." }, { status: 403 });
    }

    let teks = String(isi).trim();
    if (kind === "stiker") {
      if (!stikerValid(teks)) return Response.json({ error: "Stiker tidak tersedia." }, { status: 400 });
    } else {
      if (kind !== "teks" || !teks) return Response.json({ error: "Pesan kosong." }, { status: 400 });
      if (teks.length > 300) return Response.json({ error: "Pesan maksimal 300 karakter." }, { status: 400 });
      if (adaKataKasar(teks)) return Response.json({ error: "Pesan mengandung kata yang tidak pantas." }, { status: 422 });
    }

    // Batas laju: maksimal 8 pesan per 30 detik per pengguna
    const sejak = new Date(Date.now() - 30000).toISOString();
    const { count } = await db.from("chat_pesan").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", sejak);
    if ((count || 0) >= 8) return Response.json({ error: "Terlalu cepat. Tunggu sebentar lalu kirim lagi." }, { status: 429 });

    const { data: prof } = await db.from("profiles").select("nama").eq("id", user.id).maybeSingle();
    const { error } = await db.from("chat_pesan").insert({
      room_id, user_id: user.id, nama: prof?.nama || user.email || "Anggota", kind, isi: teks,
    });
    if (error) return Response.json({ error: "Gagal mengirim pesan." }, { status: 500 });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: "Gagal mengirim pesan." }, { status: 500 });
  }
}
