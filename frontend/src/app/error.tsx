"use client";

import { useEffect } from "react";
import Link from "next/link";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";
import { RotateCcw, Home } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("LAVENORA Studio Error:", error);
  }, [error]);

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-6 py-16 text-center space-y-6">
      <LavenoraLogo size={64} />
      <div>
        <h2 className="text-xl font-bold text-white">Creative Engine Notice</h2>
        <p className="text-xs text-gray-400 mt-2 max-w-md leading-relaxed font-mono">
          {error.message || "An unexpected issue occurred while rendering the creative workspace."}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => reset()}
          className="px-4 py-2 rounded-xl bg-gold text-obsidian-void text-xs font-bold hover:brightness-110 transition-all flex items-center gap-1.5"
        >
          <RotateCcw size={14} />
          <span>Try Again</span>
        </button>
        <Link
          href="/"
          className="px-4 py-2 rounded-xl bg-obsidian-card border border-obsidian-border text-gray-300 text-xs font-semibold hover:text-white transition-all flex items-center gap-1.5"
        >
          <Home size={14} />
          <span>Return Home</span>
        </Link>
      </div>
    </div>
  );
}
