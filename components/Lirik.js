"use client";
import { useEffect, useState } from "react";

// Satu baris lirik yang sedang jalan, mengikuti waktu lagu (posisi dalam detik).
// Hanya baris aktif yang ditampilkan, bukan seluruh lirik.
function parseLrc(lrc) {
  const hasil = [];
  for (const baris of String(lrc || "").split("\n")) {
    const m = baris.match(/^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\](.*)$/);
    if (!m) continue;
    const teks = m[4].replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").trim();
    if (!teks) continue;
    const ms = m[3] ? Number(m[3].padEnd(3, "0")) : 0;
    hasil.push({ t: Number(m[1]) * 60 + Number(m[2]) + ms / 1000, teks });
  }
  return hasil.sort((a, b) => a.t - b.t);
}

export default function Lirik({ judul, artis, durasi, posisi }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    let batal = false;
    setData(null);
    const qs = new URLSearchParams({ artist: artis || "", track: judul || "" });
    if (durasi) qs.set("duration", String(Math.round(durasi)));
    fetch(`/api/lirik?${qs}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (batal) return;
        const baris = parseLrc(j.synced);
        if (baris.length) setData({ status: "ok", baris });
        else if (j.plain) setData({ status: "tanpa_waktu" });
        else setData({ status: "kosong" });
      })
      .catch(() => { if (!batal) setData({ status: "kosong" }); });
    return () => { batal = true; };
  }, [judul, artis]);

  if (!data) return <div className="lir-satu lir-redup">Memuat lirik…</div>;
  if (data.status === "kosong") return <div className="lir-satu lir-redup">Lirik tidak tersedia</div>;
  if (data.status === "tanpa_waktu") return <div className="lir-satu lir-redup">Lirik tidak bisa ditampilkan per baris</div>;

  let i = -1;
  for (let k = 0; k < data.baris.length; k++) {
    if (posisi + 0.2 >= data.baris[k].t) i = k;
    else break;
  }
  const teks = i >= 0 ? data.baris[i].teks : "♪";
  return <div key={i} className="lir-satu lir-aktif">{teks}</div>;
}
