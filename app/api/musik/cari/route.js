// GET /api/musik/cari?q=… → daftar lagu Creative Commons dari Jamendo (kunci disimpan di server).
import { userDariToken } from "../../../../lib/supabaseServer";

export const runtime = "nodejs";
export const preferredRegion = "sin1";

export async function GET(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return Response.json({ error: "Belum login." }, { status: 401 });
    const kunci = process.env.JAMENDO_CLIENT_ID;
    if (!kunci) return Response.json({ error: "Musik belum diatur." }, { status: 500 });

    const q = (new URL(req.url).searchParams.get("q") || "").slice(0, 80);
    const p = new URLSearchParams({
      client_id: kunci, format: "json", limit: "20", audioformat: "mp32", imagesize: "200",
    });
    if (q) p.set("search", q); else p.set("order", "popularity_week");

    const r = await fetch(`https://api.jamendo.com/v3.0/tracks/?${p.toString()}`, { next: { revalidate: 300 } });
    const j = await r.json();
    const tracks = (j.results || []).map((t) => ({
      id: t.id, nama: t.name, artis: t.artist_name, sampul: t.album_image,
      audio: t.audio, lisensi: t.license_ccurl, tautan: t.shareurl,
    })).filter((t) => t.audio);
    return Response.json({ tracks });
  } catch (e) {
    return Response.json({ error: "Gagal memuat musik." }, { status: 500 });
  }
}
