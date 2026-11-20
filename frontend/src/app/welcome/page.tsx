"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { AuthConfigBanner } from "@/components/auth/AuthConfigBanner";
import { ArrowRight, Sparkles, ShieldCheck, AlertCircle } from "lucide-react";

export default function WelcomePage() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  return (
    <div className="min-h-screen bg-obsidian-void flex flex-col justify-between p-6 md:p-12 relative overflow-hidden">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-violet-accent/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[350px] h-[350px] bg-gold/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between max-w-6xl mx-auto w-full">
        <LavenoraLogo size={36} showText={true} />
        <Link
          href="/login"
          className="text-xs text-gray-300 hover:text-gold transition-colors font-medium px-4 py-2 rounded-xl bg-obsidian-card border border-obsidian-border"
        >
          Sign In
        </Link>
      </header>

      {/* Main Hero Card */}
      <main className="relative z-10 flex flex-col items-center justify-center text-center max-w-xl mx-auto my-auto w-full py-8">
        <div className="mb-6">
          <LavenoraLogo size={80} />
        </div>

        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white mb-3">
          Your imagination. <br />
          <span className="text-gold-gradient">Your AI.</span>
        </h1>

        <p className="text-xs md:text-sm text-gray-400 max-w-md mx-auto mb-8 leading-relaxed">
          The next-generation creative intelligence platform. Produce cinematic videos, write screenplays, craft consistent characters, and synthesize multilingual audio.
        </p>

        {/* Auth Notice if unconfigured */}
        <div className="w-full">
          <AuthConfigBanner />
        </div>

        {/* Action Controls */}
        <div className="w-full flex flex-col gap-3">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 text-left">
              <AlertCircle size={15} className="flex-shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}
          <GoogleButton onError={(err) => setErrorMessage(err)} />

          <div className="relative flex items-center justify-center my-1">
            <div className="border-t border-obsidian-border w-full" />
            <span className="bg-obsidian-void px-3 text-[11px] uppercase tracking-wider text-gray-500 font-mono">
              or
            </span>
            <div className="border-t border-obsidian-border w-full" />
          </div>

          <Link
            href="/signup"
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-semibold text-sm hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-gold/10"
          >
            <span>Create Free Account</span>
            <ArrowRight size={15} />
          </Link>

          <Link
            href="/login"
            className="w-full py-3 px-4 rounded-xl glass-panel text-white text-sm font-medium hover:border-gold/40 hover:bg-obsidian-hover transition-all text-center"
          >
            Sign In with Email
          </Link>
        </div>

        {/* Trust Badges */}
        <div className="flex items-center justify-center gap-6 mt-8 text-[11px] text-gray-500">
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={13} className="text-emerald-400" />
            Encrypted Workspace
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles size={13} className="text-gold" />
            Telugu & English Native
          </span>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center text-[11px] text-gray-600 font-mono">
        LAVENORA &bull; IMAGINE &bull; CREATE &bull; BEYOND
      </footer>
    </div>
  );
}
