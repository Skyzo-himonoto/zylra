"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// Cuaca untuk tanggal kegiatan. Data diambil dari server; koordinat tidak pernah sampai ke browser.
export default function Cuaca({ tanggal }) {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    let batal = false;
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      const tok = s.session?.access_token;
      if (!tok) return;
      const r = await fetch(`/api/cuaca?tanggal=${encodeURIComponent(tanggal)}`, { headers: { Authorization: "Bearer " + tok } });
      const j = await r.json().catch(() => ({}));
      if (!batal && j.tersedia) setInfo(j);
    })();
    return () => { batal = true; };
  }, [tanggal]);

  if (!info) return null;
  const aman = info.hujan < 40;
  return (
    <div className="note" style={{ marginTop: 8 }}>
      Cuaca {tanggal}: {Math.round(info.min)}–{Math.round(info.max)}°C · peluang hujan {info.hujan}%.{" "}
      <b>{aman ? "Outdoor aman." : "Sebaiknya indoor atau siapkan cadangan."}</b>
    </div>
  );
}
