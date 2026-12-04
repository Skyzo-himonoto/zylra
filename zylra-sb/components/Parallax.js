"use client";
import { useEffect, useRef } from "react";

// Visual hero: simpul emas-biru besar yang melayang pelan dan berputar, mengikuti scroll (parallax).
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
      <div className="layer knot-art" data-speed="0.18">
        <img src="/simpul.jpg" alt="" />
      </div>
    </div>
  );
}
