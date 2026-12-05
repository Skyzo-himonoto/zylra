// Kunci ganda untuk hapus data: pengguna harus mengetik HAPUS.
export function konfirmasiHapus(apa) {
  const jawaban = prompt(`Hapus ${apa}? Ketik HAPUS untuk melanjutkan.`);
  return (jawaban || "").trim().toUpperCase() === "HAPUS";
}
