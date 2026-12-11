"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// Komentar di bawah satu pengumuman.
export default function KomentarPengumuman({ id, user, admin, nama }) {
  const [rows, setRows] = useState([]);
  const [teks, setTeks] = useState("");
  const [terbuka, setTerbuka] = useState(false);
  const [pesan, setPesan] = useState("");

  async function muat() {
    const { data, error } = await supabase.from("pengumuman_komentar").select("*").eq("pengumuman_id", id).order("created_at");
    if (error) return setPesan("Gagal memuat komentar.");
    setRows(data || []);
  }
  useEffect(() => { if (terbuka) muat(); }, [terbuka]);

  async function kirim(e) {
    e.preventDefault();
    if (!teks.trim()) return;
    const { error } = await supabase.from("pengumuman_komentar").insert({ pengumuman_id: id, user_id: user.id, nama, isi: teks.trim() });
    if (error) setPesan("Gagal: " + error.message); else { setTeks(""); muat(); }
  }

  async function hapus(kid) {
    const { error } = await supabase.from("pengumuman_komentar").delete().eq("id", kid);
    if (error) setPesan("Gagal menghapus: " + error.message); else muat();
  }

  if (!terbuka) return <button className="btn btn-ghost" onClick={() => setTerbuka(true)}>Lihat komentar</button>;

  return (
    <div style={{ marginTop: 10 }}>
      {rows.length === 0 ? <div className="note">Belum ada komentar.</div> : rows.map((k) => (
        <div key={k.id} className="note" style={{ marginTop: 6 }}>
          <b>{k.nama}</b>: {k.isi}
          {(k.user_id === user.id || admin) ? <button className="icon-btn" style={{ marginLeft: 8 }} onClick={() => hapus(k.id)}>×</button> : null}
        </div>
      ))}
      <form onSubmit={kirim} className="row2" style={{ marginTop: 8 }}>
        <input value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Tulis komentar" maxLength={300} />
        <button className="btn btn-primary">Kirim</button>
      </form>
      {pesan ? <div className="note">{pesan}</div> : null}
    </div>
  );
}
