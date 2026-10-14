"use client";

import { useEffect } from "react";
import { X, MessageSquare, ShieldCheck, AlertTriangle, Check, Lock } from "lucide-react";

interface AiDisclaimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
  onDisable: () => void;
}

export function AiDisclaimerModal({
  isOpen,
  onClose,
  onAccept,
  onDisable,
}: AiDisclaimerModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in cursor-pointer"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-2xl shadow-zinc-950/20 dark:shadow-black space-y-4 animate-in zoom-in-95 cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0 shadow-xs">
              <MessageSquare className="w-4 h-4 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Staff Assistant & Policy Search</h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Operating Guidelines & Reference Policy</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <p>
            The Redpoint Assistant is an automated procedural search and query tool grounded directly in official gym standard operating procedures (65 SOP modules).
          </p>

          <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl space-y-2 text-[11px]">
            <div className="flex items-start gap-2 text-zinc-700 dark:text-zinc-300">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong>Grounded SOP Retrieval</strong>: Answers cite relevant policy guides and exact software button paths.
              </span>
            </div>

            <div className="flex items-start gap-2 text-zinc-700 dark:text-zinc-300">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Policy Verification</strong>: Critical financial overrides and life-safety rules must always be verified against written documentation.
              </span>
            </div>

            <div className="flex items-start gap-2 text-zinc-700 dark:text-zinc-300">
              <Lock className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
              <span>
                <strong>Data Privacy</strong>: Never enter customer credit card numbers, passwords, or personal keys into the chat.
              </span>
            </div>
          </div>

          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            You can turn off the Assistant at any time. Your preference is saved in your browser and remembered across sessions.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-2">
          <button
            onClick={onAccept}
            className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Check className="w-3.5 h-3.5" />
            <span>I Understand & Continue</span>
          </button>
          <button
            onClick={onDisable}
            className="px-3 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-850 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium rounded-lg text-xs transition cursor-pointer"
          >
            Turn Off Assistant
          </button>
        </div>
      </div>
    </div>
  );
}

interface EnableAiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEnable: () => void;
}

export function EnableAiModal({ isOpen, onClose, onEnable }: EnableAiModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in cursor-pointer"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-2xl shadow-zinc-950/20 dark:shadow-black space-y-3.5 animate-in zoom-in-95 cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
            <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">Staff Assistant is Turned Off</h3>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
          The Staff Assistant is currently turned off in your browser settings. Would you like to enable it for procedural searching?
        </p>

        <div className="pt-1 flex gap-2">
          <button
            onClick={onEnable}
            className="flex-1 py-2 bg-zinc-900 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-bold rounded-lg text-xs transition cursor-pointer shadow-xs"
          >
            Enable Staff Assistant
          </button>
          <button
            onClick={onClose}
            className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-zinc-600 dark:text-zinc-400 font-medium rounded-lg text-xs cursor-pointer"
          >
            Keep Turned Off
          </button>
        </div>
      </div>
    </div>
  );
}
