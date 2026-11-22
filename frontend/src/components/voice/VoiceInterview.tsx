"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  PhoneOff,
  Play,
  RotateCcw,
  Sparkles,
  Award,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  BookOpen,
  ArrowRight,
  Send,
  Loader2,
  Copy,
  Check,
  Languages,
  Zap,
  Sliders,
  ChevronRight,
  TrendingUp,
  FileCheck
} from "lucide-react";

interface InterviewMessage {
  role: "assistant" | "user";
  content: string;
  timestamp?: string;
}

interface InterviewReport {
  overall_score: number;
  scores: {
    communication: number;
    confidence: number;
    grammar: number;
    technical_knowledge: number;
  };
  summary: string;
  strengths: string[];
  weaknesses: string[];
  areas_to_improve: string[];
  recommended_questions: string[];
}

const INTERVIEW_MODES = [
  { id: "Mock Placement Interview", title: "Mock Placement Interview", desc: "Comprehensive campus placement simulation with HR, technical, and behavioral questions.", badge: "Popular" },
  { id: "HR Interview", title: "HR Interview", desc: "Behavioral STAR questions, cultural fit, conflict resolution, and self-introduction.", badge: "Core" },
  { id: "Technical Interview", title: "Technical Interview", desc: "Algorithms, data structures, problem-solving, and computer science fundamentals.", badge: "Technical" },
  { id: "Java Interview", title: "Java Interview", desc: "OOP, collections, concurrency, multithreading, JVM, and Spring Boot framework.", badge: "Language" },
  { id: "Python Interview", title: "Python Interview", desc: "Pythonic idioms, decorators, generators, async programming, and backend frameworks.", badge: "Language" },
  { id: "C / C++ Interview", title: "C / C++ Interview", desc: "Pointers, memory management, RAII, modern STL, templates, and performance.", badge: "Systems" },
  { id: "Cybersecurity Interview", title: "Cybersecurity Interview", desc: "OWASP Top 10, network protocols, penetration testing, cryptography, and defense.", badge: "Security" },
  { id: "Web Development Interview", title: "Web Development Interview", desc: "React, Next.js, REST APIs, databases, authentication, and state management.", badge: "Web" },
  { id: "Communication Skills", title: "Communication Skills", desc: "Clarity of speech, articulation, structured thinking, and professional presence.", badge: "Soft Skills" },
  { id: "English Speaking Practice", title: "English Speaking Practice", desc: "Fluent conversational English with gentle grammar correction and simple vocabulary tips.", badge: "Language" },
];

