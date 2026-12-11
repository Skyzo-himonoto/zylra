"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useMusik } from "./MusikProvider";
import KnotLoader from "./KnotLoader";

// Halaman Zylra Music: cari musik Creative Commons dari Jamendo lalu putar.
export default function MusikPage() {
  const m = useMusik();
  const [q, setQ] = useState("");
  const [daftar, setDaftar] = useState(null);
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function cari(kata) {
    setBusy(true); setPesan("");
    const { data: s } = await supabase.auth.getSession();
    const r = await fetch(`/api/musik/cari?q=${encodeURIComponent(kata)}`, { headers: { Authorization: "Bearer " + s.session.access_token } });
    const j = await r.json();
    if (!r.ok) setPesan(j.error || "Gagal memuat musik.");
    setDaftar(j.tracks || []);
    setBusy(false);
  }
  useEffect(() => { cari(""); }, []);

  if (daftar === null) return <KnotLoader label="Memuat musik…" full={false} />;

  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">Zylra Music</div>
        <h2>Cari musik</h2>
        <form onSubmit={(e) => { e.preventDefault(); cari(q.trim()); }} className="row2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Judul atau artis" maxLength={80} />
          <button className="btn btn-primary" disabled={busy}>{busy ? "…" : "Cari"}</button>
        </form>
        {pesan ? <div className="note">{pesan}</div> : null}
      </div>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        {daftar.length === 0 ? <div className="empty">{q ? "Lagu itu belum ada di katalog musik Creative Commons. Coba judul atau artis lain." : "Tidak ada lagu ditemukan."}</div> : (
          <ul className="list list-cards">
            {daftar.map((t, i) => (
              <li key={t.id} onClick={() => m.mainkan(daftar, i)} style={{ cursor: "pointer" }}>
                {t.sampul ? <img src={t.sampul} alt="" style={{ width: 52, height: 52, borderRadius: 12, objectFit: "cover" }} /> : null}
                <div className="jd-tx">
                  <b>{t.nama}</b>
                  <span>{t.artis}</span>
                  <small>Creative Commons · <a href={t.lisensi} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>lisensi</a></small>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="note" style={{ marginTop: 14 }}>Musik dari Jamendo, berlisensi Creative Commons. Nama artis dicantumkan di setiap lagu.</p>
      </div>
    </>
  );
}
