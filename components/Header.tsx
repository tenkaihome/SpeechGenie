"use client";

import { useState } from "react";
import { Coffee, AudioLines } from "lucide-react";
import DonateModal from "./DonateModal";

export default function Header() {
  const [isDonateOpen, setIsDonateOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/70 dark:bg-black/70 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer transition-transform hover:scale-105">
            <div className="bg-blue-600 p-2 rounded-xl">
              <AudioLines className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-500">
              SpeechGenie
            </span>
          </div>

          <button
            onClick={() => setIsDonateOpen(true)}
            className="group relative flex items-center gap-2 px-5 py-2.5 rounded-full font-medium text-white shadow-lg overflow-hidden transition-all hover:scale-105 active:scale-95"
          >
            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-500 bg-[length:200%_auto] animate-gradient" />
            <div className="relative flex items-center gap-2">
              <Coffee className="w-4 h-4" />
              <span>Buy me a coffee</span>
            </div>
          </button>
        </div>
      </header>

      <DonateModal isOpen={isDonateOpen} onClose={() => setIsDonateOpen(false)} />
    </>
  );
}
