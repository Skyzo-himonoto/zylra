"use client";
import Link from "next/link";
import { useBahasa } from "../../../lib/bahasa";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { ambilRole } from "../../../lib/peran";
import { boleh } from "../../../lib/hak";
import { unduhCSV } from "../../../lib/csv";
import AppNav from "../../../components/AppNav";
import KnotLoader from "../../../components/KnotLoader";
import Icon from "../../../components/Icon";
import Jadwal from "../../../components/Jadwal";
import Pengumuman from "../../../components/Pengumuman";
import AbsenQR from "../../../components/AbsenQR";
import Izin from "../../../components/Izin";
import KeuanganCatatan from "../../../components/KeuanganCatatan";
import Tunggakan from "../../../components/Tunggakan";
import MusikPage from "../../../components/MusikPage";
import Kas from "../../../components/Kas";
import Notifikasi from "../../../components/Notifikasi";
import Statistik from "../../../components/Statistik";
import Checklist from "../../../components/Checklist";
import GantiPassword from "../../../components/GantiPassword";
import KoreksiAbsen from "../../../components/KoreksiAbsen";
import Riwayat from "../../../components/Riwayat";
import Peringkat from "../../../components/Peringkat";
import Galeri from "../../../components/Galeri";
import Chat from "../../../components/Chat";
import DalamPengembangan from "../../../components/DalamPengembangan";
import KodePeranAdmin from "../../../components/KodePeranAdmin";
import KodePeranAnggota from "../../../components/KodePeranAnggota";
import AdminAnggota from "../../../components/AdminAnggota";

function useUser() {
  const { tr } = useBahasa();
  const router = useRouter();
  const [user, setUser] = useState(undefined);
  const [role, setRole] = useState("anggota");
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (!u) return router.replace("/masuk");
      if (u.user_metadata?.must_change) return router.replace("/password-baru");
      setRole(await ambilRole(u.id));
      setUser(u);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => { if (!session) router.replace("/masuk"); });
    return () => sub.subscription.unsubscribe();
  }, [router]);
  return { user, role };
}

