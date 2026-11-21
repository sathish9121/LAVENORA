"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Compass,
  Film,
  Camera,
  Layers,
  Copy,
  Check,
  Volume2,
  Video,
  Sparkles,
  Sliders,
} from "lucide-react";
import {
  getCurrentProject,
  createProjectFromPrompt,
  CreativeProject,
} from "@/lib/store/projectStore";

function DirectorContent() {
  const searchParams = useSearchParams();
  const promptQuery = searchParams.get("prompt");

  const [project, setProject] = useState<CreativeProject | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);

  useEffect(() => {
    if (promptQuery) {
      const generated = createProjectFromPrompt(promptQuery, "director");
      setProject(generated);
    } else {
      const current = getCurrentProject();
      if (!current.scenes || current.scenes.length === 0) {
        const defaultDirector = createProjectFromPrompt(
          "Create a 4-scene storyboard with camera angles and lighting cues",
          "director"
        );
        setProject(defaultDirector);
      } else {
        setProject(current);
      }
    }
  }, [promptQuery]);

  const copyToClipboard = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const speakTelugu = (text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "te-IN";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  if (!project || !project.scenes || project.scenes.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-gold text-xs animate-pulse">
        Loading Scene Director Storyboard...
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-obsidian-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-mono uppercase tracking-wider border border-amber-500/30">
              Visual Scene Director & Storyboard
            </span>
            <span className="text-xs text-gray-400 font-mono">
              {project.scenes.length} Scenes • Full Camera Motion Cues
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
            {project.title}
          </h1>
          <p className="text-xs text-gray-400 mt-1 max-w-2xl leading-relaxed">
            {project.tagline}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/studio/video"
            className="px-3.5 py-2 rounded-xl bg-gold text-obsidian-void text-xs font-bold hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5"
          >
            <Video size={14} />
            <span>Launch in Video Studio</span>
          </Link>
        </div>
      </div>

      {/* 4-Scene Storyboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {project.scenes.map((scene, idx) => {
          return (
            <div
              key={idx}
              className="glass-panel rounded-2xl p-6 border border-obsidian-border hover:border-gold/30 transition-all space-y-4"
            >
              {/* Scene Card Header */}
              <div className="flex items-center justify-between pb-3 border-b border-obsidian-border">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-gold/15 text-gold text-xs font-mono font-bold">
                    SCENE 0{scene.sceneNumber}
                  </span>
                  <h3 className="text-sm font-bold text-white truncate max-w-[220px]">
                    {scene.title}
                  </h3>
                </div>
                <span className="text-[11px] text-gray-400 font-mono">{scene.duration}</span>
              </div>

              {/* Badges: Camera & Lighting */}
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2 py-1 rounded-lg bg-obsidian-card border border-obsidian-border text-emerald-300 font-mono flex items-center gap-1">
                  <Camera size={12} />
                  {scene.cameraAngle}
                </span>
                <span className="px-2 py-1 rounded-lg bg-obsidian-card border border-obsidian-border text-amber-300 font-mono">
                  💡 {scene.lighting}
                </span>
              </div>

              {/* Action Beat */}
              <div className="text-xs text-gray-300 leading-relaxed font-sans bg-obsidian-card/60 p-3 rounded-xl border border-obsidian-border/60">
                {scene.action}
              </div>

              {/* Telugu Dialogue */}
              <div className="glass-panel rounded-xl p-3 bg-black/40 border border-gold/20">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-gold font-mono uppercase">Telugu Dialogue:</span>
                  <button
                    onClick={() => speakTelugu(scene.dialogueTelugu)}
                    className="text-gold hover:text-white p-0.5"
                    title="Speak Telugu"
                  >
                    <Volume2 size={13} />
                  </button>
                </div>
                <p className="text-xs font-bold text-gold font-sans">"{scene.dialogueTelugu}"</p>
                <p className="text-[10px] text-gray-400 italic mt-0.5 font-sans">
                  ({scene.dialogueEnglish})
                </p>
              </div>

              {/* Generation Prompts with Copy */}
              <div className="space-y-2 pt-2 border-t border-obsidian-border text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Keyframe Prompt:</span>
                  <button
                    onClick={() => copyToClipboard(`img-${idx}`, scene.imagePrompt)}
                    className="text-gold hover:text-white flex items-center gap-1 text-[10px]"
                  >
                    {copiedKey === `img-${idx}` ? (
                      <Check size={11} className="text-emerald-400" />
                    ) : (
                      <Copy size={11} />
                    )}
                    <span>{copiedKey === `img-${idx}` ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <div className="p-2 rounded-lg bg-obsidian-card text-[10px] text-gray-400 font-mono line-clamp-2 hover:line-clamp-none transition-all">
                  {scene.imagePrompt}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-gray-400">Video Motion Prompt:</span>
                  <button
                    onClick={() => copyToClipboard(`motion-${idx}`, scene.videoMotionPrompt)}
                    className="text-gold hover:text-white flex items-center gap-1 text-[10px]"
                  >
                    {copiedKey === `motion-${idx}` ? (
                      <Check size={11} className="text-emerald-400" />
                    ) : (
                      <Copy size={11} />
                    )}
                    <span>{copiedKey === `motion-${idx}` ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <div className="p-2 rounded-lg bg-obsidian-card text-[10px] text-gray-400 font-mono line-clamp-2 hover:line-clamp-none transition-all">
                  {scene.videoMotionPrompt}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function DirectorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh] text-gold text-xs animate-pulse">
          Loading Scene Director...
        </div>
      }
    >
      <DirectorContent />
    </Suspense>
  );
}
