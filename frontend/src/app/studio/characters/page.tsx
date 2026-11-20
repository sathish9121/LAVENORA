"use client";

import React from "react";
import Link from "next/link";
import { Users, Plus, ShieldCheck } from "lucide-react";

export default function CharacterStudioPage() {
  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between pb-6 border-b border-obsidian-border">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Users className="text-gold" size={24} />
            <span>Character Studio</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Create and maintain persistent visual character anchors across scenes and projects.
          </p>
        </div>
        <Link
          href="/chat?prompt=Design%20a%20new%20consistent%20hero%20character%20with%20detailed%20visual%20traits"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gold text-obsidian-void text-xs font-semibold hover:brightness-110 transition-all"
        >
          <Plus size={15} />
          <span>New Character Anchor</span>
        </Link>
      </div>

      <div className="mt-8 glass-panel rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[240px]">
        <Users className="text-gray-500 mb-3" size={36} />
        <h3 className="text-sm font-semibold text-gray-200">Character Consistency Vault</h3>
        <p className="text-xs text-gray-400 mt-1 max-w-md">
          Characters designed here will retain their facial features, costume traits, and voice tone across multiple video scenes.
        </p>
      </div>
    </div>
  );
}
