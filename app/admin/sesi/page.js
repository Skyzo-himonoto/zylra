"use client";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../../../lib/firebase";
import KnotLoader from "../../../components/KnotLoader";
import AppNav from "../../../components/AppNav";
import AdminSesi from "../../../components/AdminSesi";
import Icon from "../../../components/Icon";

export default function Halaman() {
  const [status, setStatus] = useState("memuat");
  useEffect(() => onAuthStateChanged(auth, async (u) => {
    if (!u) return setStatus("belum");
    const s = await getDoc(doc(db, "users", u.uid));
    setStatus(s.exists() && s.data().role === "admin" ? "admin" : "bukan");
  }), []);
  if (status === "memuat") return <KnotLoader label="Memeriksa akses…" />;
  return (
    <>
      <AppNav />
      <main className="fitur-page">
        <a href="/home" className="back"><Icon name="arrowL" size={18} /> Kembali</a>
        {status === "admin" ? <AdminSesi /> : (
          <div className="fitur-card"><h2>Tidak ada akses</h2><p>Halaman ini hanya untuk admin.</p></div>
        )}
      </main>
    </>
  );
}
