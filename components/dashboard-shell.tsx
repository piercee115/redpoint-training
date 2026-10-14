"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { Navbar } from "@/components/navbar";
import { SpotlightSearch } from "@/components/spotlight-search";
import { QuickCheatSheetsModal } from "@/components/quick-cheat-sheets-modal";
import { ChatInterface } from "@/components/chat-interface";
import { AiDisclaimerModal, EnableAiModal } from "@/components/ai-disclaimer-modal";
import { useAiSettings } from "@/lib/use-ai-settings";
import { CategoryGroup, StaffTrackGroup } from "@/lib/types";

interface DashboardShellProps {
  children: React.ReactNode;
  initialGroups?: CategoryGroup[];
  initialStaffTrackGroups?: StaffTrackGroup[];
  initialCount?: number;
}

export function DashboardShell({
  children,
  initialGroups = [],
  initialStaffTrackGroups = [],
  initialCount = 0,
}: DashboardShellProps) {
  const pathname = usePathname();
  const { isAiDisabled, isDisclaimerAccepted, acceptDisclaimer, disableAi, enableAi } = useAiSettings();

  const [groups, setGroups] = useState<CategoryGroup[]>(initialGroups);
  const [staffTrackGroups, setStaffTrackGroups] = useState<StaffTrackGroup[]>(initialStaffTrackGroups);
  const [allCount, setAllCount] = useState<number>(initialCount);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCheatSheetsOpen, setIsCheatSheetsOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [isDisclaimerOpen, setIsDisclaimerOpen] = useState(false);
  const [isEnablePromptOpen, setIsEnablePromptOpen] = useState(false);
  const [initialAIPrompt, setInitialAIPrompt] = useState<string | undefined>();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const isLoginPage = Boolean(pathname?.startsWith("/login"));

  useEffect(() => {
    if (isLoginPage) return;

    fetch("/api/modules")
      .then((res) => res.json())
      .then((data) => {
        if (data.groups) setGroups(data.groups);
        if (data.staffTrackGroups) setStaffTrackGroups(data.staffTrackGroups);
        if (data.totalCount) setAllCount(data.totalCount);
      })
      .catch(() => {});

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        if (!isAiDisabled) {
          e.preventDefault();
          handleOpenAIWithPrompt();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLoginPage, isAiDisabled]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  const handleOpenAIWithPrompt = (prompt?: string) => {
    if (isAiDisabled) {
      setInitialAIPrompt(prompt);
      setIsEnablePromptOpen(true);
      return;
    }

    if (!isDisclaimerAccepted) {
      setInitialAIPrompt(prompt);
      setIsDisclaimerOpen(true);
      return;
    }

    setInitialAIPrompt(prompt);
    setIsAIOpen(true);
  };

  const handleAcceptDisclaimer = () => {
    acceptDisclaimer();
    setIsDisclaimerOpen(false);
    setIsAIOpen(true);
  };

  const handleDisableFromDisclaimer = () => {
    disableAi();
    setIsDisclaimerOpen(false);
    setIsAIOpen(false);
  };

  const handleEnableAi = () => {
    enableAi();
    setIsEnablePromptOpen(false);
    if (!isDisclaimerAccepted) {
      setIsDisclaimerOpen(true);
    } else {
      setIsAIOpen(true);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-black text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans transition-colors duration-150">
      {/* Sidebar navigation */}
      <Sidebar
        groups={groups}
        staffTrackGroups={staffTrackGroups}
        allModulesCount={allCount}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCheatSheets={() => setIsCheatSheetsOpen(true)}
        onOpenAI={() => handleOpenAIWithPrompt()}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      {/* Backdrop for mobile sidebar */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 dark:bg-black/80 z-30 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Main content container */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Navbar
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenCheatSheets={() => setIsCheatSheetsOpen(true)}
          onOpenAI={() => handleOpenAIWithPrompt()}
          onToggleMobile={() => setIsMobileOpen((prev) => !prev)}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50 dark:bg-black transition-colors duration-150">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Spotlight Search Modal */}
      <SpotlightSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onOpenAI={(q) => handleOpenAIWithPrompt(q)}
      />

      {/* Quick Front Desk Crisis Solvers / Cheat Sheets Modal */}
      <QuickCheatSheetsModal
        isOpen={isCheatSheetsOpen}
        onClose={() => setIsCheatSheetsOpen(false)}
      />

      {/* AI Assistant Disclaimer Modal */}
      <AiDisclaimerModal
        isOpen={isDisclaimerOpen}
        onClose={() => setIsDisclaimerOpen(false)}
        onAccept={handleAcceptDisclaimer}
        onDisable={handleDisableFromDisclaimer}
      />

      {/* Enable AI Prompt Modal */}
      <EnableAiModal
        isOpen={isEnablePromptOpen}
        onClose={() => setIsEnablePromptOpen(false)}
        onEnable={handleEnableAi}
      />

      {/* Floating / Modal AI Chat Interface */}
      {isAIOpen && !isAiDisabled && (
        <ChatInterface
          isOpen={isAIOpen}
          onClose={() => setIsAIOpen(false)}
          isModal={true}
          initialPrompt={initialAIPrompt}
        />
      )}
    </div>
  );
}
