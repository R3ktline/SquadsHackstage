import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// The font nibiru.net uses, copied from their site for the demo.
const helvetica = localFont({
  src: [
    { path: "./fonts/HelveticaNowDisplay-Regular.ttf", weight: "400" },
    { path: "./fonts/HelveticaNowDisplay-Medium.ttf", weight: "500" },
    { path: "./fonts/HelveticaNowDisplay-Bold.ttf", weight: "700" },
    { path: "./fonts/HelveticaNowDisplay-Black.ttf", weight: "900" },
  ],
  variable: "--font-helvetica-now",
});

export const metadata: Metadata = { title: "NIBIRU Squad", description: "Găsește-ți squad-ul la NIBIRU" };
export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

// suppressHydrationWarning: the crews layout adds "framed" to <html> before React loads.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro" className={helvetica.variable} suppressHydrationWarning>
      <body className="font-sans">{children}</body>
    </html>
  );
}
