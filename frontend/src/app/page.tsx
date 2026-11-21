"use client";

import React, { Suspense } from "react";
import { ChatInterface } from "@/components/chat/ChatInterface";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-full bg-obsidian-void text-gray-400 text-xs font-mono">
          Loading LAVENORA...
        </div>
      }
    >
      <ChatInterface />
    </Suspense>
  );
}
