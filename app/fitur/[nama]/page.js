"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { ambilRole } from "../../../lib/peran";
import AppNav from "../../../components/AppNav";
import KnotLoader from "../../../components/KnotLoader";
import Icon from "../../../components/Icon";
import Jadwal from "../../../components/Jadwal";
import Pengumuman from "../../../components/Pengumuman";
import AbsenQR from "../../../components/AbsenQR";
import { tanggalWIB } from "../../../lib/waktu";

// Hook: ambil pengguna login + peran dari Supabase, atau arahkan ke halaman masuk.
function useUser() {
  const router = useRouter();
  const [user, setUser] = useState(undefined);
  const [role, setRole] = useState("anggota");
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (!u) return router.replace("/masuk");
      setRole(await ambilRole(u.id));
      setUser(u);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => { if (!session) router.replace("/masuk"); });
    return () => sub.subscription.unsubscribe();
  }, [router]);
  return { user, role };
}

function Rekap({ user }) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    supabase.from("absen").select("*").eq("user_id", user.id).order("tanggal", { ascending: false }).limit(60)
      .then(({ data, error }) => setRows(error ? [] : data || []));
  }, [user.id]);
  if (rows === null) return <KnotLoader label="Memuat rekap…" full={false} />;
  const hadir = rows.filter((r) => r.status === "Hadir").length;
  const telat = rows.filter((r) => r.status === "Telat").length;
  return (
    <div className="fitur-card">
      <div className="eyebrow">Kehadiran kamu</div>
      <h2>Rekap</h2>
      <div className="stat-row">
        <div><span>Hadir</span><b className="tag-hadir">{hadir}</b></div>
        <div><span>Telat</span><b className="tag-telat">{telat}</b></div>
        <div><span>Total</span><b>{rows.length}</b></div>
      </div>
      {rows.length === 0 ? <div className="empty">Belum ada catatan absen.</div> : (
        <ul className="list">
          {rows.map((r) => (
            <li key={r.id}>
              <span>{r.tanggal}</span>
              <span>{String(r.jam).slice(0, 5)}</span>
              <b className={r.status === "Telat" ? "tag-telat" : "tag-hadir"}>{r.status}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Akun({ user }) {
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
    <div className="fitur-card">
      <div className="eyebrow">Profil</div>
      <h2>Akun</h2>
      <p>{user.email}</p>
      <form onSubmit={simpan} className="auth-form" style={{ marginTop: 18 }}>
        <label className="field"><span>Nama</span>
          <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama lengkap" required />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
      </form>
      {pesan ? <div className="note">{pesan}</div> : null}
    </div>
  );
}

const SEGERA = {
  checklist: ["Checklist", "Barang yang harus dibawa, bisa dicentang."],
};

export default function Fitur({ params }) {
  // Next 14: params adalah objek biasa.
  const nama = params.nama;
  const { user, role } = useUser();
  if (user === undefined) return <KnotLoader label="Memeriksa akun…" />;
  const admin = role === "admin";

  let isi;
  if (nama === "absen") isi = <AbsenQR />;
  else if (nama === "rekap") isi = <Rekap user={user} />;
  else if (nama === "akun") isi = <Akun user={user} />;
  else if (nama === "jadwal") isi = <Jadwal admin={admin} />;
  else if (nama === "pengumuman") isi = <Pengumuman admin={admin} nama={user.user_metadata?.nama || user.email} />;
  else {
    const [judul, teks] = SEGERA[nama] || ["Fitur", "Fitur tidak ditemukan."];
    isi = (
      <div className="fitur-card">
        <div className="eyebrow">Fitur</div>
        <h2>{judul}</h2>
        <p>{teks}</p>
        <div className="empty">Sedang disiapkan. Akan tersedia di versi berikutnya.</div>
      </div>
    );
  }

  return (
    <>
      <AppNav />
      <main className="fitur-page">
        <a href="/home" className="back"><Icon name="arrowL" size={18} /> Kembali</a>
        {isi}
      </main>
    </>
  );
}
