"use client";

import React from "react";
import Link from "next/link";
import { Compass, Plus, Film } from "lucide-react";

export default function DirectorPage() {
  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between pb-6 border-b border-obsidian-border">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Compass className="text-gold" size={24} />
            <span>Scene Director & Storyboard</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Direct camera movement, lighting, scene duration, and visual prompts for each scene.
          </p>
        </div>
        <Link
          href="/chat?prompt=Create%20a%204-scene%20storyboard%20with%20camera%20angles%20and%20lighting%20cues"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gold text-obsidian-void text-xs font-semibold hover:brightness-110 transition-all"
        >
          <Plus size={15} />
          <span>New Storyboard</span>
        </Link>
      </div>

      <div className="mt-8 glass-panel rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[240px]">
        <Film className="text-gray-500 mb-3" size={36} />
        <h3 className="text-sm font-semibold text-gray-200">Visual Storyboard Canvas</h3>
        <p className="text-xs text-gray-400 mt-1 max-w-md">
          Interactive scene cards and keyframe inspectors will appear here when you create a video project.
        </p>
      </div>
    </div>
  );
}
