"use client";

import { useState } from "react";
import { ThumbsUp, ThumbsDown, CheckCircle2 } from "lucide-react";

export function ModuleFeedback() {
  const [reacted, setReacted] = useState<"up" | "down" | null>(null);

  if (reacted) {
    return (
      <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-2xl flex items-center justify-between text-xs animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center gap-2 text-zinc-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Thanks for your staff feedback! We update these guides continuously.</span>
        </div>
        <span className="text-[11px] text-zinc-500 font-medium shrink-0">Feedback Recorded</span>
      </div>
    );
  }

  return (
    <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
      <span className="text-zinc-400 font-medium">
        Was this guide clear and helpful for your shift?
      </span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => setReacted("up")}
          className="px-3 py-1.5 bg-zinc-900 hover:bg-emerald-950/50 hover:text-emerald-300 active:scale-95 border border-zinc-800 hover:border-emerald-700/60 rounded-xl text-zinc-300 transition-all duration-150 flex items-center gap-1.5 cursor-pointer"
        >
          <ThumbsUp className="w-3.5 h-3.5 text-emerald-400" />
          <span>Yes, very helpful</span>
        </button>
        <button
          onClick={() => setReacted("down")}
          className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 active:scale-95 border border-zinc-800 hover:border-zinc-700 rounded-xl text-zinc-400 hover:text-zinc-200 transition-all duration-150 flex items-center gap-1.5 cursor-pointer"
        >
          <ThumbsDown className="w-3.5 h-3.5 text-zinc-500" />
          <span>Needs clarification</span>
        </button>
      </div>
    </div>
  );
}
