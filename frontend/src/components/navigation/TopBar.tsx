"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Sparkles, Globe, Cpu, ShieldCheck, LogOut, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export const TopBar: React.FC = () => {
  const { user, signOut } = useAuth();
  const [isMounted, setIsMounted] = useState(false);
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking");
  const [providerInfo, setProviderInfo] = useState<string>("Simulation Engine");

  useEffect(() => {
    setIsMounted(true);
    let isSubscribed = true;
    async function checkHealth() {
      try {
        const res = await fetch("/api/v1/health");
        if (res.ok && isSubscribed) {
          const data = await res.json();
          setBackendStatus(data.status === "online" ? "online" : "offline");
          if (data.providers?.gemini) {
            setProviderInfo("Gemini 2.0 Flash");
          } else {
            setProviderInfo("Local Simulation Mode");
          }
        } else if (isSubscribed) {
          setBackendStatus("offline");
        }
      } catch (e) {
        if (isSubscribed) setBackendStatus("offline");
      }
    }
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => {
      isSubscribed = false;
      clearInterval(interval);
    };
  }, []);

  const userEmail = user?.email;
  const authProvider = user?.app_metadata?.provider || "email";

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
            {backendStatus === "online" ? "FastAPI Active" : backendStatus}
          </span>
        </div>

        {/* User Status / Account Indicator */}
        {isMounted && user ? (
          <div className="flex items-center gap-2 pl-3 border-l border-obsidian-border">
            <span className="text-[11px] text-gray-400 hidden md:inline">
              Signed in as <strong className="text-gold font-medium">{userEmail}</strong>
            </span>
            <button
              onClick={() => signOut()}
              title="Sign Out"
              className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-rose-400 transition-colors py-1 px-2 rounded-lg bg-obsidian-card border border-obsidian-border"
            >
              <LogOut size={12} />
              <span>Sign Out</span>
            </button>
          </div>
        ) : isMounted ? (
          <div className="flex items-center gap-2 pl-3 border-l border-obsidian-border">
            <Link
              href="/login"
              className="text-xs text-gold hover:text-gold-light transition-colors font-medium px-2.5 py-1 rounded-lg bg-obsidian-card border border-obsidian-border"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2 pl-3 border-l border-obsidian-border opacity-0 pointer-events-none">
            <span className="text-xs px-2.5 py-1">Sign In</span>
          </div>
        )}
      </div>
    </header>
  );
};

export default TopBar;
