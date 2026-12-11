"use client";
import { toast } from "../lib/toast";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { konfirmasiHapus } from "../lib/konfirmasi";
import Icon from "./Icon";
import KnotLoader from "./KnotLoader";
import Cuaca from "./Cuaca";
import KalenderJadwal from "./KalenderJadwal";
import { tanggalWIB } from "../lib/waktu";

// Jadwal: semua pengguna melihat; hanya admin menambah/hapus (dijaga RLS).
export default function Jadwal({ admin }) {
  const [kalender, setKalender] = useState(false);
  const { tr } = useBahasa();
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState({ judul: "", tanggal: tanggalWIB(), jam: "15:00", tempat: "" });
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function muat() {
    const { data, error } = await supabase.from("jadwal").select("*").order("tanggal", { ascending: true });
    setRows(error ? [] : data || []);
  }
  useEffect(() => { muat(); }, []);

  async function tambah(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    const { data: s } = await supabase.auth.getSession();
    const { error } = await supabase.from("jadwal").insert({ judul: form.judul.trim(), tanggal: form.tanggal, jam: form.jam, tempat: form.tempat.trim(), dibuat_oleh: s.session?.user.id });
    if (error) setPesan("Gagal menyimpan: " + error.message);
    else { setForm({ ...form, judul: "", tempat: "" }); setPesan("Jadwal ditambahkan."); toast("Jadwal ditambahkan."); muat(); }
    setBusy(false);
  }

  async function hapus(id) {
    if (!konfirmasiHapus("jadwal ini")) return;
    const { error } = await supabase.from("jadwal").delete().eq("id", id);
    if (error) { setPesan("Gagal menghapus."); toast("Gagal menghapus.", "err"); } else { toast("Jadwal dihapus."); muat(); }
  }

  if (rows === null) return <KnotLoader label="Memuat jadwal…" full={false} />;
  const hari = tanggalWIB();
  const akan = rows.filter((r) => r.tanggal >= hari);

  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">{tr("Kegiatan mendatang")}</div>
        <h2>{tr("Jadwal")}</h2>
        <button className="btn btn-ghost" style={{ marginBottom: 12 }} onClick={() => setKalender(!kalender)}>{kalender ? "Sembunyikan kalender" : "Tampilkan kalender"}</button>
        {kalender ? <KalenderJadwal rows={rows} /> : null}
        {akan.length === 0 ? (
          <div className="empty">{tr("Belum ada jadwal yang akan datang.")}</div>
        ) : (
          <ul className="list list-cards">
            {akan.map((r) => (
              <li key={r.id}>
                <div className="jd-ic"><Icon name="cal" size={20} /></div>
                <div className="jd-tx">
                  <b>{r.judul}</b>
                  <span>{r.tanggal} · {String(r.jam).slice(0, 5)} WIB{r.tempat ? ` · ${r.tempat}` : ""}</span>
                  <Cuaca tanggal={r.tanggal} />
                </div>
                {admin ? <button className="icon-btn" onClick={() => hapus(r.id)} aria-label="Hapus jadwal"><Icon name="close" size={16} /></button> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      {admin ? (
        <form className="fitur-card auth-form" onSubmit={tambah} style={{ marginTop: 14 }}>
          <div className="eyebrow">{tr("Admin")}</div>
          <h3 className="card-title">{tr("Tambah jadwal")}</h3>
          <label className="field"><span>{tr("Judul")}</span><input value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} placeholder={tr("Latihan rutin")} required /></label>
          <div className="row2">
            <label className="field"><span>{tr("Tanggal")}</span><input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} required /></label>
            <label className="field"><span>{tr("Jam")}</span><input type="time" value={form.jam} onChange={(e) => setForm({ ...form, jam: e.target.value })} required /></label>
          </div>
          <label className="field"><span>{tr("Tempat (opsional)")}</span><input value={form.tempat} onChange={(e) => setForm({ ...form, tempat: e.target.value })} placeholder={tr("Lapangan")} /></label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Simpan jadwal"}</button>
          {pesan ? <div className="note">{pesan}</div> : null}
        </form>
      ) : null}
    </>
  );
}
