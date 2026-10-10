"use client";

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from "react";
import { useSession, signOut } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { Clock, ShieldAlert, LogOut, CheckCircle2 } from "lucide-react";

interface InactivityContextType {
  lastActiveTime: number;
  resetActivityTimer: () => void;
  isWarningVisible: boolean;
  remainingSeconds: number;
}

const InactivityContext = createContext<InactivityContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = "redpoint_last_activity";
const THROTTLE_MS = 15_000; // Throttle write to localStorage to once every 15s

// Default timeout: 30 minutes, warning 2 minutes before
const DEFAULT_TIMEOUT_MINUTES = 30;
const WARNING_WINDOW_SECONDS = 120; // 2 minutes

export function InactivityProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const router = useRouter();

  const timeoutMinutes = Number(process.env.NEXT_PUBLIC_INACTIVITY_TIMEOUT_MINUTES) || DEFAULT_TIMEOUT_MINUTES;
  const timeoutMs = timeoutMinutes * 60 * 1000;
  const warningThresholdMs = timeoutMs - WARNING_WINDOW_SECONDS * 1000;

  const [isWarningVisible, setIsWarningVisible] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(WARNING_WINDOW_SECONDS);
  const lastWriteRef = useRef<number>(Date.now());
  const isLoggingOutRef = useRef<boolean>(false);

  // Initialize or read last active time from storage
  const getLastActiveTime = useCallback((): number => {
    if (typeof window === "undefined") return Date.now();
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed)) return parsed;
      }
    } catch {}
    return Date.now();
  }, []);

  const [lastActiveTime, setLastActiveTime] = useState<number>(getLastActiveTime);

  // Updates active timestamp in memory and localStorage (throttled)
  const resetActivityTimer = useCallback(() => {
    if (isLoggingOutRef.current) return;
    const now = Date.now();
    setLastActiveTime(now);

    // If warning was active, dismiss it
    setIsWarningVisible(false);

    if (now - lastWriteRef.current > THROTTLE_MS) {
      lastWriteRef.current = now;
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, now.toString());
      } catch {}
    }
  }, []);

  // Perform sign out and redirect
  const handleAutoLogout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    setIsWarningVisible(false);

    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {}

    try {
      await signOut();
    } catch (err) {
      console.error("Inactivity signout error:", err);
    }

    if (typeof window !== "undefined") {
      const currentPath = window.location.pathname;
      const redirectUrl = currentPath && currentPath !== "/" && !currentPath.startsWith("/login")
        ? `/login?reason=inactivity&from=${encodeURIComponent(currentPath)}`
        : `/login?reason=inactivity`;

      router.replace(redirectUrl as any);
      router.refresh();
    }
  }, [router]);

  // Listen to user interaction events
  useEffect(() => {
    if (!session?.user) {
      setIsWarningVisible(false);
      return;
    }

    // Set initial timestamp on mount/login
    const now = Date.now();
    setLastActiveTime(now);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, now.toString());
    } catch {}

    const handleUserActivity = () => {
      resetActivityTimer();
    };

    // Events to track
    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart"];
    events.forEach((evt) => window.addEventListener(evt, handleUserActivity, { passive: true }));

    // Listen to storage events from other tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_KEY && e.newValue) {
        const remoteTime = parseInt(e.newValue, 10);
        if (!isNaN(remoteTime)) {
          setLastActiveTime(remoteTime);
          setIsWarningVisible(false);
        }
      }
    };
    window.addEventListener("storage", handleStorageChange);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleUserActivity));
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [session?.user, resetActivityTimer]);

  // Interval timer checking for idle timeout
  useEffect(() => {
    if (!session?.user) return;

    const intervalId = setInterval(() => {
      const now = Date.now();
      const currentLastActive = getLastActiveTime();
      const idleTime = now - currentLastActive;

      if (idleTime >= timeoutMs) {
        // Exceeded maximum inactivity timeout
        handleAutoLogout();
      } else if (idleTime >= warningThresholdMs) {
        // Within the warning window
        setIsWarningVisible(true);
        const secondsLeft = Math.max(0, Math.ceil((timeoutMs - idleTime) / 1000));
        setRemainingSeconds(secondsLeft);
      } else {
        if (isWarningVisible) {
          setIsWarningVisible(false);
        }
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [session?.user, timeoutMs, warningThresholdMs, getLastActiveTime, handleAutoLogout, isWarningVisible]);

  return (
    <InactivityContext.Provider
      value={{
        lastActiveTime,
        resetActivityTimer,
        isWarningVisible,
        remainingSeconds,
      }}
    >
      {children}

      {/* Inactivity Warning Modal */}
      {isWarningVisible && session?.user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-zinc-950 border border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black z-10 text-center animate-in zoom-in-95 duration-150">
            {/* Ambient Top Amber Glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-28 bg-gradient-to-b from-amber-500/20 to-transparent rounded-full blur-2xl pointer-events-none" />

            <div className="w-14 h-14 rounded-2xl bg-amber-950/60 border border-amber-800/60 text-amber-400 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-950/50">
              <Clock className="w-7 h-7 animate-pulse text-amber-400" />
            </div>

            <h3 className="text-lg font-bold text-zinc-100 tracking-tight">
              Inactivity Auto-Logout Warning
            </h3>

            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              You have been inactive for over <strong className="text-zinc-200">{timeoutMinutes - 2} minutes</strong>. For gym operations and data security, your session will automatically log out in:
            </p>

            {/* Countdown Badge */}
            <div className="my-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-zinc-900 border border-amber-500/40 text-amber-300 font-mono text-2xl font-bold shadow-inner">
              <span>{Math.floor(remainingSeconds / 60)}:{(remainingSeconds % 60).toString().padStart(2, "0")}</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={resetActivityTimer}
                className="w-full sm:flex-1 py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-red-950/40 transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Stay Signed In</span>
              </button>

              <button
                type="button"
                onClick={handleAutoLogout}
                className="w-full sm:w-auto px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white font-medium rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-zinc-400" />
                <span>Log Out Now</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </InactivityContext.Provider>
  );
}

export function useInactivity() {
  const context = useContext(InactivityContext);
  if (!context) {
    throw new Error("useInactivity must be used within an InactivityProvider");
  }
  return context;
}
