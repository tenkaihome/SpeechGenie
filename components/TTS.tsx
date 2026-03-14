"use client";

import { useEffect, useState, useRef } from "react";
import { Play, Square, Settings2, Sparkles, Volume2, Pause, Download, Loader2, Music } from "lucide-react";

export default function TTS() {
  const [text, setText] = useState("Welcome to SpeechGenie. Type something here and let me read it for you! We have restored your favorite settings, so you can freely choose the voice, change the speed, and adjust the pitch exactly as you want.");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);

  // Player state
  const [playerState, setPlayerState] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const [progress, setProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Rest stops when settings change to prevent getting stuck
  useEffect(() => {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
    setPlayerState("idle");
    setProgress(0);
  }, [pitch, rate, selectedVoice]);

  useEffect(() => {
    const updateVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      const englishVoices = availableVoices.filter((v) => v.lang.startsWith("en-"));
      setVoices(englishVoices);
      if (englishVoices.length > 0 && !selectedVoice) {
        setSelectedVoice(englishVoices[0]);
      }
    };

    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [selectedVoice]);

  const handlePlayOrPause = () => {
    if (!text.trim()) return;
    if (playerState === "loading") return;

    if (playerState === "playing") {
      window.speechSynthesis.pause();
      return;
    }

    if (playerState === "paused") {
      window.speechSynthesis.resume();
      return;
    }

    // New play
    window.speechSynthesis.cancel();
    setProgress(0);
    setPlayerState("loading");

    // Safari/Chrome Bug Workaround: changing pitch/rate can brick the TTS engine until it's "reset".
    // We queue an empty utterance or cancel properly first to unstuck the state.
    if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utteranceRef.current = utterance; // Prevent GC on Chrome
    
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.rate = rate;
    utterance.pitch = pitch;

    utterance.onstart = () => setPlayerState("playing");
    utterance.onend = () => {
      setPlayerState("idle");
      setProgress(100);
      setTimeout(() => setProgress(0), 1000);
    };
    utterance.onerror = (e: any) => {
      // Ignore intentional cancellations
      if (e.error === 'canceled' || e.error === 'interrupted') return;
      
      // Synthesis-failed means the browser engine hung on the settings change
      if (e.error === 'synthesis-failed') {
          console.warn("Recovering from synthesis-failed engine freeze...");
          window.speechSynthesis.cancel();
      } else {
          console.error("SpeechSynthesis Error:", e.error || "Unknown error");
      }
      setPlayerState("idle");
    };
    utterance.onpause = () => setPlayerState("paused");
    utterance.onresume = () => setPlayerState("playing");

    utterance.onboundary = (event) => {
      if (event.name === "word") {
        const charIndex = event.charIndex;
        const textLength = text.length;
        const newProgress = Math.min(100, Math.floor((charIndex / textLength) * 100));
        setProgress(newProgress);
      }
    };

    // Minor delay to ensure state and canceling sets in properly
    setTimeout(() => {
       window.speechSynthesis.speak(utterance);
    }, 100); // slightly longer delay is often required to avoid synthesis-failed on mac/chrome
  };

  const handleStop = () => {
    window.speechSynthesis.cancel();
    setPlayerState("idle");
    setProgress(0);
  };

  const handleDownload = async () => {
    if (!text.trim()) return;
    setIsDownloading(true);

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) throw new Error("TTS generation failed");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "speechgenie-speech.mp3";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      alert("Oops! Could not generate the download file.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 md:py-12 relative animate-fade-in">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl h-[400px] bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-full blur-[100px] -z-10" />

      <div className="text-center mb-10">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-zinc-900 to-zinc-500 dark:from-white dark:to-zinc-500 mb-4 flex items-center justify-center gap-3">
          SpeechGenie Studio <Sparkles className="text-blue-500 w-8 h-8 animate-pulse" />
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto">
          Convert your text into highly realistic speech instantly. Try different voices, manage pitch & speed, and download your final audio.
        </p>
      </div>

      <div className="bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border border-zinc-200/50 dark:border-zinc-800/50 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative z-10">
            {/* Input & Player Section */}
            <div className="lg:col-span-2 space-y-6">
              <label className="flex items-center justify-between font-medium text-zinc-700 dark:text-zinc-300">
                <span className="flex items-center gap-2"><Volume2 className="w-4 h-4 text-blue-500" /> What should I say?</span>
                <span className="text-xs text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-full">{text.length} chars</span>
              </label>
              
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full h-52 p-5 rounded-2xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all resize-none shadow-inner text-lg leading-relaxed placeholder:text-zinc-400"
                placeholder="Type your English text here..."
              />

              {/* Advanced Player UI */}
              <div className="bg-zinc-100/50 dark:bg-zinc-800/50 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-700/50">
                 <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4 pl-1">
                    <Music className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Speech Player
                 </div>
                 
                 {/* Progress Bar */}
                 <div className="relative w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-700 mb-4 overflow-hidden">
                    <div 
                      className="absolute top-0 left-0 h-full bg-blue-500 transition-all duration-300 ease-linear rounded-full"
                      style={{ width: `${progress}%` }}
                    />
                 </div>

                 {/* Controls */}
                 <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex items-center gap-2 bg-white dark:bg-zinc-900 rounded-xl p-1 shadow-sm border border-zinc-200 dark:border-zinc-800 w-max mx-auto sm:mx-0">
                       <button
                         onClick={handlePlayOrPause}
                         disabled={playerState === "loading"}
                         className="flex items-center justify-center w-12 h-10 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors active:scale-95 disabled:opacity-50"
                       >
                         {playerState === "loading" ? <Loader2 className="w-5 h-5 animate-spin" /> :
                          playerState === "playing" ? <Pause className="w-5 h-5 fill-current" /> : 
                          <Play className="w-5 h-5 fill-current ml-1" />}
                       </button>
                       <button
                         onClick={handleStop}
                         disabled={playerState === "idle"}
                         className="flex items-center justify-center w-12 h-10 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 transition-colors active:scale-95 disabled:opacity-50"
                       >
                         <Square className="w-4 h-4 fill-current" />
                       </button>
                    </div>

                    <div className="flex-1" />

                    <button
                      onClick={handleDownload}
                      disabled={isDownloading || !text.trim()}
                      className="flex items-center justify-center gap-2 py-2 px-6 rounded-xl bg-gradient-to-r from-zinc-800 to-zinc-900 dark:from-zinc-100 dark:to-white hover:opacity-90 text-white dark:text-black font-semibold transition-all shadow-md active:scale-95 disabled:opacity-50"
                    >
                      {isDownloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                      Download MP3
                    </button>
                 </div>
              </div>
            </div>

            {/* Settings Section (Restored from V1) */}
            <div className="space-y-6 lg:pl-6 lg:border-l border-zinc-200 dark:border-zinc-800/50">
              <div className="flex items-center gap-2 font-medium text-zinc-700 dark:text-zinc-300 pb-2 border-b border-zinc-100 dark:border-zinc-800/50">
                <Settings2 className="w-4 h-4 text-blue-500" /> Voice Settings
              </div>

              <div className="space-y-3">
                <label className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Voice Profile</label>
                <div className="relative">
                  <select
                    className="w-full appearance-none p-3 pr-10 rounded-xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer text-sm font-medium"
                    value={selectedVoice?.name || ""}
                    onChange={(e) => {
                      const voice = voices.find((v) => v.name === e.target.value);
                      setSelectedVoice(voice || null);
                    }}
                  >
                    {voices.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                    {voices.length === 0 && <option>Loading voices...</option>}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                     <svg className="w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                     </svg>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-zinc-600 dark:text-zinc-400 font-medium">Speed</span>
                    <span className="font-mono text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded text-xs">{rate.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2"
                    step="0.1"
                    value={rate}
                    onChange={(e) => setRate(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 text-sm font-medium rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-zinc-600 dark:text-zinc-400 font-medium">Pitch</span>
                    <span className="font-mono text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded text-xs">{pitch.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={pitch}
                    onChange={(e) => setPitch(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>
              </div>
              
              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/50">
                <div className="p-4 bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 rounded-xl text-xs flex gap-3 leading-relaxed font-medium">
                  <div className="mt-0.5">💡</div> 
                  <div>
                    Voices, speed, and pitch control the live <b>Player Preview</b>. The <b>MP3 Download</b> uses a high-quality standard cloud voice.
                  </div>
                </div>
              </div>
            </div>
        </div>
      </div>
    </div>
  );
}
