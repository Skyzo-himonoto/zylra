"use client";
import { useEffect, useRef } from "react";

// Lapisan parallax: tiap lapisan bergerak dengan kecepatan berbeda saat scroll.
export default function Parallax() {
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layers = ref.current.querySelectorAll("[data-speed]");
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      layers.forEach((el) => {
        const s = parseFloat(el.dataset.speed);
        el.style.transform = `translate3d(0, ${y * s}px, 0)`;
      });
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div ref={ref} aria-hidden="true">
      <div className="layer sun" data-speed="-0.15" />
      <div className="layer mtn-far" data-speed="0.25" />
      <div className="layer mtn-near" data-speed="0.5" />
      <div className="layer ground" data-speed="0.7" />
    </div>
  );
}
