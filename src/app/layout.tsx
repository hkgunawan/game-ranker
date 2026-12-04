import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://games.hendragunawan.com"),
  title: "game-ranker — best PC & PlayStation games 2015→today",
  description:
    "The best PC and PlayStation games from 2015 to today, ranked by critics (Metacritic) and players (Steam). You choose how much each side counts, and every score can be opened.",
  openGraph: { type: "website", siteName: "game-ranker" },
  twitter: { card: "summary_large_image" }, // the picture is opengraph-image.tsx
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#010409] text-[#e6edf3]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
