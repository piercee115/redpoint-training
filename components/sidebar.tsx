"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CategoryGroup, StaffTrackGroup, TrainingModule } from "@/lib/types";
import { useTrainingProgress } from "@/lib/progress";
import { useSession, signOut } from "@/lib/auth-client";
import { useLoginModal } from "./auth-modal-provider";
import { useRolePermissions } from "@/lib/use-permissions";
import { useAiSettings } from "@/lib/use-ai-settings";
import {
  ShoppingCart,
  Users,
  FileSignature,
  CalendarDays,
  Package,
  Ticket,
  Cpu,
  CreditCard,
  GraduationCap,
  Folder,
  ChevronDown,
  ChevronRight,
  Search,
  BookOpen,
  Zap,
  CheckCircle2,
  X,
  FileText,
  User as UserIcon,
  LogOut,
  LogIn,
  ShieldCheck,
  Star,
  MessageSquare,
  Lock,
  Play,
} from "lucide-react";

interface SidebarProps {
  groups: CategoryGroup[];
  staffTrackGroups?: StaffTrackGroup[];
  allModulesCount?: number;
  onOpenSearch?: () => void;
  onOpenCheatSheets?: () => void;
  onOpenAI?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  ShoppingCart,
  Users,
  FileSignature,
  CalendarDays,
  Package,
  Ticket,
  Cpu,
  CreditCard,
  GraduationCap,
};

const SECTION_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  intro: GraduationCap,
  contracts: FileSignature,
  "front-desk": ShoppingCart,
  customers: Users,
  calendar: CalendarDays,
  tickets: Ticket,
};

