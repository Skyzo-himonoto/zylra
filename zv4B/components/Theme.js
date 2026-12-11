"use client";
import { useEffect, useState } from "react";
import Icon from "./Icon";

// Tema putih (terang) dan hitam (gelap). Disimpan di perangkat.
// Saat tema diganti, semua warna berpindah SEKALIGUS (tanpa transisi), supaya teks tidak
// sebentar bertabrakan dengan latar.
function terapkan(t) {
  const el = document.documentElement;
  el.classList.add("tema-ganti");
  el.dataset.tema = t;
  void el.offsetHeight; // paksa browser menerapkan warna baru sekarang
  setTimeout(() => el.classList.remove("tema-ganti"), 60);
}

export function useTheme() {
  const [tema, setTema] = useState("terang");
  useEffect(() => {
    const t = localStorage.getItem("zylra-tema") || "terang";
    setTema(t);
    document.documentElement.dataset.tema = t;
  }, []);
  function ganti() {
    const baru = tema === "terang" ? "gelap" : "terang";
    setTema(baru);
    localStorage.setItem("zylra-tema", baru);
    terapkan(baru);
  }
  return { tema, ganti };
}

export default function ThemeToggle() {
  const { tema, ganti } = useTheme();
  return (
    <button type="button" className="icon-btn" onClick={ganti} aria-label="Ganti tema putih atau hitam">
      <Icon name={tema === "terang" ? "moon" : "sun"} size={20} />
    </button>
  );
}
