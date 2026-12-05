// POST /api/chat/room
//  { aksi: "buat", nama }  → admin membuat ruang privat dengan kode undangan
//  { aksi: "gabung", kode } → anggota masuk ruang privat dengan kode
import { adminDb, userDariToken } from "../../../../lib/supabaseServer";
import { randomBytes } from "crypto";

export const runtime = "nodejs";
export const preferredRegion = "sin1";

function kodeAcak() {
  const huruf = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const b = randomBytes(8);
  return Array.from(b, (x) => huruf[x % huruf.length]).join("");
}

export async function POST(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return Response.json({ error: "Belum login." }, { status: 401 });
    const db = adminDb();
    const body = await req.json().catch(() => ({}));

    if (body.aksi === "buat") {
      const { data: me } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (me?.role !== "admin") return Response.json({ error: "Hanya admin." }, { status: 403 });
      const nama = String(body.nama || "").trim().slice(0, 60);
      if (!nama) return Response.json({ error: "Nama ruang wajib diisi." }, { status: 400 });
      const kode = kodeAcak();
      const { data, error } = await db.from("chat_room").insert({ nama, tipe: "privat", kode, dibuat_oleh: user.id }).select("id").single();
      if (error) return Response.json({ error: error.message }, { status: 500 });
      await db.from("chat_anggota").insert({ room_id: data.id, user_id: user.id });
      return Response.json({ ok: true, kode });
    }

    if (body.aksi === "gabung") {
      const kode = String(body.kode || "").trim().toUpperCase();
      const { data: room } = await db.from("chat_room").select("id, nama").eq("kode", kode).maybeSingle();
      if (!room) return Response.json({ error: "Kode ruang tidak ditemukan." }, { status: 404 });
      await db.from("chat_anggota").upsert({ room_id: room.id, user_id: user.id }, { onConflict: "room_id,user_id" });
      return Response.json({ ok: true, nama: room.nama });
    }

    return Response.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  } catch (e) {
    return Response.json({ error: "Gagal memproses ruang." }, { status: 500 });
  }
}