export function VoiceInterview() {
  // Config state
  const [selectedMode, setSelectedMode] = useState<string>("Mock Placement Interview");
  const [language, setLanguage] = useState<"english" | "telugu">("english");
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isAudioOutputEnabled, setIsAudioOutputEnabled] = useState<boolean>(true);

  // Session state
  const [isSessionActive, setIsSessionActive] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isAISpeaking, setIsAISpeaking] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [micPermission, setMicPermission] = useState<"idle" | "granted" | "denied">("idle");
  const [connectionStatus, setConnectionStatus] = useState<string>("Ready");

  // Conversation data
  const [messages, setMessages] = useState<InterviewMessage[]>([]);
  const [interimTranscript, setInterimTranscript] = useState<string>("");
  const [manualInput, setManualInput] = useState<string>("");
  const [speechRecognitionSupported, setSpeechRecognitionSupported] = useState<boolean>(true);

  // Report state
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  // Refs
  const recognitionRef = useRef<any>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const transcriptBufferRef = useRef<string>("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isAISpeakingRef = useRef<boolean>(false);
  const isMutedRef = useRef<boolean>(false);
  const isSessionActiveRef = useRef<boolean>(false);

  // Sync ref flags
  useEffect(() => {
    isAISpeakingRef.current = isAISpeaking;
  }, [isAISpeaking]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isSessionActiveRef.current = isSessionActive;
  }, [isSessionActive]);

  // Load voices from browser
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    const updateVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
      if (voices.length > 0 && !selectedVoiceURI) {
        // Prefer natural sounding English or localized voices
        const defaultVoice =
          voices.find((v) => v.lang.startsWith("en") && (v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Online"))) ||
          voices.find((v) => v.lang.startsWith("en")) ||
          voices[0];
        if (defaultVoice) setSelectedVoiceURI(defaultVoice.voiceURI);
      }
    };

    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
  }, [selectedVoiceURI]);

  // Check SpeechRecognition support
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setSpeechRecognitionSupported(false);
      }
    }
  }, []);

  // Auto-scroll transcript
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, interimTranscript]);

  // Text-to-Speech function
  const speakText = useCallback(
    (text: string): Promise<void> => {
      return new Promise((resolve) => {
        if (!isAudioOutputEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
          resolve();
          return;
        }

        // Clean text of markdown asterisks or special characters for voice
        const cleanText = text
          .replace(/[*#_`]/g, "")
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
          .trim();

        if (!cleanText) {
          resolve();
          return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(cleanText);

        if (selectedVoiceURI) {
          const v = availableVoices.find((voice) => voice.voiceURI === selectedVoiceURI);
          if (v) utterance.voice = v;
        }

        if (language === "telugu") {
          utterance.lang = "te-IN";
        } else {
          utterance.lang = "en-US";
        }

        utterance.rate = speechRate;
        utterance.pitch = 1.0;

        utterance.onstart = () => {
          setIsAISpeaking(true);
          setConnectionStatus("Interviewer Speaking...");
        };

        const handleFinish = () => {
          setIsAISpeaking(false);
          setConnectionStatus("Listening...");
          resolve();
        };

        utterance.onend = handleFinish;
        utterance.onerror = (e) => {
          console.warn("SpeechSynthesis error:", e);
          handleFinish();
        };

        window.speechSynthesis.speak(utterance);
      });
    },
    [availableVoices, isAudioOutputEnabled, language, selectedVoiceURI, speechRate]
  );

  // Initialize Speech Recognition
  const initRecognition = useCallback(() => {
    if (typeof window === "undefined") return null;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = language === "telugu" ? "te-IN" : "en-US";

      recognition.onstart = () => {
        setMicPermission("granted");
        setIsListening(true);
        setConnectionStatus("Listening...");
      };

      recognition.onresult = (event: any) => {
        // Anti-echo safeguard: Never transcribe while AI is speaking
        if (isAISpeakingRef.current || isMutedRef.current) return;

        let interim = "";
        let final = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += transcript;
          } else {
            interim += transcript;
          }
        }

        if (final) {
          transcriptBufferRef.current += " " + final;
          setInterimTranscript(transcriptBufferRef.current);
        } else {
          setInterimTranscript(transcriptBufferRef.current + " " + interim);
        }

        // Reset silence timer on every speech event
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

        // Auto-submit after 1.8 seconds of silence when user stops talking
        silenceTimerRef.current = setTimeout(() => {
          const completeAnswer = transcriptBufferRef.current.trim();
          if (completeAnswer.length > 2 && !isAISpeakingRef.current) {
            transcriptBufferRef.current = "";
            setInterimTranscript("");
            handleAnswerSubmit(completeAnswer);
          }
        }, 1800);
      };

      recognition.onerror = (event: any) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setMicPermission("denied");
          setConnectionStatus("Microphone access denied");
        } else if (event.error === "no-speech") {
          // Expected on quiet pauses
        } else {
          console.warn("SpeechRecognition notice:", event.error);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        // Automatically resume recognition if session is active and not speaking/muted
        if (isSessionActiveRef.current && !isAISpeakingRef.current && !isMutedRef.current) {
          try {
            recognition.start();
          } catch (e) {}
        }
      };

      return recognition;
    } catch (e) {
      console.error("Failed to initialize SpeechRecognition:", e);
      return null;
    }
  }, [language]);

  // Start Voice Session
  const startSession = async (modeOverride?: string) => {
    const activeMode = modeOverride || selectedMode;
    setSelectedMode(activeMode);
    setIsSessionActive(true);
    setConnectionStatus("Connecting Interviewer...");
    setIsProcessing(true);
    setMessages([]);
    setReport(null);

    // Cancel any previous speech
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    try {
      // 1. Fetch initial interview question from backend
      const res = await fetch("/api/v1/voice/interview/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: activeMode,
          language,
          history: [],
          current_answer: null,
        }),
      });

      const data = await res.json();
      const firstGreeting = data.reply || "Welcome to your interview! Tell me about yourself.";

      const initialAiMsg: InterviewMessage = {
        role: "assistant",
        content: firstGreeting,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages([initialAiMsg]);
      setIsProcessing(false);

      // 2. Play initial voice greeting
      await speakText(firstGreeting);

      // 3. Start microphone listener after greeting finishes
      if (speechRecognitionSupported) {
        if (!recognitionRef.current) {
          recognitionRef.current = initRecognition();
        }
        try {
          recognitionRef.current?.start();
        } catch (e) {}
      }
    } catch (err: any) {
      console.error("Start session failed:", err);
      setIsProcessing(false);
      setConnectionStatus("Ready");
    }
  };

  // Submit Answer to Backend
  const handleAnswerSubmit = async (answerText: string) => {
    if (!answerText.trim() || isProcessing) return;

    // Temporarily pause recognition while processing answer and playing AI response
    try {
      recognitionRef.current?.stop();
    } catch (e) {}

    const userMsg: InterviewMessage = {
      role: "user",
      content: answerText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInterimTranscript("");
    setManualInput("");
    setIsProcessing(true);
    setConnectionStatus("Evaluating & Thinking...");

    try {
      const res = await fetch("/api/v1/voice/interview/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: selectedMode,
          language,
          history: updatedHistory.map((m) => ({ role: m.role, content: m.content })),
          current_answer: userMsg.content,
        }),
      });

      const data = await res.json();
      const aiReply = data.reply || "Thank you. Let's move on to the next question.";

      const aiMsg: InterviewMessage = {
        role: "assistant",
        content: aiReply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages([...updatedHistory, aiMsg]);
      setIsProcessing(false);

      // Speak response
      await speakText(aiReply);

      // Resume speech recognition after AI finishes speaking
      if (isSessionActiveRef.current && !isMutedRef.current && speechRecognitionSupported) {
        try {
          recognitionRef.current?.start();
        } catch (e) {}
      }
    } catch (err: any) {
      console.error("Answer submission failed:", err);
      setIsProcessing(false);
      setConnectionStatus("Connection recovered. Speak now.");
      if (isSessionActiveRef.current && speechRecognitionSupported) {
        try {
          recognitionRef.current?.start();
        } catch (e) {}
      }
    }
  };

  // End Conversation & Generate Report
  const endSession = async () => {
    setIsSessionActive(false);
    setIsListening(false);
    setIsAISpeaking(false);
    setConnectionStatus("Session Ended");

    // Clear timers & abort recognition
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    try {
      recognitionRef.current?.stop();
    } catch (e) {}
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    // Generate comprehensive evaluation report if at least one question was answered
    if (messages.length >= 2) {
      setIsGeneratingReport(true);
      try {
        const res = await fetch("/api/v1/voice/interview/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: selectedMode,
            language,
            history: messages.map((m) => ({ role: m.role, content: m.content })),
          }),
        });
        const reportData = await res.json();
        setReport(reportData);
        setShowReportModal(true);
      } catch (err) {
        console.error("Report generation failed:", err);
      } finally {
        setIsGeneratingReport(false);
      }
    }
  };

  // Toggle Mute
  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      if (isSessionActive && !isAISpeaking && speechRecognitionSupported) {
        try {
          recognitionRef.current?.start();
        } catch (e) {}
      }
    } else {
      setIsMuted(true);
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const copyReportText = () => {
    if (!report) return;
    const text = `LAVENORA AI Interview Performance Report\n` +
      `Mode: ${selectedMode}\n` +
      `Overall Score: ${report.overall_score}/100\n\n` +
      `Scores:\n` +
      `- Communication: ${report.scores.communication}%\n` +
      `- Confidence: ${report.scores.confidence}%\n` +
      `- Grammar: ${report.scores.grammar}%\n` +
      `- Technical Knowledge: ${report.scores.technical_knowledge}%\n\n` +
      `Summary: ${report.summary}\n\n` +
      `Strengths:\n${report.strengths.map((s) => `• ${s}`).join("\n")}\n\n` +
      `Areas to Improve:\n${report.areas_to_improve.map((a) => `• ${a}`).join("\n")}\n\n` +
      `Recommended Practice Questions:\n${report.recommended_questions.map((q) => `• ${q}`).join("\n")}`;

    navigator.clipboard.writeText(text);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-obsidian-void text-gray-100 select-text overflow-hidden">
      {/* Top Header */}
      <div className="h-14 border-b border-obsidian-border/80 px-4 md:px-8 flex items-center justify-between bg-obsidian-void/90 backdrop-blur-md flex-shrink-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gold/10 border border-gold/30 flex items-center justify-center text-gold">
            <Mic size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-200 tracking-wider font-mono">
                LAVENORA VOICE
              </span>
              <span className="px-2 py-0.5 rounded-full bg-gold/10 border border-gold/30 text-gold text-[10px] font-mono">
                Interview Practice
              </span>
            </div>
            <p className="text-[10px] text-gray-400 font-sans hidden sm:block">
              Real-time conversational voice interview simulator for students & placements
            </p>
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-2.5">
          {/* Connection / Status Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-obsidian-border bg-obsidian-card/80 text-[11px] font-mono">
            <span
              className={`w-2 h-2 rounded-full ${
                isAISpeaking
                  ? "bg-amber-400 animate-ping"
                  : isListening
                  ? "bg-emerald-400 animate-pulse"
                  : isSessionActive
                  ? "bg-gold"
                  : "bg-gray-500"
              }`}
            />
            <span className="text-gray-300">{connectionStatus}</span>
          </div>

          {/* Quick Mock Interview Button for Beginners */}
          {!isSessionActive && (
            <button
              onClick={() => startSession("Mock Placement Interview")}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold text-black font-semibold text-xs hover:bg-gold-light transition-all shadow-sm shadow-gold/20 cursor-pointer"
            >
              <Zap size={13} />
              <span>Quick Mock Interview</span>
            </button>
          )}

          {/* End Session Button */}
          {isSessionActive && (
            <button
              onClick={endSession}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 text-xs font-medium transition-all cursor-pointer"
            >
              <PhoneOff size={13} />
              <span>End & Report</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 custom-scrollbar">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Intro Card for Beginners when session is idle */}
          {!isSessionActive && messages.length === 0 && (
            <div className="p-6 rounded-2xl border border-obsidian-border bg-gradient-to-b from-obsidian-card/90 to-obsidian-card/40 backdrop-blur-sm shadow-xl">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-xl">
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-gold/10 border border-gold/20 text-gold text-[10px] font-mono mb-1">
                    <Sparkles size={11} />
                    <span>Designed for College Students & Freshers</span>
                  </div>
                  <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">
                    Practice Real Voice Interviews with Instant AI Feedback
                  </h2>
                  <p className="text-xs text-gray-300 leading-relaxed font-sans">
                    Speak naturally through your microphone. Answer questions one by one, refine your technical answers, improve English communication, and receive an objective placement performance score.
                  </p>
                </div>

                <button
                  onClick={() => startSession("Mock Placement Interview")}
                  className="w-full md:w-auto px-6 py-3 rounded-xl bg-gold hover:bg-gold-light text-black font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-gold/25 cursor-pointer flex-shrink-0"
                >
                  <Play size={16} fill="black" />
                  <span>Start Interview Now</span>
                </button>
              </div>

              {/* Mode Selection Grid */}
              <div className="mt-6 pt-5 border-t border-obsidian-border/80">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-gray-200 tracking-wider font-mono">
                    CHOOSE YOUR INTERVIEW FOCUS
                  </span>
                  <span className="text-[11px] text-gray-400 font-mono">
                    10 Specialized Practice Tracks
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {INTERVIEW_MODES.map((mode) => {
                    const isSelected = selectedMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        onClick={() => setSelectedMode(mode.id)}
                        className={`p-3 text-left rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-gold/10 border-gold text-white shadow-sm shadow-gold/15"
                            : "bg-obsidian-void/60 border-obsidian-border hover:border-gold/30 hover:bg-obsidian-card text-gray-300"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold">{mode.title}</span>
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-gold">
                            {mode.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400 leading-snug line-clamp-2">
                          {mode.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preferences Bar */}
              <div className="mt-5 pt-4 border-t border-obsidian-border/60 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  {/* Language */}
                  <div className="flex items-center gap-1.5 bg-obsidian-void/90 px-2.5 py-1 rounded-lg border border-obsidian-border text-xs">
                    <Languages size={13} className="text-gold" />
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as any)}
                      className="bg-transparent text-gray-200 text-xs focus:outline-none cursor-pointer"
                    >
                      <option value="english" className="bg-obsidian-card text-white">English (Primary)</option>
                      <option value="telugu" className="bg-obsidian-card text-white">Telugu (తెలుగు)</option>
                    </select>
                  </div>

                  {/* Speech Rate */}
                  <div className="flex items-center gap-1.5 bg-obsidian-void/90 px-2.5 py-1 rounded-lg border border-obsidian-border text-xs">
                    <Sliders size={13} className="text-gold" />
                    <select
                      value={speechRate}
                      onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                      className="bg-transparent text-gray-200 text-xs focus:outline-none cursor-pointer"
                    >
                      <option value={0.85} className="bg-obsidian-card text-white">Speed: 0.85x (Gentle)</option>
                      <option value={1.0} className="bg-obsidian-card text-white">Speed: 1.0x (Normal)</option>
                      <option value={1.15} className="bg-obsidian-card text-white">Speed: 1.15x (Fast)</option>
                    </select>
                  </div>

                  {/* Audio Output Toggle */}
                  <button
                    onClick={() => setIsAudioOutputEnabled(!isAudioOutputEnabled)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${
                      isAudioOutputEnabled
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                        : "border-obsidian-border bg-obsidian-card text-gray-400"
                    }`}
                  >
                    {isAudioOutputEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
                    <span>AI Voice: {isAudioOutputEnabled ? "On" : "Off"}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Active Voice Interaction Hub */}
          {isSessionActive && (
            <div className="p-6 rounded-2xl border border-obsidian-border bg-obsidian-card/90 shadow-xl backdrop-blur-md relative overflow-hidden">
              <div className="flex flex-col items-center justify-center text-center space-y-4 py-2">
                {/* Visualizer Aura */}
                <div className="relative flex items-center justify-center">
                  <div
                    className={`w-28 h-28 rounded-full flex items-center justify-center transition-all duration-300 ${
                      isAISpeaking
                        ? "bg-amber-500/20 shadow-2xl shadow-amber-500/40 ring-4 ring-amber-400/40 animate-pulse"
                        : isListening
                        ? "bg-emerald-500/20 shadow-2xl shadow-emerald-500/40 ring-4 ring-emerald-400/40 animate-pulse"
                        : isProcessing
                        ? "bg-gold/20 shadow-2xl shadow-gold/40 ring-4 ring-gold/40 animate-spin"
                        : "bg-obsidian-void border border-obsidian-border text-gray-400"
                    }`}
                  >
                    {isAISpeaking ? (
                      <Volume2 size={36} className="text-amber-400 animate-bounce" />
                    ) : isProcessing ? (
                      <Loader2 size={36} className="text-gold animate-spin" />
                    ) : isMuted ? (
                      <MicOff size={36} className="text-rose-400" />
                    ) : (
                      <Mic size={36} className="text-emerald-400" />
                    )}
                  </div>
                </div>

                {/* Status Indicator */}
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-white tracking-wide">
                    {isAISpeaking
                      ? "Interviewer is Speaking..."
                      : isProcessing
                      ? "Evaluating Your Response..."
                      : isMuted
                      ? "Microphone Muted"
                      : "Listening to You (Speak Naturally)..."}
                  </h3>
                  <p className="text-xs text-gray-400 font-mono">
                    Mode: {selectedMode} • Language: {language === "telugu" ? "Telugu" : "English"}
                  </p>
                </div>

                {/* Live Speech Recognition Transcript Indicator */}
                {interimTranscript && (
                  <div className="w-full max-w-xl p-3 rounded-xl bg-obsidian-void/90 border border-emerald-500/30 text-emerald-300 text-xs font-mono text-left animate-fadeIn">
                    <span className="text-[10px] text-emerald-500 uppercase tracking-widest block mb-1">
                      Live Speech Input:
                    </span>
                    &ldquo;{interimTranscript}&rdquo;
                  </div>
                )}

                {/* Control Action Buttons */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={toggleMute}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      isMuted
                        ? "bg-rose-500/20 border-rose-500/50 text-rose-300 hover:bg-rose-500/30"
                        : "bg-obsidian-card border-obsidian-border text-gray-200 hover:border-gold/40"
                    }`}
                  >
                    {isMuted ? <MicOff size={14} /> : <Mic size={14} />}
                    <span>{isMuted ? "Unmute Mic" : "Mute Mic"}</span>
                  </button>

                  <button
                    onClick={() => setIsAudioOutputEnabled(!isAudioOutputEnabled)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      !isAudioOutputEnabled
                        ? "bg-gray-800 border-gray-700 text-gray-400"
                        : "bg-obsidian-card border-obsidian-border text-gray-200 hover:border-gold/40"
                    }`}
                  >
                    {isAudioOutputEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                    <span>{isAudioOutputEnabled ? "Mute AI Voice" : "Unmute AI Voice"}</span>
                  </button>

                  <button
                    onClick={endSession}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs transition-all shadow-md shadow-rose-500/25 cursor-pointer"
                  >
                    <PhoneOff size={14} />
                    <span>End Interview</span>
                  </button>
                </div>

                {/* Mic Permission Warning */}
                {micPermission === "denied" && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 max-w-md text-left">
                    <AlertCircle size={16} className="flex-shrink-0 text-rose-400" />
                    <span>
                      Microphone permission was denied. Please allow microphone access in your browser address bar to practice speaking.
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Transcript History */}
          {messages.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-1 border-b border-obsidian-border">
                <span className="text-xs font-semibold text-gray-300 font-mono tracking-wider">
                  INTERVIEW TRANSCRIPT
                </span>
                <span className="text-[11px] text-gray-500 font-mono">
                  {messages.length} Exchanges
                </span>
              </div>

              <div className="space-y-4">
                {messages.map((msg, idx) => {
                  const isAi = msg.role === "assistant";
                  return (
                    <div
                      key={idx}
                      className={`flex w-full ${isAi ? "justify-start" : "justify-end"}`}
                    >
                      <div
                        className={`max-w-2xl text-left p-4 rounded-2xl border transition-all ${
                          isAi
                            ? "bg-obsidian-card/90 border-obsidian-border text-gray-100"
                            : "bg-gold/10 border-gold/30 text-gold-light"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 mb-1.5 text-[11px] font-mono text-gray-400">
                          <span className={isAi ? "text-gold font-semibold" : "text-gray-300 font-semibold"}>
                            {isAi ? "Interviewer" : "You (Candidate)"}
                          </span>
                          <span>{msg.timestamp}</span>
                        </div>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap font-sans">
                          {msg.content}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            </div>
          )}

          {/* Optional Text Fallback Input (useful if environment has no microphone) */}
          {isSessionActive && (
            <div className="p-3 rounded-xl bg-obsidian-card/60 border border-obsidian-border flex items-center gap-2">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (manualInput.trim()) handleAnswerSubmit(manualInput);
                  }
                }}
                placeholder="Or type your interview answer here if voice mic is unavailable..."
                className="flex-1 bg-transparent text-xs text-white placeholder-gray-500 focus:outline-none"
              />
              <button
                onClick={() => {
                  if (manualInput.trim()) handleAnswerSubmit(manualInput);
                }}
                disabled={!manualInput.trim() || isProcessing}
                className="px-3 py-1.5 rounded-lg bg-gold text-black font-semibold text-xs hover:bg-gold-light disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center gap-1"
              >
                <Send size={12} />
                <span>Send</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Comprehensive Interview Evaluation Report Modal */}
      {showReportModal && report && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-obsidian-card border border-gold/40 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl custom-scrollbar animate-scaleUp">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-obsidian-border pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-gold/10 border border-gold/30 text-gold text-[10px] font-mono mb-1">
                  <Award size={12} />
                  <span>Interview Performance Report</span>
                </div>
                <h2 className="text-xl font-bold text-white tracking-tight">
                  {selectedMode} Assessment
                </h2>
                <p className="text-xs text-gray-400 font-mono mt-0.5">
                  LAVENORA Career Intelligence Engine
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={copyReportText}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-obsidian-border bg-obsidian-void hover:border-gold/40 text-xs text-gray-300 hover:text-white transition-all cursor-pointer"
                >
                  {copiedReport ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                  <span>{copiedReport ? "Copied" : "Copy Report"}</span>
                </button>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Scorecard Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-gold/10 border border-gold/30 text-center flex flex-col justify-center">
                <span className="text-[10px] text-gold font-mono uppercase tracking-wider block">
                  Overall Score
                </span>
                <span className="text-3xl font-extrabold text-gold tracking-tight mt-1">
                  {report.overall_score}
                </span>
                <span className="text-[10px] text-gold/80 font-mono mt-0.5">/ 100</span>
              </div>

              <div className="p-3 rounded-xl bg-obsidian-void border border-obsidian-border text-center">
                <span className="text-[10px] text-gray-400 font-mono block">Communication</span>
                <span className="text-lg font-bold text-white mt-1 block">
                  {report.scores.communication}%
                </span>
              </div>

              <div className="p-3 rounded-xl bg-obsidian-void border border-obsidian-border text-center">
                <span className="text-[10px] text-gray-400 font-mono block">Confidence</span>
                <span className="text-lg font-bold text-white mt-1 block">
                  {report.scores.confidence}%
                </span>
              </div>

              <div className="p-3 rounded-xl bg-obsidian-void border border-obsidian-border text-center">
                <span className="text-[10px] text-gray-400 font-mono block">Grammar</span>
                <span className="text-lg font-bold text-white mt-1 block">
                  {report.scores.grammar}%
                </span>
              </div>

              <div className="p-3 rounded-xl bg-obsidian-void border border-obsidian-border text-center">
                <span className="text-[10px] text-gray-400 font-mono block">Technical</span>
                <span className="text-lg font-bold text-white mt-1 block">
                  {report.scores.technical_knowledge}%
                </span>
              </div>
            </div>

            {/* Executive Summary */}
            <div className="p-4 rounded-xl bg-obsidian-void border border-obsidian-border text-xs text-gray-300 leading-relaxed space-y-1">
              <span className="text-[11px] font-semibold text-gray-200 font-mono uppercase tracking-wider block">
                Executive Evaluation
              </span>
              <p>{report.summary}</p>
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-2">
                <span className="font-semibold text-emerald-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 size={13} />
                  <span>Key Strengths</span>
                </span>
                <ul className="space-y-1.5 text-gray-300">
                  {report.strengths.map((str, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-emerald-400">•</span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-2">
                <span className="font-semibold text-amber-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                  <AlertCircle size={13} />
                  <span>Areas to Refine</span>
                </span>
                <ul className="space-y-1.5 text-gray-300">
                  {report.areas_to_improve.map((area, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-amber-400">•</span>
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Recommended Questions to Practice */}
            {report.recommended_questions.length > 0 && (
              <div className="p-4 rounded-xl bg-obsidian-void border border-obsidian-border space-y-2.5">
                <span className="text-xs font-semibold text-gray-200 font-mono uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen size={13} className="text-gold" />
                  <span>Recommended Questions to Practice Next</span>
                </span>
                <div className="space-y-2">
                  {report.recommended_questions.map((q, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-obsidian-card border border-obsidian-border text-xs text-gray-300 flex items-center justify-between gap-3"
                    >
                      <span>{q}</span>
                      <button
                        onClick={() => {
                          setShowReportModal(false);
                          startSession(selectedMode);
                        }}
                        className="text-[11px] text-gold hover:underline flex-shrink-0 cursor-pointer"
                      >
                        Practice Now →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-obsidian-border">
              <button
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 rounded-xl border border-obsidian-border text-xs text-gray-300 hover:text-white transition-colors cursor-pointer"
              >
                Close Report
              </button>
              <button
                onClick={() => {
                  setShowReportModal(false);
                  startSession();
                }}
                className="px-5 py-2 rounded-xl bg-gold hover:bg-gold-light text-black font-semibold text-xs transition-all shadow-md shadow-gold/20 cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw size={13} />
                <span>Start New Mock Interview</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
