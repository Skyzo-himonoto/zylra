"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import KnotLoader from "../../../components/KnotLoader";
import AppNav from "../../../components/AppNav";
import AdminSesi from "../../../components/AdminSesi";
import Icon from "../../../components/Icon";

export default function Halaman() {
  const [status, setStatus] = useState("memuat");
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (!u) return setStatus("belum");
      const { data: p } = await supabase.from("profiles").select("role").eq("id", u.id).maybeSingle();
      setStatus(p?.role === "admin" ? "admin" : "bukan");
    });
  }, []);
  if (status === "memuat") return <KnotLoader label="Memeriksa akses…" />;
  return (
    <>
      <AppNav />
      <main className="fitur-page">
        <Link href="/home" className="back"><Icon name="arrowL" size={18} /> Kembali</Link>
        {status === "admin" ? <AdminSesi /> : (
          <div className="fitur-card"><h2>Tidak ada akses</h2><p>Halaman ini hanya untuk admin.</p></div>
        )}
      </main>
    </>
  );
}
