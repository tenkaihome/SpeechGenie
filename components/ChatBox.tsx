"use client";

import { useEffect, useState, useRef } from "react";
import { MessageSquare, X, Send, Bot, Loader2, ArrowLeft, LogOut, Users, Trash2 } from "lucide-react";
import { db } from "../lib/firebase";
import { ref, push, onValue, serverTimestamp, get, update, remove } from "firebase/database";

interface Message {
  id: string;
  text: string;
  sender: "user" | "admin" | "system";
  timestamp: number;
}

export default function ChatBox() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  // Admin logic
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [adminSessions, setAdminSessions] = useState<{ id: string; lastActive?: number }[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [readTimestamps, setReadTimestamps] = useState<Record<string, number>>({});

  const [hasUnread, setHasUnread] = useState(false);
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
    if (isOpen) {
       setHasUnread(false);
    }
  }, [isOpen]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check local storage for admin status
    if (localStorage.getItem("adminMode_tts1") === "true") {
      setIsAdminMode(true);
    }

    let currentSession = localStorage.getItem("chat_session_id");
    if (!currentSession) {
      currentSession = "guest_" + Math.random().toString(36).substring(2, 9);
      localStorage.setItem("chat_session_id", currentSession);
    }
    setSessionId(currentSession);
  }, []);

  // Normal chat view listener
  useEffect(() => {
    const activeId = isAdminMode ? selectedSessionId : sessionId;
    if (!activeId) return;

    const chatRef = ref(db, `chats/${activeId}/messages`);
    
    // Seed welcome message for non-admin on first view
    if (!isAdminMode) {
        get(chatRef).then((snapshot) => {
          if (!snapshot.exists()) {
            push(chatRef, {
              text: "Hello! How can I help you regarding our Text-to-Speech app?",
              sender: "system",
              timestamp: serverTimestamp(),
            });
          }
        }).catch(err => {
          console.warn("Firebase Chat welcome seed skipped (permission rules):", err.message);
        });
    }

    const unsubscribe = onValue(chatRef, (snapshot) => {
      if (snapshot.exists()) {
        const msgs: Message[] = [];
        snapshot.forEach((childNode) => {
          msgs.push({ id: childNode.key, ...childNode.val() });
        });
        
        setMessages(prev => {
           if (!isOpenRef.current && prev.length > 0 && msgs.length > prev.length) {
              setHasUnread(true);
           }
           return msgs;
        });
        
        setTimeout(() => {
            scrollRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      } else {
        setMessages([]);
      }
    }, (error) => {
      console.warn("Firebase Chat listener permission denied:", error.message);
    });

    return () => unsubscribe();
  }, [sessionId, isAdminMode, selectedSessionId]);

  // Track read timestamps for admin
  useEffect(() => {
      if (isAdminMode && selectedSessionId && isOpen) {
          setReadTimestamps(prev => ({ ...prev, [selectedSessionId]: Date.now() + 1000 }));
      }
  }, [isAdminMode, selectedSessionId, isOpen, messages]);

  // Admin list listener
  useEffect(() => {
    if (isAdminMode && !selectedSessionId) {
      const chatsRef = ref(db, 'chats');
      const unsubscribe = onValue(chatsRef, (snapshot) => {
         if (snapshot.exists()) {
            const sessions: any[] = [];
            snapshot.forEach(child => {
               const val = child.val();
               const lastActive = val.lastActive || 0;
               sessions.push({ id: child.key, lastActive });
               
               // Show dot on toggle immediately if an admin session bumps and chat is closed
               if (!isOpenRef.current && lastActive > (readTimestamps[child.key] || 0) && lastActive > Date.now() - 10000) {
                   setHasUnread(true);
               }
            });
            sessions.sort((a,b) => b.lastActive - a.lastActive);
            setAdminSessions(sessions);
         } else {
            setAdminSessions([]);
         }
      }, (error) => {
         console.warn("Firebase sessions listener permission denied:", error.message);
      });
      return () => unsubscribe();
    }
  }, [isAdminMode, selectedSessionId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const textToSend = inputText.trim();
    if (!textToSend) return;

    // Login hook
    if (!isAdminMode && textToSend === "/iamadmin30345") {
        setIsAdminMode(true);
        localStorage.setItem("adminMode_tts1", "true");
        setInputText("");
        setIsOpen(true);
        return;
    }

    const activeId = isAdminMode ? selectedSessionId : sessionId;
    if (!activeId) return;

    setInputText("");
    setIsLoading(true);

    try {
      const chatRef = ref(db, `chats/${activeId}/messages`);
      await push(chatRef, {
        text: textToSend,
        sender: isAdminMode ? "admin" : "user",
        timestamp: serverTimestamp(),
      });
      
      const sessionDataRef = ref(db, `chats/${activeId}`);
      await update(sessionDataRef, { lastActive: serverTimestamp() });
      
    } catch (e) {
      console.error(e);
    } finally {
        setIsLoading(false);
    }
  };

  const handleLogoutAdmin = () => {
      setIsAdminMode(false);
      setSelectedSessionId(null);
      localStorage.removeItem("adminMode_tts1");
  };

  const handleDeleteSession = async (e: React.MouseEvent, sid: string) => {
      e.stopPropagation();
      if (!confirm("Are you sure you want to delete this chat session?")) return;
      try {
          await remove(ref(db, `chats/${sid}`));
          if (selectedSessionId === sid) {
             setSelectedSessionId(null);
          }
      } catch (err) {
          console.error("Failed to delete chat", err);
      }
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end pointer-events-none">
      
      {/* Chat Window */}
      <div 
        className={`pointer-events-auto bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl w-[350px] overflow-hidden flex flex-col transition-all duration-300 transform origin-bottom-right
        ${isOpen ? "opacity-100 scale-100 mb-4 h-[500px]" : "opacity-0 scale-50 max-h-0 min-h-0 pointer-events-none"}`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-cyan-500 p-4 shrink-0 flex items-center justify-between text-white rounded-t-3xl">
          <div className="flex items-center gap-2">
            {isAdminMode && selectedSessionId ? (
              <button onClick={() => setSelectedSessionId(null)} className="hover:bg-white/20 rounded-full p-1 transition-colors">
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
                <Bot className="w-5 h-5 bg-white/20 p-1 rounded-full" />
            )}
            <h3 className="font-semibold text-sm">
                {isAdminMode && !selectedSessionId ? "Admin - Active Chats" : 
                 isAdminMode && selectedSessionId ? "Chat Support" : "Support Chat"}
            </h3>
          </div>
          <div className="flex items-center gap-1">
             {isAdminMode && !selectedSessionId && (
                <button onClick={handleLogoutAdmin} className="hover:bg-white/20 rounded-full p-1.5 transition-colors mr-1 group relative" title="Logout Admin">
                    <LogOut className="w-4 h-4" />
                </button>
             )}
            <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 rounded-full p-1 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Admin List View */}
        {isAdminMode && !selectedSessionId ? (
            <div className="flex-1 overflow-y-auto bg-zinc-50 dark:bg-black p-3 flex flex-col gap-2 relative">
               {adminSessions.length === 0 && (
                   <div className="text-center p-6 text-sm text-zinc-500 dark:text-zinc-400">No active chat sessions found.</div>
               )}
               {adminSessions.map(session => {
                   const isUnread = session.lastActive ? session.lastActive > (readTimestamps[session.id] || 0) : false;
                   return (
                   <div 
                     key={session.id} 
                     onClick={() => setSelectedSessionId(session.id)}
                     className="p-3 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl cursor-pointer hover:border-blue-500 dark:hover:border-blue-500/50 hover:shadow-md transition-all flex items-center justify-between group/session"
                   >
                     <div className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-3 w-full overflow-hidden">
                       <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                         <Users className="w-4 h-4" />
                       </div>
                       {isUnread && <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shrink-0" />}
                       <span className="truncate flex-1">{session.id.substring(0, 16)}...</span>
                     </div>
                     <button 
                        onClick={(e) => handleDeleteSession(e, session.id)}
                        className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-full transition-colors opacity-0 group-hover/session:opacity-100 shrink-0"
                        title="Delete chat"
                     >
                        <Trash2 className="w-4 h-4" />
                     </button>
                   </div>
                   );
               })}
            </div>
        ) : (
            // Messages View (User or Admin selected single session)
            <>
                <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-zinc-50 dark:bg-black w-full relative">
                {messages.map((m) => {
                    // Logic to show blue bubble if sent by CURRENT view role
                    const isOwnMessage = isAdminMode ? m.sender === "admin" : m.sender === "user";
                    return (
                        <div key={m.id} className={`flex ${isOwnMessage ? "justify-end" : "justify-start"} w-full`}>
                            <div 
                            className={`max-w-[85%] rounded-2xl p-3 text-sm 
                            ${isOwnMessage 
                                ? "bg-blue-600 text-white rounded-br-sm shadow-md" 
                                : "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-bl-sm border border-zinc-100 dark:border-zinc-700 shadow-sm"}`}
                            >
                            {m.text}
                            </div>
                        </div>
                    )
                })}
                <div ref={scrollRef} className="h-1 shrink-0" />
                </div>

                <form onSubmit={handleSend} className="p-3 shrink-0 bg-white dark:bg-zinc-900 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
                    <input
                        type="text"
                        className="flex-1 text-sm outline-none px-4 py-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border focus:border-blue-500/50 dark:focus:border-blue-500/50 border-transparent transition-colors"
                        placeholder={isAdminMode ? "Reply to user..." : "Type a message..."}
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        disabled={isLoading}
                    />
                    <button 
                        type="submit" 
                        disabled={isLoading || !inputText.trim()}
                        className="bg-blue-600 text-white p-2.5 rounded-full transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:scale-100 shadow-md flex-shrink-0"
                    >
                        {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </button>
                </form>
            </>
        )}
      </div>

      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="pointer-events-auto h-14 w-14 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full flex items-center justify-center text-white shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1 active:scale-95 z-50 group"
      >
        <div className={`transition-transform duration-300 absolute ${isOpen ? "rotate-90 scale-0" : "rotate-0 scale-100"}`}>
            <MessageSquare className="w-6 h-6 animate-pulse group-hover:animate-none" />
        </div>
        <div className={`transition-transform duration-300 absolute ${isOpen ? "rotate-0 scale-100" : "-rotate-90 scale-0"}`}>
            <X className="w-6 h-6" />
        </div>
        {!isOpen && hasUnread && (
            <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-red-500 border-2 border-white dark:border-black rounded-full animate-bounce" />
        )}
      </button>

    </div>
  );
}
