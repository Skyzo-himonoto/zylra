"use client";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { konfirmasiHapus } from "../lib/konfirmasi";
import KnotLoader from "./KnotLoader";

// Galeri dokumentasi kegiatan. File disimpan privat; hanya yang login yang bisa melihat.
export default function Galeri({ user, admin }) {
  const { tr } = useBahasa();
  const [rows, setRows] = useState(null);
  const [url, setUrl] = useState({});
  const [judul, setJudul] = useState("");
  const [busy, setBusy] = useState(false);
  const [pesan, setPesan] = useState("");

  async function muat() {
    const { data, error } = await supabase.from("galeri").select("*").order("created_at", { ascending: false }).limit(60);
    if (error) { setPesan("Gagal memuat: " + error.message); return setRows([]); }
    setRows(data || []);
    const hasil = {};
    for (const r of data || []) {
      const { data: s } = await supabase.storage.from("galeri").createSignedUrl(r.path, 3600);
      if (s?.signedUrl) hasil[r.id] = s.signedUrl;
    }
    setUrl(hasil);
  }
  useEffect(() => { muat(); }, []);

  async function unggah(e) {
    e.preventDefault();
    const file = e.target.elements.berkas.files[0];
    if (!file) return setPesan("Pilih foto dulu.");
    if (file.size > 5 * 1024 * 1024) return setPesan("Ukuran foto maksimal 5 MB.");
    setBusy(true); setPesan("");
    const nama = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(file.name.split(".").pop() || "jpg").toLowerCase()}`;
    const { error: e1 } = await supabase.storage.from("galeri").upload(nama, file, { contentType: file.type });
    if (e1) { setPesan("Gagal mengunggah: " + e1.message); setBusy(false); return; }
    const { error: e2 } = await supabase.from("galeri").insert({ judul: judul.trim(), path: nama, dibuat_oleh: user.id });
    if (e2) setPesan("Foto terunggah tapi gagal dicatat: " + e2.message);
    else { setJudul(""); e.target.reset(); setPesan("Foto ditambahkan."); muat(); }
    setBusy(false);
  }

  async function hapus(r) {
    if (!konfirmasiHapus("foto ini")) return;
    await supabase.storage.from("galeri").remove([r.path]);
    const { error } = await supabase.from("galeri").delete().eq("id", r.id);
    if (error) setPesan("Gagal menghapus: " + error.message); else muat();
  }

  if (rows === null) return <KnotLoader label="Memuat galeri…" full={false} />;

  return (
    <>
      {admin ? (
        <form className="fitur-card auth-form" onSubmit={unggah}>
          <div className="eyebrow">{tr("Admin")}</div>
          <h3 className="card-title">{tr("Tambah foto")}</h3>
          <label className="field"><span>{tr("Keterangan")}</span><input value={judul} onChange={(e) => setJudul(e.target.value)} placeholder={tr("Latihan minggu ini")} /></label>
          <label className="field"><span>{tr("Foto (maks 5 MB)")}</span><input name="berkas" type="file" accept="image/*" /></label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Mengunggah…" : "Unggah"}</button>
          {pesan ? <div className="note">{pesan}</div> : null}
        </form>
      ) : null}
      <div className="fitur-card" style={{ marginTop: admin ? 14 : 0 }}>
        <div className="eyebrow">{tr("Dokumentasi")}</div>
        <h2>{tr("Galeri")}</h2>
        {!admin && pesan ? <div className="note">{pesan}</div> : null}
        {rows.length === 0 ? <div className="empty">{tr("Belum ada foto.")}</div> : (
          <div className="galeri-grid">
            {rows.map((r) => (
              <div key={r.id} className="galeri-item">
                {url[r.id] ? <img src={url[r.id]} alt={r.judul || "Foto kegiatan"} /> : <div className="empty">Memuat…</div>}
                {r.judul ? <small>{r.judul}</small> : null}
                {admin ? <button className="btn btn-ghost" onClick={() => hapus(r)}>{tr("Hapus")}</button> : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
