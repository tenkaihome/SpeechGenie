import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "../components/Header";
import ChatBox from "../components/ChatBox";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SpeechGenie - Premium Text To Speech",
  description: "Convert your English text to highly realistic, natural-sounding speech instantly with SpeechGenie.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-zinc-50 dark:bg-black text-zinc-900 dark:text-zinc-50 min-h-screen flex flex-col transition-colors selection:bg-blue-500/30 font-sans`}
      >
        <Header />
        <main className="flex-1 flex flex-col justify-center relative overflow-hidden">
           {children}
        </main>
        <ChatBox />
      </body>
    </html>
  );
}
