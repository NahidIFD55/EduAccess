"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BiEnvelope, BiLoader, BiArrowBack, BiLockAlt, BiKey } from "react-icons/bi";
import { toast } from "react-toastify";

export default function ForgotPasswordPage() {
  const router = useRouter();
  
  // States
  const [step, setStep] = useState<"email" | "reset">("email");
  const [loading, setLoading] = useState(false);
  
  // Form Data
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return toast.error("Please enter your email");

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        toast.error(data.error || "Failed to send reset code");
        return;
      }
      
      toast.success("Reset code sent to your email!");
      setStep("reset");
    } catch (error) {
      toast.error("An error occurred while sending the email");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) return toast.error("Please enter the 6-digit code");
    if (!newPassword || newPassword.length < 6) return toast.error("Password must be at least 6 characters");

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, newPassword }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        toast.error(data.error || "Failed to reset password");
        return;
      }
      
      toast.success("Password successfully reset! You can now log in.");
      router.push("/auth/login");
    } catch (error) {
      toast.error("An error occurred while resetting the password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-zinc-950 px-4">
      <div className="pointer-events-none absolute -left-40 top-0 h-[400px] w-[400px] rounded-full bg-indigo-600/15 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-40 right-0 h-[300px] w-[300px] rounded-full bg-violet-600/10 blur-[80px]" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Link href="/" className="flex items-center gap-2">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30">
              <span className="text-sm font-extrabold text-white">EA</span>
            </div>
            <span className="text-lg font-bold text-white">EduAccess</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-white">
            Reset your password
          </h1>
          <p className="text-sm text-zinc-400">
            {step === "email" 
              ? "Enter your email and we'll send you a 6-digit reset code"
              : "Enter the code sent to your email and your new password"}
          </p>
        </div>

        <div className="rounded-2xl border border-white/8 bg-zinc-900/80 p-8 shadow-2xl backdrop-blur">
          {step === "email" ? (
            <form onSubmit={handleSendCode} className="space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Email address
                </label>
                <div className="relative">
                  <BiEnvelope className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-4 text-sm text-white placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition-opacity hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading && <BiLoader className="h-4 w-4 animate-spin" />}
                {loading ? "Sending…" : "Send Reset Code"}
              </button>

              <Link
                href="/auth/login"
                className="flex items-center justify-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-300"
              >
                <BiArrowBack className="h-4 w-4" />
                Back to login
              </Link>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  6-Digit OTP Code
                </label>
                <div className="relative">
                  <BiKey className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="123456"
                    required
                    maxLength={6}
                    className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-4 text-sm tracking-widest text-white placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  New Password
                </label>
                <div className="relative">
                  <BiLockAlt className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-4 text-sm text-white placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition-opacity hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading && <BiLoader className="h-4 w-4 animate-spin" />}
                {loading ? "Resetting…" : "Reset Password"}
              </button>
              
              <button
                type="button"
                onClick={() => setStep("email")}
                className="flex w-full items-center justify-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-300"
              >
                <BiArrowBack className="h-4 w-4" />
                Change email address
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}