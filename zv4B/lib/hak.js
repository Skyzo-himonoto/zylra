// Hak akses per peran di sisi aplikasi (tampilan). Aturan sebenarnya dijaga oleh fungsi boleh() di database.
const HAK = {
  admin: ["*"],
  sekretaris: ["izin", "absen", "rekap", "jadwal", "pengumuman", "riwayat"],
  bendahara: ["kas"],
  anggota: [],
};

export function boleh(peran, fitur) {
  const daftar = HAK[peran] || [];
  return daftar.includes("*") || daftar.includes(fitur);
}
