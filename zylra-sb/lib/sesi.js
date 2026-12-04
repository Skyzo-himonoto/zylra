// Logika sesi absen di server: QR berganti, jarak GPS, jam sesi, dan status telat.
import { createHmac, timingSafeEqual } from "crypto";

export const JENDELA_MS = 20000;        // QR berganti tiap 20 detik
export const RADIUS_DEFAULT = 100;      // meter

export function jendelaSekarang(now = Date.now()) {
  return Math.floor(now / JENDELA_MS);
}

function rahasia() {
  const s = process.env.QR_SECRET;
  if (!s) throw new Error("QR_SECRET belum diatur");
  return s;
}

export function tokenQR(sesiId, jendela) {
  return createHmac("sha256", rahasia()).update(`${sesiId}:${jendela}`).digest("hex").slice(0, 16);
}

// Bentuk kode QR: "sesiId|jendela|token"
export function buatKodeQR(sesiId, now = Date.now()) {
  const j = jendelaSekarang(now);
  return { kode: `${sesiId}|${j}|${tokenQR(sesiId, j)}`, sampai: (j + 1) * JENDELA_MS };
}

// Cek token: hanya jendela sekarang atau sebelumnya (toleransi jaringan lambat)
export function cekKodeQR(kode, sesiId, now = Date.now()) {
  const bagian = String(kode || "").split("|");
  if (bagian.length !== 3) return false;
  const [id, jStr, token] = bagian;
  if (id !== sesiId) return false;
  const j = Number(jStr);
  const sekarang = jendelaSekarang(now);
  if (!Number.isInteger(j) || (j !== sekarang && j !== sekarang - 1)) return false;
  const benar = Buffer.from(tokenQR(sesiId, j));
  const diterima = Buffer.from(String(token));
  return benar.length === diterima.length && timingSafeEqual(benar, diterima);
}

// Jarak dua titik (meter), rumus haversine
export function jarakMeter(lat1, lng1, lat2, lng2) {
  const R = 6371000, rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1), dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Waktu WIB dari timestamp
export function wibParts(now = Date.now()) {
  const d = new Date(now + 7 * 3600000);
  const pad = (n) => String(n).padStart(2, "0");
  return {
    tanggal: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    jam: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
  };
}
