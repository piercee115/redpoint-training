"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, signUp, signOut, forgetPassword } from "@/lib/auth-client";
import { Lock, Eye, EyeOff, UserCheck, AlertCircle, ArrowRight, Loader2, ShieldCheck, KeyRound, ArrowLeft } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") || "/";
  const inviteParam = searchParams.get("invite");

  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(inviteParam ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [inviteInfo, setInviteInfo] = useState<{
    valid: boolean;
    token: string;
    assignedRole: string;
    recipientName?: string;
    recipientEmail?: string;
    createdByName?: string;
  } | null>(null);

  useEffect(() => {
    if (inviteParam) {
      setMode("signup");
      fetch(`/api/invites/validate?token=${encodeURIComponent(inviteParam)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.valid) {
            setInviteInfo(data);
            if (data.recipientName) setName(data.recipientName);
            if (data.recipientEmail) setEmail(data.recipientEmail);
          } else {
            setErrorMsg(data.error || "Invite link is invalid or has expired.");
          }
        })
        .catch(() => {
          setErrorMsg("Could not verify invite link.");
        });
    }
  }, [inviteParam]);

  useEffect(() => {
    if (searchParams.get("reset") === "success") {
      setSuccessMsg("Password reset complete! You can now sign in with your new password.");
      setMode("signin");
    }
  }, [searchParams]);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setErrorMsg("Please enter your registered staff email address.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const result = await forgetPassword({
        email: email.trim().toLowerCase(),
        redirectTo: "/reset-password",
      });

      if (result.error) {
        setErrorMsg(result.error.message || "Failed to process password reset request.");
      } else {
        setForgotSubmitted(true);
        setSuccessMsg(
          "If an account exists with this email, a secure password reset link has been dispatched to your inbox."
        );
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg("Please enter both email and password.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const result = await signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        setErrorMsg(result.error.message || "Invalid email or password.");
      } else {
        router.push(from as any);
        router.refresh();
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "An unexpected error occurred during sign-in.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !name) {
      setErrorMsg("Please fill in all required fields.");
      return;
    }

    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password) || !/[^a-zA-Z0-9]/.test(password)) {
      setErrorMsg("Password must be at least 8 characters and include at least one letter, one number, and one special character (!@#$% etc).");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const fetchHeaders: Record<string, string> = {};
      if (inviteParam) {
        fetchHeaders["x-invite-token"] = inviteParam;
      }

      const result = await signUp.email({
        email: email.trim().toLowerCase(),
        password,
        name: name.trim(),
      }, {
        headers: inviteParam ? fetchHeaders : undefined,
      });

      if (result.error) {
        setErrorMsg(result.error.message || "Registration failed. Verify whitelist status.");
      } else {
        const isAdminEmail =
          email.trim().toLowerCase() === "admin@redpointclimbing.com" ||
          email.trim().toLowerCase() === "admin@redpointclimbing.com";

        if (isAdminEmail || inviteParam) {
          setSuccessMsg("Account registered and approved! Logging you in...");
          setTimeout(() => {
            router.push(from as any);
            router.refresh();
          }, 800);
        } else {
          // Explicitly clear session for pending accounts
          await signOut().catch(() => {});
          setSuccessMsg(
            "Registration submitted! Your staff account is pending manager approval. You will be able to log in once an administrator approves your account."
          );
          setMode("signin");
        }
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "Unable to register account.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md flex flex-col items-center">
      <div className="w-full bg-zinc-950/90 backdrop-blur-2xl border border-zinc-800/80 rounded-3xl p-8 shadow-2xl shadow-black relative z-10 flex flex-col">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-red-600 via-amber-600 to-amber-500 flex items-center justify-center shadow-xl shadow-red-950/60 mb-4 border border-white/10">
            {mode === "forgot" ? (
              <KeyRound className="w-7 h-7 text-white" />
            ) : (
              <span className="font-extrabold text-2xl tracking-tighter text-white">RP</span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold text-zinc-100 tracking-tight">
            {mode === "forgot" ? "Reset Password" : "Staff Training Portal"}
          </h1>
          <p className="text-xs text-zinc-400 mt-1 max-w-xs">
            {mode === "signin"
              ? "Sign in to access AI training assistance and your personal certification progress."
              : mode === "signup"
              ? "Register your staff account. Management approval is required before first login."
              : "Enter your registered email address to receive a 1-hour secure password reset link."}
          </p>
        </div>

        {/* Tab switcher */}
        {mode !== "forgot" ? (
          <div className="flex bg-zinc-900/80 p-1 rounded-xl border border-zinc-800 mb-5 w-full">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                mode === "signin"
                  ? "bg-zinc-800 text-zinc-100 shadow"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                mode === "signup"
                  ? "bg-zinc-800 text-zinc-100 shadow"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Register Staff
            </button>
          </div>
        ) : (
          <div className="mb-4 w-full">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
                setSuccessMsg(null);
                setForgotSubmitted(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </button>
          </div>
        )}

        {/* Invite Banner */}
        {mode === "signup" && inviteInfo?.valid && (
          <div className="mb-5 p-3.5 bg-red-950/40 border border-red-800/60 rounded-2xl text-xs flex items-start gap-3 animate-in fade-in duration-150">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-zinc-100 flex items-center gap-2">
                <span>One-Time Invite Accepted</span>
                <span className="px-2 py-0.5 text-[10px] uppercase font-bold rounded-full bg-red-500/20 text-red-300 border border-red-500/30">
                  {inviteInfo.assignedRole}
                </span>
              </div>
              <p className="text-zinc-400 text-xs mt-1">
                {inviteInfo.createdByName ? `Invited by ${inviteInfo.createdByName}. ` : ""}
                Your account will be auto-approved immediately upon signup.
              </p>
            </div>
          </div>
        )}

        {/* Alerts */}
        {errorMsg && (
          <div className="mb-5 p-3.5 bg-red-950/50 border border-red-800/80 rounded-xl flex items-start gap-3 text-red-300 text-xs animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-5 p-3.5 bg-emerald-950/50 border border-emerald-800/80 rounded-xl flex items-start gap-3 text-emerald-300 text-xs animate-in fade-in duration-150">
            <UserCheck className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={
            mode === "signin"
              ? handleSignIn
              : mode === "signup"
              ? handleSignUp
              : handleForgotPassword
          }
          className="space-y-4 w-full"
        >
          {mode === "signup" && (
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Staff Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Honnold"
                className="w-full px-4 py-2.5 bg-black border border-zinc-800 text-zinc-100 text-sm rounded-xl focus:outline-none focus:border-red-500 transition placeholder:text-zinc-600"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Staff Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@redpointclimbing.com"
              className="w-full px-4 py-2.5 bg-black border border-zinc-800 text-zinc-100 text-sm rounded-xl focus:outline-none focus:border-red-500 transition placeholder:text-zinc-600"
            />
          </div>

          {mode !== "forgot" && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Password
                </label>
                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setErrorMsg(null);
                      setSuccessMsg(null);
                      setForgotSubmitted(false);
                    }}
                    className="text-[11px] text-red-400 hover:text-red-300 font-medium transition cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
              {mode === "signup" && (
                <p className="text-[11px] text-zinc-500 mt-1.5">
                  Must be at least 8 characters with at least 1 letter, 1 number, and 1 special character.
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || (mode === "forgot" && forgotSubmitted)}
            className="w-full mt-2 py-3 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-xl text-sm transition cursor-pointer shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : mode === "forgot" ? (
              <>
                <span>{forgotSubmitted ? "Reset Link Dispatched" : "Send Password Reset Link"}</span>
                <KeyRound className="w-4 h-4" />
              </>
            ) : (
              <>
                <span>{mode === "signin" ? "Sign In to Portal" : "Submit Registration for Approval"}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Whitelist security footer */}
        <div className="mt-6 pt-4 border-t border-zinc-850 w-full text-center">
          <div className="flex items-center justify-center gap-2 text-xs text-zinc-400 mb-1">
            <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-semibold text-zinc-300">Protected Internal System</span>
          </div>
          <p className="text-[11px] text-zinc-500 leading-relaxed">
            Staff access is restricted to authorized accounts. New registrations require administrator approval before access is enabled.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 -left-20 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none" />

      <Suspense
        fallback={
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl p-8 text-center text-zinc-400 text-sm shadow-2xl">
            Loading authentication portal...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
