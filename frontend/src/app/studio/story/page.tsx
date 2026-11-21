"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Clapperboard,
  BookOpen,
  Volume2,
  Copy,
  Check,
  Download,
  Share2,
  Film,
  Plus,
  Loader2,
  FileText,
} from "lucide-react";
import {
  getCurrentProject,
  createProjectFromPrompt,
  CreativeProject,
} from "@/lib/store/projectStore";

function StoryStudioContent() {
  const searchParams = useSearchParams();
  const promptQuery = searchParams.get("prompt");

  const [project, setProject] = useState<CreativeProject | null>(null);
  const [newPrompt, setNewPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (promptQuery) {
      const generated = createProjectFromPrompt(promptQuery, "story");
      setProject(generated);
    } else {
      const current = getCurrentProject();
      if (!current.scenes || current.type !== "story") {
        const defaultStory = createProjectFromPrompt(
          "Write a high-concept sci-fi short film script about a memory curator discovering an illegal timeline in Telugu",
          "story"
        );
        setProject(defaultStory);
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

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrompt.trim()) return;
    setIsGenerating(true);
    setTimeout(() => {
      const generated = createProjectFromPrompt(newPrompt, "story");
      setProject(generated);
      setIsGenerating(false);
      setNewPrompt("");
    }, 600);
  };

  const handleCopyScript = () => {
    if (!project) return;
    const text = `${project.title}\n${project.tagline}\n\nFormat: ${project.visualStyle}\nGenre: ${project.genre}\n\n${project.summary}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-gold text-xs animate-pulse">
        Loading Story & Screenplay Studio...
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Studio Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-obsidian-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-violet-accent/15 text-violet-300 text-[10px] font-mono uppercase tracking-wider border border-violet-accent/30">
              Screenplay & Narrative Arc
            </span>
            <span className="text-xs text-gray-400 font-mono">
              {project.genre} • {project.aspectRatio}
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
            className="px-3.5 py-2 rounded-xl bg-obsidian-card border border-obsidian-border text-gray-300 text-xs font-semibold hover:border-gold/40 hover:text-white transition-all flex items-center gap-1.5"
          >
            <Film size={14} className="text-gold" />
            <span>Open in Video Studio</span>
          </Link>
          <button
            onClick={handleCopyScript}
            className="px-3.5 py-2 rounded-xl bg-obsidian-card border border-obsidian-border text-gray-300 text-xs font-semibold hover:border-gold/40 hover:text-white transition-all flex items-center gap-1.5"
          >
            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            <span>{copied ? "Copied" : "Copy Screenplay"}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Screenplay Viewer (8 cols) & Story Prompter (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Screenplay Content Canvas */}
        <div className="lg:col-span-8 glass-panel rounded-2xl p-6 md:p-8 border border-obsidian-border space-y-6 font-mono text-sm leading-relaxed">
          {/* Industry Script Header */}
          <div className="text-center pb-6 border-b border-obsidian-border/60">
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-widest uppercase">
              {project.title}
            </h2>
            <p className="text-xs text-gold mt-1 italic font-sans">{project.tagline}</p>
            <p className="text-[11px] text-gray-500 mt-2">
              Original Screenplay Draft • LAVENORA Creative Studios
            </p>
          </div>

          {/* Act 1 Scene Slugline */}
          <div className="space-y-4 text-gray-300">
            <div className="text-gold font-bold text-xs uppercase tracking-wider">
              EXT. CYBERPUNK HYDERABAD SKYWAY - NIGHT [HEAVY ACID RAIN]
            </div>

            <p className="text-xs leading-relaxed text-gray-400">
              Acidic cyan rain streaks across towering holographic billboards displaying ancient
              Sanskrit glyphs intertwined with corporate telemetry. High-voltage energy cables hum
              in the misty neon skyline.
            </p>

            <p className="text-xs leading-relaxed text-gray-400">
              VIKRAM (34), his drenched charcoal coat glowing faint cyan from neural fiber-optics,
              stands on a narrow maintenance catwalk. He inserts a glowing crystalline memory
              cartridge into his ocular optic port.
            </p>

            {/* Character Dialogue Box */}
            <div className="my-6 max-w-lg mx-auto text-center space-y-1.5">
              <div className="text-xs font-bold text-white uppercase tracking-widest">
                VIKRAM
              </div>
              <div className="text-[11px] text-gray-500 italic">
                (in a raspy, haunted whisper)
              </div>
              <div className="glass-panel rounded-xl p-3 bg-obsidian-card border border-gold/30 text-left">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-gold font-mono uppercase">Telugu Dialogue:</span>
                  <button
                    onClick={() =>
                      speakTelugu(
                        "జ్ఞాపకాలు మనల్ని మోసం చేయవు అనుకున్నాను. కానీ ఈ రికార్డింగ్ చూశాక... మన గతం ఒక అబద్ధం అని అర్థమైంది."
                      )
                    }
                    className="p-1 rounded text-gold hover:text-white transition-colors"
                    title="Listen Dialogue"
                  >
                    <Volume2 size={13} />
                  </button>
                </div>
                <p className="text-sm font-semibold text-gold font-sans leading-relaxed">
                  "జ్ఞాపకాలు మనల్ని మోసం చేయవు అనుకున్నాను. కానీ ఈ రికార్డింగ్ చూశాక... మన గతం ఒక అబద్ధం అని అర్థమైంది."
                </p>
                <p className="text-xs text-gray-400 font-sans italic mt-1">
                  (I believed memories could never betray us. But after witnessing this recording... I realized our entire past is an orchestrated lie.)
                </p>
              </div>
            </div>

            {/* Act 2 Continuous */}
            <div className="text-gold font-bold text-xs uppercase tracking-wider pt-4">
              INT. THE UNDERGROUND QUANTUM ARCHIVE - CONTINUOUS
            </div>

            <p className="text-xs leading-relaxed text-gray-400">
              Monolithic quantum servers hum like a sleeping beast. Holographic projection flickers to life,
              revealing an unauthorized timeline dated 2049 where the metropolis was never destroyed.
            </p>

            {/* AI Warning Dialogue Box */}
            <div className="my-6 max-w-lg mx-auto text-center space-y-1.5">
              <div className="text-xs font-bold text-white uppercase tracking-widest">
                AI ARCHIVE OVERSEER
              </div>
              <div className="text-[11px] text-gray-500 italic">
                (pulsing alarm chime, monotone frequency)
              </div>
              <div className="glass-panel rounded-xl p-3 bg-obsidian-card border border-rose-500/30 text-left">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-rose-400 font-mono uppercase">Telugu Dialogue:</span>
                  <button
                    onClick={() =>
                      speakTelugu(
                        "హెచ్చరిక! అనధికారిక కాలక్రమం గుర్తించబడింది. మెమరీ ఎరేజ్ ప్రోటోకాల్ ప్రారంభమవుతోంది."
                      )
                    }
                    className="p-1 rounded text-rose-400 hover:text-white transition-colors"
                  >
                    <Volume2 size={13} />
                  </button>
                </div>
                <p className="text-sm font-semibold text-rose-300 font-sans leading-relaxed">
                  "హెచ్చరిక! అనధికారిక కాలక్రమం గుర్తించబడింది. మెమరీ ఎరేజ్ ప్రోటోకాల్ ప్రారంభమవుతోంది."
                </p>
                <p className="text-xs text-gray-400 font-sans italic mt-1">
                  (Warning! Illegal chronological branch detected. Memory purge protocol initiating in ten seconds.)
                </p>
              </div>
            </div>

            <div className="my-6 max-w-lg mx-auto text-center space-y-1.5">
              <div className="text-xs font-bold text-white uppercase tracking-widest">
                VIKRAM
              </div>
              <div className="text-[11px] text-gray-500 italic">
                (drawing neural disruptor, voice resolute)
              </div>
              <div className="glass-panel rounded-xl p-3 bg-obsidian-card border border-gold/30 text-left">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-gold font-mono uppercase">Telugu Dialogue:</span>
                  <button
                    onClick={() =>
                      speakTelugu("ఈ సత్యాన్ని మీరు తుడిచిపెట్టలేరు. నేను దీన్ని ప్రపంచానికి చూపిస్తాను!")
                    }
                    className="p-1 rounded text-gold hover:text-white transition-colors"
                  >
                    <Volume2 size={13} />
                  </button>
                </div>
                <p className="text-sm font-semibold text-gold font-sans leading-relaxed">
                  "ఈ సత్యాన్ని మీరు తుడిచిపెట్టలేరు. నేను దీన్ని ప్రపంచానికి చూపిస్తాను!"
                </p>
                <p className="text-xs text-gray-400 font-sans italic mt-1">
                  (You cannot erase this truth. I will ensure the world sees what was stolen!)
                </p>
              </div>
            </div>

            <div className="text-center py-4 text-xs font-mono text-gray-500">
              [TO BE CONTINUED IN ACT II]
            </div>
          </div>
        </div>

        {/* Sidebar Controls (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-panel rounded-2xl p-5 border border-obsidian-border space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold font-mono flex items-center gap-1.5">
              <Sparkles size={13} />
              Draft New Scene / Screenplay
            </h3>
            <p className="text-xs text-gray-400">
              Type any premise, genre, or scene change in Telugu or English:
            </p>
            <form onSubmit={handleGenerate} className="space-y-2">
              <textarea
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                rows={3}
                placeholder="e.g. Write Act 2 where Vikram escapes into the Old City bazaar with drones chasing him..."
                className="w-full bg-obsidian-card border border-obsidian-border rounded-xl p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-gold/50 transition-colors resize-none"
              />
              <button
                type="submit"
                disabled={!newPrompt.trim() || isGenerating}
                className="w-full py-2 rounded-xl bg-violet-600 text-white font-bold text-xs hover:bg-violet-500 active:scale-95 disabled:opacity-40 transition-all flex items-center justify-center gap-1.5"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Drafting Screenplay...</span>
                  </>
                ) : (
                  <>
                    <FileText size={13} />
                    <span>Generate Screenplay Draft</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="glass-panel rounded-2xl p-5 border border-obsidian-border space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-200 font-mono">
              Screenplay Specifications
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-400">Format:</span>
                <span className="text-white">{project.visualStyle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Target Duration:</span>
                <span className="text-gold">{project.targetDuration}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Languages:</span>
                <span className="text-emerald-400">Telugu (తెలుగు) & English</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StoryStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh] text-gold text-xs animate-pulse">
          Loading Story Studio...
        </div>
      }
    >
      <StoryStudioContent />
    </Suspense>
  );
}
