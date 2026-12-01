"use client";
import { useEffect, useState } from "react";
import { collection, query, orderBy, getDocs, addDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import Icon from "./Icon";
import KnotLoader from "./KnotLoader";

// Pengumuman: semua pengguna bisa melihat, hanya admin yang bisa menulis dan menghapus.
export default function Pengumuman({ admin, nama }) {
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState({ judul: "", isi: "" });
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function muat() {
    try {
      const s = await getDocs(query(collection(db, "pengumuman"), orderBy("created_at", "desc")));
      setRows(s.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch { setRows([]); }
  }
  useEffect(() => { muat(); }, []);

  async function tulis(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    try {
      await addDoc(collection(db, "pengumuman"), { judul: form.judul.trim(), isi: form.isi.trim(), oleh: nama || "Admin", created_at: serverTimestamp() });
      setForm({ judul: "", isi: "" });
      setPesan("Pengumuman terbit.");
      muat();
    } catch { setPesan("Gagal menyimpan. Pastikan kamu admin."); }
    setBusy(false);
  }

  async function hapus(id) {
    if (!confirm("Hapus pengumuman ini?")) return;
    try { await deleteDoc(doc(db, "pengumuman", id)); muat(); }
    catch { setPesan("Gagal menghapus."); }
  }

  if (rows === null) return <KnotLoader label="Memuat pengumuman…" full={false} />;

  return (
    <>
      {admin ? (
        <form className="fitur-card auth-form" onSubmit={tulis}>
          <div className="eyebrow">Admin</div>
          <h3 className="card-title">Tulis pengumuman</h3>
          <label className="field"><span>Judul</span><input value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} placeholder="Judul singkat" required /></label>
          <label className="field"><span>Isi</span><textarea rows={4} value={form.isi} onChange={(e) => setForm({ ...form, isi: e.target.value })} placeholder="Tulis isi pengumuman" required /></label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Terbitkan"}</button>
          {pesan ? <div className="note">{pesan}</div> : null}
        </form>
      ) : null}

      <div className="fitur-card" style={{ marginTop: admin ? 14 : 0 }}>
        <div className="eyebrow">Terbaru</div>
        <h2>Pengumuman</h2>
        {rows.length === 0 ? (
          <div className="empty">Belum ada pengumuman.</div>
        ) : (
          <ul className="list list-cards">
            {rows.map((r) => (
              <li key={r.id}>
                <div className="jd-ic"><Icon name="bell" size={20} /></div>
                <div className="jd-tx">
                  <b>{r.judul}</b>
                  <span>{r.isi}</span>
                  <small>{r.oleh}</small>
                </div>
                {admin ? <button className="icon-btn" onClick={() => hapus(r.id)} aria-label="Hapus pengumuman"><Icon name="close" size={16} /></button> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
