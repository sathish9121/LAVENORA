"use client";

import { useEffect } from "react";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";
import { RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("LAVENORA Global Error:", error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="bg-obsidian-void text-white min-h-screen flex items-center justify-center p-6 antialiased">
        <div className="flex flex-col items-center justify-center text-center space-y-6 max-w-md">
          <LavenoraLogo size={64} />
          <div>
            <h2 className="text-xl font-bold text-white">LAVENORA Platform Recovery</h2>
            <p className="text-xs text-gray-400 mt-2 font-mono leading-relaxed">
              {error.message || "A system-level rendering exception occurred. The platform has entered safe recovery mode."}
            </p>
          </div>
          <button
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-xl bg-gold text-obsidian-void text-xs font-bold hover:brightness-110 transition-all flex items-center gap-2"
          >
            <RotateCcw size={15} />
            <span>Reload Platform</span>
          </button>
        </div>
      </body>
    </html>
  );
}
