"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMusik, Ikon } from "./MusikProvider";

// Dock tunggal di root layout. Mode CIUT (scroll ke bawah) dan MEKAR (scroll ke atas).
// Hanya tampil kalau ada lagu. Tidak ada FAB.
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const TRANS = "transform .15s ease-out, opacity .15s ease-out";

const IKON_NAV = {
  beranda: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  pustaka: <path d="M5 4h4v16H5zM11 4h4v16h-4zM17 6l3 1-4 13-3-1z" />,
  kamu: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  cari: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
};

export default function FloatingDock() {
  const m = useMusik();
  const path = usePathname();
  const [mode, setMode] = useState("mekar");
  const [kecil, setKecil] = useState(false);
  const slotRef = useRef(null);
  const lastRef = useRef(0);
  const t = m?.track;
  const lokal = !!t && t.src === "local"; // file sendiri: Dock cover-only

  // Arah scroll: satu cek per frame (rAF). Mode hanya berubah kalau selisih > 10px.
  useEffect(() => {
    lastRef.current = window.scrollY;
    let frame = 0;
    function proses() {
      frame = 0;
      const y = window.scrollY;
      const d = y - lastRef.current;
      if (d > 10) { setMode("ciut"); lastRef.current = y; }
      else if (d < -10) { setMode("mekar"); lastRef.current = y; }
    }
    function saatScroll() { if (!frame) frame = requestAnimationFrame(proses); }
    window.addEventListener("scroll", saatScroll, { passive: true });
    return () => { window.removeEventListener("scroll", saatScroll); if (frame) cancelAnimationFrame(frame); };
  }, []);

  // Ukur slot cover: iframe YouTube menempel di atasnya
  useEffect(() => {
    if (!t || !m) return;
    const ukur = () => {
      const r = slotRef.current?.getBoundingClientRect();
      if (r && r.width) m.setDockRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    const id = setTimeout(ukur, 280);
    ukur();
    window.addEventListener("resize", ukur);
    return () => { clearTimeout(id); window.removeEventListener("resize", ukur); };
  }, [t?.key, mode, kecil]);

  // Dock ikut jari: translate via rAF. Lepas > 60px (atau cepat) = buka player penuh; kalau tidak, snap balik 0.15s.
  const dockRef = useRef(null);
  const dockDrag = useRef(null);
  const dockRaf = useRef(0);
  const dockPending = useRef(0);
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
    if (dockRef.current) dockRef.current.style.transition = `${TRANS}, translate .15s ease-out`;
    terapkanDock(0);
  }
  function mulaiDock(e) {
    if (e.button !== undefined && e.button !== 0) return;
    dockDrag.current = { y: e.clientY, t: performance.now() };
    if (dockRef.current) dockRef.current.style.transition = TRANS;
    window.addEventListener("pointermove", geserDock);
    window.addEventListener("pointerup", lepasDock);
    window.addEventListener("pointercancel", lepasDock);
  }

  if (!t || !m || m.full) return null; // hanya 1 player: Full ATAU Dock

  const ciut = mode === "ciut";
  const ciutDock = ciut && !lokal; // file sendiri: Dock SELALU di atas nav (19D5)
  const navTampil = !ciut && path.startsWith("/musik"); // pil navigasi hanya di halaman musik
  const tombol = { width: 44, height: 44, display: "grid", placeItems: "center", color: "#ffffff", background: "transparent", border: 0, padding: 0, flexShrink: 0 };
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
  const bukaFull = () => m.bukaFull();
  const slotCover = (
    <div ref={slotRef} onClick={stop(bukaFull)} role="button" aria-label="Buka pemutar"
      style={{ width: 48, height: 48, minWidth: 48, borderRadius: 12, overflow: "hidden", background: "#1a1a1a", flexShrink: 0, cursor: "pointer" }}>
      {t.sampul ? <img src={t.sampul} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : null}
    </div>
  );

  // Pil kecil (setelah X ditekan): cover + Pause saja
  if (kecil) {
    return (
      <div onClick={() => setKecil(false)} role="button" aria-label="Buka dock"
        style={{ position: "fixed", left: 16, bottom: 16, width: 116, height: 64, zIndex: 50, borderRadius: 999, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 8px", boxSizing: "border-box", transition: TRANS }}>
        {slotCover}
        <button onClick={stop(m.toggle)} aria-label={m.main ? "Jeda" : "Putar"} style={tombol}><Ikon n={m.main ? "pause" : "play"} size={24} /></button>
      </div>
    );
  }

  return (
    <>
      <style>{`@media (max-width: 380px) { .dock-artis, .dock-love { display: none !important; } }`}</style>
      {/* PIL LAGU. CIUT: 1 pil di bawah (ada Home). MEKAR: di atas pil navigasi. */}
      <div ref={dockRef} onPointerDown={mulaiDock} style={{
        position: "fixed", left: 16, right: 16, height: 64, zIndex: 50,
        bottom: 84,
        transform: ciutDock ? "translateY(68px)" : "translateY(0)",
        willChange: "transform", backfaceVisibility: "hidden",
        borderRadius: 999, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
        border: "1px solid rgba(255,255,255,0.12)", display: "flex", alignItems: "center", gap: 6, padding: "0 8px", boxSizing: "border-box",
        transition: TRANS,
      }}>
        {ciut && !lokal ? (
          <Link href="/home" aria-label="Beranda" style={tombol}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{IKON_NAV.beranda}</svg>
          </Link>
        ) : null}
        {slotCover}
        <div onClick={stop(bukaFull)} style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", cursor: "pointer" }}>
          <b style={{ fontSize: 14, color: "#ffffff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.nama}</b>
          <span className="dock-artis" style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.artis}</span>
        </div>
        <button className="dock-love" onClick={stop(() => m.toggleSuka(t))} aria-label="Suka" style={{ ...tombol, color: m.sudahSuka(t) ? "#f472b6" : "#ffffff" }}>
          <Ikon n="heart" size={20} />
        </button>
        <button onClick={stop(m.toggle)} aria-label={m.main ? "Jeda" : "Putar"} style={tombol}><Ikon n={m.main ? "pause" : "play"} size={24} /></button>
        <button onClick={stop(m.next)} aria-label="Berikutnya" style={tombol}><Ikon n="next" size={22} /></button>
        {!ciut && !lokal ? (
          <button onClick={stop(() => setKecil(true))} aria-label="Kecilkan" style={{ ...tombol, width: 36 }}><Ikon n="close" size={16} /></button>
        ) : null}
      </div>

      {/* Progress bar tipis di dalam pil lagu */}
      <div style={{ position: "fixed", left: 24, right: 24, height: 3, zIndex: 50, bottom: ciutDock ? 16 + 6 : 84 + 6, transform: ciutDock ? "translateY(68px)" : "translateY(0)", borderRadius: 3, background: "rgba(255,255,255,0.15)", overflow: "hidden", pointerEvents: "none", transition: TRANS }}>
        <i style={{ display: "block", height: "100%", width: `${m.durasi ? Math.min(100, (m.posisi / m.durasi) * 100) : 0}%`, background: "#ffffff" }} />
      </div>

      {/* PIL NAVIGASI. Hanya di MEKAR. Di CIUT hilang total (opacity 0, geser, tidak bisa diklik). */}
      <div style={{
        position: "fixed", left: 16, right: 72, height: 64, zIndex: 40, bottom: 16,
        borderRadius: 999, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
        border: "1px solid rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "space-around", boxSizing: "border-box",
        opacity: navTampil ? 1 : 0, transform: navTampil ? "translateY(0)" : "translateY(20px)",
        pointerEvents: navTampil ? "auto" : "none", visibility: navTampil ? "visible" : "hidden",
        transition: `${TRANS}, visibility .15s`,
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

      {/* SEARCH BULAT: terpisah dari pil navigasi, hanya di MEKAR */}
      <Link href="/musik" aria-label="Cari" style={{
        position: "fixed", right: 16, bottom: 16, width: 48, height: 48, zIndex: 40, borderRadius: "50%",
        background: "rgba(0,0,0,0.7)", border: "1px solid rgba(255,255,255,0.12)", display: "grid", placeItems: "center", color: "#ffffff",
        opacity: navTampil ? 1 : 0, transform: navTampil ? "translateY(0)" : "translateY(20px)",
        pointerEvents: navTampil ? "auto" : "none", visibility: navTampil ? "visible" : "hidden",
        transition: `${TRANS}, visibility .15s`,
      }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{IKON_NAV.cari}</svg>
      </Link>
    </>
  );
}
