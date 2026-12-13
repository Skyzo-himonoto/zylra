import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Hanya memberi tahu apakah akun Spotify sudah tersambung (tanpa membocorkan token)
export async function GET(req) {
  const ada = !!(req.cookies.get("sp_access")?.value || req.cookies.get("sp_refresh")?.value);
  return NextResponse.json({ terhubung: ada }, { headers: { "Cache-Control": "no-store" } });
}
