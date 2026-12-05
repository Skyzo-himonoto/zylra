"use client";
import { toast } from "../lib/toast";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import KnotLoader from "./KnotLoader";
import { unduhCSV } from "../lib/csv";

const BULAN_INI = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7);
const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");

// Kas bulanan: admin mencatat pembayaran per anggota, anggota melihat kas sendiri.
export default function Kas({ user, admin }) {
  const { tr } = useBahasa();
  const [bulan, setBulan] = useState(BULAN_INI);
  const [rows, setRows] = useState(null);
  const [anggota, setAnggota] = useState([]);
  const [form, setForm] = useState({ user_id: "", jumlah: "20000", status: "Lunas" });
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function muat() {
    let q = supabase.from("kas").select("*").eq("bulan", bulan).order("nama");
    if (!admin) q = q.eq("user_id", user.id);
    const { data, error } = await q;
    setRows(error ? [] : data || []);
    if (error) setPesan("Gagal memuat: " + error.message);
  }
  useEffect(() => { muat(); }, [bulan]);
  useEffect(() => {
    if (!admin) return;
    supabase.from("profiles").select("id, nama").order("nama").then(({ data }) => {
      setAnggota(data || []);
      if (data?.[0]) setForm((f) => ({ ...f, user_id: data[0].id }));
    });
  }, [admin]);

  async function simpan(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    const nama = anggota.find((a) => a.id === form.user_id)?.nama || "Anggota";
    const { error } = await supabase.from("kas").upsert(
      { user_id: form.user_id, nama, bulan, jumlah: Number(form.jumlah) || 0, status: form.status },
      { onConflict: "user_id,bulan" }
    );
    if (error) setPesan("Gagal menyimpan: " + error.message);
    else { setPesan("Kas tersimpan."); toast("Kas tersimpan."); muat(); }
    setBusy(false);
  }

  async function tandai(r) {
    const status = r.status === "Lunas" ? "Belum" : "Lunas";
    const { error } = await supabase.from("kas").update({ status }).eq("id", r.id);
    if (error) setPesan("Gagal: " + error.message); else muat();
  }

  if (rows === null) return <KnotLoader label="Memuat kas…" full={false} />;
  const belum = rows.filter((r) => r.status === "Belum");
  const total = rows.reduce((a, r) => a + (r.status === "Lunas" ? r.jumlah : 0), 0);

  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">{tr("Bulan")}</div>
        <label className="field"><span>{tr("Pilih bulan")}</span><input type="month" value={bulan} onChange={(e) => setBulan(e.target.value)} /></label>
        <div className="stat-row" style={{ marginTop: 14 }}>
          <div><span>{tr("Terkumpul")}</span><b className="tag-hadir">{rupiah(total)}</b></div>
          <div><span>{tr("Belum bayar")}</span><b className="tag-telat">{belum.length}</b></div>
        </div>
      </div>

      {admin ? (
        <form className="fitur-card auth-form" onSubmit={simpan} style={{ marginTop: 14 }}>
          <div className="eyebrow">{tr("Admin")}</div>
          <h3 className="card-title">{tr("Catat pembayaran")}</h3>
          <label className="field"><span>Anggota</span>
            <select value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })}>
              {anggota.map((a) => <option key={a.id} value={a.id}>{a.nama || "Tanpa nama"}</option>)}
            </select>
          </label>
          <div className="row2">
            <label className="field"><span>{tr("Jumlah (Rp)")}</span><input type="number" min="0" value={form.jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })} /></label>
            <label className="field"><span>{tr("Status")}</span>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option>{tr("Lunas")}</option><option>{tr("Belum")}</option>
              </select>
            </label>
          </div>
          <button className="btn btn-primary btn-block" disabled={busy || !form.user_id}>{busy ? "Menyimpan…" : "Simpan"}</button>
          {pesan ? <div className="note">{pesan}</div> : null}
        </form>
      ) : null}

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">{tr("Daftar")}</div>
        <h2>Kas {bulan}</h2>
        {admin && rows.length > 0 ? (
          <button className="btn btn-ghost" style={{ marginBottom: 14 }} onClick={() => unduhCSV(`kas-${bulan}.csv`,
            ["Nama", "Bulan", "Jumlah", "Status"],
            rows.map((r) => [r.nama, r.bulan, r.jumlah, r.status]))}>
            Ekspor CSV
          </button>
        ) : null}
        {rows.length === 0 ? <div className="empty">{tr("Belum ada catatan kas untuk bulan ini.")}</div> : (
          <ul className="list list-cards">
            {rows.map((r) => (
              <li key={r.id}>
                <div className="jd-tx">
                  <b>{admin ? r.nama : "Kas saya"}</b>
                  <span>{rupiah(r.jumlah)}</span>
                  <small className={r.status === "Lunas" ? "tag-hadir" : "tag-telat"}>{r.status}</small>
                </div>
                {admin ? <button className="btn btn-ghost" onClick={() => tandai(r)}>{r.status === "Lunas" ? "Tandai belum" : "Tandai lunas"}</button> : null}
              </li>
            ))}
          </ul>
        )}
        {!admin && !pesan ? null : pesan && !admin ? <div className="note">{pesan}</div> : null}
      </div>
    </>
  );
}
