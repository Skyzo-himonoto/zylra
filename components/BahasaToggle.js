"use client";
import { useBahasa } from "../lib/bahasa";

// Tombol pilih bahasa: ID ↔ EN. Mudah ditambah bahasa lain di lib/bahasa.js.
const PILIHAN = ["id", "en"];

export default function BahasaToggle() {
  const { bahasa, ganti } = useBahasa();
  function berikutnya() {
    const i = PILIHAN.indexOf(bahasa);
    ganti(PILIHAN[(i + 1) % PILIHAN.length]);
  }
  return (
    <button type="button" className="icon-btn" onClick={berikutnya} aria-label="Ganti bahasa" style={{ fontWeight: 700, fontSize: 13 }}>
      {bahasa.toUpperCase()}
    </button>
  );
}
