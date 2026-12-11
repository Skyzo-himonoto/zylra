"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

// Peta untuk memilih lokasi sekolah: ketuk titik di peta untuk menentukan koordinat.
export default function PilihLokasi({ lat, lng, onPilih }) {
  const elemen = useRef(null);
  const peta = useRef(null);
  const penanda = useRef(null);
  const L = useRef(null);

  useEffect(() => {
    let batal = false;
    (async () => {
      L.current = (await import("leaflet")).default;
      if (batal || !elemen.current || peta.current) return;
      const pusat = [Number(lat) || -6.2, Number(lng) || 106.8];
      peta.current = L.current.map(elemen.current).setView(pusat, 16);
      L.current.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(peta.current);
      peta.current.on("click", (e) => onPilih(e.latlng.lat, e.latlng.lng));
      if (lat && lng) tandai(pusat, false);
    })();
    return () => { batal = true; peta.current?.remove(); peta.current = null; penanda.current = null; };
  }, []);

  useEffect(() => {
    if (!peta.current || !L.current || !lat || !lng) return;
    tandai([Number(lat), Number(lng)], true);
  }, [lat, lng]);

  function tandai(p, geser) {
    // Lingkaran, bukan ikon gambar, supaya tidak ada masalah aset di build
    if (!penanda.current) penanda.current = L.current.circleMarker(p, { radius: 10, color: "#0f3d5e", fillColor: "#34d399", fillOpacity: 0.9 }).addTo(peta.current);
    else penanda.current.setLatLng(p);
    if (geser) peta.current.setView(p, peta.current.getZoom());
  }

  return <div ref={elemen} style={{ height: 240, borderRadius: 14, overflow: "hidden", marginTop: 8 }} />;
}
