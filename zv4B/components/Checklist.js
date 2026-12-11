"use client";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { konfirmasiHapus } from "../lib/konfirmasi";
import { tanggalWIB } from "../lib/waktu";
import KnotLoader from "./KnotLoader";

// Checklist barang per kegiatan. Anggota mencentang; admin menambah dan menghapus barang.
export default function Checklist({ user, admin }) {
  const { tr } = useBahasa();
  const [jadwal, setJadwal] = useState(null);
  const [pilih, setPilih] = useState("");
  const [items, setItems] = useState([]);
  const [centang, setCentang] = useState(new Set());
  const [teks, setTeks] = useState("");
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    supabase.from("jadwal").select("id, judul, tanggal, jam").gte("tanggal", tanggalWIB()).order("tanggal")
      .then(({ data, error }) => {
        if (error) setPesan("Gagal memuat jadwal: " + error.message);
        setJadwal(data || []);
        if (data?.[0]) setPilih(data[0].id);
      });
  }, []);

  async function muat(jid) {
    const { data: it, error } = await supabase.from("checklist_item").select("*").eq("jadwal_id", jid).order("created_at");
    if (error) return setPesan("Gagal memuat barang: " + error.message);
    setItems(it || []);
    const { data: c } = await supabase.from("checklist_centang").select("item_id").eq("user_id", user.id);
    setCentang(new Set((c || []).map((x) => x.item_id)));
  }
  useEffect(() => { if (pilih) muat(pilih); else setItems([]); }, [pilih]);

  async function toggle(id) {
    const sudah = centang.has(id);
    const { error } = sudah
      ? await supabase.from("checklist_centang").delete().eq("item_id", id).eq("user_id", user.id)
      : await supabase.from("checklist_centang").insert({ item_id: id, user_id: user.id });
    if (error) return setPesan("Gagal: " + error.message);
    const baru = new Set(centang);
    sudah ? baru.delete(id) : baru.add(id);
    setCentang(baru);
  }

  async function tambah(e) {
    e.preventDefault();
    if (!teks.trim()) return;
    const { error } = await supabase.from("checklist_item").insert({ jadwal_id: pilih, nama: teks.trim() });
    if (error) setPesan("Gagal menambah: " + error.message); else { setTeks(""); muat(pilih); }
  }

  async function hapus(id) {
    if (!konfirmasiHapus("barang ini")) return;
    const { error } = await supabase.from("checklist_item").delete().eq("id", id);
    if (error) setPesan("Gagal menghapus: " + error.message); else muat(pilih);
  }

  if (jadwal === null) return <KnotLoader label="Memuat checklist…" full={false} />;
  if (jadwal.length === 0) {
    return <div className="fitur-card"><div className="eyebrow">Checklist</div><h2>Barang</h2><div className="empty">Belum ada kegiatan yang akan datang. Admin perlu menambah jadwal dulu.</div></div>;
  }

  const selesai = items.filter((i) => centang.has(i.id)).length;

  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">Kegiatan</div>
        <label className="field"><span>{tr("Pilih kegiatan")}</span>
          <select value={pilih} onChange={(e) => setPilih(e.target.value)}>
            {jadwal.map((j) => <option key={j.id} value={j.id}>{j.judul} · {j.tanggal}</option>)}
          </select>
        </label>
        {items.length > 0 ? (
          <div className="stat-row" style={{ marginTop: 14 }}>
            <div><span>{tr("Sudah dibawa")}</span><b className="tag-hadir">{selesai}</b></div>
            <div><span>{tr("Total")}</span><b>{items.length}</b></div>
          </div>
        ) : null}
      </div>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <h3 className="card-title">{tr("Barang yang dibawa")}</h3>
        {items.length === 0 ? <div className="empty">{tr("Belum ada barang untuk kegiatan ini.")}</div> : (
          <ul className="list list-cards">
            {items.map((it) => (
              <li key={it.id} style={{ cursor: "pointer" }} onClick={() => toggle(it.id)}>
                <div className="jd-tx"><b style={{ textDecoration: centang.has(it.id) ? "line-through" : "none", opacity: centang.has(it.id) ? 0.6 : 1 }}>{centang.has(it.id) ? "☑ " : "☐ "}{it.nama}</b></div>
                {admin ? <button className="icon-btn" onClick={(e) => { e.stopPropagation(); hapus(it.id); }} aria-label="Hapus barang">×</button> : null}
              </li>
            ))}
          </ul>
        )}
        {admin ? (
          <form onSubmit={tambah} className="row2" style={{ marginTop: 14 }}>
            <input value={teks} onChange={(e) => setTeks(e.target.value)} placeholder={tr("Nama barang, misal: Tas robot")} />
            <button className="btn btn-primary">{tr("Tambah")}</button>
          </form>
        ) : null}
        {pesan ? <div className="note">{pesan}</div> : null}
      </div>
    </>
  );
}
