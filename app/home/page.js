"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../../lib/firebase";
import KnotLoader from "../../components/KnotLoader";
import Logo from "../../components/Logo";

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState(undefined); // undefined = sedang memeriksa

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) router.replace("/masuk");
      else setUser(u);
    });
    return () => unsub();
  }, [router]);

  if (!user) return <KnotLoader label="Memeriksa akun…" />;

  return (
    <main className="home-page">
      <header className="home-top">
        <div className="brand">
          <span className="brand-mark"><Logo size={26} /></span>
          <span>Zylra</span>
        </div>
        <button className="btn btn-ghost" onClick={async () => { await signOut(auth); router.replace("/"); }}>Keluar</button>
      </header>
      <section className="home-hello">
        <div className="eyebrow">Halo</div>
        <h2>{user.displayName || user.email}</h2>
        <p className="auth-sub">Dashboard akan diisi di tahap berikutnya.</p>
      </section>
    </main>
  );
}
