"use client";

import { useState, useEffect } from "react";
import {
  Search,
  Zap,
  Menu,
  MessageSquare,
  LogOut,
  User as UserIcon,
  ShieldCheck,
  Sun,
  Moon,
} from "lucide-react";
import Link from "next/link";
import { useSession, signOut } from "@/lib/auth-client";
import { useLoginModal } from "./auth-modal-provider";
import { useAiSettings } from "@/lib/use-ai-settings";
import { useTheme } from "./theme-provider";

interface NavbarProps {
  onOpenSearch?: () => void;
  onOpenCheatSheets?: () => void;
  onOpenAI?: () => void;
  onToggleMobile?: () => void;
}

export function Navbar({
  onOpenSearch,
  onOpenCheatSheets,
  onOpenAI,
  onToggleMobile,
}: NavbarProps) {
  const { data: session } = useSession();
  const { openLoginModal } = useLoginModal();
  const { isAiDisabled } = useAiSettings();
  const { theme, toggleTheme, mounted: themeMounted } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      // ignore
    }
    if (typeof window !== "undefined") {
      if (window.location.pathname.startsWith("/admin")) {
        window.location.href = "/";
      } else {
        window.location.reload();
      }
    }
  };

  const user = session?.user;
  const userName = user?.name || user?.email?.split("@")[0];
  const userRole = (user as { role?: string })?.role;
  const isAdminOrManager = userRole === "admin" || userRole === "manager";

  return (
    <header className="h-14 bg-white/90 dark:bg-zinc-950/85 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-850 px-4 md:px-6 flex items-center justify-between shrink-0 sticky top-0 z-30 font-sans transition-colors duration-150">
      {/* Left: Mobile Toggle & Quick Search Button */}
      <div className="flex items-center gap-3">
        {onToggleMobile && (
          <button
            type="button"
            onClick={onToggleMobile}
            className="lg:hidden p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 active:scale-95 transition-all cursor-pointer"
            aria-label="Toggle Navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex items-center gap-2.5 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-900/90 hover:bg-zinc-200/80 dark:hover:bg-zinc-850 border border-zinc-300/80 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-700 active:scale-[0.98] rounded-xl text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 text-xs transition-all cursor-pointer shadow-sm"
        >
          <Search className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
          <span className="hidden sm:inline">Search procedures...</span>
          <span className="sm:hidden">Search...</span>
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-black/40 border border-zinc-300 dark:border-zinc-800 rounded text-zinc-500 dark:text-zinc-400 font-semibold shadow-2xs">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Quick Action Buttons & Auth */}
      <div className="flex items-center gap-2">
        {/* Light / Dark Mode Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-850 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-all active:scale-95 cursor-pointer shadow-sm"
          title={themeMounted && theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
          aria-label="Toggle theme"
        >
          {themeMounted && theme === "light" ? (
            <Moon className="w-3.5 h-3.5 text-indigo-600 fill-indigo-600/10" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-amber-400" />
          )}
        </button>

        {/* Quick Cheat Sheets Button */}
        {onOpenCheatSheets && (
          <button
            type="button"
            onClick={onOpenCheatSheets}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 active:scale-95 rounded-xl text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 text-xs font-semibold transition-all cursor-pointer shadow-sm"
          >
            <Zap className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span className="hidden md:inline">Quick SOPs</span>
          </button>
        )}

        {/* Assistant Button */}
        {mounted && !isAiDisabled && (
          <button
            type="button"
            onClick={onOpenAI}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-500 active:scale-95 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-red-950/30 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-white" />
            <span className="hidden sm:inline">Assistant</span>
            <kbd className="hidden lg:inline-block px-1.5 py-0.2 text-[9px] font-mono bg-black/20 border border-white/20 rounded text-zinc-200 font-semibold">
              Ctrl J
            </kbd>
          </button>
        )}

        {mounted && user ? (
          <div className="flex items-center gap-2 pl-2 border-l border-zinc-200 dark:border-zinc-800">
            {isAdminOrManager && (
              <Link
                href="/admin"
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 hover:border-amber-500/50 active:scale-95 rounded-xl text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-100 text-xs font-semibold transition-all"
                title="Admin & Staff Monitor"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span className="hidden xl:inline">Admin</span>
              </Link>
            )}

            <div className="flex items-center gap-2 px-2.5 py-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl">
              <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center text-[10px] font-bold text-white uppercase shadow-sm">
                {userName?.charAt(0) || "U"}
              </div>
              <div className="flex flex-col text-left hidden sm:flex">
                <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200 leading-none max-w-[120px] truncate">
                  {userName}
                </span>
                <span className="text-[9px] text-zinc-500 truncate max-w-[120px]">
                  {user.email}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-red-500 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900 active:scale-95 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 transition-all cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 pl-2 border-l border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => openLoginModal("signin")}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-red-600/15 to-amber-600/15 hover:from-red-600/25 hover:to-amber-600/25 border border-red-500/30 hover:border-red-500/50 active:scale-95 rounded-xl text-amber-700 dark:text-amber-200 hover:text-red-700 dark:hover:text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
              title="Sign In to Staff Account"
            >
              <UserIcon className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
              <span>Sign In</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
