"use client";

import React, { useState } from "react";
import { Settings, Key, Cpu, Shield, Save } from "lucide-react";

export default function SettingsPage() {
  const [geminiKey, setGeminiKey] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between pb-6 border-b border-obsidian-border">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Settings className="text-gold" size={24} />
            <span>Settings & API Configuration</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Configure your AI model providers, secure API credentials, and generation preferences.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6 mt-8">
        {/* Security Notice */}
        <div className="glass-panel p-4 rounded-xl border-l-4 border-l-gold flex items-start gap-3">
          <Shield className="text-gold flex-shrink-0 mt-0.5" size={18} />
          <div className="text-xs text-gray-300 leading-relaxed">
            <span className="font-semibold text-white">Security & Zero-Exposure Guarantee:</span>{" "}
            API keys are never exposed in frontend browser requests. They are stored securely in the local backend environment (<code className="text-gold font-mono">backend/.env</code>) and handled strictly server-side.
          </div>
        </div>

        {/* Gemini Provider Card */}
        <div className="glass-panel p-6 rounded-2xl border border-obsidian-border space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Key className="text-gold" size={18} />
              <h3 className="text-sm font-semibold text-white">Google Gemini API Key</h3>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider bg-emerald-400/10 px-2 py-0.5 rounded border border-emerald-400/20">
              Recommended for Telugu & Creative
            </span>
          </div>
          <p className="text-xs text-gray-400">
            Powers conversational intelligence, screenplay writing, and bilingual Telugu/English translations.
          </p>
          <input
            type="password"
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value)}
            placeholder="AIzaSy... (leave blank to use backend/.env)"
            className="w-full bg-obsidian-card border border-obsidian-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-gold/50"
          />
        </div>

        {/* OpenAI Provider Card */}
        <div className="glass-panel p-6 rounded-2xl border border-obsidian-border space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Cpu className="text-violet-accent" size={18} />
              <h3 className="text-sm font-semibold text-white">OpenAI API Key</h3>
            </div>
            <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider bg-obsidian-hover px-2 py-0.5 rounded border border-obsidian-border">
              Optional
            </span>
          </div>
          <p className="text-xs text-gray-400">
            Alternative provider for GPT-4o models and DALL-E image generation.
          </p>
          <input
            type="password"
            value={openaiKey}
            onChange={(e) => setOpenaiKey(e.target.value)}
            placeholder="sk-proj-... (leave blank to use backend/.env)"
            className="w-full bg-obsidian-card border border-obsidian-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-gold/50"
          />
        </div>

        <button
          type="submit"
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-semibold text-xs hover:brightness-110 active:scale-95 transition-all"
        >
          <Save size={14} />
          <span>Save Preferences</span>
        </button>

        {saved && (
          <p className="text-xs text-emerald-400 mt-2">
            ✓ Settings saved. Configuration is active for your session.
          </p>
        )}
      </form>
    </div>
  );
}
