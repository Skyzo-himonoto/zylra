"use client";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import KnotLoader from "./KnotLoader";

const PERAN = ["anggota", "sekretaris", "bendahara", "admin"];

async function panggil(body) {
  const { data: s } = await supabase.auth.getSession();
  const r = await fetch("/api/admin/anggota", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.session.access_token },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Gagal.");
  return j;
}

// Admin: tambah anggota, atur peran, dan reset password sementara.
export default function AdminAnggota({ user }) {
  const { tr } = useBahasa();
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState({ nama: "", email: "", role: "anggota" });
  const [hasil, setHasil] = useState(null);
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function muat() {
    const { data, error } = await supabase.from("profiles").select("id, nama, email, role").order("nama");
    if (error) setPesan("Gagal memuat: " + error.message);
    setRows(data || []);
  }
  useEffect(() => { muat(); }, []);

  async function buat(e) {
    e.preventDefault(); setBusy(true); setPesan(""); setHasil(null);
    try {
      const j = await panggil({ aksi: "buat", ...form });
      setHasil({ judul: `Akun ${j.nama} dibuat`, email: j.email, password: j.password });
      setForm({ nama: "", email: "", role: "anggota" });
      muat();
    } catch (err) { setPesan(err.message); }
    setBusy(false);
  }

  async function ubahPeran(id, role) {
    try { await panggil({ aksi: "peran", user_id: id, role }); muat(); }
    catch (err) { setPesan(err.message); }
  }

  async function reset(r) {
    if (!confirm(`Reset password ${r.nama}?`)) return;
    try {
      const j = await panggil({ aksi: "reset", user_id: r.id });
      setHasil({ judul: `Password sementara ${r.nama}`, email: j.email, password: j.password });
    } catch (err) { setPesan(err.message); }
  }

  if (rows === null) return <KnotLoader label="Memuat anggota…" full={false} />;

  return (
    <>
      <form className="fitur-card auth-form" onSubmit={buat}>
        <div className="eyebrow">{tr("Admin")}</div>
        <h3 className="card-title">{tr("Tambah anggota")}</h3>
        <label className="field"><span>{tr("Nama")}</span><input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} placeholder={tr("Nama lengkap")} required /></label>
        <label className="field"><span>{tr("Email")}</span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nama@email.com" required /></label>
        <label className="field"><span>{tr("Peran")}</span>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {PERAN.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Membuat…" : "Buat akun"}</button>
        {pesan ? <div className="note">{pesan}</div> : null}
      </form>

      {hasil ? (
        <div className="fitur-card" style={{ marginTop: 14 }}>
          <div className="eyebrow">{tr("Catat sekarang")}</div>
          <h3 className="card-title">{hasil.judul}</h3>
          <div className="note">Email: <b>{hasil.email}</b><br />Password sementara: <b style={{ letterSpacing: 1 }}>{hasil.password}</b></div>
          <p>{tr("Berikan ke anggota. Password ini hanya tampil sekali, dan anggota wajib menggantinya saat pertama masuk.")}</p>
        </div>
      ) : null}

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">{tr("Daftar")}</div>
        <h2>Anggota ({rows.length})</h2>
        <ul className="list list-cards">
          {rows.map((r) => (
            <li key={r.id}>
              <div className="jd-tx">
                <b>{r.nama || "Tanpa nama"}</b>
                <span>{r.email}</span>
                <select value={r.role} disabled={r.id === user.id} onChange={(e) => ubahPeran(r.id, e.target.value)} style={{ marginTop: 6 }}>
                  {PERAN.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              {r.id !== user.id ? <button className="btn btn-ghost" onClick={() => reset(r)}>{tr("Reset password")}</button> : null}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
