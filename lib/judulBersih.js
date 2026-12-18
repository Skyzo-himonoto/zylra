// Membersihkan judul YouTube untuk TAMPILAN saja (Full Player, Dock, Media Session, pencarian lirik).
// File / link YouTube tidak diubah. Kalau ragu, judul dibiarkan utuh (tidak dipecah).

// Kata-kata yang dibuang kalau ada di dalam () atau []
const KATA_YT = /\b(lyrics?|lyric video|official visualizer|official audio|official lyric video|official( music)? video|official( video)?|official|music video|video lirik|lirik|video klip|video clip|audio|hd|4k|mv)\b/i;
// Nama channel di bagian paling belakang (" - Pizza Music")
const CHANNEL = /(music|production|records|official|channel|tv)$/i;
// Artis yang sudah dikenal: dipakai untuk menentukan sisi mana yang artis.
// Tambahkan nama baru di sini kalau perlu.
const ARTIS_DIKENAL = [
  "Denny Caknan", "Fourtwnty", "Dudy Oris", "Tiara Amora", "Nadin Amizah", "Hindia",
  "Bernadya", "Juicy Luicy", "Tulus", "Raisa", "Mahalini", "Rizky Febian", "Yura Yunita",
  "Sal Priadi", "Nadhif Basalamah", "Fiersa Besari", "Feby Putri", "Idgitaf", "Ziva Magnolya",
  "Lyodra", "Tiara Andini", "Afgan", "Rossa", "Bunga Citra Lestari", "Sheila On 7", "Noah",
  "Dewa 19", "Slank", "Padi", "Ada Band", "Ungu", "Kotak", "Vierratale", "Geisha", "D'Masiv",
  "Kangen Band", "Armada", "Wali", "ST12", "Gamma1", "Vita Alvia", "Happy Asmara",
  "Nella Kharisma", "Via Vallen", "Lesti Kejora", "Rizky Billar", "Gilga Sahid", "Gildcoustic",
  "Ndarboy Genk", "Ngatmombilung", "Pendhoza", "Guyon Waton", "NDX A.K.A",
  "Jogja Hip Hop Foundation", "Irwan D'Academy", "Shinta Arsinta", "Jeyma Monica", "Laila Ayu",
  "Simpatik Music", "The 1975", "Barasuara",
];

export function bersihkanKurungYT(teks) {
  let s = String(teks || "");
  s = s.replace(/\(([^()]*)\)/g, (m, isi) => (KATA_YT.test(isi) || /\b(ft|feat)\.?(\s|$)/i.test(isi) ? "" : m));
  s = s.replace(/\[([^\[\]]*)\]/g, (m, isi) => (KATA_YT.test(isi) || /\b(ft|feat)\.?(\s|$)/i.test(isi) ? "" : m));
  // "feat. Nama" / "ft. Nama" = artis tambahan, bukan bagian judul: dibuang sampai ( [ atau " - "
  s = s.replace(/\s+\b(ft|feat)\.?\s+[^()\[\]]*?(?=\s+-\s+|\s*[(\[]|$)/gi, "");
  return s.replace(/\s{2,}/g, " ").replace(/\s+-\s*$/, "").trim();
}

function cocokArtis(teks) {
  const n = String(teks || "").trim().toLowerCase();
  return ARTIS_DIKENAL.some((a) => n === a.toLowerCase());
}

// "Mangu - Fourtwnty" -> judul Mangu, artis Fourtwnty
// "Denny Caknan - Pundhutna Rembulan" -> judul Pundhutna Rembulan, artis Denny Caknan
// "Judul - Artis Tak Dikenal" -> tidak dipecah (judul mentah dibersihkan)
export function judulBersih(nama, artis) {
  const bersih = bersihkanKurungYT(nama);
  let bagian = bersih.split(/\s+-\s+/).map((b) => b.trim()).filter(Boolean);
  // buang nama channel di belakang (3+ bagian dan bagian terakhir kayak channel)
  if (bagian.length >= 3 && CHANNEL.test(bagian[bagian.length - 1])) bagian = bagian.slice(0, -1);
  const artisAman = CHANNEL.test(String(artis || "").trim()) ? "" : String(artis || "");

  if (bagian.length === 2) {
    const [kiri, kanan] = bagian;
    if (cocokArtis(kanan)) return { judul: kiri, artis: kanan };
    if (cocokArtis(kiri)) return { judul: kanan, artis: kiri };
    return { judul: bagian.join(" - "), artis: "" }; // ragu: jangan dipecah
  }
  if (bagian.length === 1) return { judul: bagian[0], artis: artisAman };
  return { judul: bagian.join(" - ") || String(nama || ""), artis: "" };
}

// Artis untuk tampilan: dari judulBersih; kalau kosong pakai artis asli (kalau bukan username), lalu "Zyra Music".
export function artisTampilan(nama, artis) {
  const a = judulBersih(nama, artis).artis;
  if (a) return a;
  const raw = String(artis || "").trim();
  if (raw && raw.includes(" ")) return raw;
  return "Zyra Music";
}
