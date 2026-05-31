"use client";

import React, { useState, useEffect } from "react";
import { 
  Volume2, 
  Mic, 
  Sun, 
  Moon, 
  Cpu, 
  Info,
  ExternalLink,
  Sparkles
} from "lucide-react";
import TextToSpeech from "@/components/TextToSpeech";
import SpeechToText from "@/components/SpeechToText";

export default function Home() {
  const [activeTab, setActiveTab] = useState<"tts" | "stt">("tts");
  const [isDark, setIsDark] = useState(true);

  // Sync dark mode class with HTML tag
  useEffect(() => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDark]);

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col transition-colors duration-500 bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      
      {/* Background Glowing Ambient Orbs */}
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-teal-500/10 dark:bg-teal-500/5 blur-[120px] pointer-events-none animate-pulse-slow" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-purple-600/10 dark:bg-purple-500/5 blur-[120px] pointer-events-none animate-pulse-slow [animation-delay:1.5s]" />

      {/* Header Container */}
      <header className="w-full max-w-6xl mx-auto px-4 py-6 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-900/80 backdrop-blur-sm z-10">
        <div className="flex items-center gap-3">
          {/* Logo Icon */}
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-teal-500/10">
            <Cpu className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-teal-600 to-indigo-600 dark:from-teal-400 dark:to-purple-400 bg-clip-text text-transparent">
              منصة الصوت الذكي
            </h1>
            <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 tracking-wider block -mt-1 font-mono uppercase">
              Smart Voice Platform
            </span>
          </div>
        </div>

        {/* Action Panel (Theme Switcher) */}
        <button
          onClick={() => setIsDark(!isDark)}
          className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 text-slate-600 dark:text-slate-300 hover:text-teal-500 dark:hover:text-teal-400 hover:scale-105 active:scale-95 transition-all shadow-sm cursor-pointer"
          title={isDark ? "الوضع المضيء" : "الوضع الداكن"}
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Main Core Dashboard Workspace */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-10 z-10 flex flex-col justify-start">
        
        {/* Title Tagline */}
        <div className="text-center mb-10 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-teal-500/10 dark:bg-teal-400/5 border border-teal-500/20 rounded-full text-teal-600 dark:text-teal-400 text-xs font-semibold select-none animate-fadeIn">
            <Sparkles className="w-3.5 h-3.5" />
            <span>مدعوم بالكامل بذكاء Google AI الاصطناعي</span>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl text-slate-900 dark:text-white">
            تحويل الصوتيات الذكي الفوري
          </h2>
          <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
            المنصة الاحترافية المتكاملة لتحويل النصوص إلى كلام طبيعي عالي الجودة وتدوين التسجيلات الصوتية بدقة متناهية ودعم كامل للهجات العربية المحلية.
          </p>
        </div>

        {/* Tab Controllers Card */}
        <div className="w-full bg-white/70 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-900/80 rounded-[32px] backdrop-blur-xl shadow-xl overflow-hidden p-6 md:p-8 space-y-8">
          
          {/* Tabs Selector */}
          <div className="grid grid-cols-2 p-1.5 bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200/60 dark:border-slate-800 max-w-md mx-auto">
            
            {/* Tab: TTS */}
            <button
              onClick={() => setActiveTab("tts")}
              className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                activeTab === "tts"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-md border border-slate-200/50 dark:border-slate-800"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Volume2 className={`w-4 h-4 transition-transform ${activeTab === "tts" ? "scale-110" : ""}`} />
              <span>تحويل النص إلى صوت (TTS)</span>
            </button>

            {/* Tab: STT */}
            <button
              onClick={() => setActiveTab("stt")}
              className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                activeTab === "stt"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-md border border-slate-200/50 dark:border-slate-800"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Mic className={`w-4 h-4 transition-transform ${activeTab === "stt" ? "scale-110" : ""}`} />
              <span>تحويل الصوت إلى نص (STT)</span>
            </button>
          </div>

          {/* Tab Workspaces */}
          <div className="transition-all duration-300">
            {activeTab === "tts" ? <TextToSpeech /> : <SpeechToText />}
          </div>
        </div>
      </main>

      {/* Footer Branding */}
      <footer className="w-full border-t border-slate-200/60 dark:border-slate-900/60 py-6 text-center text-xs text-slate-400 dark:text-slate-500 backdrop-blur-sm z-10 mt-auto flex flex-col sm:flex-row items-center justify-between max-w-6xl mx-auto px-4 gap-3">
        <p>صنع بكل حب بالاعتماد على منظومة **Google AI Studio** و **ElevenLabs** © 2026</p>
        <div className="flex gap-4">
          <a
            href="https://aistudio.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-teal-500 transition-colors flex items-center gap-1 font-semibold"
          >
            <span>Google AI Studio</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span>•</span>
          <a
            href="https://elevenlabs.io"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-teal-500 transition-colors flex items-center gap-1 font-semibold"
          >
            <span>ElevenLabs</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </footer>
    </div>
  );
}