function Rekap({ user, bolehLihatSemua }) {
  const { tr } = useBahasa();
  const [rows, setRows] = useState(null);
  const [pesan, setPesan] = useState("");
  useEffect(() => {
    let q = supabase.from("absen").select("*").order("tanggal", { ascending: false }).limit(bolehLihatSemua ? 1000 : 60);
    if (!bolehLihatSemua) q = q.eq("user_id", user.id);
    q.then(({ data, error }) => {
      if (error) setPesan("Gagal memuat: " + error.message);
      setRows(error ? [] : data || []);
    });
  }, [user.id, bolehLihatSemua]);
  if (rows === null) return <KnotLoader label="Memuat rekap…" full={false} />;
  const hadir = rows.filter((r) => r.status === "Hadir").length;
  const telat = rows.filter((r) => r.status === "Telat").length;
  return (
    <div className="fitur-card">
      <div className="eyebrow">{bolehLihatSemua ? "Semua anggota" : "Kehadiran kamu"}</div>
      <h2>Rekap</h2>
      {bolehLihatSemua && rows.length > 0 ? (
        <button className="btn btn-ghost" style={{ marginBottom: 14 }} onClick={() => unduhCSV("rekap-absen.csv",
          ["Tanggal", "Jam", "Nama", "Status", "Metode", "Keterangan"],
          rows.map((r) => [r.tanggal, String(r.jam).slice(0, 5), r.nama, r.status, r.metode, r.keterangan || ""]))}>
          Ekspor CSV
        </button>
      ) : null}
      <div className="stat-row">
        <div><span>{tr("Hadir")}</span><b className="tag-hadir">{hadir}</b></div>
        <div><span>{tr("Telat")}</span><b className="tag-telat">{telat}</b></div>
        <div><span>{tr("Total")}</span><b>{rows.length}</b></div>
      </div>
      {pesan ? <div className="note">{pesan}</div> : null}
      {rows.length === 0 ? <div className="empty">{tr("Belum ada catatan absen.")}</div> : (
        <ul className="list">
          {rows.map((r) => (
            <li key={r.id}>
              <span>{bolehLihatSemua ? r.nama : r.tanggal}</span>
              <span>{bolehLihatSemua ? r.tanggal : String(r.jam).slice(0, 5)}</span>
              <b className={r.status === "Telat" ? "tag-telat" : "tag-hadir"}>{r.status}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Akun({ user }) {
  const { tr } = useBahasa();
  const [nama, setNama] = useState(user.user_metadata?.nama || "");
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);
  async function simpan(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    const { error } = await supabase.from("profiles").update({ nama: nama.trim() }).eq("id", user.id);
    if (error) setPesan("Gagal menyimpan."); else { await supabase.auth.updateUser({ data: { nama: nama.trim() } }); setPesan("Nama disimpan."); }
    setBusy(false);
  }
  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">{tr("Profil")}</div>
        <h2>Akun</h2>
        <p>{user.email}</p>
        <form onSubmit={simpan} className="auth-form" style={{ marginTop: 18 }}>
          <label className="field"><span>{tr("Nama")}</span>
            <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder={tr("Nama lengkap")} required />
          </label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
        </form>
        {pesan ? <div className="note">{pesan}</div> : null}
      </div>
      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">{tr("Notifikasi")}</div>
        <h3 className="card-title">{tr("Notifikasi di HP ini")}</h3>
        <Notifikasi />
      </div>
      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">{tr("Keamanan")}</div>
        <h3 className="card-title">{tr("Ganti password")}</h3>
        <GantiPassword />
      </div>
      <KodePeranAnggota />
    </>
  );
}

const SEGERA = {};

export default function Fitur({ params }) {
  const { tr } = useBahasa();
  const nama = params.nama;
  const { user, role } = useUser();
  if (user === undefined) return <KnotLoader label="Memeriksa akun…" />;
  const admin = role === "admin";
  const namaUser = user.user_metadata?.nama || user.email;

  let isi;
  if (nama === "absen") isi = admin ? (
    <>
      <div className="fitur-card" style={{ marginBottom: 14 }}>
        <div className="eyebrow">{tr("Admin")}</div>
        <h3 className="card-title">{tr("Kelola sesi absen")}</h3>
        <p>Buat sesi dan tampilkan QR di panel khusus admin.</p>
        <Link className="btn btn-primary btn-block" href="/admin/sesi">{tr("Buka panel sesi & QR")}</Link>
      </div>
      <AbsenQR />
    </>
  ) : <AbsenQR />;
  else if (nama === "rekap") isi = (
    <>
      {boleh(role, "absen") ? <KoreksiAbsen /> : null}
      <Rekap user={user} bolehLihatSemua={boleh(role, "rekap")} />
    </>
  );
  else if (nama === "akun") isi = <Akun user={user} />;
  else if (nama === "jadwal") isi = <Jadwal admin={boleh(role, "jadwal")} />;
  else if (nama === "pengumuman") isi = <Pengumuman admin={boleh(role, "pengumuman")} nama={namaUser} user={user} />;
  else if (nama === "izin") isi = <Izin user={user} admin={boleh(role, "izin")} />;
  else if (nama === "kas") isi = boleh(role, "kas") ? (
    <>
      <Kas user={user} admin={true} />
      <Tunggakan />
      <KeuanganCatatan kasBulan={new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7)} />
    </>
  ) : <Kas user={user} admin={false} />;
  else if (nama === "statistik") isi = <Statistik user={user} />;
  else if (nama === "checklist") isi = <Checklist user={user} admin={admin} />;
  else if (nama === "peringkat") isi = <Peringkat admin={admin} />;
  else if (nama === "galeri") isi = <Galeri user={user} admin={admin} />;
  else if (nama === "musik") isi = <MusikPage />;
  else if (nama === "chat") isi = <DalamPengembangan judul={tr("Chat")} />;
  else if (nama === "riwayat") isi = boleh(role, "riwayat") ? <Riwayat /> : <div className="fitur-card"><h2>{tr("Tidak ada akses")}</h2><p>{tr("Riwayat tindakan hanya untuk pengurus.")}</p></div>;
  else if (nama === "anggota") isi = admin ? <AdminAnggota user={user} /> : <div className="fitur-card"><h2>{tr("Tidak ada akses")}</h2><p>{tr("Hanya untuk admin.")}</p></div>;
  else if (nama === "kode") isi = admin ? <KodePeranAdmin /> : <div className="fitur-card"><h2>{tr("Tidak ada akses")}</h2><p>{tr("Hanya untuk admin.")}</p></div>;
  else {
    const [judul, teks] = SEGERA[nama] || ["Fitur", "Fitur tidak ditemukan."];
    isi = (
      <div className="fitur-card">
        <div className="eyebrow">{tr("Fitur")}</div>
        <h2>{judul}</h2>
        <p>{teks}</p>
        <div className="empty">{tr("Sedang disiapkan. Akan tersedia di versi berikutnya.")}</div>
      </div>
    );
  }

  return (
    <>
      <AppNav />
      <main className="fitur-page">
        <Link href="/home" className="back"><Icon name="arrowL" size={18} /> {tr("Kembali")}</Link>
        {isi}
      </main>
    </>
  );
}
