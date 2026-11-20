"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { AuthConfigBanner } from "@/components/auth/AuthConfigBanner";
import { useAuth } from "@/contexts/AuthContext";
import { Eye, EyeOff, Lock, Mail, ArrowRight, AlertCircle } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";
  const urlError = searchParams.get("error");

  const { signInWithEmail } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(urlError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await signInWithEmail(email.trim(), password);
      if (error) {
        setErrorMessage(error);
      } else {
        router.push(next);
        router.refresh();
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred during sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <Link href="/welcome" className="inline-block mb-4">
          <LavenoraLogo size={56} />
        </Link>
        <h1 className="text-2xl font-bold text-white tracking-wide">
          Welcome back to <span className="text-gold-gradient">LAVENORA</span>
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          Sign in to access your personal creative intelligence platform.
        </p>
      </div>

      <AuthConfigBanner />

      <div className="glass-panel rounded-2xl p-6 md:p-8 border border-obsidian-border shadow-2xl space-y-6">
        {/* Google OAuth Option */}
        <GoogleButton onError={(err) => setErrorMessage(err)} />

        <div className="relative flex items-center justify-center">
          <div className="border-t border-obsidian-border w-full" />
          <span className="bg-obsidian-card px-3 text-[11px] uppercase tracking-wider text-gray-500 font-mono">
            or email
          </span>
          <div className="border-t border-obsidian-border w-full" />
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
            <AlertCircle size={15} className="flex-shrink-0 mt-0.5 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email Input */}
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">
              Email Address
            </label>
            <div className="relative flex items-center">
              <Mail size={16} className="absolute left-3.5 text-gray-500 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full bg-obsidian-card border border-obsidian-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-gold/50 transition-colors"
              />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-gray-300">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-[11px] text-gold hover:text-gold-light transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative flex items-center">
              <Lock size={16} className="absolute left-3.5 text-gray-500 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full bg-obsidian-card border border-obsidian-border rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-gold/50 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 text-gray-500 hover:text-gray-300 transition-colors"
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="remember"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded bg-obsidian-card border border-obsidian-border text-gold focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#DFC07E]"
            />
            <label htmlFor="remember" className="text-xs text-gray-400 cursor-pointer select-none">
              Remember this device
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-semibold text-sm hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-gold/10 disabled:opacity-50"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-obsidian-void border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Sign In to LAVENORA</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        <div className="text-center text-xs text-gray-400 pt-2 border-t border-obsidian-border/60">
          Don't have an account yet?{" "}
          <Link href="/signup" className="text-gold hover:text-gold-light font-medium transition-colors">
            Create an Account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-obsidian-void flex items-center justify-center p-6 relative">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] bg-violet-accent/10 rounded-full blur-[140px] pointer-events-none" />
      <Suspense fallback={<div className="text-gold text-xs animate-pulse">Loading LAVENORA Sign In...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
