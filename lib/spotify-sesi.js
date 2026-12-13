// Ambil token Spotify milik user dari cookie. Kalau sudah habis, diperbarui pakai refresh token.
// Dipakai di server (route handler) saja.
export async function tokenUser(req) {
  const access = req.cookies.get("sp_access")?.value;
  if (access) return { token: access, baru: null };

  const refresh = req.cookies.get("sp_refresh")?.value;
  if (!refresh) return { token: null, baru: null, error: "belum_login" };

  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }).toString(),
    cache: "no-store",
  });
  if (!r.ok) return { token: null, baru: null, error: "belum_login" };
  const j = await r.json();
  return {
    token: j.access_token,
    baru: { access: j.access_token, refresh: j.refresh_token || refresh, exp: j.expires_in || 3600 },
  };
}
