"use client";
import { useEffect, useState } from "react";
import { KAMUS_TAMBAHAN } from "./bahasa-tambahan";
import { KAMUS_TAMBAHAN2 } from "./bahasa-tambahan2";
import { KAMUS_TAMBAHAN3 } from "./bahasa-tambahan3";
import { KAMUS_TAMBAHAN4 } from "./bahasa-tambahan4";

// Kamus terjemahan. Kuncinya teks Indonesia itu sendiri, jadi tambah bahasa cukup dengan
// menambah objek baru di KAMUS. Teks yang belum diterjemahkan tampil dalam bahasa Indonesia.
export const KAMUS = {
  id: {},
  en: {
    "Beranda": "Home", "Absen": "Attendance", "Rekap": "Summary", "Jadwal": "Schedule",
    "Pengumuman": "Announcements", "Izin": "Leave", "Kas": "Dues", "Statistik": "Statistics",
    "Checklist": "Checklist", "Peringkat": "Ranking", "Galeri": "Gallery", "Chat": "Chat",
    "Akun": "Account", "Anggota": "Members", "Kode undangan": "Invite code",
    "Panel sesi absen": "Attendance panel", "Riwayat tindakan": "Activity log",
    "Menu": "Menu", "Pengaturan": "Settings", "Profil & keamanan": "Profile & security",
    "Tema putih / hitam": "Light / dark theme", "Terang": "Light", "Gelap": "Dark", "Keluar": "Log out",
    "Halo": "Hello", "Pilih fitur yang ingin kamu buka.": "Choose the feature you want to open.",
    "Fitur": "Features", "Masuk sebagai Admin": "Signed in as Admin", "Masuk sebagai Anggota": "Signed in as Member",
    "Buat sesi dan tampilkan QR untuk anggota": "Create sessions and show QR for members",
    "Lihat siapa mengubah apa": "See who changed what",
    "Catat kehadiran hari ini": "Record today's attendance", "Latihan dan lomba": "Practice and competitions",
    "Kehadiran per periode": "Attendance by period", "Info untuk semua anggota": "Info for all members",
    "Ajukan izin atau sakit": "Request leave or sick day", "Kas bulanan per anggota": "Monthly dues per member",
    "Grafik dan lencana": "Charts and badges", "Barang yang dibawa": "Items to bring",
    "Kehadiran 30 hari terakhir": "Attendance in the last 30 days", "Dokumentasi kegiatan": "Activity photos",
    "Diskusi anggota": "Member discussion", "Profil dan keamanan": "Profile and security",
    "Kegiatan berikutnya": "Next activity",
  },
};

Object.assign(KAMUS.en, KAMUS_TAMBAHAN, KAMUS_TAMBAHAN2, KAMUS_TAMBAHAN3, KAMUS_TAMBAHAN4);

const KUNCI = "zylra-bahasa";

export function terjemahkan(teks, bahasa) {
  return KAMUS[bahasa]?.[teks] ?? teks;
}

export function useBahasa() {
  const [bahasa, setBahasa] = useState("id");
  useEffect(() => {
    const sync = () => setBahasa(localStorage.getItem(KUNCI) || "id");
    sync();
    window.addEventListener("zylra-bahasa", sync);
    return () => window.removeEventListener("zylra-bahasa", sync);
  }, []);
  useEffect(() => { document.documentElement.lang = bahasa; }, [bahasa]);
  function ganti(baru) {
    localStorage.setItem(KUNCI, baru);
    window.dispatchEvent(new Event("zylra-bahasa"));
  }
  return { bahasa, tr: (t) => terjemahkan(t, bahasa), ganti };
}
