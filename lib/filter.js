// Filter kata tidak pantas + pembatasan stiker. Dijalankan di SERVER (API), bukan di browser.
// Daftar kata ini awal; tambah sesuai kebutuhan. Tidak ada filter yang sempurna.

const KATA = [
  "anjing", "bangsat", "babi", "kontol", "memek", "ngentot", "bajingan",
  "jancuk", "asu", "goblok", "tolol", "kampret", "pepek", "bokep", "sange",
];
const LEET = { "4": "a", "3": "e", "1": "i", "0": "o", "5": "s", "7": "t", "@": "a", "$": "s" };

// Stiker hanya dari daftar ini (tidak ada upload gambar dari pengguna)
export const STIKER = ["🤖", "🏆", "👍", "🔥", "😂", "🎉", "💪", "🙏", "⚡", "🎵", "🥁", "🚀"];

function normalisasi(teks) {
  return teks
    .toLowerCase()
    .replace(/[43107@$]/g, (c) => LEET[c])
    .replace(/[^a-z\s]/g, "")
    .replace(/(.)\1+/g, "$1");           // "anjiiing" → "anjing"
}

export function adaKataKasar(teks) {
  const tokens = normalisasi(teks).split(/\s+/).filter(Boolean);
  if (tokens.some((t) => KATA.includes(t) || KATA.some((k) => k.length >= 6 && t.includes(k)))) return true;
  // Akal-akalan dengan spasi: "a n j i n g"
  const gabung = tokens.join("");
  return KATA.some((k) => gabung.includes(k) && k.length >= 4);
}

export function stikerValid(s) {
  return STIKER.includes(s);
}
