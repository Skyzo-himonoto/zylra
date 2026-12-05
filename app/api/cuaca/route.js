// GET /api/cuaca?tanggal=YYYY-MM-DD → prakiraan untuk tanggal itu.
// Koordinat sekolah dibaca di SERVER (SEKOLAH_LAT / SEKOLAH_LNG) dan TIDAK pernah dikirim ke browser.
import { userDariToken } from "../../../lib/supabaseServer";

export const runtime = "nodejs";
export const preferredRegion = "sin1";

export async function GET(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return Response.json({ error: "Belum login." }, { status: 401 });

    const tanggal = new URL(req.url).searchParams.get("tanggal") || "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return Response.json({ error: "Tanggal tidak valid." }, { status: 400 });

    const lat = Number(process.env.SEKOLAH_LAT), lng = Number(process.env.SEKOLAH_LNG);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return Response.json({ tersedia: false });

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=Asia%2FJakarta&start_date=${tanggal}&end_date=${tanggal}`;
    const r = await fetch(url, { next: { revalidate: 1800 } });
    const j = await r.json();
    const d = j.daily;
    if (!d?.time?.length) return Response.json({ tersedia: false });

    return Response.json({
      tersedia: true,
      min: d.temperature_2m_min[0],
      max: d.temperature_2m_max[0],
      hujan: d.precipitation_probability_max[0] ?? 0,
    });
  } catch (e) {
    return Response.json({ tersedia: false });
  }
}
