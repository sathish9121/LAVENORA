"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Video,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  Download,
  Copy,
  Check,
  Film,
  Camera,
  Layers,
  Sliders,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Maximize2,
  Wand2,
} from "lucide-react";
import {
  getCurrentProject,
  setCurrentProject,
  createProjectFromPrompt,
  CreativeProject,
} from "@/lib/store/projectStore";

function VideoStudioContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const promptQuery = searchParams.get("prompt");

  const [project, setProject] = useState<CreativeProject | null>(null);
  const [currentSceneIdx, setCurrentSceneIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSeconds, setPlaybackSeconds] = useState<number>(0);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [newPrompt, setNewPrompt] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // Render modal state
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [renderStep, setRenderStep] = useState<number>(1);
  const [renderProgress, setRenderProgress] = useState<number>(0);
  const [isRenderComplete, setIsRenderComplete] = useState<boolean>(false);

  // Initialize project
  useEffect(() => {
    if (promptQuery) {
      const generated = createProjectFromPrompt(promptQuery, "video");
      setProject(generated);
    } else {
      const current = getCurrentProject();
      // If current project has no scenes, re-generate video template
      if (!current.scenes || current.scenes.length === 0) {
        const defaultVideo = createProjectFromPrompt(
          "Create a 3D animated cartoon about a boy and baby dragon in Telugu",
          "video"
        );
        setProject(defaultVideo);
      } else {
        setProject(current);
      }
    }
  }, [promptQuery]);

  // Playback timer loop
  useEffect(() => {
    let interval: any = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setPlaybackSeconds((prev) => {
          const next = prev + 1;
          if (next >= 60) {
            setIsPlaying(false);
            return 0;
          }
          // Change scene every 15 seconds
          const sceneIndex = Math.min(Math.floor(next / 15), 3);
          setCurrentSceneIdx(sceneIndex);
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  const handlePlayToggle = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (playbackSeconds >= 60) {
        setPlaybackSeconds(0);
        setCurrentSceneIdx(0);
      }
      setIsPlaying(true);
      // Play Telugu dialogue for current scene
      if (currentScene && !isMuted) {
        speakTelugu(currentScene.dialogueTelugu);
      }
    }
  };

  const handleSelectScene = (idx: number) => {
    setCurrentSceneIdx(idx);
    setPlaybackSeconds(idx * 15);
    if (!isMuted && project?.scenes[idx]) {
      speakTelugu(project.scenes[idx].dialogueTelugu);
    }
  };

  const speakTelugu = (text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "te-IN";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const copyToClipboard = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleGenerateNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrompt.trim()) return;
    setIsGenerating(true);
    setTimeout(() => {
      const updated = createProjectFromPrompt(newPrompt, "video");
      setProject(updated);
      setCurrentSceneIdx(0);
      setPlaybackSeconds(0);
      setIsGenerating(false);
      setNewPrompt("");
    }, 600);
  };

  const startRenderingPipeline = () => {
    setIsRendering(true);
    setRenderProgress(0);
    setRenderStep(1);
    setIsRenderComplete(false);

    let progress = 0;
    const interval = setInterval(() => {
      progress += 5;
      setRenderProgress(progress);
      if (progress === 25) setRenderStep(2);
      if (progress === 55) setRenderStep(3);
      if (progress === 85) setRenderStep(4);
      if (progress >= 100) {
        clearInterval(interval);
        setIsRenderComplete(true);
      }
    }, 180);
  };

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-gold text-sm animate-pulse">
        Initializing Video Studio & Assembled Assets...
      </div>
    );
  }

  const currentScene = project.scenes[currentSceneIdx] || project.scenes[0];

  // Visual scene color gradients for cinematic preview
  const sceneGradients = [
    "from-amber-950/70 via-emerald-950/50 to-obsidian-void", // forest golden hour
    "from-violet-950/70 via-indigo-950/50 to-obsidian-void", // sapphire eyes bioluminescence
    "from-slate-900/90 via-sky-950/70 to-obsidian-void", // shadows ravine
    "from-amber-900/80 via-rose-950/50 to-obsidian-void", // sunrise mountain peak
  ];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Studio Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-obsidian-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-gold/15 text-gold text-[10px] font-mono uppercase tracking-wider border border-gold/30">
              LAVENORA 3D Pipeline
            </span>
            <span className="text-xs text-gray-400 font-mono">
              {project.aspectRatio} • {project.targetDuration}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
            {project.title}
          </h1>
          <p className="text-xs text-gray-400 mt-1 max-w-2xl leading-relaxed">
            {project.tagline}
          </p>
        </div>

        {/* Studio Actions */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href={`/studio/director`}
            className="px-3.5 py-2 rounded-xl bg-obsidian-card border border-obsidian-border text-gray-300 text-xs font-semibold hover:border-gold/40 hover:text-white transition-all flex items-center gap-2"
          >
            <Camera size={14} className="text-gold" />
            <span>Director Cues</span>
          </Link>
          <button
            onClick={startRenderingPipeline}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void text-xs font-bold shadow-lg shadow-gold/20 hover:brightness-110 active:scale-95 transition-all flex items-center gap-2"
          >
            <Sparkles size={14} />
            <span>Render Master Video</span>
          </button>
        </div>
      </div>

      {/* Main Studio Workspace: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Cinema Viewport & Scrubber (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Cinema Screen Frame */}
          <div className="relative aspect-video rounded-2xl overflow-hidden border border-obsidian-border bg-obsidian-card shadow-2xl flex flex-col justify-between p-6">
            {/* Background Simulated Keyframe Artwork */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${
                sceneGradients[currentSceneIdx % sceneGradients.length]
              } opacity-90 transition-all duration-700`}
            />

            {/* Cinematic Noise & Vignette */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(7,7,9,0.85)_100%)] pointer-events-none" />

            {/* Top HUD: Scene Number, Timecode, Camera Movement */}
            <div className="relative z-10 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-black/60 border border-white/10 text-gold font-mono font-bold text-[11px]">
                  SCENE 0{currentSceneIdx + 1} / 04
                </span>
                <span className="text-gray-300 font-mono text-[11px] hidden sm:inline">
                  {currentScene?.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-black/60 border border-white/10 text-emerald-400 font-mono text-[11px]">
                  {currentScene?.cameraMovement}
                </span>
                <span className="px-2 py-0.5 rounded bg-black/60 border border-white/10 text-white font-mono text-[11px]">
                  00:{playbackSeconds.toString().padStart(2, "0")} / 01:00
                </span>
              </div>
            </div>

            {/* Center Visual Mockup & Character Representation */}
            <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto px-4 py-8">
              <div className="w-16 h-16 rounded-2xl bg-gold/10 border border-gold/30 flex items-center justify-center text-gold mb-3 shadow-lg shadow-gold/10 backdrop-blur-sm animate-pulse">
                <Film size={28} />
              </div>
              <span className="text-xs uppercase tracking-[0.25em] text-gold/80 font-mono">
                {project.visualStyle.split("(")[0]}
              </span>
              <h3 className="text-base md:text-lg font-bold text-white mt-1 max-w-lg leading-snug">
                {currentScene?.action}
              </h3>
            </div>

            {/* Bottom Subtitle Overlay & Audio controls */}
            <div className="relative z-10 space-y-2">
              {/* Telugu & English Subtitles Bar */}
              <div className="glass-panel rounded-xl p-3 bg-black/75 border border-white/10 backdrop-blur-md text-center max-w-2xl mx-auto shadow-xl">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <button
                    onClick={() => speakTelugu(currentScene?.dialogueTelugu || "")}
                    className="p-1 rounded text-gold hover:text-white transition-colors"
                    title="Speak Telugu Dialogue"
                  >
                    <Volume2 size={14} />
                  </button>
                  <p className="text-sm md:text-base font-bold text-gold font-sans">
                    "{currentScene?.dialogueTelugu}"
                  </p>
                </div>
                <p className="text-[11px] text-gray-400 font-sans italic">
                  ({currentScene?.dialogueEnglish})
                </p>
              </div>

              {/* Player Transport Controls */}
              <div className="flex items-center justify-between pt-2 px-2">
                <div className="flex items-center gap-3">
                  <button
                    onClick={handlePlayToggle}
                    className="w-9 h-9 rounded-xl bg-gold text-obsidian-void flex items-center justify-center hover:brightness-110 active:scale-95 transition-all shadow-md shadow-gold/20"
                  >
                    {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                  </button>
                  <button
                    onClick={() => {
                      setPlaybackSeconds(0);
                      setCurrentSceneIdx(0);
                      setIsPlaying(false);
                    }}
                    className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                    title="Reset to 00:00"
                  >
                    <RotateCcw size={15} />
                  </button>
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                    title={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  </button>
                </div>

                <div className="text-[11px] text-gray-400 font-mono">
                  BGM: <span className="text-gray-300">{currentScene?.backgroundScore}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Multi-Track Timeline Scrubber */}
          <div className="glass-panel rounded-2xl p-4 space-y-3 border border-obsidian-border">
            <div className="flex items-center justify-between text-xs font-mono text-gray-400">
              <span className="flex items-center gap-1.5 text-gray-200">
                <Layers size={13} className="text-gold" />
                Multi-Scene Assembly Timeline
              </span>
              <span>4 Clips • 60s Total</span>
            </div>

            {/* Video Track (4 Scene Blocks) */}
            <div className="grid grid-cols-4 gap-2">
              {project.scenes.map((scene, idx) => {
                const isActive = idx === currentSceneIdx;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectScene(idx)}
                    className={`relative rounded-xl p-2.5 text-left transition-all border ${
                      isActive
                        ? "bg-gold/15 border-gold shadow-lg shadow-gold/10"
                        : "bg-obsidian-card border-obsidian-border hover:border-obsidian-hover"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className={isActive ? "text-gold font-bold" : "text-gray-400"}>
                        CLIP 0{scene.sceneNumber}
                      </span>
                      <span className="text-gray-500">{scene.duration}</span>
                    </div>
                    <div className="text-xs font-semibold text-white truncate mt-1">
                      {scene.title.split(":")[1] || scene.title}
                    </div>
                    {isActive && (
                      <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-gold animate-ping" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Audio Stem Waveform Track Mockup */}
            <div className="h-6 rounded-lg bg-obsidian-card/80 border border-obsidian-border/60 flex items-center px-3 justify-between text-[10px] font-mono text-gray-500">
              <span className="text-emerald-400">🎙️ Dialogue (Telugu Edge-TTS)</span>
              <span className="text-violet-400">🎵 Master BGM Score</span>
              <span className="text-amber-400">🔊 Ambient Forest SFX</span>
            </div>
          </div>
        </div>

        {/* Right Column: Scene Director Inspector & Quick Prompter (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Quick Production Generator */}
          <div className="glass-panel rounded-2xl p-4 border border-obsidian-border">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold font-mono flex items-center gap-1.5 mb-2">
              <Wand2 size={13} />
              Prompt-to-Video Engine
            </h3>
            <form onSubmit={handleGenerateNew} className="space-y-2">
              <textarea
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                rows={3}
                placeholder="Describe your next 3D cartoon or video vision in Telugu or English..."
                className="w-full bg-obsidian-card border border-obsidian-border rounded-xl p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-gold/50 transition-colors resize-none"
              />
              <button
                type="submit"
                disabled={!newPrompt.trim() || isGenerating}
                className="w-full py-2 rounded-xl bg-gold text-obsidian-void font-bold text-xs hover:brightness-110 active:scale-95 disabled:opacity-40 transition-all flex items-center justify-center gap-1.5"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Synthesizing Pipeline...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={13} />
                    <span>Generate New Video Pipeline</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Active Scene Directives Inspector */}
          <div className="glass-panel rounded-2xl p-5 border border-obsidian-border space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-obsidian-border">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-200 font-mono flex items-center gap-1.5">
                <Sliders size={13} className="text-gold" />
                Scene 0{currentScene?.sceneNumber} Directives
              </h3>
              <span className="text-[10px] text-gold font-mono font-semibold">
                {currentScene?.duration}
              </span>
            </div>

            {/* Camera & Lighting */}
            <div className="space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="text-gray-400">Camera Angle:</span>
                <span className="text-white font-medium text-right">{currentScene?.cameraAngle}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-gray-400">Lighting Mood:</span>
                <span className="text-emerald-400 font-medium text-right">{currentScene?.lighting}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-gray-400">Environment:</span>
                <span className="text-gray-300 font-medium text-right">{currentScene?.environment}</span>
              </div>
            </div>

            {/* Image Synthesis Prompt */}
            <div className="space-y-1.5 pt-2 border-t border-obsidian-border">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-gray-300 font-semibold">Keyframe Image Prompt:</span>
                <button
                  onClick={() => copyToClipboard("img", currentScene?.imagePrompt || "")}
                  className="text-gold hover:text-white flex items-center gap-1 text-[10px]"
                >
                  {copiedField === "img" ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>{copiedField === "img" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div className="p-2.5 rounded-xl bg-obsidian-card border border-obsidian-border text-[11px] text-gray-400 font-mono leading-relaxed line-clamp-3 hover:line-clamp-none transition-all">
                {currentScene?.imagePrompt}
              </div>
            </div>

            {/* Video Motion Prompt */}
            <div className="space-y-1.5 pt-2 border-t border-obsidian-border">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-gray-300 font-semibold">Video Motion Prompt:</span>
                <button
                  onClick={() => copyToClipboard("motion", currentScene?.videoMotionPrompt || "")}
                  className="text-gold hover:text-white flex items-center gap-1 text-[10px]"
                >
                  {copiedField === "motion" ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>{copiedField === "motion" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div className="p-2.5 rounded-xl bg-obsidian-card border border-obsidian-border text-[11px] text-gray-400 font-mono leading-relaxed line-clamp-3 hover:line-clamp-none transition-all">
                {currentScene?.videoMotionPrompt}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Render Modal */}
      {isRendering && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-panel max-w-lg w-full rounded-2xl p-6 border border-gold/40 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-obsidian-border">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-gold" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                  Rendering Production Master
                </h3>
              </div>
              <span className="text-xs text-gold font-mono font-bold">{renderProgress}%</span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 rounded-full bg-obsidian-card overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-gold to-gold-mid transition-all duration-300"
                style={{ width: `${renderProgress}%` }}
              />
            </div>

            {/* Step Checklists */}
            <div className="space-y-3 text-xs">
              <div className={`flex items-center gap-2.5 ${renderStep >= 1 ? "text-white" : "text-gray-500"}`}>
                {renderStep > 1 ? (
                  <CheckCircle2 size={16} className="text-emerald-400" />
                ) : (
                  <Loader2 size={16} className="animate-spin text-gold" />
                )}
                <span>1. Generating 4K 3D Keyframe Renders (Scenes 1-4)</span>
              </div>

              <div className={`flex items-center gap-2.5 ${renderStep >= 2 ? "text-white" : "text-gray-500"}`}>
                {renderStep > 2 ? (
                  <CheckCircle2 size={16} className="text-emerald-400" />
                ) : renderStep === 2 ? (
                  <Loader2 size={16} className="animate-spin text-gold" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-gray-600" />
                )}
                <span>2. Synthesizing Telugu Dialogues (Edge-TTS te-IN-MohanNeural)</span>
              </div>

              <div className={`flex items-center gap-2.5 ${renderStep >= 3 ? "text-white" : "text-gray-500"}`}>
                {renderStep > 3 ? (
                  <CheckCircle2 size={16} className="text-emerald-400" />
                ) : renderStep === 3 ? (
                  <Loader2 size={16} className="animate-spin text-gold" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-gray-600" />
                )}
                <span>3. Mixing BGM Score & Sound Effects Stems</span>
              </div>

              <div className={`flex items-center gap-2.5 ${renderStep >= 4 ? "text-white" : "text-gray-500"}`}>
                {isRenderComplete ? (
                  <CheckCircle2 size={16} className="text-emerald-400" />
                ) : renderStep === 4 ? (
                  <Loader2 size={16} className="animate-spin text-gold" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-gray-600" />
                )}
                <span>4. FFmpeg Master Video Assembly & 4K H.264 Encoding</span>
              </div>
            </div>

            {/* Final Actions */}
            {isRenderComplete ? (
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  onClick={() => setIsRendering(false)}
                  className="px-4 py-2 rounded-xl bg-obsidian-card border border-obsidian-border text-gray-300 text-xs hover:text-white"
                >
                  Close
                </button>
                <a
                  href="#download"
                  onClick={(e) => {
                    e.preventDefault();
                    alert("Production Master compiled successfully! Ready for export.");
                    setIsRendering(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-gold text-obsidian-void text-xs font-bold hover:brightness-110 flex items-center gap-2"
                >
                  <Download size={14} />
                  <span>Download Master (MP4)</span>
                </a>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

export default function VideoStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh] text-gold text-xs animate-pulse">
          Loading LAVENORA Video Studio...
        </div>
      }
    >
      <VideoStudioContent />
    </Suspense>
  );
}
