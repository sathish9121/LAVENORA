"use client";

import React, { Suspense } from "react";
import { VoiceInterview } from "@/components/voice/VoiceInterview";

export default function VoiceInterviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-full bg-obsidian-void text-gray-400 text-xs font-mono">
          Loading LAVENORA Voice...
        </div>
      }
    >
      <VoiceInterview />
    </Suspense>
  );
}
