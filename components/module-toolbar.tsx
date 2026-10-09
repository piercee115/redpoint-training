"use client";

import { useState, useEffect } from "react";
import { useTrainingProgress } from "@/lib/progress";
import { Star, CheckCircle2, Download, Printer, MessageSquare, HelpCircle } from "lucide-react";
import { ChatInterface, CurrentModuleContext } from "./chat-interface";
import { useAiSettings } from "@/lib/use-ai-settings";

interface ModuleToolbarProps {
  slug: string;
  moduleTitle?: string;
  category?: string;
  content?: string;
  onOpenGemini?: () => void;
}

export function ModuleToolbar({
  slug,
  moduleTitle,
  category,
  content,
  onOpenGemini,
}: ModuleToolbarProps) {
  const { isCompleted, isFavorite, toggleFavorite, getQuizRecord } = useTrainingProgress();
  const [downloaded, setDownloaded] = useState(false);
  const [isGeminiModalOpen, setIsGeminiModalOpen] = useState(false);
  const { isAiDisabled } = useAiSettings();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const quizRecord = getQuizRecord(slug);
  const hasPassedQuiz = Boolean(quizRecord?.passed);
  const done = isCompleted(slug) && hasPassedQuiz;
  const starred = isFavorite(slug);

  const handleScrollToQuiz = () => {
    if (typeof window !== "undefined") {
      const quizElement = document.getElementById("module-quiz");
      if (quizElement) {
        quizElement.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const handleDownload = () => {
    if (typeof window !== "undefined") {
      const fileContent = content || `# ${moduleTitle || slug}\n\nCategory: ${category || "General"}\n`;
      const blob = new Blob([fileContent], { type: "text/markdown;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${slug}.md`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2000);
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleOpenGemini = () => {
    if (isAiDisabled) return;
    if (onOpenGemini) {
      onOpenGemini();
    } else {
      setIsGeminiModalOpen(true);
    }
  };

  const moduleContext: CurrentModuleContext = {
    title: moduleTitle || slug,
    category: category || "General",
    slug,
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {/* Ask AI Assistant */}
      {mounted && !isAiDisabled && (
        <button
          type="button"
          onClick={handleOpenGemini}
          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 active:scale-95 flex items-center gap-1.5 cursor-pointer bg-red-950/60 hover:bg-red-900/60 border border-red-800/60 text-red-300"
          title="Ask Staff Assistant about this procedure"
        >
          <MessageSquare className="w-3.5 h-3.5 text-red-400" />
          <span>Assistant</span>
        </button>
      )}

      {/* Completion Status: Quiz Required vs Verified */}
      {done ? (
        <div
          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 shadow-sm animate-in fade-in zoom-in-95 duration-200"
          title="SOP Knowledge Check Verified"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Completed</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleScrollToQuiz}
          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 active:scale-95 flex items-center gap-1.5 cursor-pointer bg-amber-950/40 hover:bg-amber-900/50 text-amber-300 border border-amber-800/50 shadow-sm"
          title="Complete the Knowledge Check quiz below to mark this module completed"
        >
          <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
          <span>Quiz Required</span>
        </button>
      )}

      {/* Star / Bookmark Button */}
      <button
        type="button"
        onClick={() => toggleFavorite(slug)}
        className={`p-1.5 rounded-xl text-xs font-semibold transition-all duration-150 active:scale-95 flex items-center gap-1 cursor-pointer ${
          starred
            ? "bg-amber-950/60 text-amber-300 border border-amber-800/80 shadow-sm"
            : "bg-zinc-850 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-750"
        }`}
        title={starred ? "Remove star" : "Star guide"}
      >
        <Star
          className={`w-3.5 h-3.5 transition-transform duration-200 ${starred ? "text-amber-400 fill-amber-400 scale-110" : "text-zinc-500"}`}
        />
        <span className="hidden sm:inline text-xs">{starred ? "Starred" : "Star"}</span>
      </button>

      {/* Download SOP Guide Button */}
      <button
        type="button"
        onClick={handleDownload}
        className="p-1.5 bg-zinc-850 hover:bg-zinc-800 border border-zinc-750 text-zinc-400 hover:text-zinc-200 rounded-xl text-xs transition-all duration-150 active:scale-95 flex items-center gap-1 cursor-pointer"
        title="Download SOP Guide (.md)"
      >
        <Download className={`w-3.5 h-3.5 transition-colors duration-200 ${downloaded ? "text-emerald-400" : ""}`} />
        <span className="hidden sm:inline text-xs">{downloaded ? "Downloaded" : "Download"}</span>
      </button>

      {/* Print Button */}
      <button
        type="button"
        onClick={handlePrint}
        className="p-1.5 bg-zinc-850 hover:bg-zinc-800 border border-zinc-750 text-zinc-400 hover:text-zinc-200 rounded-xl text-xs transition-all duration-150 active:scale-95 cursor-pointer hidden md:flex items-center"
        title="Print guide"
      >
        <Printer className="w-3.5 h-3.5" />
      </button>

      {/* Standalone Assistant Reference Modal */}
      {isGeminiModalOpen && (
        <ChatInterface
          isOpen={isGeminiModalOpen}
          onClose={() => setIsGeminiModalOpen(false)}
          isModal={true}
          currentModule={moduleContext}
        />
      )}
    </div>
  );
}
