"use client";

import { useState } from "react";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { Sparkles, Loader2, Mail, Lock, User, KeyRound } from "lucide-react";
import { app } from "../lib/firebase";

const auth = getAuth(app);

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    const name = username.trim();
    if (!name) {
      setErrorMsg("Please enter a username");
      setIsLoading(false);
      return;
    }

    const syntheticEmail = `${name.toLowerCase()}@speechgenie.local`;

    try {
      if (isSignUp) {
        // Create user
        const credential = await createUserWithEmailAndPassword(auth, syntheticEmail, password);
        // Set display name in Auth
        await updateProfile(credential.user, { displayName: name });
        
        // Force profile creation via backend API
        const token = await credential.user.getIdToken();
        const res = await fetch("/api/auth/profile", {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });
        if (!res.ok) {
          throw new Error("Failed to initialize user profile on backend");
        }
      } else {
        // Sign In
        const credential = await signInWithEmailAndPassword(auth, syntheticEmail, password);
        
        // Update/fetch profile in backend
        const token = await credential.user.getIdToken();
        await fetch("/api/auth/profile", {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });
      }
    } catch (err: any) {
      console.error(err);
      let message = err.message || "An authentication error occurred";
      if (message.includes("auth/invalid-credential") || message.includes("auth/wrong-password") || message.includes("auth/user-not-found")) {
        message = "Incorrect username or password. Please try again.";
      } else if (message.includes("auth/email-already-in-use")) {
        message = "This username is already taken.";
      } else if (message.includes("auth/weak-password")) {
        message = "Password should be at least 6 characters long.";
      }
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto px-4 animate-fade-in relative z-10">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-full blur-[80px] -z-10" />

      <div className="bg-white/80 dark:bg-zinc-900/85 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-zinc-200/50 dark:border-zinc-800/50 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
        
        <div className="text-center mb-8">
          <div className="inline-flex p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 mb-4">
             <KeyRound className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-white flex items-center justify-center gap-2">
            {isSignUp ? "Create an Account" : "Welcome Back"} <Sparkles className="text-blue-500 w-5 h-5 animate-pulse" />
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 font-medium">
            {isSignUp ? "Sign up to start creating realistic text-to-speech audiobooks" : "Sign in to access SpeechGenie studio"}
          </p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/20 text-red-800 dark:text-red-300 rounded-xl text-xs font-semibold leading-relaxed border border-red-200 dark:border-red-900/30">
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-650 dark:text-zinc-400">Username</label>
            <div className="relative">
              <input
                type="text"
                required
                placeholder="Enter username..."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-850 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 text-sm font-medium transition-all"
              />
              <User className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-400" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-650 dark:text-zinc-400">Password</label>
            <div className="relative">
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-850 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 text-sm font-medium transition-all"
              />
              <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-400" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:opacity-95 text-white font-bold text-sm shadow-md active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer mt-6"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : isSignUp ? "Create Account" : "Sign In"}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-zinc-200/50 dark:border-zinc-800/50 text-center text-xs text-zinc-500 dark:text-zinc-400 font-semibold select-none">
          {isSignUp ? "Already have an account?" : "Don't have an account yet?"}{" "}
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg("");
            }}
            className="text-blue-500 hover:underline font-bold focus:outline-none cursor-pointer"
          >
            {isSignUp ? "Sign In" : "Sign Up"}
          </button>
        </div>
      </div>
    </div>
  );
}
