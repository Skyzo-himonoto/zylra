// app/api/youtube/route.js
// GET /api/youtube            → trending musik (Indonesia)
// GET /api/youtube?q=judul    → cari musik
// Kunci YOUTUBE_API_KEY dibaca di SERVER dari Environment Variables Vercel (tipe Secret).
export const runtime = "nodejs";
export const preferredRegion = "sin1";

export async function GET(req) {
  const kunci = process.env.YOUTUBE_API_KEY;
  if (!kunci) return Response.json({ error: "YOUTUBE_API_KEY belum diatur." }, { status: 500 });

  const q = (new URL(req.url).searchParams.get("q") || "").slice(0, 80);
  const p = new URLSearchParams({ part: "snippet", videoCategoryId: "10", maxResults: "20", key: kunci });
  let url;
  if (q) {
    p.set("type", "video"); p.set("q", q);
    url = `https://www.googleapis.com/youtube/v3/search?${p}`;
  } else {
    p.set("chart", "mostPopular"); p.set("regionCode", "ID");
    url = `https://www.googleapis.com/youtube/v3/videos?${p}`;
  }

  try {
    const r = await fetch(url, { next: { revalidate: 600 } });
    const j = await r.json();
    if (!r.ok) return Response.json({ error: "YouTube menolak permintaan." }, { status: 502 });
    const items = (j.items || []).map((it) => ({
      id: typeof it.id === "string" ? it.id : it.id?.videoId,
      title: it.snippet?.title,
      channel: it.snippet?.channelTitle,
      thumb: it.snippet?.thumbnails?.medium?.url || it.snippet?.thumbnails?.default?.url || "",
    })).filter((x) => x.id);
    return Response.json({ items });
  } catch (e) {
    return Response.json({ error: "Gagal menghubungi YouTube." }, { status: 500 });
  }
}
