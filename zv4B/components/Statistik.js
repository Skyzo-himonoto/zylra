"use client";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { tanggalWIB } from "../lib/waktu";
import KnotLoader from "./KnotLoader";

// Tambah n hari ke tanggal "YYYY-MM-DD"
function tambahHari(ymd, n) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function Grafik({ data }) {
  const { tr } = useBahasa();
  const max = Math.max(1, ...data.map((d) => d.v));
  const lebar = 320 / data.length;
  return (
    <svg viewBox="0 0 320 180" width="100%" role="img" aria-label="Grafik kehadiran">
      {data.map((d, i) => {
        const h = (d.v / max) * 120;
        const x = i * lebar + 4;
        return (
          <g key={i}>
            <rect x={x} y={140 - h} width={lebar - 8} height={Math.max(h, 2)} rx="4" fill="#34d399" opacity={d.v ? 1 : 0.25} />
            {d.v ? <text x={x + (lebar - 8) / 2} y={134 - h} fontSize="10" textAnchor="middle" fill="currentColor">{d.v}</text> : null}
            <text x={x + (lebar - 8) / 2} y="164" fontSize="9" textAnchor="middle" fill="currentColor" opacity="0.7">{d.l}</text>
          </g>
        );
      })}
    </svg>
  );
}


// Peta kehadiran 12 minggu terakhir: satu kotak per hari.
function Heatmap({ rows, hari }) {
  const status = new Map(rows.map((r) => [r.tanggal, r.status]));
  const hariList = Array.from({ length: 84 }, (_, i) => tambahHari(hari, i - 83));
  return (
    <div>
      <div className="heatmap">
        {hariList.map((t) => {
          const st = status.get(t);
          const kelas = st === "Hadir" ? "hm-hadir" : st === "Telat" ? "hm-telat" : "";
          return <div key={t} title={t} className={"hm-cell " + kelas} />;
        })}
      </div>
      <div className="hm-legenda">
        <span><i className="hm-cell hm-hadir" /> Hadir</span>
        <span><i className="hm-cell hm-telat" /> Telat</span>
        <span><i className="hm-cell" /> Tidak absen</span>
      </div>
    </div>
  );
}

// Statistik dan lencana untuk satu anggota (dihitung dari catatan absen sendiri).
export default function Statistik({ user }) {
  const { tr } = useBahasa();
  const [rows, setRows] = useState(null);
  const [mode, setMode] = useState("hari");

  useEffect(() => {
    supabase.from("absen").select("tanggal, status").eq("user_id", user.id).order("tanggal", { ascending: false }).limit(730)
      .then(({ data }) => setRows(data || []));
  }, [user.id]);

  if (rows === null) return <KnotLoader label="Menghitung statistik…" full={false} />;

  const hari = tanggalWIB();
  const hadirTanggal = new Set(rows.map((r) => r.tanggal));
  const total = rows.length;
  const telat = rows.filter((r) => r.status === "Telat").length;

  // Streak: hari berturut-turut ada absen, dimulai dari hari ini (atau kemarin)
  let streak = 0;
  let cursor = hadirTanggal.has(hari) ? hari : tambahHari(hari, -1);
  while (hadirTanggal.has(cursor)) { streak++; cursor = tambahHari(cursor, -1); }

  // Data grafik
  let data = [];
  if (mode === "hari") {
    data = Array.from({ length: 14 }, (_, i) => {
      const t = tambahHari(hari, i - 13);
      return { l: t.slice(8, 10), v: hadirTanggal.has(t) ? 1 : 0 };
    });
  } else if (mode === "minggu") {
    data = Array.from({ length: 8 }, (_, i) => {
      const mulai = tambahHari(hari, -(7 - i) * 7 - 6);
      let v = 0;
      for (let d = 0; d < 7; d++) if (hadirTanggal.has(tambahHari(mulai, d))) v++;
      return { l: mulai.slice(5), v };
    });
  } else {
    data = Array.from({ length: 6 }, (_, i) => {
      const [y, m] = hari.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1 - (5 - i), 1));
      const key = dt.toISOString().slice(0, 7);
      const v = rows.filter((r) => r.tanggal.startsWith(key)).length;
      return { l: key.slice(5), v };
    });
  }

  const lencana = [
    { n: "Hadir pertama", d: "Mencatat absen pertama", ok: total >= 1 },
    { n: "Hadir 10 kali", d: "Total 10 kali absen", ok: total >= 10 },
    { n: "Tepat waktu", d: "5 kali absen tanpa telat", ok: total >= 5 && telat === 0 },
    { n: "Streak 3 hari", d: "3 hari berturut-turut", ok: streak >= 3 },
    { n: "Streak 7 hari", d: "7 hari berturut-turut", ok: streak >= 7 },
  ];

  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">{tr("Ringkasan")}</div>
        <h2>{tr("Statistik")}</h2>
        <div className="stat-row">
          <div><span>{tr("Total")}</span><b>{total}</b></div>
          <div><span>{tr("Telat")}</span><b className="tag-telat">{telat}</b></div>
          <div><span>{tr("Streak")}</span><b className="tag-hadir">{streak} hari</b></div>
        </div>
      </div>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="row2">
          {[["hari", "Harian"], ["minggu", "Mingguan"], ["bulan", "Bulanan"], ["peta", "Peta"]].map(([k, t]) => (
            <button key={k} className={mode === k ? "btn btn-primary" : "btn btn-ghost"} onClick={() => setMode(k)}>{t}</button>
          ))}
        </div>
        <div style={{ marginTop: 14 }}>{mode === "peta" ? <Heatmap rows={rows} hari={hari} /> : <Grafik data={data} />}</div>
      </div>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">{tr("Pencapaian")}</div>
        <h3 className="card-title">{tr("Lencana")}</h3>
        <ul className="list list-cards">
          {lencana.map((l) => (
            <li key={l.n} style={{ opacity: l.ok ? 1 : 0.45 }}>
              <div className="jd-tx"><b>{l.ok ? "🏅 " : "🔒 "}{l.n}</b><span>{l.d}</span></div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
