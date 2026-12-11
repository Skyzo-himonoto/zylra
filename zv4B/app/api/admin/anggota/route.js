// POST /api/admin/anggota (admin saja)
//  { aksi: "buat", nama, email, role }  → buat akun anggota, password sementara ditampilkan sekali
//  { aksi: "peran", user_id, role }     → ubah peran (anggota, sekretaris, bendahara, admin)
//  { aksi: "reset", user_id }           → password sementara baru, wajib diganti saat login
import { adminDb, userDariToken } from "../../../../lib/supabaseServer";
import { passwordSementara } from "../../../../lib/password";

export const runtime = "nodejs";
export const preferredRegion = "sin1";

const PERAN = ["anggota", "sekretaris", "bendahara", "admin"];
const UUID = /^[0-9a-f-]{36}$/i;

async function catat(db, pelaku, nama, ringkasan) {
  await db.from("audit_logs").insert({ pelaku_id: pelaku.id, pelaku_nama: nama, tabel: "akun", aksi: "UPDATE", ringkasan });
}

export async function POST(req) {
  try {
    const user = await userDariToken(req);
    if (!user) return Response.json({ error: "Belum login." }, { status: 401 });
    const db = adminDb();
    const { data: me } = await db.from("profiles").select("role, nama").eq("id", user.id).maybeSingle();
    if (me?.role !== "admin") return Response.json({ error: "Hanya admin." }, { status: 403 });
    const body = await req.json().catch(() => ({}));

    if (body.aksi === "buat") {
      const nama = String(body.nama || "").trim().slice(0, 80);
      const email = String(body.email || "").trim().toLowerCase();
      const role = PERAN.includes(body.role) ? body.role : "anggota";
      if (!nama) return Response.json({ error: "Nama wajib diisi." }, { status: 400 });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Email tidak valid." }, { status: 400 });

      const pw = passwordSementara();
      const { data, error } = await db.auth.admin.createUser({
        email, password: pw, email_confirm: true,
        user_metadata: { nama, must_change: true },
      });
      if (error) return Response.json({ error: error.message }, { status: 400 });

      if (role !== "anggota") await db.from("profiles").update({ role }).eq("id", data.user.id);
      await catat(db, user, me.nama || "Admin", `menambah anggota ${nama} (${role})`);
      return Response.json({ ok: true, email, password: pw, nama, role });
    }

    if (body.aksi === "peran") {
      if (!UUID.test(String(body.user_id || ""))) return Response.json({ error: "Akun tidak valid." }, { status: 400 });
      if (!PERAN.includes(body.role)) return Response.json({ error: "Peran tidak valid." }, { status: 400 });
      if (body.user_id === user.id && body.role !== "admin") return Response.json({ error: "Tidak bisa menurunkan peran sendiri." }, { status: 400 });
      const { data: t } = await db.from("profiles").select("nama").eq("id", body.user_id).maybeSingle();
      const { error } = await db.from("profiles").update({ role: body.role }).eq("id", body.user_id);
      if (error) return Response.json({ error: error.message }, { status: 500 });
      await catat(db, user, me.nama || "Admin", `mengubah peran ${t?.nama || ""} menjadi ${body.role}`);
      return Response.json({ ok: true });
    }

    if (body.aksi === "reset") {
      if (!UUID.test(String(body.user_id || ""))) return Response.json({ error: "Akun tidak valid." }, { status: 400 });
      const { data: t } = await db.auth.admin.getUserById(body.user_id);
      if (!t?.user) return Response.json({ error: "Akun tidak ditemukan." }, { status: 404 });
      const pw = passwordSementara();
      const { error } = await db.auth.admin.updateUserById(body.user_id, {
        password: pw,
        user_metadata: { ...t.user.user_metadata, must_change: true },
      });
      if (error) return Response.json({ error: error.message }, { status: 500 });
      await catat(db, user, me.nama || "Admin", `mereset password ${t.user.user_metadata?.nama || t.user.email}`);
      return Response.json({ ok: true, email: t.user.email, password: pw });
    }

    return Response.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  } catch (e) {
    return Response.json({ error: "Gagal memproses anggota." }, { status: 500 });
  }
}
