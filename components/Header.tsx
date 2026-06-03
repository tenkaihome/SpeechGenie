"use client";

import { useState } from "react";
import { Coffee, AudioLines, LogOut, Users, Volume2 } from "lucide-react";
import DonateModal from "./DonateModal";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getAuth, signOut } from "firebase/auth";
import { app } from "../lib/firebase";
import { useAuth } from "../hooks/useAuth";

const auth = getAuth(app);

export default function Header() {
  const [isDonateOpen, setIsDonateOpen] = useState(false);
  const { user, profile, loading } = useAuth();
  const pathname = usePathname();

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Logout error:", e);
    }
  };

  const isAdmin = profile?.role === "admin";
  const initial = (profile?.displayName || profile?.email || "?").charAt(0).toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/70 dark:bg-black/70 border-b border-zinc-200 dark:border-zinc-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo */}
          <div className="flex flex-col justify-center">
            <Link href="/" className="flex items-center gap-2 cursor-pointer transition-transform hover:scale-105 select-none">
              <div className="bg-blue-600 p-2 rounded-xl">
                <AudioLines className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-500">
                SpeechGenie
              </span>
            </Link>
            <span className="text-[10px] text-zinc-450 dark:text-zinc-500 pl-11 font-medium tracking-wide mt-0.5 select-none">
              telegram: @caramencafe
            </span>
          </div>

          {/* Navigation Links for Admins/Users */}
          {user && profile && profile.role !== "guest" && (
            <div className="hidden md:flex items-center gap-1.5 bg-zinc-100/50 dark:bg-zinc-900/50 p-1 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50">
              <Link
                href="/"
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  pathname === "/"
                    ? "bg-blue-600 text-white shadow"
                    : "text-zinc-650 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-850"
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                Speech Studio
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    pathname === "/admin"
                      ? "bg-blue-600 text-white shadow"
                      : "text-zinc-650 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-850"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Manage Roles
                </Link>
              )}
            </div>
          )}

          {/* User profile / actions */}
          <div className="flex items-center gap-3">
            {user && profile ? (
              <div className="flex items-center gap-3 bg-zinc-100/30 dark:bg-zinc-900/30 pl-3 pr-1 py-1 rounded-full border border-zinc-200/40 dark:border-zinc-800/40">
                {/* Profile info */}
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {profile.displayName}
                  </div>
                  <div className="text-[9px] text-zinc-400 dark:text-zinc-550 font-semibold uppercase tracking-wider mt-0.5">
                    {profile.role}
                  </div>
                </div>

                {/* Avatar */}
                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-sm border border-blue-200/20">
                  {initial}
                </div>

                {/* Mobile Admin links */}
                {isAdmin && (
                  <div className="flex md:hidden gap-1">
                    <Link
                      href="/"
                      className={`p-1.5 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-800 ${
                        pathname === "/" ? "text-blue-500" : "text-zinc-400"
                      }`}
                      title="Speech Studio"
                    >
                      <Volume2 className="w-4 h-4" />
                    </Link>
                    <Link
                      href="/admin"
                      className={`p-1.5 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-800 ${
                        pathname === "/admin" ? "text-blue-500" : "text-zinc-400"
                      }`}
                      title="Manage Roles"
                    >
                      <Users className="w-4 h-4" />
                    </Link>
                  </div>
                )}

                {/* Logout Button */}
                <button
                  onClick={handleLogout}
                  className="p-1.5 text-zinc-450 hover:text-red-500 dark:text-zinc-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-full transition-colors cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              !loading && (
                <button
                  onClick={() => setIsDonateOpen(true)}
                  className="group relative flex items-center gap-2 px-5 py-2.5 rounded-full font-medium text-white shadow-lg overflow-hidden transition-all hover:scale-105 active:scale-95"
                >
                  <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-500 bg-[length:200%_auto] animate-gradient" />
                  <div className="relative flex items-center gap-2">
                    <Coffee className="w-4 h-4" />
                    <span className="text-sm font-semibold">Buy me a coffee</span>
                  </div>
                </button>
              )
            )}
          </div>
        </div>
      </header>

      <DonateModal isOpen={isDonateOpen} onClose={() => setIsDonateOpen(false)} />
    </>
  );
}
