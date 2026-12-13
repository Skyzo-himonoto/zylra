// Ambil lirik tersinkron dari LRCLIB (sumber terbuka). Hanya dipanggil dari server.
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req) {
  const u = new URL(req.url);
  const artist = (u.searchParams.get("artist") || "").slice(0, 120);
  const track = (u.searchParams.get("track") || "").slice(0, 160);
  const durasi = Number(u.searchParams.get("duration") || 0);
  const kosong = { synced: null, plain: null };
  if (!artist || !track) return NextResponse.json(kosong);

  const p = new URLSearchParams({ artist_name: artist, track_name: track });
  if (durasi > 0) p.set("duration", String(Math.round(durasi)));
  try {
    const r = await fetch(`https://lrclib.net/api/get?${p}`, {
      headers: { "User-Agent": "Zylra/1.0 (https://zylra.vercel.app)" },
      cache: "no-store",
    });
    if (!r.ok) return NextResponse.json(kosong);
    const j = await r.json();
    return NextResponse.json(
      { synced: j.syncedLyrics || null, plain: j.plainLyrics ? true : null },
      { headers: { "Cache-Control": "public, s-maxage=86400" } }
    );
  } catch (e) {
    return NextResponse.json(kosong);
  }
}
