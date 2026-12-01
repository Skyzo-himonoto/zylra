"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth } from "../../lib/firebase";
import KnotLoader from "../../components/KnotLoader";
import Logo from "../../components/Logo";
import ThemeToggle from "../../components/Theme";

function pesanError(code) {
  const m = {
    "auth/email-already-in-use": "Email ini sudah terdaftar. Coba masuk.",
    "auth/invalid-email": "Format email tidak valid.",
    "auth/weak-password": "Password minimal 6 karakter.",
    "auth/network-request-failed": "Koneksi bermasalah. Cek internet kamu.",
  };
  return m[code] || "Gagal mendaftar. Coba lagi.";
}

export default function Daftar() {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [transisi, setTransisi] = useState(false);

  async function daftar(e) {
    e.preventDefault();
    setErr("");
    if (!nama.trim()) return setErr("Isi nama kamu.");
    if (pw.length < 6) return setErr("Password minimal 6 karakter.");
    if (pw !== pw2) return setErr("Konfirmasi password tidak sama.");
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), pw);
      await updateProfile(cred.user, { displayName: nama.trim() });
      setTransisi(true);
      setTimeout(() => router.push("/home"), 1400);
    } catch (ex) {
      setErr(pesanError(ex.code));
      setBusy(false);
    }
  }

  if (transisi) return <KnotLoader label="Menyiapkan akunmu…" />;

  return (
    <main className="auth-page">
      <div style={{ position: "fixed", top: 14, right: 14 }}><ThemeToggle /></div>
      <div className="auth-card">
        <a href="/" className="auth-brand">
          <span className="brand-mark"><Logo size={24} /></span>
          <span>Zylra</span>
        </a>
        <div className="eyebrow">Akun baru</div>
        <h1 className="auth-title">Buat akunmu</h1>
        <p className="auth-sub">Cukup nama, email, dan password.</p>

        <form onSubmit={daftar} className="auth-form">
          <label className="field">
            <span>Nama</span>
            <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama lengkap" required />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Minimal 6 karakter" required />
          </label>
          <label className="field">
            <span>Ulangi password</span>
            <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Ketik ulang password" required />
          </label>

          {err ? <div className="auth-err">{err}</div> : null}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? "Memproses…" : "Daftar"}
          </button>
        </form>

        <div className="auth-foot">
          Sudah punya akun? <a href="/masuk">Masuk</a>
        </div>
      </div>
    </main>
  );
}
