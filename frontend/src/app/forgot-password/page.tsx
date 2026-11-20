"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";
import { AuthConfigBanner } from "@/components/auth/AuthConfigBanner";
import { useAuth } from "@/contexts/AuthContext";
import { Mail, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim()) {
      setErrorMessage("Please enter your registered email address.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await resetPassword(email.trim());
      // Security standard: Always display the same confirmation message regardless of whether
      // the email exists, avoiding email enumeration attacks.
      if (error && !error.toLowerCase().includes("user not found")) {
        setErrorMessage(error);
      } else {
        setSubmitted(true);
      }
    } catch (err: any) {
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-void flex items-center justify-center p-6 relative">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] bg-violet-accent/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="w-full max-w-md mx-auto">
        <div className="text-center mb-8">
          <Link href="/welcome" className="inline-block mb-4">
            <LavenoraLogo size={56} />
          </Link>
          <h1 className="text-2xl font-bold text-white tracking-wide">
            Reset Your Password
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Enter your registered email to receive a secure recovery link.
          </p>
        </div>

        <AuthConfigBanner />

        <div className="glass-panel rounded-2xl p-6 md:p-8 border border-obsidian-border shadow-2xl space-y-6">
          {submitted ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 size={24} />
              </div>
              <h2 className="text-lg font-semibold text-white">Recovery Link Sent</h2>
              <p className="text-xs text-gray-300 leading-relaxed max-w-xs mx-auto">
                If an account exists with <strong className="text-gold">{email}</strong>, you will receive an email shortly with instructions to reset your password.
              </p>
              <div className="pt-4 border-t border-obsidian-border/60">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 text-xs text-gold hover:text-gold-light transition-colors font-medium"
                >
                  <ArrowLeft size={13} />
                  <span>Return to Sign In</span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
                  <AlertCircle size={15} className="flex-shrink-0 mt-0.5 text-rose-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">
                    Account Email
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

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-semibold text-sm hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-gold/10 disabled:opacity-50"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-obsidian-void border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Send Recovery Link</span>
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </form>

              <div className="text-center pt-2 border-t border-obsidian-border/60">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors"
                >
                  <ArrowLeft size={13} />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
