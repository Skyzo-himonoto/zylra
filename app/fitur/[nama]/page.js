"use client";
import { useEffect, useState } from "react";
import Jadwal from "../../../components/Jadwal";
import Pengumuman from "../../../components/Pengumuman";
import AbsenQR from "../../../components/AbsenQR";
import { ambilRole, pastikanProfil } from "../../../lib/peran";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, updateProfile } from "firebase/auth";
import { doc, getDoc, setDoc, collection, query, where, getDocs, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../../../lib/firebase";
import AppNav from "../../../components/AppNav";
import KnotLoader from "../../../components/KnotLoader";
import Icon from "../../../components/Icon";
import { tanggalWIB, jamWIB, statusDari } from "../../../lib/waktu";

// Hook: ambil pengguna yang sedang login, atau arahkan ke halaman masuk.
function useUser() {
  const router = useRouter();
  const [user, setUser] = useState(undefined);
  const [role, setRole] = useState("anggota");
  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      if (!u) return router.replace("/masuk");
      try { setRole(await pastikanProfil(u)); } catch { setRole("anggota"); }
      setUser(u);
    });
  }, [router]);
  return { user, role };
}

function Absen({ user }) {
  const [hari, setHari] = useState(null); // data absen hari ini
  const [busy, setBusy] = useState(false);
  const [pesan, setPesan] = useState("");
  const tgl = tanggalWIB();
  const idHari = `${user.uid}_${tgl}`;

  useEffect(() => {
    getDoc(doc(db, "absen", idHari)).then((s) => setHari(s.exists() ? s.data() : null)).catch(() => setHari(null));
  }, [idHari]);

  async function absen() {
    setBusy(true); setPesan("");
    const jam = jamWIB();
    try {
      await setDoc(doc(db, "absen", idHari), { uid: user.uid, nama: user.displayName || user.email, tanggal: tgl, jam, status: statusDari(jam), created_at: serverTimestamp() });
      setHari({ tanggal: tgl, jam, status: statusDari(jam) });
      setPesan("Absen tercatat.");
    } catch (e) {
      setPesan("Gagal mencatat absen. Coba lagi.");
    }
    setBusy(false);
  }

  return (
    <div className="fitur-card">
      <div className="eyebrow">Hari ini · {tgl}</div>
      <h2>Absen</h2>
      {hari ? (
        <>
          <p>Kamu sudah absen hari ini.</p>
          <div className="stat-row">
            <div><span>Jam</span><b>{hari.jam}</b></div>
            <div><span>Status</span><b className={hari.status === "Telat" ? "tag-telat" : "tag-hadir"}>{hari.status}</b></div>
          </div>
        </>
      ) : (
        <>
          <p>Tekan tombol untuk mencatat kehadiran kamu sekarang.</p>
          <button className="btn btn-primary btn-block big-btn" onClick={absen} disabled={busy}>
            <Icon name="check" size={20} /> {busy ? "Mencatat…" : "Absen sekarang"}
          </button>
        </>
      )}
      {pesan ? <div className="note">{pesan}</div> : null}
    </div>
  );
}

function Rekap({ user }) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    getDocs(query(collection(db, "absen"), where("uid", "==", user.uid)))
      .then((s) => setRows(s.docs.map((d) => d.data()).sort((a, b) => (b.tanggal || "").localeCompare(a.tanggal || "")).slice(0, 60)))
      .catch(() => setRows([]));
  }, [user.uid]);

  if (rows === null) return <KnotLoader label="Memuat rekap…" full={false} />;
  const hadir = rows.filter((r) => r.status === "Hadir").length;
  const telat = rows.filter((r) => r.status === "Telat").length;

  return (
    <div className="fitur-card">
      <div className="eyebrow">Kehadiran kamu</div>
      <h2>Rekap</h2>
      <div className="stat-row">
        <div><span>Hadir</span><b className="tag-hadir">{hadir}</b></div>
        <div><span>Telat</span><b className="tag-telat">{telat}</b></div>
        <div><span>Total</span><b>{rows.length}</b></div>
      </div>
      {rows.length === 0 ? (
        <div className="empty">Belum ada catatan absen.</div>
      ) : (
        <ul className="list">
          {rows.map((r) => (
            <li key={r.tanggal}>
              <span>{r.tanggal}</span>
              <span>{r.jam}</span>
              <b className={r.status === "Telat" ? "tag-telat" : "tag-hadir"}>{r.status}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Akun({ user }) {
  const [nama, setNama] = useState(user.displayName || "");
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);
  async function simpan(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    try { await updateProfile(user, { displayName: nama.trim() }); setPesan("Nama disimpan."); }
    catch { setPesan("Gagal menyimpan."); }
    setBusy(false);
  }
  return (
    <div className="fitur-card">
      <div className="eyebrow">Profil</div>
      <h2>Akun</h2>
      <p>{user.email}</p>
      <form onSubmit={simpan} className="auth-form" style={{ marginTop: 18 }}>
        <label className="field"><span>Nama</span>
          <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama lengkap" required />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
      </form>
      {pesan ? <div className="note">{pesan}</div> : null}
    </div>
  );
}

const SEGERA = {
  checklist: ["Checklist", "Barang yang harus dibawa, bisa dicentang."],
};

export default function Fitur({ params }) {
  // Next 14: params adalah objek biasa (bukan promise), jadi tidak pakai use().
  const nama = params.nama;
  const { user, role } = useUser();
  if (user === undefined) return <KnotLoader label="Memeriksa akun…" />;
  const admin = role === "admin";

  let isi;
  if (nama === "absen") isi = <AbsenQR />;
  else if (nama === "rekap") isi = <Rekap user={user} />;
  else if (nama === "akun") isi = <Akun user={user} />;
  else if (nama === "jadwal") isi = <Jadwal admin={admin} />;
  else if (nama === "pengumuman") isi = <Pengumuman admin={admin} nama={user.displayName || user.email} />;
  else {
    const [judul, teks] = SEGERA[nama] || ["Fitur", "Fitur tidak ditemukan."];
    isi = (
      <div className="fitur-card">
        <div className="eyebrow">Fitur</div>
        <h2>{judul}</h2>
        <p>{teks}</p>
        <div className="empty">Sedang disiapkan. Akan tersedia di versi berikutnya.</div>
      </div>
    );
  }

  return (
    <>
      <AppNav />
      <main className="fitur-page">
        <a href="/home" className="back"><Icon name="arrowL" size={18} /> Kembali</a>
        {isi}
      </main>
    </>
  );
}
