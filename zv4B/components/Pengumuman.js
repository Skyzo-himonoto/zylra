"use client";
import { toast } from "../lib/toast";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { konfirmasiHapus } from "../lib/konfirmasi";
import Icon from "./Icon";
import KnotLoader from "./KnotLoader";
import KomentarPengumuman from "./KomentarPengumuman";

// Pengumuman: semua pengguna melihat; hanya admin menulis dan menghapus (dijaga RLS).
export default function Pengumuman({ admin, nama, user }) {
  const { tr } = useBahasa();
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState({ judul: "", isi: "" });
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function muat() {
    const { data, error } = await supabase.from("pengumuman").select("*").order("created_at", { ascending: false });
    setRows(error ? [] : data || []);
  }
  useEffect(() => { muat(); localStorage.setItem("zylra-terakhir-pengumuman", new Date().toISOString()); }, []);

  async function tulis(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    const { data: s } = await supabase.auth.getSession();
    const { error } = await supabase.from("pengumuman").insert({ judul: form.judul.trim(), isi: form.isi.trim(), oleh_id: s.session?.user.id, oleh_nama: nama || "Admin" });
    if (error) setPesan("Gagal menyimpan: " + error.message);
    else {
      fetch("/api/push/kirim", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.session.access_token },
        body: JSON.stringify({ judul: form.judul.trim(), isi: form.isi.trim() }),
      }).catch(() => {});
      setForm({ judul: "", isi: "" }); setPesan("Pengumuman terbit dan notifikasi dikirim."); toast("Pengumuman terbit dan notifikasi dikirim."); muat();
    }
    setBusy(false);
  }

  async function hapus(id) {
    if (!konfirmasiHapus("pengumuman ini")) return;
    const { error } = await supabase.from("pengumuman").delete().eq("id", id);
    if (error) setPesan("Gagal menghapus."); else muat();
  }

  if (rows === null) return <KnotLoader label="Memuat pengumuman…" full={false} />;

  return (
    <>
      {admin ? (
        <form className="fitur-card auth-form" onSubmit={tulis}>
          <div className="eyebrow">{tr("Admin")}</div>
          <h3 className="card-title">{tr("Tulis pengumuman")}</h3>
          <label className="field"><span>{tr("Judul")}</span><input value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} placeholder={tr("Judul singkat")} required /></label>
          <label className="field"><span>{tr("Isi")}</span><textarea rows={4} value={form.isi} onChange={(e) => setForm({ ...form, isi: e.target.value })} placeholder={tr("Tulis isi pengumuman")} required /></label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Terbitkan"}</button>
          {pesan ? <div className="note">{pesan}</div> : null}
        </form>
      ) : null}
      <div className="fitur-card" style={{ marginTop: admin ? 14 : 0 }}>
        <div className="eyebrow">{tr("Terbaru")}</div>
        <h2>{tr("Pengumuman")}</h2>
        {rows.length === 0 ? (
          <div className="empty">{tr("Belum ada pengumuman.")}</div>
        ) : (
          <ul className="list list-cards">
            {rows.map((r) => (
              <li key={r.id}>
                <div className="jd-ic"><Icon name="bell" size={20} /></div>
                <div className="jd-tx">
                  <b>{r.judul}</b>
                  <span>{r.isi}</span>
                  <small>{r.oleh_nama}</small>
                </div>
                {admin ? <button className="icon-btn" onClick={() => hapus(r.id)} aria-label="Hapus pengumuman"><Icon name="close" size={16} /></button> : null}
                <KomentarPengumuman id={r.id} user={{ id: user.id }} admin={admin} nama={nama} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
