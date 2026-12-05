"use client";
import { toast } from "../lib/toast";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function base64KeAray(b64) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

// Tombol aktifkan notifikasi push di perangkat ini.
export default function Notifikasi() {
  const { tr } = useBahasa();
  const [status, setStatus] = useState("cek");
  const [busy, setBusy] = useState(false);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      return setStatus("tidak-didukung");
    }
    if (Notification.permission === "denied") return setStatus("ditolak");
    navigator.serviceWorker.getRegistration("/sw.js").then(async (reg) => {
      const sub = reg && (await reg.pushManager.getSubscription());
      setStatus(sub ? "aktif" : "mati");
    });
  }, []);

  async function aktifkan() {
    setBusy(true); setPesan("");
    try {
      const izin = await Notification.requestPermission();
      if (izin !== "granted") { setStatus("ditolak"); return; }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64KeAray(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY),
      });
      const { data: s } = await supabase.auth.getSession();
      const r = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.session.access_token },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      setStatus("aktif");
      setPesan("Notifikasi aktif di perangkat ini."); toast("Notifikasi aktif di perangkat ini.");
    } catch (e) {
      setPesan("Gagal mengaktifkan: " + (e.message || "coba lagi"));
    }
    setBusy(false);
  }

  if (status === "cek") return null;
  if (status === "tidak-didukung") return <div className="note">Browser ini belum mendukung notifikasi push.</div>;
  if (status === "ditolak") return <div className="note">Notifikasi diblokir. Izinkan lewat pengaturan browser.</div>;
  if (status === "aktif") return <div className="note">{tr("Notifikasi push sudah aktif di perangkat ini.")}</div>;
  return (
    <div>
      <button className="btn btn-primary btn-block" onClick={aktifkan} disabled={busy}>
        {busy ? "Mengaktifkan…" : "Aktifkan notifikasi"}
      </button>
      {pesan ? <div className="note">{pesan}</div> : null}
    </div>
  );
}
