import type { Metadata, Viewport } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";

const roboto = Roboto({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-roboto" });

export const metadata: Metadata = { title: "NIBIRU Squad", description: "Găsește-ți squad-ul la NIBIRU" };
export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

// suppressHydrationWarning: the crews layout adds "framed" to <html> before React loads.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro" className={roboto.variable} suppressHydrationWarning>
      <body className="font-sans">{children}</body>
    </html>
  );
}
