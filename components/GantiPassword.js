"use client";
import { toast } from "../lib/toast";
import { useBahasa } from "../lib/bahasa";
import { useState } from "react";
import { supabase } from "../lib/supabase";

// Ganti password dari menu Akun (sudah login).
export default function GantiPassword() {
  const { tr } = useBahasa();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);

  async function simpan(e) {
    e.preventDefault(); setPesan("");
    if (pw.length < 6) return setPesan("Password minimal 6 karakter.");
    if (pw !== pw2) return setPesan("Konfirmasi password tidak sama.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setPesan("Gagal: " + error.message);
    setPw(""); setPw2(""); setPesan("Password sudah diganti."); toast("Password sudah diganti.");
  }

  return (
    <form onSubmit={simpan} className="auth-form">
      <label className="field"><span>{tr("Password baru")}</span>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder={tr("Minimal 6 karakter")} autoComplete="new-password" required />
      </label>
      <label className="field"><span>{tr("Ulangi password")}</span>
        <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Ketik ulang" autoComplete="new-password" required />
      </label>
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Ganti password"}</button>
      {pesan ? <div className="note">{pesan}</div> : null}
    </form>
  );
}
