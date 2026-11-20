import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/navigation/Sidebar";
import { TopBar } from "@/components/navigation/TopBar";

export const metadata: Metadata = {
  title: "LAVENORA — IMAGINE • CREATE • BEYOND",
  description: "Personal AI Agent & Creative Intelligence Platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-obsidian-void text-white min-h-screen flex antialiased">
        <Sidebar />
        <div className="flex-1 flex flex-col h-screen overflow-hidden">
          <TopBar />
          <main className="flex-1 overflow-y-auto bg-obsidian-void relative">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
