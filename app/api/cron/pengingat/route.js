// GET /api/cron/pengingat → dipanggil Vercel Cron setiap hari.
// Mengirim pengingat push ke semua anggota jika ada kegiatan hari ini.
// Dilindungi CRON_SECRET: Vercel mengirimnya otomatis sebagai Authorization header.
import { adminDb } from "../../../../lib/supabaseServer";
import { siapkanPush } from "../../../../lib/push";
import { wibParts } from "../../../../lib/sesi";

export const runtime = "nodejs";
export const preferredRegion = "sin1";

export async function GET(req) {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia || req.headers.get("authorization") !== `Bearer ${rahasia}`) {
    return Response.json({ error: "Tidak diizinkan." }, { status: 401 });
  }
  try {
    const db = adminDb();
    const { tanggal } = wibParts();
    const { data: kegiatan } = await db.from("jadwal").select("judul, jam, tempat").eq("tanggal", tanggal).order("jam");
    if (!kegiatan?.length) return Response.json({ ok: true, pesan: "Tidak ada kegiatan hari ini." });

    const { data: subs } = await db.from("push_subscriptions").select("*");
    const wp = siapkanPush();
    const k = kegiatan[0];
    const payload = JSON.stringify({
      judul: kegiatan.length > 1 ? `${kegiatan.length} kegiatan hari ini` : "Latihan hari ini",
      isi: `${k.judul} pukul ${String(k.jam).slice(0, 5)} WIB${k.tempat ? " di " + k.tempat : ""}.`,
    });

    let terkirim = 0, gagal = 0;
    for (const s of subs || []) {
      try {
        await wp.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
        terkirim++;
      } catch (err) {
        gagal++;
        if (err.statusCode === 404 || err.statusCode === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
      }
    }
    return Response.json({ ok: true, terkirim, gagal });
  } catch (e) {
    return Response.json({ error: "Gagal mengirim pengingat." }, { status: 500 });
  }
}
