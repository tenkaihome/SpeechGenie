"use client";

import TTS from "../components/TTS";
import Auth from "../components/Auth";
import { useAuth } from "../hooks/useAuth";
import { Loader2, ShieldAlert, LogOut, RefreshCw } from "lucide-react";
import { getAuth, signOut } from "firebase/auth";
import { app } from "../lib/firebase";

const auth = getAuth(app);

export default function Home() {
  const { user, profile, loading, refreshProfile } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 min-h-[calc(100vh-64px)] overflow-y-auto relative">
      {/* Grid background */}
      <div className="absolute inset-0 -z-10 h-full w-full bg-white dark:bg-black bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#1f2937_1px,transparent_1px)] [background-size:16px_16px]"></div>

      {loading ? (
        <div className="flex flex-col items-center justify-center text-zinc-500 dark:text-zinc-400">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-3" />
          <p className="text-sm font-semibold select-none">Initializing SpeechGenie...</p>
        </div>
      ) : !user ? (
        <Auth />
      ) : profile?.role === "guest" ? (
        // Pending approval page
        <div className="w-full max-w-md mx-auto px-4 animate-fade-in relative z-10">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] bg-gradient-to-r from-orange-500/10 to-amber-500/10 rounded-full blur-[80px] -z-10" />

          <div className="bg-white/80 dark:bg-zinc-900/85 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-zinc-200/50 dark:border-zinc-800/50 text-center animate-fade-in">
            <div className="inline-flex p-3 rounded-2xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 mb-5 border border-orange-200/30">
              <ShieldAlert className="w-7 h-7 animate-pulse" />
            </div>
            
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-3">
              Approval Pending
            </h2>
            
            <p className="text-sm text-zinc-650 dark:text-zinc-400 leading-relaxed mb-6 font-medium">
              Hello, <span className="font-bold text-zinc-900 dark:text-white">{profile.displayName}</span>! 
              Your account has been registered, but it is currently pending approval. 
              An administrator must accept your account before you can access the SpeechGenie studio.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={refreshProfile}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:opacity-95 text-white font-bold text-xs shadow-md transition-all active:scale-[0.98] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Check Approval
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-zinc-200 dark:border-zinc-850 bg-white dark:bg-black text-zinc-700 dark:text-zinc-300 font-bold text-xs transition-all hover:bg-zinc-100 dark:hover:bg-zinc-900 active:scale-[0.98] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      ) : (
        <TTS />
      )}
    </div>
  );
}
