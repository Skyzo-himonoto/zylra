"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { ambilRole } from "../lib/peran";
import { boleh } from "../lib/hak";
import { useBahasa } from "../lib/bahasa";
import BahasaToggle from "./BahasaToggle";
import Toast from "./Toast";
import Icon from "./Icon";
import Logo from "./Logo";
import ThemeToggle, { useTheme } from "./Theme";

// Menu khusus admin (hanya tampil untuk admin)
const MENU_ADMIN = [
  { href: "/fitur/anggota", ic: "user", t: "Anggota", fitur: "anggota" },
  { href: "/fitur/kode", ic: "lock", t: "Kode undangan", fitur: "kode" },
  { href: "/admin/sesi", ic: "settings", t: "Panel sesi absen", fitur: "sesi" },
  { href: "/fitur/riwayat", ic: "list", t: "Riwayat tindakan", fitur: "riwayat" },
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
  { href: "/fitur/musik", ic: "spark", t: "Musik" },
  { href: "/fitur/chat", ic: "bell", t: "Chat", wip: true },
  { href: "/fitur/akun", ic: "user", t: "Akun" },
];

// Bar atas dengan tombol menu (hamburger) dan laci samping.
export default function AppNav() {
  const [buka, setBuka] = useState(false);
  const [role, setRole] = useState("anggota");
  const [baru, setBaru] = useState(0);
  const { tema, ganti } = useTheme();
  const { tr } = useBahasa();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => { setBuka(false); }, [pathname]);
  useEffect(() => {
    async function hitungBaru() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      const sejak = localStorage.getItem("zylra-terakhir-pengumuman") || "1970-01-01T00:00:00Z";
      const { count } = await supabase.from("pengumuman").select("id", { count: "exact", head: true }).gt("created_at", sejak);
      setBaru(count || 0);
    }
    hitungBaru();
    const ulang = () => hitungBaru();
    window.addEventListener("storage", ulang);
    return () => window.removeEventListener("storage", ulang);
  }, [pathname]);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (u) setRole(await ambilRole(u.id));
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
      <Toast />
      <nav className="nav">
        <div className="nav-left">
          <button className="icon-btn" onClick={() => setBuka(true)} aria-label="Buka menu" style={{ position: "relative" }}>
            <Icon name="menu" size={20} />
            {baru > 0 ? <span className="badge-baru">{baru > 9 ? "9+" : baru}</span> : null}
          </button>
          <Link href="/home" className="brand">
            <span className="brand-mark"><Logo size={22} /></span>
            Zylra
          </Link>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <BahasaToggle />
          <ThemeToggle />
        </div>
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

        <div className="drawer-sec">{tr("Menu")}</div>
        <ul className="drawer-list">
          {[...MENU, ...MENU_ADMIN.filter((m) => boleh(role, m.fitur))].map((m) => (
            <li key={m.href}>
              <Link href={m.href} className={`drawer-item ${pathname === m.href ? "on" : ""}`}>
                <Icon name={m.ic} size={20} />
                <span>{tr(m.t)}</span>
                {m.wip ? <small className="tag-wip">{tr("Dalam pengembangan")}</small> : null}
              </Link>
            </li>
          ))}
        </ul>

        <div className="drawer-sec">{tr("Pengaturan")}</div>
        <ul className="drawer-list">
          <li>
            <Link href="/fitur/akun" className="drawer-item">
              <Icon name="settings" size={20} />
              <span>{tr("Profil & keamanan")}</span>
            </Link>
          </li>
          <li>
            <button type="button" className="drawer-item drawer-tema" onClick={ganti}>
              <Icon name="moon" size={20} />
              <span>{tr("Tema putih / hitam")}</span>
              <span className="drawer-note">{tr(tema === "terang" ? "Terang" : "Gelap")}</span>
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
