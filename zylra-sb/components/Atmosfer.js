"use client";
import { useEffect, useRef } from "react";

// Latar titik-titik yang melayang dan saling terhubung (gaya 3D ringan).
// Ditulis sendiri dengan canvas 2D, warna mengikuti tema. Berhenti saat tab tidak dibuka
// dan dimatikan kalau pengguna minta kurangi gerakan.
export default function Atmosfer() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0, h = 0, raf = 0, aktif = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const mouse = { x: -9999, y: -9999 };
    const jumlah = window.innerWidth < 600 ? 46 : 80;
    const titik = [];

    const warna = () => {
      const gelap = document.documentElement.dataset.tema === "gelap";
      return gelap
        ? { dot: "rgba(52,211,153,0.9)", line: "52,211,153" }
        : { dot: "rgba(15,118,110,0.85)", line: "15,118,110" };
    };

    function ukur() {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function buat() {
      titik.length = 0;
      for (let i = 0; i < jumlah; i++) {
        titik.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
          r: 1 + Math.random() * 1.8, ph: Math.random() * Math.PI * 2,
        });
      }
    }

    function frame(t) {
      if (!aktif) return;
      const c = warna();
      ctx.clearRect(0, 0, w, h);
      for (const p of titik) {
        // gerak lembut seperti gelombang
        p.x += p.vx + Math.sin(t / 2600 + p.ph) * 0.12;
        p.y += p.vy + Math.cos(t / 3100 + p.ph) * 0.12;
        // tarik sedikit ke arah sentuhan/kursor
        const dx = mouse.x - p.x, dy = mouse.y - p.y, d2 = dx * dx + dy * dy;
        if (d2 < 22000) { p.x += dx * 0.0025; p.y += dy * 0.0025; }
        if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
      }
      // garis penghubung
      for (let i = 0; i < titik.length; i++) {
        for (let j = i + 1; j < titik.length; j++) {
          const a = titik[i], b = titik[j];
          const dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 120) {
            ctx.strokeStyle = `rgba(${c.line},${(1 - d / 120) * 0.28})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      ctx.fillStyle = c.dot;
      for (const p of titik) {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }

    const posisi = (e) => {
      const r = canvas.getBoundingClientRect();
      const p = e.touches ? e.touches[0] : e;
      mouse.x = p.clientX - r.left; mouse.y = p.clientY - r.top;
    };
    const lepas = () => { mouse.x = -9999; mouse.y = -9999; };
    const gantiTab = () => {
      aktif = !document.hidden;
      cancelAnimationFrame(raf);
      if (aktif) raf = requestAnimationFrame(frame);
    };

    ukur(); buat();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", () => { ukur(); buat(); });
    window.addEventListener("pointermove", posisi, { passive: true });
    window.addEventListener("pointerleave", lepas);
    document.addEventListener("visibilitychange", gantiTab);
    return () => {
      aktif = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", posisi);
      window.removeEventListener("pointerleave", lepas);
      document.removeEventListener("visibilitychange", gantiTab);
    };
  }, []);

  return <canvas ref={ref} className="atmosfer" aria-hidden="true" />;
}
