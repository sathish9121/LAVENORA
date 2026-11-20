"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MessageSquare,
  Sparkles,
  Film,
  Users,
  Compass,
  Video,
  FolderKanban,
  Settings,
  PlusCircle,
  Home,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import { LavenoraLogo } from "../brand/LavenoraLogo";
import { useAuth } from "@/contexts/AuthContext";

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { user, signOut } = useAuth();

  const navItems = [
    { label: "Home", href: "/", icon: Home },
    { label: "AI Chat", href: "/chat", icon: MessageSquare },
    { label: "Story Studio", href: "/studio/story", icon: Sparkles },
    { label: "Character Studio", href: "/studio/characters", icon: Users },
    { label: "Scene Director", href: "/studio/director", icon: Compass },
    { label: "Video Studio", href: "/studio/video", icon: Video },
    { label: "Projects & Library", href: "/library", icon: FolderKanban },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  const displayName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Creator";

  const displayEmail = user?.email || "Local Creator";

  return (
    <aside className="w-64 h-screen bg-obsidian-card border-r border-obsidian-border flex flex-col justify-between p-4 flex-shrink-0 z-30 select-none">
      <div className="flex flex-col gap-6">
        {/* Brand Header */}
        <Link href="/" className="px-2 py-1">
          <LavenoraLogo size={36} showText={true} />
        </Link>

        {/* Quick Create Button */}
        <Link
          href="/chat"
          className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-semibold text-sm shadow-lg shadow-gold/10 hover:brightness-110 active:scale-[0.98] transition-all"
        >
          <PlusCircle size={16} />
          <span>New Creation</span>
        </Link>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-obsidian-hover text-gold border border-gold/30 shadow-sm shadow-gold/5"
                    : "text-gray-400 hover:text-white hover:bg-obsidian-hover/60"
                }`}
              >
                <Icon
                  size={18}
                  className={isActive ? "text-gold" : "text-gray-400"}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Profile & Sign Out Footer */}
      <div className="pt-3 border-t border-obsidian-border/80 flex flex-col gap-2">
        <div className="glass-panel rounded-xl p-2.5 flex items-center justify-between border border-obsidian-border">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-obsidian-hover border border-gold/30 flex items-center justify-center text-gold text-xs font-bold flex-shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="text-xs font-semibold text-white truncate">
                {displayName}
              </span>
              <span className="text-[10px] text-gray-500 truncate">
                {displayEmail}
              </span>
            </div>
          </div>

          <button
            onClick={() => signOut()}
            title="Sign Out"
            className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-obsidian-hover transition-colors flex-shrink-0"
          >
            <LogOut size={15} />
          </button>
        </div>

        <div className="flex items-center justify-between px-2 text-[10px] text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Isolated Workspace
          </span>
          <span className="font-mono text-gray-600">v1.0.0</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
