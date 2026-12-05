"use client";
import { toast } from "../lib/toast";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { tanggalWIB } from "../lib/waktu";

// Admin mencatat absen manual (HP mati, GPS bermasalah, atau lupa scan). Tercatat di riwayat.
export default function KoreksiAbsen() {
  const { tr } = useBahasa();
  const [anggota, setAnggota] = useState([]);
  const [form, setForm] = useState({ user_id: "", tanggal: tanggalWIB(), jam: "14:30", status: "Hadir", alasan: "" });
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("profiles").select("id, nama").order("nama").then(({ data }) => {
      setAnggota(data || []);
      if (data?.[0]) setForm((f) => ({ ...f, user_id: data[0].id }));
    });
  }, []);

  async function simpan(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    const nama = anggota.find((a) => a.id === form.user_id)?.nama || "Anggota";
    const { data: s } = await supabase.auth.getSession();
    const { error } = await supabase.from("absen").insert({
      user_id: form.user_id, nama, tanggal: form.tanggal, jam: form.jam, status: form.status,
      metode: "Manual", keterangan: form.alasan.trim(), dicatat_oleh: s.session?.user.id,
    });
    if (error) setPesan("Gagal menyimpan: " + error.message);
    else { setForm({ ...form, alasan: "" }); setPesan("Absen manual tercatat."); toast("Absen manual tercatat."); }
    setBusy(false);
  }

  return (
    <form className="fitur-card auth-form" onSubmit={simpan} style={{ marginBottom: 14 }}>
      <div className="eyebrow">{tr("Admin")}</div>
      <h3 className="card-title">{tr("Koreksi absen manual")}</h3>
      <label className="field"><span>Anggota</span>
        <select value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })}>
          {anggota.map((a) => <option key={a.id} value={a.id}>{a.nama || "Tanpa nama"}</option>)}
        </select>
      </label>
      <div className="row2">
        <label className="field"><span>{tr("Tanggal")}</span><input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} required /></label>
        <label className="field"><span>{tr("Jam")}</span><input type="time" value={form.jam} onChange={(e) => setForm({ ...form, jam: e.target.value })} required /></label>
      </div>
      <label className="field"><span>{tr("Status")}</span>
        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          <option>{tr("Hadir")}</option><option>{tr("Telat")}</option>
        </select>
      </label>
      <label className="field"><span>{tr("Alasan")}</span>
        <input value={form.alasan} onChange={(e) => setForm({ ...form, alasan: e.target.value })} placeholder={tr("Contoh: HP mati, GPS tidak akurat")} required />
      </label>
      <button className="btn btn-primary btn-block" disabled={busy || !form.user_id}>{busy ? "Menyimpan…" : "Simpan absen manual"}</button>
      {pesan ? <div className="note">{pesan}</div> : null}
    </form>
  );
}
