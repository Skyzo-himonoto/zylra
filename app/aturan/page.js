export default function Aturan() {
  return (
    <main className="auth-page">
      <div className="auth-card" style={{ maxWidth: 680 }}>
        <div className="eyebrow">Draf · perlu ditinjau</div>
        <h1 className="auth-title">Aturan chat</h1>
        <ul>
          <li>Sopan dan saling menghormati. Dilarang kata kasar, ejekan, atau SARA.</li>
          <li>Dilarang mengirim konten yang tidak pantas, termasuk stiker dan gambar.</li>
          <li>Jangan membagikan data pribadi orang lain, termasuk nomor HP dan alamat.</li>
          <li>Jangan membagikan kode undangan atau kode ruang privat ke orang yang tidak berhak.</li>
          <li>Pesan yang melanggar bisa dihapus admin, dan akunnya bisa dibekukan.</li>
          <li>Laporkan pesan yang melanggar dengan tombol Lapor.</li>
        </ul>
        <div className="auth-foot"><a href="/masuk">Kembali</a></div>
      </div>
    </main>
  );
}
