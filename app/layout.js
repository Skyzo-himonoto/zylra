import "./globals.css";
import MusikProvider from "../components/MusikProvider";
import FloatingDock from "../components/FloatingDock";
import SwDaftar from "../components/SwDaftar";

export const metadata = {
  title: "Zyra Music",
  description: "Musik dan video Zyra.",
  manifest: "/manifest.json",
  themeColor: "#000000",
  appleWebApp: { capable: true, title: "Zyra", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  other: { "mobile-web-app-capable": "yes" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" data-tema="terang">
      <body><SwDaftar /><MusikProvider><FloatingDock />{children}</MusikProvider></body>
    </html>
  );
}
