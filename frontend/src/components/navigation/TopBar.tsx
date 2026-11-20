"use client";

import React, { useState, useEffect } from "react";
import { Sparkles, Globe, Cpu, ShieldCheck } from "lucide-react";

export const TopBar: React.FC = () => {
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking");
  const [providerInfo, setProviderInfo] = useState<string>("Simulation Engine");

  useEffect(() => {
    async function checkHealth() {
      try {
        const res = await fetch("http://127.0.0.1:8000/api/v1/health");
        if (res.ok) {
          const data = await res.json();
          setBackendStatus("online");
          if (data.providers?.gemini) {
            setProviderInfo("Gemini 2.0 Flash");
          } else {
            setProviderInfo("Local Simulation Mode");
          }
        } else {
          setBackendStatus("offline");
        }
      } catch (e) {
        setBackendStatus("offline");
      }
    }
    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="h-14 border-b border-obsidian-border bg-obsidian-void/60 backdrop-blur-md px-6 flex items-center justify-between flex-shrink-0 z-20">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-obsidian-card border border-obsidian-border text-xs">
          <Cpu size={14} className="text-gold" />
          <span className="text-gray-300 font-mono text-[11px]">{providerInfo}</span>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-obsidian-card border border-obsidian-border text-xs text-gray-300">
          <Globe size={14} className="text-violet-accent" />
          <span className="text-[11px]">Bilingual (Telugu & English)</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Connection Status Pill */}
        <div className="flex items-center gap-2 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${
              backendStatus === "online"
                ? "bg-emerald-400"
                : backendStatus === "checking"
                ? "bg-amber-400"
                : "bg-rose-500"
            }`}
          />
          <span className="text-gray-400 capitalize text-xs">
            {backendStatus === "online" ? "FastAPI Core Active" : backendStatus}
          </span>
        </div>

        <div className="flex items-center gap-2 pl-3 border-l border-obsidian-border text-xs text-gray-400">
          <ShieldCheck size={14} className="text-emerald-400" />
          <span className="hidden sm:inline text-[11px]">Secure Isolated Session</span>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
