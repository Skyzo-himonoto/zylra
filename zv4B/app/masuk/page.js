"use client";
import { useBahasa } from "../../lib/bahasa";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import KnotLoader from "../../components/KnotLoader";
import Logo from "../../components/Logo";
import Icon from "../../components/Icon";

function pesanError(msg = "") {
  if (/banned|ban/i.test(msg)) return "Akun ini dibekukan. Hubungi admin.";
  if (/invalid login|invalid credentials/i.test(msg)) return "Email atau password salah.";
  if (/email not confirmed/i.test(msg)) return "Email belum diverifikasi. Cek kotak masuk.";
  if (/rate limit|too many/i.test(msg)) return "Terlalu banyak percobaan. Coba lagi nanti.";
  if (/fetch|network/i.test(msg)) return "Koneksi bermasalah. Cek internet kamu.";
  return "Gagal masuk. Coba lagi.";
}

export default function Masuk() {
  const { tr } = useBahasa();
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
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
    if (error) { setErr(pesanError(error.message)); setBusy(false); return; }
    const { data: u } = await supabase.auth.getUser();
    const tujuan = u.user?.user_metadata?.must_change ? "/password-baru" : "/home";
    setTransisi(true);
    setTimeout(() => router.push(tujuan), 1400);
  }

  if (transisi) return <KnotLoader label="Membuka dashboard…" />;

  return (
    <main className="auth-page">
      <div className="auth-card">
        <a href="/" className="auth-brand">
          <span className="brand-mark"><Logo size={24} /></span>
          <span>Zylra</span>
        </a>
        <div className="eyebrow">{tr("Selamat datang kembali")}</div>
        <h1 className="auth-title">{tr("Masuk ke akunmu")}</h1>
        <p className="auth-sub">{tr("Pakai email dan password yang kamu daftarkan.")}</p>

        <form onSubmit={masuk} className="auth-form">
          <label className="field">
            <span>{tr("Email")}</span>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required />
          </label>
          <label className="field">
            <span>{tr("Password")}</span>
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

        <div style={{ textAlign: "right", marginTop: 8 }}><a href="/reset">{tr("Lupa password?")}</a></div>

        <div className="auth-foot">
          Belum punya akun? <a href="/daftar">{tr("Daftar sekarang")}</a>
        </div>
      </div>
    </main>
  );
}
