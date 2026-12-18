// Proxy server untuk Sepia Search (PeerTube). Fetch dilakukan dari server, bukan dari browser,
// supaya tidak kena CORS dan ada timeout. Respons mentah (data) diteruskan; mapping ada di lib/peertube.js.
export const dynamic = "force-dynamic";

export async function GET(req) {
  const q = new URL(req.url).searchParams.get("q") || "";
  if (!q.trim()) return Response.json({ data: [] });
  try {
    const r = await fetch(`https://sepiasearch.org/api/v1/search/videos?search=${encodeURIComponent(q)}`, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!r.ok) return Response.json({ data: null, error: "upstream " + r.status }, { status: 502 });
    const j = await r.json();
    return Response.json({ data: Array.isArray(j.data) ? j.data : [] });
  } catch (e) {
    return Response.json({ data: null, error: "jaringan/timeout" }, { status: 502 });
  }
}
