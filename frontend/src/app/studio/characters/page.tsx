"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Users,
  Plus,
  Sparkles,
  Volume2,
  Copy,
  Check,
  ShieldCheck,
  Layers,
  Wand2,
  Film,
  Loader2,
  Palette,
} from "lucide-react";
import {
  getCurrentProject,
  createProjectFromPrompt,
  CreativeProject,
} from "@/lib/store/projectStore";

function CharacterStudioContent() {
  const searchParams = useSearchParams();
  const promptQuery = searchParams.get("prompt");

  const [project, setProject] = useState<CreativeProject | null>(null);
  const [selectedCharIdx, setSelectedCharIdx] = useState(0);
  const [newPrompt, setNewPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (promptQuery) {
      const generated = createProjectFromPrompt(promptQuery, "character");
      setProject(generated);
    } else {
      const current = getCurrentProject();
      if (!current.characters || current.characters.length === 0) {
        const defaultChar = createProjectFromPrompt(
          "Design a consistent character: An 18-year-old fearless village inventor with brass goggles and traditional attire",
          "character"
        );
        setProject(defaultChar);
      } else {
        setProject(current);
      }
    }
  }, [promptQuery]);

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
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrompt.trim()) return;
    setIsGenerating(true);
    setTimeout(() => {
      const generated = createProjectFromPrompt(newPrompt, "character");
      setProject(generated);
      setSelectedCharIdx(0);
      setIsGenerating(false);
      setNewPrompt("");
    }, 600);
  };

  if (!project || !project.characters || project.characters.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-gold text-xs animate-pulse">
        Loading Character Studio...
      </div>
    );
  }

  const char = project.characters[selectedCharIdx] || project.characters[0];

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-obsidian-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-mono uppercase tracking-wider border border-emerald-500/30">
              Character Consistency Studio
            </span>
            <span className="text-xs text-gray-400 font-mono">
              Anchor Vault • Persistent Across Scenes
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
            {char.name}
          </h1>
          <p className="text-xs text-gray-400 mt-1 max-w-2xl leading-relaxed">
            {char.role} — {project.visualStyle}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/studio/video"
            className="px-3.5 py-2 rounded-xl bg-obsidian-card border border-obsidian-border text-gray-300 text-xs font-semibold hover:border-gold/40 hover:text-white transition-all flex items-center gap-1.5"
          >
            <Film size={14} className="text-gold" />
            <span>Use in Video Studio</span>
          </Link>
        </div>
      </div>

      {/* Main Character Showcase: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Visual Turnaround Concept Sheet (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="glass-panel rounded-2xl p-6 border border-obsidian-border space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-obsidian-border">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gold font-mono flex items-center gap-2">
                <Palette size={14} />
                Master Visual Anchor Sheet
              </h3>
              <span className="text-[10px] text-emerald-400 font-mono">
                Consistency Verified
              </span>
            </div>

            {/* Simulated 3-Angle Turnaround Visual Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-obsidian-card border border-gold/30 p-4 text-center space-y-2 group hover:border-gold transition-colors">
                <div className="w-12 h-12 rounded-xl bg-gold/15 text-gold flex items-center justify-center mx-auto">
                  <Users size={22} />
                </div>
                <div className="text-[11px] font-bold text-white">Front Portrait</div>
                <div className="text-[9px] text-gray-400">Eye Level • 50mm Lens</div>
              </div>

              <div className="rounded-xl bg-obsidian-card border border-obsidian-border p-4 text-center space-y-2 group hover:border-gold transition-colors">
                <div className="w-12 h-12 rounded-xl bg-violet-accent/15 text-violet-300 flex items-center justify-center mx-auto">
                  <Sparkles size={22} />
                </div>
                <div className="text-[11px] font-bold text-white">3/4 Cinematic</div>
                <div className="text-[9px] text-gray-400">Rim Lighting • 85mm</div>
              </div>

              <div className="rounded-xl bg-obsidian-card border border-obsidian-border p-4 text-center space-y-2 group hover:border-gold transition-colors">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-300 flex items-center justify-center mx-auto">
                  <Film size={22} />
                </div>
                <div className="text-[11px] font-bold text-white">Action Pose</div>
                <div className="text-[9px] text-gray-400">Full Body • Wide Angle</div>
              </div>
            </div>

            {/* Detailed Traits Breakdown */}
            <div className="space-y-3 pt-2 text-xs">
              <div className="p-3.5 rounded-xl bg-obsidian-card border border-obsidian-border space-y-1">
                <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider">
                  Facial Structure & Physical Traits:
                </span>
                <p className="text-gray-200 leading-relaxed font-sans">{char.appearance}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-obsidian-card border border-obsidian-border space-y-1">
                <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider">
                  Signature Costume & Gear:
                </span>
                <p className="text-gray-200 leading-relaxed font-sans">{char.clothing}</p>
              </div>
            </div>

            {/* Model Generation Reference Prompt */}
            <div className="space-y-1.5 pt-2 border-t border-obsidian-border">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-gray-300 font-semibold">Master Model Reference Prompt:</span>
                <button
                  onClick={() => copyToClipboard("ref", char.referencePrompt)}
                  className="text-gold hover:text-white flex items-center gap-1 text-[10px]"
                >
                  {copiedKey === "ref" ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>{copiedKey === "ref" ? "Copied" : "Copy Prompt"}</span>
                </button>
              </div>
              <div className="p-3 rounded-xl bg-obsidian-card border border-obsidian-border text-[11px] text-gray-400 font-mono leading-relaxed">
                {char.referencePrompt}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Voice Personality & Character Creator (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Voice Personality Card */}
          <div className="glass-panel rounded-2xl p-5 border border-obsidian-border space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-obsidian-border">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-200 font-mono flex items-center gap-2">
                <Volume2 size={14} className="text-gold" />
                Voice & Telugu Cadence Profile
              </h3>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-400">Synthesized Voice ID:</span>
                <span className="text-emerald-400 font-mono font-semibold">Edge-TTS te-IN-MohanNeural</span>
              </div>
              <div className="p-3 rounded-xl bg-obsidian-card border border-obsidian-border text-gray-300 leading-relaxed">
                {char.voiceStyle}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-gold/10 border border-gold/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gold font-mono uppercase">Telugu Audio Test:</span>
                <button
                  onClick={() =>
                    speakTelugu(
                      "ఈ యంత్రం కేవలం ఇనుము కాదు... నా ఆలోచనల రెక్కలు! రేపటి సూర్యోదయానికి ఇది గగనంలో ఎగురుతుంది!"
                    )
                  }
                  className="px-2 py-1 rounded bg-gold text-obsidian-void text-[10px] font-bold hover:brightness-110 flex items-center gap-1"
                >
                  <Volume2 size={11} />
                  <span>Play Voice Sample</span>
                </button>
              </div>
              <p className="text-xs font-semibold text-white font-sans">
                "ఈ యంత్రం కేవలం ఇనుము కాదు... నా ఆలోచనల రెక్కలు! రేపటి సూర్యోదయానికి ఇది గగనంలో ఎగురుతుంది!"
              </p>
            </div>
          </div>

          {/* New Character Prompt Box */}
          <div className="glass-panel rounded-2xl p-5 border border-obsidian-border space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold font-mono flex items-center gap-1.5">
              <Wand2 size={13} />
              Design New Character Anchor
            </h3>
            <form onSubmit={handleGenerate} className="space-y-2">
              <textarea
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                rows={3}
                placeholder="Describe character age, attire, personality, and visual traits in Telugu or English..."
                className="w-full bg-obsidian-card border border-obsidian-border rounded-xl p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-gold/50 transition-colors resize-none"
              />
              <button
                type="submit"
                disabled={!newPrompt.trim() || isGenerating}
                className="w-full py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 active:scale-95 disabled:opacity-40 transition-all flex items-center justify-center gap-1.5"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Anchoring Character Traits...</span>
                  </>
                ) : (
                  <>
                    <Plus size={13} />
                    <span>Create Character Anchor</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CharacterStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh] text-gold text-xs animate-pulse">
          Loading Character Studio...
        </div>
      }
    >
      <CharacterStudioContent />
    </Suspense>
  );
}
