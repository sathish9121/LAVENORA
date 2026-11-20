"use client";

import React from "react";
import { FolderKanban, Film, Image as ImageIcon, Music, Sparkles } from "lucide-react";

export default function LibraryPage() {
  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between pb-6 border-b border-obsidian-border">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <FolderKanban className="text-gold" size={24} />
            <span>Projects & Asset Library</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Browse, manage, and download all generated stories, character sheets, video clips, and audio tracks.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
        <div className="glass-panel p-4 rounded-xl border border-obsidian-border flex items-center gap-3">
          <Film className="text-gold" size={20} />
          <div>
            <div className="text-sm font-semibold text-white">0 Videos</div>
            <div className="text-[10px] text-gray-400">Rendered Projects</div>
          </div>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-obsidian-border flex items-center gap-3">
          <ImageIcon className="text-violet-accent" size={20} />
          <div>
            <div className="text-sm font-semibold text-white">0 Images</div>
            <div className="text-[10px] text-gray-400">Keyframes & Sheets</div>
          </div>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-obsidian-border flex items-center gap-3">
          <Music className="text-emerald-400" size={20} />
          <div>
            <div className="text-sm font-semibold text-white">0 Stems</div>
            <div className="text-[10px] text-gray-400">Dialogue & Audio</div>
          </div>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-obsidian-border flex items-center gap-3">
          <Sparkles className="text-amber-400" size={20} />
          <div>
            <div className="text-sm font-semibold text-white">0 Stories</div>
            <div className="text-[10px] text-gray-400">Saved Screenplays</div>
          </div>
        </div>
      </div>

      <div className="mt-8 glass-panel rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[220px]">
        <FolderKanban className="text-gray-500 mb-3" size={36} />
        <h3 className="text-sm font-semibold text-gray-200">Library Empty</h3>
        <p className="text-xs text-gray-400 mt-1 max-w-sm">
          Generated assets will automatically be organized here by project, character, and format.
        </p>
      </div>
    </div>
  );
}
