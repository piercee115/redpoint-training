"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { useRolePermissions } from "@/lib/use-permissions";
import { Lock, ShieldAlert, ArrowLeft, Key, UserCheck, ShieldCheck } from "lucide-react";
import { useLoginModal } from "./auth-modal-provider";

interface ModuleAccessGuardProps {
  categoryId: string;
  categoryName: string;
  children: React.ReactNode;
  serverBlocked?: boolean;
  serverUserRole?: string | null;
  isAuthenticated?: boolean;
}

export function ModuleAccessGuard({
  categoryId,
  categoryName,
  children,
  serverBlocked = false,
  serverUserRole,
  isAuthenticated,
}: ModuleAccessGuardProps) {
  const { data: session, isPending: sessionLoading } = useSession();
  const { canAccessStation, isLoading: permissionsLoading } = useRolePermissions();
  const { openLoginModal } = useLoginModal();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const user = session?.user;
  const userRole = (
    serverUserRole ||
    (user as { role?: string })?.role ||
    "staff"
  ).toLowerCase();

  // If explicitly blocked by server, render restricted screen immediately (no children leak)
  if (serverBlocked) {
    const isUserAuthenticated = isAuthenticated !== undefined ? isAuthenticated : Boolean(user);

    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center p-6 text-center space-y-6 animate-in fade-in zoom-in-95">
        <div className="relative">
          <div className="w-20 h-20 rounded-3xl bg-red-950/50 border border-red-800/80 flex items-center justify-center text-red-400 shadow-2xl shadow-red-950/60 mx-auto">
            <ShieldAlert className="w-10 h-10" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-amber-500 border-2 border-black flex items-center justify-center text-black font-black">
            <Lock className="w-3.5 h-3.5" />
          </div>
        </div>

        <div className="max-w-md space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 dark:bg-red-950/80 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold uppercase tracking-wider">
            <Lock className="w-3 h-3" />
            <span>Access Restricted</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
            {categoryName} Station Restricted
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {isUserAuthenticated ? (
              <>
                Your current account role (<span className="font-bold text-amber-600 dark:text-amber-400 uppercase">{userRole}</span>) does not have authorization to access training procedures in the <span className="font-semibold text-zinc-800 dark:text-zinc-200">{categoryName}</span> module section.
              </>
            ) : (
              <>
                Access to the <span className="font-semibold text-zinc-800 dark:text-zinc-200">{categoryName}</span> module section requires an approved staff or manager account.
              </>
            )}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 max-w-md text-left space-y-2 shadow-xs">
          <div className="flex items-center gap-2 font-bold text-zinc-900 dark:text-zinc-300">
            <ShieldCheck className="w-4 h-4 text-amber-500 dark:text-amber-400" />
            <span>Facility Security Clearance</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            Standard operating procedures in this station contain sensitive POS configurations, payment hardware keys, or managerial controls. Contact your gym manager or administrator if you require access elevation.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 text-zinc-700 hover:text-zinc-900 dark:text-zinc-200 dark:hover:text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Accessible SOPs</span>
          </Link>

          {!isUserAuthenticated ? (
            <button
              type="button"
              onClick={() => openLoginModal("signin")}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-red-950/30 dark:shadow-red-950/50 cursor-pointer"
            >
              <Key className="w-4 h-4" />
              <span>Sign In with Authorized Account</span>
            </button>
          ) : (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-xl transition"
            >
              <UserCheck className="w-4 h-4" />
              <span>Check Role Status</span>
            </Link>
          )}
        </div>
      </div>
    );
  }

  // During initial client mount or loading, render children (content already server-vetted)
  if (!mounted || sessionLoading || permissionsLoading) {
    return <>{children}</>;
  }

  const hasAccess = canAccessStation(userRole, categoryId);

  if (hasAccess) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-[500px] flex flex-col items-center justify-center p-6 text-center space-y-6 animate-in fade-in zoom-in-95">
      <div className="relative">
        <div className="w-20 h-20 rounded-3xl bg-red-950/50 border border-red-800/80 flex items-center justify-center text-red-400 shadow-2xl shadow-red-950/60 mx-auto">
          <ShieldAlert className="w-10 h-10" />
        </div>
        <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-amber-500 border-2 border-black flex items-center justify-center text-black font-black">
          <Lock className="w-3.5 h-3.5" />
        </div>
      </div>

      <div className="max-w-md space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 dark:bg-red-950/80 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold uppercase tracking-wider">
          <Lock className="w-3 h-3" />
          <span>Access Restricted</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
          {categoryName} Station Restricted
        </h2>
        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Your current account role (<span className="font-bold text-amber-600 dark:text-amber-400 uppercase">{userRole}</span>) does not have authorization to access training procedures in the <span className="font-semibold text-zinc-800 dark:text-zinc-200">{categoryName}</span> module section.
        </p>
      </div>

      <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 max-w-md text-left space-y-2 shadow-xs">
        <div className="flex items-center gap-2 font-bold text-zinc-900 dark:text-zinc-300">
          <ShieldCheck className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          <span>Facility Security Clearance</span>
        </div>
        <p className="text-[11px] leading-relaxed">
          Standard operating procedures in this station contain sensitive POS configurations, payment hardware keys, or managerial controls. Contact your gym manager or administrator if you require access elevation.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 text-zinc-700 hover:text-zinc-900 dark:text-zinc-200 dark:hover:text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Accessible SOPs</span>
        </Link>

        {!user ? (
          <button
            type="button"
            onClick={() => openLoginModal("signin")}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-red-950/30 dark:shadow-red-950/50 cursor-pointer"
          >
            <Key className="w-4 h-4" />
            <span>Sign In with Higher Role</span>
          </button>
        ) : (
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-xl transition"
          >
            <UserCheck className="w-4 h-4" />
            <span>Check Role Status</span>
          </Link>
        )}
      </div>
    </div>
  );
}
