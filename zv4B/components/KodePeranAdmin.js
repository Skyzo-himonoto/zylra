"use client";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import KnotLoader from "./KnotLoader";

const PERAN = ["sekretaris", "bendahara", "admin"];

// Admin: membuat kode undangan untuk peran pengurus dan melihat status kodenya.
export default function KodePeranAdmin() {
  const { tr } = useBahasa();
  const [rows, setRows] = useState(null);
  const [pilih, setPilih] = useState("sekretaris");
  const [busy, setBusy] = useState(false);
  const [pesan, setPesan] = useState("");

  async function muat() {
    const { data, error } = await supabase.from("kode_peran").select("id, kode, peran, dipakai_oleh, dipakai_at, created_at").order("created_at", { ascending: false });
    if (error) setPesan("Gagal memuat: " + error.message);
    setRows(data || []);
  }
  useEffect(() => { muat(); }, []);

  async function buat() {
    setBusy(true); setPesan("");
    const { data, error } = await supabase.rpc("buat_kode_peran", { peran_baru: pilih });
    setBusy(false);
    if (error) return setPesan("Gagal: " + error.message);
    setPesan(`Kode untuk ${pilih}: ${data}`);
    muat();
  }

  if (rows === null) return <KnotLoader label="Memuat kode…" full={false} />;

  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">{tr("Admin")}</div>
        <h3 className="card-title">{tr("Buat kode undangan pengurus")}</h3>
        <p>{tr("Kode dipakai anggota untuk naik peran. Satu kode hanya bisa dipakai satu orang.")}</p>
        <label className="field"><span>{tr("Peran")}</span>
          <select value={pilih} onChange={(e) => setPilih(e.target.value)}>
            {PERAN.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <button className="btn btn-primary btn-block" onClick={buat} disabled={busy}>{busy ? "Membuat…" : "Buat kode baru"}</button>
        {pesan ? <div className="note"><b>{pesan}</b></div> : null}
      </div>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">{tr("Daftar")}</div>
        <h2>{tr("Kode undangan")}</h2>
        {rows.length === 0 ? <div className="empty">{tr("Belum ada kode.")}</div> : (
          <ul className="list list-cards">
            {rows.map((r) => (
              <li key={r.id}>
                <div className="jd-tx">
                  <b style={{ letterSpacing: 1 }}>{r.kode}</b>
                  <span>Peran: {r.peran}</span>
                  <small className={r.dipakai_oleh ? "tag-telat" : "tag-hadir"}>{r.dipakai_oleh ? "Sudah dipakai" : "Belum dipakai"}</small>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
