"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CategoryGroup, StaffTrackGroup } from "@/lib/types";
import { useSession } from "@/lib/auth-client";
import { useRolePermissions } from "@/lib/use-permissions";
import { useTrainingProgress } from "@/lib/progress";
import { STAFF_TRACK_SLUGS, STAFF_TRACK_TOTAL_COUNT } from "@/lib/staff-track";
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
  BookOpen,
  ArrowRight,
  Lock,
  ChevronDown,
  ChevronRight,
  Folder,
  CheckCircle2,
  Clock,
  Sparkles,
  Play,
} from "lucide-react";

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

const STATION_COLOR_MAP: Record<string, { icon: string; border: string; text: string; badge: string }> = {
  "front-desk": {
    icon: "bg-amber-500/15 border-amber-500/30 text-amber-400",
    border: "group-hover:border-amber-500/40",
    text: "group-hover:text-amber-400",
    badge: "border-amber-500/30 text-amber-400 bg-amber-500/10",
  },
  customers: {
    icon: "bg-blue-500/15 border-blue-500/30 text-blue-400",
    border: "group-hover:border-blue-500/40",
    text: "group-hover:text-blue-400",
    badge: "border-blue-500/30 text-blue-400 bg-blue-500/10",
  },
  contracts: {
    icon: "bg-violet-500/15 border-violet-500/30 text-violet-400",
    border: "group-hover:border-violet-500/40",
    text: "group-hover:text-violet-400",
    badge: "border-violet-500/30 text-violet-400 bg-violet-500/10",
  },
  waivers: {
    icon: "bg-rose-500/15 border-rose-500/30 text-rose-400",
    border: "group-hover:border-rose-500/40",
    text: "group-hover:text-rose-400",
    badge: "border-rose-500/30 text-rose-400 bg-rose-500/10",
  },
  calendar: {
    icon: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
    border: "group-hover:border-emerald-500/40",
    text: "group-hover:text-emerald-400",
    badge: "border-emerald-500/30 text-emerald-400 bg-emerald-500/10",
  },
  products: {
    icon: "bg-orange-500/15 border-orange-500/30 text-orange-400",
    border: "group-hover:border-orange-500/40",
    text: "group-hover:text-orange-400",
    badge: "border-orange-500/30 text-orange-400 bg-orange-500/10",
  },
  tickets: {
    icon: "bg-cyan-500/15 border-cyan-500/30 text-cyan-400",
    border: "group-hover:border-cyan-500/40",
    text: "group-hover:text-cyan-400",
    badge: "border-cyan-500/30 text-cyan-400 bg-cyan-500/10",
  },
  system: {
    icon: "bg-rose-500/15 border-rose-500/30 text-rose-400",
    border: "group-hover:border-rose-500/40",
    text: "group-hover:text-rose-400",
    badge: "border-rose-500/30 text-rose-400 bg-rose-500/10",
  },
  payments: {
    icon: "bg-yellow-500/15 border-yellow-500/30 text-yellow-400",
    border: "group-hover:border-yellow-500/40",
    text: "group-hover:text-yellow-400",
    badge: "border-yellow-500/30 text-yellow-400 bg-yellow-500/10",
  },
  onboarding: {
    icon: "bg-amber-500/15 border-amber-500/30 text-amber-400",
    border: "group-hover:border-amber-500/40",
    text: "group-hover:text-amber-400",
    badge: "border-amber-500/30 text-amber-400 bg-amber-500/10",
  },
};

const SECTION_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  intro: GraduationCap,
  contracts: FileSignature,
  "front-desk": ShoppingCart,
  customers: Users,
  calendar: CalendarDays,
  tickets: Ticket,
};

interface StationHubGridProps {
  groups: CategoryGroup[];
  staffTrackGroups?: StaffTrackGroup[];
  totalModulesCount: number;
}

