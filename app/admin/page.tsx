"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { useLoginModal } from "@/components/auth-modal-provider";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  UserX,
  Users,
  Search,
  RefreshCw,
  Trash2,
  Lock,
  Unlock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowLeft,
  UserPlus,
  X,
  History,
  Activity,
  Filter,
  Copy,
  Check,
  Download,
  Key,
  Database,
  Calendar,
  ChevronRight,
  ExternalLink,
  Sliders,
  Folder,
  ShoppingCart,
  FileSignature,
  CalendarDays,
  Package,
  Ticket,
  Cpu,
  CreditCard,
  GraduationCap,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { STATION_META } from "@/lib/types";
import { STAFF_TRACK_TOTAL_COUNT } from "@/lib/staff-track";
import {
  RolePermissionsMatrix,
  DEFAULT_ROLE_PERMISSIONS,
  ALL_STATION_IDS,
} from "@/lib/permissions-types";

const STATION_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  "front-desk": ShoppingCart,
  customers: Users,
  contracts: FileSignature,
  calendar: CalendarDays,
  products: Package,
  tickets: Ticket,
  hardware: Cpu,
  payments: CreditCard,
  onboarding: GraduationCap,
};

const DEFAULT_STATION_MODULE_COUNTS: Record<string, number> = {
  "front-desk": 14,
  customers: 14,
  contracts: 6,
  calendar: 8,
  products: 6,
  tickets: 4,
  hardware: 6,
  payments: 5,
  onboarding: 3,
};

function getRoleTargetCount(
  role: string,
  currentPerms: RolePermissionsMatrix,
  counts: Record<string, number> = DEFAULT_STATION_MODULE_COUNTS,
  total: number = 66
): number {
  if (role === "admin") return total;
  if (role === "staff") return STAFF_TRACK_TOTAL_COUNT;
  const allowedStations = currentPerms?.manager;
  if (!allowedStations || allowedStations.length === 0) return total;
  const count = allowedStations.reduce((acc, st) => acc + (counts[st] || 0), 0);
  return count > 0 ? count : total;
}

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "staff";
  status: "approved" | "pending" | "denied";
  createdAt: string;
  completedCount: number;
  quizzesPassedCount: number;
  levelName: string;
  lastActiveAt?: string;
  completedSlugs: string[];
}

interface AuditLogRecord {
  id: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetId?: string | null;
  targetName?: string | null;
  targetEmail?: string | null;
  details?: string | null;
  createdAt: string;
}

interface InviteRecord {
  id: string;
  token: string;
  assignedRole: "admin" | "manager" | "staff";
  createdByUserId: string;
  createdByName: string;
  recipientEmail?: string | null;
  recipientName?: string | null;
  maxUses: number;
  usesCount: number;
  isUsed: number;
  usedAt?: string | null;
  usedByUserId?: string | null;
  usedByName?: string | null;
  usedByEmail?: string | null;
  expiresAt?: string | null;
  revoked: number;
  createdAt: string;
}

interface CompletionLogRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  moduleSlug: string;
  moduleTitle: string;
  category: string;
  readTime: string;
  estimatedMinutes: number;
  timeSpentSeconds: number | null;
  quizAttemptNumber: number;
  quizScore: number;
  quizTotal: number;
  quizPassed: number;
  completedAt: string;
}

interface CompletionStatsRecord {
  totalAttempts: number;
  totalCompletions: number;
  failedAttempts: number;
  overallPassRate: number;
  firstAttemptPassRate: number;
  avgTimeSpentSeconds: number | null;
  avgEstimatedMinutes: number;
  uniqueUsersCount: number;
}

