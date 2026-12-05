"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import KnotLoader from "../../components/KnotLoader";
import Logo from "../../components/Logo";

function pesanError(msg = "") {
  if (/kode undangan/i.test(msg)) return "Kode undangan tidak valid. Minta kode terbaru ke admin.";
  if (/already registered|already been registered/i.test(msg)) return "Email ini sudah terdaftar. Coba masuk.";
  if (/password/i.test(msg) && /6/.test(msg)) return "Password minimal 6 karakter.";
  if (/invalid.*email/i.test(msg)) return "Format email tidak valid.";
  if (/rate limit|too many/i.test(msg)) return "Terlalu banyak percobaan. Coba lagi nanti.";
  return "Gagal mendaftar. Coba lagi.";
}

export default function Daftar() {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [kode, setKode] = useState("");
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
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: pw,
      options: { data: { nama: nama.trim(), kode: kode.trim().toUpperCase() } },
    });
    if (error) { setErr(pesanError(error.message)); setBusy(false); return; }
    if (!data.session) { setErr("Akun dibuat. Cek email untuk verifikasi, lalu masuk."); setBusy(false); return; }
    setTransisi(true);
    setTimeout(() => router.push("/home"), 1400);
  }

  if (transisi) return <KnotLoader label="Menyiapkan akunmu…" />;

  return (
    <main className="auth-page">
      <div className="auth-card">
        <a href="/" className="auth-brand">
          <span className="brand-mark"><Logo size={24} /></span>
          <span>Zylra</span>
        </a>
        <div className="eyebrow">Akun baru</div>
        <h1 className="auth-title">Buat akunmu</h1>
        <p className="auth-sub">Cukup nama, email, dan password.</p>

        <form onSubmit={daftar} className="auth-form">
          <label className="field"><span>Kode undangan</span><input value={kode} onChange={(e) => setKode(e.target.value)} placeholder="Dari admin" required /></label>
          <label className="field"><span>Nama</span><input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama lengkap" required /></label>
          <label className="field"><span>Email</span><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required /></label>
          <label className="field"><span>Password</span><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Minimal 6 karakter" required /></label>
          <label className="field"><span>Ulangi password</span><input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Ketik ulang password" required /></label>

          {err ? <div className="auth-err">{err}</div> : null}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? "Memproses…" : "Daftar"}
          </button>
        </form>

        <div className="auth-foot" style={{ marginTop: 10 }}><a href="/privasi">Kebijakan privasi</a> · <a href="/aturan">Aturan chat</a></div>
        <div className="auth-foot">
          Sudah punya akun? <a href="/masuk">Masuk</a>
        </div>
      </div>
    </main>
  );
}
