"use client";

import React, { useState } from "react";
import { Info, ExternalLink, ChevronDown, ChevronUp, KeyRound } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export const AuthConfigBanner: React.FC = () => {
  const { isConfigured } = useAuth();
  const [expanded, setExpanded] = useState(false);

  if (isConfigured) return null;

  return (
    <div className="w-full mb-6 glass-panel rounded-2xl p-4 border border-amber-500/30 bg-amber-500/5 text-xs text-gray-300">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <KeyRound className="text-amber-400 flex-shrink-0" size={16} />
          <span className="font-semibold text-amber-300">
            Authentication Setup Notice (Local Development)
          </span>
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-amber-400 hover:text-amber-200 transition-colors flex items-center gap-1 text-[11px]"
        >
          <span>{expanded ? "Hide Guide" : "Setup Instructions"}</span>
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>

      <p className="mt-1 text-[11px] text-gray-400 leading-relaxed">
        LAVENORA authentication is ready. To connect live Supabase & Google OAuth, add your keys to <code className="text-amber-300 font-mono">frontend/.env.local</code>.
      </p>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-amber-500/20 space-y-2 text-[11px] leading-relaxed">
          <p className="text-gray-300 font-medium">To activate Supabase & Google Sign-In:</p>
          <ol className="list-decimal list-inside space-y-1 text-gray-400">
            <li>
              Go to <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="text-gold hover:underline inline-flex items-center gap-1">supabase.com <ExternalLink size={10} /></a> and open your project.
            </li>
            <li>Copy <code className="text-gray-200 bg-obsidian-card px-1 rounded">Project URL</code> and <code className="text-gray-200 bg-obsidian-card px-1 rounded">anon public key</code> into <code className="text-amber-300">frontend/.env.local</code>.</li>
            <li>In Supabase Dashboard, go to <strong>Authentication &rarr; Providers &rarr; Google</strong> and paste your Google Client ID & Client Secret.</li>
            <li>Set redirect URL to <code className="text-gray-200 bg-obsidian-card px-1 rounded">http://localhost:3000/auth/callback</code>.</li>
          </ol>
        </div>
      )}
    </div>
  );
};

export default AuthConfigBanner;
