import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Syne } from "next/font/google";
import "./globals.css";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
const sans = Geist({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
const brand = Syne({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-brand", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: "Exit Interview — know why every line of code exists",
  description:
    "Exit Interview reads the commits, pull requests, reviews and issues behind any line of code and explains why it exists. Every sentence links to its source.",
  openGraph: {
    title: "Exit Interview",
    description: "Know why every line of code exists.",
    images: [{ url: "/media/og-card.jpg", width: 2752, height: 1536 }],
  },
};

export const viewport: Viewport = { themeColor: "#05070f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${serif.variable} ${sans.variable} ${mono.variable} ${brand.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
