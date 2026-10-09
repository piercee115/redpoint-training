"use client";

import { useState, useEffect } from "react";
import { Search, RotateCcw, Snowflake, CreditCard, Users, MessageSquare } from "lucide-react";
import { SpotlightSearch } from "./spotlight-search";
import { QuickCheatSheetsModal } from "./quick-cheat-sheets-modal";
import { ChatInterface } from "./chat-interface";
import { useAiSettings } from "@/lib/use-ai-settings";
import { useSession } from "@/lib/auth-client";
import { useRolePermissions } from "@/lib/use-permissions";

export function HomeClientActions() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCheatOpen, setIsCheatOpen] = useState(false);
  const [initialCheatTab, setInitialCheatTab] = useState("refunds");
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState<string | undefined>();
  const { isAiDisabled } = useAiSettings();
  const { data: session } = useSession();
  const { canAccessStation } = useRolePermissions();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const userRole = (session?.user as { role?: string })?.role;

  const handleOpenCheat = (tab: string) => {
    setInitialCheatTab(tab);
    setIsCheatOpen(true);
  };

  const handleOpenAI = (prompt?: string) => {
    if (isAiDisabled) return;
    setAiPrompt(prompt);
    setIsAIOpen(true);
  };

  const canRefunds = canAccessStation(userRole, "front-desk");
  const canFreeze =
    canAccessStation(userRole, "customers") ||
    canAccessStation(userRole, "contracts") ||
    canAccessStation(userRole, "front-desk");
  const canCardReader =
    canAccessStation(userRole, "payments") ||
    canAccessStation(userRole, "hardware");
  const canDuplicate = canAccessStation(userRole, "customers");

  return (
    <div className="space-y-4 pt-1 w-full max-w-2xl mx-auto">
      {/* Sleek Search Bar */}
      <button
        onClick={() => setIsSearchOpen(true)}
        className="w-full p-4 bg-zinc-900/90 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 rounded-2xl flex items-center justify-between text-zinc-400 hover:text-zinc-200 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer shadow-lg shadow-black/40 group"
      >
        <div className="flex items-center gap-3">
          <Search className="w-4 h-4 text-zinc-400 group-hover:text-amber-400 transition-colors" />
          <span className="text-xs sm:text-sm font-medium">Search procedures, error codes, topics...</span>
        </div>
        <kbd className="hidden sm:inline-block px-2 py-0.5 text-xs font-mono bg-black/60 border border-zinc-800 rounded-md text-zinc-300 font-semibold group-hover:border-zinc-700 transition-colors">
          Ctrl K
        </kbd>
      </button>

      {/* Quick Common Emergency Chips */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs">
        {canRefunds && (
          <button
            onClick={() => handleOpenCheat("refunds")}
            className="px-3.5 py-1.5 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-xl transition-all duration-150 hover:-translate-y-0.5 active:scale-95 flex items-center gap-1.5 cursor-pointer font-medium shadow-sm hover:shadow"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>Refunds</span>
          </button>
        )}

        {canFreeze && (
          <button
            onClick={() => handleOpenCheat("freeze-terminate")}
            className="px-3.5 py-1.5 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-xl transition-all duration-150 hover:-translate-y-0.5 active:scale-95 flex items-center gap-1.5 cursor-pointer font-medium shadow-sm hover:shadow"
          >
            <Snowflake className="w-3.5 h-3.5 text-blue-400" />
            <span>Freeze / Terminate</span>
          </button>
        )}

        {canCardReader && (
          <button
            onClick={() => handleOpenCheat("card-reader")}
            className="px-3.5 py-1.5 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-xl transition-all duration-150 hover:-translate-y-0.5 active:scale-95 flex items-center gap-1.5 cursor-pointer font-medium shadow-sm hover:shadow"
          >
            <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
            <span>WisePOS Reader</span>
          </button>
        )}

        {canDuplicate && (
          <button
            onClick={() => handleOpenCheat("duplicate-accounts")}
            className="px-3.5 py-1.5 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-xl transition-all duration-150 hover:-translate-y-0.5 active:scale-95 flex items-center gap-1.5 cursor-pointer font-medium shadow-sm hover:shadow"
          >
            <Users className="w-3.5 h-3.5 text-purple-400" />
            <span>Duplicate Accounts</span>
          </button>
        )}

        {mounted && !isAiDisabled && (
          <button
            onClick={() => handleOpenAI()}
            className="px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-zinc-200 hover:text-white rounded-xl transition-all duration-150 hover:-translate-y-0.5 active:scale-95 flex items-center gap-1.5 cursor-pointer font-medium shadow-sm hover:shadow"
          >
            <MessageSquare className="w-3.5 h-3.5 text-red-400" />
            <span>Ask Assistant</span>
          </button>
        )}
      </div>

      {/* Modals */}
      <SpotlightSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onOpenAI={(q) => handleOpenAI(q)}
      />

      <QuickCheatSheetsModal
        isOpen={isCheatOpen}
        onClose={() => setIsCheatOpen(false)}
        initialTab={initialCheatTab}
        onOpenGemini={(q) => handleOpenAI(q)}
      />

      {isAIOpen && (
        <ChatInterface
          isOpen={isAIOpen}
          onClose={() => setIsAIOpen(false)}
          isModal={true}
          initialPrompt={aiPrompt}
        />
      )}
    </div>
  );
}

