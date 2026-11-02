"use client";

import { useRef, useEffect, useState, useMemo, useCallback } from "react";
import { useChat } from "ai/react";
import { useSession } from "@/lib/auth-client";
import { useLoginModal } from "./auth-modal-provider";
import { useAiSettings } from "@/lib/use-ai-settings";
import { MemoizedMarkdown } from "./memoized-markdown";
import {
  Send,
  X,
  User,
  RefreshCw,
  MessageSquare,
  Copy,
  Check,
  Zap,
  RotateCcw,
  BookOpen,
  HelpCircle,
  AlertCircle,
  Compass,
  Lock,
  LogIn,
  Shuffle,
  ShieldCheck,
  Search,
  FileText,
  MapPin,
} from "lucide-react";

export interface CurrentModuleContext {
  title: string;
  category: string;
  slug: string;
  excerpt?: string;
  content?: string;
}

interface ChatInterfaceProps {
  isOpen?: boolean;
  onClose?: () => void;
  isModal?: boolean;
  initialPrompt?: string;
  currentModule?: CurrentModuleContext;
}

// Expansive pool of realistic climbing gym operational scenarios
const EXPANDED_SCENARIO_POOL = [
  { label: "WisePOS Reader PIN", q: "What is the WisePOS reader admin PIN and how do I open the settings menu?", category: "Hardware" },
  { label: "Freeze vs Terminate", q: "What is the difference between Freeze and Terminate on a membership and how does each affect dues?", category: "Memberships" },
  { label: "Partial Day Pass Refund", q: "How do I refund 1 out of 2 day passes on an invoice to the original credit card?", category: "Front Desk" },
  { label: "Merge Duplicate Accounts", q: "How do I safely merge duplicate customer accounts without losing waivers or stored cards?", category: "Customers" },
  { label: "Selling Gift Cards", q: "How do I sell and redeem a physical barcode gift card at POS?", category: "Front Desk" },
  { label: "Receipt Printer & Cash Kick", q: "How do I configure the receipt printer cash drawer kick pulse in Redpoint settings?", category: "Hardware" },
  { label: "Split Invoices & Payments", q: "How do I split an invoice payment between cash and credit card at the front desk?", category: "Front Desk" },
  { label: "Network Failover Procedure", q: "What is the step-by-step emergency offline procedure if the gym internet goes down?", category: "Hardware" },
  { label: "Online Profiles & Waivers", q: "How do I process attachments pending validation for an online waiver?", category: "Waivers" },
  { label: "POS Price Adjustment", q: "How do I apply a manual price override or percentage discount inside the POS cart?", category: "Front Desk" },
  { label: "Advance Pre-Payment", q: "How do I take a customer payment in advance and hold it as credit on their account?", category: "Front Desk" },
  { label: "Course Type Transfer", q: "How do I transfer a customer from one climbing class or course type to another?", category: "Calendar" },
];

const GREETINGS = [
  {
    heading: "How can I assist your shift today?",
    sub: "Ask anything about front desk POS, contract status changes, hardware setups, or billing policies.",
    badge: "Staff Assistant",
  },
  {
    heading: "Shift assistance ready",
    sub: "Get step-by-step checklists, exact UI navigation paths, and instant gotchas grounded in official SOPs.",
    badge: "SOP Reference",
  },
  {
    heading: "Front Desk & POS Reference",
    sub: "Instant procedural answers backed by verified Redpoint gym procedures with clickable citations.",
    badge: "Verified Knowledge",
  },
];

const THINKING_STAGES = [
  { text: "Searching gym SOPs for matching policies...", icon: Search },
  { text: "Analyzing operational steps & permission rules...", icon: FileText },
  { text: "Identifying exact UI button paths...", icon: MapPin },
  { text: "Synthesizing step-by-step procedure...", icon: FileText },
];

