"use client";
import { useBahasa } from "../lib/bahasa";
import { useState } from "react";
import { supabase } from "../lib/supabase";

// Anggota: memasukkan kode undangan untuk naik peran pengurus.
export default function KodePeranAnggota() {
  const { tr } = useBahasa();
  const [kode, setKode] = useState("");
  const [busy, setBusy] = useState(false);
  const [pesan, setPesan] = useState("");

  async function pakai(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    const { data, error } = await supabase.rpc("pakai_kode_peran", { kode_masuk: kode });
    setBusy(false);
    if (error) return setPesan(error.message.includes("tidak valid") ? "Kode tidak valid atau sudah dipakai." : "Gagal: " + error.message);
    setKode("");
    setPesan(`Berhasil. Peran kamu sekarang: ${data}. Muat ulang halaman untuk melihat menu baru.`);
  }

  return (
    <form className="fitur-card auth-form" onSubmit={pakai} style={{ marginTop: 14 }}>
      <div className="eyebrow">{tr("Pengurus")}</div>
      <h3 className="card-title">{tr("Masukkan kode undangan")}</h3>
      <p>{tr("Punya kode dari admin untuk jadi pengurus? Masukkan di sini.")}</p>
      <label className="field"><span>{tr("Kode")}</span>
        <input value={kode} onChange={(e) => setKode(e.target.value)} placeholder="Contoh: 3F9A1C0B77" maxLength={20} required />
      </label>
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Memproses…" : "Pakai kode"}</button>
      {pesan ? <div className="note">{pesan}</div> : null}
    </form>
  );
}
