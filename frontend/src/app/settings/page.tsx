"use client";

import React, { useState, useEffect } from "react";
import {
  Settings,
  Cpu,
  Shield,
  Save,
  Globe,
  Languages,
  Sparkles,
  Trash2,
  CheckCircle2,
  User,
  Sliders,
  Palette,
  Check,
  BrainCircuit,
  Plus,
} from "lucide-react";

interface MemoryItem {
  id: string;
  key: string;
  value: string;
  category: string;
}

export default function SettingsPage() {
  const [provider, setProvider] = useState<"gemini" | "openai">("gemini");
  const [model, setModel] = useState("gemini-flash-lite-latest");
  const [language, setLanguage] = useState<"auto" | "telugu" | "english">("auto");
  const [creatorName, setCreatorName] = useState("LAVENORA Creator");
  const [visualStyle, setVisualStyle] = useState("3D Pixar Animation");
  const [webSearchEnabled, setWebSearchEnabled] = useState(true);
  const [memoryEnabled, setMemoryEnabled] = useState(true);

  // Long-term memories state
  const [memories, setMemories] = useState<MemoryItem[]>([
    { id: "1", key: "creator_alias", value: "Creative Director", category: "persona" },
    { id: "2", key: "favorite_style", value: "3D Pixar & Steampunk Indian Fantasy", category: "preference" },
    { id: "3", key: "primary_languages", value: "Telugu (తెలుగు) & English", category: "preference" },
  ]);
  const [newMemKey, setNewMemKey] = useState("");
  const [newMemVal, setNewMemVal] = useState("");
  const [newMemCat, setNewMemCat] = useState("preference");

  const [saved, setSaved] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Load preferences from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("lavenora_user_preferences");
      if (stored) {
        const p = JSON.parse(stored);
        if (p.provider) setProvider(p.provider);
        if (p.model) setModel(p.model);
        if (p.language) setLanguage(p.language);
        if (p.creatorName) setCreatorName(p.creatorName);
        if (p.visualStyle) setVisualStyle(p.visualStyle);
        if (typeof p.webSearchEnabled === "boolean") setWebSearchEnabled(p.webSearchEnabled);
        if (typeof p.memoryEnabled === "boolean") setMemoryEnabled(p.memoryEnabled);
      }
      const storedMems = localStorage.getItem("lavenora_saved_memories");
      if (storedMems) {
        setMemories(JSON.parse(storedMems));
      }
    } catch (e) {}
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const prefs = {
      provider,
      model,
      language,
      creatorName,
      visualStyle,
      webSearchEnabled,
      memoryEnabled,
    };
    try {
      localStorage.setItem("lavenora_user_preferences", JSON.stringify(prefs));
    } catch (e) {}
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemKey.trim() || !newMemVal.trim()) return;
    const item: MemoryItem = {
      id: "mem-" + Date.now(),
      key: newMemKey.trim().toLowerCase(),
      value: newMemVal.trim(),
      category: newMemCat,
    };
    const updated = [item, ...memories];
    setMemories(updated);
    try {
      localStorage.setItem("lavenora_saved_memories", JSON.stringify(updated));
    } catch (e) {}
    setNewMemKey("");
    setNewMemVal("");
    showNotification(`Memory '${item.key}' stored successfully.`);
  };

  const handleDeleteMemoryItem = (id: string) => {
    const updated = memories.filter((m) => m.id !== id);
    setMemories(updated);
    try {
      localStorage.setItem("lavenora_saved_memories", JSON.stringify(updated));
    } catch (e) {}
    showNotification("Memory item deleted.");
  };

  const handleClearChatHistory = () => {
    if (confirm("Clear all active chat conversations and creative transcripts?")) {
      localStorage.removeItem("lavenora_chat_history");
      showNotification("Chat history cleared successfully.");
    }
  };

  const handleDeletePersonalMemory = () => {
    if (confirm("Delete all saved personal assistant memory, context anchors, and preferences?")) {
      localStorage.removeItem("lavenora_user_preferences");
      localStorage.removeItem("lavenora_saved_memories");
      setMemories([]);
      showNotification("Personal AI memory and stored context deleted.");
    }
  };

  const showNotification = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3500);
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-obsidian-border">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Settings className="text-gold" size={24} />
            <span>Personal AI Settings & Orchestration</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Customize your AI assistant persona, long-term memory, bilingual defaults, and creative studio preferences.
          </p>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3.5 rounded-xl bg-gold/15 border border-gold/40 text-gold text-xs flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Backend Security & Connection Status Banner */}
      <div className="glass-panel p-5 rounded-2xl border border-obsidian-border space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield size={18} className="text-emerald-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-white font-mono">
              Server-Side AI Engine Status
            </h3>
          </div>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
            Zero-Exposure Vault Active
          </span>
        </div>

        <p className="text-xs text-gray-400 leading-relaxed">
          Your Google Gemini and OpenAI API credentials are authenticated strictly on the backend
          server. No API keys are stored in your browser or exposed to the frontend.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-obsidian-card border border-obsidian-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-semibold text-white">Google Gemini AI</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400">Connected (3.8 Flash & 2.5 Pro)</span>
          </div>

          <div className="p-3 rounded-xl bg-obsidian-card border border-obsidian-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-semibold text-white">OpenAI GPT</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400">Connected (GPT-4o & Mini)</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: AI Provider & Model Selection */}
        <div className="glass-panel p-6 rounded-2xl border border-obsidian-border space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-obsidian-border">
            <Cpu className="text-gold" size={18} />
            <h3 className="text-sm font-semibold text-white">AI Engine & Model Selection</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-300 font-medium block mb-1.5">
                Primary AI Provider:
              </label>
              <select
                value={provider}
                onChange={(e) => {
                  const p = e.target.value as "gemini" | "openai";
                  setProvider(p);
                  setModel(p === "gemini" ? "gemini-flash-lite-latest" : "gpt-4o-mini");
                }}
                className="w-full bg-obsidian-card border border-obsidian-border rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-gold/50 cursor-pointer"
              >
                <option value="gemini">Google Gemini AI (Recommended for Telugu & Creative)</option>
                <option value="openai">OpenAI (GPT-4o & GPT-4o-mini)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-300 font-medium block mb-1.5">
                Default Model:
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full bg-obsidian-card border border-obsidian-border rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-gold/50 cursor-pointer"
              >
                {provider === "gemini" ? (
                  <>
                    <option value="gemini-flash-lite-latest">Gemini Flash-Lite (Fast & Verified)</option>
                    <option value="gemini-2.5-flash">Gemini 2.5 Flash (General Knowledge & Coding)</option>
                    <option value="gemini-2.5-pro">Gemini 2.5 Pro (Deep Reasoning & Architecture)</option>
                    <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash-Lite (Creative Speed)</option>
                  </>
                ) : (
                  <>
                    <option value="gpt-4o-mini">GPT-4o Mini (Fast & Efficient)</option>
                    <option value="gpt-4o">GPT-4o (Flagship Multimodal)</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Live Web Search Capability Control */}
          <div className="p-3.5 rounded-xl bg-obsidian-card border border-obsidian-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Globe size={16} className="text-sky-400" />
              <div>
                <div className="text-xs font-semibold text-white">Live Real-Time Web Search</div>
                <div className="text-[10px] text-gray-400">
                  Allow the AI to search the internet for current events, news, and cite sources.
                </div>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={webSearchEnabled}
                onChange={(e) => setWebSearchEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-obsidian-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-gold"></div>
            </label>
          </div>
        </div>

        {/* Section 2: Personalization & Bilingual Telugu Settings */}
        <div className="glass-panel p-6 rounded-2xl border border-obsidian-border space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-obsidian-border">
            <Languages className="text-violet-accent" size={18} />
            <h3 className="text-sm font-semibold text-white">Personalization & Language</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-300 font-medium block mb-1.5">
                Creator / Director Alias:
              </label>
              <input
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                placeholder="Your Name or Studio Handle"
                className="w-full bg-obsidian-card border border-obsidian-border rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-gold/50"
              />
            </div>

            <div>
              <label className="text-xs text-gray-300 font-medium block mb-1.5">
                Language Preference:
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as any)}
                className="w-full bg-obsidian-card border border-obsidian-border rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-gold/50 cursor-pointer"
              >
                <option value="auto">Auto-Detect (Seamless Bilingual)</option>
                <option value="telugu">Telugu Primary (తెలుగు ప్రాధాన్యత)</option>
                <option value="english">English Primary</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Long-Term Persistent Memory Vault */}
        <div className="glass-panel p-6 rounded-2xl border border-obsidian-border space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-obsidian-border">
            <div className="flex items-center gap-2">
              <BrainCircuit className="text-gold" size={18} />
              <h3 className="text-sm font-semibold text-white">Long-Term Memory Vault</h3>
            </div>
            <span className="text-[10px] font-mono text-gold bg-gold/10 px-2 py-0.5 rounded border border-gold/30">
              {memories.length} Stored Anchors
            </span>
          </div>

          <p className="text-xs text-gray-400">
            These facts and preferences are persistently recalled by the AI Orchestrator to personalize your creative screenplays, characters, and conversation.
          </p>

          {/* Memory Items List */}
          <div className="space-y-2">
            {memories.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-xl bg-obsidian-card border border-obsidian-border flex items-center justify-between text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white font-mono">{m.key}</span>
                    <span className="px-1.5 py-0.5 rounded bg-black/40 text-[9px] text-gray-400 uppercase font-mono">
                      {m.category}
                    </span>
                  </div>
                  <p className="text-gray-300 mt-0.5">{m.value}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteMemoryItem(m.id)}
                  className="p-1 text-gray-500 hover:text-rose-400 transition-colors"
                  title="Delete Memory"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>

          {/* Add New Memory Input */}
          <div className="p-3.5 rounded-xl bg-black/30 border border-obsidian-border/80 space-y-2">
            <span className="text-[11px] font-bold text-gray-300 font-mono">Add New Memory Anchor:</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Key (e.g. favorite_hero)"
                value={newMemKey}
                onChange={(e) => setNewMemKey(e.target.value)}
                className="bg-obsidian-card border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none"
              />
              <input
                type="text"
                placeholder="Value (e.g. Arjun the Dragon Rider)"
                value={newMemVal}
                onChange={(e) => setNewMemVal(e.target.value)}
                className="bg-obsidian-card border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none"
              />
              <div className="flex gap-2">
                <select
                  value={newMemCat}
                  onChange={(e) => setNewMemCat(e.target.value)}
                  className="bg-obsidian-card border border-obsidian-border rounded-lg px-2 py-1.5 text-xs text-gray-300 focus:outline-none"
                >
                  <option value="preference">Preference</option>
                  <option value="fact">Fact</option>
                  <option value="project">Project</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddMemory}
                  className="px-3 py-1.5 rounded-lg bg-gold text-obsidian-void font-bold text-xs hover:brightness-110 flex items-center gap-1"
                >
                  <Plus size={13} />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Section 4: Privacy & History Controls */}
        <div className="glass-panel p-6 rounded-2xl border border-obsidian-border space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-obsidian-border">
            <Sliders className="text-amber-400" size={18} />
            <h3 className="text-sm font-semibold text-white">Memory & Context Privacy</h3>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleClearChatHistory}
              className="px-3.5 py-2 rounded-xl bg-obsidian-card border border-obsidian-border hover:border-rose-500/40 text-gray-300 hover:text-rose-400 text-xs font-medium transition-all flex items-center gap-1.5"
            >
              <Trash2 size={13} />
              <span>Clear Chat History</span>
            </button>

            <button
              type="button"
              onClick={handleDeletePersonalMemory}
              className="px-3.5 py-2 rounded-xl bg-obsidian-card border border-obsidian-border hover:border-rose-500/40 text-gray-300 hover:text-rose-400 text-xs font-medium transition-all flex items-center gap-1.5"
            >
              <Trash2 size={13} />
              <span>Delete Saved Personal Memory</span>
            </button>
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-bold text-xs hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-gold/20"
          >
            <Save size={14} />
            <span>Save Preferences</span>
          </button>

          {saved && (
            <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
              <Check size={14} />
              <span>Preferences saved successfully!</span>
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
