"use client";
import { useEffect, useState } from "react";
import { collection, query, where, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import QRCode from "qrcode";
import { auth, db } from "../lib/firebase";
import { tanggalWIB } from "../lib/waktu";
import Icon from "./Icon";

// Admin: membuat sesi absen dan menampilkan QR yang berganti otomatis.
export default function AdminSesi() {
  const [daftar, setDaftar] = useState([]);
  const [aktif, setAktif] = useState(null);
  const [qrImg, setQrImg] = useState("");
  const [sisa, setSisa] = useState(0);
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ nama: "Latihan", tanggal: tanggalWIB(), jam_buka: "14:30", jam_telat: "15:00", jam_tutup: "16:00", lat: "", lng: "", radius: "100" });

  async function muat() {
    const s = await getDocs(query(collection(db, "sesi"), where("tanggal", "==", tanggalWIB())));
    setDaftar(s.docs.map((d) => ({ id: d.id, ...d.data() })));
  }
  useEffect(() => { muat().catch(() => setPesan("Gagal memuat sesi.")); }, []);

  // Ambil QR terbaru dari server setiap 5 detik
  useEffect(() => {
    if (!aktif) return;
    let batal = false;
    async function ambil() {
      try {
        const tok = await auth.currentUser.getIdToken();
        const r = await fetch(`/api/sesi/qr?sesi=${encodeURIComponent(aktif)}`, { headers: { Authorization: "Bearer " + tok } });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        const url = await QRCode.toDataURL(j.kode, { margin: 1, width: 360, color: { dark: "#0f172a", light: "#ffffff" } });
        if (!batal) { setQrImg(url); setSisa(j.sampai); }
      } catch (e) { if (!batal) setPesan(e.message || "QR gagal dimuat."); }
    }
    ambil();
    const t = setInterval(ambil, 5000);
    return () => { batal = true; clearInterval(t); };
  }, [aktif]);

  function pakaiLokasi() {
    navigator.geolocation.getCurrentPosition(
      (p) => setForm({ ...form, lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) }),
      () => setPesan("Lokasi tidak bisa dibaca."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function buat(e) {
    e.preventDefault(); setBusy(true); setPesan("");
    try {
      if (!form.lat || !form.lng) throw new Error("Isi lokasi sekolah dulu.");
      await addDoc(collection(db, "sesi"), {
        nama: form.nama.trim(), tanggal: form.tanggal, jam_buka: form.jam_buka,
        jam_telat: form.jam_telat, jam_tutup: form.jam_tutup,
        lat: Number(form.lat), lng: Number(form.lng), radius: Number(form.radius) || 100,
        dibuat_oleh: auth.currentUser.uid, created_at: serverTimestamp(),
      });
      setPesan("Sesi dibuat.");
      muat();
    } catch (ex) { setPesan(ex.message || "Gagal membuat sesi. Pastikan kamu admin."); }
    setBusy(false);
  }

  return (
    <>
      <form className="fitur-card auth-form" onSubmit={buat}>
        <div className="eyebrow">Admin</div>
        <h3 className="card-title">Buat sesi absen</h3>
        <label className="field"><span>Nama sesi</span><input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required /></label>
        <label className="field"><span>Tanggal</span><input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} required /></label>
        <div className="row2">
          <label className="field"><span>Buka (WIB)</span><input type="time" value={form.jam_buka} onChange={(e) => setForm({ ...form, jam_buka: e.target.value })} required /></label>
          <label className="field"><span>Telat setelah</span><input type="time" value={form.jam_telat} onChange={(e) => setForm({ ...form, jam_telat: e.target.value })} required /></label>
        </div>
        <label className="field"><span>Tutup (WIB)</span><input type="time" value={form.jam_tutup} onChange={(e) => setForm({ ...form, jam_tutup: e.target.value })} required /></label>
        <div className="row2">
          <label className="field"><span>Lat sekolah</span><input value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} placeholder="-6.2" /></label>
          <label className="field"><span>Lng sekolah</span><input value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} placeholder="106.8" /></label>
        </div>
        <div className="row2">
          <button type="button" className="btn btn-ghost" onClick={pakaiLokasi}><Icon name="spark" size={16} /> Pakai lokasi saya</button>
          <label className="field"><span>Radius (m)</span><input type="number" min="20" max="500" value={form.radius} onChange={(e) => setForm({ ...form, radius: e.target.value })} /></label>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Menyimpan…" : "Buat sesi"}</button>
        {pesan ? <div className="note">{pesan}</div> : null}
      </form>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">Hari ini</div>
        <h3 className="card-title">Tampilkan QR</h3>
        {daftar.length === 0 ? <div className="empty">Belum ada sesi hari ini.</div> : (
          <ul className="list list-cards">
            {daftar.map((s) => (
              <li key={s.id} onClick={() => setAktif(s.id)} style={{ cursor: "pointer" }}>
                <div className="jd-tx"><b>{s.nama}</b><span>{s.jam_buka} – {s.jam_tutup} WIB · radius {s.radius} m</span></div>
              </li>
            ))}
          </ul>
        )}
        {aktif && qrImg ? (
          <div className="qr-box">
            <img src={qrImg} alt="QR sesi absen" />
            <div className="note">QR berganti otomatis tiap 20 detik. Jangan difoto lalu dibagikan.</div>
          </div>
        ) : null}
      </div>
    </>
  );
}
