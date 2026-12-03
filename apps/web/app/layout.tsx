import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Exit Interview: before you delete that line, know its story",
    template: "%s · Exit Interview",
  },
  description:
    "Exit Interview reads the commits, pull requests, reviews and issues behind any line of code, explains why it exists, and warns before a change removes a documented fix. Every sentence links to its source.",
  applicationName: "Exit Interview",
  openGraph: {
    type: "website",
    siteName: "Exit Interview",
    title: "Exit Interview: before you delete that line, know its story",
    description: "Pick any line in a public GitHub repository and find out why it exists, with a source for every sentence.",
    images: [{ url: "/media/og-card.jpg", width: 1200, height: 630, alt: "Exit Interview" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Exit Interview: before you delete that line, know its story",
    description: "Pick any line in a public GitHub repository and find out why it exists, with a source for every sentence.",
    images: ["/media/og-card.jpg"],
  },
};

export const viewport: Viewport = { themeColor: "#100f0e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${sans.variable} ${mono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
