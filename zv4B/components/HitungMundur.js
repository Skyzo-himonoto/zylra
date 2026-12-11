"use client";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { tanggalWIB } from "../lib/waktu";

// Hitung mundur ke kegiatan berikutnya (waktu WIB).
export default function HitungMundur() {
  const { tr } = useBahasa();
  const [kegiatan, setKegiatan] = useState(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    supabase.from("jadwal").select("judul, tanggal, jam, tempat").gte("tanggal", tanggalWIB())
      .order("tanggal").order("jam").limit(1).maybeSingle()
      .then(({ data }) => setKegiatan(data || null));
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!kegiatan) return null;
  const target = new Date(`${kegiatan.tanggal}T${String(kegiatan.jam).slice(0, 5)}:00+07:00`).getTime();
  const sisa = target - now;

  let isi;
  if (sisa <= 0) isi = <b>Sedang berlangsung atau sudah lewat</b>;
  else {
    const hari = Math.floor(sisa / 86400000);
    const jam = Math.floor((sisa % 86400000) / 3600000);
    const menit = Math.floor((sisa % 3600000) / 60000);
    const detik = Math.floor((sisa % 60000) / 1000);
    isi = (
      <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
        {[[hari, "hari"], [jam, "jam"], [menit, "menit"], [detik, "detik"]].map(([n, l]) => (
          <div key={l} className="note" style={{ textAlign: "center", flex: 1 }}>
            <b style={{ fontSize: 22 }}>{String(n).padStart(2, "0")}</b>
            <div style={{ fontSize: 12 }}>{l}</div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="fitur-card" style={{ marginBottom: 14 }}>
      <div className="eyebrow">Kegiatan berikutnya</div>
      <h3 className="card-title">{kegiatan.judul}</h3>
      <p>{kegiatan.tanggal} · {String(kegiatan.jam).slice(0, 5)} WIB{kegiatan.tempat ? ` · ${kegiatan.tempat}` : ""}</p>
      {isi}
    </div>
  );
}
