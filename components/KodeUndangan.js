"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// Admin: melihat kode undangan dan membuat kode baru secara otomatis.
export default function KodeUndangan() {
  const [kode, setKode] = useState("");
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("kode_undangan").select("kode").maybeSingle().then(({ data, error }) => {
      if (error) setPesan("Gagal memuat: " + error.message);
      setKode(data?.kode || "");
    });
  }, []);

  async function buatBaru() {
    if (!confirm("Buat kode baru? Kode lama langsung tidak berlaku.")) return;
    setBusy(true); setPesan("");
    const { data, error } = await supabase.rpc("buat_kode_undangan");
    setBusy(false);
    if (error) return setPesan("Gagal: " + error.message);
    setKode(data);
    setPesan("Kode baru dibuat. Bagikan ke calon anggota.");
  }

  return (
    <div className="fitur-card" style={{ marginTop: 14 }}>
      <div className="eyebrow">Admin</div>
      <h3 className="card-title">Kode undangan</h3>
      <p>Calon anggota wajib memasukkan kode ini saat daftar.</p>
      <div className="note"><b style={{ fontSize: 20, letterSpacing: 2 }}>{kode || "—"}</b></div>
      <button className="btn btn-ghost btn-block" style={{ marginTop: 10 }} onClick={buatBaru} disabled={busy}>
        {busy ? "Membuat…" : "Buat kode baru"}
      </button>
      {pesan ? <div className="note">{pesan}</div> : null}
    </div>
  );
}
