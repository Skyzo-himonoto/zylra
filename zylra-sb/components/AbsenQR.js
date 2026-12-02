"use client";
import { useEffect, useRef, useState } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { tanggalWIB } from "../lib/waktu";
import Icon from "./Icon";

// Siswa: scan QR sesi (kamera) atau tempel kode, lalu lokasi dikirim ke server untuk dicatat.
export default function AbsenQR() {
  const [sesi, setSesi] = useState([]);
  const [pilih, setPilih] = useState("");
  const [kode, setKode] = useState("");
  const [kamera, setKamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hasil, setHasil] = useState(null);
  const [pesan, setPesan] = useState("");
  const video = useRef(null);
  const stream = useRef(null);
  const bisaScan = typeof window !== "undefined" && "BarcodeDetector" in window;

  useEffect(() => {
    getDocs(query(collection(db, "sesi"), where("tanggal", "==", tanggalWIB())))
      .then((s) => { const d = s.docs.map((x) => ({ id: x.id, ...x.data() })); setSesi(d); if (d[0]) setPilih(d[0].id); })
      .catch(() => setPesan("Gagal memuat sesi."));
    return () => berhenti();
  }, []);

  function berhenti() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }

  async function mulaiKamera() {
    setPesan(""); setKamera(true);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      video.current.srcObject = stream.current;
      await video.current.play();
      const det = new window.BarcodeDetector({ formats: ["qr_code"] });
      const loop = async () => {
        if (!stream.current) return;
        try {
          const cod = await det.detect(video.current);
          if (cod.length) { const v = cod[0].rawValue; berhenti(); setKamera(false); setKode(v); kirim(v); return; }
        } catch {}
        requestAnimationFrame(loop);
      };
      loop();
    } catch { setKamera(false); setPesan("Kamera tidak bisa dibuka. Tempel kode QR di bawah."); }
  }

  function lokasi() {
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error("Browser tidak mendukung lokasi."));
      navigator.geolocation.getCurrentPosition(
        (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => rej(new Error("Izinkan akses lokasi untuk absen.")),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  }

  async function kirim(qrValue) {
    const nilai = (qrValue ?? kode).trim();
    if (!pilih) return setPesan("Pilih sesi dulu.");
    if (!nilai) return setPesan("Scan atau tempel kode QR dulu.");
    setBusy(true); setPesan(""); setHasil(null);
    try {
      const pos = await lokasi();
      const tok = await auth.currentUser.getIdToken();
      const r = await fetch("/api/absen", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok },
        body: JSON.stringify({ sesi: pilih, qr: nilai, lat: pos.lat, lng: pos.lng }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || "Gagal mencatat absen.");
      setHasil(j);
    } catch (e) { setPesan(e.message); }
    setBusy(false);
  }

  if (hasil) {
    return (
      <div className="fitur-card">
        <div className="eyebrow">Absen tercatat</div>
        <h2>{hasil.status === "Telat" ? "Kamu terlambat" : "Kamu hadir"}</h2>
        <div className="stat-row">
          <div><span>Jam</span><b>{hasil.jam}</b></div>
          <div><span>Status</span><b className={hasil.status === "Telat" ? "tag-telat" : "tag-hadir"}>{hasil.status}</b></div>
        </div>
      </div>
    );
  }

  return (
    <div className="fitur-card">
      <div className="eyebrow">Hari ini</div>
      <h2>Absen</h2>
      {sesi.length === 0 ? (
        <div className="empty">Belum ada sesi absen hari ini.</div>
      ) : (
        <>
          <label className="field" style={{ marginTop: 12 }}>
            <span>Sesi</span>
            <select value={pilih} onChange={(e) => setPilih(e.target.value)}>
              {sesi.map((s) => <option key={s.id} value={s.id}>{s.nama} · {s.jam_buka}–{s.jam_tutup}</option>)}
            </select>
          </label>

          {kamera ? (
            <div className="scan-box"><video ref={video} muted playsInline /><div className="scan-frame" /></div>
          ) : null}

          <div className="row2" style={{ marginTop: 14 }}>
            <button className="btn btn-primary" onClick={mulaiKamera} disabled={busy || !bisaScan || kamera}>
              <Icon name="check" size={18} /> Scan QR
            </button>
            <button className="btn btn-ghost" onClick={() => kirim()} disabled={busy}>{busy ? "Mengirim…" : "Kirim kode"}</button>
          </div>

          <label className="field" style={{ marginTop: 14 }}>
            <span>Kode QR (tempel jika kamera tidak bisa)</span>
            <input value={kode} onChange={(e) => setKode(e.target.value)} placeholder="sesi|jendela|token" />
          </label>
          {!bisaScan ? <div className="note">Scan kamera hanya tersedia di Chrome Android. Tempel kode dari layar admin.</div> : null}
        </>
      )}
      {pesan ? <div className="auth-err" style={{ marginTop: 12 }}>{pesan}</div> : null}
    </div>
  );
}
