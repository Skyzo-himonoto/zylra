// Callback dari Spotify: tukar code jadi token, simpan di cookie httpOnly (sesi server).
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REDIRECT = process.env.SPOTIFY_REDIRECT_URI || "https://zylra.vercel.app/api/spotify/callback";
const ORIGIN = new URL(REDIRECT).origin;

function kembali(alasan) {
  const res = NextResponse.redirect(alasan ? `${ORIGIN}/musik?spotify=gagal&alasan=${alasan}` : `${ORIGIN}/musik?spotify=ok`);
  res.cookies.set("sp_state", "", { path: "/", maxAge: 0 });
  return res;
}

export async function GET(req) {
  const u = new URL(req.url);
  if (u.searchParams.get("error")) return kembali("ditolak");

  const code = u.searchParams.get("code");
  const state = u.searchParams.get("state");
  const simpan = req.cookies.get("sp_state")?.value;
  if (!code || !state || !simpan || state !== simpan) return kembali("state");

  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) return kembali("config");

  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: REDIRECT }).toString(),
    cache: "no-store",
  });
  if (!r.ok) return kembali("token");
  const j = await r.json();

  const res = kembali(null);
  const opsi = { httpOnly: true, secure: true, sameSite: "lax", path: "/" };
  res.cookies.set("sp_access", j.access_token, { ...opsi, maxAge: j.expires_in || 3600 });
  if (j.refresh_token) res.cookies.set("sp_refresh", j.refresh_token, { ...opsi, maxAge: 60 * 60 * 24 * 30 });
  return res;
}
