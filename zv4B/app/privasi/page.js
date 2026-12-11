export default function Privasi() {
  return (
    <main className="auth-page">
      <div className="auth-card" style={{ maxWidth: 680 }}>
        <div className="eyebrow">Draf · perlu ditinjau</div>
        <h1 className="auth-title">Kebijakan privasi</h1>
        <p className="auth-sub">Zylra dipakai oleh anggota eskul untuk absensi, izin, kas, dan diskusi.</p>
        <h3>Data yang kami simpan</h3>
        <p>Nama, email, kelas, catatan absen, izin, kas, dan pesan chat yang kamu kirim. Data lokasi sekolah hanya dipakai server untuk memastikan absen dilakukan di area sekolah.</p>
        <h3>Untuk apa data dipakai</h3>
        <p>Hanya untuk kegiatan eskul: absensi, pengumuman, pengingat, dan diskusi anggota. Data tidak dijual atau dibagikan ke pihak luar.</p>
        <h3>Siapa yang bisa melihat</h3>
        <p>Admin eskul dapat melihat data absen, izin, dan kas anggota. Anggota lain hanya bisa melihat nama dan peringkat kehadiran umum.</p>
        <h3>Hak kamu</h3>
        <p>Kamu dapat meminta perubahan atau penghapusan data pribadi kepada admin eskul.</p>
        <h3>Kontak</h3>
        <p>Hubungi admin eskul untuk pertanyaan privasi.</p>
        <div className="auth-foot"><a href="/masuk">Kembali</a></div>
      </div>
    </main>
  );
}
