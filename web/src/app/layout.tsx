import type { Metadata, Viewport } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";

const roboto = Roboto({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "700", "900"], variable: "--font-roboto" });

export const metadata: Metadata = { title: "NIBIRU Crews", description: "Găsește-ți crew-ul la NIBIRU" };
export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro" className={roboto.variable}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
