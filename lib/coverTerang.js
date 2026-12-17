// Fallback deteksi cover terang.
// Browser TIDAK bisa membaca piksel gambar dari domain lain tanpa izin CORS.
// Urutan: (1) hasil baca yang sudah pernah sukses untuk URL ini,
// (2) daftar manual artis yang covernya terang, (3) default gelap (teks putih).
const cache = new Map();

// Artis yang covernya terang. Huruf kecil. Tambah di sini kalau ada cover terang lain.
const ARTIS_TERANG = {
  "dudy oris": true,
};

export function bacaCache(url) {
  return cache.has(url) ? cache.get(url) : undefined;
}

export function simpanCache(url, nilai) {
  cache.set(url, nilai);
}

export function terangDariArtis(artis) {
  const k = String(artis || "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(ARTIS_TERANG, k) ? ARTIS_TERANG[k] : undefined;
}
