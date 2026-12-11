import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "PinPulse SEO — Pinterest & Search Intelligence Suite + Muse AI",
  description:
    "All-in-one SEO & Pinterest growth toolkit: Niche & Seasonality Researcher, Keyword Explorer, Rich-Pin On-Page Auditor, SERP Gap Analyzer, Site Crawler, and Muse AI Studio.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable}`}>
      <body className="antialiased bg-[#F3F5F9] text-slate-900 font-sans">{children}</body>
    </html>
  );
}
