"use client";

import React, { useState, useRef, useEffect } from "react";
import { 
  Volume2, 
  Sparkles, 
  Play, 
  Pause, 
  Download, 
  AlertCircle, 
  Loader2,
  RefreshCw
} from "lucide-react";

export default function TextToSpeech() {
  const [text, setText] = useState("");
  const [accent, setAccent] = useState("ar-XA");
  const [gender, setGender] = useState("FEMALE");
  const [tone, setTone] = useState("professional");
  
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Audio Player states
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const MAX_CHAR_COUNT = 2000;

  // Cleanup audio URL on unmount
  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  // Handle Play/Pause
  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(err => {
        console.error("Audio playback error:", err);
      });
    }
  };

  // Synchronize audio states
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  // Format seconds to MM:SS
  const formatTime = (secs: number) => {
    if (isNaN(secs)) return "00:00";
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  // Submit Text to Synthesis API
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    setError(null);
    setIsPlaying(false);
    setCurrentTime(0);
    
    // Revoke old URL if it exists
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: text.trim(),
          accent,
          gender,
          tone,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `خطأ في الاتصال بالخادم (${response.status})`);
      }

      // Read audio blob
      const audioBlob = await response.blob();
      const objectUrl = URL.createObjectURL(audioBlob);
      setAudioUrl(objectUrl);
      
      // Auto-load and play the audio
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.load();
          audioRef.current.play().catch(() => {
            // Auto play might be blocked by browser, ignore
          });
        }
      }, 100);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "حدث خطأ غير متوقع أثناء توليد الصوت.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Settings Card */}
      <form onSubmit={handleGenerate} className="space-y-6">
        {/* Text Input area */}
        <div className="relative group">
          <label className="block text-sm font-semibold mb-2 text-slate-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>أدخل النص المراد تحويله إلى صوت</span>
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_CHAR_COUNT))}
            placeholder="اكتب أو الصق النص هنا باللغة العربية أو الإنجليزية..."
            className="w-full h-44 px-5 py-4 bg-slate-900/60 border border-slate-800 rounded-2xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all duration-300 resize-none leading-relaxed text-lg backdrop-blur-md shadow-inner"
            required
          />
          <div className="absolute bottom-4 left-4 text-xs font-mono text-slate-400 bg-slate-950/80 px-2 py-1 rounded-md border border-slate-800 backdrop-blur-sm">
            {text.length} / {MAX_CHAR_COUNT}
          </div>
        </div>

        {/* Configurations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Accent/Dialect Dropdown */}
          <div className="flex flex-col">
            <label className="block text-xs font-semibold mb-2 text-slate-400">اختر اللهجة / اللغة</label>
            <select
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              className="px-4 py-3 bg-slate-900/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all cursor-pointer text-sm"
            >
              <option value="ar-XA">العربية الفصحى (Modern Standard)</option>
              <option value="ar-SA">العربية (اللهجة السعودية/الخليجية)</option>
              <option value="ar-EG">العربية (اللهجة المصرية)</option>
              <option value="ar-JO">العربية (اللهجة الشامية)</option>
              <option value="en-US">الإنجليزية الأمريكية (US English)</option>
              <option value="en-GB">الإنجليزية البريطانية (UK English)</option>
            </select>
          </div>

          {/* Gender selection */}
          <div className="flex flex-col">
            <label className="block text-xs font-semibold mb-2 text-slate-400">جنس الصوت</label>
            <div className="grid grid-cols-2 gap-2 bg-slate-900/50 p-1 rounded-xl border border-slate-800/80">
              <button
                type="button"
                onClick={() => setGender("FEMALE")}
                className={`py-2 rounded-lg text-xs font-medium transition-all ${
                  gender === "FEMALE"
                    ? "bg-gradient-to-r from-teal-500/20 to-purple-500/20 text-teal-300 border border-teal-500/30 shadow-md"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                أنثى (Female)
              </button>
              <button
                type="button"
                onClick={() => setGender("MALE")}
                className={`py-2 rounded-lg text-xs font-medium transition-all ${
                  gender === "MALE"
                    ? "bg-gradient-to-r from-teal-500/20 to-purple-500/20 text-teal-300 border border-teal-500/30 shadow-md"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                ذكر (Male)
              </button>
            </div>
          </div>

          {/* Tone Selector */}
          <div className="flex flex-col">
            <label className="block text-xs font-semibold mb-2 text-slate-400">أسلوب ونبرة الصوت (Tone)</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="px-4 py-3 bg-slate-900/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all cursor-pointer text-sm"
            >
              <option value="professional">احترافي ورسمي (Professional)</option>
              <option value="natural">طبيعي وتفاعلي (Natural)</option>
              <option value="narrative">سردي وقصصي (Narrator/Story)</option>
            </select>
          </div>
        </div>

        {/* Generate Button */}
        <button
          type="submit"
          disabled={loading || !text.trim()}
          className="w-full relative group overflow-hidden py-4 rounded-xl font-semibold text-white bg-gradient-to-r from-teal-500 via-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/20 transition-all duration-300 hover:scale-[1.01] hover:shadow-indigo-500/40 disabled:opacity-50 disabled:pointer-events-none disabled:scale-100 flex items-center justify-center gap-3 cursor-pointer text-base"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>جاري توليد الصوت الذكي...</span>
            </>
          ) : (
            <>
              <Volume2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span>توليد الصوت الآن</span>
            </>
          )}
          {/* Flowing background shine effect */}
          <div className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-[-25deg] translate-x-[-150%] group-hover:animate-gradient-flow duration-1000 transition-all" />
        </button>
      </form>

      {/* Error Message banner */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start gap-3 animate-shake">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="text-sm text-red-300 leading-relaxed font-medium">
            {error}
          </div>
        </div>
      )}

      {/* Embedded Custom Audio Player output */}
      {audioUrl && (
        <div className="p-6 bg-slate-900/40 border border-slate-800/80 rounded-3xl backdrop-blur-md shadow-lg space-y-5 animate-slideUp">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-400" />
              <span>الصوت الاصطناعي الجاهز</span>
            </h3>
            
            {/* Visual Specs Indicators */}
            <div className="flex gap-2">
              <span className="px-2.5 py-1 bg-slate-950/80 border border-slate-800 text-[10px] font-semibold text-teal-400 rounded-md font-sans">
                {accent === "ar-XA" ? "عربي فصحى" : accent === "ar-EG" ? "مصر" : accent === "ar-SA" ? "سعودية" : accent === "ar-JO" ? "شامية" : "ENGLISH"}
              </span>
              <span className="px-2.5 py-1 bg-slate-950/80 border border-slate-800 text-[10px] font-semibold text-purple-400 rounded-md font-sans">
                {gender === "FEMALE" ? "أنثى" : "ذكر"}
              </span>
            </div>
          </div>

          {/* Hidden audio tag */}
          <audio
            ref={audioRef}
            src={audioUrl}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleAudioEnded}
            className="hidden"
          />

          {/* Simulated Waveform Visualizer */}
          <div className="h-16 flex items-center justify-between gap-1 px-4 bg-slate-950/40 rounded-2xl border border-slate-800/50">
            {Array.from({ length: 28 }).map((_, idx) => {
              // Create pseudo-random static heights or animate them
              const defaultHeight = [
                30, 45, 60, 40, 20, 35, 55, 75, 45, 30, 25, 40, 65, 80, 
                85, 70, 50, 30, 45, 60, 40, 20, 35, 55, 75, 45, 30, 15
              ][idx];
              
              // Animated style offsets
              const animationDuration = `${0.6 + (idx % 6) * 0.15}s`;
              const animationDelay = `${(idx % 4) * 0.1}s`;

              return (
                <div
                  key={idx}
                  style={{ 
                    height: isPlaying ? undefined : `${defaultHeight}%`,
                    animationDuration: isPlaying ? animationDuration : undefined,
                    animationDelay: isPlaying ? animationDelay : undefined,
                  }}
                  className={`w-1 rounded-full transition-all duration-300 ${
                    isPlaying 
                      ? "bg-gradient-to-t from-teal-400 to-purple-500 animate-wave" 
                      : "bg-slate-700/60"
                  }`}
                />
              );
            })}
          </div>

          {/* Player controls */}
          <div className="flex flex-col md:flex-row items-center gap-4">
            {/* Play/Pause Button */}
            <button
              onClick={togglePlay}
              className="w-12 h-12 rounded-full bg-teal-500 hover:bg-teal-400 text-slate-950 flex items-center justify-center transition-all duration-300 hover:scale-105 shadow-md shadow-teal-500/20 active:scale-95 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-slate-950 text-slate-950" />
              ) : (
                <Play className="w-5 h-5 fill-slate-950 text-slate-950 translate-x-[1px]" />
              )}
            </button>

            {/* Time progress bar */}
            <div className="flex-1 w-full flex items-center gap-3">
              <span className="text-[10px] font-mono text-slate-400 select-none">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min="0"
                max={duration || 100}
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-teal-400 focus:outline-none"
              />
              <span className="text-[10px] font-mono text-slate-400 select-none">
                {formatTime(duration)}
              </span>
            </div>

            {/* Download and Re-generate action buttons */}
            <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
              <a
                href={audioUrl}
                download="smart-voice-synthesis.mp3"
                className="flex-1 md:flex-initial px-4 py-2.5 bg-slate-800/80 border border-slate-700/50 hover:bg-slate-700 hover:border-slate-600 rounded-xl text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all hover:scale-[1.02] shadow-sm cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>تحميل الملف (MP3)</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
