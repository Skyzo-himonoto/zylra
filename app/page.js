import Parallax from "../components/Parallax";
import Atmosfer from "../components/Atmosfer";
import Icon from "../components/Icon";
import Logo from "../components/Logo";
import ThemeToggle from "../components/Theme";

const FITUR = [
  { ic: "check", t: "Absen cepat", d: "Absen dengan QR atau manual, tercatat otomatis dengan waktu dan status." },
  { ic: "cal", t: "Jadwal kegiatan", d: "Latihan dan lomba dengan hitung mundur, supaya tidak ada yang terlewat." },
  { ic: "chart", t: "Rekap dan grafik", d: "Lihat kehadiran per hari, per bulan, dan per anggota dengan mudah." },
  { ic: "bell", t: "Pengumuman", d: "Kirim info ke semua anggota sebagai notifikasi di HP." },
  { ic: "list", t: "Checklist barang", d: "Daftar barang yang harus dibawa, bisa dicentang masing-masing." },
  { ic: "shield", t: "Akses sesuai peran", d: "Pengurus, sekretaris, dan siswa punya tampilan dan hak akses sendiri." },
];

export default function Home() {
  return (
    <>
      <nav className="nav">
        <a href="/" className="brand">
          <span className="brand-mark"><Logo size={24} /></span>
          Zylra
        </a>
        <div className="nav-actions">
          <ThemeToggle />
          <a href="/masuk" className="btn btn-primary">Masuk</a>
        </div>
      </nav>

      <section className="hero">
        <Atmosfer />
        <Parallax />
        <div className="hero-text">
          <div className="eyebrow">Absensi eskul</div>
          <h1>Hadir tepat waktu, <span>tanpa ribet</span></h1>
          <p className="lead">Catat kehadiran, kelola kegiatan, dan beri kabar anggota dalam satu aplikasi yang rapi.</p>
          <div className="hero-actions">
            <a href="/masuk" className="btn btn-primary">Masuk ke akun <Icon name="arrowR" size={18} /></a>
          </div>
        </div>
        <div className="scroll-hint">GULIR KE BAWAH</div>
      </section>

      <section className="features">
        <h2>Semua yang dibutuhkan eskul</h2>
        <p className="sub">Dari absen harian sampai rekap bulanan.</p>
        <div className="grid">
          {FITUR.map((f) => (
            <div className="card" key={f.t}>
              <div className="ic"><Icon name={f.ic} size={22} /></div>
              <h3>{f.t}</h3>
              <p>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="footer">© 2026 Zylra</footer>
    </>
  );
}
