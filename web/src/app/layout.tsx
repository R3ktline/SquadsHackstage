import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { getBrand } from "@/lib/brand";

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

export async function generateMetadata(): Promise<Metadata> {
  const { name, description } = await getBrand();
  return { title: name, description };
}
export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

// suppressHydrationWarning: the crews layout adds "framed" to <html> before React loads.
// data-brand: the app's accent colour and logo (globals.css), the only visual difference between the two apps.
export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro" className={helvetica.variable} data-brand={(await getBrand()).key} suppressHydrationWarning>
      <body className="font-sans">{children}</body>
    </html>
  );
}
