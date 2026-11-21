"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";
import {
  Sparkles,
  Clapperboard,
  Film,
  Users,
  ArrowRight,
  Send,
  MessageSquare,
  Wand2,
  Video,
  Compass,
  Languages,
  Play,
  CheckCircle2,
} from "lucide-react";
import { createProjectFromPrompt, getAllProjects } from "@/lib/store/projectStore";

type CreationMode = "auto" | "video" | "story" | "character" | "director" | "chat";

export default function HomePage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<CreationMode>("auto");
  const [language, setLanguage] = useState<"auto" | "telugu" | "english">("auto");

  const modeOptions: Array<{
    id: CreationMode;
    label: string;
    icon: any;
    placeholder: string;
    route: string;
  }> = [
    {
      id: "auto",
      label: "⚡ Auto-Direct AI",
      icon: Sparkles,
      placeholder:
        language === "telugu"
          ? "మీరు ఏమి సృష్టించాలనుకుంటున్నారో ఇక్కడ రాయండి (ఉదా: తెలుగు డైలాగ్స్‌తో 3D కార్టూన్ వీడియో)..."
          : "Describe what you want to imagine or create today in English or Telugu...",
      route: "/studio/video",
    },
    {
      id: "video",
      label: "🎬 3D Cartoon / Video",
      icon: Video,
      placeholder:
        language === "telugu"
          ? "చిన్న పిల్లాడు అడవిలో మాయా డ్రాగన్‌ను కనుగొనే 3D కార్టూన్ వీడియోను రూపొందించండి..."
          : "Create a 3D animated cartoon or cinematic video with scene breakdown and audio...",
      route: "/studio/video",
    },
    {
      id: "story",
      label: "📜 Screenplay Studio",
      icon: Clapperboard,
      placeholder:
        language === "telugu"
          ? "రహస్య కాలచక్రం గురించి ఒక వైజ్ఞానిక సినిమా స్క్రిప్ట్ రాయండి..."
          : "Write a full 4-act movie screenplay with bilingual dialogues and scene sluglines...",
      route: "/studio/story",
    },
    {
      id: "character",
      label: "👤 Character Studio",
      icon: Users,
      placeholder:
        language === "telugu"
          ? "సాహసోపేతమైన గ్రామీణ యువ శాస్త్రవేత్త క్యారెక్టర్‌ను డిజైన్ చేయండి..."
          : "Design a consistent character anchor with visual traits, costume, and voice cadence...",
      route: "/studio/characters",
    },
    {
      id: "director",
      label: "🎥 Scene Director",
      icon: Compass,
      placeholder:
        language === "telugu"
          ? "కెమెరా యాంగిల్స్ మరియు లైటింగ్ వివరాలతో 4 సీన్ల స్టోరీబోర్డ్ తయారుచేయండి..."
          : "Generate a 4-scene director storyboard with camera movements and lighting cues...",
      route: "/studio/director",
    },
    {
      id: "chat",
      label: "💬 AI Chat",
      icon: MessageSquare,
      placeholder:
        language === "telugu"
          ? "LAVENORA AI ఏజెంట్‌తో తెలుగులో స్వేచ్ఛగా మాట్లాడండి..."
          : "Converse naturally with LAVENORA creative agent...",
      route: "/chat",
    },
  ];

  const currentModeConfig = modeOptions.find((m) => m.id === mode) || modeOptions[0];

  const handleLaunchCreation = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = prompt.trim();
    if (!query) return;

    // Save generated project to client store
    const project = createProjectFromPrompt(
      query,
      mode === "auto" || mode === "chat" ? undefined : mode
    );

    // Route appropriately
    if (mode === "chat") {
      router.push(`/chat?prompt=${encodeURIComponent(query)}`);
    } else if (mode === "story") {
      router.push(`/studio/story?prompt=${encodeURIComponent(query)}`);
    } else if (mode === "character") {
      router.push(`/studio/characters?prompt=${encodeURIComponent(query)}`);
    } else if (mode === "director") {
      router.push(`/studio/director?prompt=${encodeURIComponent(query)}`);
    } else if (mode === "video") {
      router.push(`/studio/video?prompt=${encodeURIComponent(query)}`);
    } else {
      // Auto: detect based on project type
      if (project.type === "character") {
        router.push(`/studio/characters?prompt=${encodeURIComponent(query)}`);
      } else if (project.type === "story") {
        router.push(`/studio/story?prompt=${encodeURIComponent(query)}`);
      } else {
        router.push(`/studio/video?prompt=${encodeURIComponent(query)}`);
      }
    }
  };

  const quickStarters = [
    {
      title: "3D Cartoon Animation",
      teluguTitle: "ది లాస్ట్ డ్రాగన్ (The Lost Dragon)",
      desc: "Pixar-inspired 3D animation about a small boy who discovers a friendly magical dragon in a forest with authentic Telugu dialogues.",
      icon: Wand2,
      badge: "4 Scenes • 3D Pixar Style",
      route: "/studio/video",
      prompt:
        "Create a cinematic 3D cartoon about a small boy who discovers a friendly magical dragon in a forest. Make it emotional, use Telugu dialogues, and give it a happy ending.",
    },
    {
      title: "Cinematic Movie Screenplay",
      teluguTitle: "కాలచక్రం (The Illegal Timeline)",
      desc: "High-concept sci-fi narrative with scene sluglines, camera directions, and bilingual Telugu & English dialogues.",
      icon: Clapperboard,
      badge: "Screenplay • Neo-Noir Sci-Fi",
      route: "/studio/story",
      prompt:
        "Write a high-concept sci-fi short film script about a memory curator discovering an illegal timeline. Include scene breakdown and camera angles.",
    },
    {
      title: "Character Design Anchor",
      teluguTitle: "విద్యాధర్ — The Clockwork Prodigy",
      desc: "Generate character visual consistency turnaround profiles, facial traits, brass steampunk attire, and voice personality.",
      icon: Users,
      badge: "Turnaround Anchor • Steampunk",
      route: "/studio/characters",
      prompt:
        "Design a consistent character: An 18-year-old fearless village inventor with brass goggles and traditional attire.",
    },
    {
      title: "Visual Scene Director",
      teluguTitle: "స్టోరీబోర్డ్ & కెమెరా డైరెక్షన్",
      desc: "End-to-end 4-scene storyboard with Steadicam tracking, volumetric lighting cues, and video motion synthesis prompts.",
      icon: Film,
      badge: "4K Storyboard • Camera Cues",
      route: "/studio/director",
      prompt:
        "Produce a cinematic 4-scene storyboard about an ancient temple hidden beneath futuristic city ruins with camera movements.",
    },
  ];

  const quickTeluguChips = [
    {
      label: "🐉 3D డ్రాగన్ కార్టూన్ (Telugu 3D Cartoon)",
      prompt:
        "Create a 3D animated cartoon about a small boy named Arjun and a cute baby dragon Tejas in Telugu with happy ending",
      targetMode: "video" as CreationMode,
    },
    {
      label: "⏳ సైన్స్ ఫిక్షన్ స్క్రీన్ ప్లే (Sci-Fi Screenplay)",
      prompt:
        "Write a high-concept sci-fi short film screenplay in Telugu about an archivist discovering a forbidden timeline",
      targetMode: "story" as CreationMode,
    },
    {
      label: "👤 స్టీంపంక్ హీరో క్యారెక్టర్ (Character Anchor)",
      prompt:
        "Design a consistent hero character: 18-year-old Indian inventor Vidyadhar with brass goggles and clockwork gauntlet",
      targetMode: "character" as CreationMode,
    },
  ];

  const handleChipClick = (chip: (typeof quickTeluguChips)[0]) => {
    setPrompt(chip.prompt);
    setMode(chip.targetMode);
    createProjectFromPrompt(chip.prompt, chip.targetMode);
    if (chip.targetMode === "video") {
      router.push(`/studio/video?prompt=${encodeURIComponent(chip.prompt)}`);
    } else if (chip.targetMode === "story") {
      router.push(`/studio/story?prompt=${encodeURIComponent(chip.prompt)}`);
    } else if (chip.targetMode === "character") {
      router.push(`/studio/characters?prompt=${encodeURIComponent(chip.prompt)}`);
    }
  };

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-4 md:px-8 py-10 max-w-6xl mx-auto space-y-8">
      {/* Hero Brand Section */}
      <div className="flex flex-col items-center text-center gap-3">
        <LavenoraLogo size={80} />
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-wider text-gold-gradient font-sans mt-1">
          LAVENORA
        </h1>
        <p className="text-xs md:text-sm tracking-[0.3em] uppercase text-gray-400 font-mono">
          IMAGINE • CREATE • BEYOND
        </p>

        <div className="flex items-center gap-2 mt-1">
          <span className="px-3 py-1 rounded-full bg-gold/10 border border-gold/30 text-gold text-xs font-mono">
            Telugu (తెలుగు) & English Creative Intelligence
          </span>
        </div>

        <p className="max-w-xl text-gray-400 text-xs md:text-sm mt-1 leading-relaxed">
          Your personal AI creative platform. Type any vision to synthesize 3D cartoon animations,
          cinematic screenplays, character anchors, and 4-scene video storyboards.
        </p>
      </div>

      {/* Creation Mode Tabs Bar */}
      <div className="w-full max-w-3xl">
        <div className="flex items-center justify-start md:justify-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
          {modeOptions.map((opt) => {
            const Icon = opt.icon;
            const isSelected = mode === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setMode(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 border ${
                  isSelected
                    ? "bg-gold text-obsidian-void border-gold shadow-md shadow-gold/20 font-bold"
                    : "glass-panel text-gray-400 border-obsidian-border hover:border-gold/30 hover:text-white"
                }`}
              >
                <Icon size={13} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Creation Prompt Box */}
        <form onSubmit={handleLaunchCreation} className="relative mt-2">
          <div className="glass-panel rounded-2xl p-2.5 flex items-center gap-3 border border-obsidian-border focus-within:border-gold/60 shadow-2xl shadow-gold/5 transition-all">
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleLaunchCreation();
                }
              }}
              placeholder={currentModeConfig.placeholder}
              className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none resize-none leading-relaxed"
            />

            <div className="flex items-center gap-2 pr-1">
              {/* Language Switcher */}
              <button
                type="button"
                onClick={() => setLanguage(language === "telugu" ? "auto" : "telugu")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all ${
                  language === "telugu"
                    ? "bg-violet-600/30 border-violet-400 text-violet-300"
                    : "bg-obsidian-card border-obsidian-border text-gray-400 hover:text-white"
                }`}
                title="Toggle Telugu Mode"
              >
                {language === "telugu" ? "తెలుగు" : "Lang: Auto"}
              </button>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!prompt.trim()}
                className="p-3 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-bold disabled:opacity-40 hover:brightness-110 active:scale-95 transition-all flex items-center justify-center flex-shrink-0 shadow-lg shadow-gold/20"
                title="Create Production"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </form>

        {/* Quick Suggestion Chips */}
        <div className="flex flex-wrap items-center gap-2 mt-3 justify-center text-xs">
          <span className="text-[11px] text-gray-500 font-mono">Instant Presets:</span>
          {quickTeluguChips.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => handleChipClick(chip)}
              className="px-2.5 py-1 rounded-lg bg-obsidian-card/80 border border-obsidian-border hover:border-gold/40 text-gray-300 hover:text-gold text-xs transition-colors"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Creative Action Cards */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        {quickStarters.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              onClick={() => {
                createProjectFromPrompt(item.prompt);
                router.push(`${item.route}?prompt=${encodeURIComponent(item.prompt)}`);
              }}
              className="glass-panel glass-panel-hover rounded-2xl p-5 text-left flex flex-col justify-between transition-all duration-300 group cursor-pointer border border-obsidian-border hover:border-gold/40 relative"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-obsidian-card border border-obsidian-border text-gold group-hover:border-gold/40 transition-colors">
                      <Icon size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white group-hover:text-gold transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-gold/80 font-mono">{item.teluguTitle}</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-black/40 border border-white/10 text-[10px] text-gray-400 font-mono">
                    {item.badge}
                  </span>
                </div>

                <p className="text-xs text-gray-400 mt-3 leading-relaxed">
                  {item.desc}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 mt-3 border-t border-obsidian-border/50 text-xs text-gold font-semibold">
                <span>Launch Production Studio</span>
                <ArrowRight
                  size={15}
                  className="group-hover:translate-x-1.5 transition-transform"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
