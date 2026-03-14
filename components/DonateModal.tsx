"use client";

import { X } from "lucide-react";
import QRCode from "react-qr-code";
import { useEffect, useState } from "react";

interface DonateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function DonateModal({ isOpen, onClose }: DonateModalProps) {
  const donateUrl = "https://buymeacoffee.com/0xejebduoo";
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden z-10 animate-in fade-in zoom-in duration-300">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-full transition-colors text-zinc-500 dark:text-zinc-400"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-8 flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-gradient-to-tr from-amber-400 to-yellow-500 flex justify-center items-center rounded-2xl mb-6 shadow-lg rotate-3 shrink-0">
            <span className="text-3xl">☕</span>
          </div>
          
          <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-500 to-orange-600 mb-2">
            Buy me a coffee
          </h3>
          <p className="text-zinc-500 dark:text-zinc-400 mb-8 text-sm px-2">
            Scan the QR code below or click the link to support this project!
          </p>
          
          <div className="bg-white p-4 rounded-2xl shadow-inner border border-zinc-100 mb-8 inline-block">
            <QRCode 
              value={donateUrl} 
              size={180}
              fgColor="#18181b" 
              bgColor="#ffffff"
              level="M"
            />
          </div>
          
          <a 
            href={donateUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="group w-full block py-3 px-4 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 rounded-xl font-medium transition-all"
          >
            Go to 
            <span className="inline-block text-amber-500 dark:text-amber-400 ms-1 group-hover:underline underline-offset-4 decoration-current transition-colors">
              buymeacoffee.com
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
