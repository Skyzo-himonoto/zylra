import Parallax from "../components/Parallax";

const FITUR = [
  { ic: "✅", t: "Absen cepat", d: "Absen dengan QR atau manual, tercatat otomatis dengan waktu dan status." },
  { ic: "📅", t: "Jadwal kegiatan", d: "Latihan dan lomba dengan hitung mundur, supaya tidak ada yang terlewat." },
  { ic: "📊", t: "Rekap dan grafik", d: "Lihat kehadiran per hari, per bulan, dan per anggota dengan mudah." },
  { ic: "🔔", t: "Pengumuman", d: "Kirim info ke semua anggota sebagai notifikasi di HP." },
  { ic: "🧰", t: "Checklist barang", d: "Daftar barang yang harus dibawa, bisa dicentang masing-masing." },
  { ic: "🔐", t: "Akses sesuai peran", d: "Pengurus, sekretaris, dan siswa punya tampilan dan hak akses sendiri." },
];

export default function Home() {
  return (
    <>
      <nav className="nav">
        <a href="/" className="brand">
          <span className="brand-mark">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
          Zylra
        </a>
        <a href="/masuk" className="btn btn-primary">Masuk</a>
      </nav>

      <section className="hero">
        <Parallax />
        <div className="hero-text">
          <div className="eyebrow">Absensi eskul</div>
          <h1>Hadir tepat waktu, <span>tanpa ribet</span></h1>
          <p className="lead">Catat kehadiran, kelola kegiatan, dan beri kabar anggota dalam satu aplikasi yang rapi.</p>
          <div className="hero-actions">
            <a href="/masuk" className="btn btn-primary">Masuk ke akun</a>
          </div>
        </div>
        <div className="scroll-hint">GULIR KE BAWAH ↓</div>
      </section>

      <section className="features">
        <h2>Semua yang dibutuhkan eskul</h2>
        <p className="sub">Dari absen harian sampai rekap bulanan.</p>
        <div className="grid">
          {FITUR.map((f) => (
            <div className="card" key={f.t}>
              <div className="ic">{f.ic}</div>
              <h3>{f.t}</h3>
              <p>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="footer">© 2026 Zylra. Dibuat untuk kegiatan eskul.</footer>
    </>
  );
}
