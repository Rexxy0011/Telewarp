import type { Metadata } from "next";
import { Share_Tech_Mono, Space_Grotesk, VT323 } from "next/font/google";
import { RetroTvStudio } from "@/components/RetroTvStudio";
import "./globals.css";

const vt323 = VT323({
  weight: "400",
  variable: "--font-vfd",
  subsets: ["latin"],
});

const shareTechMono = Share_Tech_Mono({
  weight: "400",
  variable: "--font-tech",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TeleWarp | 90s to 2020s TV",
  description:
    "Channel surf through authentic 1990s CRT, 2000s WEGA, 2010s Bravia HDTV, and 2020s Samsung QLED televisions in one tab.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${vt323.variable} ${shareTechMono.variable} ${spaceGrotesk.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#f3efe6] text-stone-900">
        <RetroTvStudio />
        {children}
      </body>
    </html>
  );
}
