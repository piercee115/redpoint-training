"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { resetPassword } from "@/lib/auth-client";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Check,
  X,
} from "lucide-react";
import Link from "next/link";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // Live password complexity checks
  const hasMinLength = newPassword.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[^a-zA-Z0-9]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const isFormValid =
    hasMinLength && hasLetter && hasNumber && hasSpecial && passwordsMatch;

  if (!token) {
    return (
      <div className="w-full max-w-md bg-zinc-950/90 backdrop-blur-2xl border border-zinc-800/80 rounded-3xl p-8 shadow-2xl shadow-black relative z-10 text-center">
        <div className="w-12 h-12 rounded-2xl bg-red-950/60 border border-red-800/60 text-red-400 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-zinc-100">Invalid or Missing Reset Link</h2>
        <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
          The password reset token in your URL is missing or has expired. Please request a new link from the login page or contact gym management.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex items-center justify-center gap-2 w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-xl transition"
        >
          Return to Sign In
        </Link>
      </div>
    );
  }

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFormValid) {
      if (!passwordsMatch) {
        setErrorMsg("Passwords do not match.");
      } else {
        setErrorMsg("Please ensure password satisfies all complexity requirements.");
      }
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const result = await resetPassword({
        newPassword,
        token,
      });

      if (result.error) {
        setErrorMsg(result.error.message || "Failed to reset password. The link may have expired.");
      } else {
        setIsSuccess(true);
        setTimeout(() => {
          router.push("/login?reset=success");
        }, 2200);
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="w-full max-w-md bg-zinc-950/90 backdrop-blur-2xl border border-emerald-800/60 rounded-3xl p-8 shadow-2xl shadow-black relative z-10 text-center animate-in zoom-in-95 duration-200">
        <div className="w-14 h-14 rounded-2xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-400 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-950/50">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-extrabold text-zinc-100 tracking-tight">Password Reset Complete!</h2>
        <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
          Your new password has been saved. Existing active sessions have been revoked for your security.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-emerald-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Redirecting to sign-in portal...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md flex flex-col items-center">
      <div className="w-full bg-zinc-950/90 backdrop-blur-2xl border border-zinc-800/80 rounded-3xl p-8 shadow-2xl shadow-black relative z-10 flex flex-col">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-red-600 via-amber-600 to-amber-500 flex items-center justify-center shadow-xl shadow-red-950/60 mb-4 border border-white/10">
            <ShieldCheck className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-zinc-100 tracking-tight">Set New Password</h1>
          <p className="text-xs text-zinc-400 mt-1 max-w-xs">
            Create a secure new password for your Redpoint staff account.
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-5 p-3.5 bg-red-950/50 border border-red-800/80 rounded-xl flex items-start gap-3 text-red-300 text-xs animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleReset} className="space-y-4 w-full">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              New Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-4 py-2.5 bg-black border border-zinc-800 text-zinc-100 text-sm rounded-xl focus:outline-none focus:border-red-500 transition placeholder:text-zinc-600 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Confirm New Password
            </label>
            <input
              type={showPassword ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-4 py-2.5 bg-black border border-zinc-800 text-zinc-100 text-sm rounded-xl focus:outline-none focus:border-red-500 transition placeholder:text-zinc-600"
            />
          </div>

          {/* Password Complexity Checklist */}
          <div className="p-3.5 bg-zinc-900/60 border border-zinc-850 rounded-xl space-y-2 text-xs">
            <div className="font-semibold text-zinc-400 text-[11px] uppercase tracking-wider">
              Security Requirements
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div
                className={`flex items-center gap-1.5 ${
                  hasMinLength ? "text-emerald-400" : "text-zinc-500"
                }`}
              >
                {hasMinLength ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                <span>8+ Characters</span>
              </div>
              <div
                className={`flex items-center gap-1.5 ${
                  hasLetter ? "text-emerald-400" : "text-zinc-500"
                }`}
              >
                {hasLetter ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                <span>At least 1 Letter</span>
              </div>
              <div
                className={`flex items-center gap-1.5 ${
                  hasNumber ? "text-emerald-400" : "text-zinc-500"
                }`}
              >
                {hasNumber ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                <span>At least 1 Number</span>
              </div>
              <div
                className={`flex items-center gap-1.5 ${
                  hasSpecial ? "text-emerald-400" : "text-zinc-500"
                }`}
              >
                {hasSpecial ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                <span>1 Special Char</span>
              </div>
            </div>
            {newPassword.length > 0 && confirmPassword.length > 0 && (
              <div
                className={`pt-1 border-t border-zinc-800/60 flex items-center gap-1.5 text-[11px] ${
                  passwordsMatch ? "text-emerald-400" : "text-amber-400"
                }`}
              >
                {passwordsMatch ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                <span>{passwordsMatch ? "Passwords match" : "Passwords do not match"}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading || !isFormValid}
            className="w-full mt-2 py-3 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-xl text-sm transition cursor-pointer shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Updating Password...</span>
              </>
            ) : (
              <>
                <span>Save New Password</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link
            href="/login"
            className="text-xs text-zinc-500 hover:text-zinc-300 transition"
          >
            Cancel and Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 -left-20 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none" />

      <Suspense
        fallback={
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl p-8 text-center text-zinc-400 text-sm shadow-2xl">
            Loading reset portal...
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
