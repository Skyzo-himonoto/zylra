"use client";
import { toast } from "../lib/toast";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { tanggalWIB } from "../lib/waktu";
import KnotLoader from "./KnotLoader";

async function token() { const { data } = await supabase.auth.getSession(); return data.session?.access_token; }

// Izin & sakit: siswa mengajukan, admin menyetujui atau menolak (notifikasi ke siswa).
export default function Izin({ user, admin }) {
  const { tr } = useBahasa();
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState({ tanggal: tanggalWIB(), jenis: "Izin", alasan: "" });
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function muat() {
    let q = supabase.from("izin").select("*").order("created_at", { ascending: false }).limit(100);
    if (!admin) q = q.eq("user_id", user.id);
    const { data, error } = await q;
    setRows(error ? [] : data || []);
    if (error) setPesan("Gagal memuat: " + error.message);
  }
  useEffect(() => { muat(); }, []);

  async function ajukan(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    const { error } = await supabase.from("izin").insert({
      user_id: user.id, nama: user.user_metadata?.nama || user.email,
      tanggal: form.tanggal, jenis: form.jenis, alasan: form.alasan.trim(),
    });
    if (error) setPesan("Gagal mengajukan: " + error.message);
    else { setForm({ ...form, alasan: "" }); setPesan("Izin diajukan. Tunggu persetujuan admin."); toast("Izin diajukan. Tunggu persetujuan admin."); muat(); }
    setBusy(false);
  }

  async function putuskan(r, status) {
    setBusy(true); setPesan("");
    const { error } = await supabase.from("izin").update({ status, diputus_oleh: user.id }).eq("id", r.id);
    if (error) { setPesan("Gagal memutuskan: " + error.message); setBusy(false); return; }
    fetch("/api/push/kirim", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await token()) },
      body: JSON.stringify({ untuk: r.user_id, judul: `Izin ${status.toLowerCase()}`, isi: `${r.jenis} tanggal ${r.tanggal} ${status.toLowerCase()}.` }),
    }).catch(() => {});
    muat(); setBusy(false);
  }

  async function batal(id) {
    const { error } = await supabase.from("izin").delete().eq("id", id);
    if (error) setPesan("Gagal membatalkan: " + error.message); else muat();
  }

  if (rows === null) return <KnotLoader label="Memuat izin…" full={false} />;
  const menunggu = rows.filter((r) => r.status === "Menunggu");
  const tampil = admin ? menunggu : rows;
  const warna = { Menunggu: "tag-telat", Disetujui: "tag-hadir", Ditolak: "tag-telat" };

  return (
    <>
      {!admin ? (
        <form className="fitur-card auth-form" onSubmit={ajukan}>
          <div className="eyebrow">{tr("Ajukan")}</div>
          <h3 className="card-title">{tr("Izin atau sakit")}</h3>
          <div className="row2">
            <label className="field"><span>{tr("Tanggal")}</span><input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} required /></label>
            <label className="field"><span>{tr("Jenis")}</span>
              <select value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })}>
                <option>{tr("Izin")}</option><option>{tr("Sakit")}</option>
              </select>
            </label>
          </div>
          <label className="field"><span>{tr("Alasan")}</span><textarea rows={3} value={form.alasan} onChange={(e) => setForm({ ...form, alasan: e.target.value })} placeholder={tr("Tulis alasan singkat")} required /></label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Mengirim…" : "Ajukan"}</button>
          {pesan ? <div className="note">{pesan}</div> : null}
        </form>
      ) : null}

      <div className="fitur-card" style={{ marginTop: admin ? 0 : 14 }}>
        <div className="eyebrow">{admin ? "Menunggu persetujuan" : "Riwayat"}</div>
        <h2>{admin ? "Izin masuk" : "Izin saya"}</h2>
        {tampil.length === 0 ? <div className="empty">{admin ? "Tidak ada izin yang menunggu." : "Belum ada izin."}</div> : (
          <ul className="list list-cards">
            {tampil.map((r) => (
              <li key={r.id}>
                <div className="jd-tx">
                  <b>{admin ? r.nama : r.jenis} · {r.tanggal}</b>
                  <span>{r.jenis}: {r.alasan}</span>
                  <small className={warna[r.status]}>{r.status}</small>
                </div>
                {admin && r.status === "Menunggu" ? (
                  <div className="row2">
                    <button className="btn btn-primary" onClick={() => putuskan(r, "Disetujui")} disabled={busy}>{tr("Setujui")}</button>
                    <button className="btn btn-ghost" onClick={() => putuskan(r, "Ditolak")} disabled={busy}>{tr("Tolak")}</button>
                  </div>
                ) : null}
                {!admin && r.status === "Menunggu" ? (
                  <button className="btn btn-ghost" onClick={() => batal(r.id)}>{tr("Batalkan")}</button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
