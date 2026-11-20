"use client";

import React from "react";
import Link from "next/link";
import { Video, Plus, Play } from "lucide-react";

export default function VideoStudioPage() {
  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between pb-6 border-b border-obsidian-border">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Video className="text-gold" size={24} />
            <span>Video Studio & Timeline</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Assembled video preview, multi-track timeline, natural language scene-diff editing, and export.
          </p>
        </div>
        <Link
          href="/chat?prompt=Create%20a%20cinematic%203D%20cartoon%20video%20with%20Telugu%20dialogue"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gold text-obsidian-void text-xs font-semibold hover:brightness-110 transition-all"
        >
          <Plus size={15} />
          <span>Generate New Video</span>
        </Link>
      </div>

      <div className="mt-8 glass-panel rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[260px]">
        <Play className="text-gold/60 mb-3" size={40} />
        <h3 className="text-sm font-semibold text-gray-200">Video Timeline & Player</h3>
        <p className="text-xs text-gray-400 mt-1 max-w-md">
          Full video scrubbing, subtitle toggles, audio stems, and individual scene regeneration controls will be active here.
        </p>
      </div>
    </div>
  );
}
