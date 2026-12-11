"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";

// Pemutar musik global: tetap hidup saat pindah halaman. Dibungkus di layout.
const Ctx = createContext(null);
export function useMusik() { return useContext(Ctx); }

export default function MusikProvider({ children }) {
  const audio = useRef(null);
  const antrianRef = useRef([]);
  const idxRef = useRef(-1);
  const [lagu, setLagu] = useState(null);
  const [main, setMain] = useState(false);
  const [posisi, setPosisi] = useState(0);
  const [durasi, setDurasi] = useState(0);

  function tampilkan(i) {
    const t = antrianRef.current[i];
    if (!t) return;
    idxRef.current = i;
    setLagu(t);
    audio.current.src = t.audio;
    audio.current.play().catch(() => {});
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.nama, artist: t.artis, artwork: t.sampul ? [{ src: t.sampul, sizes: "200x200", type: "image/jpeg" }] : [] });
    }
  }

  function mainkan(daftar, i) {
    antrianRef.current = daftar;
    tampilkan(i);
  }
  function toggle() {
    if (!audio.current?.src) return;
    audio.current.paused ? audio.current.play().catch(() => {}) : audio.current.pause();
  }
  function berikutnya() {
    const n = idxRef.current + 1;
    if (n < antrianRef.current.length) tampilkan(n);
    else { audio.current.pause(); audio.current.currentTime = 0; setMain(false); }
  }
  function sebelumnya() {
    if (audio.current.currentTime > 3) { audio.current.currentTime = 0; return; }
    if (idxRef.current > 0) tampilkan(idxRef.current - 1);
  }
  function berhenti() {
    audio.current.pause(); audio.current.removeAttribute("src"); audio.current.load();
    antrianRef.current = []; idxRef.current = -1; setLagu(null); setMain(false);
  }
  function lompat(detik) { if (audio.current?.src) audio.current.currentTime = detik; }

  useEffect(() => {
    const a = new Audio();
    a.preload = "auto";
    audio.current = a;
    const on = {
      timeupdate: () => setPosisi(a.currentTime),
      durationchange: () => setDurasi(a.duration && isFinite(a.duration) ? a.duration : 0),
      play: () => setMain(true),
      pause: () => setMain(false),
      ended: () => berikutnya(),
    };
    Object.entries(on).forEach(([k, f]) => a.addEventListener(k, f));
    if ("mediaSession" in navigator) {
      navigator.mediaSession.setActionHandler("play", toggle);
      navigator.mediaSession.setActionHandler("pause", toggle);
      navigator.mediaSession.setActionHandler("nexttrack", berikutnya);
      navigator.mediaSession.setActionHandler("previoustrack", sebelumnya);
    }
    return () => { Object.entries(on).forEach(([k, f]) => a.removeEventListener(k, f)); a.pause(); };
  }, []);

  const nilai = { lagu, main, posisi, durasi, mainkan, toggle, berikutnya, sebelumnya, berhenti, lompat };
  return (
    <Ctx.Provider value={nilai}>
      {children}
      <MiniPlayer />
    </Ctx.Provider>
  );
}

// Kotak pemutar kecil di bawah layar. Memudar saat tidak disentuh, muncul lagi saat disentuh.
function MiniPlayer() {
  const m = useMusik();
  const [terlihat, setTerlihat] = useState(true);
  const timer = useRef(null);

  useEffect(() => {
    function bangunkan() {
      setTerlihat(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setTerlihat(false), 3000);
    }
    window.addEventListener("pointerdown", bangunkan);
    bangunkan();
    return () => { window.removeEventListener("pointerdown", bangunkan); clearTimeout(timer.current); };
  }, []);

  if (!m?.lagu) return null;
  const persen = m.durasi ? (m.posisi / m.durasi) * 100 : 0;

  function seek(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    m.lompat(f * m.durasi);
  }

  return (
    <div className={"mini-player" + (terlihat ? "" : " mini-pudar")}>
      {m.lagu.sampul ? <img src={m.lagu.sampul} alt="" /> : <div className="mini-sampul-kosong" />}
      <div className="mini-info">
        <b>{m.lagu.nama}</b>
        <span>{m.lagu.artis}</span>
        <div className="mini-bar" onClick={seek}><i style={{ width: persen + "%" }} /></div>
      </div>
      <div className="mini-kontrol">
        <button onClick={m.sebelumnya} aria-label="Sebelumnya">⏮</button>
        <button onClick={m.toggle} aria-label={m.main ? "Jeda" : "Putar"}>{m.main ? "⏸" : "▶"}</button>
        <button onClick={m.berikutnya} aria-label="Berikutnya">⏭</button>
        <button onClick={m.berhenti} aria-label="Tutup">×</button>
      </div>
    </div>
  );
}
