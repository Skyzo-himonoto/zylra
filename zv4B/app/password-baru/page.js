"use client";
import { useBahasa } from "../../lib/bahasa";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

// Dipakai saat login pertama atau setelah reset oleh admin: wajib membuat password sendiri.
export default function PasswordBaru() {
  const { tr } = useBahasa();
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function simpan(e) {
    e.preventDefault(); setPesan("");
    if (pw.length < 6) return setPesan("Password minimal 6 karakter.");
    if (pw !== pw2) return setPesan("Konfirmasi password tidak sama.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw, data: { must_change: false } });
    setBusy(false);
    if (error) return setPesan("Gagal menyimpan: " + error.message);
    router.replace("/home");
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="eyebrow">{tr("Langkah wajib")}</div>
        <h1 className="auth-title">{tr("Buat password baru")}</h1>
        <p className="auth-sub">{tr("Password dari admin hanya sementara. Buat password sendiri untuk melanjutkan.")}</p>
        <form onSubmit={simpan} className="auth-form">
          <label className="field"><span>{tr("Password baru")}</span>
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder={tr("Minimal 6 karakter")} autoComplete="new-password" required />
          </label>
          <label className="field"><span>{tr("Ulangi password")}</span>
            <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Ketik ulang" autoComplete="new-password" required />
          </label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Simpan dan lanjut"}</button>
        </form>
        {pesan ? <div className="note">{pesan}</div> : null}
      </div>
    </main>
  );
}
