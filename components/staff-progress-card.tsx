"use client";
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { useTrainingProgress } from "@/lib/progress";
import { useRolePermissions } from "@/lib/use-permissions";
import { useLoginModal } from "./auth-modal-provider";
import { CategoryGroup, TrainingModule } from "@/lib/types";
import { STAFF_TRACK_SLUGS, STAFF_TRACK_TOTAL_COUNT } from "@/lib/staff-track";
import {
  CheckCircle2,
  ArrowRight,
  BookOpen,
  UserCheck,
} from "lucide-react";

export function StaffProgressCard() {
  const [mounted, setMounted] = useState(false);
  const [moduleList, setModuleList] = useState<{ slug: string; categoryId: string }[]>([]);
  const { data: session } = useSession();
  const { openLoginModal } = useLoginModal();
  const { canAccessStation } = useRolePermissions();

  useEffect(() => {
    setMounted(true);
    fetch("/api/modules")
      .then((res) => res.json())
      .then((data) => {
        if (data.groups) {
          const flat = data.groups.flatMap((g: CategoryGroup) =>
            g.modules.map((m: TrainingModule) => ({ slug: m.slug, categoryId: m.categoryId }))
          );
          setModuleList(flat);
        }
      })
      .catch(() => {});
  }, []);

  const user = session?.user;
  const userName = user?.name || user?.email?.split("@")[0];
  const userRole = (user as { role?: string })?.role || "staff";
  const isAdminOrManager = userRole === "admin" || userRole === "manager";

  const { accessibleSlugs, accessibleCount } = useMemo(() => {
    if (userRole === "staff" || !isAdminOrManager) {
      return {
        accessibleSlugs: STAFF_TRACK_SLUGS,
        accessibleCount: STAFF_TRACK_TOTAL_COUNT,
      };
    }
    if (moduleList.length === 0) {
      return { accessibleSlugs: undefined, accessibleCount: 66 };
    }
    const filtered = moduleList.filter((m) => canAccessStation(userRole, m.categoryId));
    return {
      accessibleSlugs: filtered.map((m) => m.slug),
      accessibleCount: filtered.length,
    };
  }, [moduleList, canAccessStation, userRole, isAdminOrManager]);

  const { stats } = useTrainingProgress(accessibleCount, accessibleSlugs);

  return (
    <div className="w-full max-w-xl mx-auto bg-white/90 dark:bg-zinc-900/60 hover:bg-white dark:hover:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-lg dark:shadow-black/30 transition-all text-left">
      {user ? (
        /* Logged In State */
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800/80 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-700 dark:text-zinc-200 uppercase shrink-0">
                {userName?.charAt(0) || "U"}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">{userName}</h3>
                  <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-[10px] font-semibold uppercase tracking-wider">
                    {userRole === "admin" ? "Admin" : userRole === "manager" ? "Manager" : "Staff"}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">{user.email}</p>
              </div>
            </div>

            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border shrink-0 ${stats.badgeColor}`}>
              {stats.levelName}
            </span>
          </div>

          {/* Progress bar and metrics */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                <span>
                  <strong className="text-zinc-900 dark:text-zinc-100">{stats.completedCount}</strong> of {stats.availableCount} Procedures
                </span>
              </span>
              <span className="text-zinc-800 dark:text-zinc-200 font-semibold font-mono">
                {stats.totalPercent}% Complete
              </span>
            </div>

            {/* Progress track */}
            <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-950 rounded-full overflow-hidden border border-zinc-300 dark:border-zinc-800">
              <div
                className="h-full bg-red-600 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${stats.totalPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-0.5">
              <span>{stats.quizzesPassedCount} quizzes passed</span>
              <span>
                {stats.completedCount >= stats.nextThreshold && stats.completedCount >= stats.availableCount
                  ? "All role procedures completed!"
                  : `Next tier at ${stats.nextThreshold} procedures`}
              </span>
            </div>
          </div>

          {isAdminOrManager && (
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-3 text-xs">
              <Link
                href="/admin"
                className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white transition-colors font-medium flex items-center gap-1.5 text-xs group"
              >
                <span>Staff Monitor & Approvals</span>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform duration-150" />
              </Link>
            </div>
          )}
        </div>
      ) : (
        /* Logged Out / Call to Sign In State */
        <div className="space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-850 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="text-left">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Staff Training & Onboarding
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                  Sign in with your staff account to track completed training modules and quizzes.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <UserCheck className="w-3.5 h-3.5 text-zinc-400" />
              <span>Personalized training checklist</span>
            </div>

            <button
              onClick={() => openLoginModal("signin")}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 active:scale-95 text-white font-semibold text-xs rounded-xl transition-all duration-150 shadow-md shadow-red-950/40 flex items-center gap-1.5 shrink-0 cursor-pointer group"
            >
              <span>Staff Sign In</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-150" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
