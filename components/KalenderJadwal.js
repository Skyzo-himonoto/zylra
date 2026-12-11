"use client";
import { useState } from "react";

const HARI = ["Sn", "Sl", "Rb", "Km", "Jm", "Sb", "Mg"];
const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// Kalender bulanan kegiatan. Hari yang ada kegiatan diberi tanda; ketuk untuk melihat detailnya.
export default function KalenderJadwal({ rows }) {
  const sekarang = new Date(Date.now() + 7 * 3600000);
  const [bulan, setBulan] = useState({ y: sekarang.getUTCFullYear(), m: sekarang.getUTCMonth() });
  const [pilih, setPilih] = useState(null);

  const jumlahHari = new Date(Date.UTC(bulan.y, bulan.m + 1, 0)).getUTCDate();
  const kosong = (new Date(Date.UTC(bulan.y, bulan.m, 1)).getUTCDay() + 6) % 7; // Senin = 0
  const kunci = (d) => `${bulan.y}-${String(bulan.m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  const perHari = new Map();
  rows.forEach((r) => perHari.set(r.tanggal, [...(perHari.get(r.tanggal) || []), r]));
  const detail = pilih ? perHari.get(pilih) || [] : [];

  function geser(n) {
    const baru = new Date(Date.UTC(bulan.y, bulan.m + n, 1));
    setBulan({ y: baru.getUTCFullYear(), m: baru.getUTCMonth() });
    setPilih(null);
  }

  const sel = [...Array(kosong).fill(null), ...Array.from({ length: jumlahHari }, (_, i) => i + 1)];

  return (
    <div className="fitur-card" style={{ marginBottom: 14 }}>
      <div className="kal-nav">
        <button className="icon-btn" onClick={() => geser(-1)} aria-label="Bulan sebelumnya">‹</button>
        <b>{NAMA_BULAN[bulan.m]} {bulan.y}</b>
        <button className="icon-btn" onClick={() => geser(1)} aria-label="Bulan berikutnya">›</button>
      </div>
      <div className="kal-grid">
        {HARI.map((h) => <div key={h} className="kal-head">{h}</div>)}
        {sel.map((d, i) => {
          if (d === null) return <div key={"k" + i} />;
          const k = kunci(d);
          const ada = perHari.has(k);
          const aktif = pilih === k;
          return (
            <button key={k} className={"kal-cell" + (ada ? " kal-ada" : "") + (aktif ? " kal-aktif" : "")} onClick={() => setPilih(aktif ? null : k)}>
              {d}
              {ada ? <span className="kal-dot" /> : null}
            </button>
          );
        })}
      </div>
      {pilih ? (
        <div style={{ marginTop: 14 }}>
          <div className="eyebrow">{pilih}</div>
          {detail.length === 0 ? <div className="empty">Tidak ada kegiatan pada hari ini.</div> : (
            <ul className="list list-cards">
              {detail.map((r) => (
                <li key={r.id}>
                  <div className="jd-tx">
                    <b>{r.judul}</b>
                    <span>{String(r.jam).slice(0, 5)} WIB{r.tempat ? ` · ${r.tempat}` : ""}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
