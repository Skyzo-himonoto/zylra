// POST /api/absen { sesi, qr, lat, lng } → mencatat absen setelah semua syarat dicek di server.
import { adminDb, userDariToken } from "../../../lib/supabaseServer";
import { cekKodeQR, jarakMeter, wibParts, RADIUS_DEFAULT } from "../../../lib/sesi";

export const runtime = "nodejs";
// Jalankan dekat database Supabase (Singapura) supaya respons lebih cepat
export const preferredRegion = "sin1";
const gagal = (pesan, status = 400) => Response.json({ ok: false, error: pesan }, { status });
const hm = (t) => String(t || "").slice(0, 5); // "07:30:00" → "07:30"

export async function POST(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return gagal("Belum login.", 401);

    const body = await req.json().catch(() => ({}));
    const sesiId = String(body.sesi || "");
    const lat = Number(body.lat), lng = Number(body.lng);
    if (!sesiId || !body.qr) return gagal("Data absen tidak lengkap.");
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return gagal("Lokasi belum terbaca. Izinkan akses lokasi.");

    // 1. QR harus valid dan masih berlaku
    if (!cekKodeQR(body.qr, sesiId)) return gagal("QR sudah tidak berlaku. Scan ulang QR di layar.");

    const db = adminDb();
    // 2. Sesi harus ada, untuk hari ini, dan sedang buka (waktu dari server)
    const { data: s } = await db.from("sesi").select("*").eq("id", sesiId).maybeSingle();
    if (!s) return gagal("Sesi tidak ditemukan.", 404);
    const { tanggal, jam } = wibParts();
    if (s.tanggal !== tanggal) return gagal("Sesi ini bukan untuk hari ini.");
    if (jam < hm(s.jam_buka) || jam > hm(s.jam_tutup)) return gagal(`Absen dibuka ${hm(s.jam_buka)} sampai ${hm(s.jam_tutup)} WIB.`);

    // 3. Lokasi harus di dalam radius sekolah
    const radius = Number(s.radius) || RADIUS_DEFAULT;
    const jarak = jarakMeter(lat, lng, Number(s.lat), Number(s.lng));
    if (!Number.isFinite(jarak) || jarak > radius) return gagal("Kamu di luar area sekolah.");

    // 4. Nama diambil dari profil server, bukan dari browser
    const { data: prof } = await db.from("profiles").select("nama").eq("id", user.id).maybeSingle();
    const nama = prof?.nama || user.email || "Anggota";

    // 5. Simpan. Unique (sesi_id, user_id) mencegah absen ganda.
    const status = jam > hm(s.jam_telat) ? "Telat" : "Hadir";
    const { error } = await db.from("absen").insert({
      sesi_id: sesiId, user_id: user.id, nama, tanggal, jam, status,
      metode: "QR+GPS", jarak_m: Math.round(jarak),
    });
    if (error) {
      if (error.code === "23505") return gagal("Kamu sudah absen di sesi ini.", 409);
      return gagal("Gagal mencatat absen. Coba lagi.", 500);
    }
    return Response.json({ ok: true, status, jam });
  } catch (e) {
    return gagal("Gagal mencatat absen. Coba lagi.", 500);
  }
}
