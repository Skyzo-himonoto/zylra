// Mulai login Spotify (OAuth authorization code). Token tidak pernah dikirim ke browser.
import { NextResponse } from "next/server";
import crypto from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REDIRECT = process.env.SPOTIFY_REDIRECT_URI || "https://zylra.vercel.app/api/spotify/callback";
const ORIGIN = new URL(REDIRECT).origin;
const SCOPE = "playlist-read-private playlist-read-collaborative";

export async function GET() {
  const id = process.env.SPOTIFY_CLIENT_ID;
  if (!id) return NextResponse.redirect(`${ORIGIN}/musik?spotify=gagal&alasan=config`);

  const state = crypto.randomBytes(16).toString("hex");
  const url = new URL("https://accounts.spotify.com/authorize");
  url.search = new URLSearchParams({
    client_id: id,
    response_type: "code",
    redirect_uri: REDIRECT,
    scope: SCOPE,
    state,
  }).toString();

  const res = NextResponse.redirect(url.toString());
  res.cookies.set("sp_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
