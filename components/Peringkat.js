"use client";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import KnotLoader from "./KnotLoader";

// Peringkat kehadiran 30 hari terakhir. Bisa dimatikan admin lewat pengaturan.
export default function Peringkat({ admin }) {
  const { tr } = useBahasa();
  const [rows, setRows] = useState(null);
  const [aktif, setAktif] = useState(true);
  const [pesan, setPesan] = useState("");

  async function muat() {
    const { data: p } = await supabase.from("pengaturan").select("nilai").eq("kunci", "peringkat_aktif").maybeSingle();
    const on = p?.nilai !== "tidak";
    setAktif(on);
    if (!on) return setRows([]);
    const { data, error } = await supabase.rpc("peringkat_hadir", { hari: 30 });
    if (error) setPesan("Gagal memuat: " + error.message);
    setRows(data || []);
  }
  useEffect(() => { muat(); }, []);

  async function ubah(nilai) {
    const { error } = await supabase.from("pengaturan").upsert({ kunci: "peringkat_aktif", nilai });
    if (error) setPesan("Gagal: " + error.message); else muat();
  }

  if (rows === null) return <KnotLoader label="Memuat peringkat…" full={false} />;

  return (
    <div className="fitur-card">
      <div className="eyebrow">{tr("30 hari terakhir")}</div>
      <h2>{tr("Peringkat kehadiran")}</h2>
      {admin ? (
        <button className="btn btn-ghost" style={{ marginBottom: 14 }} onClick={() => ubah(aktif ? "tidak" : "ya")}>
          {aktif ? "Matikan peringkat" : "Aktifkan peringkat"}
        </button>
      ) : null}
      {pesan ? <div className="note">{pesan}</div> : null}
      {!aktif ? <div className="empty">{tr("Peringkat sedang dimatikan.")}</div> : rows.length === 0 ? (
        <div className="empty">{tr("Belum ada data kehadiran.")}</div>
      ) : (
        <ul className="list list-cards">
          {rows.map((r, i) => (
            <li key={r.nama + i}>
              <div className="jd-tx">
                <b>{i + 1}. {r.nama || "Tanpa nama"}</b>
                <span>Hadir {r.hadir} · Telat {r.telat}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
