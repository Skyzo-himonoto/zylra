"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../lib/firebase";
import KnotLoader from "../../components/KnotLoader";
import AppNav from "../../components/AppNav";
import Icon from "../../components/Icon";

const MENU = [
  { id: "absen", ic: "check", t: "Absen", d: "Catat kehadiran hari ini" },
  { id: "jadwal", ic: "cal", t: "Jadwal", d: "Latihan dan lomba" },
  { id: "rekap", ic: "chart", t: "Rekap", d: "Kehadiran per periode" },
  { id: "pengumuman", ic: "bell", t: "Pengumuman", d: "Info untuk semua anggota" },
  { id: "checklist", ic: "list", t: "Checklist", d: "Barang yang dibawa" },
  { id: "akun", ic: "user", t: "Akun", d: "Profil dan keamanan" },
];

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) router.replace("/masuk");
      else setUser(u);
    });
    return () => unsub();
  }, [router]);

  if (!user) return <KnotLoader label="Memeriksa akun…" />;

  const nama = user.displayName || user.email || "";
  const depan = nama.split(" ")[0];

  return (
    <>
      <AppNav />

      <main className="home-page">
        <section className="home-hello">
          <div className="eyebrow">Halo</div>
          <h2>{depan}</h2>
          <p>Pilih fitur yang ingin kamu buka.</p>
        </section>

        <section className="home-section">
          <h3>Fitur</h3>
          <div className="grid">
            {MENU.map((m) => (
              <a key={m.id} href={`/fitur/${m.id}`} className="card">
                <div className="ic"><Icon name={m.ic} size={22} /></div>
                <h3>{m.t}</h3>
                <p>{m.d}</p>
              </a>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
