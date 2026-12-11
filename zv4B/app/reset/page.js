"use client";
import { useBahasa } from "../../lib/bahasa";
import { useState } from "react";
import { supabase } from "../../lib/supabase";

// Lupa password: kirim tautan reset ke email.
export default function Reset() {
  const { tr } = useBahasa();
  const [email, setEmail] = useState("");
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function kirim(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + "/reset/ubah",
    });
    setBusy(false);
    setPesan(error ? "Gagal mengirim: " + error.message : "Jika email terdaftar, tautan reset sudah dikirim. Cek kotak masuk atau spam.");
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="eyebrow">{tr("Bantuan akun")}</div>
        <h1 className="auth-title">{tr("Lupa password")}</h1>
        <p className="auth-sub">{tr("Masukkan email akunmu. Kami kirim tautan untuk membuat password baru.")}</p>
        <form onSubmit={kirim} className="auth-form">
          <label className="field"><span>{tr("Email")}</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required />
          </label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Mengirim…" : "Kirim tautan"}</button>
        </form>
        {pesan ? <div className="note">{pesan}</div> : null}
        <div className="auth-foot"><a href="/masuk">{tr("Kembali ke masuk")}</a></div>
      </div>
    </main>
  );
}
