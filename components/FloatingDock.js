"use client";
import { judulBersih, artisTampilan } from "../lib/judulBersih";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMusik, Ikon } from "./MusikProvider";

// Dock 19D8: 1 pill di atas nav bawah (bottom 84px), cover bulat 48px, Home/Love/Pause/Next/X.
// Berlaku untuk file sendiri (Zylra Pagi) dan YouTube. Gesture FullPlayer tidak disentuh di sini.
const HOME_IKON = <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />;
const IKON_NAV = {
  beranda: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  pustaka: <path d="M5 4h4v16H5zM11 4h4v16h-4zM17 6l3 1-4 13-3-1z" />,
  kamu: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  cari: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
};

export default function FloatingDock() {
  const m = useMusik();
  const path = usePathname();
  const slotRef = useRef(null);
  const dockRef = useRef(null);
  const dockDrag = useRef(null);
  const dockRaf = useRef(0);
  const dockPending = useRef(0);
  const t = m?.track;
  const [navSembunyi, setNavSembunyi] = useState(false);
  const dipilih = path.startsWith("/musik");

  // Navbar: sembunyi saat konten digulir ke bawah (scrollY naik), muncul saat digulir ke atas, diam 1.5 dtk, atau sampai bawah.
  useEffect(() => {
    let lastY = window.scrollY, frame = 0, idle = 0;
    function proses() {
      frame = 0;
      const y = window.scrollY;
      const d = y - lastY;
      const mentokBawah = y + window.innerHeight >= document.documentElement.scrollHeight - 4;
      if (mentokBawah) setNavSembunyi(false);
      else if (d > 12) setNavSembunyi(true);
      else if (d < -12) setNavSembunyi(false);
      if (Math.abs(d) > 12) lastY = y;
      clearTimeout(idle);
      idle = setTimeout(() => setNavSembunyi(false), 1500);
    }
    function saat() { if (!frame) frame = requestAnimationFrame(proses); }
    window.addEventListener("scroll", saat, { passive: true });
    return () => { window.removeEventListener("scroll", saat); clearTimeout(idle); if (frame) cancelAnimationFrame(frame); };
  }, []);

  // Ukur lingkaran cover: iframe YouTube (jika ada) menempel di atasnya
  useEffect(() => {
    if (!t || !m) return;
    const ukur = () => {
      const r = slotRef.current?.getBoundingClientRect();
      if (r && r.width) m.setDockRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    const ids = [setTimeout(ukur, 0), setTimeout(ukur, 120), setTimeout(ukur, 300)];
    ukur();
    window.addEventListener("resize", ukur);
    return () => { ids.forEach(clearTimeout); window.removeEventListener("resize", ukur); };
  }, [t?.key, m?.full, dipilih]);

  // Drag ke atas di Dock: ikut jari (translate, rAF). Lepas > 60px = buka FullPlayer.
  function terapkanDock(y) { if (dockRef.current) dockRef.current.style.translate = `0 ${y}px`; }
  function frameDock() { dockRaf.current = 0; terapkanDock(dockPending.current); }
  function geserDock(e) {
    const d = dockDrag.current;
    if (!d) return;
    dockPending.current = -Math.max(0, d.y - e.clientY);
    if (!dockRaf.current) dockRaf.current = requestAnimationFrame(frameDock);
  }
  function lepasDock(e) {
    const d = dockDrag.current;
    dockDrag.current = null;
    window.removeEventListener("pointermove", geserDock);
    window.removeEventListener("pointerup", lepasDock);
    window.removeEventListener("pointercancel", lepasDock);
    if (!d) return;
    const naik = d.y - e.clientY;
    const kecepatan = naik / Math.max(1, performance.now() - d.t);
    if (naik > 60 || (naik > 20 && kecepatan > 0.5)) m.bukaFull();
    if (dockRef.current) dockRef.current.style.transition = `translate .15s ease-out`;
    terapkanDock(0);
  }
  function mulaiDock(e) {
    if (e.button !== undefined && e.button !== 0) return;
    dockDrag.current = { y: e.clientY, t: performance.now() };
    if (dockRef.current) dockRef.current.style.transition = "none";
    window.addEventListener("pointermove", geserDock);
    window.addEventListener("pointerup", lepasDock);
    window.addEventListener("pointercancel", lepasDock);
  }

  if (!t || !m || m.full) return null; // hanya 1 player: Full ATAU Dock

  const tombol = { width: 40, height: 40, display: "grid", placeItems: "center", color: "#ffffff", background: "transparent", border: 0, padding: 0, flexShrink: 0 };
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
  const persen = m.durasi ? Math.min(100, (m.posisi / m.durasi) * 100) : 0;

  return (
    <>
      <style>{`@media (max-width: 380px) { .dock-love { display: none !important; } }`}</style>

      {/* PIL LAGU: 1 pill di atas nav, tidak melayang ke tengah layar */}
      <div ref={dockRef} onPointerDown={mulaiDock} style={{
        position: "fixed", left: 16, right: 16, height: 64, zIndex: 50, overflow: "hidden",
        bottom: dipilih ? (navSembunyi ? 12 : 84) : "calc(16px + env(safe-area-inset-bottom, 0px))", transition: "bottom .25s ease",
        borderRadius: 999, background: "rgba(20,20,20,0.92)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
        boxShadow: "0 4px 14px rgba(0,0,0,0.35)", border: "1px solid rgba(255,255,255,0.08)",
        display: "flex", alignItems: "center", gap: 4, padding: "0 10px 0 8px", boxSizing: "border-box",
        willChange: "transform", backfaceVisibility: "hidden",
      }}>
        {/* Cover bulat 48px: tap = buka FullPlayer. Untuk YouTube, iframe tampil di sini. */}
        <div ref={slotRef} onClick={stop(m.bukaFull)} role="button" aria-label="Buka pemutar" style={{ width: 48, height: 48, minWidth: 48, borderRadius: "50%", overflow: "hidden", background: "#1a1a1a", flexShrink: 0, cursor: "pointer" }}>
          <img src={t.sampul || "/icons/icon-192.png"} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </div>

        <div onClick={stop(m.bukaFull)} style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", cursor: "pointer", paddingLeft: 8 }}>
          <b style={{ fontSize: 13, lineHeight: 1.2, color: "#ffffff", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", wordBreak: "break-word" }}>{judulBersih(t.nama, t.artis).judul}</b>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{artisTampilan(t.nama, t.artis)}</span>
        </div>

        {/* Home: ke /musik. Musik dan Dock tetap jalan (provider ada di layout). */}
        <Link href="/musik" aria-label="Home" onClick={(e) => e.stopPropagation()} style={tombol}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{HOME_IKON}</svg>
        </Link>
        <button className="dock-love" onClick={stop(() => m.toggleSuka(t))} aria-label="Suka" style={{ ...tombol, color: m.sudahSuka(t) ? "#f472b6" : "#ffffff" }}>
          <Ikon n="heart" size={18} />
        </button>
        <button onClick={stop(m.toggle)} aria-label={m.main ? "Jeda" : "Putar"} style={tombol}><Ikon n={m.main ? "pause" : "play"} size={22} /></button>
        <button onClick={stop(m.next)} aria-label="Berikutnya" style={tombol}><Ikon n="next" size={20} /></button>
        {/* X: stop musik + tutup Dock */}
        <button onClick={stop(m.berhenti)} aria-label="Stop" style={{ ...tombol, width: 34 }}><Ikon n="close" size={18} /></button>

        {/* Progress tipis 2px di dalam pill */}
        <div style={{ position: "absolute", left: 24, right: 24, bottom: 5, height: 2, borderRadius: 2, background: "rgba(255,255,255,0.15)", overflow: "hidden", pointerEvents: "none" }}>
          <i style={{ display: "block", height: "100%", width: `${persen}%`, background: "rgba(255,255,255,0.8)" }} />
        </div>
      </div>

      {/* Navigasi bawah (hanya di /musik). Di bawah pill lagu. */}
      {dipilih ? (
        <>
          <div style={{
            transform: navSembunyi ? "translateY(100%)" : "translateY(0)", opacity: navSembunyi ? 0 : 1, transition: "transform .25s ease, opacity .25s ease", pointerEvents: navSembunyi ? "none" : "auto",
            position: "fixed", left: 16, right: 72, height: 64, zIndex: 40, bottom: 16,
            borderRadius: 999, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
            border: "1px solid rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "space-around", boxSizing: "border-box",
          }}>
            <Link href="/home" aria-label="Beranda" style={{ ...tombol, width: 60, height: 52, flexDirection: "column" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{IKON_NAV.beranda}</svg>
              <span style={{ fontSize: 10 }}>Beranda</span>
            </Link>
            <Link href="/musik" aria-label="Pustaka" style={{ ...tombol, width: 60, height: 52, flexDirection: "column" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{IKON_NAV.pustaka}</svg>
              <span style={{ fontSize: 10 }}>Pustaka</span>
            </Link>
            <Link href="/fitur/akun" aria-label="Kamu" style={{ ...tombol, width: 60, height: 52, flexDirection: "column" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{IKON_NAV.kamu}</svg>
              <span style={{ fontSize: 10 }}>Kamu</span>
            </Link>
          </div>
          <Link href="/musik" aria-label="Cari" style={{
            position: "fixed", right: 16, bottom: 16, width: 48, height: 48, zIndex: 40, borderRadius: "50%",
            background: "rgba(0,0,0,0.7)", border: "1px solid rgba(255,255,255,0.12)", display: "grid", placeItems: "center", color: "#ffffff",
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{IKON_NAV.cari}</svg>
          </Link>
        </>
      ) : null}
    </>
  );
}
