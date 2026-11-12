import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Schibsted_Grotesk, Syne } from "next/font/google";
import "./globals.css";

const display = Schibsted_Grotesk({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-display", display: "swap" });
const sans = Geist({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
const brand = Syne({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-brand", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Exit Interview: know why every line of code exists",
    template: "%s · Exit Interview",
  },
  description:
    "Exit Interview reads the commits, pull requests, reviews and issues behind any line of code and explains why it exists. Every sentence links to its source.",
  applicationName: "Exit Interview",
  openGraph: {
    type: "website",
    siteName: "Exit Interview",
    title: "Exit Interview: know why every line of code exists",
    description: "Pick any line in a public GitHub repository and find out why it exists, with a source for every sentence.",
    images: [{ url: "/media/og-card.jpg", width: 1200, height: 630, alt: "Exit Interview" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Exit Interview: know why every line of code exists",
    description: "Pick any line in a public GitHub repository and find out why it exists, with a source for every sentence.",
    images: ["/media/og-card.jpg"],
  },
};

export const viewport: Viewport = { themeColor: "#05070f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${display.variable} ${sans.variable} ${mono.variable} ${brand.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
