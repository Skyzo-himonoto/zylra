"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { tanggalWIB } from "../lib/waktu";
import { unduhCSV } from "../lib/csv";
import { toast } from "../lib/toast";
import KnotLoader from "./KnotLoader";

const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");

// Pemasukan dan pengeluaran di luar kas anggota, plus saldo dan laporan bulanan.
// Hanya untuk admin dan bendahara (dijaga RLS: boleh('kas')).
export default function KeuanganCatatan({ kasBulan }) {
  const [bulan, setBulan] = useState(kasBulan);
  const [rows, setRows] = useState(null);
  const [kasLunas, setKasLunas] = useState(0);
  const [form, setForm] = useState({ tanggal: tanggalWIB(), jenis: "Pengeluaran", kategori: "", jumlah: "", keterangan: "" });
  const [busy, setBusy] = useState(false);
  const [pesan, setPesan] = useState("");

  async function muat() {
    const awal = `${bulan}-01`;
    const akhir = new Date(Date.UTC(+bulan.slice(0, 4), +bulan.slice(5, 7), 0)).toISOString().slice(0, 10);
    const [{ data: k }, { data: f, error }] = await Promise.all([
      supabase.from("kas").select("jumlah, status").eq("bulan", bulan),
      supabase.from("keuangan").select("*").gte("tanggal", awal).lte("tanggal", akhir).order("tanggal"),
    ]);
    if (error) setPesan("Gagal memuat: " + error.message);
    setKasLunas((k || []).filter((x) => x.status === "Lunas").reduce((a, x) => a + x.jumlah, 0));
    setRows(f || []);
  }
  useEffect(() => { muat(); }, [bulan]);

  async function simpan(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    const { data: s } = await supabase.auth.getSession();
    const { error } = await supabase.from("keuangan").insert({
      tanggal: form.tanggal, jenis: form.jenis, kategori: form.kategori.trim(),
      jumlah: Number(form.jumlah), keterangan: form.keterangan.trim(), dicatat_oleh: s.session?.user.id,
    });
    if (error) { setPesan("Gagal menyimpan: " + error.message); toast("Gagal menyimpan.", "err"); }
    else { setForm({ ...form, kategori: "", jumlah: "", keterangan: "" }); toast("Catatan keuangan tersimpan."); muat(); }
    setBusy(false);
  }

  async function hapus(id) {
    if (prompt("Ketik HAPUS untuk menghapus catatan ini.")?.trim().toUpperCase() !== "HAPUS") return;
    const { error } = await supabase.from("keuangan").delete().eq("id", id);
    if (error) toast("Gagal menghapus.", "err"); else { toast("Catatan dihapus."); muat(); }
  }

  if (rows === null) return <KnotLoader label="Memuat keuangan…" full={false} />;
  const masuk = rows.filter((r) => r.jenis === "Pemasukan").reduce((a, r) => a + r.jumlah, 0) + kasLunas;
  const keluar = rows.filter((r) => r.jenis === "Pengeluaran").reduce((a, r) => a + r.jumlah, 0);

  function laporan() {
    unduhCSV(`laporan-keuangan-${bulan}.csv`,
      ["Tanggal", "Jenis", "Kategori", "Jumlah", "Keterangan"],
      [...rows.map((r) => [r.tanggal, r.jenis, r.kategori, r.jumlah, r.keterangan]),
       ["", "Kas anggota (lunas)", "Kas", kasLunas, `Dari menu Kas ${bulan}`],
       ["", "SALDO", "", masuk - keluar, ""]]);
  }

  return (
    <>
      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">Keuangan</div>
        <label className="field"><span>Bulan laporan</span><input type="month" value={bulan} onChange={(e) => setBulan(e.target.value)} /></label>
        <div className="stat-row" style={{ marginTop: 14 }}>
          <div><span>Pemasukan</span><b className="tag-hadir">{rupiah(masuk)}</b></div>
          <div><span>Pengeluaran</span><b className="tag-telat">{rupiah(keluar)}</b></div>
          <div><span>Saldo</span><b>{rupiah(masuk - keluar)}</b></div>
        </div>
        <button className="btn btn-ghost btn-block" style={{ marginTop: 14 }} onClick={laporan}>Unduh laporan CSV</button>
      </div>

      <form className="fitur-card auth-form" onSubmit={simpan} style={{ marginTop: 14 }}>
        <div className="eyebrow">Catat</div>
        <h3 className="card-title">Pemasukan atau pengeluaran</h3>
        <div className="row2">
          <label className="field"><span>Tanggal</span><input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} required /></label>
          <label className="field"><span>Jenis</span>
            <select value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })}>
              <option>Pemasukan</option><option>Pengeluaran</option>
            </select>
          </label>
        </div>
        <label className="field"><span>Kategori</span><input value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })} placeholder="Misal: Sewa lapangan" required /></label>
        <label className="field"><span>Jumlah (Rp)</span><input type="number" min="1" value={form.jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })} required /></label>
        <label className="field"><span>Keterangan (opsional)</span><input value={form.keterangan} onChange={(e) => setForm({ ...form, keterangan: e.target.value })} maxLength={200} /></label>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Simpan catatan"}</button>
        {pesan ? <div className="note">{pesan}</div> : null}
      </form>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">Bulan ini</div>
        <h3 className="card-title">Catatan keuangan</h3>
        {rows.length === 0 ? <div className="empty">Belum ada catatan untuk bulan ini.</div> : (
          <ul className="list list-cards">
            {rows.map((r) => (
              <li key={r.id}>
                <div className="jd-tx">
                  <b>{r.kategori}</b>
                  <span>{r.tanggal} · {r.jenis} · {rupiah(r.jumlah)}</span>
                  {r.keterangan ? <small>{r.keterangan}</small> : null}
                </div>
                <button className="icon-btn" onClick={() => hapus(r.id)} aria-label="Hapus catatan">×</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
