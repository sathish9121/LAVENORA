"use client";

import Link from "next/link";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";
import { ArrowLeft, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-full flex flex-col items-center justify-center px-6 py-16 text-center space-y-6">
      <LavenoraLogo size={64} />
      <div>
        <h1 className="text-4xl font-extrabold text-gold tracking-widest font-mono">404</h1>
        <h2 className="text-lg font-bold text-white mt-2">Creative Canvas Not Found</h2>
        <p className="text-xs text-gray-400 mt-1 max-w-sm leading-relaxed">
          The requested creative space or asset could not be located in your LAVENORA workspace.
        </p>
      </div>

      <Link
        href="/"
        className="px-4 py-2.5 rounded-xl bg-gold text-obsidian-void text-xs font-bold hover:brightness-110 transition-all flex items-center gap-2"
      >
        <Home size={15} />
        <span>Return to Creation Hub</span>
      </Link>
    </div>
  );
}
