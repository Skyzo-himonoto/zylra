// GET /api/sesi/qr?sesi=ID → kode QR terbaru (hanya admin).
import { adminDb, userDariToken } from "../../../../lib/supabaseServer";
import { buatKodeQR } from "../../../../lib/sesi";

export const runtime = "nodejs";
// Jalankan dekat database Supabase (Singapura) supaya respons lebih cepat
export const preferredRegion = "sin1";

export async function GET(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return Response.json({ error: "Belum login." }, { status: 401 });
    const db = adminDb();
    const { data: me } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (me?.role !== "admin") return Response.json({ error: "Hanya admin." }, { status: 403 });

    const sesiId = new URL(req.url).searchParams.get("sesi") || "";
    if (!/^[0-9a-f-]{36}$/i.test(sesiId)) return Response.json({ error: "Sesi tidak valid." }, { status: 400 });
    const { data: s } = await db.from("sesi").select("id").eq("id", sesiId).maybeSingle();
    if (!s) return Response.json({ error: "Sesi tidak ditemukan." }, { status: 404 });

    return Response.json(buatKodeQR(sesiId));
  } catch (e) {
    // Pesan ini tidak berisi kunci rahasia; hanya memberi tahu variabel yang belum diatur.
    return Response.json({ error: "Gagal membuat QR: " + (e.message || "error tidak diketahui") }, { status: 500 });
  }
}
