// Validasi link YouTube yang ditempel admin. Dipakai hanya untuk video yang dipilih manual,
// BUKAN untuk mencocokkan otomatis dari lagu Spotify. Key hanya ada di server.
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KEY = process.env.YOUTUBE_API_KEY;

function balas(status, kode, pesan) {
  return NextResponse.json({ error: kode, message: pesan }, { status, headers: { "Cache-Control": "no-store" } });
}

function idDariLink(input) {
  const m = String(input || "").trim().match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

function durasiDetik(iso) {
  const m = String(iso || "").match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  const [h, mn, s] = m.slice(1).map((x) => Number(x || 0));
  return h * 3600 + mn * 60 + s;
}

export async function GET(req) {
  const link = new URL(req.url).searchParams.get("url") || "";
  const id = idDariLink(link);
  if (!id) return balas(400, "link", "Link YouTube tidak valid");
  if (!KEY) return balas(500, "config", "YOUTUBE_API_KEY belum diatur di server");

  const r = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${id}&key=${KEY}`,
    { cache: "no-store" }
  );
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    const alasan = j?.error?.errors?.[0]?.reason || "";
    if (["quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded"].includes(alasan))
      return balas(429, "quota", "Kuota YouTube hari ini habis, coba lagi besok");
    return balas(502, "gagal", "Gagal menghubungi YouTube, coba lagi");
  }

  const it = (await r.json()).items?.[0];
  if (!it) return balas(404, "tidak_ada", "Video tidak ditemukan. Cek link-nya.");
  if (it.status?.privacyStatus === "private") return balas(422, "private", "Video ini private, tidak bisa diputar");
  if (it.status?.embeddable === false) return balas(422, "embed", "Video ini tidak bisa diputar di luar YouTube");

  const th = it.snippet?.thumbnails || {};
  const cover = (th.maxres || th.standard || th.high || th.medium || th.default || {}).url || "";
  return NextResponse.json(
    {
      ok: true,
      videoId: id,
      judul: it.snippet?.title || "",
      artis: it.snippet?.channelTitle || "",
      cover,
      durasi: durasiDetik(it.contentDetails?.duration),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
