import "./globals.css";

export const metadata = {
  title: "Zylra: Absen Eskul",
  description: "Absensi dan kegiatan eskul dalam satu aplikasi.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
