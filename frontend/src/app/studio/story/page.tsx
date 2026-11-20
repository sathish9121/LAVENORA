"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, Clapperboard, Plus, BookOpen } from "lucide-react";

export default function StoryStudioPage() {
  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between pb-6 border-b border-obsidian-border">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Sparkles className="text-gold" size={24} />
            <span>Story & Screenplay Studio</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Generate and refine narrative arcs, screenplays, character dialogues, and Telugu scripts.
          </p>
        </div>
        <Link
          href="/chat?prompt=Write%20an%20original%20cinematic%20screenplay%20with%20Telugu%20and%20English%20dialogues"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gold text-obsidian-void text-xs font-semibold hover:brightness-110 transition-all"
        >
          <Plus size={15} />
          <span>New Screenplay</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        <div className="glass-panel rounded-2xl p-6 border-dashed border-obsidian-border text-center flex flex-col items-center justify-center min-h-[220px]">
          <BookOpen className="text-gray-500 mb-3" size={32} />
          <h3 className="text-sm font-semibold text-gray-200">No Stories Saved Yet</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-xs">
            Start a creative session in AI Chat or click "New Screenplay" to draft your first scene breakdown.
          </p>
        </div>
      </div>
    </div>
  );
}
