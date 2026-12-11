"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { unduhCSV } from "../lib/csv";
import KnotLoader from "./KnotLoader";

const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");

// Daftar tunggakan kas per anggota (semua bulan yang belum lunas). Hanya admin dan bendahara.
export default function Tunggakan() {
  const [rows, setRows] = useState(null);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    supabase.from("kas").select("user_id, nama, bulan, jumlah, status").eq("status", "Belum").order("bulan")
      .then(({ data, error }) => {
        if (error) setPesan("Gagal memuat: " + error.message);
        setRows(data || []);
      });
  }, []);

  if (rows === null) return <KnotLoader label="Memuat tunggakan…" full={false} />;

  // Kelompokkan per anggota
  const per = new Map();
  rows.forEach((r) => {
    const cur = per.get(r.user_id) || { nama: r.nama, bulan: [], total: 0 };
    cur.bulan.push(r.bulan);
    cur.total += r.jumlah;
    per.set(r.user_id, cur);
  });
  const daftar = [...per.values()].sort((a, b) => b.total - a.total);
  const totalSemua = daftar.reduce((a, x) => a + x.total, 0);

  function unduh() {
    unduhCSV("tunggakan-kas.csv",
      ["Nama", "Jumlah bulan belum lunas", "Bulan", "Total tunggakan"],
      daftar.map((x) => [x.nama, x.bulan.length, x.bulan.join(" "), x.total]));
  }

  return (
    <div className="fitur-card" style={{ marginTop: 14 }}>
      <div className="eyebrow">Bendahara</div>
      <h3 className="card-title">Tunggakan kas</h3>
      {pesan ? <div className="note">{pesan}</div> : null}
      {daftar.length === 0 ? <div className="empty">Tidak ada tunggakan. Semua kas sudah lunas.</div> : (
        <>
          <div className="stat-row" style={{ marginTop: 10 }}>
            <div><span>Anggota</span><b>{daftar.length}</b></div>
            <div><span>Total</span><b className="tag-telat">{rupiah(totalSemua)}</b></div>
          </div>
          <ul className="list list-cards" style={{ marginTop: 12 }}>
            {daftar.map((x) => (
              <li key={x.nama + x.bulan.join()}>
                <div className="jd-tx">
                  <b>{x.nama || "Tanpa nama"}</b>
                  <span>{x.bulan.length} bulan belum lunas · {x.bulan.join(", ")}</span>
                  <small className="tag-telat">{rupiah(x.total)}</small>
                </div>
              </li>
            ))}
          </ul>
          <button className="btn btn-ghost btn-block" style={{ marginTop: 12 }} onClick={unduh}>Unduh tunggakan CSV</button>
        </>
      )}
    </div>
  );
}
