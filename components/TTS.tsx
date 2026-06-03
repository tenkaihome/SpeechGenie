"use client";

import { useEffect, useState, useRef } from "react";
import { Play, Square, Settings2, Sparkles, Volume2, Pause, Download, Loader2, Music, ChevronLeft, ChevronRight, BookOpen } from "lucide-react";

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

  // Audiobook state
  const [audiobookPages, setAudiobookPages] = useState<string[]>([]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [isAudiobookMode, setIsAudiobookMode] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [documentTitle, setDocumentTitle] = useState("");
  const [isLoadingDocument, setIsLoadingDocument] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isGeneratingFullBook, setIsGeneratingFullBook] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const cancelGenerationRef = useRef(false);

  // Refs to avoid stale closures in SpeechSynthesis event handlers
  const autoAdvanceRef = useRef(autoAdvance);
  const isAudiobookModeRef = useRef(isAudiobookMode);
  const currentPageIndexRef = useRef(currentPageIndex);
  const audiobookPagesRef = useRef(audiobookPages);

  useEffect(() => { autoAdvanceRef.current = autoAdvance; }, [autoAdvance]);
  useEffect(() => { isAudiobookModeRef.current = isAudiobookMode; }, [isAudiobookMode]);
  useEffect(() => { currentPageIndexRef.current = currentPageIndex; }, [currentPageIndex]);
  useEffect(() => { audiobookPagesRef.current = audiobookPages; }, [audiobookPages]);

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

  const speakText = (textToSpeak: string) => {
    if (!textToSpeak.trim()) return;

    window.speechSynthesis.cancel();
    setProgress(0);
    setPlayerState("loading");

    // Safari/Chrome Bug Workaround: changing pitch/rate can brick the TTS engine until it's "reset".
    if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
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

      if (isAudiobookModeRef.current && autoAdvanceRef.current) {
        const nextIndex = currentPageIndexRef.current + 1;
        if (nextIndex < audiobookPagesRef.current.length) {
          setTimeout(() => {
            handlePageChange(nextIndex, true);
          }, 800);
        }
      }
    };
    utterance.onerror = (e: any) => {
      if (e.error === 'canceled' || e.error === 'interrupted') return;
      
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
        const textLength = textToSpeak.length;
        const newProgress = Math.min(100, Math.floor((charIndex / textLength) * 105));
        setProgress(Math.min(100, newProgress));
      }
    };

    setTimeout(() => {
       window.speechSynthesis.speak(utterance);
    }, 100);
  };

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

    speakText(text);
  };

  const handleStop = () => {
    window.speechSynthesis.cancel();
    setPlayerState("idle");
    setProgress(0);
  };

  const handlePageChange = (index: number, startPlaying: boolean = false) => {
    if (index < 0 || index >= audiobookPagesRef.current.length) return;

    window.speechSynthesis.cancel();
    setPlayerState("idle");
    setProgress(0);

    setCurrentPageIndex(index);
    const pageText = audiobookPagesRef.current[index];
    setText(pageText);

    if (startPlaying) {
      setTimeout(() => {
        speakText(pageText);
      }, 200);
    }
  };

  const chunkText = (fullText: string, maxChunkSize: number = 1500): string[] => {
    const paragraphs = fullText.split(/\n+/);
    const chunks: string[] = [];
    let currentChunk = "";

    for (const para of paragraphs) {
      const trimmedPara = para.trim();
      if (!trimmedPara) continue;

      if (trimmedPara.length > maxChunkSize) {
        if (currentChunk) {
          chunks.push(currentChunk.trim());
          currentChunk = "";
        }

        const sentences = trimmedPara.match(/[^.!?]+[.!?]+(?:\s|$)/g) || [trimmedPara];
        for (const sentence of sentences) {
          const trimmedSentence = sentence.trim();
          if (!trimmedSentence) continue;

          if ((currentChunk + " " + trimmedSentence).length > maxChunkSize) {
            if (currentChunk) {
              chunks.push(currentChunk.trim());
            }
            currentChunk = trimmedSentence;
          } else {
            currentChunk = currentChunk ? currentChunk + " " + trimmedSentence : trimmedSentence;
          }
        }
      } else {
        if ((currentChunk + "\n\n" + trimmedPara).length > maxChunkSize) {
          if (currentChunk) {
            chunks.push(currentChunk.trim());
          }
          currentChunk = trimmedPara;
        } else {
          currentChunk = currentChunk ? currentChunk + "\n\n" + trimmedPara : trimmedPara;
        }
      }
    }

    if (currentChunk) {
      chunks.push(currentChunk.trim());
    }

    return chunks.length > 0 ? chunks : [fullText];
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsLoadingDocument(true);
    setDocumentTitle(file.name);
    
    try {
      let extractedText = "";
      if (file.name.endsWith(".txt")) {
        const reader = new FileReader();
        extractedText = await new Promise<string>((resolve, reject) => {
          reader.onload = (event) => resolve((event.target?.result as string) || "");
          reader.onerror = (err) => reject(err);
          reader.readAsText(file);
        });
      } else if (file.name.endsWith(".pdf") || file.name.endsWith(".docx")) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/extract-text", {
          method: "POST",
          body: formData,
        });
        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || "Failed to extract text");
        }
        const data = await res.json();
        extractedText = data.text;
      } else {
        alert("Unsupported file format. Please upload .txt, .pdf, or .docx files.");
        setIsLoadingDocument(false);
        return;
      }

      if (!extractedText.trim()) {
        throw new Error("No readable text found in file.");
      }

      const pages = chunkText(extractedText, 1500);
      setAudiobookPages(pages);
      setCurrentPageIndex(0);
      setIsAudiobookMode(true);
      setText(pages[0]);
      
      window.speechSynthesis.cancel();
      setPlayerState("idle");
      setProgress(0);
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Error processing document file.");
    } finally {
      setIsLoadingDocument(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDownload = async () => {
    if (!text.trim()) return;
    setIsDownloading(true);

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          text,
          lang: selectedVoice?.lang || 'en'
        }),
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

  const handleDownloadFullBook = async () => {
    if (audiobookPages.length === 0) return;
    setIsGeneratingFullBook(true);
    setGenerationProgress(0);
    cancelGenerationRef.current = false;

    const totalPages = audiobookPages.length;
    const buffers: ArrayBuffer[] = [];

    try {
      for (let i = 0; i < totalPages; i++) {
        if (cancelGenerationRef.current) {
          console.log("Generation cancelled by user");
          break;
        }

        const pageText = audiobookPages[i];
        if (!pageText.trim()) {
          setGenerationProgress(i + 1);
          continue;
        }

        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            text: pageText,
            lang: selectedVoice?.lang || 'en'
          }),
        });

        if (!response.ok) {
          throw new Error(`Failed to generate speech for page ${i + 1}`);
        }

        const arrayBuffer = await response.arrayBuffer();
        buffers.push(arrayBuffer);
        setGenerationProgress(i + 1);

        // Wait 300ms between requests to respect API rate limits
        await new Promise((resolve) => setTimeout(resolve, 300));
      }

      if (cancelGenerationRef.current) {
        return;
      }

      if (buffers.length === 0) {
        throw new Error("No speech audio was generated.");
      }

      const totalLength = buffers.reduce((acc, buf) => acc + buf.byteLength, 0);
      const combinedArray = new Uint8Array(totalLength);
      let offset = 0;
      for (const buf of buffers) {
        combinedArray.set(new Uint8Array(buf), offset);
        offset += buf.byteLength;
      }

      const blob = new Blob([combinedArray], { type: 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = documentTitle.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9-_]/g, "_");
      a.download = `${safeName || "speechgenie"}_full_audiobook.mp3`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error: any) {
      console.error(error);
      alert(error.message || "Failed to generate full audiobook.");
    } finally {
      setIsGeneratingFullBook(false);
      setGenerationProgress(0);
    }
  };

  const handleCancelGeneration = () => {
    cancelGenerationRef.current = true;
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
              <span className="flex items-center gap-2">
                {isAudiobookMode ? (
                  <span className="flex items-center gap-2 text-blue-500 font-semibold"><BookOpen className="w-4 h-4" /> Audiobook Player</span>
                ) : (
                  <span className="flex items-center gap-2"><Volume2 className="w-4 h-4" /> What should I say?</span>
                )}
              </span>
              <div className="flex items-center gap-3">
                {isLoadingDocument && (
                  <span className="flex items-center gap-1.5 text-xs text-blue-500 font-semibold animate-pulse">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Processing document...
                  </span>
                )}
                {!isAudiobookMode && (
                  <label className="flex items-center gap-1.5 text-xs text-zinc-650 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-3 py-1 rounded-full cursor-pointer transition-colors font-semibold border border-zinc-200 dark:border-zinc-800">
                    <input
                      type="file"
                      accept=".txt,.pdf,.docx"
                      onChange={handleFileUpload}
                      className="hidden"
                      ref={fileInputRef}
                      disabled={isLoadingDocument}
                    />
                    <span>Import Book (.txt, .pdf, .docx)</span>
                  </label>
                )}
                <span className="text-xs text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-full">{text.length} chars</span>
              </div>
            </label>
            
            {isAudiobookMode ? (
              <div className="w-full min-h-[220px] max-h-[360px] p-5 rounded-2xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 flex flex-col justify-between shadow-inner relative select-text">
                {/* Audiobook Header Info */}
                <div className="flex items-center justify-between border-b border-zinc-200/50 dark:border-zinc-800/50 pb-3 mb-4 shrink-0">
                  <div className="flex items-center gap-2 overflow-hidden mr-4">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate text-sm">
                      📖 {documentTitle}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full shrink-0">
                    Page {currentPageIndex + 1} of {audiobookPages.length}
                  </span>
                </div>

                {/* Audiobook Text Content */}
                <div className="flex-1 overflow-y-auto text-zinc-750 dark:text-zinc-300 text-base md:text-lg leading-relaxed mb-4 pr-1 scrollbar-thin font-serif">
                  {text}
                </div>

                {/* Audiobook Page controls */}
                <div className="flex flex-wrap items-center gap-3 border-t border-zinc-200/50 dark:border-zinc-800/50 pt-4 shrink-0 text-zinc-600 dark:text-zinc-400">
                  <div className="flex items-center gap-1 bg-zinc-200/50 dark:bg-zinc-800/50 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800">
                    <button
                      onClick={() => handlePageChange(currentPageIndex - 1)}
                      disabled={currentPageIndex === 0}
                      className="p-1.5 rounded hover:bg-zinc-355 dark:hover:bg-zinc-700 disabled:opacity-30 transition-colors cursor-pointer"
                      title="Previous Page"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono px-2 font-semibold select-none">
                      {currentPageIndex + 1} / {audiobookPages.length}
                    </span>
                    <button
                      onClick={() => handlePageChange(currentPageIndex + 1)}
                      disabled={currentPageIndex === audiobookPages.length - 1}
                      className="p-1.5 rounded hover:bg-zinc-355 dark:hover:bg-zinc-700 disabled:opacity-30 transition-colors cursor-pointer"
                      title="Next Page"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors select-none">
                    <input
                      type="checkbox"
                      checked={autoAdvance}
                      onChange={(e) => setAutoAdvance(e.target.checked)}
                      className="w-4 h-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-500 accent-blue-500 cursor-pointer"
                    />
                    <span>Auto-Play Next Page</span>
                  </label>

                  <div className="flex-1" />

                  <button
                    onClick={() => {
                      setIsAudiobookMode(false);
                      setAudiobookPages([]);
                      setCurrentPageIndex(0);
                      setText("Welcome to SpeechGenie. Type something here and let me read it for you! We have restored your favorite settings, so you can freely choose the voice, change the speed, and adjust the pitch exactly as you want.");
                      handleStop();
                    }}
                    className="text-xs font-semibold text-red-650 hover:text-red-500 dark:text-red-400 dark:hover:text-red-300 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 cursor-pointer"
                  >
                    Exit Audiobook
                  </button>
                </div>
              </div>
            ) : (
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full h-52 p-5 rounded-2xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all resize-none shadow-inner text-lg leading-relaxed placeholder:text-zinc-400"
                placeholder="Type your English text here..."
              />
            )}

              {/* Advanced Player UI */}
              {isGeneratingFullBook ? (
                <div className="bg-zinc-100/50 dark:bg-zinc-800/50 rounded-2xl p-5 border border-zinc-200 dark:border-zinc-700/50 flex flex-col sm:flex-row items-center justify-between gap-4 animate-pulse">
                  <div className="flex items-center gap-3">
                    <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                    <div className="text-left">
                      <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Generating Full Audiobook...</div>
                      <div className="text-xs text-zinc-500">Processing page {generationProgress} of {audiobookPages.length}</div>
                    </div>
                  </div>
                  <div className="flex-1 w-full max-w-[200px] bg-zinc-200 dark:bg-zinc-700 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-blue-600 h-full transition-all duration-300"
                      style={{ width: `${Math.round((generationProgress / audiobookPages.length) * 100)}%` }}
                    />
                  </div>
                  <button
                    onClick={handleCancelGeneration}
                    className="px-4 py-1.5 text-xs font-semibold text-red-650 hover:text-red-500 dark:text-red-400 dark:hover:text-red-300 border border-red-200 dark:border-red-900/50 bg-white dark:bg-zinc-900 rounded-lg shadow-sm hover:shadow active:scale-95 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="bg-zinc-100/50 dark:bg-zinc-800/50 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-700/50">
                  <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4 pl-1">
                     <Music className="w-4 h-4 text-blue-600 dark:text-blue-400" /> {isAudiobookMode ? "Audiobook Player" : "Speech Player"}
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
                       className="flex items-center justify-center gap-2 py-2 px-5 rounded-xl bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-semibold transition-all shadow-sm active:scale-95 disabled:opacity-50 text-sm cursor-pointer"
                     >
                       {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                       {isAudiobookMode ? "Download Page" : "Download MP3"}
                     </button>

                     {isAudiobookMode && (
                       <button
                         onClick={handleDownloadFullBook}
                         disabled={isDownloading || audiobookPages.length === 0}
                         className="flex items-center justify-center gap-2 py-2 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:opacity-95 text-white font-semibold transition-all shadow-md active:scale-95 disabled:opacity-50 text-sm cursor-pointer"
                       >
                         <Sparkles className="w-4 h-4" />
                         Download Full Book
                       </button>
                     )}
                  </div>
                </div>
              )}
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
