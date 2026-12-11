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

const IKON = {
  prev: <path d="M6 6h2v12H6zM9.5 12L18 6v12z" />,
  play: <path d="M8 5v14l11-7z" />,
  pause: <path d="M6 5h4v14H6zM14 5h4v14h-4z" />,
  next: <path d="M16 6h2v12h-2zM6 6l8.5 6L6 18z" />,
  close: <path d="M18.3 5.7L12 12l6.3 6.3-1.4 1.4L12 13.4l-6.3 6.3-1.4-1.4L10.6 12 4.3 5.7 5.7 4.3 12 10.6l6.3-6.3z" />,
};
function Ikon({ n }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{IKON[n]}</svg>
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
        <button onClick={m.sebelumnya} aria-label="Sebelumnya"><Ikon n="prev" /></button>
        <button onClick={m.toggle} aria-label={m.main ? "Jeda" : "Putar"}><Ikon n={m.main ? "pause" : "play"} /></button>
        <button onClick={m.berikutnya} aria-label="Berikutnya"><Ikon n="next" /></button>
        <button onClick={m.berhenti} aria-label="Tutup"><Ikon n="close" /></button>
      </div>
    </div>
  );
}
