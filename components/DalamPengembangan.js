"use client";
import { useBahasa } from "../lib/bahasa";

// Halaman sementara untuk fitur yang sedang dikerjakan. Menu tetap ada, isinya menyusul.
export default function DalamPengembangan({ judul }) {
  const { tr } = useBahasa();
  return (
    <div className="fitur-card">
      <div className="eyebrow">{tr("Segera hadir")}</div>
      <h2>{judul}</h2>
      <p>{tr("Fitur ini sedang dalam pengembangan. Akan tersedia di pembaruan berikutnya.")}</p>
      <div className="empty">{tr("Dalam pengembangan")}</div>
    </div>
  );
}
