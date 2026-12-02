// POST /api/absen  { sesi, qr, lat, lng } → mencatat absen setelah semua syarat dicek di server.
import { adminAuth, adminDb } from "../../../lib/admin";
import { FieldValue } from "firebase-admin/firestore";
import { cekKodeQR, jarakMeter, wibParts, RADIUS_DEFAULT } from "../../../lib/sesi";

export const runtime = "nodejs";

const gagal = (pesan, status = 400) => Response.json({ ok: false, error: pesan }, { status });

export async function POST(req) {
  try {
    const header = req.headers.get("authorization") || "";
    if (!header.startsWith("Bearer ")) return gagal("Belum login.", 401);
    const decoded = await adminAuth().verifyIdToken(header.slice(7));
    const db = adminDb();

    const body = await req.json().catch(() => ({}));
    const sesiId = String(body.sesi || "").slice(0, 100);
    const lat = Number(body.lat), lng = Number(body.lng);
    if (!sesiId || !body.qr) return gagal("Data absen tidak lengkap.");
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return gagal("Lokasi belum terbaca. Izinkan akses lokasi.");

    // 1. QR harus valid dan masih berlaku
    if (!cekKodeQR(body.qr, sesiId)) return gagal("QR sudah tidak berlaku. Scan ulang QR di layar.");

    // 2. Sesi harus ada dan sedang buka (jam WIB dari server)
    const sSnap = await db.collection("sesi").doc(sesiId).get();
    if (!sSnap.exists) return gagal("Sesi tidak ditemukan.", 404);
    const s = sSnap.data();
    const { tanggal, jam } = wibParts();
    if (s.tanggal !== tanggal) return gagal("Sesi ini bukan untuk hari ini.");
    if (jam < s.jam_buka || jam > s.jam_tutup) return gagal(`Absen dibuka ${s.jam_buka} sampai ${s.jam_tutup} WIB.`);

    // 3. Lokasi harus di dalam radius sekolah
    const radius = Number(s.radius) || RADIUS_DEFAULT;
    const jarak = jarakMeter(lat, lng, Number(s.lat), Number(s.lng));
    if (!Number.isFinite(jarak) || jarak > radius) return gagal("Kamu di luar area sekolah.");

    // 4. Satu absen per siswa per sesi
    const idAbsen = `${sesiId}_${decoded.uid}`;
    const ref = db.collection("absen").doc(idAbsen);
    const ada = await ref.get();
    if (ada.exists) return gagal("Kamu sudah absen di sesi ini.", 409);

    // 5. Nama diambil dari profil server, bukan dari browser
    const profil = await db.collection("users").doc(decoded.uid).get();
    const nama = profil.exists ? profil.data().nama || decoded.email : decoded.email;

    const status = jam > s.jam_telat ? "Telat" : "Hadir";
    await ref.create({
      uid: decoded.uid, nama, sesi: sesiId, nama_sesi: s.nama || "",
      tanggal, jam, status, metode: "QR+GPS", jarak_m: Math.round(jarak),
      created_at: FieldValue.serverTimestamp(),
    });
    return Response.json({ ok: true, status, jam });
  } catch (e) {
    return gagal("Gagal mencatat absen. Coba lagi.", 500);
  }
}
