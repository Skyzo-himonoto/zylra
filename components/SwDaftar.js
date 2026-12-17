"use client";
import { useEffect } from "react";

// Daftarkan service worker sekali di semua halaman (dibutuhkan untuk Install Aplikasi).
export default function SwDaftar() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
