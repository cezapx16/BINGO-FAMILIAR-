import type { Metadata, Viewport } from "next";
import SiteChrome from "@/shared/ui/SiteChrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bingo Party",
  description: "Crea tu sala, comparte el enlace y juega bingo en tiempo real desde tu celular.",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <SiteChrome />
        {children}
      </body>
    </html>
  );
}
