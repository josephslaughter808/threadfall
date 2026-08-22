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
  title: "Threadfall — Pull one thread. Change everything.",
  description: "Create a living interactive narrative shaped by memory, choice, and consequence.",
  openGraph: {
    title: "Threadfall",
    description: "Pull one thread. Change everything.",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Threadfall — Pull one thread. Change everything." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Threadfall",
    description: "Pull one thread. Change everything.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