export function Sidebar({
  groups = [],
  staffTrackGroups = [],
  onOpenCheatSheets,
  onOpenAI,
  isMobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { openLoginModal } = useLoginModal();
  const [filter, setFilter] = useState("");
  const { completed, favorites } = useTrainingProgress();
  const { canAccessStation } = useRolePermissions();
  const { isAiDisabled } = useAiSettings();
  const [mounted, setMounted] = useState(false);
  const [isLockedDrawerOpen, setIsLockedDrawerOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const user = session?.user;
  const userName = user?.name || user?.email?.split("@")[0];
  const userRole = (user as { role?: string })?.role;
  const isAdminOrManager = userRole === "admin" || userRole === "manager";

  // Category/section collapse state - open by default for active module
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>(() => {
    const initialState: Record<string, boolean> = {};
    groups.forEach((group) => {
      const containsActive = group.modules.some((m) => pathname === `/modules/${m.slug}`);
      if (containsActive) initialState[group.id] = true;
    });
    staffTrackGroups?.forEach((sec) => {
      const containsActive = sec.modules.some((m) => pathname === `/modules/${m.slug}`);
      if (containsActive) initialState[sec.id] = true;
    });
    return initialState;
  });

  useEffect(() => {
    if (staffTrackGroups) {
      staffTrackGroups.forEach((sec) => {
        if (sec.modules.some((m) => pathname === `/modules/${m.slug}`)) {
          setOpenCategories((prev) => ({ ...prev, [sec.id]: true }));
        }
      });
    }
    groups.forEach((group) => {
      if (group.modules.some((m) => pathname === `/modules/${m.slug}`)) {
        setOpenCategories((prev) => ({ ...prev, [group.id]: true }));
      }
    });
  }, [pathname, staffTrackGroups, groups]);

  const toggleCategory = (id: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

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

  const matchesFilter = (mod: TrainingModule) => {
    if (!filter) return true;
    const q = filter.toLowerCase();
    return mod.title.toLowerCase().includes(q) || mod.category.toLowerCase().includes(q);
  };

  const favoriteModules = mounted
    ? groups
        .flatMap((g) => g.modules)
        .filter((m) => favorites.includes(m.slug) && canAccessStation(userRole, m.categoryId))
    : [];

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-850 flex flex-col h-full shrink-0 select-none transition-transform duration-200 lg:static lg:translate-x-0 ${
        isMobileOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      {/* Brand Header */}
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-850 flex items-center justify-between">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 group"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center font-bold text-white text-xs shadow-md shadow-red-950/40">
            RP
          </div>
          <div>
            <div className="font-bold text-zinc-900 dark:text-zinc-100 text-sm leading-tight">Redpoint</div>
            <div className="text-[10px] text-zinc-500 dark:text-zinc-400">Staff SOP Reference</div>
          </div>
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filter Input */}
      <div className="p-3 border-b border-zinc-200 dark:border-zinc-850">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-zinc-400 dark:text-zinc-500" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Quick search..."
            className="w-full pl-8 pr-2.5 py-1.5 bg-zinc-100 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-red-500/60 transition"
          />
          {filter && (
            <button
              type="button"
              onClick={() => setFilter("")}
              className="absolute right-2 top-2 text-zinc-400 hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-300 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* Core Links */}
        <div className="space-y-0.5">
          <Link
            href="/"
            onClick={onCloseMobile}
            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl font-medium transition-all duration-150 hover:translate-x-0.5 active:scale-[0.98] ${
              pathname === "/"
                ? "bg-red-500/10 dark:bg-red-950/60 text-red-600 dark:text-red-200 font-bold border border-red-500/30 dark:border-red-800/60"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
            <span>Procedures Directory</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              onOpenCheatSheets?.();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl font-medium text-amber-600 dark:text-amber-300 hover:bg-amber-500/10 dark:hover:bg-amber-950/30 transition-all duration-150 hover:translate-x-0.5 active:scale-[0.98] text-left cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span>Quick SOPs</span>
          </button>

          {mounted && !isAiDisabled && (
            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onOpenAI?.();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-all duration-150 hover:translate-x-0.5 active:scale-[0.98] text-left cursor-pointer group"
            >
              <MessageSquare className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 group-hover:text-red-500 dark:group-hover:text-red-400 transition-colors" />
              <span className="flex-1">Assistant</span>
              <span className="text-[9px] font-medium px-1.5 py-0.2 rounded border bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700">
                Staff
              </span>
            </button>
          )}

          {mounted && isAdminOrManager && (
            <Link
              href="/admin"
              onClick={onCloseMobile}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl font-semibold transition-all duration-150 hover:translate-x-0.5 active:scale-[0.98] ${
                pathname === "/admin"
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold border border-amber-500/30"
                  : "text-amber-600/90 dark:text-amber-400/90 hover:text-amber-800 dark:hover:text-amber-200 hover:bg-amber-500/10 dark:hover:bg-amber-950/20"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
              <span>Admin & Staff Monitor</span>
            </Link>
          )}
        </div>

        {/* Starred Guides if any */}
        {favoriteModules.length > 0 && !filter && (
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-850 space-y-1">
            <div className="px-2 text-[10px] font-bold text-amber-500 dark:text-amber-400 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Star className="w-3 h-3 text-amber-500 dark:text-amber-400 fill-amber-400/20" />
                <span>Starred</span>
              </span>
              <span>{favoriteModules.length}</span>
            </div>
            {favoriteModules.map((mod) => (
              <Link
                key={mod.slug}
                href={`/modules/${mod.slug}`}
                onClick={onCloseMobile}
                className="block px-2 py-1 text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-lg truncate transition-all duration-150 hover:translate-x-0.5"
              >
                {mod.title}
              </Link>
            ))}
          </div>
        )}

        {/* Navigation Sections */}
        {mounted && !isAdminOrManager ? (
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-850 space-y-1">
            <div className="px-2 text-[10px] font-bold text-red-500 dark:text-red-400 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
                <span>Front Desk Track</span>
              </span>
              <span className="text-[10px] text-zinc-500 font-medium">23 SOPs</span>
            </div>

            {(staffTrackGroups && staffTrackGroups.length > 0 ? staffTrackGroups : []).map((section, idx) => {
              const SectionIcon = SECTION_ICON_MAP[section.id] || BookOpen;
              const isCategoryOpen = openCategories[section.id] ?? false;
              const matchingModules = section.modules.filter(matchesFilter);

              if (matchingModules.length === 0) return null;

              return (
                <div key={section.id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => toggleCategory(section.id)}
                    className="w-full flex items-center justify-between px-2 py-1.5 font-semibold rounded-lg text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer text-xs group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <SectionIcon className="w-3.5 h-3.5 shrink-0 text-zinc-500 dark:text-zinc-400 group-hover:text-red-500 dark:group-hover:text-red-400 transition-colors" />
                      <span className="truncate text-left">
                        {idx + 1}. {section.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] text-zinc-500 font-medium">
                        {matchingModules.length}
                      </span>
                      {isCategoryOpen ? (
                        <ChevronDown className="w-3 h-3 text-zinc-500 transition-transform duration-200" />
                      ) : (
                        <ChevronRight className="w-3 h-3 text-zinc-500 transition-transform duration-200" />
                      )}
                    </div>
                  </button>

                  {(isCategoryOpen || Boolean(filter)) && (
                    <div className="pl-3 space-y-0.5 border-l border-zinc-200 dark:border-zinc-850 ml-3 mt-0.5 animate-in fade-in-50 slide-in-from-top-1 duration-150">
                      {matchingModules.map((mod) => {
                        const href = `/modules/${mod.slug}`;
                        const isActive = pathname === href;
                        const isDone = mounted && completed.includes(mod.slug);

                        return (
                          <Link
                            key={mod.slug}
                            href={href}
                            onClick={onCloseMobile}
                            className={`flex items-center gap-1.5 px-2 py-1 rounded-md transition-all duration-150 hover:translate-x-0.5 text-xs truncate ${
                              isActive
                                ? "bg-red-500/10 dark:bg-red-950/60 text-red-600 dark:text-red-200 font-bold border-l-2 border-red-500 pl-2"
                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/60"
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-400 shrink-0" />
                            ) : mod.hasVideo ? (
                              <Play className="w-2.5 h-2.5 text-rose-500 dark:text-rose-400 fill-current shrink-0" />
                            ) : (
                              <FileText className="w-3 h-3 text-zinc-400 dark:text-zinc-600 shrink-0" />
                            )}
                            <span className="truncate flex-1">{mod.title}</span>
                            {mod.hasVideo && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 shrink-0">
                                VIDEO
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* Stations Accordion for Admins and Managers */
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-850 space-y-1">
            <div className="px-2 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
              Stations
            </div>

            {/* Primary Accessible Stations */}
            {groups
              .filter((g) => (mounted ? canAccessStation(userRole, g.id) : true))
              .map((group) => {
                const Icon = ICON_MAP[group.icon] || Folder;
                const isCategoryOpen = openCategories[group.id] ?? false;
                const matchingModules = group.modules.filter(matchesFilter);

                if (matchingModules.length === 0) return null;

                return (
                  <div key={group.id} className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => toggleCategory(group.id)}
                      className="w-full flex items-center justify-between px-2 py-1.5 font-semibold rounded-lg text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer text-xs group"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon className="w-3.5 h-3.5 shrink-0 text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-200 transition-colors" />
                        <span className="truncate">{group.category}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isCategoryOpen ? (
                          <ChevronDown className="w-3 h-3 text-zinc-400 dark:text-zinc-500 transition-transform duration-200" />
                        ) : (
                          <ChevronRight className="w-3 h-3 text-zinc-400 dark:text-zinc-500 transition-transform duration-200" />
                        )}
                      </div>
                    </button>

                    {(isCategoryOpen || Boolean(filter)) && (
                      <div className="pl-3 space-y-0.5 border-l border-zinc-200 dark:border-zinc-850 ml-3 mt-0.5 animate-in fade-in-50 slide-in-from-top-1 duration-150">
                        {matchingModules.map((mod) => {
                          const href = `/modules/${mod.slug}`;
                          const isActive = pathname === href;
                          const isDone = mounted && completed.includes(mod.slug);

                          return (
                            <Link
                              key={mod.slug}
                              href={href}
                              onClick={onCloseMobile}
                              className={`flex items-center gap-1.5 px-2 py-1 rounded-md transition-all duration-150 hover:translate-x-0.5 text-xs truncate ${
                                isActive
                                  ? "bg-red-500/10 dark:bg-red-950/60 text-red-600 dark:text-red-200 font-bold border-l-2 border-red-500 pl-2"
                                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/60"
                              }`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-400 shrink-0" />
                              ) : mod.hasVideo ? (
                                <Play className="w-2.5 h-2.5 text-rose-500 dark:text-rose-400 fill-current shrink-0" />
                              ) : (
                                <FileText className="w-3 h-3 text-zinc-400 dark:text-zinc-600 shrink-0" />
                              )}
                              <span className="truncate flex-1">{mod.title}</span>
                              {mod.hasVideo && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 shrink-0">
                                  VIDEO
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

            {/* Locked Modules Drawer (Hidden in separate collapsible section) */}
            {mounted &&
              groups.filter((g) => !canAccessStation(userRole, g.id)).length > 0 && (
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-900 mt-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => setIsLockedDrawerOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 hover:bg-zinc-100/60 dark:hover:bg-zinc-900/50 transition-colors cursor-pointer text-xs font-semibold group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Lock className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 shrink-0 group-hover:text-zinc-600 dark:group-hover:text-zinc-400 transition-colors" />
                      <span className="truncate">Locked Modules</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] bg-zinc-100 dark:bg-zinc-900 text-zinc-500 px-1.5 py-0.2 rounded border border-zinc-200 dark:border-zinc-850">
                        {groups.filter((g) => !canAccessStation(userRole, g.id)).length}
                      </span>
                      {isLockedDrawerOpen ? (
                        <ChevronDown className="w-3 h-3 text-zinc-400 dark:text-zinc-500 transition-transform duration-200" />
                      ) : (
                        <ChevronRight className="w-3 h-3 text-zinc-400 dark:text-zinc-500 transition-transform duration-200" />
                      )}
                    </div>
                  </button>

                  {isLockedDrawerOpen && (
                    <div className="pl-1 pt-0.5 space-y-0.5 animate-in fade-in-50 slide-in-from-top-1 duration-150">
                      {groups
                        .filter((g) => !canAccessStation(userRole, g.id))
                        .map((group) => {
                          const Icon = ICON_MAP[group.icon] || Folder;
                          const isCategoryOpen = openCategories[group.id] ?? false;
                          const matchingModules = group.modules.filter(matchesFilter);

                          if (matchingModules.length === 0) return null;

                          return (
                            <div key={group.id} className="space-y-0.5">
                              <button
                                type="button"
                                onClick={() => toggleCategory(group.id)}
                                className="w-full flex items-center justify-between px-2 py-1.5 font-medium rounded-lg text-zinc-600 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900/40 transition-colors cursor-pointer text-xs group"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <Icon className="w-3.5 h-3.5 shrink-0 text-zinc-400 dark:text-zinc-600 group-hover:text-zinc-600 dark:group-hover:text-zinc-400 transition-colors" />
                                  <span className="truncate">{group.category}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {isCategoryOpen ? (
                                    <ChevronDown className="w-3 h-3 text-zinc-400 dark:text-zinc-600 transition-transform duration-200" />
                                  ) : (
                                    <ChevronRight className="w-3 h-3 text-zinc-400 dark:text-zinc-600 transition-transform duration-200" />
                                  )}
                                </div>
                              </button>

                              {(isCategoryOpen || Boolean(filter)) && (
                                <div className="pl-3 space-y-0.5 border-l border-zinc-200 dark:border-zinc-850 ml-3 mt-0.5 animate-in fade-in-50 slide-in-from-top-1 duration-150">
                                  {matchingModules.map((mod) => {
                                    const href = `/modules/${mod.slug}`;
                                    const isActive = pathname === href;

                                    return (
                                      <Link
                                        key={mod.slug}
                                        href={href}
                                        onClick={onCloseMobile}
                                        className={`flex items-center gap-1.5 px-2 py-1 rounded-md transition-all duration-150 hover:translate-x-0.5 text-xs truncate ${
                                          isActive
                                            ? "bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-300 font-bold"
                                            : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300 hover:bg-zinc-100/60 dark:hover:bg-zinc-900/40"
                                        }`}
                                      >
                                        {mod.hasVideo ? (
                                          <Play className="w-2.5 h-2.5 text-rose-500 dark:text-rose-400 fill-current shrink-0" />
                                        ) : (
                                          <FileText className="w-3 h-3 text-zinc-400 dark:text-zinc-600 shrink-0" />
                                        )}
                                        <span className="truncate flex-1">{mod.title}</span>
                                        {mod.hasVideo && (
                                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 shrink-0">
                                            VIDEO
                                          </span>
                                        )}
                                      </Link>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}
          </div>
        )}
      </nav>

      {/* Staff Account Footer */}
      <div className="p-3 border-t border-zinc-200 dark:border-zinc-850 bg-zinc-50/90 dark:bg-zinc-950/80 space-y-2">
        {mounted && isAiDisabled && (
          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              onOpenAI?.();
            }}
            className="w-full flex items-center justify-center gap-1.5 py-1 px-2 text-[11px] text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 hover:bg-zinc-200/50 dark:hover:bg-zinc-900 rounded-lg transition cursor-pointer"
          >
            <MessageSquare className="w-3 h-3 text-zinc-500" />
            <span>Enable Staff Assistant</span>
          </button>
        )}

        {mounted && user ? (
          <div className="flex items-center justify-between gap-2 p-2 bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center text-[10px] font-bold text-white uppercase shrink-0">
                {userName?.charAt(0) || "U"}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">{userName}</div>
                <div className="text-[10px] text-zinc-500 truncate">{user.email}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-red-500 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              openLoginModal("signin");
            }}
            className="w-full flex items-center justify-between gap-2 p-2 bg-white dark:bg-zinc-900/80 hover:bg-zinc-100 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition cursor-pointer text-xs font-semibold shadow-2xs"
          >
            <div className="flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              <span>Sign In to Account</span>
            </div>
            <LogIn className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
          </button>
        )}
      </div>
    </aside>
  );
}
