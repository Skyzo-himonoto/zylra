// GET /api/sesi/qr?sesi=ID  → kode QR terbaru untuk sesi (hanya admin).
import { adminAuth, adminDb } from "../../../../lib/admin";
import { buatKodeQR } from "../../../../lib/sesi";

export const runtime = "nodejs";

export async function GET(req) {
  try {
    const header = req.headers.get("authorization") || "";
    if (!header.startsWith("Bearer ")) return Response.json({ error: "Belum login." }, { status: 401 });
    const decoded = await adminAuth().verifyIdToken(header.slice(7));
    const me = await adminDb().collection("users").doc(decoded.uid).get();
    if (!me.exists || me.data().role !== "admin") return Response.json({ error: "Hanya admin." }, { status: 403 });

    const sesiId = new URL(req.url).searchParams.get("sesi") || "";
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(sesiId)) return Response.json({ error: "Sesi tidak valid." }, { status: 400 });
    const s = await adminDb().collection("sesi").doc(sesiId).get();
    if (!s.exists) return Response.json({ error: "Sesi tidak ditemukan." }, { status: 404 });

    return Response.json(buatKodeQR(sesiId));
  } catch (e) {
    return Response.json({ error: "Gagal membuat QR." }, { status: 500 });
  }
}