export function ChatInterface({
  isOpen = true,
  onClose,
  isModal = false,
  initialPrompt,
  currentModule,
}: ChatInterfaceProps) {
  const { data: session } = useSession();
  const { openLoginModal } = useLoginModal();
  const { disableAi } = useAiSettings();
  const user = session?.user;

  const [mounted, setMounted] = useState(false);
  const [activeModule, setActiveModule] = useState<CurrentModuleContext | undefined>(currentModule);
  const [greeting, setGreeting] = useState(GREETINGS[0]);
  const [shuffledQuestions, setShuffledQuestions] = useState<typeof EXPANDED_SCENARIO_POOL>([]);
  const [thinkingStageIndex, setThinkingStageIndex] = useState(0);

  const handleDisableClick = () => {
    if (confirm("Disable the AI Assistant? You can re-enable it at any time.")) {
      disableAi();
      onClose?.();
    }
  };

  // Initialize mounted state, randomized greeting and shuffled suggestions after mount
  useEffect(() => {
    setMounted(true);
    setGreeting(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
    shuffleSuggestions();
  }, []);

  const shuffleSuggestions = useCallback(() => {
    const shuffled = [...EXPANDED_SCENARIO_POOL].sort(() => 0.5 - Math.random());
    setShuffledQuestions(shuffled.slice(0, 4));
  }, []);

  useEffect(() => {
    if (currentModule) {
      setActiveModule(currentModule);
    }
  }, [currentModule]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isModal && isOpen) {
        onClose?.();
      }
    };
    if (isModal && isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModal, isOpen, onClose]);

  const [chatError, setChatError] = useState<string | null>(null);

  const chatOptions = useMemo(
    () => ({
      api: "/api/chat",
      body: {
        currentModule: activeModule,
      },
      onError: (err: Error) => {
        console.error("AI Assistant error:", err);
        let msg = err.message || "Failed to reach Redpoint Assistant. Please try again.";
        try {
          const parsed = JSON.parse(err.message);
          if (parsed.error) msg = parsed.error;
        } catch {}
        setChatError(msg);
      },
      onResponse: (response: Response) => {
        if (!response.ok) {
          if (response.status === 401) {
            setChatError("Staff session expired or sign-in required. Please log in again.");
          } else if (response.status === 429) {
            setChatError("Rate limit reached. Please wait a moment before sending another question.");
          }
        } else {
          setChatError(null);
        }
      },
    }),
    [activeModule]
  );

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit: originalHandleSubmit,
    isLoading,
    append,
    setMessages,
    error,
    reload,
  } = useChat(chatOptions);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    setChatError(null);
    originalHandleSubmit(e);
  };

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const initialSentRef = useRef(false);

  // Multi-stage realistic thinking ticker
  useEffect(() => {
    if (!isLoading) {
      setThinkingStageIndex(0);
      return;
    }

    const interval = setInterval(() => {
      setThinkingStageIndex((prev) => (prev < THINKING_STAGES.length - 1 ? prev + 1 : prev));
    }, 750);

    return () => clearInterval(interval);
  }, [isLoading]);

  useEffect(() => {
    if (user && initialPrompt && isOpen && !initialSentRef.current) {
      initialSentRef.current = true;
      append({ role: "user", content: initialPrompt });
    }
  }, [user, initialPrompt, isOpen, append]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, thinkingStageIndex]);

  if (!isOpen) return null;

  const handleSampleClick = (q: string) => {
    setChatError(null);
    append({ role: "user", content: q });
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    setMessages([]);
    setChatError(null);
    initialSentRef.current = false;
    setGreeting(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
    shuffleSuggestions();
  };

  const handleClose = () => {
    clearChat();
    onClose?.();
  };

  const moduleSpecificQuestions = activeModule
    ? [
        {
          label: "3-Step Action Summary",
          icon: Zap,
          q: `Give me a concise 3-step action checklist for "${activeModule.title}".`,
        },
        {
          label: "Common Mistakes & Cautions",
          icon: AlertCircle,
          q: `What are common staff mistakes or crucial cautions to avoid in "${activeModule.title}"?`,
        },
        {
          label: "Exact UI Navigation Path",
          icon: Compass,
          q: `What is the exact UI button and menu navigation path in Redpoint to execute "${activeModule.title}"?`,
        },
        {
          label: "Edge Cases & Fixes",
          icon: HelpCircle,
          q: `What edge cases or unexpected errors occur during "${activeModule.title}" and how do I resolve them?`,
        },
      ]
    : [];

  const CurrentThinkingIcon = THINKING_STAGES[thinkingStageIndex].icon;

  const lastMessage = messages[messages.length - 1];
  const isAiStreaming =
    isLoading && lastMessage?.role === "assistant" && Boolean(lastMessage?.content?.trim());
  const isWaitingForFirstChunk = isLoading && !isAiStreaming;

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl shadow-zinc-950/20 dark:shadow-black overflow-hidden font-sans">
      {/* Header */}
      <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0">
            <MessageSquare className="w-4 h-4 text-zinc-700 dark:text-zinc-200" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm tracking-tight">
                Redpoint Assistant
              </h2>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Verified SOPs</span>
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Standard Operating Procedures & Knowledge Base
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="px-2.5 py-1 rounded-lg text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-[11px] font-semibold transition cursor-pointer flex items-center gap-1.5 border border-zinc-200 dark:border-zinc-800"
              title="Erase conversation context and start a new chat"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Chat</span>
            </button>
          )}

          <button
            onClick={handleDisableClick}
            className="px-2.5 py-1 rounded-lg text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-[11px] transition cursor-pointer flex items-center gap-1"
            title="Turn off Assistant in this browser"
          >
            <span>Turn Off Assistant</span>
          </button>

          {onClose && (
            <button
              onClick={handleClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800 transition cursor-pointer"
              title="Close Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Active Module Focus Banner */}
      {activeModule && (
        <div className="px-4 py-2 bg-zinc-100/70 dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs transition-all">
          <div className="flex items-center gap-2 truncate text-zinc-700 dark:text-zinc-300">
            <BookOpen className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
            <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">Context:</span>
            <span className="font-medium truncate text-zinc-900 dark:text-zinc-200">{activeModule.title}</span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-400 shrink-0">
              {activeModule.category}
            </span>
          </div>
          <button
            onClick={() => setActiveModule(undefined)}
            className="text-[11px] text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 ml-2 underline underline-offset-2 shrink-0 cursor-pointer"
            title="Search entire knowledge base instead"
          >
            Clear context
          </button>
        </div>
      )}

      {/* Messages Scroll Area or Staff Auth Gate */}
      {!mounted || !user ? (
        <div className="flex-1 flex flex-col justify-center items-center p-6 md:p-8 text-center max-w-md mx-auto space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-400 mx-auto shadow-sm">
            <Lock className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
              Staff Sign In Required
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              The Redpoint Assistant is available exclusively to gym staff members. Sign in with your staff account to ask questions and lookup procedures.
            </p>
          </div>

          <div className="w-full pt-1">
            <button
              onClick={() => openLoginModal("signin")}
              className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-xl transition shadow-md shadow-red-950/40 flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In with Staff Account</span>
            </button>
          </div>

          <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
            Authorized staff only. New team members can register for manager approval.
          </p>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="py-6 px-3 text-center max-w-lg mx-auto space-y-5">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
                    {greeting.badge}
                  </span>
                  <h3 className="font-bold text-zinc-100 text-base sm:text-lg">
                    {activeModule
                      ? `Questions about "${activeModule.title}"`
                      : greeting.heading}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    {activeModule
                      ? "Get 3-step action checklists, exact UI click paths, and edge-case guidance for this specific guide."
                      : greeting.sub}
                  </p>
                </div>

                {/* Context-aware Quick Reference Action Chips */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2.5 text-left">
                    <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-zinc-400" />
                      <span>
                        {activeModule ? "Recommended Questions" : "Common Shift Scenarios"}
                      </span>
                    </div>

                    {!activeModule && (
                      <button
                        onClick={shuffleSuggestions}
                        className="text-[11px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition-colors cursor-pointer"
                        title="Shuffle scenario questions"
                      >
                        <Shuffle className="w-3 h-3" />
                        <span>Shuffle</span>
                      </button>
                    )}
                  </div>

                  {activeModule ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {moduleSpecificQuestions.map((item, idx) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={idx}
                            onClick={() => handleSampleClick(item.q)}
                            className="text-left p-3 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-xs text-zinc-200 transition flex items-center justify-between group cursor-pointer shadow-sm"
                          >
                            <div className="flex items-center gap-2 min-w-0 pr-2">
                              <Icon className="w-4 h-4 text-zinc-400 group-hover:text-red-400 transition-colors shrink-0" />
                              <span className="font-medium truncate">{item.label}</span>
                            </div>
                            <MessageSquare className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300 shrink-0 transition-colors" />
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {shuffledQuestions.map((item, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSampleClick(item.q)}
                          className="text-left p-3 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-xs text-zinc-200 transition flex items-center justify-between group cursor-pointer shadow-sm"
                        >
                          <div className="min-w-0 pr-2">
                            <span className="font-medium truncate block text-zinc-200 group-hover:text-zinc-100 transition-colors">
                              {item.label}
                            </span>
                            <span className="text-[10px] text-zinc-500 block truncate mt-0.5">
                              {item.category}
                            </span>
                          </div>
                          <MessageSquare className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300 shrink-0 transition-colors" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => {
                const isMemoryDivider = idx === messages.length - 10 && messages.length > 10;
                const isRoleRestricted =
                  m.role === "assistant" &&
                  m.content.includes("I do not have access to operational procedures for that station");
                const isThisMessageStreaming = isLoading && idx === messages.length - 1 && m.role === "assistant";

                return (
                  <div key={m.id || idx} className="space-y-3">
                    {isMemoryDivider && (
                      <div className="flex items-center gap-3 py-1.5 text-[10px] text-zinc-500 font-medium select-none">
                        <div className="h-px bg-zinc-850 flex-1" />
                        <span>Active Context Window</span>
                        <div className="h-px bg-zinc-850 flex-1" />
                      </div>
                    )}

                    <div
                      className={`flex gap-3 text-xs leading-relaxed animate-in fade-in-0 slide-in-from-bottom-2 duration-300 ${
                        m.role === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      {m.role !== "user" && (
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-sm mt-0.5 shadow-xs">
                          <MessageSquare className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] p-4 rounded-2xl ${
                          m.role === "user"
                            ? "bg-red-600 text-white font-medium rounded-tr-none shadow-md shadow-red-950/20 dark:shadow-red-950/30"
                            : "bg-zinc-100/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 rounded-tl-none shadow-xs relative group hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
                        }`}
                      >
                        {m.role === "user" ? (
                          <p className="whitespace-pre-wrap">{m.content}</p>
                        ) : isRoleRestricted ? (
                          <div className="space-y-1.5">
                            <div className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                              Role Clearance Required
                            </div>
                            <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">{m.content}</p>
                          </div>
                        ) : (
                          <div className="relative">
                            <MemoizedMarkdown content={m.content} />
                            {isThisMessageStreaming && (
                              <span className="inline-block w-1.5 h-3.5 bg-red-500 rounded-sm ml-1 animate-pulse align-middle" />
                            )}
                            {!isLoading && (
                              <button
                                onClick={() => copyToClipboard(m.content, m.id)}
                                className="absolute top-2 right-2 p-1.5 rounded-md bg-white/90 hover:bg-zinc-100 dark:bg-zinc-800/90 dark:hover:bg-zinc-750 border border-zinc-200 dark:border-zinc-700/60 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white opacity-0 group-hover:opacity-100 transition cursor-pointer shadow-xs"
                                title="Copy response"
                              >
                                {copiedId === m.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {m.role === "user" && (
                        <div className="w-8 h-8 rounded-lg bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center shrink-0 text-xs font-bold text-zinc-700 dark:text-zinc-300 mt-0.5 shadow-xs">
                          <User className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* Sleek Thinking Pulse (Only displayed BEFORE first token arrives) */}
            {isWaitingForFirstChunk && (
              <div className="flex gap-3 text-xs justify-start animate-in fade-in-0 duration-200">
                <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-zinc-500 dark:text-zinc-400 mt-0.5 shadow-xs">
                  <MessageSquare className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                </div>
                <div className="bg-zinc-100 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-3 shadow-xs">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" />
                  </span>
                  <span className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium">
                    {activeModule
                      ? `Searching ${activeModule.title}...`
                      : THINKING_STAGES[thinkingStageIndex].text}
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* New Chat Prompt for Long Threads */}
          {messages.length >= 8 && (
            <div className="flex items-center justify-between px-4 py-1.5 bg-zinc-50 dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-900 text-[11px] text-zinc-500">
              <span>Switching gym topics?</span>
              <button
                type="button"
                onClick={clearChat}
                className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition underline underline-offset-2 cursor-pointer font-medium"
              >
                Start new chat
              </button>
            </div>
          )}

          {/* Error Banner */}
          {(chatError || error) && (
            <div className="p-3 mx-4 my-2 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400 animate-in fade-in-0 duration-150">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1">
                <p className="font-medium">
                  {chatError || error?.message || "Assistant communication error"}
                </p>
                {chatError?.toLowerCase().includes("sign-in") || chatError?.toLowerCase().includes("session") ? (
                  <button
                    type="button"
                    onClick={() => openLoginModal("signin")}
                    className="text-[11px] font-semibold text-red-600 dark:text-red-300 underline hover:text-red-700 dark:hover:text-white cursor-pointer"
                  >
                    Sign In Again
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => reload()}
                    className="text-[11px] font-semibold text-red-600 dark:text-red-300 underline hover:text-red-700 dark:hover:text-white cursor-pointer"
                  >
                    Retry
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Input Footer */}
          <form onSubmit={handleSubmit} className="p-3 bg-zinc-50 dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800">
            <div className="relative flex items-center">
              <input
                value={input}
                onChange={handleInputChange}
                maxLength={1500}
                placeholder={
                  activeModule
                    ? `Ask a question about ${activeModule.title}...`
                    : "Ask a question about procedures, billing, or hardware..."
                }
                className={`w-full pl-4 ${
                  input.length >= 1000 ? "pr-24" : "pr-12"
                } py-2.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl text-xs md:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-red-500 dark:focus:border-zinc-700 transition`}
              />
              {input.length >= 1000 && (
                <span
                  className={`absolute right-10 text-[10px] font-mono select-none ${
                    input.length >= 1450 ? "text-amber-500 font-semibold" : "text-zinc-400 dark:text-zinc-500"
                  }`}
                >
                  {input.length}/1500
                </span>
              )}
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="absolute right-1.5 p-2 bg-red-600 hover:bg-red-500 disabled:opacity-30 text-white rounded-lg transition cursor-pointer"
                title="Send inquiry"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );

  if (isModal) {
    return (
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
        onClick={handleClose}
      >
        <div
          className="w-full max-w-2xl h-[650px] animate-in fade-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {content}
        </div>
      </div>
    );
  }

  return content;
}
