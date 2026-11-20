"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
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
} from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");

  const handleLaunchChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;
    router.push(`/chat?prompt=${encodeURIComponent(prompt)}`);
  };

  const quickStarters = [
    {
      title: "3D Cartoon Animation",
      desc: "Pixar-inspired animation about an emotional creature in a mystical forest with Telugu dialogues.",
      icon: Wand2,
      prompt: "Create a cinematic 3D cartoon about a small boy who discovers a friendly magical dragon in a forest. Make it emotional, use Telugu dialogues, and give it a happy ending.",
    },
    {
      title: "Cinematic Movie Screenplay",
      desc: "Full 4-act sci-fi narrative with camera directions, scene breakdown, and multilingual dialogues.",
      icon: Clapperboard,
      prompt: "Write a high-concept sci-fi short film script about a memory curator discovering an illegal timeline. Include scene breakdown and camera angles.",
    },
    {
      title: "Character Design Anchor",
      desc: "Generate character visual consistency profile, clothing traits, and voice personality.",
      icon: Users,
      prompt: "Design a consistent character: An 18-year-old fearless village inventor with brass goggles and traditional attire.",
    },
    {
      title: "Cinematic Video Production",
      desc: "End-to-end prompt-to-video workflow with sound effects, background score, and subtitles.",
      icon: Film,
      prompt: "Produce a cinematic realistic trailer video about an ancient temple hidden beneath futuristic city ruins.",
    },
  ];

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-6 py-12 max-w-5xl mx-auto">
      {/* Hero Brand Section */}
      <div className="flex flex-col items-center text-center gap-4 mb-8">
        <LavenoraLogo size={76} />
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-wider text-gold-gradient font-sans mt-2">
          LAVENORA
        </h1>
        <p className="text-sm md:text-base tracking-[0.3em] uppercase text-gray-400 font-mono">
          IMAGINE • CREATE • BEYOND
        </p>
        <p className="max-w-xl text-gray-400 text-sm mt-1 leading-relaxed">
          Your personal AI creative intelligence platform. Converse naturally, draft original screenplays, anchor consistent characters, and synthesize cinematic videos in Telugu and English.
        </p>
      </div>

      {/* Main Creation Prompt Box */}
      <form
        onSubmit={handleLaunchChat}
        className="w-full max-w-2xl relative mb-12"
      >
        <div className="glass-panel rounded-2xl p-2 flex items-center gap-3 border border-obsidian-border focus-within:border-gold/50 shadow-2xl shadow-gold/5 transition-all">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe what you want to imagine or create today..."
            className="w-full bg-transparent px-4 py-3 text-sm md:text-base text-white placeholder-gray-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!prompt.trim()}
            className="p-3 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-semibold disabled:opacity-40 hover:brightness-110 active:scale-95 transition-all flex items-center justify-center flex-shrink-0"
          >
            <Send size={18} />
          </button>
        </div>
      </form>

      {/* Quick Creative Actions */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
        {quickStarters.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={idx}
              onClick={() => {
                router.push(`/chat?prompt=${encodeURIComponent(item.prompt)}`);
              }}
              className="glass-panel glass-panel-hover rounded-2xl p-5 text-left flex items-start gap-4 transition-all duration-300 group"
            >
              <div className="p-3 rounded-xl bg-obsidian-card border border-obsidian-border text-gold group-hover:border-gold/40 transition-colors">
                <Icon size={22} />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white group-hover:text-gold transition-colors">
                    {item.title}
                  </h3>
                  <ArrowRight
                    size={15}
                    className="text-gray-500 group-hover:text-gold group-hover:translate-x-1 transition-all"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
