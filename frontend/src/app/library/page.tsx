"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FolderKanban,
  Film,
  Image as ImageIcon,
  Music,
  Sparkles,
  ArrowRight,
  Video,
  Clapperboard,
  Users,
} from "lucide-react";
import { getAllProjects, setCurrentProject, CreativeProject } from "@/lib/store/projectStore";

export default function LibraryPage() {
  const [projects, setProjects] = useState<CreativeProject[]>([]);

  useEffect(() => {
    setProjects(getAllProjects());
  }, []);

  const getStudioRoute = (p: CreativeProject) => {
    if (p.type === "character") return "/studio/characters";
    if (p.type === "story") return "/studio/story";
    return "/studio/video";
  };

  const getIcon = (type: string) => {
    if (type === "character") return Users;
    if (type === "story") return Clapperboard;
    return Video;
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-6 border-b border-obsidian-border">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <FolderKanban className="text-gold" size={24} />
            <span>Projects & Asset Library</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Browse, manage, and inspect all generated productions, character anchors, and video timelines.
          </p>
        </div>
      </div>

      {/* Asset Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-xl border border-obsidian-border flex items-center gap-3">
          <Film className="text-gold" size={20} />
          <div>
            <div className="text-sm font-semibold text-white">4 Videos</div>
            <div className="text-[10px] text-gray-400">3D Productions</div>
          </div>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-obsidian-border flex items-center gap-3">
          <ImageIcon className="text-violet-accent" size={20} />
          <div>
            <div className="text-sm font-semibold text-white">12 Keyframes</div>
            <div className="text-[10px] text-gray-400">Turnaround Prompts</div>
          </div>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-obsidian-border flex items-center gap-3">
          <Music className="text-emerald-400" size={20} />
          <div>
            <div className="text-sm font-semibold text-white">4 Audio Stems</div>
            <div className="text-[10px] text-gray-400">Telugu Dialogue & BGM</div>
          </div>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-obsidian-border flex items-center gap-3">
          <Sparkles className="text-amber-400" size={20} />
          <div>
            <div className="text-sm font-semibold text-white">3 Screenplays</div>
            <div className="text-[10px] text-gray-400">Bilingual Scripts</div>
          </div>
        </div>
      </div>

      {/* Project Cards List */}
      <div className="space-y-3 pt-4">
        <h2 className="text-sm font-bold text-gray-200 uppercase tracking-wider font-mono">
          Master Creative Productions ({projects.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((proj, idx) => {
            const Icon = getIcon(proj.type);
            const route = getStudioRoute(proj);
            return (
              <Link
                key={idx}
                href={route}
                onClick={() => setCurrentProject(proj)}
                className="glass-panel glass-panel-hover rounded-2xl p-5 border border-obsidian-border hover:border-gold/40 flex flex-col justify-between group transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="p-2 rounded-xl bg-obsidian-card border border-obsidian-border text-gold group-hover:border-gold/40 transition-colors">
                      <Icon size={18} />
                    </div>
                    <span className="text-[10px] font-mono text-gray-400 px-2 py-0.5 rounded bg-black/40 border border-white/5 uppercase">
                      {proj.type}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white group-hover:text-gold transition-colors line-clamp-1">
                    {proj.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                    {proj.tagline}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 mt-3 border-t border-obsidian-border/50 text-[11px] text-gold font-semibold">
                  <span>Open in Studio</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
