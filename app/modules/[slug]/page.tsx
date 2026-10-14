import { notFound } from "next/navigation";
import Link from "next/link";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { isCategoryAllowedForRole, db } from "@/lib/db";
import { getModuleBySlug, getAllModules } from "@/lib/modules";
import { STAFF_TRACK_SECTIONS } from "@/lib/staff-track";
import { MemoizedMarkdown } from "@/components/memoized-markdown";
import { ModuleToolbar } from "@/components/module-toolbar";
import { ModuleFeedback } from "@/components/module-feedback";
import { ModuleQuiz } from "@/components/module-quiz";
import { ModuleAccessGuard } from "@/components/module-access-guard";
import {
  ChevronRight,
  BookOpen,
  Folder,
  Clock,
  List,
  ArrowLeft,
  ArrowRight,
  Layers,
  GraduationCap,
  Play,
} from "lucide-react";

export async function generateStaticParams() {
  const modules = getAllModules();
  return modules.map((m) => ({ slug: m.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function ModulePage({ params }: PageProps) {
  const { slug } = await params;
  const docModule = getModuleBySlug(slug);

  if (!docModule) {
    notFound();
  }

  // 1. Server-Side Security Clearance
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  let userRole = "staff";
  let isApproved = false;

  if (session?.user?.id) {
    const userRow = db
      .prepare("SELECT role, status FROM user WHERE id = ?")
      .get(session.user.id) as { role?: string; status?: string } | undefined;

    userRole = (userRow?.role || (session.user as { role?: string }).role || "staff").toLowerCase();
    isApproved = userRow?.status === "approved";
  }

  // Check if role is allowed to access this station
  const hasAccess = isCategoryAllowedForRole(isApproved ? userRole : "staff", docModule.categoryId);

  if (!hasAccess) {
    return (
      <ModuleAccessGuard
        categoryId={docModule.categoryId}
        categoryName={docModule.category}
        serverBlocked={true}
        serverUserRole={session?.user ? userRole : null}
        isAuthenticated={Boolean(session?.user)}
      >
        <div />
      </ModuleAccessGuard>
    );
  }

  const allModules = getAllModules();
  const currentStaffSection = STAFF_TRACK_SECTIONS.find((s) => s.moduleSlugs.includes(docModule.slug));
  const isStaffUser = userRole !== "admin" && userRole !== "manager";

  const sidebarTitle = isStaffUser && currentStaffSection ? currentStaffSection.name : docModule.category;
  const sidebarModules = isStaffUser && currentStaffSection
    ? currentStaffSection.moduleSlugs
        .map((s) => allModules.find((m) => m.slug === s))
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
    : allModules.filter((m) => m.categoryId === docModule.categoryId);

  return (
    <ModuleAccessGuard categoryId={docModule.categoryId} categoryName={docModule.category}>
      <div className="space-y-6 pb-12">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 overflow-x-auto pb-1 no-scrollbar">
        <Link
          href="/"
          className="hover:text-zinc-900 dark:hover:text-zinc-200 transition flex items-center gap-1.5 shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
          <span>Home</span>
        </Link>
        <ChevronRight className="w-3 h-3 text-zinc-400 dark:text-zinc-600 shrink-0" />
        <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 shrink-0">
          {isStaffUser && currentStaffSection ? (
            <GraduationCap className="w-3.5 h-3.5 text-red-500 dark:text-red-400 shrink-0" />
          ) : (
            <Folder className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          )}
          <span>{sidebarTitle}</span>
        </span>
        <ChevronRight className="w-3 h-3 text-zinc-400 dark:text-zinc-600 shrink-0" />
        <span className="font-semibold text-zinc-900 dark:text-zinc-200 truncate">{docModule.title}</span>
      </nav>

      {/* Header Banner */}
      <div className="bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-6 md:p-7 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-semibold">
              <Layers className="w-3 h-3" />
              <span>{docModule.category}</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-zinc-100/80 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-400 text-xs">
              <Clock className="w-3 h-3 text-zinc-400 dark:text-zinc-500" />
              <span>{docModule.readTime}</span>
            </span>

            {docModule.staffTrackStep && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-100 dark:bg-red-950/60 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 text-xs font-semibold">
                <GraduationCap className="w-3 h-3 text-red-600 dark:text-red-400" />
                <span>Staff Track • Step {docModule.staffTrackStep} of 23</span>
              </span>
            )}

            {docModule.hasVideo && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold shadow-xs">
                <Play className="w-3 h-3 text-rose-600 dark:text-rose-400 fill-current" />
                <span>Video Walkthrough</span>
              </span>
            )}
          </div>

          <ModuleToolbar
            slug={docModule.slug}
            moduleTitle={docModule.title}
            category={docModule.category}
            content={docModule.content}
          />
        </div>

        <h1 className="text-xl md:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight leading-tight">
          {docModule.title}
        </h1>

        {docModule.excerpt && (
          <p className="text-zinc-600 dark:text-zinc-400 text-xs md:text-sm leading-relaxed border-l-2 border-zinc-300 dark:border-zinc-700 pl-3 italic">
            {docModule.excerpt}
          </p>
        )}
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Article Content */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-850 rounded-2xl p-6 md:p-8 shadow-xs">
            <MemoizedMarkdown content={docModule.content} />
          </div>

          {/* Interactive Knowledge Check & Mastery Quiz */}
          <ModuleQuiz
            slug={docModule.slug}
            title={docModule.title}
            category={docModule.category}
            content={docModule.content}
            readTime={docModule.readTime}
          />

          {/* Feedback Widget */}
          <ModuleFeedback />

          {/* Previous & Next Sequential Guide Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {docModule.prevModule ? (
              <Link
                href={`/modules/${docModule.prevModule.slug}`}
                className="p-3.5 bg-white dark:bg-zinc-900/40 hover:bg-zinc-50 dark:hover:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-850 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-xl transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.99] group flex items-start gap-3 shadow-xs"
              >
                <div className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-transform duration-150 group-hover:-translate-x-0.5 mt-0.5">
                  <ArrowLeft className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                    Previous
                  </div>
                  <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 group-hover:text-red-600 dark:group-hover:text-zinc-100 transition-colors truncate mt-0.5">
                    {docModule.prevModule.title}
                  </div>
                </div>
              </Link>
            ) : (
              <div />
            )}

            {docModule.nextModule ? (
              <Link
                href={`/modules/${docModule.nextModule.slug}`}
                className="p-3.5 bg-white dark:bg-zinc-900/40 hover:bg-zinc-50 dark:hover:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-850 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-xl transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.99] group flex items-start justify-between gap-3 text-right shadow-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                    Next
                  </div>
                  <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 group-hover:text-red-600 dark:group-hover:text-zinc-100 transition-colors truncate mt-0.5">
                    {docModule.nextModule.title}
                  </div>
                </div>
                <div className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-transform duration-150 group-hover:translate-x-0.5 mt-0.5">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ) : (
              <div />
            )}
          </div>
        </div>

        {/* Right Sidebar: Table of Contents & Related Station Guides */}
        <div className="lg:col-span-1 space-y-4">
          {/* Headings Table of Contents */}
          {docModule.headings && docModule.headings.length > 0 && (
            <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-850 rounded-xl p-4 space-y-2.5 sticky top-20 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider border-b border-zinc-200 dark:border-zinc-800/80 pb-2">
                <List className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                <span>On This Page</span>
              </div>

              <nav className="space-y-1 text-xs max-h-72 overflow-y-auto">
                {docModule.headings.map((h, i) => (
                  <a
                    key={i}
                    href={`#${h.slug}`}
                    className={`block py-1 hover:text-zinc-900 dark:hover:text-zinc-200 transition-all duration-150 hover:translate-x-0.5 text-zinc-600 dark:text-zinc-400 ${
                      h.level === 1
                        ? "font-semibold text-zinc-900 dark:text-zinc-300"
                        : "pl-2.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 text-[11px]"
                    }`}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </div>
          )}

          {/* Related Guides or Section Procedures */}
          <div className="bg-white dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-850 rounded-xl p-4 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800/80 pb-2">
              <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider truncate mr-2">
                {sidebarTitle}
              </span>
              <span className="text-[10px] text-zinc-500 font-medium shrink-0">
                {sidebarModules.length} {isStaffUser && currentStaffSection ? "Procedures" : "Guides"}
              </span>
            </div>

            <div className="space-y-0.5 max-h-60 overflow-y-auto">
              {sidebarModules.map((m) => {
                const isCurrent = m.slug === docModule.slug;
                return (
                  <Link
                    key={m.slug}
                    href={`/modules/${m.slug}`}
                    className={`block py-1 px-2 rounded-lg text-xs transition-all duration-150 hover:translate-x-0.5 truncate ${
                      isCurrent
                        ? "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-semibold"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-850/50"
                    }`}
                  >
                    {m.title}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  </ModuleAccessGuard>
);
}

