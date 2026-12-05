"use client";
import { useBahasa } from "../../../lib/bahasa";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

// Halaman yang dibuka dari tautan email reset: pengguna membuat password baru.
export default function Ubah() {
  const { tr } = useBahasa();
  const router = useRouter();
  const [siap, setSiap] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) setSiap(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((ev, session) => {
      if (ev === "PASSWORD_RECOVERY" || session) setSiap(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function simpan(e) {
    e.preventDefault(); setPesan("");
    if (pw.length < 6) return setPesan("Password minimal 6 karakter.");
    if (pw !== pw2) return setPesan("Konfirmasi password tidak sama.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setPesan("Gagal menyimpan: " + error.message);
    setPesan("Password sudah diganti. Mengarahkan ke Beranda…");
    setTimeout(() => router.replace("/home"), 1200);
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="eyebrow">{tr("Password baru")}</div>
        <h1 className="auth-title">{tr("Buat password baru")}</h1>
        {!siap ? (
          <div className="note">Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru dari halaman lupa password.</div>
        ) : (
          <form onSubmit={simpan} className="auth-form">
            <label className="field"><span>{tr("Password baru")}</span>
              <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder={tr("Minimal 6 karakter")} required />
            </label>
            <label className="field"><span>{tr("Ulangi password")}</span>
              <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Ketik ulang" required />
            </label>
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Simpan password"}</button>
          </form>
        )}
        {pesan ? <div className="note">{pesan}</div> : null}
      </div>
    </main>
  );
}
