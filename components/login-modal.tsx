"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signIn, signUp, signOut, forgetPassword, useSession } from "@/lib/auth-client";
import {
  X,
  Lock,
  Eye,
  EyeOff,
  UserCheck,
  AlertCircle,
  ArrowRight,
  Loader2,
  ShieldCheck,
  KeyRound,
  ArrowLeft,
} from "lucide-react";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "signin" | "signup" | "forgot";
  inviteToken?: string;
}

export function LoginModal({ isOpen, onClose, initialMode = "signin", inviteToken: propInviteToken }: LoginModalProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [inviteToken, setInviteToken] = useState<string | null>(propInviteToken || null);
  const [inviteInfo, setInviteInfo] = useState<{
    valid: boolean;
    assignedRole: string;
    recipientName?: string;
    recipientEmail?: string;
    createdByName?: string;
  } | null>(null);

  // Check URL or prop for invite token
  useEffect(() => {
    if (typeof window === "undefined") return;
    const urlParams = new URLSearchParams(window.location.search);
    const tokenFromUrl = urlParams.get("invite");
    const activeToken = propInviteToken || tokenFromUrl;

    if (activeToken) {
      setInviteToken(activeToken);
      setMode("signup");
      // Validate invite token
      fetch(`/api/invites/validate?token=${encodeURIComponent(activeToken)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.valid) {
            setInviteInfo(data);
            if (data.recipientName && !name) setName(data.recipientName);
            if (data.recipientEmail && !email) setEmail(data.recipientEmail);
          } else {
            setErrorMsg(data.error || "Invite link is invalid or has expired.");
          }
        })
        .catch(() => {
          setErrorMsg("Could not verify invite link.");
        });
    }
  }, [isOpen, propInviteToken]);

  useEffect(() => {
    if (isOpen) {
      if (!inviteToken) {
        setMode(initialMode);
      }
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen, initialMode, inviteToken]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // If user is already authenticated, close modal immediately
  useEffect(() => {
    if (isOpen && session?.user) {
      onClose();
    }
  }, [isOpen, session?.user, onClose]);

  if (!isOpen || session?.user) return null;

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
        setSuccessMsg("Signed in successfully!");
        setTimeout(() => {
          onClose();
          window.location.reload();
        }, 500);
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "An error occurred during sign-in.");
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
      if (inviteToken) {
        fetchHeaders["x-invite-token"] = inviteToken;
      }

      const result = await signUp.email({
        email: email.trim().toLowerCase(),
        password,
        name: name.trim(),
      }, {
        headers: inviteToken ? fetchHeaders : undefined,
      });

      if (result.error) {
        setErrorMsg(result.error.message || "Registration failed. Must be an authorized staff email.");
      } else {
        const cleanEmail = email.trim().toLowerCase();
        const extraAdmins = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "")
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        const isAdminEmail =
          cleanEmail === "admin@redpointclimbing.com" ||
          extraAdmins.includes(cleanEmail);

        if (isAdminEmail || inviteToken) {
          setSuccessMsg("Account registered and approved! Logging you in...");
          setTimeout(() => {
            onClose();
            window.location.reload();
          }, 800);
        } else {
          // Immediately sign out to clear any auto-created session cookies for pending users
          await signOut().catch(() => {});
          setSuccessMsg(
            "Registration submitted! Your staff account is pending manager approval. You will be able to log in once an administrator approves your account."
          );
          setMode("signin");
        }
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "Unable to register staff account.");
    } finally {
      setIsLoading(false);
    }
  };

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
          "If an account exists with this email, a 1-hour password reset link has been dispatched to your inbox."
        );
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-md bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-zinc-950/20 dark:shadow-black z-10 animate-in zoom-in-95 fade-in duration-200 overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-gradient-to-b from-red-600/15 via-amber-500/10 to-transparent rounded-full blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-white rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900 transition cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-red-600 via-amber-600 to-amber-500 flex items-center justify-center shadow-lg shadow-red-950/40 mb-3 border border-white/10">
            {mode === "forgot" ? (
              <KeyRound className="w-6 h-6 text-white" />
            ) : (
              <span className="font-extrabold text-xl tracking-tighter text-white">RP</span>
            )}
          </div>
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
            {mode === "forgot" ? "Reset Password" : "Staff Portal"}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {mode === "signin"
              ? "Sign in to access AI Assistant and personal training progress"
              : mode === "signup"
              ? inviteToken
                ? "Complete your auto-approved staff registration"
                : "Register your staff account for manager approval"
              : "Enter your registered email address to receive a 1-hour secure password reset link"}
          </p>
        </div>

        {/* Tab switcher */}
        {mode !== "forgot" ? (
          <div className="flex bg-zinc-100 dark:bg-zinc-900/90 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 mb-4">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                mode === "signin"
                  ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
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
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                mode === "signup"
                  ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
              }`}
            >
              Register Staff
            </button>
          </div>
        ) : (
          <div className="mb-3.5">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
                setSuccessMsg(null);
                setForgotSubmitted(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </button>
          </div>
        )}

        {/* Invite Banner */}
        {mode === "signup" && inviteInfo?.valid && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <span>One-Time Invite Accepted</span>
                <span className="px-1.5 py-0.5 text-[10px] uppercase font-bold rounded bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-500/30">
                  {inviteInfo.assignedRole}
                </span>
              </div>
              <p className="text-zinc-600 dark:text-zinc-400 text-[11px] mt-0.5">
                {inviteInfo.createdByName ? `Invited by ${inviteInfo.createdByName}. ` : ""}
                Your account will be auto-approved immediately upon signup.
              </p>
            </div>
          </div>
        )}

        {/* Alerts */}
        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/80 rounded-xl flex items-start gap-2.5 text-red-700 dark:text-red-300 text-xs animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/80 rounded-xl flex items-start gap-2.5 text-emerald-800 dark:text-emerald-300 text-xs animate-in fade-in duration-150">
            <UserCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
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
          className="space-y-3.5"
        >
          {mode === "signup" && (
            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Staff Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Honnold"
                className="w-full px-3.5 py-2 bg-zinc-50 dark:bg-black border border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl focus:outline-none focus:border-red-500 transition placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Staff Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@redpointclimbing.com"
              className="w-full px-3.5 py-2 bg-zinc-50 dark:bg-black border border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl focus:outline-none focus:border-red-500 transition placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
            />
          </div>

          {mode !== "forgot" && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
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
                    className="text-[11px] text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium transition cursor-pointer"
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
                  className="w-full px-3.5 py-2 bg-zinc-50 dark:bg-black border border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl focus:outline-none focus:border-red-500 transition placeholder:text-zinc-400 dark:placeholder:text-zinc-600 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-300 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {mode === "signup" && (
                <p className="text-[10px] text-zinc-500 mt-1">
                  Min. 8 characters with at least 1 letter, 1 number, and 1 special character.
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || (mode === "forgot" && forgotSubmitted)}
            className="w-full mt-2 py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-lg shadow-red-950/30 dark:shadow-red-950/50 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : mode === "forgot" ? (
              <>
                <span>{forgotSubmitted ? "Reset Link Dispatched" : "Send Password Reset Link"}</span>
                <KeyRound className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>{mode === "signin" ? "Sign In to Portal" : "Submit Registration for Approval"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </form>

        {/* Manager Approval Notice */}
        <div className="mt-5 pt-3.5 border-t border-zinc-200 dark:border-zinc-850 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
            <Lock className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
            <span>
              {mode === "signup"
                ? "Registrations require manager approval before login."
                : "Staff access restricted to authorized gym accounts."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
