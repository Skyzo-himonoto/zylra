"use client";
import { useEffect, useState } from "react";
import { useBahasa } from "../lib/bahasa";

// Wadah pemberitahuan singkat. Dipasang sekali di bar navigasi.
export default function Toast() {
  const [daftar, setDaftar] = useState([]);
  const { tr } = useBahasa();

  useEffect(() => {
    function tambah(e) {
      const item = e.detail;
      setDaftar((d) => [...d.slice(-2), item]);
      setTimeout(() => setDaftar((d) => d.filter((x) => x.id !== item.id)), 3200);
    }
    window.addEventListener("zylra-toast", tambah);
    return () => window.removeEventListener("zylra-toast", tambah);
  }, []);

  if (daftar.length === 0) return null;
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      {daftar.map((t) => (
        <div key={t.id} className={`toast toast-${t.tipe}`}>{tr(t.pesan)}</div>
      ))}
    </div>
  );
}
