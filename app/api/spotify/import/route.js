// Import metadata playlist publik Spotify (judul, artis, cover, link Spotify) untuk tampilan saja.
// Tidak ada audio Spotify yang diputar di Zylra, dan tidak ada pencarian ke YouTube / Audius.
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ROLE_BOLEH = ["admin", "sekretaris"];
const MAKS_HALAMAN = 5; // 5 x 100 = maksimal 500 lagu per import

let tokenCache = { token: null, exp: 0 };

class ErrorApp extends Error {
  constructor(status, kode, pesan) {
    super(pesan);
    this.status = status;
    this.kode = kode;
  }
}

function balas(status, isi) {
  return NextResponse.json(isi, { status, headers: { "Cache-Control": "no-store" } });
}

// Ambil token Spotify (Client Credentials). Secret dibaca dari env, tidak pernah ditulis di kode.
async function tokenSpotify() {
  if (tokenCache.token && Date.now() < tokenCache.exp - 60000) return tokenCache.token;
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) throw new ErrorApp(500, "config", "Kredensial Spotify belum diatur di server");

  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!r.ok) throw new ErrorApp(502, "token", "Token Spotify gagal dibuat. Cek Client ID dan Secret di Vercel.");
  const j = await r.json();
  tokenCache = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return tokenCache.token;
}

// Terima link https://open.spotify.com/playlist/ID?si=..., link berbahasa (/intl-id/playlist/ID), atau spotify:playlist:ID
function idPlaylist(input) {
  const m = String(input || "").match(/playlist[\/:]([A-Za-z0-9]{22})/);
  if (!m) throw new ErrorApp(400, "link", "Link playlist tidak valid. Contoh: https://open.spotify.com/playlist/xxxxxxxx");
  return m[1];
}

async function ambilLagu(playlistId, token) {
  const hasil = [];
  for (let h = 0; h < MAKS_HALAMAN; h++) {
    const url = `https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=100&offset=${h * 100}`;
    const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (r.status === 404) throw new ErrorApp(404, "tidak_ada", "Playlist tidak ditemukan. Link salah, atau playlist ini private.");
    if (r.status === 401 || r.status === 403) throw new ErrorApp(403, "akses", "Spotify menolak akses ke playlist ini. Pastikan playlist-nya publik.");
    if (!r.ok) throw new ErrorApp(502, "spotify", "Spotify sedang bermasalah, coba lagi nanti.");
    const j = await r.json();
    for (const it of j.items || []) {
      const t = it.track;
      if (!t || !t.id || t.is_local || t.type === "episode") continue;
      hasil.push({
        spotify_track_id: t.id,
        judul: t.name || "",
        artis: (t.artists || []).map((a) => a.name).join(", "),
        cover: t.album?.images?.[0]?.url || null,
        spotify_url: t.external_urls?.spotify || `https://open.spotify.com/track/${t.id}`,
        playlist_id: playlistId,
      });
    }
    if (!j.next) break;
  }
  return hasil;
}

// Hanya admin / sekretaris yang boleh import
async function cekAdmin(req) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) throw new ErrorApp(401, "login", "Login dulu untuk import playlist");
  const u = await fetch(`${SUPA}/auth/v1/user`, {
    headers: { apikey: ANON, Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!u.ok) throw new ErrorApp(401, "login", "Sesi kamu habis, silakan login ulang");
  const user = await u.json();
  const p = await fetch(`${SUPA}/rest/v1/profiles?id=eq.${user.id}&select=role`, {
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` },
    cache: "no-store",
  });
  const role = (await p.json())?.[0]?.role;
  if (!ROLE_BOLEH.includes(role)) throw new ErrorApp(403, "izin", "Hanya admin atau sekretaris yang bisa import playlist");
  return user;
}

// GET: daftar lagu Spotify yang sudah diimport (untuk ditampilkan)
export async function GET() {
  try {
    const r = await fetch(`${SUPA}/rest/v1/spotify_lagu?select=spotify_track_id,judul,artis,cover,spotify_url&order=dibuat.desc&limit=300`, {
      headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` },
      cache: "no-store",
    });
    if (!r.ok) throw new ErrorApp(500, "db", "Daftar lagu Spotify belum bisa dimuat");
    return balas(200, await r.json());
  } catch (e) {
    return balas(e.status || 500, { error: e.kode || "server", message: e.message || "Terjadi kesalahan" });
  }
}

// POST { url }: import playlist publik ke tabel spotify_lagu (tanpa duplikat)
export async function POST(req) {
  try {
    await cekAdmin(req);
    const body = await req.json().catch(() => ({}));
    const playlistId = idPlaylist(body.url);
    const token = await tokenSpotify();
    const lagu = await ambilLagu(playlistId, token);
    if (!lagu.length) return balas(200, { ok: true, ditambahkan: 0, total: 0, message: "Playlist kosong atau hanya berisi episode / lagu lokal" });

    const r = await fetch(`${SUPA}/rest/v1/spotify_lagu?on_conflict=spotify_track_id`, {
      method: "POST",
      headers: {
        apikey: SERVICE,
        Authorization: `Bearer ${SERVICE}`,
        "Content-Type": "application/json",
        Prefer: "resolution=ignore-duplicates,return=representation",
      },
      body: JSON.stringify(lagu),
      cache: "no-store",
    });
    if (!r.ok) throw new ErrorApp(500, "db", "Gagal menyimpan ke database");
    const baru = await r.json();
    return balas(200, { ok: true, ditambahkan: Array.isArray(baru) ? baru.length : 0, total: lagu.length });
  } catch (e) {
    return balas(e.status || 500, { error: e.kode || "server", message: e.message || "Terjadi kesalahan" });
  }
}
