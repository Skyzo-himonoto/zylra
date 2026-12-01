"use client";
import { use } from "react";
import ThemeToggle from "../../../components/Theme";
import Icon from "../../../components/Icon";
import Logo from "../../../components/Logo";

const JUDUL = {
  absen: ["Absen", "Catat kehadiran dengan QR atau manual. Bagian ini akan dihubungkan ke data asli."],
  jadwal: ["Jadwal", "Latihan dan lomba dengan hitung mundur."],
  rekap: ["Rekap", "Kehadiran per hari, bulan, dan per anggota."],
  pengumuman: ["Pengumuman", "Kirim info ke semua anggota."],
  checklist: ["Checklist", "Barang yang harus dibawa, bisa dicentang."],
  akun: ["Akun", "Profil dan pengaturan keamanan."],
};

export default function Fitur({ params }) {
  const { nama } = use(params);
  const [judul, isi] = JUDUL[nama] || ["Fitur", "Fitur tidak ditemukan."];
  return (
    <>
      <nav className="nav">
        <a href="/home" className="brand">
          <span className="brand-mark"><Logo size={24} /></span>
          Zylra
        </a>
        <div className="nav-actions"><ThemeToggle /></div>
      </nav>
      <main className="fitur-page">
        <a href="/home" className="back"><Icon name="arrowL" size={18} /> Kembali</a>
        <div className="fitur-card">
          <div className="eyebrow">Fitur</div>
          <h2>{judul}</h2>
          <p>{isi}</p>
          <div className="empty">Belum ada data. Fitur ini sedang disiapkan.</div>
        </div>
      </main>
    </>
  );
}
