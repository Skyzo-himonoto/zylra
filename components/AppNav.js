"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { ambilRole } from "../lib/peran";
import Icon from "./Icon";
import Logo from "./Logo";
import ThemeToggle, { useTheme } from "./Theme";

// Menu khusus admin (hanya tampil untuk admin)
const MENU_ADMIN = [
  { href: "/fitur/anggota", ic: "user", t: "Anggota" },
  { href: "/fitur/kode", ic: "lock", t: "Kode undangan" },
  { href: "/admin/sesi", ic: "settings", t: "Panel sesi absen" },
  { href: "/fitur/riwayat", ic: "list", t: "Riwayat tindakan" },
];

const MENU = [
  { href: "/home", ic: "home", t: "Beranda" },
  { href: "/fitur/absen", ic: "check", t: "Absen" },
  { href: "/fitur/rekap", ic: "chart", t: "Rekap" },
  { href: "/fitur/jadwal", ic: "cal", t: "Jadwal" },
  { href: "/fitur/pengumuman", ic: "bell", t: "Pengumuman" },
  { href: "/fitur/izin", ic: "shield", t: "Izin" },
  { href: "/fitur/kas", ic: "chart", t: "Kas" },
  { href: "/fitur/statistik", ic: "spark", t: "Statistik" },
  { href: "/fitur/checklist", ic: "list", t: "Checklist" },
  { href: "/fitur/peringkat", ic: "chart", t: "Peringkat" },
  { href: "/fitur/galeri", ic: "spark", t: "Galeri" },
  { href: "/fitur/chat", ic: "bell", t: "Chat" },
  { href: "/fitur/akun", ic: "user", t: "Akun" },
];

// Bar atas dengan tombol menu (hamburger) dan laci samping.
export default function AppNav() {
  const [buka, setBuka] = useState(false);
  const [admin, setAdmin] = useState(false);
  const { tema, ganti } = useTheme();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => { setBuka(false); }, [pathname]);
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (u) setAdmin((await ambilRole(u.id)) === "admin");
    });
  }, []);
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && setBuka(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  async function keluar() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  return (
    <>
      <nav className="nav">
        <div className="nav-left">
          <button className="icon-btn" onClick={() => setBuka(true)} aria-label="Buka menu">
            <Icon name="menu" size={20} />
          </button>
          <a href="/home" className="brand">
            <span className="brand-mark"><Logo size={22} /></span>
            Zylra
          </a>
        </div>
        <ThemeToggle />
      </nav>

      <div className={`drawer-bg ${buka ? "on" : ""}`} onClick={() => setBuka(false)} />
      <aside className={`drawer ${buka ? "on" : ""}`} aria-hidden={!buka}>
        <div className="drawer-head">
          <div className="brand">
            <span className="brand-mark"><Logo size={22} /></span>
            <span>Zylra</span>
          </div>
          <button className="icon-btn" onClick={() => setBuka(false)} aria-label="Tutup menu">
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="drawer-sec">Menu</div>
        <ul className="drawer-list">
          {(admin ? [...MENU, ...MENU_ADMIN.map((m) => ({ ...m, admin: true }))] : MENU).map((m) => (
            <li key={m.href}>
              <a href={m.href} className={`drawer-item ${pathname === m.href ? "on" : ""}`}>
                <Icon name={m.ic} size={20} />
                <span>{m.t}</span>
              </a>
            </li>
          ))}
        </ul>

        <div className="drawer-sec">Pengaturan</div>
        <ul className="drawer-list">
          <li>
            <a href="/fitur/akun" className="drawer-item">
              <Icon name="settings" size={20} />
              <span>Profil & keamanan</span>
            </a>
          </li>
          <li>
            <button type="button" className="drawer-item drawer-tema" onClick={ganti}>
              <Icon name="moon" size={20} />
              <span>Tema putih / hitam</span>
              <span className="drawer-note">{tema === "terang" ? "Gelap" : "Terang"}</span>
            </button>
          </li>
        </ul>

        <button className="btn btn-ghost drawer-logout" onClick={keluar}>
          <Icon name="logout" size={18} /> Keluar
        </button>
      </aside>
    </>
  );
}