export function StationHubGrid({
  groups,
  staffTrackGroups,
  totalModulesCount,
}: StationHubGridProps) {
  const { data: session } = useSession();
  const { canAccessStation } = useRolePermissions();
  const [mounted, setMounted] = useState(false);
  const [isLockedDrawerOpen, setIsLockedDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"staff-track" | "catalog">("staff-track");

  const { isCompleted } = useTrainingProgress(STAFF_TRACK_TOTAL_COUNT, STAFF_TRACK_SLUGS);

  useEffect(() => {
    setMounted(true);
  }, []);

  const userRole = (session?.user as { role?: string })?.role;
  const isAdminOrManager = mounted && (userRole === "admin" || userRole === "manager");

  const allowedGroups = groups.filter((g) =>
    mounted ? canAccessStation(userRole, g.id) : true
  );

  const lockedGroups = groups.filter((g) =>
    mounted ? !canAccessStation(userRole, g.id) : false
  );

  const totalAllowedGuides = allowedGroups.reduce((acc, g) => acc + g.modules.length, 0);
  const totalLockedGuides = lockedGroups.reduce((acc, g) => acc + g.modules.length, 0);

  return (
    <div className="space-y-8">
      {/* View Switcher Tabs (Only for Admins/Managers) vs Direct Header for Staff */}
      {isAdminOrManager ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-850 pb-4">
          <div className="flex items-center gap-1.5 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800 self-start">
            <button
              type="button"
              onClick={() => setActiveTab("staff-track")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === "staff-track"
                  ? "bg-red-600 text-white shadow-md shadow-red-950/40"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Front Desk Track</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                  activeTab === "staff-track"
                    ? "bg-red-700/80 text-white"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                23 Procedures
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("catalog")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === "catalog"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Folder className="w-4 h-4" />
              <span>All Stations</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                  activeTab === "catalog"
                    ? "bg-zinc-700 text-zinc-200"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {totalAllowedGuides} SOPs
              </span>
            </button>
          </div>

          <span className="text-xs text-zinc-500 font-medium">
            {activeTab === "staff-track"
              ? "6 Ordered Sections • Official Front Desk Curriculum"
              : `${totalAllowedGuides} procedures across ${allowedGroups.length} stations`}
          </span>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-850 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-red-600/15 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-zinc-100">
                  Front Desk Training Track
                </h2>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-950/70 border border-red-800/60 text-red-300">
                  23 Assigned Procedures
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                6 Ordered Sections • Official Front Desk Onboarding Curriculum
              </p>
            </div>
          </div>
          <span className="text-xs text-zinc-500 font-medium">
            Sequential Desk Certification
          </span>
        </div>
      )}

      {/* 1. FRONT DESK STAFF TRACK VIEW (6 Sections, 23 Procedures) */}
      {(isAdminOrManager ? activeTab === "staff-track" : true) && staffTrackGroups && (
        <div className="space-y-10 animate-in fade-in-50 duration-200">
          {staffTrackGroups.map((section, secIdx) => {
            const SectionIcon = SECTION_ICON_MAP[section.id] || BookOpen;
            const completedInSection = section.modules.filter((m) =>
              mounted ? isCompleted(m.slug) : false
            ).length;

            return (
              <div
                key={section.id}
                className="space-y-4 bg-white/70 dark:bg-zinc-950/40 border border-zinc-200/80 dark:border-zinc-850/80 rounded-2xl p-5 sm:p-6 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-850/80 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center text-red-500 dark:text-red-400 shrink-0">
                      <SectionIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-red-500 dark:text-red-400">
                          Section {secIdx + 1}
                        </span>
                        <span className="text-zinc-400 dark:text-zinc-600">•</span>
                        <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100">
                          {section.name}
                        </h3>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                        {section.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-zinc-500 shrink-0">
                    {section.modules.some((m) => m.hasVideo) && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-800/60 text-rose-600 dark:text-rose-300 flex items-center gap-1 shadow-sm">
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>
                          {section.modules.filter((m) => m.hasVideo).length} Video
                          {section.modules.filter((m) => m.hasVideo).length > 1 ? "s" : ""}
                        </span>
                      </span>
                    )}
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400">
                      {mounted && completedInSection > 0 ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          {completedInSection}/{section.modules.length} Completed
                        </span>
                      ) : (
                        `${section.modules.length} procedures`
                      )}
                    </span>
                  </div>
                </div>

                {/* Modules Grid in this Section */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {section.modules.map((mod) => {
                    const completed = mounted && isCompleted(mod.slug);
                    const colorScheme = STATION_COLOR_MAP[mod.categoryId] || {
                      icon: "bg-amber-500/15 border-amber-500/30 text-amber-400",
                      border: "group-hover:border-amber-500/40",
                      text: "group-hover:text-amber-400",
                      badge: "border-amber-500/30 text-amber-400 bg-amber-500/10",
                    };

                    return (
                      <Link
                        key={mod.slug}
                        href={`/modules/${mod.slug}`}
                        className={`p-4 bg-white/90 dark:bg-zinc-900/60 hover:bg-white dark:hover:bg-zinc-900 border ${
                          completed
                            ? "border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/10"
                            : "border-zinc-200 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 shadow-2xs"
                        } rounded-xl transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] group flex flex-col justify-between space-y-3 cursor-pointer`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700/60">
                                Step {mod.staffTrackStep || "•"}
                              </span>

                              {mod.hasVideo && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-800/60 px-2 py-0.5 rounded-full shadow-sm">
                                  <Play className="w-2.5 h-2.5 fill-current" />
                                  <span>Video</span>
                                </span>
                              )}
                            </div>

                            {completed ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 px-2 py-0.2 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Passed</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                                <Clock className="w-3 h-3 text-zinc-400 dark:text-zinc-500" />
                                <span>{mod.readTime}</span>
                              </span>
                            )}
                          </div>

                          <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2 leading-snug">
                            {mod.title}
                          </h4>

                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                            {mod.excerpt}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-850/60 flex items-center justify-between text-[11px] text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-300 transition-colors">
                          <span className={`px-1.5 py-0.2 rounded border text-[10px] font-medium ${colorScheme.badge}`}>
                            {mod.category}
                          </span>
                          <span className="flex items-center gap-1 font-medium text-zinc-600 dark:text-zinc-400 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                            <span>Open Guide</span>
                            <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. FULL STATION CATALOG VIEW (Managers & Admins only) */}
      {isAdminOrManager && activeTab === "catalog" && (
        <div className="space-y-8 animate-in fade-in-50 duration-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {allowedGroups.map((group) => {
              const Icon = ICON_MAP[group.icon] || BookOpen;
              const firstSlug = group.modules[0]?.slug;
              const colorScheme = STATION_COLOR_MAP[group.id] || {
                icon: "bg-amber-500/15 border-amber-500/30 text-amber-400",
                border: "group-hover:border-amber-500/40",
                text: "group-hover:text-amber-400",
                badge: "border-amber-500/30 text-amber-400 bg-amber-500/10",
              };

              return (
                <Link
                  key={group.id}
                  href={firstSlug ? `/modules/${firstSlug}` : "#"}
                  className={`p-4.5 bg-white/90 dark:bg-zinc-900/60 hover:bg-white dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 ${colorScheme.border} rounded-2xl transition-all duration-200 hover:-translate-y-1 hover:shadow-lg dark:hover:shadow-black/50 active:scale-[0.99] group flex flex-col justify-between space-y-3.5 cursor-pointer shadow-xs`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-transform duration-200 group-hover:scale-105 shadow-sm ${colorScheme.icon}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        {group.modules.some((m) => m.hasVideo) && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-800/60 text-rose-600 dark:text-rose-300 flex items-center gap-1 shadow-sm">
                            <Play className="w-2.5 h-2.5 fill-current" />
                            <span>
                              {group.modules.filter((m) => m.hasVideo).length} Video
                              {group.modules.filter((m) => m.hasVideo).length > 1 ? "s" : ""}
                            </span>
                          </span>
                        )}
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700/60 transition-colors group-hover:border-zinc-300 dark:group-hover:border-zinc-600">
                          {group.modules.length} guides
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3
                        className={`font-bold text-zinc-900 dark:text-zinc-100 text-sm ${colorScheme.text} transition-colors`}
                      >
                        {group.category}
                      </h3>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                        {group.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-850/60 flex items-center justify-between text-xs text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-300 transition-colors">
                    <span className="font-medium text-[11px]">View procedures</span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform duration-200 ${colorScheme.text}`}
                    />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Locked Modules Drawer */}
          {mounted && isAdminOrManager && lockedGroups.length > 0 && (
            <div className="border border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-950/70 rounded-2xl overflow-hidden transition-all duration-200 shadow-xs">
              <button
                type="button"
                onClick={() => setIsLockedDrawerOpen((prev) => !prev)}
                className="w-full p-4 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-900/50 active:bg-zinc-100 dark:active:bg-zinc-900/70 transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 transition-transform group-hover:scale-105">
                    <Lock className="w-4 h-4 text-zinc-400" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-zinc-800 dark:text-zinc-300 flex items-center gap-2">
                      <span>Locked Modules</span>
                      <span className="text-[10px] bg-zinc-100 dark:bg-zinc-850 text-zinc-600 dark:text-zinc-400 px-2 py-0.2 rounded-full border border-zinc-200 dark:border-zinc-750 font-medium">
                        {lockedGroups.length} stations • {totalLockedGuides} guides
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      Procedures requiring manager or administrator clearance
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <span className="text-[11px]">
                    {isLockedDrawerOpen ? "Hide" : "Show"}
                  </span>
                  {isLockedDrawerOpen ? (
                    <ChevronDown className="w-4 h-4 transition-transform duration-200" />
                  ) : (
                    <ChevronRight className="w-4 h-4 transition-transform duration-200" />
                  )}
                </div>
              </button>

              {isLockedDrawerOpen && (
                <div className="p-4 pt-2 border-t border-zinc-850 bg-black/40 animate-in fade-in-50 slide-in-from-top-1 duration-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {lockedGroups.map((group) => {
                      const Icon = ICON_MAP[group.icon] || Folder;
                      const firstSlug = group.modules[0]?.slug;

                      return (
                        <Link
                          key={group.id}
                          href={firstSlug ? `/modules/${firstSlug}` : "#"}
                          className="p-3.5 bg-zinc-900/40 hover:bg-zinc-900/80 border border-zinc-850 hover:border-zinc-750 rounded-xl transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] flex flex-col justify-between space-y-2 group cursor-pointer opacity-80 hover:opacity-100"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-zinc-850 border border-zinc-750 flex items-center justify-center text-zinc-400 transition-transform group-hover:scale-105">
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <div>
                                <div className="text-xs font-semibold text-zinc-300 group-hover:text-white transition-colors">
                                  {group.category}
                                </div>
                                <div className="text-[10px] text-zinc-500">
                                  {group.modules.length} restricted SOPs
                                </div>
                              </div>
                            </div>
                            <Lock className="w-3.5 h-3.5 text-zinc-500 mt-0.5 shrink-0" />
                          </div>

                          <p className="text-[11px] text-zinc-500 line-clamp-1">
                            {group.description}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
