"use client";
import { useEffect, useState } from "react";
import { collection, query, orderBy, getDocs, addDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import Icon from "./Icon";
import KnotLoader from "./KnotLoader";
import { tanggalWIB } from "../lib/waktu";

// Daftar jadwal: semua pengguna bisa melihat, hanya admin yang bisa menambah/hapus.
export default function Jadwal({ admin }) {
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState({ judul: "", tanggal: tanggalWIB(), jam: "15:00", tempat: "" });
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function muat() {
    try {
      const s = await getDocs(query(collection(db, "jadwal"), orderBy("tanggal", "asc")));
      setRows(s.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch { setRows([]); }
  }
  useEffect(() => { muat(); }, []);

  async function tambah(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    try {
      await addDoc(collection(db, "jadwal"), { ...form, judul: form.judul.trim(), tempat: form.tempat.trim(), created_at: serverTimestamp() });
      setForm({ ...form, judul: "", tempat: "" });
      setPesan("Jadwal ditambahkan.");
      muat();
    } catch { setPesan("Gagal menyimpan. Pastikan kamu admin."); }
    setBusy(false);
  }

  async function hapus(id) {
    if (!confirm("Hapus jadwal ini?")) return;
    try { await deleteDoc(doc(db, "jadwal", id)); muat(); }
    catch { setPesan("Gagal menghapus."); }
  }

  if (rows === null) return <KnotLoader label="Memuat jadwal…" full={false} />;
  const hari = tanggalWIB();
  const akan = rows.filter((r) => r.tanggal >= hari);

  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">Kegiatan mendatang</div>
        <h2>Jadwal</h2>
        {akan.length === 0 ? (
          <div className="empty">Belum ada jadwal yang akan datang.</div>
        ) : (
          <ul className="list list-cards">
            {akan.map((r) => (
              <li key={r.id}>
                <div className="jd-ic"><Icon name="cal" size={20} /></div>
                <div className="jd-tx">
                  <b>{r.judul}</b>
                  <span>{r.tanggal} · {r.jam} WIB{r.tempat ? ` · ${r.tempat}` : ""}</span>
                </div>
                {admin ? <button className="icon-btn" onClick={() => hapus(r.id)} aria-label="Hapus jadwal"><Icon name="close" size={16} /></button> : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {admin ? (
        <form className="fitur-card auth-form" onSubmit={tambah} style={{ marginTop: 14 }}>
          <div className="eyebrow">Admin</div>
          <h3 className="card-title">Tambah jadwal</h3>
          <label className="field"><span>Judul</span><input value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} placeholder="Latihan rutin" required /></label>
          <div className="row2">
            <label className="field"><span>Tanggal</span><input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} required /></label>
            <label className="field"><span>Jam</span><input type="time" value={form.jam} onChange={(e) => setForm({ ...form, jam: e.target.value })} required /></label>
          </div>
          <label className="field"><span>Tempat (opsional)</span><input value={form.tempat} onChange={(e) => setForm({ ...form, tempat: e.target.value })} placeholder="Lapangan" /></label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Simpan jadwal"}</button>
          {pesan ? <div className="note">{pesan}</div> : null}
        </form>
      ) : null}
    </>
  );
}
