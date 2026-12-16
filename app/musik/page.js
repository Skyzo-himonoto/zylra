"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import BerandaMusik from "../../components/BerandaMusik";
import Toast from "../../components/Toast";
import Icon from "../../components/Icon";

// Halaman Musik full (route /musik). Tanpa header Zylra yang besar.
// MusikProvider ada di layout, jadi musik tetap jalan saat pindah tab / halaman.
const TAB = [
  { k: "beranda", t: "Beranda" },
  { k: "pustaka", t: "Pustaka" },
  { k: "kamu", t: "Kamu" },
];

export default function Musik() {
  const [tab, setTab] = useState("beranda");
  const [pasang, setPasang] = useState(null);
  const [navSembunyi, setNavSembunyi] = useState(false);

  // Scroll ke atas: pil navigasi + FAB ngumpet. Scroll ke bawah: muncul lagi. Threshold 40px, delay 50ms.
  useEffect(() => {
    let lastY = window.scrollY;
    let akumulasi = 0;
    let timer = null;
    function saatScroll() {
      const y = window.scrollY;
      const d = y - lastY;
      lastY = y;
      if (Math.abs(d) < 1) return;
      akumulasi = Math.sign(d) === Math.sign(akumulasi) ? akumulasi + d : d;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (y < 40) setNavSembunyi(false);
        else if (akumulasi <= -40) setNavSembunyi(true);
        else if (akumulasi >= 40) setNavSembunyi(false);
        akumulasi = 0;
      }, 50);
    }
    window.addEventListener("scroll", saatScroll, { passive: true });
    return () => { window.removeEventListener("scroll", saatScroll); clearTimeout(timer); };
  }, []);

  useEffect(() => {
    document.body.dataset.navHidden = navSembunyi ? "1" : "0";
    return () => { delete document.body.dataset.navHidden; };
  }, [navSembunyi]);

  useEffect(() => {
    document.body.dataset.musik = "1";
    const saatBisaPasang = (e) => { e.preventDefault(); setPasang(e); };
    const saatTerpasang = () => setPasang(null);
    window.addEventListener("beforeinstallprompt", saatBisaPasang);
    window.addEventListener("appinstalled", saatTerpasang);
    return () => {
      delete document.body.dataset.musik;
      window.removeEventListener("beforeinstallprompt", saatBisaPasang);
      window.removeEventListener("appinstalled", saatTerpasang);
    };
  }, []);

  function fokusCari() {
    tab !== "beranda" && setTab("beranda");
    const input = document.querySelector(".mus-search input");
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => input && input.focus(), 250);
  }

  async function pasangApp() {
    if (!pasang) return;
    pasang.prompt();
    await pasang.userChoice;
    setPasang(null);
  }

  return (
    <div className="mus-shell">
      <header className="mus-topbar">
        <Link href="/home" className="mus-top-btn" aria-label="Kembali ke Beranda">
          <Icon name="arrowL" size={20} />
        </Link>
        <div className="mus-top-judul">
          <b>Zylra Music</b>
          <span>putar lagu</span>
        </div>
        <div className="mus-top-kanan">
          <button className="mus-top-btn" onClick={fokusCari} aria-label="Cari">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          </button>
          <Link href="/fitur/akun" className="mus-top-btn" aria-label="Profil">
            <Icon name="user" size={20} />
          </Link>
          {pasang ? (
            <button className="mus-top-btn" onClick={pasangApp} aria-label="Pasang aplikasi">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
            </button>
          ) : null}
        </div>
      </header>

      <main className="mus-konten">
        {tab === "beranda" ? (
          <BerandaMusik />
        ) : (
          <div className="fitur-card">
            <div className="eyebrow">{TAB.find((x) => x.k === tab)?.t}</div>
            <h2>Segera hadir</h2>
            <p>Bagian ini dikerjakan di langkah berikutnya.</p>
          </div>
        )}
      </main>

      <nav className={"mus-bottom" + (navSembunyi ? " mus-bottom-sembunyi" : "")} aria-label="Navigasi musik">
        {TAB.map((x) => (
          {x.k === "beranda" ? (
            <Link key={x.k} href="/home" className="mus-bnav">
              <span className="mus-bnav-pill"><BnavIkon k={x.k} /></span>
              <span className="mus-bnav-teks">{x.t}</span>
            </Link>
          ) : (
            <button key={x.k} className={"mus-bnav" + (tab === x.k ? " aktif" : "")} onClick={() => setTab(x.k)}>
              <span className="mus-bnav-pill"><BnavIkon k={x.k} /></span>
              <span className="mus-bnav-teks">{x.t}</span>
            </button>
          )}
        ))}
      </nav>
      <Toast />
    </div>
  );
}

function BnavIkon({ k }) {
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
  if (k === "beranda") return <svg {...p}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>;
  if (k === "pustaka") return <svg {...p}><path d="M5 4h4v16H5zM11 4h4v16h-4zM17 6l3 1-4 13-3-1z" /></svg>;
  if (k === "kamu") return <svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>;
  return <svg {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;
}
