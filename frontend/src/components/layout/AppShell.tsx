"use client";

import React, { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/navigation/Sidebar";
import { TopBar } from "@/components/navigation/TopBar";
import { useAuth } from "@/contexts/AuthContext";

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const currentPath = pathname || "";
  const { loading } = useAuth();

  const isAuthRoute =
    currentPath.startsWith("/login") ||
    currentPath.startsWith("/signup") ||
    currentPath.startsWith("/welcome") ||
    currentPath.startsWith("/forgot-password") ||
    currentPath.startsWith("/reset-password") ||
    currentPath.startsWith("/auth/callback");

  if (isAuthRoute) {
    return <main className="min-h-screen bg-obsidian-void text-white">{children}</main>;
  }

  return (
    <div className="bg-obsidian-void text-white min-h-screen flex antialiased">
      <Suspense fallback={<aside className="w-64 h-screen bg-obsidian-card border-r border-obsidian-border" />}>
        <Sidebar />
      </Suspense>
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto bg-obsidian-void relative">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AppShell;
