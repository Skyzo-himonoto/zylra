import "./globals.css";
import MusikProvider from "../components/MusikProvider";
import FloatingDock from "../components/FloatingDock";

export const metadata = {
  title: "Zylra: Absen Eskul",
  description: "Absensi dan kegiatan eskul dalam satu aplikasi.",
  manifest: "/manifest.json",
  themeColor: "#0f3d5e",
  appleWebApp: { capable: true, title: "Zylra", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" data-tema="terang">
      <body><MusikProvider><FloatingDock />{children}</MusikProvider></body>
    </html>
  );
}
