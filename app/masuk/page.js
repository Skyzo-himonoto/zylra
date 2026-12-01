"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../lib/firebase";
import KnotLoader from "../../components/KnotLoader";
import Logo from "../../components/Logo";
import Icon from "../../components/Icon";
import ThemeToggle from "../../components/Theme";

function pesanError(code) {
  const m = {
    "auth/invalid-email": "Format email tidak valid.",
    "auth/invalid-credential": "Email atau password salah.",
    "auth/user-not-found": "Email atau password salah.",
    "auth/wrong-password": "Email atau password salah.",
    "auth/too-many-requests": "Terlalu banyak percobaan. Coba lagi nanti.",
    "auth/network-request-failed": "Koneksi bermasalah. Cek internet kamu.",
  };
  return m[code] || "Gagal masuk. Coba lagi.";
}

export default function Masuk() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [transisi, setTransisi] = useState(false);

  async function masuk(e) {
    e.preventDefault();
    setErr("");
    if (!email.trim() || !pw) return setErr("Isi email dan password dulu.");
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), pw);
      setTransisi(true);
      setTimeout(() => router.push("/home"), 1400);
    } catch (ex) {
      setErr(pesanError(ex.code));
      setBusy(false);
    }
  }

  if (transisi) return <KnotLoader label="Membuka dashboard…" />;

  return (
    <main className="auth-page">
      <div style={{ position: "fixed", top: 14, right: 14 }}><ThemeToggle /></div>
      <div className="auth-card">
        <a href="/" className="auth-brand">
          <span className="brand-mark"><Logo size={24} /></span>
          <span>Zylra</span>
        </a>
        <div className="eyebrow">Selamat datang kembali</div>
        <h1 className="auth-title">Masuk ke akunmu</h1>
        <p className="auth-sub">Pakai email dan password yang kamu daftarkan.</p>

        <form onSubmit={masuk} className="auth-form">
          <label className="field">
            <span>Email</span>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required />
          </label>
          <label className="field">
            <span>Password</span>
            <div className="pw-wrap">
              <input type={show ? "text" : "password"} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Masukkan password" required />
              <button type="button" className="pw-eye" onClick={() => setShow(!show)} aria-label="Tampilkan password">
                <Icon name={show ? "eyeOff" : "eye"} size={18} />
              </button>
            </div>
          </label>

          {err ? <div className="auth-err">{err}</div> : null}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? "Memproses…" : "Masuk"}
          </button>
        </form>

        <div className="auth-foot">
          Belum punya akun? <a href="/daftar">Daftar sekarang</a>
        </div>
      </div>
    </main>
  );
}
