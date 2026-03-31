import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: "Internet Meme Machine",
  description: "The internet doesn’t share memes. It produces them.",
  metadataBase: new URL("https://internet-meme-machine.vercel.app"),
  openGraph: {
    title: "Internet Meme Machine",
    description: "Watch ideas mutate into viral meme forms in a living network.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#060608] text-zinc-100">{children}</body>
    </html>
  );
}