export default function AdminDashboardPage() {
  const { data: session, isPending: sessionLoading } = useSession();
  const { openLoginModal } = useLoginModal();

  const [activeTab, setActiveTab] = useState<"users" | "pending" | "roles" | "invites" | "logs" | "completions" | "system">("users");
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [completionLogs, setCompletionLogs] = useState<CompletionLogRecord[]>([]);
  const [completionStats, setCompletionStats] = useState<CompletionStatsRecord | null>(null);
  const [completionLogsLoading, setCompletionLogsLoading] = useState(false);
  const [completionSearchQuery, setCompletionSearchQuery] = useState("");
  const [completionUserFilter, setCompletionUserFilter] = useState("all");
  const [completionStatusFilter, setCompletionStatusFilter] = useState<"all" | "passed" | "failed">("all");
  const [completionCategoryFilter, setCompletionCategoryFilter] = useState("all");
  const [invites, setInvites] = useState<InviteRecord[]>([]);
  const [invitesLoading, setInvitesLoading] = useState(false);
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [toggleRegLoading, setToggleRegLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actorRole, setActorRole] = useState<"admin" | "manager" | "staff">("admin");

  // AI Usage & Spend Safety state
  const [aiUsageStats, setAiUsageStats] = useState<{
    todayTotal: number;
    userLimit: number;
    orgLimit: number;
    estimatedCostToday: number;
    todayByUser: { userId: string; userEmail: string; count: number }[];
    recentQueries: {
      id: string;
      userEmail: string;
      model: string;
      promptLength: number;
      createdAt: string;
    }[];
  } | null>(null);
  const [aiUsageLoading, setAiUsageLoading] = useState(false);

  // Permissions state
  const [permissions, setPermissions] = useState<RolePermissionsMatrix>(DEFAULT_ROLE_PERMISSIONS);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [savePermissionsLoading, setSavePermissionsLoading] = useState(false);
  const [permissionsDirty, setPermissionsDirty] = useState(false);

  // Live module counts for accurate role denominators
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>(DEFAULT_STATION_MODULE_COUNTS);
  const [totalModulesCount, setTotalModulesCount] = useState<number>(66);

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "manager" | "staff">("all");
  const [logSearchQuery, setLogSearchQuery] = useState("");
  const [logActionFilter, setLogActionFilter] = useState("all");
  const [copiedLink, setCopiedLink] = useState(false);

  // Invite link management states
  const [isCreatingInvite, setIsCreatingInvite] = useState(false);
  const [inviteRole, setInviteRole] = useState<"staff" | "manager" | "admin">("staff");
  const [inviteRecipientName, setInviteRecipientName] = useState("");
  const [inviteRecipientEmail, setInviteRecipientEmail] = useState("");
  const [inviteExpiresInHours, setInviteExpiresInHours] = useState<number>(168);
  const [createInviteLoading, setCreateInviteLoading] = useState(false);
  const [generatedInviteResult, setGeneratedInviteResult] = useState<{
    token: string;
    inviteUrl: string;
    assignedRole: string;
    recipientName?: string;
  } | null>(null);
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null);
  const [inviteSearchQuery, setInviteSearchQuery] = useState("");
  const [inviteStatusFilter, setInviteStatusFilter] = useState<"all" | "active" | "used" | "expired" | "revoked">("all");

  // Modals & User state
  const [selectedUserForDetail, setSelectedUserForDetail] = useState<UserRecord | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserRecord | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"staff" | "manager" | "admin">("staff");
  const [createLoading, setCreateLoading] = useState(false);
  const [pendingRoleSelection, setPendingRoleSelection] = useState<Record<string, string>>({});

  // Password Reset Modal State
  const [userForPasswordReset, setUserForPasswordReset] = useState<UserRecord | null>(null);
  const [resetModalMode, setResetModalMode] = useState<"link" | "email" | "temp">("link");
  const [resetLinkGenerated, setResetLinkGenerated] = useState<string | null>(null);
  const [resetLinkCopied, setResetLinkCopied] = useState(false);
  const [tempPasswordInput, setTempPasswordInput] = useState("");
  const [tempPasswordCopied, setTempPasswordCopied] = useState(false);
  const [resetActionLoading, setResetActionLoading] = useState(false);
  const [resetActionMsg, setResetActionMsg] = useState<{ type: "success" | "error" | "warning"; text: string } | null>(null);

  const isActorAdmin = actorRole === "admin";
  const isActorManager = actorRole === "manager";

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load user management data");
      }
      setUsers(data.users || []);
      if (typeof data.registrationEnabled === "boolean") {
        setRegistrationEnabled(data.registrationEnabled);
      }
      if (data.actorRole) {
        setActorRole(data.actorRole);
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "Failed to load users");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchPermissions = useCallback(async () => {
    setPermissionsLoading(true);
    try {
      const res = await fetch("/api/admin/permissions");
      const data = await res.json();
      if (res.ok && data.permissions) {
        setPermissions(data.permissions);
        setPermissionsDirty(false);
        if (data.actorRole) {
          setActorRole(data.actorRole);
        }
      }
    } catch (err) {
      console.error("Failed to load permissions:", err);
    } finally {
      setPermissionsLoading(false);
    }
  }, []);

  const fetchAuditLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const res = await fetch("/api/admin/logs");
      const data = await res.json();
      if (data.logs) {
        setAuditLogs(data.logs);
      }
    } catch (err) {
      console.error("Failed to load audit logs:", err);
    } finally {
      setLogsLoading(false);
    }
  }, []);

  const fetchInvites = useCallback(async () => {
    setInvitesLoading(true);
    try {
      const res = await fetch("/api/admin/invites");
      const data = await res.json();
      if (res.ok) {
        setInvites(data.invites || []);
        if (data.actorRole) {
          setActorRole(data.actorRole);
        }
      }
    } catch (err) {
      console.error("Failed to load invites:", err);
    } finally {
      setInvitesLoading(false);
    }
  }, []);

  const fetchModules = useCallback(async () => {
    try {
      const res = await fetch("/api/modules");
      if (res.ok) {
        const data = await res.json();
        if (data.groups) {
          const counts: Record<string, number> = {};
          let total = 0;
          data.groups.forEach((g: { id: string; modules?: unknown[] }) => {
            const count = (g.modules || []).length;
            counts[g.id] = count;
            total += count;
          });
          setCategoryCounts(counts);
          setTotalModulesCount(total || 66);
        }
      }
    } catch (err) {
      console.error("Failed to load modules for admin count:", err);
    }
  }, []);

  const fetchCompletionLogs = useCallback(async () => {
    setCompletionLogsLoading(true);
    try {
      const params = new URLSearchParams();
      if (completionUserFilter !== "all") params.set("userId", completionUserFilter);
      if (completionStatusFilter !== "all") params.set("status", completionStatusFilter);
      if (completionCategoryFilter !== "all") params.set("category", completionCategoryFilter);
      if (completionSearchQuery.trim()) params.set("search", completionSearchQuery.trim());
      params.set("limit", "250");

      const res = await fetch(`/api/admin/completion-logs?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setCompletionLogs(data.logs || []);
        if (data.stats) {
          setCompletionStats(data.stats);
        }
      }
    } catch (err) {
      console.error("Failed to load module completion logs:", err);
    } finally {
      setCompletionLogsLoading(false);
    }
  }, [completionUserFilter, completionStatusFilter, completionCategoryFilter, completionSearchQuery]);

  const fetchAiUsage = useCallback(async () => {
    setAiUsageLoading(true);
    try {
      const res = await fetch("/api/admin/ai-usage");
      const data = await res.json();
      if (res.ok) {
        setAiUsageStats(data);
      }
    } catch (err) {
      console.error("Failed to load AI usage stats:", err);
    } finally {
      setAiUsageLoading(false);
    }
  }, []);

  const handleExportCompletionLogs = (format: "csv" | "json" = "csv") => {
    if (format === "json") {
      const dataStr =
        "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(completionLogs, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute(
        "download",
        `redpoint_module_completions_${new Date().toISOString().slice(0, 10)}.json`
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      return;
    }

    const headers = [
      "Completed At (ISO)",
      "Staff Name",
      "Staff Email",
      "Role",
      "Module Title",
      "Module Slug",
      "Category",
      "Status",
      "Score",
      "Total",
      "Percentage",
      "Attempt Number",
      "Time Spent (Seconds)",
      "Time Spent (Formatted)",
      "Est Read Time",
    ];

    const rows = completionLogs.map((log) => {
      const pct = log.quizTotal > 0 ? Math.round((log.quizScore / log.quizTotal) * 100) : 100;
      const hasTime = log.timeSpentSeconds != null && log.timeSpentSeconds > 0;
      const mins = hasTime ? Math.floor(log.timeSpentSeconds! / 60) : 0;
      const secs = hasTime ? log.timeSpentSeconds! % 60 : 0;
      const formattedTime = hasTime ? `${mins}m ${secs}s` : "Unrecorded (Legacy)";
      const rawSecs = hasTime ? log.timeSpentSeconds : "";
      return [
        `"${log.completedAt}"`,
        `"${(log.userName || "").replace(/"/g, '""')}"`,
        `"${(log.userEmail || "").replace(/"/g, '""')}"`,
        `"${log.userRole}"`,
        `"${(log.moduleTitle || "").replace(/"/g, '""')}"`,
        `"${log.moduleSlug}"`,
        `"${(log.category || "").replace(/"/g, '""')}"`,
        `"${log.quizPassed ? "PASSED" : "FAILED"}"`,
        log.quizScore,
        log.quizTotal,
        `"${pct}%"`,
        log.quizAttemptNumber,
        rawSecs,
        `"${formattedTime}"`,
        `"${log.readTime}"`,
      ].join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," + encodeURIComponent([headers.join(","), ...rows].join("\n"));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", csvContent);
    downloadAnchor.setAttribute(
      "download",
      `redpoint_module_completions_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleRefreshAll = () => {
    fetchUsers();
    fetchPermissions();
    fetchAuditLogs();
    fetchInvites();
    fetchModules();
    fetchCompletionLogs();
    fetchAiUsage();
  };

  const handleCopyInviteLink = () => {
    try {
      const inviteUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}/login`
          : "https://redpoint.bowieslab.xyz/login";
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(inviteUrl);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = inviteUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
    }
  };

  const handleCopyIndividualInvite = (token: string, inviteUrlParam?: string) => {
    try {
      const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://redpoint.bowieslab.xyz";
      const fullUrl = inviteUrlParam || `${baseUrl}/login?invite=${token}`;
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(fullUrl);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = fullUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopiedInviteId(token);
      setTimeout(() => setCopiedInviteId(null), 2500);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
    }
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isActorManager && (inviteRole === "admin" || inviteRole === "manager")) {
      setErrorMsg("Privilege Escalation Prohibited: Managers can only generate Staff invite links.");
      setTimeout(() => setErrorMsg(null), 3500);
      return;
    }

    setCreateInviteLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedRole: inviteRole,
          recipientName: inviteRecipientName.trim() || undefined,
          recipientEmail: inviteRecipientEmail.trim() || undefined,
          expiresInHours: inviteExpiresInHours > 0 ? inviteExpiresInHours : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate invite link");

      setGeneratedInviteResult({
        token: data.invite.token,
        inviteUrl: data.inviteUrl,
        assignedRole: data.invite.assignedRole,
        recipientName: data.invite.recipientName,
      });
      setSuccessMsg(`Generated auto-approved invite link for ${inviteRole.toUpperCase()} role.`);
      setTimeout(() => setSuccessMsg(null), 4000);
      fetchInvites();
      fetchAuditLogs();
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
    } finally {
      setCreateInviteLoading(false);
    }
  };

  const handleRevokeInvite = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/invites?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSuccessMsg("Invite link revoked.");
        setTimeout(() => setSuccessMsg(null), 3000);
        fetchInvites();
        fetchAuditLogs();
      }
    } catch (err) {
      console.error("Failed to revoke invite:", err);
    }
  };

  const handleDeleteInvite = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/invites?id=${encodeURIComponent(id)}&permanent=true`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSuccessMsg("Invite link permanently deleted.");
        setTimeout(() => setSuccessMsg(null), 3000);
        fetchInvites();
        fetchAuditLogs();
      }
    } catch (err) {
      console.error("Failed to delete invite:", err);
    }
  };

  const handleToggleRegistration = async () => {
    if (!isActorAdmin) {
      setErrorMsg("Access Denied: Only Administrators can toggle public staff registration.");
      setTimeout(() => setErrorMsg(null), 3000);
      return;
    }

    const nextState = !registrationEnabled;
    setToggleRegLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggleRegistration", enabled: nextState }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update registration switch");
      setRegistrationEnabled(data.registrationEnabled);
      setSuccessMsg(
        data.message ||
          (nextState ? "Public registration enabled." : "Public registration restricted to invite-only.")
      );
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchAuditLogs();
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
    } finally {
      setToggleRegLoading(false);
    }
  };

  useEffect(() => {
    if (!sessionLoading) {
      if (session?.user) {
        fetchUsers();
        fetchPermissions();
        fetchAuditLogs();
        fetchInvites();
        fetchModules();
        fetchCompletionLogs();
        fetchAiUsage();
      } else {
        setIsLoading(false);
      }
    }
  }, [session, sessionLoading, fetchUsers, fetchPermissions, fetchAuditLogs, fetchInvites, fetchModules, fetchCompletionLogs, fetchAiUsage]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsCreatingUser(false);
        setSelectedUserForDetail(null);
        setUserToDelete(null);
        setIsCreatingInvite(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleApprove = async (userId: string) => {
    const chosenRole = pendingRoleSelection[userId] || "staff";
    if (isActorManager && (chosenRole === "admin" || chosenRole === "manager")) {
      setErrorMsg("Privilege Escalation Prohibited: Managers can only approve users with Staff role.");
      setTimeout(() => setErrorMsg(null), 3500);
      return;
    }

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve", userId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to approve user");

      if (chosenRole !== "staff") {
        await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "updateRole", userId, role: chosenRole }),
        });
      }

      setSuccessMsg(`User approved as ${chosenRole.toUpperCase()}.`);
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchUsers();
      fetchAuditLogs();
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
    }
  };

  const handleDeny = async (userId: string) => {
    if (!confirm("Deny this registration request?")) return;
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "deny", userId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to deny user");
      setSuccessMsg("Registration request denied.");
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchUsers();
      fetchAuditLogs();
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
    }
  };

  const handleRoleChange = async (userId: string, role: string) => {
    const targetUser = users.find((u) => u.id === userId);
    if (isActorManager && targetUser?.role === "admin") {
      setErrorMsg("Forbidden: Managers cannot modify Administrator accounts.");
      setTimeout(() => setErrorMsg(null), 3500);
      return;
    }
    if (isActorManager && targetUser?.role === "manager" && userId !== session?.user?.id) {
      setErrorMsg("Forbidden: Managers cannot modify peer Manager accounts.");
      setTimeout(() => setErrorMsg(null), 3500);
      return;
    }
    if (isActorManager && (role === "admin" || role === "manager")) {
      setErrorMsg("Privilege Escalation Prohibited: Managers cannot grant Manager or Administrator roles.");
      setTimeout(() => setErrorMsg(null), 3500);
      return;
    }

    const previousUsers = [...users];
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: role as any } : u)));
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "updateRole", userId, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUsers(previousUsers);
        throw new Error(data.error || "Failed to update role");
      }
      setSuccessMsg(`Role changed to ${role.toUpperCase()}.`);
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchAuditLogs();
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
    }
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    if (isActorManager && userToDelete.role === "admin") {
      setErrorMsg("Forbidden: Managers cannot delete Administrator accounts.");
      setUserToDelete(null);
      return;
    }
    if (isActorManager && userToDelete.role === "manager") {
      setErrorMsg("Forbidden: Managers cannot delete Manager accounts.");
      setUserToDelete(null);
      return;
    }

    setDeleteLoading(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", userId: userToDelete.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete user");
      setSuccessMsg(`Account for ${userToDelete.name} deleted.`);
      setTimeout(() => setSuccessMsg(null), 3000);
      setUserToDelete(null);
      fetchUsers();
      fetchAuditLogs();
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const openPasswordResetModal = (targetUser: UserRecord) => {
    setUserForPasswordReset(targetUser);
    setResetModalMode("link");
    setResetLinkGenerated(null);
    setResetLinkCopied(false);
    setTempPasswordInput("Climb@Redpoint" + Math.floor(100 + Math.random() * 900) + "!");
    setTempPasswordCopied(false);
    setResetActionMsg(null);
  };

  const handleAdminGenerateResetLink = async () => {
    if (!userForPasswordReset) return;
    setResetActionLoading(true);
    setResetActionMsg(null);
    try {
      const res = await fetch("/api/admin/users/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_link",
          userId: userForPasswordReset.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate link");
      setResetLinkGenerated(data.resetUrl);
      setResetActionMsg({ type: "success", text: "Instant 1-hour reset link generated!" });
    } catch (e) {
      setResetActionMsg({ type: "error", text: (e as Error).message });
    } finally {
      setResetActionLoading(false);
    }
  };

  const handleAdminSendResetEmail = async () => {
    if (!userForPasswordReset) return;
    setResetActionLoading(true);
    setResetActionMsg(null);
    try {
      const res = await fetch("/api/admin/users/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_email",
          userId: userForPasswordReset.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to dispatch email");
      if (data.emailDelivered === false || data.method === "failed") {
        setResetActionMsg({
          type: "warning",
          text: data.message || "Email dispatch failed. A fallback reset link has been generated below.",
        });
      } else {
        setResetActionMsg({ type: "success", text: data.message || "Reset email dispatched." });
      }
      if (data.resetUrl) {
        setResetLinkGenerated(data.resetUrl);
      }
    } catch (e) {
      setResetActionMsg({ type: "error", text: (e as Error).message });
    } finally {
      setResetActionLoading(false);
    }
  };

  const handleAdminSetTempPassword = async () => {
    if (!userForPasswordReset || !tempPasswordInput) return;
    setResetActionLoading(true);
    setResetActionMsg(null);
    try {
      const res = await fetch("/api/admin/users/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_password",
          userId: userForPasswordReset.id,
          tempPassword: tempPasswordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update password");
      setResetActionMsg({
        type: "success",
        text: "Temporary password updated and all existing sessions revoked!",
      });
      fetchAuditLogs();
    } catch (e) {
      setResetActionMsg({ type: "error", text: (e as Error).message });
    } finally {
      setResetActionLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newEmail || !newPassword) return;

    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword) || !/[^a-zA-Z0-9]/.test(newPassword)) {
      setErrorMsg("Password must be at least 8 characters and contain at least one letter, one number, and one special character (!@#$% etc).");
      setTimeout(() => setErrorMsg(null), 4000);
      return;
    }

    if (isActorManager && (newRole === "admin" || newRole === "manager")) {
      setErrorMsg("Privilege Escalation Prohibited: Managers can only provision Staff accounts.");
      setTimeout(() => setErrorMsg(null), 3500);
      return;
    }

    setCreateLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          name: newName,
          email: newEmail,
          password: newPassword,
          role: newRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create user");
      setSuccessMsg(`Account created for ${newName} (${newRole.toUpperCase()}).`);
      setTimeout(() => setSuccessMsg(null), 3000);
      setIsCreatingUser(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      fetchUsers();
      fetchAuditLogs();
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
    } finally {
      setCreateLoading(false);
    }
  };

  // Permissions Handlers
  const handleToggleStationForRole = (role: "manager" | "staff", stationId: string) => {
    if (!isActorAdmin) {
      setErrorMsg("Only Administrators can modify role station permissions.");
      setTimeout(() => setErrorMsg(null), 3000);
      return;
    }
    setPermissions((prev) => {
      const currentList = prev[role] || [];
      const hasStation = currentList.includes(stationId);
      const updatedList = hasStation
        ? currentList.filter((s) => s !== stationId)
        : [...currentList, stationId];
      setPermissionsDirty(true);
      return {
        ...prev,
        [role]: updatedList,
      };
    });
  };

  const handleApplyPreset = (preset: "standard" | "all" | "minimal" | "reset") => {
    if (!isActorAdmin) {
      setErrorMsg("Only Administrators can modify role station permissions.");
      setTimeout(() => setErrorMsg(null), 3000);
      return;
    }
    setPermissionsDirty(true);
    if (preset === "standard") {
      setPermissions((prev) => ({
        ...prev,
        staff: ["front-desk", "customers", "contracts", "tickets", "onboarding"],
      }));
      setSuccessMsg("Applied Standard Desk preset (5 stations). Click Save to apply.");
    } else if (preset === "all") {
      setPermissions((prev) => ({
        ...prev,
        staff: [...ALL_STATION_IDS],
        manager: [...ALL_STATION_IDS],
      }));
      setSuccessMsg("Applied All Access preset. Click Save to apply.");
    } else if (preset === "minimal") {
      setPermissions((prev) => ({
        ...prev,
        staff: ["onboarding", "front-desk"],
      }));
      setSuccessMsg("Applied Minimal Onboarding preset (2 stations). Click Save to apply.");
    } else if (preset === "reset") {
      setPermissions(DEFAULT_ROLE_PERMISSIONS);
      setSuccessMsg("Reset matrix to factory defaults. Click Save to apply.");
    }
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleSavePermissions = async () => {
    if (!isActorAdmin) {
      setErrorMsg("Access Denied: Only Administrators can configure role access permissions.");
      setTimeout(() => setErrorMsg(null), 3000);
      return;
    }
    setSavePermissionsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissions }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update role permissions");
      }
      setPermissionsDirty(false);
      setSuccessMsg("Role station access matrix successfully saved.");
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchAuditLogs();
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
    } finally {
      setSavePermissionsLoading(false);
    }
  };

  const handleExportAuditLogs = () => {
    const dataStr =
      "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(auditLogs, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute(
      "download",
      `redpoint_audit_logs_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // User roster memoized views
  const pendingUsers = useMemo(() => users.filter((u) => u.status === "pending"), [users]);
  const approvedUsers = useMemo(() => users.filter((u) => u.status !== "pending"), [users]);

  const adminCount = useMemo(() => approvedUsers.filter((u) => u.role === "admin").length, [approvedUsers]);
  const managerCount = useMemo(() => approvedUsers.filter((u) => u.role === "manager").length, [approvedUsers]);
  const staffCount = useMemo(() => approvedUsers.filter((u) => u.role === "staff").length, [approvedUsers]);

  const filteredApproved = useMemo(() => {
    return approvedUsers.filter((u) => {
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.levelName.toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  }, [approvedUsers, roleFilter, searchQuery]);

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchesAction = logActionFilter === "all" || log.action === logActionFilter;
      const q = logSearchQuery.toLowerCase().trim();
      const matchesText =
        !q ||
        log.actorName.toLowerCase().includes(q) ||
        log.actorEmail.toLowerCase().includes(q) ||
        (log.targetName && log.targetName.toLowerCase().includes(q)) ||
        (log.targetEmail && log.targetEmail.toLowerCase().includes(q)) ||
        (log.details && log.details.toLowerCase().includes(q)) ||
        log.action.toLowerCase().includes(q);
      return matchesAction && matchesText;
    });
  }, [auditLogs, logActionFilter, logSearchQuery]);

  // Invites memoized views
  const activeInvites = useMemo(() => {
    const now = new Date();
    return invites.filter((inv) => {
      if (inv.revoked) return false;
      if (inv.isUsed >= inv.maxUses) return false;
      if (inv.expiresAt && new Date(inv.expiresAt) < now) return false;
      return true;
    });
  }, [invites]);

  const filteredInvites = useMemo(() => {
    const now = new Date();
    return invites.filter((inv) => {
      const isExpired = inv.expiresAt && new Date(inv.expiresAt) < now;
      const isUsed = inv.isUsed >= inv.maxUses;
      const isRevoked = Boolean(inv.revoked);
      const isActive = !isRevoked && !isUsed && !isExpired;

      if (inviteStatusFilter === "active" && !isActive) return false;
      if (inviteStatusFilter === "used" && !isUsed) return false;
      if (inviteStatusFilter === "expired" && (!isExpired || isUsed || isRevoked)) return false;
      if (inviteStatusFilter === "revoked" && !isRevoked) return false;

      if (!inviteSearchQuery.trim()) return true;
      const q = inviteSearchQuery.toLowerCase();
      return (
        inv.token.toLowerCase().includes(q) ||
        (inv.recipientName && inv.recipientName.toLowerCase().includes(q)) ||
        (inv.recipientEmail && inv.recipientEmail.toLowerCase().includes(q)) ||
        inv.createdByName.toLowerCase().includes(q) ||
        (inv.usedByName && inv.usedByName.toLowerCase().includes(q)) ||
        (inv.usedByEmail && inv.usedByEmail.toLowerCase().includes(q)) ||
        inv.assignedRole.toLowerCase().includes(q)
      );
    });
  }, [invites, inviteStatusFilter, inviteSearchQuery]);

  const renderRankBadge = (levelName: string) => {
    switch (levelName) {
      case "Redpoint Master":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-800 text-zinc-100 border border-zinc-700">
            <span>Master (30+)</span>
          </span>
        );
      case "Shift Supervisor":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-850 text-zinc-300 border border-zinc-700">
            <span>Supervisor (18+)</span>
          </span>
        );
      case "Lead Specialist":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-850 text-zinc-300 border border-zinc-750">
            <span>Lead Specialist (10+)</span>
          </span>
        );
      case "Front Desk Regular":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-900 text-zinc-400 border border-zinc-800">
            <span>Regular (4+)</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-900 text-zinc-500 border border-zinc-850">
            <span>Trainee (&lt;4)</span>
          </span>
        );
    }
  };

  const renderActionBadge = (action: string) => {
    switch (action) {
      case "approve_user":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-950/50 border border-emerald-800/60 text-emerald-400">
            Approved User
          </span>
        );
      case "deny_user":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-red-950/50 border border-red-800/60 text-red-400">
            Denied User
          </span>
        );
      case "update_role":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-800 border border-zinc-700 text-zinc-200">
            Role Updated
          </span>
        );
      case "update_role_permissions":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-blue-950/50 border border-blue-800/60 text-blue-300">
            Permissions Matrix
          </span>
        );
      case "create_user":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-800 border border-zinc-700 text-zinc-200">
            User Created
          </span>
        );
      case "delete_user":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-red-950/50 border border-red-800/60 text-red-400">
            User Deleted
          </span>
        );
      case "toggle_registration":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-800 border border-zinc-700 text-zinc-300">
            Registration Toggle
          </span>
        );
      case "create_invite_token":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-amber-950/50 border border-amber-800/60 text-amber-300">
            Generated Invite
          </span>
        );
      case "use_invite_token":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-950/50 border border-emerald-800/60 text-emerald-300">
            Redeemed Invite
          </span>
        );
      case "revoke_invite_token":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-red-950/50 border border-red-800/60 text-red-400">
            Revoked Invite
          </span>
        );
      case "delete_invite_token":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-red-950/50 border border-red-800/60 text-red-400">
            Deleted Invite
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-900 border border-zinc-800 text-zinc-400">
            {action}
          </span>
        );
    }
  };

  if (sessionLoading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center space-y-3 text-zinc-400">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-500" />
        <span className="text-xs font-medium">Loading Management Console...</span>
      </div>
    );
  }

  // Not signed in or unauthorized
  if (!session?.user || errorMsg?.includes("Forbidden") || errorMsg?.includes("permissions required")) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div className="max-w-sm space-y-1">
          <h1 className="text-base font-semibold text-zinc-100">Management Access Restricted</h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            The Gym Operations Dashboard requires an authorized Administrator or Manager account.
          </p>
        </div>
        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={() => openLoginModal("signin")}
            className="px-4 py-2 bg-zinc-100 hover:bg-white text-zinc-950 font-semibold rounded-lg text-xs transition cursor-pointer"
          >
            Sign In with Authorized Account
          </button>
          <Link
            href="/"
            className="px-4 py-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 rounded-lg text-xs transition font-medium"
          >
            Return to SOPs
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Link
              href="/"
              className="inline-flex items-center gap-1 hover:text-zinc-200 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to SOPs</span>
            </Link>
            <span className="text-zinc-600">/</span>
            <span className="text-zinc-200 font-medium">Operations Dashboard</span>
          </div>
          <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">
            Gym Administration & Staff Operations
          </h1>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-zinc-900 border border-zinc-800 text-zinc-300">
            <span className="text-zinc-500">Role:</span>
            <strong className="uppercase font-semibold text-zinc-200">{actorRole}</strong>
          </span>

          <button
            onClick={handleRefreshAll}
            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs transition cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                isLoading || logsLoading || permissionsLoading || invitesLoading ? "animate-spin text-zinc-200" : ""
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCreatingInvite(true);
              setGeneratedInviteResult(null);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg transition cursor-pointer shadow-sm shadow-red-950/40"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Generate Invite</span>
          </button>

          <button
            onClick={() => setIsCreatingUser(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold rounded-lg transition cursor-pointer shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Staff</span>
          </button>
        </div>
      </div>

      {/* Alerts */}
      {errorMsg && (
        <div className="p-3 bg-red-950/40 border border-red-900/60 rounded-xl flex items-start justify-between gap-3 text-red-300 text-xs animate-in fade-in">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-red-400 hover:text-zinc-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-emerald-950/40 border border-emerald-900/60 rounded-xl flex items-start justify-between gap-3 text-emerald-300 text-xs animate-in fade-in">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-zinc-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* System Quick Controls Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Registration Toggle */}
        <div className="p-3.5 bg-zinc-900/40 border border-zinc-800 rounded-xl flex items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-200">Public Registration</span>
              <span
                className={`text-[10px] font-medium px-2 py-0.2 rounded border ${
                  registrationEnabled
                    ? "bg-emerald-950/50 border-emerald-800/60 text-emerald-400"
                    : "bg-zinc-850 border-zinc-700 text-zinc-400"
                }`}
              >
                {registrationEnabled ? "Open" : "Invite Only"}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 truncate">
              {registrationEnabled
                ? "Self-registration queues for manager review."
                : "Only auto-approved invite links can register."}
            </p>
          </div>

          <button
            onClick={handleToggleRegistration}
            disabled={toggleRegLoading || !isActorAdmin}
            title={!isActorAdmin ? "Administrator clearance required" : ""}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 shrink-0 border ${
              !isActorAdmin
                ? "bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed"
                : registrationEnabled
                ? "bg-zinc-900 hover:bg-zinc-850 border-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
                : "bg-zinc-100 hover:bg-white text-zinc-950 font-semibold cursor-pointer"
            }`}
          >
            {toggleRegLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : registrationEnabled ? (
              <Lock className="w-3.5 h-3.5 text-zinc-400" />
            ) : (
              <Unlock className="w-3.5 h-3.5" />
            )}
            <span>{registrationEnabled ? "Disable" : "Enable"}</span>
          </button>
        </div>

        {/* One-Time Auto-Approved Invites Quick Box */}
        <div className="p-3.5 bg-zinc-900/40 border border-zinc-800 rounded-xl flex items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-200">One-Time Invites</span>
              <span className="text-[10px] font-medium px-2 py-0.2 rounded border bg-red-950/40 border-red-800/50 text-red-300">
                {activeInvites.length} Active
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 truncate">
              Single-use links that auto-approve on signup.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab("invites");
              setIsCreatingInvite(true);
              setGeneratedInviteResult(null);
            }}
            className="px-2.5 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-medium rounded-lg transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-sm"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Generate</span>
          </button>
        </div>

        {/* Copy Standard Onboarding Link */}
        <div className="p-3.5 bg-zinc-900/40 border border-zinc-800 rounded-xl flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-medium text-zinc-200">Public Portal Link</div>
            <div className="text-[11px] text-zinc-500 font-mono truncate">/login</div>
          </div>
          <button
            onClick={handleCopyInviteLink}
            className="px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-medium rounded-lg transition flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-zinc-400" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div
          onClick={() => setActiveTab("users")}
          className={`p-4 rounded-xl border transition cursor-pointer ${
            activeTab === "users"
              ? "bg-zinc-900 border-zinc-700"
              : "bg-zinc-900/30 border-zinc-850 hover:border-zinc-800 hover:bg-zinc-900/50"
          }`}
        >
          <div className="text-[11px] font-medium text-zinc-400">Active Roster</div>
          <div className="text-2xl font-semibold text-zinc-100 mt-1">{approvedUsers.length}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            {adminCount} Admins • {managerCount} Managers • {staffCount} Staff
          </div>
        </div>

        <div
          onClick={() => setActiveTab("pending")}
          className={`p-4 rounded-xl border transition cursor-pointer ${
            activeTab === "pending"
              ? "bg-zinc-900 border-zinc-700"
              : pendingUsers.length > 0
              ? "bg-zinc-900/50 border-amber-900/50 hover:border-amber-700/60"
              : "bg-zinc-900/30 border-zinc-850 hover:border-zinc-800 hover:bg-zinc-900/50"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-400">Pending Approvals</span>
            {pendingUsers.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-400" />
            )}
          </div>
          <div className={`text-2xl font-semibold mt-1 ${pendingUsers.length > 0 ? "text-amber-300" : "text-zinc-100"}`}>
            {pendingUsers.length}
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            {pendingUsers.length === 0 ? "All signups reviewed" : "Awaiting clearance"}
          </div>
        </div>

        <div
          onClick={() => {
            setActiveTab("completions");
            fetchCompletionLogs();
          }}
          className={`p-4 rounded-xl border transition cursor-pointer ${
            activeTab === "completions"
              ? "bg-zinc-900 border-zinc-700"
              : "bg-zinc-900/30 border-zinc-850 hover:border-zinc-800 hover:bg-zinc-900/50"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-400">Module Completions</span>
            {completionStats && completionStats.totalCompletions > 0 && (
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
            )}
          </div>
          <div className="text-2xl font-semibold text-zinc-100 mt-1">
            {completionStats?.totalCompletions ?? completionLogs.length}
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            {completionStats ? `${completionStats.firstAttemptPassRate}% 1st-try pass` : "SOP Knowledge Checks"}
          </div>
        </div>

        <div
          onClick={() => {
            setActiveTab("invites");
            fetchInvites();
          }}
          className={`p-4 rounded-xl border transition cursor-pointer ${
            activeTab === "invites"
              ? "bg-zinc-900 border-zinc-700"
              : "bg-zinc-900/30 border-zinc-850 hover:border-zinc-800 hover:bg-zinc-900/50"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-400">One-Time Invites</span>
            {activeInvites.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
            )}
          </div>
          <div className="text-2xl font-semibold text-zinc-100 mt-1">
            {activeInvites.length}
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            {invites.length} total generated
          </div>
        </div>

        <div
          onClick={() => {
            setActiveTab("logs");
            fetchAuditLogs();
          }}
          className={`p-4 rounded-xl border transition cursor-pointer ${
            activeTab === "logs"
              ? "bg-zinc-900 border-zinc-700"
              : "bg-zinc-900/30 border-zinc-850 hover:border-zinc-800 hover:bg-zinc-900/50"
          }`}
        >
          <div className="text-[11px] font-medium text-zinc-400">Security Audit Logs</div>
          <div className="text-2xl font-semibold text-zinc-100 mt-1">{auditLogs.length}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Logged operations</div>
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5 flex-wrap gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "users"
                ? "bg-zinc-800 text-zinc-100 font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <span>Staff Roster</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] bg-zinc-900 text-zinc-400">
              {approvedUsers.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("pending")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "pending"
                ? "bg-zinc-800 text-zinc-100 font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <span>Pending Approvals</span>
            {pendingUsers.length > 0 ? (
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-500/20 text-amber-300 font-medium">
                {pendingUsers.length}
              </span>
            ) : (
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-zinc-900 text-zinc-500">0</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("completions");
              fetchCompletionLogs();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "completions"
                ? "bg-zinc-800 text-zinc-100 font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <span>Module & Quiz Logs</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] bg-zinc-900 text-zinc-400">
              {completionStats?.totalCompletions ?? completionLogs.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("roles");
              fetchPermissions();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "roles"
                ? "bg-zinc-800 text-zinc-100 font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <span>Role Permissions</span>
            {permissionsDirty && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("invites");
              fetchInvites();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "invites"
                ? "bg-zinc-800 text-zinc-100 font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <span>One-Time Invites</span>
            {activeInvites.length > 0 ? (
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-500/20 text-emerald-300 font-medium">
                {activeInvites.length}
              </span>
            ) : (
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-zinc-900 text-zinc-500">0</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("logs");
              fetchAuditLogs();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "logs"
                ? "bg-zinc-800 text-zinc-100 font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <span>Audit Trail</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("system");
              fetchAiUsage();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "system"
                ? "bg-zinc-800 text-zinc-100 font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>AI & System</span>
          </button>
        </div>

        {activeTab === "logs" && (
          <button
            onClick={handleExportAuditLogs}
            className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 text-xs font-medium rounded-md transition flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-zinc-400" />
            <span>Export JSON</span>
          </button>
        )}

        {activeTab === "completions" && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExportCompletionLogs("csv")}
              className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 text-xs font-medium rounded-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-zinc-400" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => handleExportCompletionLogs("json")}
              className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 text-xs font-medium rounded-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-zinc-400" />
              <span>Export JSON</span>
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: Staff Directory */}
      {activeTab === "users" && (
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl overflow-hidden">
          {/* Table Toolbar */}
          <div className="p-3.5 border-b border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-lg p-0.5 text-xs">
              <button
                onClick={() => setRoleFilter("all")}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer font-medium ${
                  roleFilter === "all" ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setRoleFilter("admin")}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer font-medium ${
                  roleFilter === "admin" ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Admin
              </button>
              <button
                onClick={() => setRoleFilter("manager")}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer font-medium ${
                  roleFilter === "manager" ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Manager
              </button>
              <button
                onClick={() => setRoleFilter("staff")}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer font-medium ${
                  roleFilter === "staff" ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Staff
              </button>
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter roster..."
                className="w-full pl-8 pr-8 py-1.5 bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-lg focus:outline-none focus:border-zinc-600 transition placeholder:text-zinc-600"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/60 text-zinc-400 text-[11px] uppercase tracking-wider font-medium">
                  <th className="py-3 pl-4">Staff Member</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 min-w-[150px]">SOP Progress</th>
                  <th className="py-3 px-3">Quizzes</th>
                  <th className="py-3 px-3">Rank Level</th>
                  <th className="py-3 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850">
                {filteredApproved.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-zinc-500">
                      No team members match the search filters.
                    </td>
                  </tr>
                ) : (
                  filteredApproved.map((u) => {
                    const targetCount = getRoleTargetCount(u.role, permissions, categoryCounts, totalModulesCount);
                    const percent = Math.min(100, Math.round((u.completedCount / targetCount) * 100));
                    const isSelf = u.id === session?.user?.id;
                    const isLockedByHierarchy =
                      isActorManager && (u.role === "admin" || (u.role === "manager" && !isSelf));
                    const canDeleteTarget = isActorAdmin ? !isSelf : (u.role === "staff" && !isSelf);

                    return (
                      <tr key={u.id} className="hover:bg-zinc-900/40 transition">
                        <td className="py-3.5 pl-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[11px] font-bold text-zinc-200 shrink-0 uppercase">
                              {u.name.charAt(0)}
                            </div>
                            <div>
                              <div className="font-medium text-zinc-200 text-xs">
                                {u.name}
                              </div>
                              <div className="text-[11px] text-zinc-500">{u.email}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3">
                          {isLockedByHierarchy ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded">
                              <Lock className="w-3 h-3 text-zinc-500" />
                              <span className="uppercase">{u.role}</span>
                            </span>
                          ) : (
                            <select
                              value={u.role}
                              onChange={(e) => handleRoleChange(u.id, e.target.value)}
                              className="px-2 py-1 bg-zinc-900 border border-zinc-800 rounded-md text-zinc-200 text-xs font-medium focus:outline-none focus:border-zinc-600 cursor-pointer"
                            >
                              <option value="staff">Staff</option>
                              {isActorAdmin && <option value="manager">Manager</option>}
                              {isActorAdmin && <option value="admin">Admin</option>}
                            </select>
                          )}
                        </td>

                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                              u.status === "approved"
                                ? "bg-emerald-950/40 border-emerald-900/60 text-emerald-400"
                                : u.status === "pending"
                                ? "bg-amber-950/40 border-amber-900/60 text-amber-400"
                                : "bg-red-950/40 border-red-900/60 text-red-400"
                            }`}
                          >
                            {u.status.toUpperCase()}
                          </span>
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="space-y-1 w-36">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-zinc-300 font-medium">{u.completedCount} / {targetCount}</span>
                              <span className="text-zinc-500">{percent}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-zinc-300 rounded-full"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-zinc-300 text-xs">
                          {u.quizzesPassedCount} passed
                        </td>

                        <td className="py-3.5 px-3">
                          {renderRankBadge(u.levelName)}
                        </td>

                        <td className="py-3.5 pr-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setSelectedUserForDetail(u)}
                              className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 rounded-md text-xs transition cursor-pointer font-medium"
                            >
                              Inspect
                            </button>
                            {!(isActorManager && u.role === "admin") ? (
                              <button
                                onClick={() => openPasswordResetModal(u)}
                                className="p-1.5 text-zinc-400 hover:text-amber-400 hover:bg-zinc-800 rounded-md transition cursor-pointer"
                                title="Reset user password"
                              >
                                <Key className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                disabled
                                className="p-1.5 text-zinc-700 cursor-not-allowed opacity-30"
                                title="Managers cannot reset Administrator accounts"
                              >
                                <Key className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDeleteTarget ? (
                              <button
                                onClick={() => setUserToDelete(u)}
                                className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded-md transition cursor-pointer"
                                title="Delete account"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                disabled
                                className="p-1.5 text-zinc-700 cursor-not-allowed opacity-30"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Pending Registrations Queue */}
      {activeTab === "pending" && (
        <div className="space-y-4">
          {pendingUsers.length === 0 ? (
            <div className="p-12 text-center bg-zinc-900/30 border border-zinc-800 rounded-xl space-y-2">
              <CheckCircle2 className="w-6 h-6 text-zinc-500 mx-auto" />
              <div className="text-xs font-medium text-zinc-300">Pending Queue is Empty</div>
              <p className="text-[11px] text-zinc-500 max-w-xs mx-auto">
                No new staff registration requests pending review.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pendingUsers.map((user) => (
                <div
                  key={user.id}
                  className="p-4 bg-zinc-900/30 border border-zinc-800 rounded-xl space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-200 uppercase">
                        {user.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-medium text-xs text-zinc-200">{user.name}</div>
                        <div className="text-[11px] text-zinc-500">{user.email}</div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-amber-950/40 border border-amber-900/60 text-amber-400">
                      Pending
                    </span>
                  </div>

                  <div className="p-2.5 bg-zinc-950 border border-zinc-850 rounded-lg flex items-center justify-between text-xs">
                    <span className="text-zinc-400 text-[11px]">Role on Approval:</span>
                    <select
                      value={pendingRoleSelection[user.id] || "staff"}
                      onChange={(e) =>
                        setPendingRoleSelection((prev) => ({ ...prev, [user.id]: e.target.value }))
                      }
                      className="px-2 py-1 bg-zinc-900 border border-zinc-800 rounded text-zinc-200 text-xs font-medium focus:outline-none cursor-pointer"
                    >
                      <option value="staff">Staff</option>
                      {isActorAdmin && <option value="manager">Manager</option>}
                      {isActorAdmin && <option value="admin">Admin</option>}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => handleApprove(user.id)}
                      className="flex-1 py-1.5 bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      onClick={() => handleDeny(user.id)}
                      className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-400 hover:text-red-300 text-xs font-medium rounded-lg transition flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>Deny</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Role Permissions Matrix */}
      {activeTab === "roles" && (
        <div className="space-y-4">
          <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Station Access Control Matrix
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Configure operational station visibility per role.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleSavePermissions}
                  disabled={savePermissionsLoading || !isActorAdmin || !permissionsDirty}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                    permissionsDirty && isActorAdmin
                      ? "bg-zinc-100 hover:bg-white text-zinc-950 cursor-pointer shadow-sm"
                      : "bg-zinc-900 border border-zinc-800 text-zinc-600 cursor-not-allowed"
                  }`}
                >
                  {savePermissionsLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>{savePermissionsLoading ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </div>

            {/* Read-Only Notice if Actor is Manager */}
            {!isActorAdmin && (
              <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-400 flex items-start gap-2">
                <Lock className="w-4 h-4 shrink-0 text-zinc-500 mt-0.5" />
                <span>
                  Read-Only Clearance: As a Shift Manager, you can view the active permissions matrix. Modifications require an Administrator.
                </span>
              </div>
            )}

            {/* Presets Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-zinc-950 border border-zinc-850 rounded-lg">
              <span className="text-[11px] font-medium text-zinc-400">Presets:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => handleApplyPreset("standard")}
                  disabled={!isActorAdmin}
                  className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 text-[11px] font-medium transition cursor-pointer disabled:opacity-50"
                >
                  Standard Desk (5)
                </button>
                <button
                  onClick={() => handleApplyPreset("all")}
                  disabled={!isActorAdmin}
                  className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 text-[11px] font-medium transition cursor-pointer disabled:opacity-50"
                >
                  All Access (9)
                </button>
                <button
                  onClick={() => handleApplyPreset("minimal")}
                  disabled={!isActorAdmin}
                  className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 text-[11px] font-medium transition cursor-pointer disabled:opacity-50"
                >
                  Minimal (2)
                </button>
                <button
                  onClick={() => handleApplyPreset("reset")}
                  disabled={!isActorAdmin}
                  className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-[11px] font-medium transition cursor-pointer disabled:opacity-50"
                >
                  Reset Defaults
                </button>
              </div>
            </div>

            {/* Matrix Table */}
            <div className="overflow-x-auto rounded-lg border border-zinc-800">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-900/60 text-zinc-400 text-[11px] uppercase tracking-wider font-medium">
                    <th className="py-2.5 pl-3 min-w-[200px]">Station</th>
                    <th className="py-2.5 px-3 text-center min-w-[120px]">Administrator</th>
                    <th className="py-2.5 px-3 text-center min-w-[120px]">Shift Manager</th>
                    <th className="py-2.5 px-3 text-center min-w-[120px]">Front Desk Staff</th>
                    <th className="py-2.5 pr-3 text-right">Access Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {ALL_STATION_IDS.map((stationId) => {
                    const meta = STATION_META[stationId] || {
                      name: stationId,
                      description: "Operational SOP category",
                    };
                    const IconComponent = STATION_ICON_MAP[stationId] || Folder;
                    const isManagerAllowed = permissions.manager?.includes(stationId) ?? true;
                    const isStaffAllowed = permissions.staff?.includes(stationId) ?? false;

                    return (
                      <tr key={stationId} className="hover:bg-zinc-900/30 transition">
                        <td className="py-3 pl-3">
                          <div className="flex items-center gap-2.5">
                            <IconComponent className="w-4 h-4 text-zinc-400 shrink-0" />
                            <div>
                              <div className="font-medium text-zinc-200 text-xs">{meta.name}</div>
                              <div className="text-[10px] text-zinc-500 font-mono">{stationId}</div>
                            </div>
                          </div>
                        </td>

                        {/* Admin Permanent */}
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 font-medium bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded">
                            <Check className="w-3 h-3 text-zinc-400" />
                            <span>Permanent</span>
                          </span>
                        </td>

                        {/* Manager Toggle */}
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleStationForRole("manager", stationId)}
                            disabled={!isActorAdmin}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border transition ${
                              !isActorAdmin
                                ? "cursor-not-allowed opacity-60 bg-zinc-900 border-zinc-800 text-zinc-500"
                                : isManagerAllowed
                                ? "bg-zinc-800 hover:bg-zinc-750 border-zinc-700 text-zinc-100 cursor-pointer"
                                : "bg-zinc-950 hover:bg-zinc-900 border-zinc-850 text-zinc-500 cursor-pointer"
                            }`}
                          >
                            {isManagerAllowed ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span>Enabled</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3 h-3 text-zinc-500" />
                                <span>Disabled</span>
                              </>
                            )}
                          </button>
                        </td>

                        {/* Staff Toggle */}
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleStationForRole("staff", stationId)}
                            disabled={!isActorAdmin}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border transition ${
                              !isActorAdmin
                                ? "cursor-not-allowed opacity-60 bg-zinc-900 border-zinc-800 text-zinc-500"
                                : isStaffAllowed
                                ? "bg-zinc-800 hover:bg-zinc-750 border-zinc-700 text-zinc-100 cursor-pointer"
                                : "bg-zinc-950 hover:bg-zinc-900 border-zinc-855 text-zinc-500 cursor-pointer"
                            }`}
                          >
                            {isStaffAllowed ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span>Enabled</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3 h-3 text-zinc-500" />
                                <span>Disabled</span>
                              </>
                            )}
                          </button>
                        </td>

                        {/* Scope */}
                        <td className="py-3 pr-3 text-right">
                          <span className="text-[10px] font-medium text-zinc-400">
                            {isStaffAllowed
                              ? "All Staff"
                              : isManagerAllowed
                              ? "Managers Only"
                              : "Admin Only"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: One-Time Auto-Approved Invites */}
      {activeTab === "invites" && (
        <div className="space-y-4">
          {/* Header Action Bar & Summary */}
          <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-zinc-100">One-Time Auto-Approved Invite Links</h2>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-950/60 border border-red-800/60 text-red-300">
                    {activeInvites.length} Active
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Generate secure single-use invite links for new hires. Invited users bypass registration closures and are instantly auto-approved.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={fetchInvites}
                  className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs transition cursor-pointer"
                  title="Refresh Invites"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${invitesLoading ? "animate-spin text-zinc-200" : ""}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingInvite(true);
                    setGeneratedInviteResult(null);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs font-semibold rounded-lg transition cursor-pointer shadow-md shadow-red-950/40"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Generate New Invite Link</span>
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="mt-4 pt-3.5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={inviteSearchQuery}
                  onChange={(e) => setInviteSearchQuery(e.target.value)}
                  placeholder="Search by token, recipient, or creator..."
                  className="pl-8 pr-8 py-1.5 bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-lg focus:outline-none focus:border-zinc-600 transition w-64 sm:w-80"
                />
                {inviteSearchQuery && (
                  <button
                    onClick={() => setInviteSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-lg p-0.5 text-xs">
                {(["all", "active", "used", "expired", "revoked"] as const).map((filterKey) => (
                  <button
                    key={filterKey}
                    onClick={() => setInviteStatusFilter(filterKey)}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer capitalize font-medium ${
                      inviteStatusFilter === filterKey ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {filterKey === "used" ? "Redeemed" : filterKey}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Invites List Table */}
          <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-900/60 text-zinc-400 text-[11px] uppercase tracking-wider font-medium">
                    <th className="py-3 pl-4">Token & Link</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Designated Recipient</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Expiration</th>
                    <th className="py-3 px-3">Created By</th>
                    <th className="py-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {invitesLoading && invites.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-zinc-500">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
                          <span>Loading invite links...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredInvites.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-zinc-500">
                        <div className="max-w-xs mx-auto space-y-2">
                          <Ticket className="w-8 h-8 text-zinc-600 mx-auto" />
                          <p className="font-medium text-zinc-300 text-xs">No invite links found</p>
                          <p className="text-[11px] text-zinc-500">
                            {inviteSearchQuery || inviteStatusFilter !== "all"
                              ? "Try adjusting your search query or status filter."
                              : "Generate a one-time invite link to onboard staff with instant clearance."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredInvites.map((inv) => {
                      const now = new Date();
                      const isExpired = inv.expiresAt && new Date(inv.expiresAt) < now;
                      const isUsed = inv.isUsed >= inv.maxUses;
                      const isRevoked = Boolean(inv.revoked);
                      const isActive = !isRevoked && !isUsed && !isExpired;

                      return (
                        <tr key={inv.id} className="hover:bg-zinc-900/40 transition">
                          {/* Token & Link */}
                          <td className="py-3 pl-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-zinc-200 font-semibold text-[11px] bg-zinc-950 px-2 py-1 rounded border border-zinc-800">
                                {inv.token}
                              </span>
                              {isActive && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyIndividualInvite(inv.token)}
                                  className="p-1 rounded bg-zinc-850 hover:bg-zinc-800 text-zinc-300 hover:text-white transition cursor-pointer border border-zinc-750"
                                  title="Copy Direct Link"
                                >
                                  {copiedInviteId === inv.token ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3 text-zinc-400" />
                                  )}
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Role Assigned */}
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-medium border capitalize ${
                                inv.assignedRole === "admin"
                                  ? "bg-zinc-800 border-zinc-700 text-zinc-100 font-semibold"
                                  : inv.assignedRole === "manager"
                                  ? "bg-zinc-850 border-zinc-750 text-zinc-300"
                                  : "bg-zinc-900 border-zinc-800 text-zinc-400"
                              }`}
                            >
                              {inv.assignedRole}
                            </span>
                          </td>

                          {/* Recipient */}
                          <td className="py-3 px-3">
                            {inv.recipientName || inv.recipientEmail ? (
                              <div className="space-y-0.5">
                                {inv.recipientName && (
                                  <div className="font-medium text-zinc-200">{inv.recipientName}</div>
                                )}
                                {inv.recipientEmail && (
                                  <div className="text-[11px] text-zinc-400 font-mono">{inv.recipientEmail}</div>
                                )}
                              </div>
                            ) : (
                              <span className="text-zinc-500 italic">Open (Any Recipient)</span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="py-3 px-3">
                            {isActive ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-950/50 border border-emerald-800/60 text-emerald-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                <span>Active</span>
                              </span>
                            ) : isUsed ? (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-blue-950/50 border border-blue-800/60 text-blue-300">
                                  <CheckCircle2 className="w-3 h-3 text-blue-400 shrink-0" />
                                  <span>Redeemed</span>
                                </span>
                                {inv.usedByName && (
                                  <div className="text-[10px] text-zinc-400">
                                    {inv.usedByName}
                                  </div>
                                )}
                              </div>
                            ) : isRevoked ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-850 border border-zinc-700 text-zinc-400">
                                <span>Revoked</span>
                              </span>
                            ) : isExpired ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-950/50 border border-amber-800/60 text-amber-400">
                                <span>Expired</span>
                              </span>
                            ) : null}
                          </td>

                          {/* Expiration */}
                          <td className="py-3 px-3 text-zinc-400">
                            {inv.expiresAt ? (
                              <div className="space-y-0.5">
                                <div>{new Date(inv.expiresAt).toLocaleDateString()}</div>
                                <div className="text-[10px] text-zinc-500">{new Date(inv.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                              </div>
                            ) : (
                              <span className="text-zinc-500">Never</span>
                            )}
                          </td>

                          {/* Created By */}
                          <td className="py-3 px-3 text-zinc-400">
                            <div className="space-y-0.5">
                              <div className="text-zinc-200">{inv.createdByName}</div>
                              <div className="text-[10px] text-zinc-500">{new Date(inv.createdAt).toLocaleDateString()}</div>
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3 pr-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {isActive && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyIndividualInvite(inv.token)}
                                    className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-200 hover:text-white rounded text-[11px] font-medium transition cursor-pointer flex items-center gap-1"
                                    title="Copy Invite Link"
                                  >
                                    <Copy className="w-3 h-3 text-zinc-400" />
                                    <span>Copy</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRevokeInvite(inv.id)}
                                    className="px-2 py-1 bg-zinc-900 hover:bg-red-950/50 border border-zinc-800 hover:border-red-800/60 text-zinc-400 hover:text-red-300 rounded text-[11px] font-medium transition cursor-pointer"
                                    title="Revoke Token"
                                  >
                                    Revoke
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteInvite(inv.id)}
                                className="p-1 rounded text-zinc-500 hover:text-red-400 transition cursor-pointer"
                                title="Delete Record"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Audit Logs */}
      {activeTab === "logs" && (
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl overflow-hidden">
          {/* Filters */}
          <div className="p-3 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={logSearchQuery}
                onChange={(e) => setLogSearchQuery(e.target.value)}
                placeholder="Filter logs..."
                className="pl-8 pr-8 py-1.5 bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-lg focus:outline-none focus:border-zinc-600 transition w-56 sm:w-64"
              />
              {logSearchQuery && (
                <button
                  onClick={() => setLogSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-lg">
              <Filter className="w-3.5 h-3.5 text-zinc-500" />
              <select
                value={logActionFilter}
                onChange={(e) => setLogActionFilter(e.target.value)}
                className="bg-transparent text-zinc-300 text-xs focus:outline-none cursor-pointer font-medium"
              >
                <option value="all" className="bg-zinc-900">All Events</option>
                <option value="approve_user" className="bg-zinc-900">Approvals</option>
                <option value="deny_user" className="bg-zinc-900">Denials</option>
                <option value="update_role" className="bg-zinc-900">Role Changes</option>
                <option value="update_role_permissions" className="bg-zinc-900">Permissions</option>
                <option value="create_user" className="bg-zinc-900">Creations</option>
                <option value="delete_user" className="bg-zinc-900">Deletions</option>
                <option value="toggle_registration" className="bg-zinc-900">Registration</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/60 text-zinc-400 text-[11px] uppercase tracking-wider font-medium">
                  <th className="py-3 pl-4">Timestamp (UTC)</th>
                  <th className="py-3 px-3">Actor</th>
                  <th className="py-3 px-3">Event</th>
                  <th className="py-3 px-3">Target</th>
                  <th className="py-3 pr-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-zinc-500">
                      {auditLogs.length === 0 ? "No audit records found." : "No matching audit events."}
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const dateObj = new Date(log.createdAt);
                    const formattedDate = dateObj.toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    });
                    const formattedTime = dateObj.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                    return (
                      <tr key={log.id} className="hover:bg-zinc-900/40 transition">
                        <td className="py-3 pl-4 whitespace-nowrap">
                          <div className="font-mono text-zinc-300 text-[11px]">{formattedTime}</div>
                          <div className="text-[10px] text-zinc-500">{formattedDate}</div>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-medium text-zinc-200">{log.actorName}</div>
                          <div className="text-[10px] text-zinc-500">{log.actorEmail}</div>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderActionBadge(log.action)}
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          {log.targetName ? (
                            <div>
                              <div className="text-zinc-300 font-medium">{log.targetName}</div>
                              {log.targetEmail && (
                                <div className="text-[10px] text-zinc-500">{log.targetEmail}</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-zinc-500 font-mono text-[11px]">System</span>
                          )}
                        </td>

                        <td className="py-3 pr-4">
                          <div className="text-zinc-400 text-[11px] max-w-sm break-words">
                            {log.details || "Operation executed"}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Module Completion & Quiz Attempts Log */}
      {activeTab === "completions" && (
        <div className="space-y-4">
          {/* Header & KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl space-y-1">
              <div className="text-[11px] font-medium text-zinc-400">Total SOP Completions</div>
              <div className="text-2xl font-semibold text-zinc-100 mt-1">
                {completionStats?.totalCompletions ?? 0}
              </div>
              <div className="text-[11px] text-zinc-500">
                Across {completionStats?.totalAttempts ?? 0} quiz attempts ({completionStats?.failedAttempts ?? 0} retakes required)
              </div>
            </div>

            <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl space-y-1">
              <div className="text-[11px] font-medium text-zinc-400">1st-Attempt Pass Rate</div>
              <div className="text-2xl font-semibold text-emerald-400 mt-1 flex items-center gap-2">
                <span>{completionStats?.firstAttemptPassRate ?? 100}%</span>
                <CheckCircle2 className="w-5 h-5 text-emerald-400/80" />
              </div>
              <div className="text-[11px] text-zinc-500">
                Staff passing SOP knowledge check on first try
              </div>
            </div>

            <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl space-y-1">
              <div className="text-[11px] font-medium text-zinc-400">Avg Time vs Est Read Time</div>
              <div className="text-2xl font-semibold text-zinc-100 mt-1 flex items-center gap-2">
                {completionStats?.avgTimeSpentSeconds != null ? (
                  <>
                    <span>
                      {Math.floor(completionStats.avgTimeSpentSeconds / 60)}m{" "}
                      {completionStats.avgTimeSpentSeconds % 60}s
                    </span>
                    <span className="text-xs font-normal text-zinc-400">
                      / {completionStats?.avgEstimatedMinutes ?? 4}m est
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-xl font-medium text-zinc-300">Tracking Active</span>
                    <span className="text-xs font-normal text-zinc-500">
                      ({completionStats?.avgEstimatedMinutes ?? 4}m est)
                    </span>
                  </>
                )}
              </div>
              <div className="text-[11px] text-zinc-500">
                {completionStats?.avgTimeSpentSeconds != null
                  ? "Average duration from live quiz submissions"
                  : "Active stopwatch tracking on current submissions"}
              </div>
            </div>

            <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl space-y-1">
              <div className="text-[11px] font-medium text-zinc-400">Enrolled Staff Active</div>
              <div className="text-2xl font-semibold text-zinc-100 mt-1">
                {completionStats?.uniqueUsersCount ?? 0}
              </div>
              <div className="text-[11px] text-zinc-500">
                Unique team members with logged module progress
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl overflow-hidden space-y-0">
            {/* Search & Filters */}
            <div className="p-3 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2.5 bg-zinc-900/50">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={completionSearchQuery}
                    onChange={(e) => setCompletionSearchQuery(e.target.value)}
                    placeholder="Search staff, module title, slug..."
                    className="pl-8 pr-8 py-1.5 bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-lg focus:outline-none focus:border-zinc-600 transition w-60 sm:w-72"
                  />
                  {completionSearchQuery && (
                    <button
                      onClick={() => setCompletionSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filter by Staff Member */}
                <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-lg">
                  <Users className="w-3.5 h-3.5 text-zinc-500" />
                  <select
                    value={completionUserFilter}
                    onChange={(e) => setCompletionUserFilter(e.target.value)}
                    className="bg-transparent text-zinc-300 text-xs focus:outline-none cursor-pointer font-medium"
                  >
                    <option value="all" className="bg-zinc-900">All Staff Members</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id} className="bg-zinc-900">
                        {u.name || u.email}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Filter by Quiz Status */}
                <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-lg">
                  <Filter className="w-3.5 h-3.5 text-zinc-500" />
                  <select
                    value={completionStatusFilter}
                    onChange={(e) => setCompletionStatusFilter(e.target.value as any)}
                    className="bg-transparent text-zinc-300 text-xs focus:outline-none cursor-pointer font-medium"
                  >
                    <option value="all" className="bg-zinc-900">All Results</option>
                    <option value="passed" className="bg-zinc-900">Passed Only</option>
                    <option value="failed" className="bg-zinc-900">Failed / Retakes Needed</option>
                  </select>
                </div>

                {/* Filter by Category */}
                <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-lg">
                  <Folder className="w-3.5 h-3.5 text-zinc-500" />
                  <select
                    value={completionCategoryFilter}
                    onChange={(e) => setCompletionCategoryFilter(e.target.value)}
                    className="bg-transparent text-zinc-300 text-xs focus:outline-none cursor-pointer font-medium"
                  >
                    <option value="all" className="bg-zinc-900">All Categories</option>
                    <option value="Front Desk & POS" className="bg-zinc-900">Front Desk & POS</option>
                    <option value="Customer Accounts" className="bg-zinc-900">Customer Accounts</option>
                    <option value="Contracts & Plans" className="bg-zinc-900">Contracts & Plans</option>
                    <option value="Calendar & Bookings" className="bg-zinc-900">Calendar & Bookings</option>
                    <option value="Ticket System" className="bg-zinc-900">Ticket System</option>
                    <option value="Getting Started" className="bg-zinc-900">Getting Started</option>
                    <option value="Products & Inventory" className="bg-zinc-900">Products & Inventory</option>
                    <option value="Hardware & Terminals" className="bg-zinc-900">Hardware & Terminals</option>
                    <option value="Billing & Payments" className="bg-zinc-900">Billing & Payments</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={fetchCompletionLogs}
                  className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
                  title="Refresh logs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${completionLogsLoading ? "animate-spin text-zinc-200" : ""}`} />
                </button>
              </div>
            </div>

            {/* Logs Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-900/60 text-zinc-400 text-[11px] uppercase tracking-wider font-medium">
                    <th className="py-3 pl-4">Timestamp</th>
                    <th className="py-3 px-3">Staff Member</th>
                    <th className="py-3 px-3">Module SOP</th>
                    <th className="py-3 px-3">Quiz Score</th>
                    <th className="py-3 px-3">Attempt #</th>
                    <th className="py-3 px-3">Time Spent vs Pacing</th>
                    <th className="py-3 pr-4 text-right">View SOP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-855">
                  {completionLogsLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-zinc-500">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
                          <span>Loading module completions...</span>
                        </div>
                      </td>
                    </tr>
                  ) : completionLogs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-zinc-500">
                        No module completions match the current filters.
                      </td>
                    </tr>
                  ) : (
                    completionLogs.map((log) => {
                      const dateObj = new Date(log.completedAt);
                      const formattedDate = dateObj.toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      });
                      const formattedTime = dateObj.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      });

                      const hasTime = log.timeSpentSeconds != null && log.timeSpentSeconds > 0;
                      const mins = hasTime ? Math.floor(log.timeSpentSeconds! / 60) : 0;
                      const secs = hasTime ? log.timeSpentSeconds! % 60 : 0;
                      const timeStr = hasTime ? (mins > 0 ? `${mins}m ${secs}s` : `${secs}s`) : null;

                      const estSec = Math.max(60, (log.estimatedMinutes || 4) * 60);
                      const isSkimmed = hasTime && log.timeSpentSeconds! < 35 && estSec > 120;
                      const isThorough = hasTime && log.timeSpentSeconds! > estSec * 1.8;

                      return (
                        <tr key={log.id} className="hover:bg-zinc-900/40 transition">
                          <td className="py-3 pl-4 whitespace-nowrap">
                            <div className="font-mono text-zinc-300 text-[11px]">{formattedTime}</div>
                            <div className="text-[10px] text-zinc-500">{formattedDate}</div>
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-200 uppercase">
                                {log.userName?.charAt(0) || "U"}
                              </div>
                              <div>
                                <div className="font-medium text-zinc-200">{log.userName}</div>
                                <div className="text-[10px] text-zinc-500 flex items-center gap-1.5">
                                  <span>{log.userEmail}</span>
                                  <span className="uppercase text-[9px] px-1 py-0.2 rounded bg-zinc-800 text-zinc-400">
                                    {log.userRole}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-3 max-w-xs">
                            <div className="font-medium text-zinc-200 truncate" title={log.moduleTitle}>
                              {log.moduleTitle}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-850 text-zinc-400 border border-zinc-800">
                                {log.category}
                              </span>
                              <span className="text-[10px] text-zinc-500 flex items-center gap-0.5">
                                <Clock className="w-2.5 h-2.5" />
                                {log.readTime || `${log.estimatedMinutes}m est`}
                              </span>
                            </div>
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            {log.quizPassed ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-950/60 border border-emerald-800/60 text-emerald-300">
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                <span>Passed {log.quizScore}/{log.quizTotal}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-950/60 border border-amber-800/60 text-amber-300">
                                <AlertCircle className="w-3 h-3 text-amber-400" />
                                <span>Failed {log.quizScore}/{log.quizTotal}</span>
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            {log.quizAttemptNumber === 1 ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-zinc-850 border border-zinc-750 text-zinc-300">
                                Attempt #1
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-violet-950/60 border border-violet-800/60 text-violet-300">
                                Attempt #{log.quizAttemptNumber} (Retake)
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            {hasTime ? (
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-zinc-200 text-xs font-medium">
                                  {timeStr}
                                </span>
                                {isSkimmed ? (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-medium bg-amber-950/60 border border-amber-800/60 text-amber-300" title="Completed significantly faster than estimated reading time">
                                    ⚡ Fast / Skimmed
                                  </span>
                                ) : isThorough ? (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-medium bg-blue-950/50 border border-blue-800/60 text-blue-300" title="Extended time spent engaging with the material">
                                    ⏳ Thorough
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-medium bg-emerald-950/50 border border-emerald-800/60 text-emerald-400" title="Within expected reading pace">
                                    ✓ On Pace
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-zinc-500 italic text-[11px]" title="Historical record completed prior to active stopwatch telemetry">
                                — (Legacy)
                              </span>
                            )}
                          </td>

                          <td className="py-3 pr-4 text-right whitespace-nowrap">
                            <Link
                              href={`/modules/${log.moduleSlug}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-[11px] font-medium transition cursor-pointer"
                              title="Open SOP guide in new tab"
                            >
                              <span>Guide</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AI & System Overview */}
      {activeTab === "system" && (
        <div className="space-y-6">
          {/* AI ASSISTANT & SPEND PROTECTION DASHBOARD */}
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                    AI Assistant & Spend Telemetry
                  </h2>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Real-time budget defense, quota tracking, and burst abuse protection for staff AI queries.
                </p>
              </div>
              <button
                type="button"
                onClick={fetchAiUsage}
                disabled={aiUsageLoading}
                className="px-2.5 py-1.5 bg-zinc-800/80 hover:bg-zinc-800 text-zinc-300 text-xs font-medium rounded-lg border border-zinc-700/60 transition flex items-center gap-1.5 w-fit cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${aiUsageLoading ? "animate-spin" : ""}`} />
                <span>Refresh AI Stats</span>
              </button>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 bg-zinc-950/60 border border-zinc-800/80 rounded-xl space-y-1.5">
                <div className="text-[11px] font-medium text-zinc-400 flex items-center justify-between">
                  <span>Gym Daily Queries</span>
                  <span className="text-[10px] text-zinc-500">Cap: 1,000/day</span>
                </div>
                <div className="text-lg font-bold text-zinc-100">
                  {aiUsageStats?.todayTotal ?? 0}{" "}
                  <span className="text-xs font-normal text-zinc-400">/ 1,000</span>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-zinc-800/80 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-1.5 rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(2, ((aiUsageStats?.todayTotal ?? 0) / 1000) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="p-3.5 bg-zinc-950/60 border border-zinc-800/80 rounded-xl space-y-1.5">
                <div className="text-[11px] font-medium text-zinc-400 flex items-center justify-between">
                  <span>Per-User Daily Limit</span>
                  <span className="text-[10px] text-emerald-400 font-medium">Active</span>
                </div>
                <div className="text-lg font-bold text-zinc-100">200</div>
                <div className="text-[11px] text-zinc-400">Queries / staff member / day</div>
              </div>

              <div className="p-3.5 bg-zinc-950/60 border border-zinc-800/80 rounded-xl space-y-1.5">
                <div className="text-[11px] font-medium text-zinc-400 flex items-center justify-between">
                  <span>Burst Abuse Throttle</span>
                  <span className="text-[10px] text-emerald-400 font-medium">Protected</span>
                </div>
                <div className="text-lg font-bold text-zinc-100">20 / min</div>
                <div className="text-[11px] text-zinc-400">Max requests in 60s window</div>
              </div>

              <div className="p-3.5 bg-zinc-950/60 border border-zinc-800/80 rounded-xl space-y-1.5">
                <div className="text-[11px] font-medium text-zinc-400 flex items-center justify-between">
                  <span>Estimated Cost Today</span>
                  <span className="text-[10px] text-zinc-500">Gemini 2.5 Flash</span>
                </div>
                <div className="text-lg font-bold text-emerald-400 font-mono">
                  ${(aiUsageStats?.estimatedCostToday ?? 0).toFixed(4)}
                </div>
                <div className="text-[11px] text-zinc-400">Vertex AI Cloud spend</div>
              </div>
            </div>

            {/* Active Provider Banner */}
            <div className="p-3 bg-zinc-950/40 border border-zinc-800/60 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-zinc-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>
                  Provider: <strong className="text-zinc-100">Google Cloud Vertex AI</strong> (Model: <code className="text-emerald-400 bg-emerald-950/40 px-1 py-0.5 rounded text-[11px]">gemini-2.5-flash</code>)
                </span>
              </div>
              <div className="text-zinc-400 text-[11px]">
                Fail-Safe: <span className="text-zinc-300">Automatic 0-cost offline SOP synthesizer on cap or outage</span>
              </div>
            </div>

            {/* Top Staff Queries Today */}
            {aiUsageStats?.todayByUser && aiUsageStats.todayByUser.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-xs font-semibold text-zinc-300">Staff AI Queries Today</div>
                <div className="divide-y divide-zinc-800/60 border border-zinc-800/80 rounded-lg overflow-hidden bg-zinc-950/30">
                  {aiUsageStats.todayByUser.map((u) => (
                    <div key={u.userId} className="p-2.5 flex items-center justify-between text-xs">
                      <span className="text-zinc-200 font-medium">{u.userEmail}</span>
                      <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 text-[11px] font-mono">
                        {u.count} / 200 queries
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* System Information Card */}
          <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">System Information</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Runtime environment, database backend, and storage specifications.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg space-y-1">
                <div className="text-[11px] font-medium text-zinc-400">Database</div>
                <div className="text-xs font-semibold text-zinc-200">SQLite (Better-SQLite3)</div>
                <div className="text-[10px] text-zinc-500 font-mono">auth.db (WAL Mode)</div>
              </div>

              <div className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg space-y-1">
                <div className="text-[11px] font-medium text-zinc-400">Knowledge Base</div>
                <div className="text-xs font-semibold text-zinc-200">65 SOP Modules</div>
                <div className="text-[10px] text-zinc-500 font-mono">docs/ corpus</div>
              </div>

              <div className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg space-y-1">
                <div className="text-[11px] font-medium text-zinc-400">Staff Assistant</div>
                <div className="text-xs font-semibold text-zinc-200">Standard Procedural Engine</div>
                <div className="text-[10px] text-zinc-500 font-mono">Grounded SOP Search</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Add New Staff Account */}
      {isCreatingUser && (
        <div
          onClick={() => setIsCreatingUser(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95 cursor-default"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">Add Staff Account</h3>
                <p className="text-[11px] text-zinc-400">Create and pre-approve user credentials</p>
              </div>
              <button
                onClick={() => setIsCreatingUser(false)}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Alex Honnold"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 text-xs focus:outline-none focus:border-zinc-600 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="alex@redpointclimbing.com"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 text-xs focus:outline-none focus:border-zinc-600 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Temporary Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 text-xs focus:outline-none focus:border-zinc-600 font-medium"
                />
                <p className="text-[10px] text-zinc-500 mt-1">
                  Min. 8 characters with at least 1 letter, 1 number, and 1 special character.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Operational Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as "staff" | "manager" | "admin")}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 text-xs focus:outline-none focus:border-zinc-600 cursor-pointer font-medium"
                >
                  <option value="staff">Staff</option>
                  {isActorAdmin && <option value="manager">Manager</option>}
                  {isActorAdmin && <option value="admin">Admin</option>}
                </select>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 py-2 bg-zinc-100 hover:bg-white text-zinc-950 font-semibold rounded-lg text-xs transition cursor-pointer disabled:opacity-50"
                >
                  {createLoading ? "Creating..." : "Create Account"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingUser(false)}
                  className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 font-medium rounded-lg text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Inspect Details */}
      {selectedUserForDetail && (
        <div
          onClick={() => setSelectedUserForDetail(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col animate-in zoom-in-95 cursor-default"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-200 uppercase">
                  {selectedUserForDetail.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">{selectedUserForDetail.name}</h3>
                  <p className="text-[11px] text-zinc-400">{selectedUserForDetail.email}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUserForDetail(null)}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 bg-zinc-950 border border-zinc-850 rounded-lg text-center">
                <div className="text-[10px] text-zinc-500 font-medium">Completed</div>
                <div className="text-base font-semibold text-zinc-100 mt-0.5">
                  {selectedUserForDetail.completedCount} / {getRoleTargetCount(selectedUserForDetail.role, permissions, categoryCounts, totalModulesCount)}
                </div>
              </div>
              <div className="p-3 bg-zinc-950 border border-zinc-850 rounded-lg text-center">
                <div className="text-[10px] text-zinc-500 font-medium">Quizzes Passed</div>
                <div className="text-base font-semibold text-zinc-100 mt-0.5">
                  {selectedUserForDetail.quizzesPassedCount}
                </div>
              </div>
              <div className="p-3 bg-zinc-950 border border-zinc-850 rounded-lg text-center flex flex-col items-center justify-center">
                <div className="text-[10px] text-zinc-500 font-medium">Level</div>
                <div className="mt-1">
                  {renderRankBadge(selectedUserForDetail.levelName)}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {/* User Completion & Quiz History */}
              {(() => {
                const userLogs = completionLogs.filter((l) => l.userId === selectedUserForDetail.id);
                if (userLogs.length === 0) {
                  return (
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-zinc-300">Completed Modules:</div>
                      {selectedUserForDetail.completedSlugs.length === 0 ? (
                        <div className="py-6 text-center text-zinc-500 text-xs italic bg-zinc-950 rounded-lg border border-zinc-850">
                          No modules recorded yet.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-1.5">
                          {selectedUserForDetail.completedSlugs.map((slug) => (
                            <Link
                              key={slug}
                              href={`/modules/${slug}`}
                              target="_blank"
                              className="p-2.5 bg-zinc-950 hover:bg-zinc-850 border border-zinc-850 rounded-lg flex items-center justify-between text-xs transition group cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                <span className="text-zinc-300 group-hover:text-zinc-100">{slug}</span>
                              </div>
                              <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-semibold text-zinc-300">Logged Module Completions & Quizzes ({userLogs.length})</div>
                      <span className="text-[10px] text-zinc-500">Attempt telemetry</span>
                    </div>
                    <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                      {userLogs.map((log) => {
                        const hasTime = log.timeSpentSeconds != null && log.timeSpentSeconds > 0;
                        const mins = hasTime ? Math.floor(log.timeSpentSeconds! / 60) : 0;
                        const secs = hasTime ? log.timeSpentSeconds! % 60 : 0;
                        const duration = hasTime ? (mins > 0 ? `${mins}m ${secs}s` : `${secs}s`) : "Legacy (Pre-telemetry)";
                        return (
                          <div
                            key={log.id}
                            className="p-2.5 bg-zinc-950 border border-zinc-850 rounded-lg flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${log.quizPassed ? "text-emerald-400" : "text-amber-400"}`} />
                                <span className="font-medium text-zinc-200 truncate">{log.moduleTitle}</span>
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-zinc-500 mt-0.5">
                                <span>{log.category}</span>
                                <span>•</span>
                                <span>Attempt #{log.quizAttemptNumber}</span>
                                <span>•</span>
                                <span>Time: {duration} (est: {log.readTime})</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                log.quizPassed ? "bg-emerald-950/60 border border-emerald-800/60 text-emerald-300" : "bg-amber-950/60 border border-amber-800/60 text-amber-300"
                              }`}>
                                {log.quizScore}/{log.quizTotal}
                              </span>
                              <Link
                                href={`/modules/${log.moduleSlug}`}
                                target="_blank"
                                className="p-1 text-zinc-500 hover:text-zinc-300 transition"
                                title="Open module"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="pt-2 border-t border-zinc-800 flex justify-end">
              <button
                onClick={() => setSelectedUserForDetail(null)}
                className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-zinc-200 text-xs font-medium rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Delete User Confirmation */}
      {userToDelete && (
        <div
          onClick={() => setUserToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95 cursor-default"
          >
            <div className="text-center space-y-1.5">
              <div className="w-10 h-10 rounded-full bg-red-950/60 border border-red-900/60 flex items-center justify-center text-red-400 mx-auto">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-zinc-100">Delete Account</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Permanently delete <span className="font-semibold text-zinc-200">{userToDelete.name}</span> ({userToDelete.email})? This action cannot be undone.
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={confirmDelete}
                disabled={deleteLoading}
                className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-lg text-xs transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {deleteLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{deleteLoading ? "Deleting..." : "Delete Account"}</span>
              </button>
              <button
                onClick={() => setUserToDelete(null)}
                className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 font-medium rounded-lg text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3.5: User Password Reset */}
      {userForPasswordReset && (
        <div
          onClick={() => setUserForPasswordReset(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95 cursor-default"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-950/60 border border-amber-900/60 flex items-center justify-center text-amber-400">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">Reset Password</h3>
                  <p className="text-[11px] text-zinc-400 truncate max-w-[240px]">
                    {userForPasswordReset.name} ({userForPasswordReset.email})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setUserForPasswordReset(null)}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Selector */}
            <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800 text-xs">
              <button
                onClick={() => {
                  setResetModalMode("link");
                  setResetActionMsg(null);
                }}
                className={`flex-1 py-1.5 font-medium rounded-lg transition cursor-pointer ${
                  resetModalMode === "link"
                    ? "bg-zinc-800 text-zinc-100 shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                1-Time Link
              </button>
              <button
                onClick={() => {
                  setResetModalMode("email");
                  setResetActionMsg(null);
                }}
                className={`flex-1 py-1.5 font-medium rounded-lg transition cursor-pointer ${
                  resetModalMode === "email"
                    ? "bg-zinc-800 text-zinc-100 shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Email Dispatch
              </button>
              <button
                onClick={() => {
                  setResetModalMode("temp");
                  setResetActionMsg(null);
                }}
                className={`flex-1 py-1.5 font-medium rounded-lg transition cursor-pointer ${
                  resetModalMode === "temp"
                    ? "bg-zinc-800 text-zinc-100 shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Set Temp Password
              </button>
            </div>

            {/* Notification alert inside modal */}
            {resetActionMsg && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                  resetActionMsg.type === "success"
                    ? "bg-emerald-950/40 border-emerald-800/60 text-emerald-300"
                    : resetActionMsg.type === "warning"
                    ? "bg-amber-950/40 border-amber-800/60 text-amber-300"
                    : "bg-red-950/40 border-red-800/60 text-red-300"
                }`}
              >
                {resetActionMsg.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : resetActionMsg.type === "warning" ? (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                )}
                <span className="leading-relaxed">{resetActionMsg.text}</span>
              </div>
            )}

            {/* MODE 1: 1-Time Link */}
            {resetModalMode === "link" && (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Generate an instant 1-hour password reset link. Copy and send it to the staff member directly via Slack, SMS, or Discord.
                </p>

                {resetLinkGenerated ? (
                  <div className="space-y-2">
                    <div className="p-2.5 bg-black border border-zinc-800 rounded-xl flex items-center justify-between gap-2">
                      <span className="text-xs text-zinc-300 truncate font-mono select-all">
                        {resetLinkGenerated}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(resetLinkGenerated);
                          setResetLinkCopied(true);
                          setTimeout(() => setResetLinkCopied(false), 2500);
                        }}
                        className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-lg shrink-0 flex items-center gap-1.5 cursor-pointer transition"
                      >
                        {resetLinkCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      Link expires in 1 hour. Can only be used once.
                    </p>
                  </div>
                ) : (
                  <button
                    onClick={handleAdminGenerateResetLink}
                    disabled={resetActionLoading}
                    className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {resetActionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Generate Instant Reset Link</span>
                  </button>
                )}
              </div>
            )}

            {/* MODE 2: Email Dispatch */}
            {resetModalMode === "email" && (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Trigger an automated password reset email directly to{" "}
                  <span className="text-zinc-200 font-medium">{userForPasswordReset.email}</span> using Resend.
                </p>
                <button
                  onClick={handleAdminSendResetEmail}
                  disabled={resetActionLoading}
                  className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {resetActionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Dispatch Reset Email</span>
                </button>

                {resetLinkGenerated && (
                  <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                    <div className="flex items-center justify-between text-xs text-zinc-300">
                      <span className="font-semibold text-amber-400 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                        Fallback Reset Link
                      </span>
                      <span className="text-[11px] text-zinc-500">Expires in 1 hr</span>
                    </div>
                    <div className="p-2.5 bg-black border border-zinc-800 rounded-xl flex items-center justify-between gap-2">
                      <span className="text-xs text-zinc-300 truncate font-mono select-all">
                        {resetLinkGenerated}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(resetLinkGenerated);
                          setResetLinkCopied(true);
                          setTimeout(() => setResetLinkCopied(false), 2500);
                        }}
                        className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-lg shrink-0 flex items-center gap-1.5 cursor-pointer transition"
                      >
                        {resetLinkCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-200" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-[11px] text-zinc-500 leading-normal">
                      Share this one-time link directly with the staff member if their email inbox is unreachable.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* MODE 3: Set Temporary Password */}
            {resetModalMode === "temp" && (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Set a temporary password directly on the account and immediately revoke all existing sessions.
                </p>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                    Temporary Password
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tempPasswordInput}
                      onChange={(e) => setTempPasswordInput(e.target.value)}
                      className="flex-1 px-3 py-2 bg-black border border-zinc-800 text-zinc-100 text-xs rounded-xl font-mono focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(tempPasswordInput);
                        setTempPasswordCopied(true);
                        setTimeout(() => setTempPasswordCopied(false), 2000);
                      }}
                      className="px-2.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                      title="Copy temporary password"
                    >
                      {tempPasswordCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTempPasswordInput("Climb@Redpoint" + Math.floor(100 + Math.random() * 900) + "!")
                      }
                      className="px-2.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                      title="Generate new random password"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-1">
                    Must be 8+ chars with at least 1 letter, 1 number, and 1 special char.
                  </p>
                </div>
                <button
                  onClick={handleAdminSetTempPassword}
                  disabled={resetActionLoading || !tempPasswordInput}
                  className="w-full py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-semibold rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {resetActionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Temporary Password</span>
                </button>
              </div>
            )}

            <div className="pt-2 border-t border-zinc-800 flex justify-end">
              <button
                onClick={() => setUserForPasswordReset(null)}
                className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 text-xs font-medium rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Generate One-Time Auto-Approved Invite Link */}
      {isCreatingInvite && (
        <div
          onClick={() => setIsCreatingInvite(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95 cursor-default"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-red-950/60 border border-red-900/60 flex items-center justify-center text-red-400">
                  <Ticket className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">One-Time Auto-Approved Invite</h3>
                  <p className="text-[11px] text-zinc-400">Create a single-use onboarding URL</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreatingInvite(false)}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {generatedInviteResult ? (
              <div className="space-y-4 pt-1 animate-in fade-in duration-200">
                <div className="p-4 bg-emerald-950/30 border border-emerald-800/60 rounded-xl space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Invite Link Ready!</span>
                  </div>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">
                    This link will automatically assign the <strong className="uppercase font-bold text-white">{generatedInviteResult.assignedRole}</strong> role and auto-approve the account upon completion.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Direct Invite URL (Single Use)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={generatedInviteResult.inviteUrl}
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 text-xs font-mono select-all focus:outline-none focus:border-red-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyIndividualInvite(generatedInviteResult.token, generatedInviteResult.inviteUrl)}
                      className="px-3.5 py-2 bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-bold rounded-lg transition shrink-0 flex items-center gap-1.5 cursor-pointer shadow"
                    >
                      {copiedInviteId === generatedInviteResult.token ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-zinc-950 border border-zinc-850 rounded-xl space-y-1 text-[11px] text-zinc-400">
                  <div className="font-semibold text-zinc-300">How this link works:</div>
                  <ul className="list-disc list-inside space-y-0.5 text-zinc-400">
                    <li>Single-use only — becomes invalid once redeemed.</li>
                    <li>Bypasses public registration closures.</li>
                    <li>Auto-approves without requiring manual manager clearance.</li>
                  </ul>
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setGeneratedInviteResult(null);
                      setInviteRecipientName("");
                      setInviteRecipientEmail("");
                    }}
                    className="flex-1 py-2 bg-zinc-800 hover:bg-zinc-750 text-zinc-200 font-semibold rounded-lg text-xs transition cursor-pointer"
                  >
                    Generate Another Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreatingInvite(false)}
                    className="px-4 py-2 bg-zinc-100 hover:bg-white text-zinc-950 font-bold rounded-lg text-xs cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateInvite} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Operational Role Assigned
                  </label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as "staff" | "manager" | "admin")}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 text-xs focus:outline-none focus:border-zinc-600 cursor-pointer font-medium"
                  >
                    <option value="staff">Staff (Default Employee)</option>
                    {isActorAdmin && <option value="manager">Manager (Shift Supervisor)</option>}
                    {isActorAdmin && <option value="admin">Admin (System Administrator)</option>}
                  </select>
                  {isActorManager && (
                    <p className="text-[10px] text-zinc-500 mt-1">
                      Managers can only generate invite links for Staff roles.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Recipient Full Name <span className="text-zinc-500 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={inviteRecipientName}
                    onChange={(e) => setInviteRecipientName(e.target.value)}
                    placeholder="e.g. Alex Honnold"
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 text-xs focus:outline-none focus:border-zinc-600 font-medium placeholder:text-zinc-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Designated Email <span className="text-zinc-500 font-normal">(Optional restriction)</span>
                  </label>
                  <input
                    type="email"
                    value={inviteRecipientEmail}
                    onChange={(e) => setInviteRecipientEmail(e.target.value)}
                    placeholder="alex@redpointclimbing.com"
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 text-xs focus:outline-none focus:border-zinc-600 font-medium placeholder:text-zinc-600"
                  />
                  <p className="text-[10px] text-zinc-500 mt-1">
                    If set, only this specific email can redeem the link. Leave blank for any email.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Link Expiration
                  </label>
                  <select
                    value={inviteExpiresInHours}
                    onChange={(e) => setInviteExpiresInHours(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 text-xs focus:outline-none focus:border-zinc-600 cursor-pointer font-medium"
                  >
                    <option value={24}>24 Hours (1 Day)</option>
                    <option value={72}>72 Hours (3 Days)</option>
                    <option value={168}>7 Days (Standard)</option>
                    <option value={720}>30 Days (1 Month)</option>
                    <option value={0}>Never (No Expiration)</option>
                  </select>
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="submit"
                    disabled={createInviteLoading}
                    className="flex-1 py-2 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-semibold rounded-lg text-xs transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 shadow"
                  >
                    {createInviteLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{createInviteLoading ? "Generating..." : "Generate One-Time Link"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreatingInvite(false)}
                    className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 font-medium rounded-lg text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
