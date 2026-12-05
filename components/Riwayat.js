"use client";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import KnotLoader from "./KnotLoader";

const LABEL = { izin: "Izin", kas: "Kas", pengumuman: "Pengumuman", jadwal: "Jadwal", absen: "Absen", checklist_item: "Checklist" };
const AKSI = { INSERT: "menambah", UPDATE: "mengubah", DELETE: "menghapus" };

// Riwayat tindakan: siapa mengubah apa (hanya admin, dicatat oleh database).
export default function Riwayat() {
  const { tr } = useBahasa();
  const [rows, setRows] = useState(null);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    supabase.from("audit_logs").select("*").order("waktu", { ascending: false }).limit(150).then(({ data, error }) => {
      if (error) setPesan("Gagal memuat: " + error.message);
      setRows(error ? [] : data || []);
    });
  }, []);

  if (rows === null) return <KnotLoader label="Memuat riwayat…" full={false} />;

  return (
    <div className="fitur-card">
      <div className="eyebrow">{tr("Admin")}</div>
      <h2>{tr("Riwayat tindakan")}</h2>
      {pesan ? <div className="note">{pesan}</div> : null}
      {rows.length === 0 ? <div className="empty">{tr("Belum ada tindakan yang tercatat.")}</div> : (
        <ul className="list list-cards">
          {rows.map((r) => (
            <li key={r.id}>
              <div className="jd-tx">
                <b>{r.pelaku_nama} {AKSI[r.aksi] || r.aksi.toLowerCase()} {LABEL[r.tabel] || r.tabel}</b>
                <span>{r.ringkasan || "—"}</span>
                <small>{new Date(r.waktu).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" })}</small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
