"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import AppNav from "../../components/AppNav";
import KnotLoader from "../../components/KnotLoader";
import Icon from "../../components/Icon";
import { ambilRole } from "../../lib/peran";
import HitungMundur from "../../components/HitungMundur";
import { useBahasa } from "../../lib/bahasa";

const MENU = [
  { id: "absen", ic: "check", t: "Absen", d: "Catat kehadiran hari ini" },
  { id: "jadwal", ic: "cal", t: "Jadwal", d: "Latihan dan lomba" },
  { id: "rekap", ic: "chart", t: "Rekap", d: "Kehadiran per periode" },
  { id: "pengumuman", ic: "bell", t: "Pengumuman", d: "Info untuk semua anggota" },
  { id: "izin", ic: "shield", t: "Izin", d: "Ajukan izin atau sakit" },
  { id: "kas", ic: "chart", t: "Kas", d: "Kas bulanan per anggota" },
  { id: "statistik", ic: "spark", t: "Statistik", d: "Grafik dan lencana" },
  { id: "checklist", ic: "list", t: "Checklist", d: "Barang yang dibawa" },
  { id: "peringkat", ic: "chart", t: "Peringkat", d: "Kehadiran 30 hari terakhir" },
  { id: "galeri", ic: "spark", t: "Galeri", d: "Dokumentasi kegiatan" },
  { id: "musik", ic: "spark", t: "Musik", d: "Musik berlisensi untuk kegiatan" },
  { id: "chat", ic: "bell", t: "Chat", d: "Diskusi anggota" },
  { id: "akun", ic: "user", t: "Akun", d: "Profil dan keamanan" },
];

export default function Home() {
  const router = useRouter();
  const [nama, setNama] = useState(undefined);
  const [role, setRole] = useState("anggota");
  const { tr } = useBahasa();

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (!u) return router.replace("/masuk");
      if (u.user_metadata?.must_change) return router.replace("/password-baru");
      setNama(u.user_metadata?.nama || u.email || "");
      setRole(await ambilRole(u.id));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) router.replace("/masuk");
    });
    return () => sub.subscription.unsubscribe();
  }, [router]);

  if (nama === undefined) return <KnotLoader label="Memeriksa akun…" />;
  const depan = (nama || "").split(" ")[0];

  return (
    <>
      <AppNav />
      <main className="home-page">
        <section className="home-hello">
          <div className="eyebrow">{tr("Halo")}</div>
          <h2>{depan}</h2>
          <p>{tr("Pilih fitur yang ingin kamu buka.")}</p>
          <span className="badge-peran">{tr(role === "admin" ? "Masuk sebagai Admin" : "Masuk sebagai Anggota")}</span>
          {role === "admin" ? (
            <Link href="/admin/sesi" className="card" style={{ marginTop: 14 }}>
              <div className="ic"><Icon name="settings" size={22} /></div>
              <h3>Panel sesi absen</h3>
              <p>{tr("Buat sesi dan tampilkan QR untuk anggota")}</p>
            </Link>
          ) : null}
          {role === "admin" ? (
            <Link href="/fitur/riwayat" className="card" style={{ marginTop: 14 }}>
              <div className="ic"><Icon name="list" size={22} /></div>
              <h3>Riwayat tindakan</h3>
              <p>{tr("Lihat siapa mengubah apa")}</p>
            </Link>
          ) : null}
        </section>
        <HitungMundur />
        <section className="home-section">
          <h3>{tr("Fitur")}</h3>
          <div className="grid">
            {MENU.map((m) => (
              <Link key={m.id} href={m.id === "musik" ? "/musik" : `/fitur/${m.id}`} className="card">
                <div className="ic"><Icon name={m.ic} size={22} /></div>
                <h3>{tr(m.t)}</h3>
                <p>{tr(m.d)}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
