// Waktu Indonesia Barat (WIB), supaya tanggal dan jam sesuai zona Indonesia.
export const wib = () => new Date(Date.now() + 7 * 3600000);
export const tanggalWIB = () => wib().toISOString().slice(0, 10);
export const jamWIB = () => wib().toISOString().slice(11, 16);
export const BATAS_TELAT = "07:30";
export const statusDari = (jam) => (jam > BATAS_TELAT ? "Telat" : "Hadir");
