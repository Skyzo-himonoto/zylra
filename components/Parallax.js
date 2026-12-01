"use client";
import { useEffect, useRef } from "react";

// Pemandangan lembut: matahari, awan yang melayang pelan, dan bukit melengkung yang bergerak saat scroll.
export default function Parallax() {
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layers = ref.current.querySelectorAll("[data-speed]");
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      layers.forEach((el) => { el.style.transform = `translate3d(0, ${y * parseFloat(el.dataset.speed)}px, 0)`; });
      ticking = false;
    };
    const onScroll = () => { if (!ticking) { requestAnimationFrame(update); ticking = true; } };
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div ref={ref} aria-hidden="true" className="scene">
      <div className="layer sun" data-speed="-0.15" />
      <div className="cloud c1" data-speed="0.05" />
      <div className="cloud c2" data-speed="0.08" />
      <div className="layer hill hill-far" data-speed="0.25">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none"><path d="M0 220 C180 120 360 150 540 200 C720 250 900 130 1080 170 C1260 210 1360 170 1440 190 L1440 320 L0 320 Z" /></svg>
      </div>
      <div className="layer hill hill-near" data-speed="0.5">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none"><path d="M0 250 C200 200 380 230 560 262 C740 292 920 210 1100 236 C1280 262 1360 232 1440 246 L1440 320 L0 320 Z" /></svg>
      </div>
      <div className="layer hill hill-front" data-speed="0.7">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none"><path d="M0 290 C240 260 480 282 720 294 C960 306 1200 270 1440 286 L1440 320 L0 320 Z" /></svg>
      </div>
    </div>
  );
}
