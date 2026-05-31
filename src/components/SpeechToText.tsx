"use client";

import React, { useState, useRef, useEffect } from "react";
import { 
  Upload, 
  Mic, 
  MicOff, 
  FileAudio, 
  Copy, 
  Check, 
  Trash2, 
  AlertCircle, 
  Loader2,
  Volume2,
  Sparkles,
  FileText
} from "lucide-react";

export default function SpeechToText() {
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState("ar");
  const [loading, setLoading] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  
  // Microphone recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [recordedBlobUrl, setRecordedBlobUrl] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Clean up recorded URL
  useEffect(() => {
    return () => {
      if (recordedBlobUrl) {
        URL.revokeObjectURL(recordedBlobUrl);
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [recordedBlobUrl]);

  // Copy to clipboard handler
  const handleCopy = () => {
    if (!transcript) return;
    navigator.clipboard.writeText(transcript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Drag and drop events
  const [isDragging, setIsDragging] = useState(false);
  
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      validateAndSetFile(droppedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    setError(null);
    const validTypes = ["audio/mp3", "audio/mpeg", "audio/wav", "audio/x-wav", "audio/m4a", "audio/x-m4a", "audio/mp4", "audio/webm", "audio/ogg", "audio/aac"];
    const fileType = selectedFile.type.toLowerCase();
    
    // Some platforms exports audio files without mime-type, we also check extension
    const extension = selectedFile.name.split(".").pop()?.toLowerCase();
    const validExtensions = ["mp3", "wav", "m4a", "webm", "ogg", "aac", "mp4"];

    if (validTypes.includes(fileType) || (extension && validExtensions.includes(extension))) {
      setFile(selectedFile);
      setRecordedBlobUrl(null); // Clear recorded clip if file is selected manually
    } else {
      setError("صيغة الملف غير مدعومة. يرجى رفع ملف صوتي بصيغة MP3 أو WAV أو M4A.");
    }
  };

  // Start Mic Recording
  const startRecording = async () => {
    try {
      setError(null);
      setRecordedBlobUrl(null);
      setFile(null);
      audioChunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // We check supported formats for browser MediaRecorder
      let options = {};
      if (MediaRecorder.isTypeSupported("audio/webm")) {
        options = { mimeType: "audio/webm" };
      } else if (MediaRecorder.isTypeSupported("audio/ogg")) {
        options = { mimeType: "audio/ogg" };
      }

      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType || "audio/webm" });
        
        // Convert to a File object so it goes through same transcribe pipeline
        const recordedFile = new File([audioBlob], `mic-recording-${Date.now()}.webm`, {
          type: audioBlob.type,
        });

        setFile(recordedFile);
        const url = URL.createObjectURL(audioBlob);
        setRecordedBlobUrl(url);

        // Turn off mic tracks
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start(250); // Slice size chunks
      setIsRecording(true);
      setRecordDuration(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordDuration((prev) => prev + 1);
      }, 1000);

    } catch (err: any) {
      console.error(err);
      setError("تعذر الوصول إلى الميكروفون. يرجى التحقق من أذونات المتصفح وتجربة المحاولة مرة أخرى.");
    }
  };

  // Stop Mic Recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    }
  };

  // Format Duration seconds (e.g. 00:05)
  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remainingSecs.toString().padStart(2, "0")}`;
  };

  const removeFile = () => {
    setFile(null);
    setRecordedBlobUrl(null);
    setError(null);
  };

  // Handle Transcribe Action
  const handleTranscribe = async () => {
    if (!file) return;

    setLoading(true);
    setError(null);
    setTranscript("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("language", language);

    try {
      const response = await fetch("/api/stt", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `خطأ في الاتصال بالخادم (${response.status})`);
      }

      const data = await response.json();
      setTranscript(data.transcript);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "حدث خطأ غير متوقع أثناء عملية التفريغ الصوتي.");
    } finally {
      setLoading(false);
    }
  };

  // Count words helper
  const getWordCount = (str: string) => {
    if (!str.trim()) return 0;
    return str.trim().split(/\s+/).length;
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Upload and Mic Selection controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Upload Container */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative h-60 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all duration-300 backdrop-blur-md ${
            isDragging
              ? "border-teal-400 bg-teal-500/5 shadow-lg shadow-teal-500/10 scale-[1.01]"
              : "border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/60"
          }`}
          onClick={() => !file && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileChange}
            className="hidden"
            disabled={!!file}
          />

          {file ? (
            <div className="space-y-4 animate-scaleUp">
              <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center mx-auto text-teal-400">
                <FileAudio className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-200 truncate max-w-xs">{file.name}</p>
                <p className="text-xs text-slate-400 font-mono">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.type.split("/")[1]?.toUpperCase() || "AUDIO"}
                </p>
              </div>
              {recordedBlobUrl && (
                <div className="flex justify-center">
                  <audio src={recordedBlobUrl} controls className="h-8 max-w-[200px]" />
                </div>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile();
                }}
                className="mx-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 text-xs font-semibold transition-all border border-red-500/20 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف الملف</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-800/80 border border-slate-700/50 flex items-center justify-center mx-auto text-slate-400 group-hover:scale-110 transition-transform">
                <Upload className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-200">اسحب وأفلت ملفك الصوتي هنا</p>
                <p className="text-xs text-slate-400">أو اضغط لتصفح الملفات من جهازك</p>
              </div>
              <p className="text-[10px] text-slate-500 max-w-[240px] mx-auto">
                يدعم صيغ MP3, WAV, M4A بحد أقصى 15 ميجابايت.
              </p>
            </div>
          )}
        </div>

        {/* Live Mic Container */}
        <div className="h-60 rounded-3xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-md p-6 flex flex-col items-center justify-center text-center space-y-6">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-200">التسجيل المباشر من المتصفح</h3>
            <p className="text-xs text-slate-400">سجل صوتك مباشرة بضغطة زر واحدة بدقة عالية</p>
          </div>

          {/* Glowing Microphone button */}
          <div className="relative">
            {isRecording && (
              <>
                <span className="absolute -inset-2.5 rounded-full bg-red-500/20 animate-ping" />
                <span className="absolute -inset-4 rounded-full bg-red-500/10 animate-pulse-slow" />
              </>
            )}
            
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={loading || (!isRecording && !!file)}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
                isRecording
                  ? "bg-red-500 hover:bg-red-400 text-white shadow-lg shadow-red-500/30 scale-105"
                  : "bg-slate-800 border border-slate-700/80 hover:bg-slate-700 text-slate-300 hover:text-slate-100 disabled:opacity-50 disabled:pointer-events-none"
              } cursor-pointer`}
            >
              {isRecording ? (
                <MicOff className="w-6 h-6 animate-pulse" />
              ) : (
                <Mic className="w-6 h-6" />
              )}
            </button>
          </div>

          {isRecording ? (
            <div className="flex items-center gap-2 text-red-400 font-mono text-sm font-semibold animate-pulse">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
              <span>جاري تسجيل الصوت: {formatDuration(recordDuration)}</span>
            </div>
          ) : recordedBlobUrl ? (
            <div className="text-xs text-teal-400 font-semibold flex items-center gap-1.5 animate-fadeIn">
              <Check className="w-4 h-4" />
              <span>تم حفظ التسجيل المباشر بنجاح!</span>
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              {!!file ? "الملف المرفق جاهز الآن. احذفه للبدء بالتسجيل" : "اضغط للبدء بالتسجيل"}
            </div>
          )}
        </div>
      </div>

      {/* Action panel & Options */}
      {file && !isRecording && (
        <div className="p-5 bg-slate-900/30 border border-slate-800/80 rounded-2xl flex flex-col md:flex-row items-center gap-5 justify-between animate-slideUp">
          <div className="flex items-center gap-4 w-full md:w-auto">
            {/* Source Audio Language */}
            <div className="flex flex-col flex-1 md:flex-initial">
              <label className="text-[10px] font-semibold text-slate-400 mb-1">لغة المقطع الصوتي</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all text-xs cursor-pointer"
              >
                <option value="ar">العربية (يشمل كافة اللهجات المحلية)</option>
                <option value="en">الإنجليزية (English)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTranscribe}
            disabled={loading}
            className="w-full md:w-auto px-8 py-3 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded-xl flex items-center justify-center gap-2 transition-all duration-200 active:scale-95 cursor-pointer shadow-md shadow-teal-500/10 hover:shadow-teal-500/20"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري التفريغ الذكي...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>تحويل المقطع الصوتي إلى نص</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start gap-3 animate-shake">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="text-sm text-red-300 font-medium">
            {error}
          </div>
        </div>
      )}

      {/* Transcription Output */}
      {(loading || transcript) && (
        <div className="space-y-3 animate-slideUp">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>النص المُفرغ بالذكاء الاصطناعي</span>
            </label>

            {transcript && (
              <div className="text-xs text-slate-400 font-mono">
                {getWordCount(transcript)} كلمة • {transcript.length} حرف
              </div>
            )}
          </div>

          <div className="relative group">
            {loading ? (
              <div className="w-full h-44 bg-slate-900/30 border border-slate-800 rounded-2xl flex flex-col items-center justify-center space-y-4">
                <Loader2 className="w-8 h-8 text-teal-400 animate-spin" />
                <p className="text-xs text-slate-400 animate-pulse font-medium">
                  يقوم محرك Gemini Flash بتحليل الصوت وتدوين اللهجات الآن...
                </p>
              </div>
            ) : (
              <>
                <div className="w-full min-h-44 max-h-72 overflow-y-auto px-6 py-5 bg-slate-900/60 border border-slate-800 rounded-2xl text-slate-100 placeholder-slate-500 leading-relaxed text-lg backdrop-blur-md shadow-inner text-right whitespace-pre-wrap">
                  {transcript}
                </div>
                
                {/* Copy button */}
                <button
                  type="button"
                  onClick={handleCopy}
                  className="absolute bottom-4 left-4 p-2 rounded-xl bg-slate-950 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white transition-all flex items-center gap-1.5 text-xs font-semibold shadow-md active:scale-95 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-teal-400" />
                      <span className="text-teal-400">تم النسخ!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ النص</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
