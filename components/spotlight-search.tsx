"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { TrainingModule, CategoryGroup, STATION_META } from "@/lib/types";
import { useTrainingProgress } from "@/lib/progress";
import { useAiSettings } from "@/lib/use-ai-settings";
import { useSession } from "@/lib/auth-client";
import { useRolePermissions } from "@/lib/use-permissions";
import { STAFF_TRACK_SLUGS } from "@/lib/staff-track";
import {
  Search,
  X,
  MessageSquare,
  ArrowRight,
  Clock,
  BookOpen,
  Star,
  CornerDownLeft,
  Play,
} from "lucide-react";

interface SpotlightSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAI?: (initialQuery?: string) => void;
}

export function SpotlightSearch({ isOpen, onClose, onOpenAI }: SpotlightSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [allModules, setAllModules] = useState<TrainingModule[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const { favorites } = useTrainingProgress();
  const { isAiDisabled } = useAiSettings();
  const { data: session } = useSession();
  const { canAccessStation } = useRolePermissions();
  const inputRef = useRef<HTMLInputElement>(null);

  const userRole = (session?.user as { role?: string })?.role;
  const isAdminOrManager = userRole === "admin" || userRole === "manager";

  useEffect(() => {
    if (!isOpen) return;

    fetch("/api/modules")
      .then((res) => res.json())
      .then((data) => {
        if (data.groups) {
          const list: TrainingModule[] = data.groups.flatMap((g: CategoryGroup) => g.modules);
          setAllModules(list);
        }
      })
      .catch(() => {});

    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  }, [isOpen]);

  // Filter modules
  const filtered = allModules.filter((mod) => {
    if (!isAdminOrManager && !STAFF_TRACK_SLUGS.includes(mod.slug)) {
      return false;
    }

    if (!canAccessStation(userRole, mod.categoryId)) {
      return false;
    }

    if (selectedCategory === "starred") {
      if (!favorites.includes(mod.slug)) return false;
    } else if (selectedCategory !== "all" && mod.categoryId !== selectedCategory) {
      return false;
    }

    if (!query.trim()) return true;

    const q = query.toLowerCase();
    return (
      mod.title.toLowerCase().includes(q) ||
      mod.category.toLowerCase().includes(q) ||
      mod.excerpt.toLowerCase().includes(q) ||
      (mod.subcategory && mod.subcategory.toLowerCase().includes(q))
    );
  });

  const safeIndex = selectedIndex >= filtered.length ? 0 : selectedIndex;
  const selectedModule = filtered[safeIndex] || filtered[0];

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setSelectedIndex(0);
  };

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    setSelectedIndex(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filtered.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filtered.length - 1));
    } else if (e.key === "Enter" && selectedModule) {
      e.preventDefault();
      router.push(`/modules/${selectedModule.slug}`);
      onClose();
    }
  };

  if (!isOpen) return null;

  const categoriesList = isAdminOrManager
    ? [
        { id: "all", label: "All Guides" },
        { id: "starred", label: `Starred (${favorites.length})` },
        ...Object.entries(STATION_META)
          .filter(([id]) => canAccessStation(userRole, id))
          .map(([id, meta]) => ({
            id,
            label: meta.name.split("&")[0].trim(),
          })),
      ]
    : [
        { id: "all", label: "Front Desk Track" },
        { id: "starred", label: `Starred (${favorites.length})` },
      ];

  return (
    <div
      className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-md z-50 flex items-start justify-center p-4 pt-12 md:pt-20 cursor-pointer"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl lg:max-w-5xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl shadow-zinc-950/20 dark:shadow-black overflow-hidden flex flex-col h-[85vh] max-h-[850px] min-h-[500px] animate-in fade-in zoom-in-95 duration-150 cursor-default"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar - Fixed Height */}
        <div className="shrink-0 p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-3.5 bg-zinc-50 dark:bg-black">
          <Search className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder={
              isAdminOrManager
                ? "Search standard operating procedures, policies, or keywords..."
                : "Search Front Desk Track procedures..."
            }
            className="w-full bg-transparent text-sm sm:text-base text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none font-medium"
          />
          {query && (
            <button
              onClick={() => handleQueryChange("")}
              className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-850 transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="text-[10px] font-mono px-2.5 py-1 rounded-lg bg-zinc-200 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer shrink-0"
          >
            ESC
          </button>
        </div>

        {/* Station Filter Chips - Fixed Height & Guaranteed No-Shrink Space */}
        <div className="shrink-0 px-5 py-3.5 bg-zinc-100/90 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2 overflow-x-auto text-xs min-h-[54px] no-scrollbar">
          {categoriesList.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl font-semibold transition shrink-0 whitespace-nowrap cursor-pointer flex items-center gap-1.5 text-xs ${
                  isSelected
                    ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 shadow-md shadow-black/20 font-bold"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-800 bg-white dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800/80"
                }`}
              >
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Results & Preview Layout - Scrollable without pushing siblings */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Results List */}
          <div className="md:col-span-7 h-full overflow-y-auto min-h-0 p-3 space-y-1.5 divide-y divide-zinc-200/60 dark:divide-zinc-900/40">
            {filtered.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center mx-auto text-zinc-400 dark:text-zinc-500">
                  <BookOpen className="w-5 h-5" />
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                  No matching training modules found for &ldquo;{query}&rdquo;
                </p>
                {onOpenAI && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenAI(query);
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-100 text-xs font-semibold rounded-xl border border-zinc-300 dark:border-zinc-700 shadow-sm transition cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
                    <span>Ask Staff Assistant &ldquo;{query}&rdquo;</span>
                  </button>
                )}
              </div>
            ) : (
              filtered.map((mod, index) => {
                const isSelected = index === safeIndex;
                const isFav = favorites.includes(mod.slug);

                return (
                  <div
                    key={mod.slug}
                    onClick={() => {
                      router.push(`/modules/${mod.slug}`);
                      onClose();
                    }}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`p-3 rounded-2xl cursor-pointer transition-all duration-150 active:scale-[0.99] flex items-start gap-3 border ${
                      isSelected
                        ? "bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 shadow-sm"
                        : "bg-transparent hover:bg-zinc-100/60 dark:hover:bg-zinc-900/40 border-transparent"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold ${
                        isSelected
                          ? "bg-gradient-to-br from-red-600 to-amber-500 text-white shadow-sm"
                          : "bg-zinc-200 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-300 dark:border-zinc-800"
                      }`}
                    >
                      {index + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                          {mod.category}
                        </span>
                        {isFav && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
                        {mod.hasVideo && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/60 px-1.5 py-0.2 rounded-full shadow-xs">
                            <Play className="w-2 h-2 fill-current" />
                            <span>Video</span>
                          </span>
                        )}
                        <span className="text-[10px] text-zinc-500 font-medium">{mod.readTime}</span>
                      </div>
                      <h4
                        className={`text-xs font-bold mt-1 leading-snug truncate ${
                          isSelected ? "text-red-600 dark:text-red-400" : "text-zinc-800 dark:text-zinc-200"
                        }`}
                      >
                        {mod.title}
                      </h4>
                    </div>

                    <CornerDownLeft
                      className={`w-3.5 h-3.5 shrink-0 mt-2 transition ${
                        isSelected ? "text-amber-500 dark:text-amber-400 opacity-100" : "opacity-0"
                      }`}
                    />
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Preview Panel on Desktop */}
          <div className="hidden md:flex md:col-span-5 h-full overflow-y-auto min-h-0 p-6 bg-zinc-50/70 dark:bg-black/60 border-l border-zinc-200 dark:border-zinc-900 flex-col justify-between">
            {selectedModule ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                    {selectedModule.category}
                  </div>
                  <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-sm leading-snug">
                    {selectedModule.title}
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 pt-1">
                    <Clock className="w-3 h-3 text-zinc-400 dark:text-zinc-500" />
                    <span>{selectedModule.readTime}</span>
                    <span>•</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      {selectedModule.difficulty}
                    </span>
                    {selectedModule.hasVideo && (
                      <>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/60 px-2 py-0.5 rounded-full shadow-xs">
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span>Video Guide</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-900 rounded-xl shadow-xs">
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed italic line-clamp-5">
                    {selectedModule.excerpt}
                  </p>
                </div>

                {selectedModule.headings && selectedModule.headings.length > 0 && (
                  <div className="space-y-1 pt-2">
                    <div className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wide">
                      Key Topics in Guide
                    </div>
                    <div className="space-y-1">
                      {selectedModule.headings.slice(0, 4).map((h, idx) => (
                        <div
                          key={idx}
                          className="text-[11px] text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5 truncate"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                          <span className="truncate">{h.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-center text-xs text-zinc-400 dark:text-zinc-500">
                Select a guide to preview details
              </div>
            )}

            {selectedModule && (
              <button
                onClick={() => {
                  router.push(`/modules/${selectedModule.slug}`);
                  onClose();
                }}
                className="w-full mt-4 py-2 px-3 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 active:scale-95 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-red-950/20 dark:shadow-red-950/40 cursor-pointer transition-all duration-150"
              >
                <span>Read Full Module</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Footer shortcuts - Fixed Height */}
        <div className="shrink-0 px-5 py-3 bg-zinc-100 dark:bg-black border-t border-zinc-200 dark:border-zinc-900 flex items-center justify-between text-[11px] text-zinc-500">
          <div className="flex items-center gap-4">
            <span>
              <kbd className="px-1.5 py-0.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded font-mono text-zinc-700 dark:text-zinc-400 shadow-xs">
                ↑↓
              </kbd>{" "}
              Navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded font-mono text-zinc-700 dark:text-zinc-400 shadow-xs">
                ↵
              </kbd>{" "}
              Open
            </span>
          </div>

          {onOpenAI && !isAiDisabled && (
            <button
              onClick={() => {
                onClose();
                onOpenAI(query);
              }}
              className="flex items-center gap-1.5 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition font-medium cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
              <span>Ask Staff Assistant</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
